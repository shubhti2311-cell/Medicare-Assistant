import React, { useState, useEffect } from 'react';
import { Search, Pill, AlertCircle, ChevronRight, Camera } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { lookupMedicine } from '../services/geminiService';
import { MOCK_MEDICINES } from '../data/mockData';
import { Medicine } from '../types';
import CameraSearch from './CameraSearch';

export default function MedicineSearch() {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Medicine[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const searchRef = React.useRef<HTMLFormElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const performSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    setShowSuggestions(false);
    try {
      // Try mock first for speed/demo, then fallback to AI
      const localMatch = MOCK_MEDICINES.find(m => m.name.toLowerCase().includes(searchQuery.toLowerCase()));
      if (localMatch) {
        setResult(localMatch);
      } else {
        const aiResult = await lookupMedicine(searchQuery);
        setResult(aiResult);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (val: string) => {
    setQuery(val);
    if (val.trim()) {
      const filtered = MOCK_MEDICINES.filter(m => 
        m.name.toLowerCase().includes(val.toLowerCase())
      ).slice(0, 5);
      setSuggestions(filtered);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const selectSuggestion = (medicine: Medicine) => {
    setQuery(medicine.name);
    setShowSuggestions(false);
    setResult(medicine);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(query);
  };

  const handleCameraDetected = (name: string) => {
    setQuery(name);
    setShowCamera(false);
    performSearch(name);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Medicine Lookup</h2>
          <p className="text-slate-500 text-sm">Search for drugs to understand their uses and safety.</p>
        </div>
        <button
          onClick={() => setShowCamera(true)}
          className="p-3 bg-slate-100 text-slate-600 rounded-2xl hover:bg-slate-200 transition-all flex items-center gap-2 font-bold text-xs uppercase tracking-widest"
        >
          <Camera className="w-5 h-5" />
          Scan
        </button>
      </div>

      <form onSubmit={handleSearch} className="relative" ref={searchRef}>
        <div className="relative group">
          <input
            type="text"
            value={query}
            onChange={(e) => handleInputChange(e.target.value)}
            onFocus={() => query.trim() && setShowSuggestions(true)}
            placeholder="Enter medicine name (e.g., Paracetamol)"
            className="w-full pl-12 pr-4 py-5 bg-white rounded-[2rem] border-2 border-slate-100 text-slate-900 focus:border-brand-primary outline-none transition-all shadow-sm font-medium"
          />
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 group-focus-within:text-brand-primary transition-colors" />
          
          <AnimatePresence>
            {showSuggestions && suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute top-full left-0 right-0 mt-2 bg-white rounded-3xl border border-slate-100 shadow-2xl z-50 overflow-hidden"
              >
                {suggestions.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => selectSuggestion(m)}
                    className="w-full px-6 py-4 text-left hover:bg-slate-50 flex items-center gap-4 transition-colors border-b border-slate-50 last:border-0"
                  >
                    <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
                      <Pill className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{m.name}</div>
                      <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{m.primaryUses?.[0] || 'Medical Use'}</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 ml-auto" />
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        <button
          type="submit"
          disabled={loading}
          className="absolute right-2.5 top-[7px] bg-brand-primary text-white px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-brand-secondary transition-all disabled:opacity-50 shadow-lg shadow-blue-200"
        >
          {loading ? '...' : 'Search'}
        </button>
      </form>

      <AnimatePresence>
        {showCamera && (
          <CameraSearch
            onDetected={handleCameraDetected}
            onClose={() => setShowCamera(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="theme-card space-y-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{result.name}</h3>
                <div className="flex flex-wrap gap-2 mt-2">
                  {result.primaryUses?.map((use: string) => (
                    <span key={use} className="px-3 py-1 bg-sky-50 text-brand-primary text-[11px] font-bold uppercase tracking-wider rounded-lg border border-sky-100">
                      {use}
                    </span>
                  ))}
                </div>
              </div>
              <div className="icon-circle w-12 h-12 rounded-xl">
                <Pill className="w-6 h-6" />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Description</h4>
                <p className="text-slate-700 mt-1 text-sm leading-relaxed">{result.description}</p>
              </div>

              {result.dosageInfo && (
                <div>
                  <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Dosage Info</h4>
                  <p className="text-slate-700 mt-1 text-sm leading-relaxed">{result.dosageInfo}</p>
                </div>
              )}

              {result.sideEffects && result.sideEffects.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Common Side Effects</h4>
                  <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {result.sideEffects.map((effect: string) => (
                      <li key={effect} className="flex items-center gap-2 text-slate-600 text-xs">
                        <ChevronRight className="w-3.5 h-3.5 text-brand-primary" />
                        {effect}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="p-4 bg-warning-bg rounded-xl border border-amber-100 flex gap-3">
              <AlertCircle className="w-5 h-5 text-warning-text shrink-0" />
              <p className="text-[11px] text-warning-text leading-relaxed font-medium">
                <strong>Disclaimer:</strong> I am an AI, not a doctor. This information is for educational purposes. Consult a professional for diagnosis.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
