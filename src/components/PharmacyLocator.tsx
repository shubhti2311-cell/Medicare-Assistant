import React, { useState, useEffect } from 'react';
import { MapPin, Phone, Star, Navigation, Search, Loader2, AlertCircle, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { searchNearbyPharmacies, MapPlace } from '../services/mapsService';
import { MOCK_PHARMACIES } from '../data/mockData';
import { cn } from '../lib/utils';

export default function PharmacyLocator() {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [pharmacies, setPharmacies] = useState<MapPlace[]>(MOCK_PHARMACIES);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (err) => {
          console.error('Geolocation error:', err);
          setError('Could not access your location. Please enable GPS to find nearby pharmacies.');
        }
      );
    }
  }, []);

  const fetchPharmacies = async () => {
    if (!location) return;

    setLoading(true);
    setError(null);
    try {
      const results = await searchNearbyPharmacies(location.lat, location.lng);
      setPharmacies(results);
      if (results.length === 0) {
        setError('No pharmacies found nearby.');
      }
    } catch (err: any) {
      console.error('Search error:', err);
      const msg = err.message || 'Error connecting to Google Maps';
      setError(msg.includes('key is missing') 
        ? 'Google Maps API key is missing. Please add VITE_GOOGLE_MAPS_API_KEY to the "Secrets" panel in AI Studio Settings.'
        : msg);
      setPharmacies(MOCK_PHARMACIES);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (location) {
      fetchPharmacies();
    }
  }, [location]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Pharmacy Finder</h2>
        <p className="text-slate-500 text-sm">Locate open pharmacies near you for your prescriptions.</p>
      </div>

      {error && (
        <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-center gap-3 text-amber-800 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          {error}
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center py-12 space-y-4">
          <Loader2 className="w-8 h-8 text-brand-primary animate-spin" />
          <p className="text-slate-400 text-sm font-medium">Searching for pharmacies...</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {pharmacies.map((pharmacy, index) => (
          <motion.div
            key={pharmacy.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="theme-card hover:shadow-lg group"
          >
            <div className="flex gap-4">
              <div className="w-16 h-16 bg-emerald-50 rounded-xl flex items-center justify-center shrink-0">
                <span className="text-2xl">🏥</span>
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-slate-900">{pharmacy.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <div className={cn(
                        "px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest border",
                        pharmacy.isOpen 
                          ? "bg-emerald-50 text-emerald-700 border-emerald-100" 
                          : "bg-red-50 text-red-700 border-red-100"
                      )}>
                        {pharmacy.isOpen ? 'Open Now' : 'Closed'}
                      </div>
                      <div className="flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded text-[9px] font-bold text-amber-700 border border-amber-100">
                        <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                        {pharmacy.rating}
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="mt-3 flex items-center gap-2 text-slate-500 text-[11px]">
                  <MapPin className="w-3 h-3" />
                  {pharmacy.address}
                </div>

                <div className="mt-4 flex gap-2">
                  <button 
                    onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${pharmacy.location.lat},${pharmacy.location.lng}`, '_blank')}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-brand-primary text-white rounded-xl text-xs font-bold hover:bg-brand-secondary transition-colors"
                  >
                    <Navigation className="w-4 h-4" /> Directions
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {!loading && pharmacies.length === 0 && !error && (
        <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <MapPin className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">No pharmacies found in your area.</p>
        </div>
      )}
    </div>
  );
}
