import React, { useState, useEffect } from 'react';
import { MapPin, Phone, Star, Navigation, Search, Loader2, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { MOCK_DOCTORS } from '../data/mockData';
import { Doctor } from '../types';
import { searchNearbyDoctors, MapPlace } from '../services/mapsService';

export default function DoctorLocator({ initialSearch = 'Dermatologist' }: { initialSearch?: string }) {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>(MOCK_DOCTORS);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchQuery(initialSearch);
  }, [initialSearch]);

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
          setError('Could not access your location. Using default view.');
        }
      );
    }
  }, []);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!location) {
      setError('Waiting for location access...');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const results = await searchNearbyDoctors(location.lat, location.lng, searchQuery);
      
      // Map Google results to our Doctor type
      const mappedDoctors: Doctor[] = results.map(doc => ({
        id: doc.id,
        name: doc.name,
        specialty: doc.type,
        rating: doc.rating,
        phone: doc.phone || '555-0123', // Placeholder if phone not in search results
        location: {
          address: doc.address,
          lat: doc.location.lat,
          lng: doc.location.lng
        }
      }));

      setDoctors(mappedDoctors);
      if (mappedDoctors.length === 0) {
        setError(`No ${searchQuery}s found nearby.`);
      }
    } catch (err: any) {
      console.error('Search error:', err);
      const msg = err.message || 'Error connecting to Google Maps';
      setError(msg.includes('key is missing') 
        ? 'Google Maps API key is missing. Please add VITE_GOOGLE_MAPS_API_KEY to the "Secrets" panel in AI Studio Settings.'
        : msg);
      setDoctors(MOCK_DOCTORS); // Fallback to mock data
    } finally {
      setLoading(false);
    }
  };

  // Initial search when location is found
  useEffect(() => {
    if (location) {
      handleSearch();
    }
  }, [location]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Doctor Locator</h2>
        <p className="text-slate-500 text-sm">Find specialists near your current location.</p>
      </div>

      <form onSubmit={handleSearch} className="bg-white rounded-2xl p-2 border border-border shadow-sm flex items-center">
        <div className="flex-1 flex items-center px-4 gap-3">
          <MapPin className="w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by specialty (e.g., Dermatologist)..."
            className="w-full py-3 outline-none text-slate-700 text-sm"
          />
        </div>
        <button 
          type="submit"
          disabled={loading}
          className="bg-slate-900 text-white p-3 rounded-xl hover:bg-slate-800 transition-colors disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
        </button>
      </form>

      {error && (
        <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-center gap-3 text-amber-800 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {doctors.map((doctor, index) => (
          <motion.div
            key={doctor.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="theme-card hover:shadow-lg group"
          >
            <div className="flex gap-4">
              <div className="w-16 h-16 bg-slate-100 rounded-xl flex items-center justify-center shrink-0">
                <span className="text-2xl">👨‍⚕️</span>
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-slate-900">{doctor.name}</h3>
                    <p className="text-brand-primary text-[11px] font-bold uppercase tracking-widest">{doctor.specialty}</p>
                  </div>
                  <div className="flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-lg">
                    <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                    <span className="text-xs font-bold text-amber-700">{doctor.rating}</span>
                  </div>
                </div>
                
                <div className="mt-3 flex items-center gap-2 text-slate-500 text-[11px]">
                  <MapPin className="w-3 h-3" />
                  {doctor.location.address}
                </div>

                <div className="mt-4 flex gap-2">
                  <a
                    href={`tel:${doctor.phone}`}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors"
                  >
                    <Phone className="w-4 h-4" /> Call
                  </a>
                  <button 
                    onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${doctor.location.lat},${doctor.location.lng}`, '_blank')}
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

      <div className="bg-dark-card rounded-2xl p-6 text-white relative overflow-hidden shadow-xl">
        <div className="relative z-10">
          <h3 className="text-lg font-bold">Need immediate help?</h3>
          <p className="text-sm opacity-80 mt-1">Use the Emergency SOS button for urgent assistance.</p>
        </div>
        <div className="absolute right-[-20px] bottom-[-20px] opacity-10">
          <MapPin className="w-32 h-32" />
        </div>
      </div>
    </div>
  );
}
