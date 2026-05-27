import React, { useState, useEffect } from 'react';
import { 
  XCircle, 
  Pill, 
  Clock, 
  AlertCircle,
  Calendar,
  MessageCircle,
  Phone,
  ArrowRight
} from 'lucide-react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy,
  Timestamp,
  doc,
  getDoc
} from 'firebase/firestore';
import { db } from '../firebase';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface MissedMedsProps {
  dependentId: string;
  dependentName: string;
}

export default function MissedMedicationDashboard({ dependentId, dependentName }: MissedMedsProps) {
  const [missedMeds, setMissedMeds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!dependentId) return;

    // Fetch missed medication logs for the last 7 days
    const lastWeek = new Date();
    lastWeek.setDate(lastWeek.getDate() - 7);

    const missedQuery = query(
      collection(db, 'medication_logs'),
      where('patientId', '==', dependentId),
      where('status', '==', 'missed'),
      where('timeDue', '>=', Timestamp.fromDate(lastWeek)),
      orderBy('timeDue', 'desc')
    );

    const unsub = onSnapshot(missedQuery, (snap) => {
      setMissedMeds(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return unsub;
  }, [dependentId]);

  if (loading) {
    return (
      <div className="theme-card p-12 text-center flex flex-col items-center justify-center animate-pulse">
        <div className="w-12 h-12 bg-slate-100 rounded-full mb-4" />
        <div className="h-4 w-32 bg-slate-100 rounded mb-2" />
        <div className="h-3 w-48 bg-slate-50 rounded" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-100 rounded-2xl flex items-center justify-center">
            <XCircle className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Compliance Alerts</h2>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Untaken Medication History (Last 7 Days)</p>
          </div>
        </div>
        <div className="px-4 py-2 bg-white border border-slate-100 shadow-sm rounded-xl flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-900">
            {missedMeds.length} Incident{missedMeds.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {missedMeds.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {missedMeds.map((med) => (
            <motion.div 
              key={med.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="group bg-white border border-slate-200 rounded-[2rem] p-6 hover:border-red-200 transition-all hover:shadow-xl hover:shadow-red-500/5 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-red-50/30 rounded-full -mr-16 -mt-16 group-hover:bg-red-50/50 transition-colors" />
              
              <div className="relative flex flex-col h-full justify-between gap-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center border border-red-100">
                      <Pill className="w-7 h-7 text-red-600" />
                    </div>
                    <div>
                      <h3 className="font-black text-slate-900 tracking-tight text-lg">{med.medicineName}</h3>
                      <div className="flex items-center gap-2 text-[10px] font-black tracking-widest uppercase text-slate-400">
                        <Clock className="w-3 h-3" />
                        Due {med.timeDue?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                  <div className="bg-red-500 text-white px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest shadow-lg shadow-red-200">
                    Missed
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="flex-1 p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-3">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <div>
                        <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Date</p>
                        <p className="text-[11px] font-bold text-slate-900">
                          {med.timeDue?.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <div className="flex-1 p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-3">
                      <AlertCircle className="w-4 h-4 text-slate-400" />
                      <div>
                        <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Dosage</p>
                        <p className="text-[11px] font-bold text-slate-900 truncate">{med.dosage || 'Standard'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center gap-2">
                    <button className="flex-1 bg-slate-900 text-white py-3 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-800 transition-all active:scale-95">
                      <MessageCircle className="w-3.5 h-3.5" />
                      Inquire
                    </button>
                    <button className="p-3 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-all active:scale-95">
                      <Phone className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="theme-card py-20 text-center border-dashed border-2 border-slate-200 bg-slate-50/50">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-600">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-black text-slate-900 tracking-tight italic-serif">Perfect Compliance</h3>
          <p className="text-slate-400 text-sm max-w-xs mx-auto mt-1 font-medium italic">All medications have been taken on time over the last 7 days. Excellent work!</p>
          <div className="mt-8 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest text-emerald-600">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            Active Monitoring Enabled
          </div>
        </div>
      )}
    </div>
  );
}
