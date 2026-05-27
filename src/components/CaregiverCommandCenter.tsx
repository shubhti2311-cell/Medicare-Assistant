import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Map, 
  FileText, 
  Calendar, 
  CheckCircle, 
  Clock, 
  XCircle,
  Eye,
  ExternalLink,
  ShieldAlert,
  MapPin
} from 'lucide-react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  limit, 
  Timestamp 
} from 'firebase/firestore';
import { db } from '../firebase';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';
import MissedMedicationDashboard from './MissedMedicationDashboard';

interface CommandCenterProps {
  dependentId: string;
  dependentName: string;
}

export default function CaregiverCommandCenter({ dependentId, dependentName }: CommandCenterProps) {
  const [meds, setMeds] = useState<any[]>([]);
  const [vaultDocs, setVaultDocs] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [sosAlert, setSosAlert] = useState<any | null>(null);

  useEffect(() => {
    if (!dependentId) return;

    // 1. Medication Compliance Tracker (Today)
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const medsQuery = query(
      collection(db, 'medication_logs'),
      where('patientId', '==', dependentId),
      where('timeDue', '>=', Timestamp.fromDate(startOfToday)),
      orderBy('timeDue', 'asc')
    );
    const unsubMeds = onSnapshot(medsQuery, (snap) => {
      setMeds(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // 2. Medical Vault Viewer (Recent 4)
    const vaultQuery = query(
      collection(db, 'vault'),
      where('userId', '==', dependentId),
      orderBy('uploadedAt', 'desc'),
      limit(4)
    );
    const unsubVault = onSnapshot(vaultQuery, (snap) => {
      setVaultDocs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // 3. Upcoming Appointments (Next 3)
    const apptsQuery = query(
      collection(db, 'appointments'),
      where('uid', '==', dependentId),
      where('dateTime', '>=', Timestamp.now()),
      orderBy('dateTime', 'asc'),
      limit(3)
    );
    const unsubAppts = onSnapshot(apptsQuery, (snap) => {
      setAppointments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // 4. Emergency SOS Panel (Safety Collection)
    const safetyQuery = query(
      collection(db, 'safety'),
      where('uid', '==', dependentId),
      where('active', '==', true)
    );
    const unsubSafety = onSnapshot(safetyQuery, (snap) => {
      if (!snap.empty) {
        setSosAlert({ id: snap.docs[0].id, ...snap.docs[0].data() });
      } else {
        setSosAlert(null);
      }
    });

    return () => {
      unsubMeds();
      unsubVault();
      unsubAppts();
      unsubSafety();
    };
  }, [dependentId]);

  return (
    <div className="min-h-screen bg-[#F1F5F9] p-4 md:p-8 space-y-8 animate-in fade-in duration-500">
      {/* SOS FULL SCREEN ALERT Overlay */}
      <AnimatePresence>
        {sosAlert && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-red-600 flex flex-col items-center justify-center p-6 text-white overflow-hidden"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 1 }}
              className="bg-white/20 p-8 rounded-full mb-8"
            >
              <AlertTriangle className="w-24 h-24" />
            </motion.div>
            
            <h1 className="text-5xl font-black mb-4 uppercase tracking-tighter text-center">Emergency SOS Active</h1>
            <p className="text-xl font-bold mb-12 opacity-90 text-center max-w-2xl">
              {dependentName} triggered an SOS alert. Emergency services and your family circle have been notified.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
              <button 
                onClick={() => {
                   if (sosAlert.location) {
                     window.open(`https://www.google.com/maps/search/?api=1&query=${sosAlert.location.lat},${sosAlert.location.lng}`, '_blank');
                   } else {
                     alert("Location data unavailable");
                   }
                }}
                className="flex-1 bg-white text-red-600 py-6 rounded-3xl font-black uppercase tracking-widest flex items-center justify-center gap-3 shadow-2xl hover:bg-slate-50 transition-colors"
              >
                <Map className="w-6 h-6" />
                Track Location
              </button>
              <button 
                className="flex-1 bg-red-800 text-white py-6 rounded-3xl font-black uppercase tracking-widest border border-red-400 hover:bg-red-900 transition-colors"
              >
                Call Emergency
              </button>
            </div>

            <p className="mt-12 text-sm font-bold opacity-60 uppercase tracking-[0.3em]">HealthBridge Live Safety Monitoring</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. Real-time Status Header */}
      <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 bg-blue-600 rounded-[1.5rem] flex items-center justify-center shadow-lg shadow-blue-200">
            <span className="text-3xl font-black text-white">{dependentName?.[0]}</span>
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">{dependentName}</h1>
            <div className="flex items-center gap-2 mt-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-black uppercase tracking-widest text-emerald-600">Live Status Connection</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Connection Quality</p>
            <p className="text-sm font-bold text-slate-900">Encrypted (256-bit)</p>
          </div>
          <div className="h-10 w-px bg-slate-100" />
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-3">
             <ShieldAlert className="w-5 h-5 text-blue-600" />
             <span className="text-xs font-black uppercase tracking-widest text-slate-900">Secured Node</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Alerts & Compliance History */}
        <div className="lg:col-span-3">
          <MissedMedicationDashboard 
            dependentId={dependentId} 
            dependentName={dependentName} 
          />
        </div>

        {/* 2. Medication Compliance Tracker */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-200 h-full">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-6 h-6 text-emerald-500" />
                <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Today's Compliance</h2>
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-50 px-3 py-1 rounded-full border border-slate-100">Live Log</span>
            </div>

            <div className="space-y-4">
              {meds.length > 0 ? meds.map((log) => (
                <div key={log.id} className="group flex items-center justify-between p-6 rounded-[1.5rem] bg-slate-50 border border-slate-100 hover:border-blue-200 transition-all">
                  <div className="flex items-center gap-6">
                    <div className={cn(
                      "w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm",
                      log.status === 'taken' ? "bg-emerald-100 text-emerald-600" :
                      log.status === 'missed' ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"
                    )}>
                      {log.status === 'taken' ? <CheckCircle className="w-7 h-7" /> :
                       log.status === 'missed' ? <XCircle className="w-7 h-7" /> : <Clock className="w-7 h-7" />}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{log.medicineName}</h3>
                      <p className="text-xs text-slate-500 font-medium">{log.dosage}</p>
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-6">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Scheduled</p>
                      <p className="text-sm font-bold text-slate-900">
                        {log.timeDue?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <div className={cn(
                      "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest",
                      log.status === 'taken' ? "bg-emerald-500 text-white" :
                      log.status === 'missed' ? "bg-red-500 text-white" : "bg-blue-600 text-white"
                    )}>
                      {log.status}
                    </div>
                  </div>
                </div>
              )) : (
                <div className="py-20 text-center opacity-30">
                  <Clock className="w-12 h-12 mx-auto mb-4" />
                  <p className="text-xs font-black uppercase tracking-widest">No doses tracked for today</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 5. Upcoming Appointments Timeline */}
        <div className="space-y-8">
          <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <Calendar className="w-6 h-6 text-blue-600" />
                <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Timeline</h2>
              </div>
            </div>

            <div className="relative space-y-8 before:absolute before:inset-0 before:ml-5 before:h-full before:w-0.5 before:-translate-x-px before:bg-slate-100">
              {appointments.length > 0 ? appointments.map((appt) => (
                <div key={appt.id} className="relative flex items-start gap-6 ml-6">
                  <div className="absolute -left-6 flex h-10 w-10 items-center justify-center rounded-full border-4 border-white bg-blue-600 text-white shadow-sm ring-1 ring-slate-100">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div className="flex-1 p-5 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">
                      {appt.dateTime?.toDate().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                    </p>
                    <h4 className="text-sm font-bold text-slate-900">{appt.docName}</h4>
                    <div className="mt-2 flex items-center justify-between">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 italic">{appt.specialty}</p>
                      <span className="text-[10px] font-bold text-slate-600">{appt.dateTime?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="py-12 text-center opacity-30">
                  <p className="text-xs font-black uppercase tracking-widest">No upcoming visits</p>
                </div>
              )}
            </div>
          </div>

          {/* 3. Medical Vault Viewer */}
          <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-amber-500" />
                <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Recent Vault</h2>
              </div>
              <button className="text-[10px] font-black uppercase tracking-widest text-blue-600">View All</button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {vaultDocs.length > 0 ? vaultDocs.map((doc) => (
                <div key={doc.id} className="group p-4 bg-slate-50 border border-slate-100 rounded-2xl hover:border-amber-200 transition-all flex flex-col justify-between h-32">
                  <div className="flex items-center justify-between">
                    <FileText className="w-5 h-5 text-amber-500" />
                    <button 
                      onClick={() => window.open(doc.fileUrl, '_blank')}
                      className="p-1.5 bg-white rounded-lg shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold text-slate-900 truncate">{doc.fileName}</h4>
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mt-1">
                       {doc.uploadedAt?.toDate().toLocaleDateString()}
                    </p>
                  </div>
                </div>
              )) : (
                <div className="col-span-2 py-8 text-center opacity-30">
                  <p className="text-[10px] font-black uppercase tracking-widest">No documents</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
