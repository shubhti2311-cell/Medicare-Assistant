import React, { useState, useEffect } from 'react';
import { Bell, Plus, Trash2, Clock, Calendar, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MedicationReminder } from '../types';
import { cn } from '../lib/utils';
import { useAuth } from './FirebaseProvider';
import { collection, query, where, onSnapshot, addDoc, deleteDoc, doc, updateDoc, Timestamp, orderBy, limit, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import MedicationTaskBar from './MedicationTaskBar';

export default function MedicationAlarms() {
  const { user } = useAuth();
  const [reminders, setReminders] = useState<MedicationReminder[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTime, setNewTime] = useState('08:00');
  const [selectedDays, setSelectedDays] = useState<string[]>(['Daily']);

  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'alarms'),
      where('userId', '==', user.uid)
    );

    const unsubscribeAlarms = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as MedicationReminder[];
      setReminders(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'alarms');
      setLoading(false);
    });

    // Fetch today's logs
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const qLogs = query(
      collection(db, 'medication_logs'),
      where('patientId', '==', user.uid),
      where('loggedAt', '>=', Timestamp.fromDate(startOfToday))
    );

    const unsubscribeLogs = onSnapshot(qLogs, (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Reset Logic (Daily Cycle)
    const checkAndResetDaily = async () => {
      const today = new Date();
      today.setHours(0,0,0,0);
      
      const q = query(
        collection(db, 'alarms'),
        where('userId', '==', user.uid),
        where('status', '==', 'taken')
      );
      
      const snap = await getDocs(q);
      snap.forEach(async (alarmDoc) => {
        const data = alarmDoc.data();
        if (data.lastTaken) {
          const lastTakenDate = data.lastTaken.toDate();
          lastTakenDate.setHours(0,0,0,0);
          
          if (lastTakenDate < today) {
            // New day detected, reset status to untaken
            await updateDoc(doc(db, 'alarms', alarmDoc.id), {
              status: 'untaken'
            });
          }
        }
      });
    };

    checkAndResetDaily();

    return () => {
      unsubscribeAlarms();
      unsubscribeLogs();
    };
  }, [user]);

  const addReminder = async () => {
    if (!newName || !user) return;
    
    try {
      await addDoc(collection(db, 'alarms'), {
        userId: user.uid,
        medicineName: newName,
        time: newTime,
        days: selectedDays,
        active: true,
        createdAt: Timestamp.now()
      });
      setNewName('');
      setSelectedDays(['Daily']);
      setShowAdd(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'alarms');
    }
  };

  const toggleReminder = async (id: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, 'alarms', id), {
        active: !currentStatus
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `alarms/${id}`);
    }
  };

  const deleteReminder = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'alarms', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `alarms/${id}`);
    }
  };

  const markAsTaken = async (id: string) => {
    try {
      await updateDoc(doc(db, 'alarms', id), {
        lastTaken: Timestamp.now()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `alarms/${id}`);
    }
  };

  const isTakenToday = (alarmId: string) => {
    return logs.some(log => log.alarmId === alarmId && log.status === 'taken');
  };

  const getLogId = (alarmId: string) => {
    return logs.find(log => log.alarmId === alarmId)?.id;
  };

  const parseTime = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
    return date;
  };

  const pendingReminders = reminders
    .filter(r => r.active && !isTakenToday(r.id))
    .sort((a, b) => a.time.localeCompare(b.time));

  const completedReminders = reminders
    .filter(r => r.active && isTakenToday(r.id))
    .sort((a, b) => a.time.localeCompare(b.time));

  const inactiveReminders = reminders.filter(r => !r.active);

  return (
    <div className="space-y-10 pb-20">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-4xl font-black text-slate-900 tracking-tight">Medication Dashboard</h2>
          <p className="text-slate-500 font-medium">Your daily health schedule & compliance tracker.</p>
        </div>
        <div className="flex gap-3">
           <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-3 bg-blue-600 text-white px-6 py-4 rounded-2xl shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95"
          >
            <Plus className="w-5 h-5" />
            <span className="text-xs font-black uppercase tracking-widest">Add Medicine</span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="theme-card space-y-6 relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-2 h-full bg-blue-600" />
            <h3 className="text-lg font-black text-slate-900">New Alarm</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Medicine</label>
                <input
                  type="text"
                  placeholder="e.g. Paracetamol"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="input-pill"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Time</label>
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="input-pill"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Frequency</label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedDays(['Daily'])}
                    className={cn(
                      "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                      selectedDays.includes('Daily') 
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-100" 
                        : "bg-slate-50 text-slate-400 hover:bg-slate-100"
                    )}
                  >
                    Daily
                  </button>
                  {daysOfWeek.map(day => (
                    <button
                      key={day}
                      onClick={() => {
                        if (selectedDays.includes('Daily')) {
                          setSelectedDays([day]);
                        } else if (selectedDays.includes(day)) {
                          const next = selectedDays.filter(d => d !== day);
                          setSelectedDays(next.length === 0 ? ['Daily'] : next);
                        } else {
                          setSelectedDays([...selectedDays, day]);
                        }
                      }}
                      className={cn(
                        "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                        selectedDays.includes(day) && !selectedDays.includes('Daily')
                          ? "bg-blue-600 text-white shadow-lg shadow-blue-100" 
                          : "bg-slate-50 text-slate-400 hover:bg-slate-100"
                      )}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowAdd(false)}
                className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest active:scale-[0.98] transition-all"
              >
                Cancel
              </button>
              <button
                onClick={addReminder}
                className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest active:scale-[0.98] transition-all shadow-lg shadow-blue-100"
              >
                Save Alarm
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-12">
        {/* Pending Medications Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
             <div className="flex items-center gap-3">
               <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" />
               <h3 className="text-sm font-black text-slate-900 uppercase tracking-[0.2em]">Pending Tasks</h3>
             </div>
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                {pendingReminders.length} Doses Remaining
             </p>
          </div>

          <div className="flex flex-col gap-4">
            <AnimatePresence mode="popLayout">
              {loading ? (
                <motion.div 
                  key="loader"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex justify-center py-20"
                >
                  <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                </motion.div>
              ) : pendingReminders.length > 0 ? (
                pendingReminders.map((reminder) => (
                  <MedicationTaskBar 
                    key={reminder.id}
                    id={reminder.id}
                    medicineName={reminder.medicineName}
                    dosage={reminder.dosage}
                    time={reminder.time}
                    isTaken={false}
                    isOverdue={parseTime(reminder.time) < new Date()}
                    userId={user?.uid || ''}
                    logId={getLogId(reminder.id)}
                  />
                ))
              ) : (
                <motion.div 
                  key="celebration"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white border-2 border-dashed border-emerald-100 rounded-[2.5rem] p-16 text-center shadow-xl shadow-emerald-50"
                >
                   <div className="w-24 h-24 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                      <CheckCircle className="w-12 h-12 stroke-[3px]" />
                   </div>
                   <h4 className="text-2xl font-black text-slate-900 tracking-tight">All set!</h4>
                   <p className="text-slate-400 font-medium max-w-xs mx-auto">
                     You've taken all your medicines for now. Excellent work on staying compliant!
                   </p>
                   <div className="mt-8 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 bg-emerald-50 w-fit mx-auto px-4 py-2 rounded-full">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
                      Compliance Score: 100%
                   </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Manage Settings Section */}
        {reminders.length > 0 && (
          <section className="pt-8 border-t border-slate-200">
            <div className="flex items-center gap-3 mb-6">
               <Bell className="w-5 h-5 text-slate-400" />
               <h3 className="text-sm font-black text-slate-900 uppercase tracking-[0.2em]">Manage Reminders</h3>
            </div>
            
            <div className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden shadow-sm">
              {reminders.map((reminder) => (
                <div key={reminder.id} className="flex items-center justify-between p-6 border-b border-slate-50 last:border-0">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center",
                      reminder.active ? "bg-blue-50 text-blue-600" : "bg-slate-50 text-slate-300"
                    )}>
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className={cn("font-bold text-sm", !reminder.active && "text-slate-400")}>{reminder.medicineName}</h4>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{reminder.time} • {reminder.days?.join(', ') || 'Daily'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <button
                      onClick={() => toggleReminder(reminder.id, reminder.active)}
                      className={cn(
                        "w-10 h-5 rounded-full transition-all relative",
                        reminder.active ? "bg-blue-600" : "bg-slate-200"
                      )}
                    >
                      <motion.div 
                        animate={{ x: reminder.active ? 20 : 4 }}
                        className="absolute top-1 w-3 h-3 bg-white rounded-full" 
                      />
                    </button>
                    <button onClick={() => deleteReminder(reminder.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
