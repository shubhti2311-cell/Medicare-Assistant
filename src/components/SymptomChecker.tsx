import React, { useState, useEffect } from 'react';
import { Stethoscope, AlertTriangle, UserCheck, ArrowRight, Activity, Mic, MicOff, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { checkSymptoms } from '../services/geminiService';
import { SymptomResult } from '../types';
import { cn } from '../lib/utils';

export default function SymptomChecker({ onNavigate }: { onNavigate?: (searchTerm?: string) => void }) {
  const [symptoms, setSymptoms] = useState('');
  const [result, setResult] = useState<SymptomResult | null>(null);
  const [streamingText, setStreamingText] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setSymptoms(transcript);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      setRecognition(rec);
    }
  }, []);

  const toggleListening = () => {
    if (!recognition) {
      alert('Speech recognition is not supported in your browser.');
      return;
    }

    if (isListening) {
      recognition.stop();
    } else {
      recognition.start();
      setIsListening(true);
    }
  };

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symptoms.trim()) return;

    if (isListening) {
      recognition.stop();
    }

    setLoading(true);
    setResult(null);
    setStreamingText('');
    try {
      let finalData = '';
      for await (const chunk of checkSymptoms(symptoms)) {
        finalData = chunk;
        setStreamingText(chunk);
      }
      
      try {
        const aiResult = JSON.parse(finalData);
        setResult(aiResult);
      } catch (e) {
        setResult({
          potentialConditions: ["Analysis complete"],
          specialistType: "Physician",
          urgency: "medium",
          advice: "AI analysis finished but results couldn't be categorized. Please consult a professional."
        });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getUrgencyStyles = (urgency: string) => {
    switch (urgency) {
      case 'emergency': return 'bg-red-50 text-red-700 border-red-200';
      case 'high': return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'medium': return 'bg-amber-50 text-amber-700 border-amber-200';
      default: return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Symptom Checker</h2>
        <p className="text-slate-500 text-sm">Describe how you feel, and we'll suggest potential conditions and specialists.</p>
      </div>

      <form onSubmit={handleCheck} className="space-y-4">
        <div className="relative">
          <textarea
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="e.g., I have a persistent dry cough and a mild fever for 3 days..."
            rows={4}
            className="w-full p-4 bg-white rounded-2xl border border-border focus:ring-2 focus:ring-brand-primary/20 outline-none transition-all shadow-sm resize-none"
          />
          <div className="absolute right-4 bottom-4 flex items-center gap-2">
            <button
              type="button"
              onClick={toggleListening}
              className={cn(
                "p-2 rounded-xl transition-all",
                isListening 
                  ? "bg-emergency text-white animate-pulse" 
                  : "bg-slate-100 text-slate-400 hover:bg-slate-200"
              )}
              title={isListening ? "Stop Listening" : "Start Voice Input"}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <Activity className="text-slate-300 w-6 h-6" />
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-slate-800 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-slate-200"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Analyzing Symptoms...
            </>
          ) : (
            <>
              Check Symptoms <ArrowRight className="w-5 h-5" />
            </>
          )}
        </button>
      </form>

      {loading && streamingText && !result && (
        <div className="theme-card space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
           <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center animate-pulse">
                 <Stethoscope className="w-5 h-5" />
              </div>
              <p className="text-sm font-black text-slate-800 uppercase tracking-widest">AI is assessing symptoms...</p>
           </div>
           <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 min-h-[80px]">
              <p className="text-xs text-slate-500 font-mono leading-relaxed whitespace-pre-wrap">
                {streamingText}
              </p>
           </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {result && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="space-y-4"
          >
            {result.urgency === 'emergency' && (
              <div className="bg-emergency text-white p-6 rounded-2xl shadow-xl flex items-center gap-4 animate-pulse">
                <AlertTriangle className="w-10 h-10 shrink-0" />
                <div>
                  <h3 className="text-lg font-extrabold tracking-tight">EMERGENCY DETECTED</h3>
                  <p className="text-sm opacity-90">Your symptoms suggest a life-threatening condition. Please call emergency services immediately.</p>
                </div>
              </div>
            )}

            <div className="theme-card space-y-6">
              <div className="flex items-center justify-between">
                <div className={cn("px-4 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest border", getUrgencyStyles(result.urgency))}>
                  Urgency: {result.urgency}
                </div>
                <Stethoscope className="w-6 h-6 text-slate-400" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Potential Conditions</h4>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {result.potentialConditions.map((condition) => (
                        <span key={condition} className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-lg border border-slate-200">
                          {condition}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Recommended Specialist</h4>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2 text-slate-900 font-bold">
                        <UserCheck className="w-5 h-5 text-brand-primary" />
                        {result.specialistType}
                      </div>
                      {onNavigate && (
                        <button 
                          onClick={() => onNavigate(result.specialistType)}
                          className="px-4 py-2 bg-brand-primary text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-brand-secondary transition-all shadow-lg shadow-blue-100 flex items-center gap-2"
                        >
                          Get Doctor <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">AI Advice</h4>
                  <p className="text-slate-700 mt-2 text-xs leading-relaxed italic">
                    "{result.advice}"
                  </p>
                </div>
              </div>

              <div className="p-4 bg-warning-bg rounded-xl border border-amber-100 flex gap-3">
                <AlertTriangle className="w-5 h-5 text-warning-text shrink-0" />
                <p className="text-[11px] text-warning-text leading-relaxed font-medium">
                  <strong>Disclaimer:</strong> I am an AI, not a doctor. This information is for educational purposes. Consult a professional for diagnosis.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
