import React, { useState, useEffect } from 'react';
import { 
  PhoneCall, 
  MapPin, 
  Activity,
  Home,
  LayoutDashboard,
  FileBox,
  MessageSquare,
  Users,
  Bell,
  Settings,
  Pill,
  ClipboardList,
  UserRoundSearch,
  LogOut,
  LogIn,
  Palette,
  ShieldAlert,
  ShieldCheck,
  Calendar,
  PanelLeftClose,
  PanelLeft,
  HeartPulse,
  Stethoscope
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth, UserProfile } from './FirebaseProvider';
import Navbar from './Navbar';
import Customizer from './Customizer';
import DependentHomeScreen from './DependentHomeScreen';
import CaregiverDashboard from './CaregiverDashboard';
import MedicalVault from './MedicalVault';
import NotificationCenter from './NotificationCenter';
import FamilyCircle from './FamilyCircle';
import DoctorLocator from './DoctorLocator';
import PharmacyLocator from './PharmacyLocator';
import MedicationAlarms from './MedicationAlarms';
import AppointmentManager from './AppointmentManager';
import SymptomChecker from './SymptomChecker';
import EmergencySOS from './EmergencySOS';
import MedicineChecker from './MedicineChecker';
import MedScheduleSidebar from './MedScheduleSidebar';
import Login from './Login';
import Signup from './Signup';
import MobileToolBar from './MobileToolBar';
import AppAssistantModal from './AppAssistantModal';
import { cn } from '../lib/utils';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';

export default function Layout() {
  const { user, profile, loading, signIn, logout, authError, linkCaregiverToPatient, updateProfile } = useAuth();
  
  // UI Customizer state
  const [theme, setTheme] = useState('clinical');
  const [vibe, setVibe] = useState('modern-sash');
  const [density, setDensity] = useState('spacious');
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isRightSidebarCollapsed, setIsRightSidebarCollapsed] = useState(false);

  // App state
  const [activeTab, setActiveTab] = useState('home');
  const [authView, setAuthView] = useState<'login' | 'signup'>('login');
  const [inviteCode, setInviteCode] = useState('');
  const [linkStatus, setLinkStatus] = useState<{ type: 'idle' | 'loading' | 'success' | 'error', message: string }>({ type: 'idle', message: '' });

  // Sync role with profile and redirect
  useEffect(() => {
    if (profile?.role) {
      if (profile.role === 'patient') {
        setActiveTab('home');
      } else if (profile.role === 'caregiver') {
        setActiveTab('dashboard');
      }
    }
  }, [profile?.role]);

  const handleLink = async () => {
    if (!inviteCode) return;
    setLinkStatus({ type: 'loading', message: 'Linking accounts...' });
    const result = await linkCaregiverToPatient(inviteCode);
    if (result.success) {
      setLinkStatus({ type: 'success', message: result.message });
      setInviteCode('');
    } else {
      setLinkStatus({ type: 'error', message: result.message });
    }
    setTimeout(() => setLinkStatus({ type: 'idle', message: '' }), 5000);
  };

  const renderContent = () => {
    // If not loaded yet
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <div className="w-16 h-16 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
          <p className="text-sm font-black uppercase tracking-widest text-slate-400">Initializing HealthBridge...</p>
        </div>
      );
    }

    if (!user) {
      return (
        <div className="flex flex-col items-center justify-center py-12 px-4 animate-in fade-in slide-in-from-bottom-4 duration-700 w-full max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center w-full">
            <div className="space-y-12 text-center lg:text-left order-2 lg:order-1">
              <div className="space-y-6">
                <div className="w-20 h-20 bg-blue-600 rounded-[2rem] flex items-center justify-center shadow-2xl shadow-blue-200 mx-auto lg:mx-0">
                  <HeartPulse className="w-10 h-10 text-white" />
                </div>
                <h1 className="text-6xl font-black text-slate-900 tracking-tight leading-[1.1]">
                  HealthBridge <br />
                  <span className="text-blue-600 italic">Connected Care.</span>
                </h1>
                <p className="text-slate-500 text-xl font-medium leading-relaxed max-w-lg">
                  The unified companion for patients and caregivers. Secure, collaborative, and life-saving.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-8 border-t border-slate-100 pt-12">
                 <div className="space-y-2">
                   <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                   <p className="text-sm font-black text-slate-900 uppercase tracking-widest leading-none">HIPAA Safe</p>
                   <p className="text-xs text-slate-400 font-bold tracking-tight">Enterprise grade encryption for health data.</p>
                 </div>
                 <div className="space-y-2">
                   <div className="w-2 h-2 bg-blue-500 rounded-full" />
                   <p className="text-sm font-black text-slate-900 uppercase tracking-widest leading-none">Real-time Sync</p>
                   <p className="text-xs text-slate-400 font-bold tracking-tight">Instant alerts for medication and SOS events.</p>
                 </div>
              </div>
            </div>

            <div className="order-1 lg:order-2">
              {authView === 'login' ? (
                <Login onSwitchToSignup={() => setAuthView('signup')} />
              ) : (
                <Signup onSwitchToLogin={() => setAuthView('login')} />
              )}
            </div>
          </div>
        </div>
      );
    }

    if (user && !profile) {
      return (
        <div className="flex flex-col items-center justify-center py-24 px-4 space-y-8 animate-in fade-in duration-700 text-center max-w-md mx-auto">
          <div className="w-20 h-20 bg-blue-600 rounded-[2rem] flex items-center justify-center shadow-2xl shadow-blue-200">
            <HeartPulse className="w-10 h-10 text-white" />
          </div>
          <div className="space-y-4">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">One Last Step</h2>
            <p className="text-slate-500 font-medium">We couldn't find a health profile for you. Please select your role to continue.</p>
          </div>
          
          <div className="grid grid-cols-2 gap-4 w-full">
            <button 
              onClick={() => updateProfile({ role: 'patient', displayName: user.displayName || 'User', email: user.email || '', uid: user.uid })}
              className="p-6 rounded-3xl border-2 border-slate-100 bg-white hover:border-blue-600 transition-all flex flex-col items-center gap-3"
            >
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                <HeartPulse className="w-5 h-5" />
              </div>
              <span className="text-xs font-black uppercase tracking-widest">Patient</span>
            </button>
            <button 
              onClick={() => updateProfile({ role: 'caregiver', displayName: user.displayName || 'User', email: user.email || '', uid: user.uid })}
              className="p-6 rounded-3xl border-2 border-slate-100 bg-white hover:border-blue-600 transition-all flex flex-col items-center gap-3"
            >
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="text-xs font-black uppercase tracking-widest">Caregiver</span>
            </button>
          </div>

          <button onClick={logout} className="text-sm font-bold text-slate-400 hover:text-slate-600">
            Sign out and try again
          </button>
        </div>
      );
    }

    switch (activeTab) {
      case 'home': return <DependentHomeScreen onNavigate={setActiveTab} />;
      case 'dashboard': return <CaregiverDashboard />;
      case 'vault': return <MedicalVault />;
      case 'accounts': return <FamilyCircle />;
      case 'notifications': return <div className="space-y-6"><h2 className="text-2xl font-black">All Notifications</h2><NotificationCenter onNavigateToHistory={() => setActiveTab('appointments')} /></div>;
      case 'profile':
      case 'settings': return <FamilyCircle />; // Linking settings to FamilyCircle for now as it handles profile
      case 'doctors': return <DoctorLocator initialSearch={''} />;
      case 'pharmacy': return <PharmacyLocator />;
      case 'alarms': return <MedicationAlarms />;
      case 'appointments': return <AppointmentManager />;
      case 'symptoms': return <SymptomChecker onNavigate={() => {
        setActiveTab('doctors');
      }} />;
      case 'med_checker': return <MedicineChecker />;
      case 'sos': return <EmergencySOS />;
      default: return profile?.role === 'caregiver' ? <CaregiverDashboard /> : <DependentHomeScreen onNavigate={setActiveTab} />;
    }
  };

  const userRole = profile?.role || 'patient';

  const fullNavItems = [
    { id: 'home', label: 'Dashboard', icon: Home },
    { id: 'accounts', label: 'Circle', icon: Users },
    { id: 'med_checker', label: 'Medications', icon: Pill },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'dashboard', label: 'Caregiver', icon: LayoutDashboard },
    { id: 'alarms', label: 'Alarms', icon: Bell },
    { id: 'vault', label: 'Health Vault', icon: FileBox },
    { id: 'symptoms', label: 'Symptom Checker', icon: Stethoscope },
  ];

  return (
    <div 
      className="min-h-screen flex flex-col md:flex-row overflow-hidden"
      data-theme={theme}
      data-vibe={vibe}
      data-density={density}
    >
      {/* Side Toolbar */}
      <aside className={cn(
        "hidden md:flex flex-col bg-white border-r border-slate-100 h-screen sticky top-0 py-8 px-4 items-start gap-8 shadow-sm z-50 overflow-y-auto shrink-0 transition-all duration-500",
        isSidebarCollapsed ? "w-20 items-center" : "w-64"
      )}>
        <div className={cn("flex items-center w-full", isSidebarCollapsed ? "justify-center" : "justify-between px-2")}>
          {!isSidebarCollapsed && (
            <div 
              className="flex items-center gap-3 cursor-pointer"
              onClick={() => setActiveTab(profile?.role === 'caregiver' ? 'dashboard' : 'home')}
            >
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200 active:scale-95 transition-transform">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-black tracking-tight text-slate-800 leading-none">HealthHub</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Medical Dashboard</span>
              </div>
            </div>
          )}
          {isSidebarCollapsed && (
            <Activity className="w-8 h-8 text-blue-600 cursor-pointer" onClick={() => setIsSidebarCollapsed(false)} />
          )}
          <button 
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-2 hover:bg-slate-50 text-slate-400 hover:text-blue-600 rounded-xl transition-all"
            title={isSidebarCollapsed ? "Expand Sidebar" : "Hide Sidebar"}
          >
            {isSidebarCollapsed ? <PanelLeft className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex flex-col gap-2 w-full">
          {fullNavItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "group relative flex items-center rounded-xl transition-all duration-300 w-full text-left",
                isSidebarCollapsed ? "justify-center p-3" : "gap-4 px-4 py-3",
                activeTab === item.id 
                  ? "bg-blue-600 text-white shadow-xl shadow-blue-200" 
                  : "text-slate-500 hover:text-blue-600 hover:bg-blue-50/50"
              )}
            >
              <item.icon className={cn("w-5 h-5", activeTab === item.id ? "text-white" : "text-slate-400 group-hover:text-blue-600")} />
              {!isSidebarCollapsed && (
                <span className="text-sm font-bold tracking-tight">
                  {item.label}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-4 w-full px-2 pb-4 shrink-0">
          <div className="h-px bg-slate-50 w-full mb-2" />
          {user ? (
            <button 
               onClick={logout}
               className={cn(
                 "flex items-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all group w-full",
                 isSidebarCollapsed ? "justify-center p-3" : "gap-4 px-3 py-2"
               )}
            >
               <LogOut className="w-5 h-5" />
               {!isSidebarCollapsed && <span className="text-sm font-bold">Sign Out</span>}
            </button>
          ) : (
            <button 
               onClick={() => signIn()}
               className={cn(
                 "flex items-center text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all group w-full",
                 isSidebarCollapsed ? "justify-center p-3" : "gap-4 px-3 py-2"
               )}
            >
               <LogIn className="w-5 h-5" />
               {!isSidebarCollapsed && <span className="text-sm font-bold text-slate-600">Sign In</span>}
            </button>
          )}
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-screen overflow-hidden w-full relative">
        <div className="flex-1 flex flex-row overflow-hidden relative">
          <main className="flex-1 overflow-y-auto w-full relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-16 pb-32">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab + userRole}
                  initial={{ opacity: 0, scale: 0.98, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98, y: -10 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                >
                  {renderContent()}
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
          
          {user && activeTab !== 'sos' && (
            <MedScheduleSidebar 
              onAddClick={() => setActiveTab('alarms')} 
              isCollapsed={isRightSidebarCollapsed}
              onToggle={() => setIsRightSidebarCollapsed(!isRightSidebarCollapsed)}
            />
          )}
        </div>

        {/* Persistent SOS Footer - Desktop Only */}
      <footer className={cn(
        "hidden md:block fixed bottom-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-t border-slate-100 p-4 shadow-[0_-10px_50px_rgba(0,0,0,0.05)] transition-all",
        isSidebarCollapsed ? "md:left-20" : "md:left-64",
        isRightSidebarCollapsed ? "xl:right-20" : "xl:right-80"
      )}>
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-4">
           {/* Pulsating SOS Button */}
           <button 
             onClick={() => setActiveTab('sos')}
             className="w-full max-w-sm group relative flex items-center justify-center gap-3 bg-red-600 text-white py-2 px-6 rounded-xl shadow-xl shadow-red-200 hover:bg-red-700 transition-all active:scale-95 overflow-hidden"
           >
             <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity" />
             <div className="absolute inset-0 animate-ping bg-red-600 rounded-xl opacity-20 pointer-events-none" />
             <PhoneCall className="w-5 h-5 animate-pulse" />
             <span className="font-black text-sm uppercase tracking-tight">🚨 Ambulance</span>
             <span className="hidden sm:inline-block text-[9px] font-bold opacity-60 uppercase tracking-widest ml-3 border-l border-white/20 pl-3">Send GPS</span>
           </button>

           <div className="hidden lg:flex items-center gap-6 pr-4">
              <div className="flex flex-col items-end">
                 <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">System Status</span>
                 <span className="text-xs font-bold text-emerald-500 uppercase tracking-widest">Encypted & Secured</span>
              </div>
              <div className="h-8 w-px bg-slate-100" />
              <div className="flex items-center gap-2 text-slate-500">
                 <MapPin className="w-4 h-4" />
                 <span className="text-[10px] font-bold">40.7128° N, 74.0060° W</span>
              </div>
           </div>
        </div>
      </footer>

      {/* Global Background Elements */}
      <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-blue-50/50 blur-[120px]" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] rounded-full bg-emerald-50/50 blur-[120px]" />
      </div>

      </div>

      {!activeTab.includes('notifications') && (
        <NotificationCenter onNavigateToHistory={() => setActiveTab('appointments')} />
      )}
      
      <MobileToolBar 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        userRole={userRole as 'caregiver' | 'dependent'} 
      />

      <Customizer 
        isOpen={isCustomizerOpen} 
        onClose={() => setIsCustomizerOpen(false)}
        theme={theme}
        onThemeChange={setTheme}
        vibe={vibe}
        onVibeChange={setVibe}
        density={density}
        onDensityChange={setDensity}
      />

      {/* In-App Assistive Chatbot for elderly patients and caregivers */}
      {user && (
        <AppAssistantModal 
          onNavigate={setActiveTab} 
          currentTab={activeTab} 
        />
      )}
    </div>
  );
}

