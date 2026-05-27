import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Calendar, 
  Pill, 
  ChevronRight,
  ShieldCheck,
  Plus,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  limit, 
  Timestamp, 
  getDocs,
  doc
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './FirebaseProvider';
import { cn } from '../lib/utils';
import CaregiverAdminDashboard from './CaregiverAdminDashboard';
import CaregiverCommandCenter from './CaregiverCommandCenter';

export default function CaregiverDashboard() {
  const { user, linkCaregiverToPatient } = useAuth();
  const [connections, setConnections] = useState<any[]>([]);
  const [selectedDependent, setSelectedDependent] = useState<any>(null);
  const [isAdminDashOpen, setIsAdminDashOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [isLinking, setIsLinking] = useState(false);
  const [linkMessage, setLinkMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);

  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode || isLinking) return;
    
    setIsLinking(true);
    setLinkMessage(null);
    const result = await linkCaregiverToPatient(inviteCode);
    setIsLinking(false);
    
    if (result.success) {
      setLinkMessage({ text: result.message, type: 'success' });
      setInviteCode('');
    } else {
      setLinkMessage({ text: result.message, type: 'error' });
    }
  };

  useEffect(() => {
    if (!user) return;

    // Fetch dependent connections
    const q = query(
      collection(db, 'connections'),
      where('caregiverId', '==', user.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      const conn = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setConnections(conn);
      if (conn.length > 0 && !selectedDependent) {
        setSelectedDependent(conn[0]);
      }
    });

    return unsub;
  }, [user]);

  if (isAdminDashOpen && selectedDependent) {
    return (
      <CaregiverAdminDashboard 
        dependentId={selectedDependent.dependentId}
        dependentName={selectedDependent.dependentName}
        onBack={() => setIsAdminDashOpen(false)}
      />
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Switcher Header if multiple connections */}
      {connections.length > 1 && (
        <header className="theme-card !p-4 flex items-center justify-between">
          <h2 className="text-xs font-black uppercase tracking-widest text-slate-400">Switch Patient</h2>
          <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl">
            {connections.map((conn) => (
              <button
                key={conn.id}
                onClick={() => setSelectedDependent(conn)}
                className={cn(
                  "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                  selectedDependent?.id === conn.id ? "bg-white text-blue-600 shadow-sm" : "text-slate-500"
                )}
              >
                {conn.dependentName}
              </button>
            ))}
          </div>
        </header>
      )}

      {selectedDependent ? (
        <div className="relative">
          <CaregiverCommandCenter 
            dependentId={selectedDependent.dependentId}
            dependentName={selectedDependent.dependentName}
          />
          
          {/* Admin Floating Overlay Trigger */}
          <button 
            onClick={() => setIsAdminDashOpen(true)}
            className="fixed bottom-24 right-6 z-50 bg-slate-900 text-white p-4 rounded-3xl shadow-2xl flex items-center gap-3 hover:scale-105 transition-all group"
          >
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span className="text-[10px] font-black uppercase tracking-widest pr-2">Command Options</span>
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="theme-card py-24 text-center">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-slate-300" />
            <h2 className="text-xl font-black text-slate-900">No Linked Patients</h2>
            <p className="text-slate-500 mt-2">Connect with a family member to start monitoring.</p>
          </div>

          <div className="max-w-md mx-auto">
            <div className="bg-blue-600 rounded-[2.5rem] p-8 text-white space-y-6 shadow-2xl shadow-blue-200">
               <div className="flex items-center gap-4">
                 <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center border border-white/20">
                    <Plus className="w-6 h-6 text-white" />
                 </div>
                 <div className="space-y-1">
                   <h3 className="text-lg font-black tracking-tight leading-none">Connect Patient</h3>
                   <p className="text-white/60 text-xs font-medium">Enter the 6-digit invite code provided by your patient.</p>
                 </div>
               </div>

               <form onSubmit={handleLink} className="space-y-4">
                  <div className="relative">
                    <input 
                      type="text" 
                      maxLength={6}
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                      placeholder="XXXXXX"
                      className="w-full bg-white/10 border border-white/20 rounded-2xl py-4 px-6 text-center text-3xl font-black tracking-[0.5em] placeholder:text-white/20 focus:outline-none focus:ring-4 focus:ring-white/10 transition-all text-white"
                    />
                  </div>

                  {linkMessage && (
                    <div className={cn(
                      "p-4 rounded-xl text-xs font-bold text-center animate-in fade-in slide-in-from-top-2",
                      linkMessage.type === 'success' ? "bg-emerald-500/20 text-emerald-100" : "bg-red-500/20 text-red-100"
                    )}>
                      {linkMessage.text}
                    </div>
                  )}

                  <button 
                    type="submit"
                    disabled={isLinking || inviteCode.length < 6}
                    className="w-full bg-white text-blue-600 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-white/90 active:scale-95 transition-all disabled:opacity-50"
                  >
                    {isLinking ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : "Verify & Link Account"}
                  </button>
               </form>

               <div className="text-center pt-2">
                 <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Secure Identity Link</p>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
