import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Image as ImageIcon, 
  FileSearch, 
  Activity, 
  Folder, 
  QrCode, 
  Upload, 
  Search,
  ChevronRight,
  MoreVertical,
  Download,
  Share2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './FirebaseProvider';
import { cn } from '../lib/utils';

interface VaultItem {
  id: string;
  fileName: string;
  category: string;
  fileUrl: string;
  uploadDate: any;
  size: number;
}

const FOLDERS = [
  { id: 'Prescription', label: 'Prescriptions', icon: FileText, color: 'blue' },
  { id: 'Lab Report', label: 'Lab Reports', icon: Activity, color: 'emerald' },
  { id: 'Scan', label: 'Scans & Images', icon: ImageIcon, color: 'indigo' },
  { id: 'Other', label: 'General', icon: Folder, color: 'slate' },
];

export default function MedicalVault() {
  const { user } = useAuth();
  const [items, setItems] = useState<VaultItem[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'users', user.uid, 'records'),
      orderBy('uploadDate', 'desc')
    );

    return onSnapshot(q, (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })) as VaultItem[]);
    });
  }, [user]);

  const filteredItems = items.filter(item => {
    const matchesSearch = item.fileName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFolder = selectedFolder ? item.category === selectedFolder : true;
    return matchesSearch && matchesFolder;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header & Controls */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Medical Vault</h1>
          <p className="text-slate-500 font-medium">Your health data, encrypted and accessible.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowQR(true)}
            className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-100 rounded-2xl shadow-sm text-sm font-bold text-slate-700 hover:border-blue-200 transition-all"
          >
            <QrCode className="w-4 h-4 text-blue-600" />
            Share with Doctor
          </button>
          <button className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-2xl shadow-xl shadow-blue-100 text-sm font-bold hover:bg-blue-700 transition-all">
            <Upload className="w-4 h-4" />
            Upload New
          </button>
        </div>
      </header>

      {/* Folders Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {FOLDERS.map((folder) => {
          const count = items.filter(i => i.category === folder.id).length;
          const isActive = selectedFolder === folder.id;

          return (
            <button
              key={folder.id}
              onClick={() => setSelectedFolder(isActive ? null : folder.id)}
              className={cn(
                "p-8 rounded-[2.5rem] border-2 transition-all flex flex-col items-start gap-4 text-left group",
                isActive 
                  ? "bg-slate-900 border-slate-900 text-white shadow-2xl" 
                  : "bg-white border-slate-50 hover:border-slate-200 shadow-xl shadow-slate-100/50"
              )}
            >
              <div className={cn(
                "p-3 rounded-2xl",
                isActive ? "bg-white/10" : "bg-slate-50 group-hover:bg-blue-50 transition-colors"
              )}>
                <folder.icon className={cn(
                  "w-6 h-6",
                  isActive ? "text-white" : "text-slate-400 group-hover:text-blue-600"
                )} />
              </div>
              <div>
                <h3 className="font-bold text-base leading-tight">{folder.label}</h3>
                <p className={isActive ? "text-slate-400 text-xs mt-1" : "text-slate-400 text-xs mt-1"}>
                  {count} Files
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Files List */}
      <section className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-100/50 overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-4 bg-slate-50 px-4 py-2 rounded-xl border border-slate-100 w-full max-w-sm">
            <Search className="w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search in vault..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="bg-transparent border-none outline-none text-sm font-medium w-full"
            />
          </div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
            {filteredItems.length} Total Records
          </p>
        </div>

        <div className="divide-y divide-slate-50">
          {filteredItems.map((item) => (
            <div key={item.id} className="p-6 flex items-center justify-between hover:bg-slate-50/50 transition-colors group">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white border border-slate-100 rounded-xl flex items-center justify-center shadow-sm">
                  {item.category === 'Prescription' ? <FileText className="w-5 h-5 text-blue-500" /> :
                   item.category === 'Lab Report' ? <Activity className="w-5 h-5 text-emerald-500" /> :
                   item.category === 'Scan' ? <ImageIcon className="w-5 h-5 text-indigo-500" /> :
                   <Folder className="w-5 h-5 text-slate-400" />}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{item.fileName}</h4>
                  <div className="flex items-center gap-3 text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">
                    <span>{(item.size / 1024 / 1024).toFixed(2)} MB</span>
                    <span className="w-1 h-1 rounded-full bg-slate-200" />
                    <span>{item.uploadDate?.toDate().toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-xl transition-all">
                  <Download className="w-4 h-4 text-slate-400 hover:text-blue-600" />
                </button>
                <button className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-xl transition-all">
                  <Share2 className="w-4 h-4 text-slate-400 hover:text-blue-600" />
                </button>
                <button className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-xl transition-all">
                  <MoreVertical className="w-4 h-4 text-slate-300" />
                </button>
              </div>
            </div>
          ))}

          {filteredItems.length === 0 && (
            <div className="p-20 flex flex-col items-center justify-center opacity-30">
              <FileSearch className="w-16 h-16 mb-4" />
              <p className="text-sm font-black uppercase tracking-widest">No matching records found</p>
            </div>
          )}
        </div>
      </section>

      {/* QR Modal */}
      <AnimatePresence>
        {showQR && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowQR(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-[3rem] p-10 text-center shadow-2xl"
            >
              <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <QrCode className="w-10 h-10" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-2">Secure Access QR</h2>
              <p className="text-slate-500 text-sm mb-8 font-medium">Show this to your doctor to grant one-time access to your medical vault.</p>
              
              <div className="aspect-square w-full bg-slate-50 rounded-[2.5rem] border-4 border-slate-100 flex items-center justify-center p-10 mb-8 overflow-hidden relative group">
                {/* Large high-contrast QR Placeholder */}
                <div className="w-full h-full border-2 border-slate-900 p-2 relative">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-8 border-l-8 border-slate-900" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-8 border-r-8 border-slate-900" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-8 border-l-8 border-slate-900" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-8 border-r-8 border-slate-900" />
                  <div className="w-full h-full flex flex-col gap-2 p-4">
                    <div className="flex-1 bg-slate-900 w-full" />
                    <div className="flex-1 flex gap-2">
                       <div className="flex-1 bg-slate-900" />
                       <div className="flex-1 border-4 border-slate-900" />
                    </div>
                  </div>
                </div>
                <div className="absolute inset-0 bg-white/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                   <p className="px-4 py-2 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-xl">Scanning Mode Active</p>
                </div>
              </div>

              <button 
                onClick={() => setShowQR(false)}
                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all"
              >
                Close Secure Portal
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
