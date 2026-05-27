import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  User, 
  signInWithPopup, 
  signOut, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  updateProfile as updateAuthProfile
} from 'firebase/auth';
import { 
  doc, 
  onSnapshot, 
  setDoc, 
  Timestamp, 
  query, 
  collection, 
  where, 
  getDocs, 
  limit, 
  writeBatch,
  getDoc
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { getDocFromServer } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'patient' | 'caregiver';
  linkedCaregivers?: string[]; // Used by patients
  supervisedDependents?: string[]; // Used by caregivers
  inviteCode?: string; // Random 6-digit for patients
  lastOnline?: any;
  sosActive?: boolean;
  canCaregiverEdit?: boolean;
  location?: { lat: number; lng: number };
  updatedAt: any;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  signIn: (email?: string, password?: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string, role: 'patient' | 'caregiver') => Promise<void>;
  signInWithGoogle: (role?: 'patient' | 'caregiver') => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  generateInviteCode: () => Promise<string>;
  connectWithCode: (code: string) => Promise<boolean>;
  linkCaregiverToPatient: (targetInviteCode: string) => Promise<{ success: boolean; message: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    // Connection test as per instructions
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'system', 'health_check'));
        console.log("Firebase Connection: OK");
      } catch (error: any) {
        if (error?.message?.includes('offline')) {
          console.error("Firebase Connection: OFFLINE. Check configuration.");
        } else {
          console.log("Firebase Connection: Initialized (standard check)");
        }
      }
    };
    testConnection();

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setUser(user);
      if (!user) {
        setProfile(null);
        setLoading(false);
      } else {
        // We have a user, ensure loading is true until profile snapshot arrives
        setLoading(true);
      }
    });
    return unsubscribeAuth;
  }, []);

  useEffect(() => {
    if (!user) return;

    const profileRef = doc(db, 'users', user.uid);
    const unsubscribeProfile = onSnapshot(profileRef, (docSnap) => {
      if (docSnap.exists()) {
        setProfile(docSnap.data() as UserProfile);
      } else {
        setProfile(null);
      }
      setLoading(false);
    }, (error) => {
      console.error('Profile snapshot error:', error);
      // We don't throw here to avoid stuck loading state
      setLoading(false);
    });

    return unsubscribeProfile;
  }, [user]);

  const signUp = async (email: string, password: string, displayName: string, role: 'patient' | 'caregiver') => {
    setAuthError(null);
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateAuthProfile(userCredential.user, { displayName });
      
      const inviteCode = role === 'patient' ? Math.floor(100000 + Math.random() * 900000).toString() : undefined;
      
      const profileData: UserProfile = {
        uid: userCredential.user.uid,
        email,
        displayName,
        role,
        linkedCaregivers: [],
        supervisedDependents: [],
        inviteCode,
        updatedAt: Timestamp.now()
      };
      
      await setDoc(doc(db, 'users', userCredential.user.uid), profileData);
    } catch (error: any) {
      console.error('Sign up error:', error);
      setAuthError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email?: string, password?: string, role?: 'patient' | 'caregiver') => {
    setAuthError(null);
    setLoading(true);
    try {
      if (email && password) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        // For Google, we use the same robust logic as signInWithGoogle
        await signInWithGoogle(role);
      }
    } catch (error: any) {
      console.error('Sign in error:', error);
      setAuthError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async (role?: 'patient' | 'caregiver') => {
    setAuthError(null);
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      
      if (!userDoc.exists() && role) {
        // First-time sign-in, create profile
        const inviteCode = role === 'patient' ? Math.floor(100000 + Math.random() * 900000).toString() : undefined;
        const profileData: UserProfile = {
          uid: result.user.uid,
          email: result.user.email || '',
          displayName: result.user.displayName || 'User',
          role,
          linkedCaregivers: [],
          supervisedDependents: [],
          inviteCode,
          updatedAt: Timestamp.now()
        };
        await setDoc(doc(db, 'users', result.user.uid), profileData);
      } else if (!userDoc.exists() && !role) {
        // Missing role selection, handled by UI normally but safety check
        await signOut(auth);
        setAuthError('Please select a role during sign-up.');
      }
    } catch (error: any) {
      console.error('Google Sign in error:', error);
      setAuthError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    const profileRef = doc(db, 'users', user.uid);
    try {
      await setDoc(profileRef, {
        ...data,
        updatedAt: Timestamp.now()
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const generateInviteCode = async () => {
    if (!user || !profile) return '';
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const profileRef = doc(db, 'users', user.uid);
    
    try {
      await setDoc(profileRef, {
        inviteCode: code,
        updatedAt: Timestamp.now()
      }, { merge: true });
      return code;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      return '';
    }
  };

  const connectWithCode = async (code: string) => {
    const result = await linkCaregiverToPatient(code);
    return result.success;
  };

  const linkCaregiverToPatient = async (targetInviteCode: string) => {
    if (!user || !profile || profile.role !== 'caregiver') {
      return { success: false, message: 'Only caregivers can link to patients.' };
    }

    try {
      const q = query(
        collection(db, 'users'),
        where('role', '==', 'patient'),
        where('inviteCode', '==', targetInviteCode),
        limit(1)
      );

      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        return { success: false, message: 'Invalid invite code or patient not found.' };
      }

      const patientDoc = snapshot.docs[0];
      const patientId = patientDoc.id;
      const patientData = patientDoc.data() as UserProfile;

      const batch = writeBatch(db);

      // Create explicit Connection document for easier querying
      // This is the primary source of truth for links
      const connId = `${user.uid}_${patientId}`;
      batch.set(doc(db, 'connections', connId), {
        caregiverId: user.uid,
        dependentId: patientId,
        caregiverName: profile.displayName || 'Caregiver',
        dependentName: patientData.displayName || 'Patient',
        status: 'active',
        createdAt: Timestamp.now()
      });

      await batch.commit();
      return { success: true, message: `Successfully linked to ${patientData.displayName}!` };
    } catch (error) {
      console.error('Linking error:', error);
      return { success: false, message: 'An error occurred while linking accounts.' };
    }
  };

  // Activity Pulse Heartbeat
  useEffect(() => {
    if (!user || !profile) return;

    const updateHeartbeat = async () => {
      const profileRef = doc(db, 'users', user.uid);
      try {
        await setDoc(profileRef, {
          lastOnline: Timestamp.now()
        }, { merge: true });
      } catch (err) {
        // Silent fail for heartbeat
      }
    };

    updateHeartbeat();
    const interval = setInterval(updateHeartbeat, 5 * 60 * 1000); // Pulse every 5 mins
    return () => clearInterval(interval);
  }, [user, profile?.role]);

  return (
    <AuthContext.Provider value={{ 
      user, 
      profile, 
      loading, 
      authError, 
      signIn, 
      signUp, 
      signInWithGoogle, 
      logout,
      updateProfile,
      generateInviteCode,
      connectWithCode,
      linkCaregiverToPatient 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within a FirebaseProvider');
  }
  return context;
}
