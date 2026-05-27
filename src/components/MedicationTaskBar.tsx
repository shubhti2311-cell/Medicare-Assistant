import React, { useState } from 'react';
import { 
  Circle, 
  CheckCircle2, 
  Clock, 
  Pill,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { Timestamp, updateDoc, doc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

interface MedicationTaskBarProps {
  id: string; // alarmId
  medicineName: string;
  dosage?: string;
  time: string; // HH:mm
  isTaken: boolean;
  isOverdue: boolean;
  userId: string;
  logId?: string; // If a log already exists
}

export default function MedicationTaskBar({ 
  id, 
  medicineName, 
  dosage, 
  time, 
  isTaken, 
  isOverdue,
  userId,
  logId
}: MedicationTaskBarProps) {
  const [isTicking, setIsTicking] = useState(false);

  const handleComplete = async () => {
    if (isTaken || isTicking) return;
    setIsTicking(true);

    // 1. Local animation delay (Wait for 500ms so user sees the "Tick")
    setTimeout(async () => {
      try {
        if (logId) {
          // Update existing log
          await updateDoc(doc(db, 'medication_logs', logId), {
            status: 'taken',
            takenAt: serverTimestamp()
          });
        } else {
          // Create new log for today
          const [hours, minutes] = time.split(':');
          const timeDue = new Date();
          timeDue.setHours(parseInt(hours), parseInt(minutes), 0, 0);

          await addDoc(collection(db, 'medication_logs'), {
            patientId: userId,
            alarmId: id,
            medicineName,
            dosage: dosage || '1 dose',
            timeDue: Timestamp.fromDate(timeDue),
            status: 'taken',
            takenAt: serverTimestamp(),
            loggedAt: serverTimestamp()
          });
        }

        // Also update the alarm's lastTaken for general tracking
        await updateDoc(doc(db, 'alarms', id), {
          lastTaken: serverTimestamp(),
          status: 'taken' // Updating status on alarm as requested
        });

      } catch (error) {
        console.error('Failed to mark as taken:', error);
      } finally {
        setIsTicking(false);
      }
    }, 500);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={cn(
        "w-full bg-white rounded-2xl shadow-sm border transaction-all duration-300 p-4 md:p-6 flex items-center justify-between gap-4 group",
        isOverdue && !isTaken ? "border-orange-500 bg-orange-50/10" : "border-slate-100",
        isTaken && "opacity-60 bg-slate-50 border-emerald-100"
      )}
    >
      {/* Left: Medicine Name */}
      <div className="flex items-center gap-4 flex-1">
        <div className={cn(
          "w-12 h-12 rounded-xl flex items-center justify-center transition-all",
          isTaken ? "bg-emerald-100 text-emerald-600" : 
          isOverdue ? "bg-orange-100 text-orange-600" : "bg-blue-50 text-blue-600"
        )}>
          <Pill className="w-6 h-6" />
        </div>
        <div className="flex flex-col">
          <h3 className={cn(
            "text-lg font-black tracking-tight transition-all",
            isTaken ? "text-slate-400 line-through" : "text-slate-900"
          )}>
            {medicineName}
          </h3>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
            {isTaken ? "Completed" : isOverdue ? "Overdue" : "Scheduled"}
          </p>
        </div>
      </div>

      {/* Center: Dosage & Time */}
      <div className="hidden md:flex flex-col items-center flex-1">
        <div className="flex items-center gap-2 text-slate-400">
          <Clock className="w-4 h-4" />
          <span className="text-xl font-black text-slate-900 tracking-tighter">{time}</span>
        </div>
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
          {dosage || '1 Dose'}
        </p>
      </div>

      {/* Right: Tick Interaction */}
      <button
        onClick={handleComplete}
        disabled={isTaken || isTicking}
        className={cn(
          "w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all duration-500 active:scale-90 relative",
          isTaken 
            ? "bg-emerald-500 border-emerald-500 shadow-lg shadow-emerald-200" 
            : "border-blue-600 hover:bg-blue-50"
        )}
      >
        <AnimatePresence mode="wait">
          {isTaken ? (
            <motion.div
              key="checked"
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              className="text-white"
            >
              <Check className="w-7 h-7 stroke-[4px]" />
            </motion.div>
          ) : (
            <motion.div
              key="unchecked"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-blue-600"
            >
              <Circle className="w-8 h-8 opacity-20" />
            </motion.div>
          )}
        </AnimatePresence>
        
        {isTicking && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </button>
    </motion.div>
  );
}
