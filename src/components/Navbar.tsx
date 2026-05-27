import React, { useState } from 'react';
import { 
  Home, 
  FileBox, 
  MessageSquare, 
  User as UserIcon, 
  LayoutDashboard, 
  Users, 
  Bell, 
  Settings,
  ChevronDown,
  Activity,
  LogOut,
  Palette,
  MapPin
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from './FirebaseProvider';

interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
}

interface NavbarProps {
  activeTab: string;
  onTabChange: (id: string) => void;
  userRole: 'caregiver' | 'dependent';
  onRoleSwitch: (role: 'caregiver' | 'dependent') => void;
  onOpenCustomizer: () => void;
}

export default function Navbar({ activeTab, onTabChange, userRole, onRoleSwitch, onOpenCustomizer }: NavbarProps) {
  const { user, profile, logout } = useAuth();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const dependentNav: NavItem[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'vault', label: 'My Vault', icon: FileBox },
    { id: 'pharmacy', label: 'Pharmacy', icon: MapPin },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  const caregiverNav: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'accounts', label: 'Accounts', icon: Users },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const navItems = userRole === 'caregiver' ? caregiverNav : dependentNav;

  return (
    <nav className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20">
          {/* Logo */}
          <div className="flex items-center">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => onTabChange('home')}>
              <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-black tracking-tight text-slate-800">HealthBridge</span>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:ml-10 md:flex md:space-x-4">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={cn(
                    "inline-flex items-center px-4 py-2 rounded-2xl text-sm font-bold transition-all duration-200",
                    activeTab === item.id 
                      ? "text-blue-600 bg-blue-50" 
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                  )}
                >
                  <item.icon className="w-4 h-4 mr-2" />
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* UI Customizer */}
            <button
              onClick={onOpenCustomizer}
              className="p-3 bg-slate-50 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all group"
              title="UI Personalization"
            >
              <Palette className="w-5 h-5 group-hover:rotate-12 transition-transform" />
            </button>

            {/* User Switcher (Testing) */}
            <div className="hidden sm:flex items-center bg-slate-100 p-1 rounded-2xl">
              <button
                onClick={() => onRoleSwitch('dependent')}
                className={cn(
                  "px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                  userRole === 'dependent' ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                )}
              >
                Dependent
              </button>
              <button
                onClick={() => onRoleSwitch('caregiver')}
                className={cn(
                  "px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                  userRole === 'caregiver' ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                )}
              >
                Caregiver
              </button>
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center gap-3 pl-3 py-1 pr-1 bg-white border border-slate-100 rounded-2xl hover:border-slate-200 transition-all"
              >
                <div className="text-right hidden lg:block">
                  <div className="text-xs font-bold text-slate-900">{profile?.displayName || user?.displayName || 'User'}</div>
                  <div className="text-[10px] text-slate-400 capitalize">{userRole}</div>
                </div>
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="" className="w-9 h-9 rounded-xl object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center">
                    <UserIcon className="w-5 h-5 text-blue-600" />
                  </div>
                )}
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </button>

              {isProfileOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsProfileOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white shadow-2xl border border-slate-100 z-20 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-4 border-b border-slate-50">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Signed in as</p>
                      <p className="text-sm font-bold text-slate-900 truncate">{user?.email}</p>
                    </div>
                    <div className="p-2">
                      <button 
                        onClick={() => {
                          logout();
                          setIsProfileOpen(false);
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 text-sm font-bold text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Mobile Navigation (Roles Switcher on Mobile) */}
      <div className="sm:hidden border-t border-slate-100 bg-white p-2 flex justify-center gap-2">
        <button
          onClick={() => onRoleSwitch('dependent')}
          className={cn(
            "flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest",
            userRole === 'dependent' ? "bg-blue-600 text-white" : "bg-slate-50 text-slate-500"
          )}
        >
          Dependent View
        </button>
        <button
          onClick={() => onRoleSwitch('caregiver')}
          className={cn(
            "flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest",
            userRole === 'caregiver' ? "bg-blue-600 text-white" : "bg-slate-50 text-slate-500"
          )}
        >
          Caregiver View
        </button>
      </div>
    </nav>
  );
}
