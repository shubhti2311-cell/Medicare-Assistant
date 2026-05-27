import React, { useState, useEffect } from 'react';
import { ArrowUpDown, Calendar, Clock, ChevronRight, MapPin, History, Plus, AlertCircle, Trash2, ArrowLeft, Filter, SortAsc, SortDesc } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from './FirebaseProvider';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  addDoc, 
  Timestamp, 
  deleteDoc, 
  doc,
  limit
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Appointment } from '../types';
import { cn } from '../lib/utils';

// Helper to format countdown/relative time
const getRelativeTime = (date: Date) => {
  const now = new Date();
  const diffTime = date.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (date.toDateString() === now.toDateString()) {
    return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays > 0) return `In ${diffDays} days`;
  return date.toLocaleDateString();
};

export function AppointmentHistoryPage({ onBack }: { onBack: () => void }) {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [filter, setFilter] = useState<'upcoming' | 'past'>('upcoming');
  const [sortBy, setSortBy] = useState<'dateTime' | 'docName'>('dateTime');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    // Use Firestore ordering for primary fetch, but we'll client-side sort for custom fields if needed
    // However, for dateTime and docName, we can handle them efficiently
    const q = query(
      collection(db, 'appointments'),
      where('uid', '==', user.uid),
      orderBy(sortBy, sortOrder)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Appointment[];
      setAppointments(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'appointments');
      setLoading(false);
    });

    return unsubscribe;
  }, [user, sortBy, sortOrder]);

  const now = new Date();
  const filteredAppointments = appointments.filter(app => {
    const appDate = app.dateTime.toDate();
    return filter === 'upcoming' ? appDate >= now : appDate < now;
  });

  const toggleSort = (field: 'dateTime' | 'docName') => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
          <ArrowLeft className="w-6 h-6 text-slate-600" />
        </button>
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Appointments History</h2>
          <p className="text-slate-500 text-sm">Review your medical consultations.</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 flex gap-2">
          <button
            onClick={() => {
              setFilter('upcoming');
              setSortOrder('asc'); // Default upcoming to chronological
              setSortBy('dateTime');
            }}
            className={cn(
              "flex-1 py-3 rounded-xl font-bold text-xs uppercase tracking-widest transition-all",
              filter === 'upcoming' ? "bg-slate-900 text-white shadow-lg shadow-slate-200" : "bg-white text-slate-500 border border-slate-100"
            )}
          >
            Upcoming
          </button>
          <button
            onClick={() => {
              setFilter('past');
              setSortOrder('desc'); // Default past to reverse chronological
              setSortBy('dateTime');
            }}
            className={cn(
              "flex-1 py-3 rounded-xl font-bold text-xs uppercase tracking-widest transition-all",
              filter === 'past' ? "bg-slate-900 text-white shadow-lg shadow-slate-200" : "bg-white text-slate-500 border border-slate-100"
            )}
          >
            Past
          </button>
        </div>

        <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl">
          <button
            onClick={() => toggleSort('dateTime')}
            className={cn(
              "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-2 transition-all",
              sortBy === 'dateTime' ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
            )}
          >
            <Calendar className="w-3.5 h-3.5" />
            Date
            {sortBy === 'dateTime' && (sortOrder === 'asc' ? <SortAsc className="w-3 h-3" /> : <SortDesc className="w-3 h-3" />)}
          </button>
          <button
            onClick={() => toggleSort('docName')}
            className={cn(
              "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-2 transition-all",
              sortBy === 'docName' ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
            )}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            Doctor
            {sortBy === 'docName' && (sortOrder === 'asc' ? <SortAsc className="w-3 h-3" /> : <SortDesc className="w-3 h-3" />)}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-20 opacity-50">
            <Clock className="w-10 h-10 mx-auto animate-pulse mb-2" />
            <p className="text-[10px] font-black uppercase tracking-widest">Loading Records...</p>
          </div>
        ) : filteredAppointments.length > 0 ? (
          filteredAppointments.map((app) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              key={app.id}
              className="theme-card p-6 border-l-4 border-blue-600"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-lg font-black text-slate-900">{app.docName}</h4>
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-600 text-[9px] font-black uppercase tracking-widest rounded-md">
                      {app.specialty}
                    </span>
                  </div>
                  <p className="text-slate-500 text-sm font-medium">{app.reason}</p>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-slate-900">
                    {app.dateTime.toDate().toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })}
                  </div>
                  <div className="text-xs font-bold text-slate-400">
                    {app.dateTime.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>

              {(app.location || app.notes) && (
                <div className="mt-6 pt-6 border-t border-slate-50 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {app.location && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Location</p>
                      <a 
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(app.location)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 text-sm font-bold text-blue-600 hover:underline"
                      >
                        <MapPin className="w-4 h-4" />
                        {app.location}
                      </a>
                    </div>
                  )}
                  {app.notes && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Notes</p>
                      <p className="text-xs text-slate-600 leading-relaxed font-medium italic">"{app.notes}"</p>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          ))
        ) : (
          <div className="text-center py-20 opacity-30">
            <Calendar className="w-12 h-12 mx-auto mb-4" />
            <p className="text-sm font-black uppercase tracking-widest">No {filter} appointments</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function HomeScreenWidget({ onNavigate }: { onNavigate: () => void }) {
  const { user } = useAuth();
  const [upcomingApps, setUpcomingApps] = useState<Appointment[]>([]);

  useEffect(() => {
    if (!user) return;

    // Fetch up to 3 upcoming appointments
    const q = query(
      collection(db, 'appointments'),
      where('uid', '==', user.uid),
      where('dateTime', '>=', Timestamp.now()),
      orderBy('dateTime', 'asc'),
      limit(3)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment));
      setUpcomingApps(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'appointments');
    });

    return unsubscribe;
  }, [user]);

  if (upcomingApps.length === 0) return null;

  const now = new Date();
  const next24 = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  // Group appointments
  const appsIn24h = upcomingApps.filter(a => a.dateTime.toDate() <= next24);
  const nextApp = upcomingApps[0];

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      className="space-y-3"
    >
      <div className="flex items-center justify-between px-2">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
          {appsIn24h.length > 0 ? 'Upcoming in 24 Hours' : 'Next Appointment'}
        </h3>
        <button 
          onClick={onNavigate}
          className="text-[10px] font-black text-blue-600 hover:underline uppercase tracking-widest"
        >
          View All
        </button>
      </div>

      <div className="space-y-3">
        {(appsIn24h.length > 0 ? appsIn24h : [nextApp]).map((app, idx) => {
          const isUrgent = app.dateTime.toDate() <= next24;
          return (
            <motion.div
              key={app.id}
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: idx * 0.1 }}
              onClick={onNavigate}
              className={cn(
                "p-5 rounded-3xl cursor-pointer transition-all border-2 relative overflow-hidden group",
                isUrgent 
                  ? "bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-white/10 shadow-xl shadow-blue-100" 
                  : "bg-white border-slate-100 text-slate-900 shadow-sm hover:shadow-md"
              )}
            >
              {isUrgent && (
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-700">
                  <Calendar className="w-16 h-16" />
                </div>
              )}

              <div className="flex items-center gap-4 relative z-10">
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border",
                  isUrgent ? "bg-white/10 border-white/20" : "bg-blue-50 border-blue-100 text-blue-600"
                )}>
                   <span className="text-xl">👨‍⚕️</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                     <h4 className={cn("text-sm font-black truncate", isUrgent ? "text-white" : "text-slate-900")}>
                        {app.docName}
                     </h4>
                     <div className={cn(
                       "flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-md shrink-0",
                       isUrgent ? "bg-emerald-400 text-slate-900" : "bg-blue-600 text-white"
                     )}>
                        <Clock className="w-2.5 h-2.5" />
                        {getRelativeTime(app.dateTime.toDate())}
                     </div>
                  </div>
                  <p className={cn("text-[10px] font-bold uppercase tracking-wider mt-0.5 truncate", isUrgent ? "text-blue-200" : "text-slate-400")}>
                    {app.specialty}
                  </p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

export default function AppointmentManagerComponent({ initialView = 'manager' }: { initialView?: 'manager' | 'history' }) {
  const [view, setView] = useState<'manager' | 'history'>(initialView);
  const { user } = useAuth();
  
  // Logic for adding new appointments (enhanced version of original manager)
  const [showAdd, setShowAdd] = useState(false);
  const [docName, setDocName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !docName || !date) return;

    try {
      const dateTime = new Date(`${date}T${time}`);
      await addDoc(collection(db, 'appointments'), {
        uid: user.uid,
        docName,
        specialty,
        dateTime: Timestamp.fromDate(dateTime),
        location,
        notes,
        reason,
        createdAt: Timestamp.now()
      });
      setShowAdd(false);
      // Reset
      setDocName(''); setSpecialty(''); setDate(''); setLocation(''); setNotes(''); setReason('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'appointments');
    }
  };

  if (view === 'history') {
    return <AppointmentHistoryPage onBack={() => setView('manager')} />;
  }

  return (
    <div className="space-y-6">
       <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Appointments</h2>
          <p className="text-slate-500 text-sm">Schedule and manage your healthcare visits.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setView('history')}
            className="p-3 bg-slate-100 text-slate-600 rounded-2xl hover:bg-slate-200 transition-all"
            title="View History"
          >
            <History className="w-6 h-6" />
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="bg-blue-600 text-white p-3 rounded-2xl shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-[0.98]"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="theme-card p-8 border-t-8 border-blue-600"
          >
             <h3 className="text-xl font-black text-slate-900 mb-6">Schedule New Consult</h3>
             <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Doctor Name</label>
                  <input type="text" required value={docName} onChange={e => setDocName(e.target.value)} className="input-pill" placeholder="Dr. Sarah Chen" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Specialty</label>
                  <input type="text" value={specialty} onChange={e => setSpecialty(e.target.value)} className="input-pill" placeholder="Dermatologist" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Date</label>
                  <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="input-pill" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Time</label>
                  <input type="time" value={time} onChange={e => setTime(e.target.value)} className="input-pill" />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Location / Address</label>
                  <input type="text" value={location} onChange={e => setLocation(e.target.value)} className="input-pill" placeholder="123 Health Ave, Suite 400" />
                </div>
                 <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Reason</label>
                  <input type="text" value={reason} onChange={e => setReason(e.target.value)} className="input-pill" placeholder="Skin Rash Check" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Internal Notes</label>
                  <input type="text" value={notes} onChange={e => setNotes(e.target.value)} className="input-pill" placeholder="Bring test reports" />
                </div>
                <div className="md:col-span-2 flex gap-3 pt-6">
                   <button type="button" onClick={() => setShowAdd(false)} className="flex-1 py-4 bg-slate-100 text-slate-400 rounded-2xl font-black text-xs uppercase tracking-widest">Cancel</button>
                   <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-100">Schedule Now</button>
                </div>
             </form>
          </motion.div>
        )}
      </AnimatePresence>

      <HomeScreenWidget onNavigate={() => setView('history')} />
      
      {!showAdd && (
        <div className="theme-card p-12 text-center space-y-4 bg-slate-50/50 opacity-50">
           <Calendar className="w-12 h-12 mx-auto text-slate-300" />
           <p className="text-sm font-black text-slate-400 uppercase tracking-widest">Use the + button to schedule</p>
        </div>
      )}
    </div>
  );
}
