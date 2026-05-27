export interface Medicine {
  id: string;
  name: string;
  primaryUses: string[];
  description: string;
  dosageInfo?: string;
  sideEffects?: string[];
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  phone: string;
  rating: number;
}

export interface SymptomResult {
  potentialConditions: string[];
  specialistType: string;
  urgency: 'low' | 'medium' | 'high' | 'emergency';
  advice: string;
}

export interface MedicationReminder {
  id: string;
  medicineName: string;
  time: string; // HH:mm
  frequency?: 'daily' | 'weekly' | 'custom';
  days?: string[]; // ['Mon', 'Tue', ...]
  active: boolean;
  dosage?: string;
  status?: 'taken' | 'untaken';
  lastTaken?: any;
  createdBy?: string;
}

export interface Appointment {
  id: string;
  uid: string;
  docName: string;
  specialty: string;
  dateTime: any; // Firestore Timestamp
  location?: string;
  notes?: string;
  reason: string;
  createdBy?: string;
}
