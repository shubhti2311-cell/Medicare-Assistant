import React, { useState } from 'react';
import { useAuth } from './FirebaseProvider';
import { Mail, Lock, User, Loader2, ArrowRight, ShieldCheck, HeartPulse } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export default function Signup({ onSwitchToLogin }: { onSwitchToLogin: () => void }) {
  const { signUp, signInWithGoogle, authError, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<'patient' | 'caregiver'>('patient');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await signUp(email, password, displayName, role);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-md w-full mx-auto"
    >
      <div className="bg-white rounded-[2.5rem] p-10 shadow-2xl shadow-blue-100 border border-slate-100 space-y-8 text-slate-800">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Join HealthBridge</h2>
          <p className="text-slate-500 font-medium text-sm">Select your journey and secure your health data</p>
        </div>

        {authError && (
          <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-xs font-bold animate-shake">
            {authError}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <button 
            type="button"
            onClick={() => setRole('patient')}
            className={cn(
              "p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-3 text-center",
              role === 'patient' 
                ? "border-blue-600 bg-blue-50/50 shadow-lg shadow-blue-100 ring-4 ring-blue-50" 
                : "border-slate-50 bg-slate-50 text-slate-400 grayscale hover:grayscale-0 hover:bg-slate-100"
            )}
          >
            <div className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center",
              role === 'patient' ? "bg-blue-600 text-white" : "bg-white text-slate-300"
            )}>
              <HeartPulse className="w-6 h-6" />
            </div>
            <span className="text-xs font-black uppercase tracking-widest">Patient</span>
          </button>

          <button 
            type="button"
            onClick={() => setRole('caregiver')}
            className={cn(
              "p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-3 text-center",
              role === 'caregiver' 
                ? "border-blue-600 bg-blue-50/50 shadow-lg shadow-blue-100 ring-4 ring-blue-50" 
                : "border-slate-50 bg-slate-50 text-slate-400 grayscale hover:grayscale-0 hover:bg-slate-100"
            )}
          >
            <div className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center",
              role === 'caregiver' ? "bg-blue-600 text-white" : "bg-white text-slate-300"
            )}>
              <ShieldCheck className="w-6 h-6" />
            </div>
            <span className="text-xs font-black uppercase tracking-widest">Caregiver</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-2">Full Name</label>
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-blue-600 transition-colors" />
              <input 
                type="text" 
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Sarah Johnson"
                className="w-full pl-12 pr-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-100 font-medium text-slate-700 placeholder:text-slate-300 transition-all"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-2">Email Address</label>
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-blue-600 transition-colors" />
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-12 pr-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-100 font-medium text-slate-700 placeholder:text-slate-300 transition-all"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-2">Password</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-blue-600 transition-colors" />
              <input 
                type="password" 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 characters"
                minLength={8}
                className="w-full pl-12 pr-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-100 font-medium text-slate-700 placeholder:text-slate-300 transition-all"
              />
            </div>
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-50 shadow-xl"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Create Account <ArrowRight className="w-4 h-4" /></>}
          </button>
        </form>

        <div className="relative py-4">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100" /></div>
          <div className="relative flex justify-center text-[10px] font-black uppercase tracking-widest text-slate-300"><span className="bg-white px-4">Or sign up with</span></div>
        </div>

        <button 
          onClick={() => signInWithGoogle(role)}
          className="w-full flex items-center justify-center gap-3 bg-white border border-slate-200 text-slate-600 py-4 rounded-2xl font-bold text-sm hover:bg-slate-50 transition-all active:scale-95 shadow-sm"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
          Google Account
        </button>

        <p className="text-center text-sm font-medium text-slate-500">
          Already have an account? {' '}
          <button onClick={onSwitchToLogin} className="text-blue-600 font-bold hover:underline">Sign in</button>
        </p>
      </div>
    </motion.div>
  );
}
