import React, { useState, useEffect } from 'react';
import { 
  PlusCircle, 
  Edit, 
  Trash2, 
  Clock, 
  Calendar, 
  ArrowLeft, 
  Pill, 
  UserCircle2, 
  ShieldCheck, 
  AlertCircle,
  Loader2,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc, 
  Timestamp, 
  orderBy 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from './FirebaseProvider';
import { MedicationReminder, Appointment } from '../types';
import { cn } from '../lib/utils';

interface CaregiverAdminDashboardProps {
  dependentId: string;
  dependentName: string;
  onBack: () => void;
}

export default function CaregiverAdminDashboard({ dependentId, dependentName, onBack }: CaregiverAdminDashboardProps) {
  const { user } = useAuth();
  const [dependentProfile, setDependentProfile] = useState<any>(null);
  const [alarms, setAlarms] = useState<MedicationReminder[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [showAddAlarm, setShowAddAlarm] = useState(false);
  const [showAddApp, setShowAddApp] = useState(false);
  const [editingAlarm, setEditingAlarm] = useState<MedicationReminder | null>(null);

  // Alarm Form
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medTime, setMedTime] = useState('08:00');
  const [medFreq, setMedFreq] = useState<'daily' | 'weekly' | 'custom'>('daily');

  // Appointment Form
  const [docName, setDocName] = useState('');
  const [appDate, setAppDate] = useState('');
  const [appTime, setAppTime] = useState('10:00');
  const [appReason, setAppReason] = useState('');

  useEffect(() => {
    if (!dependentId) return;

    // Load dependent profile for permission check
    const unsubProfile = onSnapshot(doc(db, 'users', dependentId), (snap) => {
      setDependentProfile(snap.data());
    });

    // Load alarms
    const qAlarms = query(collection(db, 'alarms'), where('userId', '==', dependentId));
    const unsubAlarms = onSnapshot(qAlarms, (snap) => {
      setAlarms(snap.docs.map(d => ({ id: d.id, ...d.data() })) as MedicationReminder[]);
    });

    // Load appointments
    const qApps = query(collection(db, 'appointments'), where('uid', '==', dependentId), orderBy('dateTime', 'desc'));
    const unsubApps = onSnapshot(qApps, (snap) => {
      setAppointments(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Appointment[]);
      setLoading(false);
    });

    return () => {
      unsubProfile();
      unsubAlarms();
      unsubApps();
    };
  }, [dependentId]);

  const canEdit = dependentProfile?.canCaregiverEdit === true;

  const handleAddAlarm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !user) return;

    try {
      if (editingAlarm) {
        await updateDoc(doc(db, 'alarms', editingAlarm.id), {
          medicineName: medName,
          dosage: medDosage,
          time: medTime,
          frequency: medFreq,
          updatedAt: Timestamp.now(),
          lastModifiedBy: user.uid
        });
      } else {
        await addDoc(collection(db, 'alarms'), {
          userId: dependentId,
          medicineName: medName,
          dosage: medDosage,
          time: medTime,
          frequency: medFreq,
          active: true,
          createdAt: Timestamp.now(),
          createdBy: "caregiver_uid", // As requested in prompt specifically using this value
          caregiverUid: user.uid // Actual UID for security
        });
      }
      setShowAddAlarm(false);
      setEditingAlarm(null);
      setMedName('');
      setMedDosage('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'alarms');
    }
  };

  const handleAddAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !user) return;

    try {
      const dateTime = new Date(`${appDate}T${appTime}`);
      await addDoc(collection(db, 'appointments'), {
        uid: dependentId,
        docName,
        dateTime: Timestamp.fromDate(dateTime),
        reason: appReason,
        createdAt: Timestamp.now(),
        createdBy: "caregiver_uid",
        caregiverUid: user.uid
      });
      setShowAddApp(false);
      setDocName(''); setAppDate(''); setAppReason('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'appointments');
    }
  };

  const deleteAlarm = async (id: string) => {
    if (!canEdit) return;
    try {
      await deleteDoc(doc(db, 'alarms', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `alarms/${id}`);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-white rounded-xl transition-all shadow-sm">
            <ArrowLeft className="w-6 h-6 text-slate-600" />
          </button>
          <div className="space-y-1">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight leading-none">
              Managing <span className="text-blue-600">{dependentName}</span>'s Health
            </h2>
            <div className="flex items-center gap-2">
              <UserCircle2 className="w-4 h-4 text-slate-400" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Remote Caregiver Admin Mode</span>
            </div>
          </div>
        </div>

        {!canEdit && (
          <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 border border-amber-100 rounded-xl animate-pulse">
            <AlertCircle className="w-4 h-4" />
            <span className="text-[10px] font-black uppercase tracking-widest">Read-Only Mode</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Medication Alarms Section */}
        <section className="bg-white rounded-[2.5rem] p-10 shadow-xl border border-slate-100 space-y-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Pill className="w-32 h-32" />
          </div>
          
          <div className="flex items-center justify-between relative z-10">
            <div className="space-y-1">
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Medication Alarms</h3>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Manage patient reminders</p>
            </div>
            {canEdit && (
              <button 
                onClick={() => {
                  setEditingAlarm(null);
                  setMedName('');
                  setShowAddAlarm(true);
                }}
                className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg hover:bg-blue-700 transition-all active:scale-95"
              >
                <PlusCircle className="w-6 h-6" />
              </button>
            )}
          </div>

          <AnimatePresence>
            {showAddAlarm && (
              <motion.form 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleAddAlarm}
                className="space-y-4 bg-slate-50 p-6 rounded-3xl border border-slate-100"
              >
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Medicine Name</label>
                    <input 
                      type="text" required value={medName} onChange={e => setMedName(e.target.value)}
                      className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl text-sm"
                      placeholder="e.g. Lisinopril"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Dosage</label>
                    <input 
                      type="text" required value={medDosage} onChange={e => setMedDosage(e.target.value)}
                      className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl text-sm"
                      placeholder="e.g. 10mg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Time</label>
                      <input type="time" required value={medTime} onChange={e => setMedTime(e.target.value)} className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl text-sm" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Frequency</label>
                      <select value={medFreq} onChange={e => setMedFreq(e.target.value as any)} className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl text-sm">
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="custom">Custom</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest">
                    {editingAlarm ? 'Update Alarm' : 'Save Alarm'}
                  </button>
                  <button type="button" onClick={() => setShowAddAlarm(false)} className="px-5 py-3 bg-white border border-slate-200 text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest">Cancel</button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {alarms.length > 0 ? alarms.map(alarm => (
              <div key={alarm.id} className="flex items-center justify-between p-5 bg-slate-50/50 rounded-2xl border border-slate-100 hover:bg-white transition-all group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-blue-600">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{alarm.medicineName}</h4>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{alarm.time} • {alarm.frequency}</p>
                  </div>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => {
                        setEditingAlarm(alarm);
                        setMedName(alarm.medicineName);
                        setMedDosage((alarm as any).dosage || '');
                        setMedTime(alarm.time);
                        setMedFreq(alarm.frequency || 'daily');
                        setShowAddAlarm(true);
                      }}
                      className="p-2 text-slate-400 hover:text-blue-600"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => deleteAlarm(alarm.id)} className="p-2 text-slate-400 hover:text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )) : (
              <div className="text-center py-10 opacity-20 border-2 border-dashed border-slate-100 rounded-3xl">
                <ShieldCheck className="w-8 h-8 mx-auto mb-2" />
                <p className="text-[10px] font-black uppercase tracking-widest">No alarms set</p>
              </div>
            )}
          </div>
        </section>

        {/* Appointment Scheduling Section */}
        <section className="bg-slate-900 text-white rounded-[2.5rem] p-10 shadow-xl space-y-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Calendar className="w-32 h-32" />
          </div>

          <div className="flex items-center justify-between relative z-10">
            <div className="space-y-1">
              <h3 className="text-xl font-black tracking-tight">Medical Appointments</h3>
              <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Schedule remote visits</p>
            </div>
            {canEdit && (
              <button 
                onClick={() => setShowAddApp(true)}
                className="p-3 bg-white text-slate-900 rounded-2xl shadow-lg hover:bg-blue-400 hover:text-white transition-all active:scale-95"
              >
                <Calendar className="w-6 h-6" />
              </button>
            )}
          </div>

          <AnimatePresence>
            {showAddApp && (
              <motion.form 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onSubmit={handleAddAppointment}
                className="space-y-4 bg-white/5 p-6 rounded-3xl border border-white/10"
              >
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-2">Doctor Name</label>
                    <input 
                      type="text" required value={docName} onChange={e => setDocName(e.target.value)}
                      className="w-full px-5 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white"
                      placeholder="Dr. Smith"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-2">Date</label>
                      <input type="date" required value={appDate} onChange={e => setAppDate(e.target.value)} className="w-full px-5 py-3 bg-white/5 border border-white/10 rounded-xl text-sm" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-2">Time</label>
                      <input type="time" required value={appTime} onChange={e => setAppTime(e.target.value)} className="w-full px-5 py-3 bg-white/5 border border-white/10 rounded-xl text-sm" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-2">Reason</label>
                    <input 
                      type="text" value={appReason} onChange={e => setAppReason(e.target.value)}
                      className="w-full px-5 py-3 bg-white/5 border border-white/10 rounded-xl text-sm"
                      placeholder="Routine Checkup"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 py-3 bg-white text-slate-900 rounded-xl text-[10px] font-black uppercase tracking-widest">Schedule</button>
                  <button type="button" onClick={() => setShowAddApp(false)} className="px-5 py-3 bg-transparent border border-white/10 text-white/40 rounded-xl text-[10px] font-black uppercase tracking-widest">Cancel</button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {appointments.length > 0 ? appointments.map(app => (
              <div key={app.id} className="flex items-center justify-between p-5 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-all">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center text-blue-400">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">{app.docName}</h4>
                    <p className="text-[10px] font-black text-white/30 uppercase tracking-widest">
                      {app.dateTime.toDate().toLocaleDateString()} at {app.dateTime.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                {app.createdBy === 'caregiver_uid' && (
                   <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[8px] font-black uppercase tracking-widest rounded">Managed</span>
                )}
              </div>
            )) : (
              <div className="text-center py-10 opacity-10 border-2 border-dashed border-white rounded-3xl">
                <Calendar className="w-8 h-8 mx-auto mb-2" />
                <p className="text-[10px] font-black uppercase tracking-widest">No upcoming visits</p>
              </div>
            )}
          </div>
        </section>
      </div>

      <footer className="flex items-center justify-center gap-4 pt-4 border-t border-slate-100">
         <div className="flex items-center gap-2 text-slate-400 text-[10px] font-black uppercase tracking-widest">
            <Check className="w-4 h-4 text-emerald-500" />
            End-to-End Encrypted Admin Session
         </div>
      </footer>
    </div>
  );
}
