import { 
  Palette, 
  Layout, 
  Circle, 
  Check, 
  Moon, 
  Sun, 
  Zap, 
  Trees, 
  Settings2,
  X,
  Target,
  Sparkles,
  Command,
  Heart
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface CustomizerProps {
  theme: string;
  onThemeChange: (theme: string) => void;
  vibe: string;
  onVibeChange: (vibe: string) => void;
  density: string;
  onDensityChange: (density: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

const VIBES = [
  { id: 'modern-sash', label: 'Modern Sash', icon: Sparkles, desc: 'Bento Grid & Pastels' },
  { id: 'clinical', label: 'Clinical', icon: Target, desc: 'Professional & Trustworthy' },
  { id: 'minimal', label: 'Minimal', icon: Circle, desc: 'Simple & Focused' },
  { id: 'brutalist', label: 'Brutalist', icon: Command, desc: 'Bold & High-Efficiency' },
  { id: 'zen', label: 'Zen', icon: Heart, desc: 'Calming & Human-centric' },
  { id: 'cyber', label: 'Cyber', icon: Zap, desc: 'High-Tech & Immersive' },
];

const THEMES = [
  { id: 'clinical', label: 'Standard', icon: Sun, color: 'bg-blue-600' },
  { id: 'sunset', label: 'Sunset', icon: Zap, color: 'bg-orange-500' },
  { id: 'forest', label: 'Forest', icon: Trees, color: 'bg-emerald-600' },
  { id: 'cyber', label: 'Dark Mode', icon: Moon, color: 'bg-indigo-600' },
];

const DENSITIES = [
  { id: 'spacious', label: 'Spacious', icon: Layout },
  { id: 'compact', label: 'Compact', icon: Settings2 },
];

export default function Customizer({ 
  theme, 
  onThemeChange, 
  vibe,
  onVibeChange,
  density, 
  onDensityChange, 
  isOpen, 
  onClose 
}: CustomizerProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60]"
          />
          <motion.div 
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="fixed right-0 top-0 bottom-0 w-80 bg-white shadow-2xl z-[70] p-8 overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-10">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">App Aura</h2>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Design Preferences</p>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-xl transition-all">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-12">
              {/* Vibe Selection */}
              <section>
                <div className="flex items-center gap-2 mb-6">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-900">Visual DNA</h3>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {VIBES.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => onVibeChange(v.id)}
                      className={cn(
                        "flex items-center gap-4 p-4 rounded-3xl border-2 transition-all text-left",
                        vibe === v.id 
                          ? "border-blue-600 bg-blue-50/50" 
                          : "border-slate-50 hover:border-slate-200 bg-white shadow-sm"
                      )}
                    >
                      <div className={cn(
                        "w-10 h-10 rounded-2xl flex items-center justify-center",
                        vibe === v.id ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"
                      )}>
                        <v.icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-[11px] font-black text-slate-900 uppercase tracking-tight">{v.label}</div>
                        <div className="text-[10px] text-slate-400 font-medium leading-none">{v.desc}</div>
                      </div>
                      {vibe === v.id && (
                        <div className="ml-auto">
                          <Check className="w-4 h-4 text-blue-600" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </section>

              {/* Theme Selection */}
              <section>
                <div className="flex items-center gap-2 mb-6">
                  <Palette className="w-4 h-4 text-blue-600" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-900">Color Palette</h3>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => onThemeChange(t.id)}
                      disabled={vibe === 'cyber'}
                      className={cn(
                        "relative p-4 rounded-3xl border-2 transition-all text-left overflow-hidden",
                        theme === t.id 
                          ? "border-blue-600 bg-white shadow-md" 
                          : "border-slate-50 hover:border-slate-200 bg-white",
                        vibe === 'cyber' && "opacity-30 grayscale cursor-not-allowed"
                      )}
                    >
                      <div className={cn("w-6 h-6 rounded-full mb-3 shadow-md", t.color)} />
                      <span className="text-[10px] font-black uppercase text-slate-700 tracking-tight">{t.label}</span>
                      {theme === t.id && vibe !== 'cyber' && (
                        <div className="absolute top-3 right-3 text-blue-600">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </section>

              {/* Density Selection */}
              <section>
                <div className="flex items-center gap-2 mb-6">
                  <Layout className="w-4 h-4 text-blue-600" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-900">Atmosphere</h3>
                </div>
                <div className="space-y-3">
                  {DENSITIES.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => onDensityChange(d.id)}
                      className={cn(
                        "w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all",
                        density === d.id 
                          ? "border-blue-600 bg-blue-50/50 shadow-md" 
                          : "border-slate-50 hover:border-slate-200 bg-white"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <d.icon className={cn("w-4 h-4", density === d.id ? "text-blue-600" : "text-slate-400")} />
                        <span className="text-[11px] font-black uppercase text-slate-900 tracking-tight">{d.label} Mode</span>
                      </div>
                      {density === d.id && <Check className="w-4 h-4 text-blue-600" />}
                    </button>
                  ))}
                </div>
              </section>

              <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 mt-10">
                <p className="text-[10px] text-slate-400 leading-relaxed font-bold uppercase tracking-widest text-center">
                  Theme changes are instantly applied to all medical interfaces.
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
