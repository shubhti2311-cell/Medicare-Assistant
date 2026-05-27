import React from 'react';
import { 
  Home, 
  Pill, 
  FileBox, 
  Users, 
  Activity,
  PhoneCall
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

interface MobileToolBarProps {
  activeTab: string;
  onTabChange: (id: string) => void;
  userRole: 'caregiver' | 'dependent';
}

export default function MobileToolBar({ activeTab, onTabChange, userRole }: MobileToolBarProps) {
  const navItems = [
    { id: userRole === 'caregiver' ? 'dashboard' : 'home', label: 'Home', icon: Home },
    { id: 'alarms', label: 'Meds', icon: Pill },
    { id: 'sos', label: 'SOS', icon: PhoneCall, isSos: true },
    { id: 'vault', label: 'Vault', icon: FileBox },
    { id: 'accounts', label: 'Circle', icon: Users },
  ];

  return (
    <nav className="md:hidden fixed bottom-6 left-4 right-4 z-[60] bg-slate-900/90 backdrop-blur-2xl rounded-[2.5rem] p-3 shadow-2xl border border-white/10 ring-1 ring-black/5">
      <div className="flex items-center justify-around gap-1 relative">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          
          if (item.isSos) {
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className="relative -top-8 bg-red-600 w-16 h-16 rounded-full flex items-center justify-center shadow-2xl shadow-red-500/40 border-4 border-slate-900 active:scale-95 transition-all"
              >
                <div className="absolute inset-0 bg-white/20 rounded-full animate-ping pointer-events-none" />
                <item.icon className="w-7 h-7 text-white" />
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "flex flex-col items-center justify-center py-2 px-4 rounded-2xl transition-all duration-300 relative group",
                isActive ? "text-blue-400" : "text-white/40 hover:text-white/60"
              )}
            >
              <item.icon className={cn(
                "w-6 h-6 mb-1 transition-transform group-active:scale-90",
                isActive && "scale-110"
              )} />
              <span className={cn(
                "text-[9px] font-black uppercase tracking-widest",
                isActive ? "opacity-100" : "opacity-0 scale-75"
              )}>
                {item.label}
              </span>
              
              {isActive && (
                <motion.div 
                  layoutId="activeTab"
                  className="absolute -bottom-1 w-1.5 h-1.5 bg-blue-400 rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
