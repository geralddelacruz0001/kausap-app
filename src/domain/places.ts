import type { Point } from './types';

// Sample list at tinatayang gitna lang. Sa production, gumamit ng kumpletong PSGC list.
export const COUNTRIES: Record<string, { name: string; center: Point }> = {
  PH: { name: 'Philippines', center: { latitude: 12.6, longitude: 122.5 } },
  JP: { name: 'Japan', center: { latitude: 36.2, longitude: 138.2 } },
  AE: { name: 'United Arab Emirates', center: { latitude: 24.0, longitude: 54.0 } },
};

export const PROVINCES: Record<string, { name: string; country: string; center: Point }> = {
  CAV: { name: 'Cavite', country: 'PH', center: { latitude: 14.25, longitude: 120.88 } },
  LAG: { name: 'Laguna', country: 'PH', center: { latitude: 14.22, longitude: 121.32 } },
  BUL: { name: 'Bulacan', country: 'PH', center: { latitude: 14.9, longitude: 120.95 } },
  PAM: { name: 'Pampanga', country: 'PH', center: { latitude: 15.08, longitude: 120.65 } },
  CEB: { name: 'Cebu', country: 'PH', center: { latitude: 10.4, longitude: 123.8 } },
  DAS: { name: 'Davao del Sur', country: 'PH', center: { latitude: 6.75, longitude: 125.35 } },
};
