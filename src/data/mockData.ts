import { Medicine, Doctor } from '../types';

export const MOCK_MEDICINES: Medicine[] = [
  {
    id: '1',
    name: 'Paracetamol',
    primaryUses: ['Fever', 'Pain relief', 'Headache'],
    description: 'A common pain reliever and fever reducer.',
    dosageInfo: '500mg every 4-6 hours as needed. Do not exceed 4g in 24 hours.',
    sideEffects: ['Nausea', 'Allergic reactions (rare)', 'Liver damage (if overdosed)']
  },
  {
    id: '2',
    name: 'Ibuprofen',
    primaryUses: ['Inflammation', 'Pain relief', 'Fever'],
    description: 'A nonsteroidal anti-inflammatory drug (NSAID).',
    dosageInfo: '200-400mg every 4-6 hours. Take with food.',
    sideEffects: ['Stomach upset', 'Dizziness', 'Fluid retention']
  },
  {
    id: '3',
    name: 'Amoxicillin',
    primaryUses: ['Bacterial infections', 'Ear infections', 'Pneumonia'],
    description: 'A penicillin-type antibiotic.',
    dosageInfo: 'As prescribed by a doctor. Usually 250-500mg every 8 hours.',
    sideEffects: ['Diarrhea', 'Nausea', 'Rash']
  }
];

export const MOCK_DOCTORS: Doctor[] = [
  {
    id: '1',
    name: 'Dr. Sarah Chen',
    specialty: 'Dermatologist',
    location: {
      lat: 37.7749,
      lng: -122.4194,
      address: '123 Skin Care Blvd, San Francisco, CA'
    },
    phone: '+1 (555) 123-4567',
    rating: 4.8
  },
  {
    id: '2',
    name: 'Dr. James Wilson',
    specialty: 'Cardiologist',
    location: {
      lat: 37.7833,
      lng: -122.4167,
      address: '456 Heart Center, San Francisco, CA'
    },
    phone: '+1 (555) 987-6543',
    rating: 4.9
  },
  {
    id: '3',
    name: 'Dr. Emily Rodriguez',
    specialty: 'Pediatrician',
    location: {
      lat: 37.7500,
      lng: -122.4333,
      address: '789 Kids Health Way, San Francisco, CA'
    },
    phone: '+1 (555) 246-8135',
    rating: 4.7
  }
];

export const MOCK_PHARMACIES = [
  {
    id: 'p1',
    name: 'City Care Pharmacy',
    type: 'Pharmacy',
    rating: 4.5,
    address: '101 Main St, San Francisco, CA',
    isOpen: true,
    location: { lat: 37.7749, lng: -122.4194 }
  },
  {
    id: 'p2',
    name: 'Wellness Drugstore',
    type: 'Pharmacy',
    rating: 4.2,
    address: '202 Health Ave, San Francisco, CA',
    isOpen: false,
    location: { lat: 37.7833, lng: -122.4167 }
  }
];
