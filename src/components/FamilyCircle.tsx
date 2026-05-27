import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Heart, 
  UserCheck, 
  AlertTriangle, 
  Plus, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  MapPin, 
  Loader2, 
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  Copy,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from './FirebaseProvider';
import CaregiverView from './CaregiverView';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  getDoc,
  Timestamp,
  orderBy,
  limit
} from 'firebase/firestore';
import { db } from '../firebase';
import { cn } from '../lib/utils';
import { MedicationReminder } from '../types';

export default function FamilyCircle() {
  const { user, profile, generateInviteCode, connectWithCode, updateProfile } = useAuth();
  const [role, setRole] = useState<'caregiver' | 'patient' | null>(profile?.role || null);
  const [inviteCode, setInviteCode] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [connectCode, setConnectCode] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [connections, setConnections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCopied, setIsCopied] = useState(false);

  // Caregiver state
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);

  useEffect(() => {
    if (!user || !profile) return;
    setRole(profile.role);
  }, [profile?.role]);

  useEffect(() => {
    if (!user || !profile?.role) return;

    const q = query(
      collection(db, 'connections'),
      where(profile.role === 'caregiver' ? 'caregiverId' : 'dependentId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const conns = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setConnections(conns);
      setLoading(false);
    });

    return unsubscribe;
  }, [user, profile?.role]);

  const handleSetRole = async (newRole: 'caregiver' | 'patient') => {
    try {
      await updateProfile({ role: newRole });
      setRole(newRole);
    } catch (error) {
      console.error('Failed to update role:', error);
    }
  };

  const handleSetPermission = async (allowed: boolean) => {
    try {
      await updateProfile({ canCaregiverEdit: allowed });
    } catch (error) {
      console.error('Failed to update permission:', error);
    }
  };

  const handleGenerateCode = async () => {
    setIsGenerating(true);
    const code = await generateInviteCode();
    setInviteCode(code);
    setIsGenerating(false);
    setIsCopied(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connectCode || isConnecting) return;
    setIsConnecting(true);
    const success = await connectWithCode(connectCode);
    if (success) {
      setConnectCode('');
    } else {
      alert('Invalid or expired code. Please try again.');
    }
    setIsConnecting(false);
  };

  if (!role) {
    return (
      <div className="flex flex-col items-center justify-center space-y-12 py-12">
        <div className="text-center space-y-4 max-w-lg">
          <div className="w-24 h-24 bg-blue-600 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-blue-200">
            <Users className="w-12 h-12 text-white" />
          </div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight leading-none">Choose Your Role</h2>
          <p className="text-slate-500 text-lg font-medium leading-relaxed">
            Personalize your experience to get the most out of HealthCloud.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-3xl px-6">
          <button 
            onClick={() => handleSetRole('patient')}
            className="group theme-card p-12 text-center space-y-6 hover:border-blue-500 hover:bg-blue-50/10 transition-all active:scale-[0.98]"
          >
            <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-3xl flex items-center justify-center mx-auto group-hover:bg-blue-600 group-hover:text-white transition-all duration-500 shadow-sm">
              <Heart className="w-10 h-10" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-slate-900">I am a Patient</h3>
              <p className="text-slate-400 text-sm font-bold leading-relaxed px-4">Receive care and share my health status with my family.</p>
            </div>
          </button>

          <button 
            onClick={() => handleSetRole('caregiver')}
            className="group theme-card p-12 text-center space-y-6 hover:border-emerald-500 hover:bg-emerald-50/10 transition-all active:scale-[0.98]"
          >
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto group-hover:bg-emerald-600 group-hover:text-white transition-all duration-500 shadow-sm">
              <UserCheck className="w-10 h-10" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-slate-900">I am a Caregiver</h3>
              <p className="text-slate-400 text-sm font-bold leading-relaxed px-4">Monitor the health and safety of my loved ones remotely.</p>
            </div>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20">
      {/* Identity Module */}
      <div className="flex items-center gap-4 p-4 bg-blue-50/50 rounded-2xl border border-blue-100/50">
        <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-black">
          {user?.email?.[0].toUpperCase()}
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-blue-600">Identity Verified</p>
          <p className="text-sm font-bold text-slate-800">{user?.email}</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3 mb-2">
            <div className={cn(
              "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border shadow-sm",
              role === 'caregiver' ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-blue-50 text-blue-600 border-blue-100"
            )}>
              {role === 'caregiver' ? 'Supervisor Mode' : 'Patient Mode'}
            </div>
          </div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight">Family Circle</h2>
          <p className="text-slate-500 text-lg font-medium">Connect and coordinate care across your family.</p>
        </div>
        
        <button 
          onClick={() => handleSetRole(role === 'caregiver' ? 'patient' : 'caregiver')}
          className="flex items-center gap-2 px-5 py-2.5 bg-slate-100/50 hover:bg-slate-100 text-slate-500 hover:text-slate-900 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all active:scale-95"
        >
          <ArrowRight className="w-4 h-4" />
          Switch to {role === 'caregiver' ? 'Patient' : 'Caregiver'} Mode
        </button>
      </div>

      {role === 'patient' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="theme-card p-10 space-y-8 bg-gradient-to-br from-white to-blue-50/20">
              <div className="space-y-3">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Active Caregivers</h3>
                <p className="text-slate-500 text-sm font-medium leading-relaxed">Trusted users who can monitor your medications and receive alerts.</p>
              </div>

              <div className="space-y-4">
                {connections.length > 0 ? (
                  <>
                    <div className="p-6 bg-blue-600 rounded-3xl text-white space-y-4 shadow-xl shadow-blue-100">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <ShieldCheck className="w-6 h-6" />
                          <div>
                            <h4 className="font-black text-sm">Remote Management</h4>
                            <p className="text-[10px] text-blue-100 font-black uppercase tracking-widest">Caregiver Permissions</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleSetPermission(!(profile?.canCaregiverEdit))}
                          className={cn(
                            "w-12 h-6 rounded-full transition-all relative",
                            profile?.canCaregiverEdit ? "bg-white" : "bg-blue-400"
                          )}
                        >
                          <motion.div 
                            animate={{ x: profile?.canCaregiverEdit ? 28 : 4 }}
                            className={cn(
                              "absolute top-1 w-4 h-4 rounded-full shadow-sm",
                              profile?.canCaregiverEdit ? "bg-blue-600" : "bg-white"
                            )} 
                          />
                        </button>
                      </div>
                      <p className="text-[10px] font-bold text-blue-50 leading-relaxed italic opacity-80">
                        When enabled, your connected caregivers can remotely add medication alarms and schedule medical appointments for you.
                      </p>
                    </div>

                    {connections.map((conn) => (
                      <div key={conn.id} className="flex items-center justify-between p-6 bg-white rounded-3xl border border-slate-100 shadow-sm transition-all hover:shadow-md hover:border-blue-100">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center font-black text-xl">
                            {conn.caregiverName?.[0]}
                          </div>
                          <div>
                            <div className="font-extrabold text-slate-900 text-base">{conn.caregiverName}</div>
                            <div className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-0.5">Primary Caregiver</div>
                          </div>
                        </div>
                        <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                      </div>
                    ))}
                  </>
                ) : (
                  <div className="text-center py-16 opacity-30 space-y-4">
                    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
                      <Users className="w-10 h-10" />
                    </div>
                    <p className="text-xs font-black uppercase tracking-widest max-w-[200px] mx-auto leading-relaxed">No active caregivers are currently connected to your account.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="theme-card p-10 space-y-8 border-dashed border-2 border-blue-200 bg-blue-50/5">
              <div className="space-y-3">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight italic-serif">Invite a Family Member</h3>
                <p className="text-slate-500 text-sm font-medium leading-relaxed">Generate a secure, single-use code to allow someone to become your Caregiver.</p>
              </div>

              {!inviteCode ? (
                <button
                  onClick={handleGenerateCode}
                  disabled={isGenerating}
                  className="w-full py-7 bg-blue-600 text-white rounded-[2.5rem] font-black uppercase text-sm tracking-widest flex items-center justify-center gap-3 hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 disabled:opacity-50 active:scale-[0.98]"
                >
                  {isGenerating ? <Loader2 className="w-6 h-6 animate-spin" /> : <Plus className="w-6 h-6" />}
                  {isGenerating ? "Generating..." : "Generate Invite Code"}
                </button>
              ) : (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="p-10 bg-blue-600 rounded-[3rem] text-center space-y-3 shadow-2xl shadow-blue-200 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 sm:block hidden" />
                    <p className="text-blue-100 text-[11px] font-black uppercase tracking-widest">Secure Link Code</p>
                    <div className="flex items-center justify-center gap-6">
                      <div className="text-6xl font-black text-white tracking-tight py-2">{inviteCode}</div>
                      <button 
                        onClick={handleCopy}
                        className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-all active:scale-90"
                        title="Copy to Clipboard"
                      >
                        {isCopied ? <Check className="w-6 h-6 text-emerald-300" /> : <Copy className="w-6 h-6 text-white" />}
                      </button>
                    </div>
                    <div className="flex items-center justify-center gap-2 text-blue-100/60 text-[10px] font-extrabold uppercase tracking-wider">
                      <Clock className="w-3.5 h-3.5" />
                      Expires in 24 hours
                    </div>
                  </div>
                  <button 
                    onClick={() => setInviteCode('')}
                    className="w-full py-3 text-slate-400 hover:text-slate-900 text-xs font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4 rotate-45" />
                    Cancel Code
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-8">
          {/* Caregiver Sidebar */}
          <div className="space-y-6">
            <div className="theme-card p-8 space-y-8 bg-slate-900 text-white shadow-2xl">
              <div className="flex items-center gap-3 border-b border-white/10 pb-6 mb-2">
                <AlertTriangle className="w-6 h-6 text-red-500" />
                <div>
                  <h3 className="text-xl font-black tracking-tight">Emergency Hub</h3>
                  <p className="text-[10px] text-white/40 font-black uppercase tracking-widest">Real-time alerts</p>
                </div>
              </div>
              
              <AlertMonitor connections={connections} />
            </div>

            <div className="theme-card p-8 space-y-6 flex flex-col">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-50 rounded-2xl flex items-center justify-center">
                  <Heart className="w-5 h-5 text-emerald-600" />
                </div>
                <h4 className="text-xl font-black text-slate-900 tracking-tight">Active Patients</h4>
              </div>

              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {connections.length > 0 ? connections.map((conn) => (
                  <PatientCard 
                    key={conn.id} 
                    patientId={conn.dependentId} 
                    patientName={conn.dependentName}
                    isSelected={selectedPatient?.id === conn.dependentId}
                    onSelect={() => setSelectedPatient({ id: conn.dependentId, name: conn.dependentName })}
                  />
                )) : (
                  <div className="text-center py-8 opacity-20 border-2 border-dashed border-slate-100 rounded-3xl">
                    <Users className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-[10px] font-black uppercase tracking-widest">No patients linked yet</p>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100">
                <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4">Link New Account</p>
                <form onSubmit={handleConnect} className="space-y-3">
                  <input 
                    type="text" 
                    placeholder="Enter Patient's Invite Code..."
                    value={connectCode}
                    onChange={(e) => setConnectCode(e.target.value)}
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 text-sm font-black text-center tracking-[0.2em] placeholder:tracking-normal placeholder:font-bold"
                  />
                  <button 
                    type="submit"
                    disabled={isConnecting}
                    className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 disabled:opacity-50 active:scale-95 flex items-center justify-center gap-2"
                  >
                    {isConnecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    {isConnecting ? "Linking..." : "Link Patient Account"}
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Caregiver Dashboard Content */}
          <div className="space-y-8 h-full bg-slate-50 rounded-[3rem] overflow-hidden border border-slate-100">
            {selectedPatient ? (
              <CaregiverView patientOverride={selectedPatient} />
            ) : connections.length > 0 ? (
              <div className="theme-card p-20 text-center space-y-6 bg-slate-50/50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center min-h-[500px]">
                <div className="w-24 h-24 bg-white rounded-full shadow-lg flex items-center justify-center border border-slate-100 relative mb-2">
                   <Users className="w-10 h-10 text-slate-200" />
                   <div className="absolute top-0 right-0 w-6 h-6 bg-blue-500 rounded-full border-4 border-white animate-pulse" />
                </div>
                <div className="space-y-2">
                  <h4 className="text-2xl font-black text-slate-900 tracking-tight italic-serif">Patient Supervision Dashboard</h4>
                  <p className="text-slate-400 max-w-sm mx-auto text-sm font-medium">Select a connected family member from the sidebar to view their live health data and medication history.</p>
                </div>
                <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-[0.2em] text-blue-600/50">
                   <span>Real-time Sync</span>
                   <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />
                   <span>Secured Connection</span>
                </div>
              </div>
            ) : (
              <div className="theme-card p-16 text-center space-y-10 min-h-[600px] flex flex-col items-center justify-center bg-gradient-to-b from-white to-slate-50/50 border-2 border-dashed border-slate-200">
                <div className="relative">
                  <div className="w-32 h-32 bg-emerald-100 rounded-[2.5rem] flex items-center justify-center mx-auto mb-2 text-emerald-600 rotate-12 transition-transform hover:rotate-0 duration-500">
                    <ShieldAlert className="w-16 h-16" />
                  </div>
                  <div className="absolute -bottom-4 -right-4 w-20 h-20 bg-white rounded-3xl shadow-xl flex items-center justify-center border border-emerald-50 -rotate-12">
                    <Heart className="w-10 h-10 text-red-500 fill-red-50" />
                  </div>
                </div>
                
                <div className="space-y-4 max-w-lg">
                  <h3 className="text-3xl font-black text-slate-900 tracking-tight leading-none">Welcome, Caregiver</h3>
                  <p className="text-slate-500 text-base font-medium leading-relaxed">
                    You haven't linked any patients to your supervision account yet. Use the sidebar to enter a Patient's invite code and start monitoring their health.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full max-w-2xl text-left font-sans">
                   <div className="space-y-2">
                      <div className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">01. Live Feed</div>
                      <p className="text-xs text-slate-500 font-bold">Monitor medications and daily habits in real-time.</p>
                   </div>
                   <div className="space-y-2">
                      <div className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">02. Alert Hub</div>
                      <p className="text-xs text-slate-500 font-bold">Receive instant audio/visual notifications for SOS events.</p>
                   </div>
                   <div className="space-y-2">
                      <div className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">03. GPS Tracking</div>
                      <p className="text-xs text-slate-500 font-bold">Pinpoint your loved one's location during emergencies.</p>
                   </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function PatientCard({ patientId, patientName, isSelected, onSelect }: any) {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'users', patientId), (snap) => {
      setData(snap.data());
    });
    return unsubscribe;
  }, [patientId]);

  const lastOnline = data?.lastOnline?.toDate();
  const isOnline = lastOnline && (Date.now() - lastOnline.getTime()) < 10 * 60 * 1000;

  return (
    <button
      onClick={onSelect}
      className={cn(
        "w-full p-5 text-left flex items-center justify-between group transition-all duration-300 rounded-[1.5rem] border",
        isSelected 
          ? "bg-white border-blue-500 shadow-lg shadow-blue-50" 
          : "bg-slate-50 border-slate-50 hover:bg-white hover:border-slate-200 hover:shadow-md"
      )}
    >
      <div className="flex items-center gap-4">
        <div className="relative">
          <div className={cn(
            "w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg transition-all",
            isSelected ? "bg-blue-600 text-white" : "bg-white text-slate-900 shadow-sm"
          )}>
            {patientName[0]}
          </div>
          <div className={cn(
            "absolute -bottom-1 -right-1 w-4 h-4 border-4 border-white rounded-full",
            isOnline ? "bg-emerald-500" : "bg-slate-300"
          )} />
        </div>
        <div>
          <h4 className="font-extrabold text-slate-900 text-[13px] tracking-tight">{patientName}</h4>
          <div className="flex items-center gap-2 mt-0.5">
            <span className={cn(
               "text-[9px] font-black uppercase tracking-wider",
               isOnline ? "text-emerald-600" : "text-slate-400"
            )}>
              {isOnline ? "Online" : "Away"}
            </span>
          </div>
        </div>
      </div>
      <ChevronRight className={cn(
        "w-4 h-4 text-slate-300 transition-all",
        isSelected ? "text-blue-500 transform translate-x-1" : "group-hover:text-slate-500"
      )} />
    </button>
  );
}

function AlertMonitor({ connections }: { connections: any[] }) {
  const [alerts, setAlerts] = useState<any[]>([]);

  useEffect(() => {
    const unsubscribers = connections.map(conn => {
      return onSnapshot(doc(db, 'users', conn.dependentId), (snap) => {
        const data = snap.data();
        if (data?.sosActive) {
          // Play audible alert
          const audio = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-emergency-alert-alarm-1007.mp3');
          audio.play().catch(() => { /* Auto-play browser block */ });
          setAlerts(prev => [...prev.filter(a => a.id !== conn.dependentId), { id: conn.dependentId, ...data }]);
        } else {
          setAlerts(prev => prev.filter(a => a.id !== conn.dependentId));
        }
      });
    });

    return () => unsubscribers.forEach(unsub => unsub());
  }, [connections]);

  return (
    <div className="space-y-4">
      {alerts.length > 0 ? alerts.map((alert) => (
        <div key={alert.id} className="p-6 bg-red-500/10 border border-red-500/20 rounded-2xl space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center animate-pulse">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-red-400 text-[10px] font-black uppercase tracking-widest">Active SOS</p>
              <h4 className="font-black text-white text-lg">{alert.displayName}</h4>
            </div>
          </div>
          
          {alert.location && (
            <a 
              href={`https://www.google.com/maps?q=${alert.location.lat},${alert.location.lng}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-4 bg-white/5 rounded-xl hover:bg-white/10 transition-all group"
            >
              <MapPin className="w-5 h-5 text-red-500" />
              <div className="flex-1">
                <p className="text-white font-bold text-sm">View Location</p>
                <p className="text-white/40 text-[10px] font-mono">{alert.location.lat.toFixed(4)}, {alert.location.lng.toFixed(4)}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-white/20 group-hover:translate-x-1 transition-all" />
            </a>
          )}
        </div>
      )) : (
        <div className="text-center py-10 opacity-20">
           <Heart className="w-10 h-10 mx-auto mb-2" />
           <p className="text-[10px] font-black uppercase tracking-widest">All family members stable</p>
        </div>
      )}
    </div>
  );
}
