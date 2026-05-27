import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Mic, 
  Calendar, 
  Clock, 
  Pill, 
  Plus, 
  ClipboardList, 
  FileBox, 
  UserRoundSearch,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Activity,
  Bell,
  LayoutDashboard,
  MapPin,
  Users,
  AlertCircle,
  Stethoscope,
  CheckCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { collection, query, where, onSnapshot, orderBy, limit, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './FirebaseProvider';
import { MedicationReminder, Appointment } from '../types';
import PriorityAppointmentBanner from './PriorityAppointmentBanner';
import MedicationTaskBar from './MedicationTaskBar';

interface DependentHomeScreenProps {
  onNavigate: (tab: string) => void;
}

export default function DependentHomeScreen({ onNavigate }: DependentHomeScreenProps) {
  const { user, profile } = useAuth();
  const [nextAppointment, setNextAppointment] = useState<Appointment | null>(null);
  const [todayMeds, setTodayMeds] = useState<MedicationReminder[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [completedMedsCount, setCompletedMedsCount] = useState(0);
  const [connections, setConnections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    // Fetch next appointment
    const qApp = query(
      collection(db, 'appointments'),
      where('uid', '==', user.uid),
      where('dateTime', '>=', Timestamp.now()),
      orderBy('dateTime', 'asc'),
      limit(1)
    );

    const unsubApp = onSnapshot(qApp, (snap) => {
      if (!snap.empty) {
        setNextAppointment({ id: snap.docs[0].id, ...snap.docs[0].data() } as Appointment);
      } else {
        setNextAppointment(null);
      }
    });

    // Fetch today's medications
    const qMeds = query(
      collection(db, 'alarms'),
      where('userId', '==', user.uid),
      where('active', '==', true)
    );

    const unsubMeds = onSnapshot(qMeds, (snap) => {
      const meds = snap.docs.map(d => ({ id: d.id, ...d.data() })) as MedicationReminder[];
      setTodayMeds(meds);
      setLoading(false);
    });

    const startOfToday = new Date();
    startOfToday.setHours(0,0,0,0);
    const qLogs = query(
      collection(db, 'medication_logs'),
      where('patientId', '==', user.uid),
      where('loggedAt', '>=', Timestamp.fromDate(startOfToday))
    );

    const unsubLogs = onSnapshot(qLogs, (snap) => {
      const logData = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setLogs(logData);
      setCompletedMedsCount(logData.filter((l: any) => l.status === 'taken').length);
    });

    // Fetch active connections
    const qConns = query(
      collection(db, 'connections'),
      where('dependentId', '==', user.uid)
    );

    const unsubConns = onSnapshot(qConns, (snap) => {
      setConnections(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubApp();
      unsubMeds();
      unsubLogs();
      unsubConns();
    };
  }, [user]);

  const progress = todayMeds.length > 0 ? (completedMedsCount / todayMeds.length) * 100 : 0;
  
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

  const untakenMeds = todayMeds
    .filter(med => !isTakenToday(med.id))
    .sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div className="space-y-12 animate-in fade-in duration-700">
      <PriorityAppointmentBanner 
        appointment={nextAppointment} 
        onNavigateToVault={() => onNavigate('vault')}
      />

      {/* Medication Tasks Dashboard */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-orange-500" />
            Medication Tasks
          </h2>
          {untakenMeds.length > 0 && (
            <span className="text-[10px] font-black uppercase tracking-widest text-orange-500 bg-orange-50 px-3 py-1 rounded-full border border-orange-100">
              {untakenMeds.length} Remaining Today
            </span>
          )}
        </div>
        
        <div className="flex flex-col gap-4">
          <AnimatePresence mode="popLayout">
            {loading ? (
              <motion.div key="loader" exit={{ opacity: 0 }} className="flex justify-center py-10">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              </motion.div>
            ) : untakenMeds.length > 0 ? (
              untakenMeds.slice(0, 4).map((med) => (
                <MedicationTaskBar 
                  key={med.id}
                  id={med.id}
                  medicineName={med.medicineName}
                  dosage={med.dosage}
                  time={med.time}
                  isTaken={false}
                  isOverdue={parseTime(med.time) < new Date()}
                  userId={user?.uid || ''}
                  logId={getLogId(med.id)}
                />
              ))
            ) : (
              <motion.div 
                key="celebration"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-emerald-50/50 border-2 border-dashed border-emerald-100 rounded-[2.5rem] p-10 text-center"
              >
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-8 h-8 stroke-[3px]" />
                  </div>
                  <h4 className="text-xl font-black text-slate-900 tracking-tight">All set!</h4>
                  <p className="text-sm text-slate-500 font-medium">You've taken all your medicines for now.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Header */}
      <header className="space-y-1">
        <h1 className="text-4xl font-black text-slate-800 tracking-tight">
          Welcome back, {profile?.displayName?.split(' ')[0] || 'Sarah'}
        </h1>
        <p className="text-slate-500 font-medium">Here's your health overview for today</p>
      </header>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Medications Checker Card */}
        <BentoCard
          title="Medicine Checker"
          description="Check usage, dosage & side effects"
          icon={Pill}
          badge="AI Powered"
          badgeVariant="success"
          footer="Scan your prescription"
          variant="med"
          onClick={() => onNavigate('med_checker')}
        />

        {/* Symptoms Checker Card */}
        <BentoCard
          title="Symptoms Checker"
          description="AI Analysis of your health symptoms"
          icon={Stethoscope}
          badge="AI Voice"
          badgeVariant="cyan"
          footer="Start voice analysis"
          variant="care"
          onClick={() => onNavigate('symptoms')}
        />

        {/* Find Doctor Card */}
        <BentoCard
          title="Find Doctor"
          description="Locate specialists near you"
          icon={UserRoundSearch}
          badge="Verified"
          badgeVariant="cyan"
          footer="Available 24/7"
          variant="doctors"
          onClick={() => onNavigate('doctors')}
        />

        {/* Pharmacy Card */}
        <BentoCard
          title="Pharmacy"
          description="Refill prescriptions & find stores"
          icon={MapPin}
          badge="Active"
          badgeVariant="success"
          footer="Nearest open now"
          variant="pharmacy"
          onClick={() => onNavigate('pharmacy')}
        />

        {/* Appointments Card */}
        <BentoCard
          title="Appointments"
          description="Manage doctor visits"
          icon={Calendar}
          badge={`${nextAppointment ? '1 upcoming' : 'No upcoming'}`}
          footer={nextAppointment ? `Next: ${nextAppointment.dateTime?.toDate().toLocaleDateString()}, ${nextAppointment.dateTime?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'No upcoming visits'}
          variant="app"
          onClick={() => onNavigate('appointments')}
        />

        {/* Health Vault Card */}
        <BentoCard
          title="Health Vault"
          description="View recent documents"
          icon={FileBox}
          badge="12 files"
          footer="Last upload: 2 days ago"
          variant="vault"
          onClick={() => onNavigate('vault')}
        />

        {/* Caregiver Connection Card */}
        <BentoCard
          title="Manage Care"
          description="Link caregivers & set access"
          icon={Users}
          badge={connections.length > 0 ? `${connections.length} live` : 'Not linked'}
          badgeVariant={connections.length > 0 ? 'cyan' : 'default'}
          footer="Manage family circle"
          variant="care"
          onClick={() => onNavigate('accounts')}
        />
      </div>
    </div>
  );
}

interface BentoCardProps {
  title: string;
  description: string;
  icon: any;
  badge?: string;
  badgeVariant?: 'default' | 'success' | 'cyan';
  footer: string;
  variant: 'med' | 'app' | 'doctors' | 'pharmacy' | 'alarm' | 'vault' | 'care';
  onClick: () => void;
}

function BentoCard({ title, description, icon: Icon, badge, badgeVariant = 'default', footer, variant, onClick }: BentoCardProps) {
  const styles = {
    med: "bg-[--card-med-bg] hover:shadow-blue-100",
    app: "bg-[--card-app-bg] hover:shadow-purple-100",
    doctors: "bg-[--card-care-bg] hover:shadow-cyan-100",
    pharmacy: "bg-[--card-vault-bg] hover:shadow-emerald-100",
    alarm: "bg-[--card-alarm-bg] hover:shadow-amber-100",
    vault: "bg-[--card-vault-bg] hover:shadow-emerald-100",
    care: "bg-[--card-care-bg] hover:shadow-cyan-100"
  };

  const iconStyles = {
    med: "bg-[--card-med-accent] text-blue-600",
    app: "bg-[--card-app-accent] text-purple-600",
    doctors: "bg-[--card-care-accent] text-cyan-600",
    pharmacy: "bg-[--card-vault-accent] text-emerald-600",
    alarm: "bg-[--card-alarm-accent] text-amber-600",
    vault: "bg-[--card-vault-accent] text-emerald-600",
    care: "bg-[--card-care-accent] text-cyan-600"
  };

  return (
    <motion.div
      whileHover={{ y: -5 }}
      onClick={onClick}
      className={cn(
        "relative p-8 rounded-[2.5rem] cursor-pointer transition-all duration-300 border border-transparent hover:border-white shadow-sm flex flex-col justify-between min-h-[320px]",
        styles[variant]
      )}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={cn("p-4 rounded-2xl flex items-center justify-center shadow-inner", iconStyles[variant])}>
          <Icon className="w-6 h-6" />
        </div>
        {badge && (
          <span className={cn(
            "text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full shadow-sm",
            badgeVariant === 'success' ? "bg-emerald-100 text-emerald-700" : 
            badgeVariant === 'cyan' ? "bg-cyan-100 text-cyan-700" :
            variant === 'med' ? "bg-blue-100 text-blue-700" :
            variant === 'app' ? "bg-purple-100 text-purple-700" :
            variant === 'doctors' ? "bg-cyan-100 text-cyan-700" :
            variant === 'pharmacy' ? "bg-emerald-100 text-emerald-700" :
            variant === 'alarm' ? "bg-amber-100 text-amber-700" :
            variant === 'vault' ? "bg-emerald-100 text-emerald-700" :
            "bg-cyan-100 text-cyan-700"
          )}>
            {badge}
          </span>
        )}
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <h3 className="text-2xl font-black text-slate-800 tracking-tight">{title}</h3>
          <p className="text-slate-500 font-medium leading-normal">{description}</p>
        </div>
        
        <div className="pt-6 border-t border-black/5 flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{footer}</span>
          <ChevronRight className="w-4 h-4 text-slate-300" />
        </div>
      </div>
    </motion.div>
  );
}
