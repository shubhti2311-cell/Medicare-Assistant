import React, { useState, useEffect } from 'react';
import { PhoneCall, MapPin, ShieldAlert, Send, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from './FirebaseProvider';

export default function EmergencySOS() {
  const { user, profile, updateProfile } = useAuth();
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isActivating, setIsActivating] = useState(false);
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if ("geolocation" in navigator) {
      const watchId = navigator.geolocation.watchPosition((position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      });
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  const handleSOS = () => {
    setIsActivating(true);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          triggerEmergency();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const triggerEmergency = async () => {
    // In a real app, this would call an API to send SMS/Alerts
    console.log("EMERGENCY TRIGGERED", location);
    
    // Update profile in Firestore
    if (user) {
      await updateProfile({
        sosActive: true,
        location: location || undefined
      });
    }

    window.location.href = "tel:911";
  };

  const clearEmergency = async () => {
    setIsActivating(false);
    setCountdown(5);
    if (user) {
      await updateProfile({
        sosActive: false
      });
    }
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-8 py-10">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Emergency SOS</h2>
        <p className="text-slate-500 max-w-xs mx-auto text-sm">
          Pressing the button will call emergency services and share your location with your family circle.
        </p>
      </div>

      <div className="relative">
        <AnimatePresence>
          {(isActivating || profile?.sosActive) && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1.5, opacity: 0.2 }}
              exit={{ scale: 2, opacity: 0 }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="absolute inset-0 bg-emergency rounded-[3rem]"
            />
          )}
        </AnimatePresence>

        <button
          onClick={handleSOS}
          disabled={isActivating || profile?.sosActive}
          className={`relative z-10 w-36 h-36 rounded-[1.5rem] flex flex-col items-center justify-center gap-2 shadow-2xl transition-all active:scale-95 ${
            isActivating || profile?.sosActive ? 'bg-red-700' : 'bg-emergency hover:bg-red-600 shadow-red-200'
          }`}
        >
          {isActivating ? (
            <span className="text-4xl font-black text-white">{countdown}</span>
          ) : profile?.sosActive ? (
            <ShieldAlert className="w-12 h-12 text-white animate-pulse" />
          ) : (
            <>
              <span className="text-white font-black text-xl tracking-tight uppercase text-center px-4 leading-tight">
                AMBULANCE
              </span>
              <span className="text-[8px] text-white/70 uppercase tracking-widest font-bold">Tap to call</span>
            </>
          )}
        </button>
      </div>

      {(isActivating || profile?.sosActive) && (
        <button
          onClick={clearEmergency}
          className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black hover:bg-slate-800 transition-all uppercase text-xs tracking-widest shadow-xl"
        >
          I am Safe / Cancel Alert
        </button>
      )}

      <div className="w-full max-w-sm theme-card space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="icon-circle">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 text-sm">Emergency Contact</span>
          </div>
          <button className="text-brand-primary text-xs font-bold">Edit</button>
        </div>
        
        <div className="flex items-center justify-between">
          <div>
            <p className="text-slate-900 font-bold text-sm">Mom (Primary)</p>
            <p className="text-slate-500 text-xs">+1 (555) 000-1111</p>
          </div>
          <div className="flex gap-2">
            <div className="p-2 bg-emerald-50 rounded-lg">
              <Send className="w-4 h-4 text-emerald-600" />
            </div>
          </div>
        </div>

        {location && (
          <div className="mt-4 p-4 bg-slate-50 rounded-xl flex items-center gap-3 border border-slate-100">
            <MapPin className="w-5 h-5 text-brand-primary" />
            <div className="text-[10px] text-slate-500">
              <p className="font-bold text-slate-700 uppercase tracking-widest">Current Coordinates</p>
              <p className="font-mono">{location.lat.toFixed(4)}° N, {location.lng.toFixed(4)}° W</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
