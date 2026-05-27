import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  Plus, 
  Pill, 
  CheckCircle2, 
  AlertCircle,
  PanelLeft,
  PanelRightClose,
  PanelRight,
  ChevronRight
} from 'lucide-react';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './FirebaseProvider';
import { cn } from '../lib/utils';
import { MedicationReminder } from '../types';

interface MedScheduleSidebarProps {
  onAddClick: () => void;
  isCollapsed?: boolean;
  onToggle?: () => void;
}

export default function MedScheduleSidebar({ onAddClick, isCollapsed = false, onToggle }: MedScheduleSidebarProps) {
  const { user } = useAuth();
  const [pendingMeds, setPendingMeds] = useState<MedicationReminder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    // First fetch all active alarms for the user
    const qAlarms = query(
      collection(db, 'alarms'),
      where('userId', '==', user.uid),
      where('active', '==', true)
    );

    const unsubscribeAlarms = onSnapshot(qAlarms, (alarmsSnap) => {
      const allAlarms = alarmsSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      })) as MedicationReminder[];

      // Fetch logs for today to see what's already taken
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      const qLogs = query(
        collection(db, 'medication_logs'),
        where('patientId', '==', user.uid),
        where('status', '==', 'taken'),
        where('timeDue', '>=', Timestamp.fromDate(startOfToday))
      );

      const unsubscribeLogs = onSnapshot(qLogs, (logsSnap) => {
        const takenMedsIds = new Set(logsSnap.docs.map(doc => doc.data().alarmId));
        
        // Filter out taken meds
        const untaken = allAlarms.filter(med => !takenMedsIds.has(med.id));
        
        // Sort by time (time is usually a string like "08:00")
        untaken.sort((a, b) => a.time.localeCompare(b.time));
        
        setPendingMeds(untaken);
        setLoading(false);
      });

      return () => unsubscribeLogs();
    });

    return () => unsubscribeAlarms();
  }, [user]);

  if (loading) return null;

  return (
    <aside className={cn(
      "hidden xl:flex flex-col bg-slate-50 border-l border-slate-100 h-screen sticky top-0 shrink-0 overflow-y-auto custom-scrollbar transition-all duration-500",
      isCollapsed ? "w-20 items-center p-4 px-2" : "w-80 p-8"
    )}>
      <div className={cn(
        "flex items-center justify-between mb-8 w-full",
        isCollapsed && "flex-col gap-6"
      )}>
        {!isCollapsed ? (
          <div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight">Today's Schedule</h3>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">Medication Tracking</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Clock className="w-8 h-8 text-blue-600" />
            <div className="h-px w-8 bg-slate-200 my-2" />
          </div>
        )}
        <div className={cn("flex items-center gap-2", isCollapsed && "flex-col")}>
          <button 
            onClick={onAddClick}
            className="p-2 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-100 hover:scale-105 active:scale-95 transition-all"
            title="Add Medication"
          >
            <Plus className="w-5 h-5" />
          </button>
          {onToggle && (
            <button 
              onClick={onToggle}
              className="p-2 hover:bg-slate-100 text-slate-400 hover:text-blue-600 rounded-xl transition-all"
              title={isCollapsed ? "Expand" : "Collapse"}
            >
              {isCollapsed ? <PanelRight className="w-5 h-5" /> : <PanelRightClose className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {!isCollapsed ? (
        <div className="space-y-4">
          {pendingMeds.length > 0 ? (
            pendingMeds.map((med) => (
              <div 
                key={med.id}
                className="group p-5 bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-100 transition-all cursor-pointer"
                onClick={onAddClick}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                      <Pill className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-black text-slate-800 text-sm leading-tight">{med.medicineName}</h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{med.dosage}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                     <div className="px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-[9px] font-black uppercase tracking-widest border border-amber-100">
                       Pending
                     </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-50">
                  <div className="flex items-center gap-2 text-slate-500">
                    <Clock className="w-3.5 h-3.5" />
                    <span className="text-xs font-black tracking-tight">{med.time}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                </div>
              </div>
            ))
          ) : (
            <div className="py-12 text-center space-y-4">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto border border-slate-100 shadow-sm">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-black text-slate-800">All set for now!</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">No pending medications</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 mt-4">
          {pendingMeds.length > 0 && (
            <div className="relative">
              <div className="w-12 h-12 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-center text-blue-600">
                <Pill className="w-6 h-6" />
              </div>
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-slate-50">
                {pendingMeds.length}
              </div>
            </div>
          )}
        </div>
      )}

      {!isCollapsed && (
        <div className="mt-8 p-6 bg-blue-600 rounded-[2.5rem] text-white relative overflow-hidden shadow-xl shadow-blue-100">
          <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-12 -mt-12" />
          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-blue-200" />
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-100 underline decoration-blue-300">Safety Tip</span>
            </div>
            <p className="text-sm font-bold leading-relaxed">
              Always remember to take your medication with a glass of water unless specified otherwise.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}
