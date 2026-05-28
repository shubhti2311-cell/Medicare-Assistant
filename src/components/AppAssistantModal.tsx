import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  X, 
  HelpCircle, 
  ArrowRight, 
  Sparkles, 
  User, 
  ChevronRight, 
  Flame, 
  Volume2, 
  VolumeX, 
  Maximize2 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getAppAssistantStream } from '../services/geminiService';
import { cn } from '../lib/utils';
import { useAuth } from './FirebaseProvider';

interface Message {
  role: 'user' | 'model';
  text: string;
}

interface AppAssistantModalProps {
  onNavigate: (tabId: string) => void;
  currentTab: string;
}

interface ActionButton {
  label: string;
  tabId: string;
}

export default function AppAssistantModal({ onNavigate, currentTab }: AppAssistantModalProps) {
  const { profile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      text: "Hello! I am Bridgey, your patient and warm HealthBridge helper. I'm here to ensure you get around the application stress-free. Whether you want to add a medical alarm, invite your family, check reports, or analyze symptoms, just ask! \n\nHow can I help you or your caregiver today?"
    }
  ]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText, isOpen]);

  // Quick chips definitions
  const quickChips = [
    { text: "How do I link my caregiver?", question: "How do I connect my caregiver link?" },
    { text: "How do I add medical alarms?", question: "How do I add a medicine alarm?" },
    { text: "What happens if I click SOS?", question: "What happens if I click the SOS emergency button?" }
  ];

  // Map text components to direct action navigation links
  const getActionSuggestions = (text: string): ActionButton[] => {
    const suggestions: ActionButton[] = [];
    const lowerText = text.toLowerCase();
    
    if (lowerText.includes('medication alarms') || lowerText.includes('add medicine') || lowerText.includes('medication schedule') || lowerText.includes('alarms')) {
      suggestions.push({ label: '💊 Open Medication Alarms', tabId: 'alarms' });
    }
    
    if (lowerText.includes('caregiver link') || lowerText.includes('family circle') || lowerText.includes('connect caregiver') || lowerText.includes('invite code') || lowerText.includes('link')) {
      suggestions.push({ label: '👥 Go to Circle Setup', tabId: 'accounts' });
    }
    
    if (lowerText.includes('medical vault') || lowerText.includes('reports') || lowerText.includes('prescription') || lowerText.includes('documents')) {
      suggestions.push({ label: '📂 Open Medical Vault', tabId: 'vault' });
    }
    
    if (lowerText.includes('symptom checker') || lowerText.includes('symptoms') || lowerText.includes('checklist')) {
      suggestions.push({ label: '🩺 Start Symptom Analysis', tabId: 'symptoms' });
    }
    
    if (lowerText.includes('sos') || lowerText.includes('emergency') || lowerText.includes('ambulance')) {
      suggestions.push({ label: '🚨 Go to SOS Help Panel', tabId: 'sos' });
    }
    
    if (lowerText.includes('doctor finder') || lowerText.includes('clinic locator') || lowerText.includes('doctor') || lowerText.includes('clinic')) {
      suggestions.push({ label: '👨‍⚕️ Find Clinics & Doctors', tabId: 'doctors' });
    }
    
    if (lowerText.includes('pharmacy map') || lowerText.includes('chemist finder') || lowerText.includes('pharmacy')) {
      suggestions.push({ label: '📍 Map Nearby Pharmacies', tabId: 'pharmacy' });
    }
    
    if (lowerText.includes('appointments schedule') || lowerText.includes('visit tracker') || lowerText.includes('appointment')) {
      suggestions.push({ label: '📅 Manage Appointments', tabId: 'appointments' });
    }

    if (lowerText.includes('medicine lookups') || lowerText.includes('package') || lowerText.includes('visual id')) {
      suggestions.push({ label: '🔍 Medicine Checker Tool', tabId: 'med_checker' });
    }
    
    // Dedup by tabId
    const seen = new Set();
    return suggestions.filter(el => {
      const duplicate = seen.has(el.tabId);
      seen.add(el.tabId);
      return !duplicate;
    });
  };

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isStreaming) return;
    
    const userMsg: Message = { role: 'user', text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsStreaming(true);
    setStreamingText('');

    try {
      const history = messages.map(m => ({ role: m.role, text: m.text }));
      const userRole = profile?.role || 'patient';
      
      let lastText = '';
      for await (const chunk of getAppAssistantStream(textToSend, history, userRole as 'patient' | 'caregiver')) {
        lastText = chunk;
        setStreamingText(chunk);
      }

      setMessages(prev => [...prev, { role: 'model', text: lastText }]);
      setStreamingText('');
    } catch (err) {
      setMessages(prev => [...prev, { 
        role: 'model', 
        text: "I'm sorry, I'm having a little trouble connecting with the HealthBridge servers. Let's try that again in a moment! I'm right here with you." 
      }]);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleDirectNavigation = (tabId: string) => {
    onNavigate(tabId);
    // Let user know we navigated for them
    const feedbackMsg: Message = {
      role: 'model',
      text: `I have navigated the system to your destination! We are now viewing ${tabId === 'home' ? 'your Patient Dashboard' : tabId === 'accounts' ? 'your Family Circle & Caregiver setup' : tabId === 'alarms' ? 'Medication Alarms' : tabId === 'vault' ? 'your Medical Vault' : tabId === 'sos' ? 'the Emergency SOS screen' : 'the appropriate health tools'}. Let me know if you need help with anything else!`
    };
    setMessages(prev => [...prev, feedbackMsg]);
  };

  return (
    <>
      {/* Floating Action Button - Positioned safely above Mobile Toolbar if on mobile */}
      <div className="fixed bottom-24 right-6 md:bottom-28 md:right-8 z-[1002]">
        <button
          onClick={() => setIsOpen(true)}
          className="group relative flex items-center justify-center w-16 h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-2xl hover:scale-105 active:scale-95 transition-all outline-none border-4 border-white"
          id="assistant-guide-fab"
          aria-label="Assistant Guide Virtual Chatbot"
        >
          <div className="absolute inset-0 bg-white rounded-full scale-100 opacity-20 group-hover:scale-110 group-hover:opacity-0 transition-all duration-700 animate-ping pointer-events-none" />
          <MessageSquare className="w-8 h-8" />
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500" />
          </span>
        </button>
      </div>

      {/* Sliding Assistive Panel with AnimatePresence */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 50 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 right-0 md:inset-y-auto md:bottom-28 md:right-8 w-full md:w-[480px] h-full md:h-[660px] bg-white border-2 border-slate-100 md:rounded-[3rem] shadow-[0_20px_60px_rgba(30,41,59,0.15)] flex flex-col overflow-hidden z-[1003]"
            style={{ maxHeight: '100vh' }}
          >
            {/* Header section designed for elderly accessibility */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-6 text-white flex items-center justify-between shadow-lg relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 pointer-events-none" />
              
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-xl border border-white/20">
                  <Sparkles className="w-6 h-6 text-yellow-300 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-xl font-black tracking-tight leading-none">Bridgey</h3>
                  <p className="text-[10px] font-black uppercase tracking-widest text-blue-200 mt-1 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Patient Guide Companion
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsOpen(false)}
                className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-colors text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Core Messages Panel with larger, legible font size (elderly-friendly) */}
            <div 
              ref={chatContainerRef}
              className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50"
            >
              {messages.map((msg, index) => {
                const isUser = msg.role === 'user';
                const suggestions = isUser ? [] : getActionSuggestions(msg.text);

                return (
                  <div 
                    key={index} 
                    className={cn(
                      "flex flex-col max-w-[85%] animate-in fade-in slide-in-from-bottom-2 duration-300",
                      isUser ? "ml-auto items-end" : "mr-auto items-start"
                    )}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      {!isUser && (
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Bridgey Assistance</span>
                      )}
                      {isUser && (
                        <span className="text-[10px] font-black uppercase tracking-widest text-blue-500">Your Query</span>
                      )}
                    </div>

                    <div 
                      className={cn(
                        "p-4 rounded-[2rem] shadow-sm leading-relaxed text-base font-medium whitespace-pre-line tracking-wide",
                        isUser 
                          ? "bg-blue-600 text-white rounded-br-sm" 
                          : "bg-white text-slate-800 rounded-bl-sm border border-slate-100"
                      )}
                      style={{ fontSize: '16px' }} // Ensures elderly-accessible minimum 16px font
                    >
                      {msg.text}
                    </div>

                    {/* Direct navigational guidance actions rendered right below appropriate response messages */}
                    {!isUser && suggestions.length > 0 && (
                      <div className="mt-3 flex flex-col gap-2 w-full animate-in fade-in zoom-in duration-300">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Quick App Action Guide:</p>
                        {suggestions.map((action) => (
                          <button
                            key={action.tabId}
                            onClick={() => handleDirectNavigation(action.tabId)}
                            className="flex items-center justify-between w-full text-left bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold px-4 py-3 rounded-2xl border border-blue-200 transition-all hover:scale-[1.02] active:scale-95 text-sm"
                          >
                            <span>{action.label}</span>
                            <ChevronRight className="w-4 h-4 shrink-0 text-blue-600" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Streaming UI showing incoming AI words cleanly */}
              {isStreaming && streamingText && (
                <div className="flex flex-col max-w-[85%] mr-auto items-start">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Bridgey Typing...</span>
                  <div className="p-4 rounded-[2rem] bg-white text-slate-800 rounded-bl-sm border border-slate-100 shadow-sm leading-relaxed text-base font-medium tracking-wide">
                    {streamingText}
                    <span className="inline-block w-2.5 h-4 bg-blue-600 ml-1 animate-pulse" />
                  </div>
                  
                  {/* Pull dynamically derived navigation actions even as values stream in! */}
                  {getActionSuggestions(streamingText).length > 0 && (
                    <div className="mt-3 flex flex-col gap-2 w-full animate-in fade-in duration-300">
                      {getActionSuggestions(streamingText).map(action => (
                        <button
                          key={action.tabId}
                          onClick={() => handleDirectNavigation(action.tabId)}
                          className="flex items-center justify-between w-full text-left bg-blue-50/50 hover:bg-blue-100 text-blue-700 font-bold px-4 py-3 rounded-2xl border border-blue-200 transition-all text-sm"
                        >
                          <span>{action.label}</span>
                          <ChevronRight className="w-4 h-4 text-blue-600" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Wait state indicator */}
              {isStreaming && !streamingText && (
                <div className="flex gap-2 items-center text-slate-400 font-bold text-sm bg-white border border-slate-50 p-4 rounded-3xl w-fit shadow-sm animate-pulse">
                  <div className="w-2.5 h-2.5 bg-blue-600 rounded-full animate-bounce" />
                  <div className="w-2.5 h-2.5 bg-blue-600 rounded-full animate-bounce delay-100" />
                  <div className="w-2.5 h-2.5 bg-blue-600 rounded-full animate-bounce delay-200" />
                  <span className="ml-2 font-black uppercase tracking-widest text-[10px]">Thinking, please wait...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Sticky Help Area with Suggestion Chips & Large Input for Accessibility */}
            <div className="p-5 bg-white border-t border-slate-100 space-y-4">
              {/* Sugestion Quick Chips designed specifically to offset complex typing */}
              <div className="flex flex-col gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Tap to Ask Bridgey:</span>
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none w-full shrink-0">
                  {quickChips.map((chip, i) => (
                    <button
                      key={i}
                      disabled={isStreaming}
                      onClick={() => handleSendMessage(chip.question)}
                      className="whitespace-nowrap bg-slate-50 hover:bg-blue-50 hover:text-blue-700 text-slate-600 border border-slate-100 hover:border-blue-200 px-4 py-2.5 rounded-full text-xs font-black transition-all active:scale-95 disabled:opacity-50"
                    >
                      {chip.text}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input Form Box */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage(input);
                }} 
                className="flex items-center gap-3"
              >
                <div className="flex-1 flex items-center gap-3 bg-slate-50 hover:bg-slate-100/50 rounded-full px-5 py-3 border-2 border-slate-50 focus-within:border-blue-100 focus-within:ring-4 focus-within:ring-blue-50 transition-all">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={isStreaming}
                    placeholder="Type a message or tap a quick question above..."
                    className="flex-1 bg-transparent border-none outline-none font-bold text-slate-700 text-base placeholder:text-slate-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!input.trim() || isStreaming}
                  className="w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                >
                  <ArrowRight className="w-5 h-5 font-black" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
