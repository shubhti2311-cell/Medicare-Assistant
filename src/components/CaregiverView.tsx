import React, { useState } from 'react';
import { 
  Activity, 
  ShieldCheck, 
  Pill, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  ChevronRight,
  FileText,
  BellRing,
  ExternalLink,
  Plus,
  Settings
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, where, orderBy, limit, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { cn } from '../lib/utils';
import { Appointment } from '../types';
import { ComplianceAlertFlag } from './MedicationComplianceSystem';
import CaregiverAdminDashboard from './CaregiverAdminDashboard';
import PriorityAppointmentBanner from './PriorityAppointmentBanner';

// Mock data for immediate UI population
const mockData = {
  patient: {
    name: "Sarah Johnson",
    id: "pat_123",
    status: "online",
    isSafe: true,
    lastSeen: "Just now",
    avatar: "https://picsum.photos/seed/sarah/200/200"
  },
  medications: [
    { id: 1, name: "Lisinopril", time: "08:00 AM", status: "Checked" },
    { id: 2, name: "Metformin", time: "12:30 PM", status: "Upcoming" },
    { id: 3, name: "Atorvastatin", time: "09:00 PM", status: "Upcoming" },
    { id: 4, name: "Vitamin D3", time: "07:00 AM", status: "Missed" }
  ],
  vitals: [
    { label: "Blood Pressure", value: "118/76", unit: "mmHg", trend: "stable", lastUpdated: "2h ago", icon: Activity },
    { label: "Heart Rate", value: "72", unit: "bpm", trend: "good", lastUpdated: "15m ago", icon: ShieldCheck },
    { label: "Weight", value: "68.5", unit: "kg", trend: "stable", lastUpdated: "Today", icon: Activity }
  ],
  documents: [
    { name: "Blood_Test_Dec.pdf", date: "Dec 12, 2025", type: "lab" },
    { name: "Cardio_Report.pdf", date: "Nov 28, 2025", type: "report" },
    { name: "Vaccination_Card.png", date: "Oct 15, 2025", type: "id" }
  ]
};

export default function CaregiverView({ patientOverride }: { patientOverride?: any }) {
  const [activeDate, setActiveDate] = useState(new Date().getDate());
  const [nudgeSent, setNudgeSent] = useState<string | null>(null);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);
  const [nextAppointment, setNextAppointment] = useState<Appointment | null>(null);

  const patient = patientOverride || mockData.patient;

  React.useEffect(() => {
    if (!patient?.id) return;

    const q = query(
      collection(db, 'appointments'),
      where('uid', '==', patient.id),
      where('dateTime', '>=', Timestamp.now()),
      orderBy('dateTime', 'asc'),
      limit(1)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        setNextAppointment({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Appointment);
      } else {
        setNextAppointment(null);
      }
    });

    return unsubscribe;
  }, [patient.id]);

  if (isAdminDashboardOpen) {
    return (
      <div className="bg-slate-50 p-4 md:p-8 rounded-[2.5rem] min-h-[600px]">
        <CaregiverAdminDashboard 
          dependentId={patient.id} 
          dependentName={patient.name} 
          onBack={() => setIsAdminDashboardOpen(false)} 
        />
      </div>
    );
  }

  const getWeekDates = () => {
    const dates = [];
    const today = new Date();
    for (let i = -3; i <= 3; i++) {
      const d = new Date();
      d.setDate(today.getDate() + i);
      dates.push({
        day: d.toLocaleString('en-US', { weekday: 'short' }),
        date: d.getDate(),
        isToday: i === 0
      });
    }
    return dates;
  };

  const handleNudge = (label: string) => {
    setNudgeSent(label);
    setTimeout(() => setNudgeSent(null), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans transition-colors duration-500 rounded-[2.5rem] overflow-hidden">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* 1. Dependent Header & Safe Status Banner */}
        <header className="relative space-y-6">
          <PriorityAppointmentBanner appointment={nextAppointment} />
          <ComplianceAlertFlag patientId={patient.id} patientName={patient.name} />
          
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "w-full p-1 rounded-3xl transition-all duration-500",
              patient.isSafe ? "bg-emerald-500/10" : "bg-red-500 animate-pulse"
            )}
          >
            <div className={cn(
              "px-6 py-3 rounded-[1.4rem] flex items-center justify-between",
              patient.isSafe ? "bg-white/90 backdrop-blur-md" : "bg-red-600 text-white"
            )}>
              <div className="flex items-center gap-3">
                {patient.isSafe ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-white animate-bounce" />
                )}
                <span className="text-[11px] font-black uppercase tracking-[0.2em]">
                  {patient.isSafe ? "Safe Status: All Green" : "CRITICAL ALERT: SOS ACTIVE"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className={cn(
                  "w-2 h-2 rounded-full",
                  patient.status === 'online' ? "bg-emerald-500 shadow-[0_0_10px_rgb(16,185,129)]" : "bg-slate-300"
                )} />
                <span className="text-[9px] font-black uppercase tracking-widest opacity-60">
                  {patient.status === 'online' ? 'Connection: Online' : 'Connection: Private'}
                </span>
              </div>
            </div>
          </motion.div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-2">
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="w-20 h-20 rounded-[2.2rem] overflow-hidden border-4 border-white shadow-2xl">
                  <img 
                    src={patient.avatar} 
                    alt={patient.name} 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="absolute -bottom-1 -right-1 bg-white p-1 rounded-xl shadow-lg">
                  <div className="w-4 h-4 bg-emerald-500 rounded-full border-2 border-white" />
                </div>
              </div>
              <div className="space-y-1">
                <h1 className="text-4xl font-black text-slate-900 tracking-tight leading-none">
                  {patient.name}
                </h1>
                <div className="flex items-center gap-2 text-slate-400">
                  <MapPin className="w-4 h-4" />
                  <span className="text-sm font-bold">Residing: San Francisco, CA</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button 
                onClick={() => setIsAdminDashboardOpen(true)}
                className="flex items-center gap-3 px-8 py-4 bg-blue-600 text-white rounded-2xl shadow-xl font-black uppercase text-[10px] tracking-[0.2em] hover:bg-blue-700 transition-all active:scale-95"
              >
                <Settings className="w-4 h-4" />
                Manage Patient
              </button>
              <button className="flex items-center gap-3 px-8 py-4 bg-slate-900 text-white rounded-2xl shadow-xl font-black uppercase text-[10px] tracking-[0.2em] hover:bg-slate-800 transition-all active:scale-95">
                <BellRing className="w-4 h-4" />
                Quick Nudge
              </button>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column (8 cols) */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* 2. Daily Medication Tracker */}
            <section className="bg-white rounded-[2.5rem] p-10 shadow-[0_20px_60px_rgb(0,0,0,0.02)] border border-slate-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-12">
                <div className="space-y-1">
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                    <Pill className="w-8 h-8 text-blue-600" />
                    Medication Intake
                  </h3>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Global Adherence View</p>
                </div>

                <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-3xl overflow-x-auto max-w-full">
                  {getWeekDates().map((d) => (
                    <button
                      key={d.date}
                      onClick={() => setActiveDate(d.date)}
                      className={cn(
                        "flex flex-col items-center justify-center min-w-[56px] h-20 rounded-2xl transition-all duration-500",
                        activeDate === d.date 
                          ? "bg-white text-slate-900 shadow-xl shadow-slate-200 border border-slate-100" 
                          : "text-slate-400 hover:text-slate-600"
                      )}
                    >
                      <span className="text-[9px] font-black uppercase mb-1 tracking-tighter">{d.day}</span>
                      <span className="text-xl font-black leading-none">{d.date}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {mockData.medications.map((med) => (
                  <div 
                    key={med.id}
                    className="flex items-center justify-between p-7 rounded-[2rem] bg-slate-50/50 border border-slate-100/50 hover:bg-white hover:shadow-2xl hover:shadow-blue-500/5 transition-all group border-l-4"
                    style={{ borderLeftColor: med.status === 'Checked' ? '#10b981' : med.status === 'Missed' ? '#ef4444' : '#3b82f6' }}
                  >
                    <div className="flex items-center gap-6">
                      <div className={cn(
                        "w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500",
                        med.status === 'Checked' ? "bg-emerald-500 text-white" : 
                        med.status === 'Missed' ? "bg-red-500 text-white" : "bg-blue-600 text-white"
                      )}>
                        {med.status === 'Checked' ? <CheckCircle2 className="w-7 h-7" /> : 
                         med.status === 'Missed' ? <XCircle className="w-7 h-7" /> : 
                         <Clock className="w-7 h-7" />}
                      </div>
                      <div>
                        <div className="font-black text-slate-900 text-lg tracking-tight">{med.name}</div>
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Time: {med.time}</div>
                      </div>
                    </div>
                    <div className={cn(
                      "px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-sm",
                      med.status === 'Checked' ? "bg-white text-emerald-600 border border-emerald-50" :
                      med.status === 'Missed' ? "bg-white text-red-600 border border-red-50 animate-pulse" :
                      "bg-white text-blue-600 border border-blue-50"
                    )}>
                      {med.status}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 3. Vital Stats Widget */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {mockData.vitals.map((vital, idx) => (
                <div key={idx} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-6 hover:-translate-y-2 transition-all duration-500 group">
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 bg-slate-900 text-white rounded-2xl flex items-center justify-center transition-transform group-hover:rotate-12">
                      <vital.icon className="w-7 h-7" />
                    </div>
                    <button 
                      onClick={() => handleNudge(vital.label)}
                      className="p-3 hover:bg-blue-50 rounded-2xl transition-all active:scale-95 group/nudge"
                    >
                      <BellRing className={cn(
                        "w-4 h-4 text-slate-300 transition-colors group-hover/nudge:text-blue-600",
                        nudgeSent === vital.label && "animate-ping text-blue-600"
                      )} />
                    </button>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{vital.label}</p>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-4xl font-black text-slate-900">{vital.value}</span>
                      <span className="text-sm font-bold text-slate-400">{vital.unit}</span>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-50 flex items-center justify-between">
                     <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                        <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Normal Range</span>
                     </div>
                     <button 
                       onClick={() => handleNudge(vital.label)}
                       className="text-[10px] font-black text-blue-600 px-4 py-2 bg-blue-50 rounded-xl hover:bg-blue-100 transition-colors"
                     >
                       Update Requested
                     </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column (4 cols) */}
          <div className="lg:col-span-4 space-y-8">
            
            {/* 4. Document Access */}
            <section className="bg-slate-900 text-white rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
              <div className="flex items-center justify-between mb-10 relative z-10">
                <div className="space-y-1">
                  <h3 className="text-2xl font-black tracking-tight italic-serif flex items-center gap-3">
                    <FileText className="w-6 h-6 text-blue-400" />
                    Medical Vault
                  </h3>
                  <p className="text-white/30 text-[10px] font-black uppercase tracking-[0.2em]">Patient Records</p>
                </div>
              </div>

              <div className="space-y-4 relative z-10">
                {mockData.documents.map((doc, idx) => (
                  <div 
                    key={idx}
                    className="flex items-center justify-between p-5 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110">
                        <FileText className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <div className="font-extrabold text-sm text-white mb-0.5">{doc.name}</div>
                        <p className="text-[10px] font-black text-white/30 uppercase tracking-widest">{doc.date}</p>
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-white/20 group-hover:text-blue-400 transition-colors" />
                  </div>
                ))}
              </div>

              <button className="w-full mt-10 py-5 bg-white rounded-3xl text-slate-900 text-[11px] font-black uppercase tracking-[0.3em] hover:bg-blue-400 hover:text-white transition-all shadow-xl shadow-black/20">
                All Archives
              </button>
            </section>

            {/* Quick Actions / Activity */}
            <section className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-slate-100">
               <div className="space-y-6">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.25em]">Recent Activity</h4>
                  <div className="space-y-8">
                     {[
                       { text: "Sarah confirmed Medication (08:00 AM)", time: "2h ago", icon: CheckCircle2, color: "text-emerald-500" },
                       { text: "Doctor shared new Blood Report", time: "4h ago", icon: FileText, color: "text-blue-500" },
                       { text: "Missed Dose: Vitamin D3 (07:00 AM)", time: "3h ago", icon: AlertTriangle, color: "text-red-500" }
                     ].map((item, i) => (
                       <div key={i} className="flex gap-4 relative">
                         {i < 2 && <div className="absolute left-[9px] top-8 bottom-[-24px] w-0.5 bg-slate-50" />}
                         <div className={cn("mt-1 shrink-0 bg-white shadow-sm rounded-full p-1", item.color)}>
                           <item.icon className="w-4 h-4" />
                         </div>
                         <div className="space-y-1">
                           <p className="text-sm font-extrabold text-slate-800 leading-tight">{item.text}</p>
                           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.time}</p>
                         </div>
                       </div>
                     ))}
                  </div>
               </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
