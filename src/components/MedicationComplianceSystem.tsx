import React, { useState, useEffect } from 'react';
import { Check, AlertTriangle, Phone, Clock, Loader2, Pill } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  Timestamp, 
  limit, 
  orderBy 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from './FirebaseProvider';
import { cn } from '../lib/utils';

// --- LOGIC 1: Dependent Side - Medicine Tick Button ---
export function ComplianceTickButton({ alarmId, medicineName }: { alarmId: string, medicineName: string }) {
  const { user } = useAuth();
  const [activeLog, setActiveLog] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    
    // Find the pending log for today for this alarm
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    
    const q = query(
      collection(db, 'medication_logs'),
      where('patientId', '==', user.uid),
      where('medicineName', '==', medicineName),
      where('status', '==', 'pending'),
      orderBy('timeDue', 'desc'),
      limit(1)
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        setActiveLog({ id: snap.docs[0].id, ...snap.docs[0].data() });
      } else {
        setActiveLog(null);
      }
    });

    return unsubscribe;
  }, [user, medicineName]);

  const handleTick = async () => {
    if (!activeLog) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, 'medication_logs', activeLog.id), {
        status: 'taken',
        loggedAt: Timestamp.now()
      });
      // Also update the alarm's lastTaken for legacy compatibility if needed
      await updateDoc(doc(db, 'alarms', alarmId), {
        lastTaken: Timestamp.now()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `medication_logs/${activeLog.id}`);
    } finally {
      setLoading(false);
    }
  };

  if (!activeLog) return null;

  return (
    <motion.button
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={handleTick}
      disabled={loading}
      className={cn(
        "w-full py-8 rounded-[2.5rem] flex flex-col items-center justify-center gap-4 transition-all shadow-xl shadow-emerald-100 border-4 border-white overflow-hidden relative",
        "bg-emerald-500 text-white"
      )}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
      
      {loading ? (
        <Loader2 className="w-12 h-12 animate-spin" />
      ) : (
        <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center shadow-inner">
           <Check className="w-12 h-12 stroke-[4px]" />
        </div>
      )}
      
      <div className="text-center">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80 mb-1">Dose Pending</p>
        <p className="text-2xl font-black tracking-tight leading-none group-hover:tracking-normal transition-all">
          I took my {medicineName}
        </p>
      </div>
    </motion.button>
  );
}

// --- LOGIC 2: Caregiver Side - Compliance Alert Flag ---
export function ComplianceAlertFlag({ patientId, patientName }: { patientId: string, patientName: string }) {
  const { user } = useAuth();
  const [missedLogs, setMissedLogs] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;

    // Monitor medication logs for this patient
    const q = query(
      collection(db, 'medication_logs'),
      where('patientId', '==', patientId),
      where('status', '==', 'pending')
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
      const missed = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
        .filter((log: any) => log.timeDue.toDate() < thirtyMinsAgo);
      setMissedLogs(missed);
    });

    return unsubscribe;
  }, [user, patientId]);

  if (missedLogs.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 50, opacity: 0 }}
        className="relative"
      >
        <motion.div
          animate={{
            boxShadow: [
              "0 0 0 0px rgba(239, 68, 68, 0.4)",
              "0 0 0 20px rgba(239, 68, 68, 0)",
            ]
          }}
          transition={{
            repeat: Infinity,
            duration: 1.5
          }}
          className="bg-red-600 text-white rounded-[2.5rem] p-8 shadow-2xl space-y-6 overflow-hidden relative"
        >
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -mr-24 -mt-24" />
          
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center animate-pulse">
               <AlertTriangle className="w-8 h-8" />
            </div>
            <div>
               <h4 className="text-2xl font-black tracking-tight leading-none mb-1">MISSED DOSE</h4>
               <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Compliance Alert Level 1</p>
            </div>
          </div>

          <div className="space-y-4 relative z-10">
             {missedLogs.map((log) => (
               <div key={log.id} className="p-4 bg-black/10 rounded-2xl border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <Pill className="w-5 h-5 text-red-200" />
                     <div>
                        <p className="font-black text-sm">{log.medicineName}</p>
                        <p className="text-[9px] font-black uppercase opacity-60 tracking-widest">
                           Due: {log.timeDue.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                     </div>
                  </div>
                  <Clock className="w-4 h-4 opacity-40" />
               </div>
             ))}
          </div>

          <div className="pt-2 relative z-10">
            <p className="text-xs font-bold mb-4 opacity-80 leading-relaxed">
               {patientName} missed their medicine more than 30 minutes ago. Please check in immediately.
            </p>
            <a 
              href="tel:555555555" // Placeholder call logic
              className="w-full py-5 bg-white text-red-600 rounded-2xl flex items-center justify-center gap-3 font-black uppercase text-xs tracking-[0.2em] shadow-xl hover:bg-neutral-50 transition-all active:scale-95"
            >
              <Phone className="w-5 h-5" />
              Call {patientName} Now
            </a>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// --- CONCEPTUAL: Firebase Cloud Function (Scheduled) ---
/**
 * export const checkMedicationCompliance = functions.pubsub.schedule('every 15 minutes').onRun(async (context) => {
 *   const now = admin.firestore.Timestamp.now();
 *   const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
 *   
 *   const snapshot = await admin.firestore().collection('medication_logs')
 *     .where('status', '==', 'pending')
 *     .where('timeDue', '<=', admin.firestore.Timestamp.fromDate(thirtyMinsAgo))
 *     .get();
 *     
 *   const notifications = snapshot.docs.map(async (doc) => {
 *     const data = doc.data();
 *     // Retrieve Caregiver FCM token from users collection
 *     const caregiver = await admin.firestore().collection('users').doc(data.caregiverId).get();
 *     const fcmToken = caregiver.data().fcmToken;
 *     
 *     if (fcmToken) {
 *       return admin.messaging().send({
 *         token: fcmToken,
 *         notification: {
 *           title: '⚠️ Missed Medication Alert',
 *           body: `${data.patientName} missed their dose of ${data.medicineName}!`,
 *         },
 *         data: { logId: doc.id, type: 'compliance_alert' }
 *       });
 *     }
 *   });
 *   
 *   return Promise.all(notifications);
 * });
 */
