import React, { useState, useEffect } from 'react';
import { Bell, Calendar, Clock, X, Info, Pill, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from './FirebaseProvider';
import { collection, query, where, onSnapshot, Timestamp, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Appointment } from '../types';
import { cn } from '../lib/utils';

export default function NotificationCenter({ onNavigateToHistory }: { onNavigateToHistory: () => void }) {
  const { user } = useAuth();
  const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([]);
  const [pendingMeds, setPendingMeds] = useState<any[]>([]);
  const [showNotification, setShowNotification] = useState(false);
  // Store notified keys as docId + threshold (e.g., "DOC123_6" or "MED_logId")
  const [notifiedKeys, setNotifiedKeys] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;

    // --- Medication Alarm Listener ---
    const qMeds = query(
      collection(db, 'medication_logs'),
      where('patientId', '==', user.uid),
      where('status', '==', 'pending')
    );

    const unsubscribeMeds = onSnapshot(qMeds, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPendingMeds(data);

      let triggeredMed = false;
      const newNotifiedKeys = new Set(notifiedKeys);

      data.forEach(med => {
        const key = `MED_${med.id}`;
        if (!newNotifiedKeys.has(key)) {
          newNotifiedKeys.add(key);
          triggeredMed = true;
          // Play audible alert for new medication alarm
          const audio = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-digital-clock-digital-alarm-buzzer-992.mp3');
          audio.play().catch(() => { /* Browser block */ });
        }
      });

      if (triggeredMed) {
        setShowNotification(true);
        setNotifiedKeys(newNotifiedKeys);
      }
    });

    // --- Appointment Listener ---
    const now = Timestamp.now();
    const twentyFourHoursFromNow = new Timestamp(now.seconds + 86400, now.nanoseconds);

    const q = query(
      collection(db, 'appointments'),
      where('uid', '==', user.uid),
      where('dateTime', '>=', now),
      where('dateTime', '<=', twentyFourHoursFromNow)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Appointment[];

      setUpcomingAppointments(data);

      const currentTime = Date.now();
      let triggeredNew = false;
      const newNotifiedKeys = new Set(notifiedKeys);

      data.forEach(app => {
        const appDate = app.dateTime.toDate().getTime();
        const diffHours = (appDate - currentTime) / (1000 * 60 * 60);

        // Define thresholds in descending order of urgency
        const thresholds = [
          { hours: 6, label: '6h', audio: 'https://assets.mixkit.co/sfx/preview/mixkit-urgent-simple-digital-alarm-2992.mp3' },
          { hours: 12, label: '12h', audio: 'https://assets.mixkit.co/sfx/preview/mixkit-software-interface-start-2574.mp3' },
          { hours: 24, label: '24h', audio: 'https://assets.mixkit.co/sfx/preview/mixkit-notification-light-breakdown-1144.mp3' }
        ];

        // Find the most urgent threshold that applies
        const currentThreshold = thresholds.find(t => diffHours <= t.hours);

        if (currentThreshold) {
          const key = `${app.id}_${currentThreshold.label}`;
          if (!newNotifiedKeys.has(key)) {
            newNotifiedKeys.add(key);
            triggeredNew = true;
            // Play specific audio for the threshold reached
            const audio = new Audio(currentThreshold.audio);
            audio.play().catch(() => { /* Browser block */ });
          }
        }
      });

      if (triggeredNew) {
        setShowNotification(true);
        setNotifiedKeys(newNotifiedKeys);
      }
    });

    return () => {
      unsubscribeMeds();
      unsubscribe();
    };
  }, [user, notifiedKeys]);

  const getUrgencyLabel = (app: Appointment) => {
    const diffHours = (app.dateTime.toDate().getTime() - Date.now()) / (1000 * 60 * 60);
    if (diffHours <= 6) return 'URGENT: Less than 6 hours';
    if (diffHours <= 12) return 'Reminder: Less than 12 hours';
    return 'Upcoming: Within 24 hours';
  };

  const handleTakeMed = async (id: string) => {
    try {
      await updateDoc(doc(db, 'medication_logs', id), {
        status: 'taken',
        loggedAt: Timestamp.now()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `medication_logs/${id}`);
    }
  };

  if (upcomingAppointments.length === 0 && pendingMeds.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[60] flex flex-col items-end gap-3 pointer-events-none">
      <AnimatePresence>
        {showNotification && upcomingAppointments.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="pointer-events-auto w-full max-w-sm bg-white rounded-[2rem] shadow-[0_30px_60px_rgb(0,0,0,0.12)] border border-blue-50 overflow-hidden"
          >
            <div className={cn(
               "p-4 flex items-center justify-between",
               upcomingAppointments.some(a => (a.dateTime.toDate().getTime() - Date.now()) / 3600000 <= 6) 
                ? "bg-red-600" 
                : "bg-blue-600"
            )}>
              <div className="flex items-center gap-2 text-white">
                <Bell className="w-5 h-5 fill-white/20" />
                <span className="text-xs font-black uppercase tracking-widest">
                  {upcomingAppointments.some(a => (a.dateTime.toDate().getTime() - Date.now()) / 3600000 <= 6) 
                    ? "Urgent Reminder" 
                    : "Appointment Reminder"}
                </span>
              </div>
              <button 
                onClick={() => setShowNotification(false)}
                className="p-1 hover:bg-white/20 rounded-lg transition-colors text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              {/* Pending Medications */}
              {pendingMeds.length > 0 && (
                <div className="space-y-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Medication Alarms</p>
                  {pendingMeds.map((med) => (
                    <div key={med.id} className="bg-emerald-50 rounded-2xl p-4 space-y-3 border border-emerald-100">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-emerald-500 text-white rounded-xl flex items-center justify-center">
                          <Pill className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <h4 className="text-sm font-black text-slate-900 leading-tight">{med.medicineName}</h4>
                          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Dose Due Now</p>
                        </div>
                        <button 
                          onClick={() => handleTakeMed(med.id)}
                          className="w-10 h-10 bg-white text-emerald-600 rounded-xl flex items-center justify-center shadow-sm hover:bg-neutral-50 active:scale-90 transition-all"
                        >
                          <Check className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Appointments */}
              {upcomingAppointments.length > 0 && (
                <div className="space-y-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Appointments</p>
                  {upcomingAppointments.map((app) => (
                    <div key={app.id} className="flex items-center gap-4">
                      <div className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0",
                        (app.dateTime.toDate().getTime() - Date.now()) / 3600000 <= 6 
                          ? "bg-red-50 text-red-600" 
                          : "bg-blue-50 text-blue-600"
                      )}>
                        <Calendar className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <h4 className="text-sm font-black text-slate-900 leading-tight">
                          {app.docName}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span className={cn(
                            "text-[11px] font-bold",
                            (app.dateTime.toDate().getTime() - Date.now()) / 3600000 <= 6 
                              ? "text-red-500" 
                              : "text-slate-500"
                          )}>
                            {getUrgencyLabel(app)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={() => {
                  onNavigateToHistory();
                  setShowNotification(false);
                }}
                className="w-full py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all active:scale-[0.98]"
              >
                View Details
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Notification Bell Badge if there are notifications */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        onClick={() => setShowNotification(!showNotification)}
        className={cn(
          "pointer-events-auto p-4 rounded-[1.5rem] shadow-xl transition-all active:scale-90 flex items-center gap-2",
          showNotification ? "bg-white text-blue-600 border border-blue-100" : "bg-blue-600 text-white",
          (pendingMeds.length > 0 && !showNotification) && "ring-4 ring-emerald-500/20"
        )}
      >
        <Bell className={cn("w-6 h-6", (!showNotification && (upcomingAppointments.length > 0 || pendingMeds.length > 0)) && "animate-tada")} />
        {(upcomingAppointments.length + pendingMeds.length) > 0 && !showNotification && (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
            {upcomingAppointments.length + pendingMeds.length}
          </span>
        )}
      </motion.button>
    </div>
  );
}
