import React, { useState, useEffect, useMemo } from 'react';
import { Pill, Search, Loader2, AlertTriangle, CheckCircle, Info, ArrowRight, Camera, Sparkles, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { lookupMedicine, extractMedicineNameFromImage } from '../services/geminiService';
import { cn } from '../lib/utils';
import { useRef } from 'react';

// Top common medicines for instant suggestions
const COMMON_MEDICINES = [
  "Atorvastatin", "Levothyroxine", "Lisinopril", "Metformin", "Amlodipine", "Metoprolol", "Albuterol", "Omeprazole", "Losartan", "Gabapentin", 
  "Sertraline", "Hydrochlorothiazide", "Montelukast", "Furosemide", "Fluticasone", "Amoxicillin", "Pantoprazole", "Escitalopram", "Simvastatin", "Prednisone", 
  "Rosuvastatin", "Tamsulosin", "Meloxicam", "Zolpidem", "Ibuprofen", "Paracetamol", "Aspirin", "Warfarin", "Clopidogrel", "Apixaban",
  "Rivaroxaban", "Duloxetine", "Bupropion", "Venlafaxine", "Citalopram", "Fluoxetine", "Trazodone", "Alprazolam", "Lorazepam", "Diazepam",
  "Clonazepam", "Buspirone", "Quetiapine", "Aripiprazole", "Risperidone", "Sumatriptan", "Topiramate", "Lamotrigine", "Levetiracetam", "Valproate",
  "Diltiazem", "Verapamil", "Spironolactone", "Carvedilol", "Bisoprolol", "Atenolol", "Ramipril", "Enalapril", "Valsartan", "Candesartan",
  "Doxycycline", "Azithromycin", "Cephalexin", "Ciprofloxacin", "Sulfamethoxazole", "Nitrofurantoin", "Fluconazole", "Acyclovir", "Valacyclovir", "Oseltamivir",
  "Metronidazole", "Clindamycin", "Levofloxacin", "Mupirocin", "Nystatin", "Ketoconazole", "Prednisolone", "Methylprednisolone", "Dexamethasone", "Hydrocortisone",
  "Metoclopramide", "Ondansetron", "Promethazine", "Meclizine", "Ranitidine", "Famotidine", "Lansoprazole", "Esomeprazole", "Sucralfate", "Dicyclomine",
  "Tiotropium", "Ipratropium", "Salmeterol", "Budenoside", "Mometasone", "Guaifenesin", "Benzonatate", "Codeine", "Hydrocodone", "Oxycodone",
  "Tramadol", "Morphine", "Fentanyl", "Allopurinol", "Colchicine", "Finasteride", "Sildenafil", "Tadalafil", "Estradiol", "Progesterone",
  "Levonorgestrel", "Ethinyl Estradiol", "Medroxyprogesterone", "Testosterone", "Alendronate", "Insulin Glargine", "Insulin Lispro", "Insulin Aspart", "Glipizide", "Glyburide",
  "Pioglitazone", "Sitagliptin", "Liraglutide", "Empagliflozin", "Dapagliflozin", "Ezetimibe", "Gemfibrozil", "Fenofibrate", "Latanoprost", "Timolol",
  "Brimonidine", "Dorcezolamide", "Cyclobenzaprine", "Baclofen", "Tizanidine", "Methocarbamol", "Donepezil", "Memantine", "Rivastigmine", "Galantamine",
  "Phenobarbital", "Phenytoin", "Pregabalin", "Primidone", "Bacitracin", "Polymyxin B", "Neomycin", "Silver Sulfadiazine"
];

// Extraction helpers for partial JSON streaming
const extractField = (json: string, key: string) => {
  const regex = new RegExp(`"${key}"\\s*:\\s*"([^"]*)`, 'i');
  const match = json.match(regex);
  return match ? match[1].replace(/\\"/g, '"') : '';
};

const extractArray = (json: string, key: string) => {
  const regex = new RegExp(`"${key}"\\s*:\\s*\\[([^\\]]*)`, 'i');
  const match = json.match(regex);
  if (!match) return [];
  return match[1]
    .split(',')
    .map(item => item.trim().replace(/^"|"$/g, '').replace(/\\"/g, '"'))
    .filter(item => item !== '' && !item.startsWith('['));
};

function SkeletonCard() {
  return (
    <div className="theme-card space-y-6 animate-pulse border-blue-50">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-slate-100 rounded-xl" />
          <div className="space-y-2">
            <div className="h-6 w-32 bg-slate-100 rounded" />
            <div className="flex gap-2">
              <div className="h-4 w-12 bg-slate-50 rounded" />
              <div className="h-4 w-12 bg-slate-50 rounded" />
            </div>
          </div>
        </div>
        <div className="w-6 h-6 bg-slate-100 rounded-full" />
      </div>
      <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-50 space-y-6">
        <div className="space-y-2">
          <div className="h-3 w-20 bg-slate-100 rounded" />
          <div className="h-4 w-full bg-slate-100 rounded" />
          <div className="h-4 w-4/5 bg-slate-100 rounded" />
        </div>
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="h-3 w-24 bg-slate-100 rounded" />
            <div className="h-4 w-full bg-slate-100 rounded" />
          </div>
          <div className="space-y-2">
            <div className="h-3 w-24 bg-slate-100 rounded" />
            <div className="h-10 w-full bg-slate-100 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MedicineChecker() {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [activeTab, setActiveTab] = useState<'search' | 'visual'>('search');
  const [result, setResult] = useState<any>(null);
  const [partialResult, setPartialResult] = useState<any>(null);
  const [streamingText, setStreamingText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Debounce logic
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Suggestions logic
  const filteredSuggestions = useMemo(() => {
    if (!debouncedQuery.trim() || debouncedQuery.length < 2) return [];
    return COMMON_MEDICINES.filter(med => 
      med.toLowerCase().includes(debouncedQuery.toLowerCase())
    ).slice(0, 8);
  }, [debouncedQuery]);

  // Click outside suggestions hide
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCheck = async (e?: React.FormEvent, medicineName?: string) => {
    if (e) e.preventDefault();
    const target = medicineName || query;
    if (!target.trim()) return;

    setLoading(true);
    setScanning(false);
    setError(null);
    setStreamingText('');
    setResult(null);
    setPartialResult(null);
    setShowSuggestions(false);
    
    try {
      let finalData = '';
      for await (const chunk of lookupMedicine(target)) {
        finalData = chunk;
        setStreamingText(chunk);

        // Live extraction for responsive streaming UI
        const name = extractField(chunk, 'name');
        const summary = extractField(chunk, 'summary');
        const description = extractField(chunk, 'description');
        const dosageInfo = extractField(chunk, 'dosageInfo');
        const primaryUses = extractArray(chunk, 'primaryUses');
        const sideEffects = extractArray(chunk, 'sideEffects');

        if (name || summary || description) {
          setPartialResult({
            name,
            summary,
            description,
            dosageInfo,
            primaryUses,
            sideEffects,
            isPartial: true
          });
        }
      }
      
      try {
        const parsed = JSON.parse(finalData);
        setResult(parsed);
        setPartialResult(null);
      } catch (e) {
        // If final parse fails, keep the last partial if it looks good, or show error
        if (partialResult?.name) {
          setResult({ ...partialResult, isPartial: false });
        } else {
          setError('Pharmacological analysis complete, but data formatting failed. Please try a more specific drug name.');
        }
      }

      if (medicineName) setQuery(medicineName);
    } catch (err) {
      setError('HealthBridge AI encountered a connection bottleneck. Please retry your search.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setScanning(true);
    setError(null);
    setResult(null);

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        try {
          const name = await extractMedicineNameFromImage(base64);
          if (name) {
            handleCheck(undefined, name);
          } else {
            setError('Could not read medicine name from image. Please try typing it.');
            setLoading(false);
            setScanning(false);
          }
        } catch (err) {
          setError('AI analysis failed. Please try a clearer photo or type the name.');
          setLoading(false);
          setScanning(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError('Failed to read image file.');
      setLoading(false);
      setScanning(false);
    }
  };

  const highlightMatch = (text: string, match: string) => {
    if (!match) return text;
    const parts = text.split(new RegExp(`(${match})`, 'gi'));
    return (
      <>
        {parts.map((part, i) => 
          part.toLowerCase() === match.toLowerCase() 
            ? <span key={i} className="text-blue-600 font-black">{part}</span> 
            : <span key={i}>{part}</span>
        )}
      </>
    );
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="flex flex-col gap-2">
        <h2 className="text-4xl font-black text-slate-900 tracking-tight leading-none">Medicine Companion</h2>
        <p className="text-slate-500 font-medium text-lg">Instant pharmacological intelligence for patient safety.</p>
      </div>

      <div className="flex p-1.5 bg-slate-100 rounded-3xl w-fit">
        <button 
          onClick={() => setActiveTab('search')}
          className={cn(
            "px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all",
            activeTab === 'search' ? "bg-white text-blue-600 shadow-xl shadow-slate-200" : "text-slate-400 hover:text-slate-600"
          )}
        >
          Text Search
        </button>
        <button 
          onClick={() => setActiveTab('visual')}
          className={cn(
            "px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all",
            activeTab === 'visual' ? "bg-blue-600 text-white shadow-xl shadow-blue-200" : "text-slate-400 hover:text-slate-600"
          )}
        >
          Visual ID
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'visual' ? (
          <motion.div 
            key="visual-tab"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[3rem] p-12 text-white relative overflow-hidden shadow-2xl shadow-blue-200"
          >
            <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full -mr-40 -mt-40 blur-3xl" />
            <div className="absolute bottom-0 left-0 w-40 h-40 bg-white/5 rounded-full -ml-20 -mb-20 blur-2xl" />
            
            <div className="relative z-10 flex flex-col items-center text-center space-y-10">
               <div className="w-24 h-24 bg-white/10 rounded-[2.5rem] flex items-center justify-center backdrop-blur-xl border border-white/20 shadow-inner">
                  <Camera className="w-12 h-12 text-white" />
               </div>
               
               <div className="space-y-4">
                 <h3 className="text-4xl font-black tracking-tight leading-none">AI Vision Scanner</h3>
                 <p className="text-white/80 max-w-sm mx-auto font-medium text-lg leading-relaxed">
                   Instantly identify prescriptions by photographing labels or pill containers.
                 </p>
               </div>

               <button 
                 onClick={() => fileInputRef.current?.click()}
                 disabled={loading}
                 className="group flex items-center gap-4 bg-white text-blue-600 px-12 py-6 rounded-[2.5rem] shadow-2xl hover:scale-105 hover:bg-slate-50 transition-all active:scale-95 disabled:opacity-50"
               >
                 <Camera className="w-7 h-7 group-hover:rotate-12 transition-transform" />
                 <span className="text-xl font-black tracking-tight uppercase">Analyze Prescription</span>
               </button>

               <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-[0.3em] text-white/40">
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_10px_#34d399]" />
                  Secure Health Cloud • Private Node
               </div>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="search-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="relative"
            ref={searchRef}
          >
            <form onSubmit={handleCheck} className="flex flex-col sm:flex-row gap-4 relative">
              <div className="flex-1 flex items-center gap-4 bg-white rounded-[2rem] px-8 py-5 border-2 border-slate-50 shadow-sm focus-within:border-blue-100 focus-within:ring-4 focus-within:ring-blue-50 transition-all">
                <Search className="w-6 h-6 text-blue-600" />
                <input 
                  type="text" 
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="Enter medication (e.g. Lisinopril)..." 
                  className="flex-1 bg-transparent border-none outline-none text-slate-800 text-lg font-bold placeholder:text-slate-300"
                />
              </div>
              <button 
                type="submit"
                disabled={loading}
                className="flex items-center justify-center gap-3 bg-slate-900 text-white font-black px-12 py-5 rounded-[2rem] shadow-2xl hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-50 min-w-[180px]"
              >
                {loading && !scanning ? <Loader2 className="w-6 h-6 animate-spin" /> : <ArrowRight className="w-6 h-6 font-black" />}
                <span className="text-lg">Run Discovery</span>
              </button>
            </form>

            <AnimatePresence>
              {showSuggestions && filteredSuggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute left-0 right-0 mt-2 bg-white rounded-[2rem] shadow-2xl border border-slate-50 z-[100] overflow-hidden p-2"
                >
                  <div className="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-50">
                    Trusted Fast Matches
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {filteredSuggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => {
                          setQuery(suggestion);
                          handleCheck(undefined, suggestion);
                        }}
                        className="w-full text-left px-6 py-4 hover:bg-blue-50/50 transition-colors flex items-center gap-4 group"
                      >
                        <div className="w-8 h-8 bg-slate-50 group-hover:bg-blue-100 rounded-xl flex items-center justify-center transition-colors">
                          <Pill className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
                        </div>
                        <span className="text-slate-700 font-bold text-base">
                          {highlightMatch(suggestion, query)}
                        </span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        accept="image/*" 
        capture="environment"
        className="hidden" 
      />

      {loading && !result && !partialResult && (
        <div className="space-y-6">
          {scanning ? (
            <div className="p-16 bg-white border-2 border-blue-50 rounded-[3rem] flex flex-col items-center justify-center space-y-8 shadow-xl animate-in fade-in zoom-in duration-500">
               <div className="relative">
                  <div className="w-24 h-24 bg-blue-50 text-blue-600 rounded-[2.5rem] flex items-center justify-center">
                    <Camera className="w-10 h-10" />
                  </div>
                  <div className="absolute -inset-4 border-4 border-blue-600 border-t-transparent rounded-[3rem] animate-spin" />
               </div>
               <div className="text-center space-y-2">
                 <p className="text-2xl font-black text-slate-900 tracking-tight">AI Visioning...</p>
                 <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Extracting Bio-Data</p>
               </div>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex items-center gap-3 px-6 py-4 bg-blue-50/50 rounded-2xl w-fit animate-pulse border border-blue-100">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <span className="text-sm font-black text-blue-800 uppercase tracking-widest">HealthBridge AI is streaming...</span>
              </div>
              <div className="relative">
                 <SkeletonCard />
                 {streamingText && (
                   <div className="absolute inset-0 bg-white/40 backdrop-blur-[2px] flex items-end p-8 rounded-[2.5rem] overflow-hidden">
                      <p className="text-[10px] font-mono text-slate-400 leading-relaxed truncate opacity-40">
                        {streamingText}
                      </p>
                   </div>
                 )}
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <motion.div 
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="p-6 bg-red-50 text-red-700 rounded-3xl border-2 border-red-100 flex items-center gap-4 font-bold"
        >
          <AlertTriangle className="w-6 h-6 shrink-0" />
          {error}
        </motion.div>
      )}

      <AnimatePresence mode="wait">
        {(result || partialResult) && (
          <motion.div
            key={result?.name || partialResult?.name || 'result'}
            initial={{ opacity: 0, scale: 0.98, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 20 }}
            className={cn(
              "theme-card space-y-8 !p-10 border-blue-100 shadow-2xl relative overflow-hidden transition-all duration-500",
              (partialResult || result?.isPartial) && "opacity-90 ring-2 ring-blue-400 ring-offset-4 ring-offset-slate-50"
            )}
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/30 rounded-full -mr-16 -mt-16 blur-2xl" />
            
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-5">
                <div className={cn(
                  "w-16 h-16 rounded-3xl flex items-center justify-center shadow-2xl transition-all duration-500",
                  (result || partialResult?.name) ? "bg-blue-600 text-white shadow-blue-100 ring-4 ring-blue-50" : "bg-slate-100 text-slate-300"
                )}>
                  <Pill className={cn("w-8 h-8", !result && !partialResult?.name && "animate-pulse")} />
                </div>
                <div>
                  <h3 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                    {result?.name || partialResult?.name || "Discovery in progress..."}
                    {loading && <Loader2 className="w-5 h-5 animate-spin text-blue-600" />}
                  </h3>
                  <div className="flex flex-wrap gap-2 mt-2 min-h-[28px]">
                    {(result?.primaryUses || partialResult?.primaryUses)?.map((use: string) => (
                      <span key={use} className="text-[10px] font-black uppercase tracking-widest text-blue-700 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100 animate-in fade-in zoom-in duration-300">
                        {use}
                      </span>
                    ))}
                    {loading && (result?.primaryUses?.length === 0 && partialResult?.primaryUses?.length === 0) && (
                      <div className="h-6 w-24 bg-slate-100 rounded-xl animate-pulse" />
                    )}
                  </div>
                </div>
              </div>
              <div className={cn(
                "p-3 rounded-2xl border transition-all duration-500",
                result ? "bg-emerald-50 border-emerald-100" : "bg-slate-50 border-slate-100"
              )}>
                <CheckCircle className={cn("w-8 h-8", result ? "text-emerald-500" : "text-slate-200")} />
              </div>
            </div>

            {(result?.summary || partialResult?.summary) && (
              <div className="relative p-8 bg-blue-600 rounded-[2rem] text-white shadow-xl shadow-blue-100 overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110" />
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className={cn("w-4 h-4 text-blue-200", loading && "animate-spin")} />
                    <span className="text-[10px] font-black uppercase tracking-widest text-blue-100">
                      {loading ? "Streaming Quick Summary" : "AI Quick Summary"}
                    </span>
                  </div>
                  <p className="text-lg font-bold leading-relaxed">
                    {result?.summary || partialResult?.summary}
                    {loading && <span className="inline-block w-2 h-5 bg-blue-200 ml-1 animate-pulse" />}
                  </p>
                </div>
              </div>
            )}

            <div className="bg-white/50 p-10 rounded-[2.5rem] border-2 border-slate-50 space-y-8 backdrop-blur-sm shadow-inner">
              <div>
                <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 mb-4 flex items-center gap-3">
                  <Info className="w-4 h-4" /> Full Description
                </h4>
                <div className="min-h-[60px]">
                  { (result?.description || partialResult?.description) ? (
                    <p className="text-lg text-slate-700 leading-relaxed font-medium animate-in fade-in duration-500">
                      "{result?.description || partialResult?.description}"
                      {loading && !result?.description && <span className="inline-block w-1.5 h-4 bg-slate-300 ml-1 animate-pulse" />}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
                      <div className="h-4 w-4/5 bg-slate-100 rounded animate-pulse" />
                    </div>
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 pt-8 border-t border-slate-100">
                <div className="space-y-4">
                  <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 mb-4 flex items-center gap-3">
                    <Clock className="w-4 h-4" /> Typical Regimen
                  </h4>
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm min-h-[80px]">
                    { (result?.dosageInfo || partialResult?.dosageInfo) ? (
                      <p className="text-base font-bold text-slate-800 leading-relaxed">
                        {result?.dosageInfo || partialResult?.dosageInfo}
                      </p>
                    ) : (
                      <div className="h-4 w-3/4 bg-slate-100 rounded animate-pulse" />
                    )}
                  </div>
                </div>
                <div className="space-y-4">
                  <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 mb-4 flex items-center gap-3 text-amber-500">
                    <AlertTriangle className="w-4 h-4" /> Usage Alerts
                  </h4>
                  <ul className="space-y-3 min-h-[100px]">
                    {(result?.sideEffects || partialResult?.sideEffects)?.map((effect: string) => (
                      <li key={effect} className="text-sm font-bold text-slate-600 flex items-start gap-4 group animate-in slide-in-from-left-2 duration-300">
                        <div className="w-2 h-2 bg-slate-300 rounded-full mt-2 group-hover:bg-amber-400 transition-colors" />
                        <span className="flex-1">{effect}</span>
                      </li>
                    ))}
                    {loading && (result?.sideEffects?.length === 0 && partialResult?.sideEffects?.length === 0) && (
                      <li className="flex items-center gap-4">
                        <div className="w-2 h-2 bg-slate-100 rounded-full animate-pulse" />
                        <div className="h-4 w-2/3 bg-slate-100 rounded animate-pulse" />
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </div>

            <div className="p-6 bg-slate-900 text-white rounded-3xl flex gap-5 items-center">
              <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-amber-400" />
              </div>
              <p className="text-xs font-bold leading-relaxed opacity-80">
                <strong>Safety Protocol:</strong> This information is synthesized by Gemini 3 Flash. Always verify with your physician or pharmacist before starting a new regimen.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
