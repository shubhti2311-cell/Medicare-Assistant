import React, { useState, useEffect } from 'react';
import { Calendar, Clock, MapPin, ExternalLink, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { differenceInHours, formatDistanceToNow, isAfter } from 'date-fns';
import { Appointment } from '../types';
import { cn } from '../lib/utils';

interface PriorityAppointmentBannerProps {
  appointment: Appointment | null;
  onNavigateToVault?: () => void;
}

export default function PriorityAppointmentBanner({ appointment, onNavigateToVault }: PriorityAppointmentBannerProps) {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isPriority, setIsPriority] = useState(false);

  useEffect(() => {
    if (!appointment) return;

    const calculateTime = () => {
      const appDate = appointment.dateTime instanceof Date 
        ? appointment.dateTime 
        : appointment.dateTime?.toDate?.() || new Date(appointment.dateTime);
      
      const now = new Date();
      const diffHours = differenceInHours(appDate, now);
      
      if (diffHours >= 0 && diffHours < 24 && isAfter(appDate, now)) {
        setIsPriority(true);
        setTimeLeft(`Starts in ${formatDistanceToNow(appDate)}`);
      } else {
        setIsPriority(false);
      }
    };

    calculateTime();
    const interval = setInterval(calculateTime, 60000); // Update every minute
    return () => clearInterval(interval);
  }, [appointment]);

  if (!appointment || !isPriority) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: -20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className="relative group p-1 rounded-[2.5rem] bg-gradient-to-r from-orange-400 via-amber-400 to-orange-400 bg-[length:200%_auto] animate-gradient shadow-2xl shadow-orange-200"
    >
      <div className="bg-white rounded-[2.3rem] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden relative">
        {/* Decorative Background */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-orange-50 rounded-full -mr-32 -mt-32 blur-3xl opacity-50" />
        
        <div className="flex items-center gap-6 relative z-10">
          <div className="w-16 h-16 bg-orange-600 rounded-2xl flex items-center justify-center shadow-xl shadow-orange-200 animate-pulse">
            <Calendar className="w-8 h-8 text-white" />
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-orange-50 text-orange-600 rounded-full text-[9px] font-black uppercase tracking-widest border border-orange-100">
                Upcoming Soon
              </span>
              <span className="flex items-center gap-1.5 text-orange-500 text-[10px] font-black uppercase tracking-widest">
                <Clock className="w-3.5 h-3.5" />
                {timeLeft}
              </span>
            </div>
            <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none">
              {appointment.docName}
            </h3>
            <p className="text-slate-400 text-sm font-bold tracking-tight">
              {appointment.specialty} • {appointment.reason}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto relative z-10">
          <a 
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(appointment.location || appointment.docName)}`}
            target="_blank"
            rel="noreferrer"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] hover:bg-slate-800 transition-all active:scale-95"
          >
            <MapPin className="w-4 h-4" />
            Get Directions
          </a>
          
          <button 
            onClick={onNavigateToVault}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 bg-orange-50 text-orange-600 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] hover:bg-orange-100 transition-all active:scale-95 border border-orange-100"
          >
            <ExternalLink className="w-4 h-4" />
            Medical Vault
          </button>
        </div>
      </div>
      
      {/* CSS for pulsing animation if needed, but Tailwind's pulse is fine. 
          Custom gradient animation for the border:
      */}
      <style>{`
        @keyframes gradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient {
          animation: gradient 3s ease infinite;
        }
      `}</style>
    </motion.div>
  );
}
