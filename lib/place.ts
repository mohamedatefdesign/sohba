'use client';
import { useSyncExternalStore } from 'react';

export type Place = {
  id: string;
  label: string;
  lat: number;
  lon: number;
  tz: string;
  source: 'default' | 'geo' | 'manual';
};

export const CAIRO: Place = { id: 'cairo', label: 'القاهرة', lat: 30.0444, lon: 31.2357, tz: 'Africa/Cairo', source: 'default' };

/** Cities he can pick by hand, and the ones used to name a location from the browser. */
export const CITIES: Place[] = [
  { id: 'cairo', label: 'القاهرة', lat: 30.0444, lon: 31.2357, tz: 'Africa/Cairo', source: 'manual' },
  { id: 'giza', label: 'الجيزة', lat: 30.0131, lon: 31.2089, tz: 'Africa/Cairo', source: 'manual' },
  { id: 'alex', label: 'الإسكندرية', lat: 31.2001, lon: 29.9187, tz: 'Africa/Cairo', source: 'manual' },
  { id: 'mansoura', label: 'المنصورة', lat: 31.0409, lon: 31.3785, tz: 'Africa/Cairo', source: 'manual' },
  { id: 'tanta', label: 'طنطا', lat: 30.7865, lon: 31.0004, tz: 'Africa/Cairo', source: 'manual' },
  { id: 'assiut', label: 'أسيوط', lat: 27.1783, lon: 31.1859, tz: 'Africa/Cairo', source: 'manual' },
  { id: 'luxor', label: 'الأقصر', lat: 25.6872, lon: 32.6396, tz: 'Africa/Cairo', source: 'manual' },
  { id: 'aswan', label: 'أسوان', lat: 24.0889, lon: 32.8998, tz: 'Africa/Cairo', source: 'manual' },
  { id: 'sharm', label: 'شرم الشيخ', lat: 27.9158, lon: 34.3300, tz: 'Africa/Cairo', source: 'manual' },
  { id: 'hurghada', label: 'الغردقة', lat: 27.2579, lon: 33.8116, tz: 'Africa/Cairo', source: 'manual' },
  { id: 'makkah', label: 'مكة المكرمة', lat: 21.4225, lon: 39.8262, tz: 'Asia/Riyadh', source: 'manual' },
  { id: 'madinah', label: 'المدينة المنورة', lat: 24.4686, lon: 39.6142, tz: 'Asia/Riyadh', source: 'manual' },
  { id: 'riyadh', label: 'الرياض', lat: 24.7136, lon: 46.6753, tz: 'Asia/Riyadh', source: 'manual' },
  { id: 'jeddah', label: 'جدة', lat: 21.4858, lon: 39.1925, tz: 'Asia/Riyadh', source: 'manual' },
  { id: 'dammam', label: 'الدمام', lat: 26.4207, lon: 50.0888, tz: 'Asia/Riyadh', source: 'manual' },
  { id: 'dubai', label: 'دبي', lat: 25.2048, lon: 55.2708, tz: 'Asia/Dubai', source: 'manual' },
  { id: 'abudhabi', label: 'أبوظبي', lat: 24.4539, lon: 54.3773, tz: 'Asia/Dubai', source: 'manual' },
  { id: 'doha', label: 'الدوحة', lat: 25.2854, lon: 51.5310, tz: 'Asia/Qatar', source: 'manual' },
  { id: 'kuwait', label: 'الكويت', lat: 29.3759, lon: 47.9774, tz: 'Asia/Kuwait', source: 'manual' },
  { id: 'manama', label: 'المنامة', lat: 26.2285, lon: 50.5860, tz: 'Asia/Bahrain', source: 'manual' },
  { id: 'muscat', label: 'مسقط', lat: 23.5880, lon: 58.3829, tz: 'Asia/Muscat', source: 'manual' },
  { id: 'amman', label: 'عمّان', lat: 31.9454, lon: 35.9284, tz: 'Asia/Amman', source: 'manual' },
  { id: 'beirut', label: 'بيروت', lat: 33.8938, lon: 35.5018, tz: 'Asia/Beirut', source: 'manual' },
  { id: 'damascus', label: 'دمشق', lat: 33.5138, lon: 36.2765, tz: 'Asia/Damascus', source: 'manual' },
  { id: 'baghdad', label: 'بغداد', lat: 33.3152, lon: 44.3661, tz: 'Asia/Baghdad', source: 'manual' },
  { id: 'khartoum', label: 'الخرطوم', lat: 15.5007, lon: 32.5599, tz: 'Africa/Khartoum', source: 'manual' },
  { id: 'tunis', label: 'تونس', lat: 36.8065, lon: 10.1815, tz: 'Africa/Tunis', source: 'manual' },
  { id: 'algiers', label: 'الجزائر', lat: 36.7538, lon: 3.0588, tz: 'Africa/Algiers', source: 'manual' },
  { id: 'rabat', label: 'الرباط', lat: 34.0209, lon: -6.8416, tz: 'Africa/Casablanca', source: 'manual' },
  { id: 'tripoli', label: 'طرابلس', lat: 32.8872, lon: 13.1913, tz: 'Africa/Tripoli', source: 'manual' },
  { id: 'istanbul', label: 'إستانبول', lat: 41.0082, lon: 28.9784, tz: 'Europe/Istanbul', source: 'manual' },
  { id: 'london', label: 'لندن', lat: 51.5074, lon: -0.1278, tz: 'Europe/London', source: 'manual' },
  { id: 'paris', label: 'باريس', lat: 48.8566, lon: 2.3522, tz: 'Europe/Paris', source: 'manual' },
  { id: 'berlin', label: 'برلين', lat: 52.5200, lon: 13.4050, tz: 'Europe/Berlin', source: 'manual' },
  { id: 'newyork', label: 'نيويورك', lat: 40.7128, lon: -74.0060, tz: 'America/New_York', source: 'manual' },
  { id: 'toronto', label: 'تورونتو', lat: 43.6532, lon: -79.3832, tz: 'America/Toronto', source: 'manual' },
  { id: 'kualalumpur', label: 'كوالالمبور', lat: 3.1390, lon: 101.6869, tz: 'Asia/Kuala_Lumpur', source: 'manual' },
  { id: 'jakarta', label: 'جاكرتا', lat: -6.2088, lon: 106.8456, tz: 'Asia/Jakarta', source: 'manual' },
  { id: 'karachi', label: 'كراتشي', lat: 24.8607, lon: 67.0011, tz: 'Asia/Karachi', source: 'manual' },
  { id: 'delhi', label: 'دلهي', lat: 28.6139, lon: 77.2090, tz: 'Asia/Kolkata', source: 'manual' },
  { id: 'sydney', label: 'سيدني', lat: -33.8688, lon: 151.2093, tz: 'Australia/Sydney', source: 'manual' },
];

const KEY = 'sohba.place.v1';

let current: Place = CAIRO;
let loaded = false;
const listeners = new Set<() => void>();

function read(): Place | null {
  try {
    return parsePlace(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** a stored or imported place, or nothing */
export function parsePlace(raw: string | null): Place | null {
  try {
    if (!raw) return null;
    const p = JSON.parse(raw) as Place;
    if (typeof p?.lat !== 'number' || typeof p?.lon !== 'number') return null;
    if (typeof p.id !== 'string' || typeof p.label !== 'string') return null;
    // throws on a zone the clock does not know, which every screen would then do
    new Intl.DateTimeFormat('en-US', { timeZone: p.tz });
    return typeof p.tz === 'string' ? p : null;
  } catch {
    return null;
  }
}

/** Called once on the client, before anything reads the place. */
export function loadPlace() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  const stored = read();
  if (stored) current = stored;
}

export function placeLabel() {
  return current.label;
}

export function getPlace(): Place {
  return current;
}

export function setPlace(p: Place) {
  current = p;
  loaded = true;
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* the choice still holds for this visit */
  }
  listeners.forEach((fn) => fn());
}

export function hasChosen() {
  if (typeof window === 'undefined') return true;
  try {
    return localStorage.getItem(KEY) !== null || localStorage.getItem('sohba.place.declined') === '1';
  } catch {
    return true;
  }
}

export function decline() {
  try {
    localStorage.setItem('sohba.place.declined', '1');
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function usePlace(): Place {
  return useSyncExternalStore(subscribe, getPlace, getPlace);
}

const R = 6371;
export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLon = ((bLon - aLon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** The nearest city we know, when the browser's position lands close enough to name it. */
export function nearestCity(lat: number, lon: number): Place | null {
  let best: Place | null = null;
  let bestD = Infinity;
  for (const c of CITIES) {
    const d = distanceKm(lat, lon, c.lat, c.lon);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best && bestD <= 120 ? best : null;
}

export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || CAIRO.tz;
  } catch {
    return CAIRO.tz;
  }
}

/** Position from the browser, named after the nearest known city when there is one. */
export function placeFromCoords(lat: number, lon: number): Place {
  const near = nearestCity(lat, lon);
  const tz = deviceTimeZone();
  if (near) return { ...near, id: `geo-${near.id}`, tz, source: 'geo' };
  return {
    id: 'geo',
    label: 'موقعك الحالي',
    lat: Math.round(lat * 1000) / 1000,
    lon: Math.round(lon * 1000) / 1000,
    tz,
    source: 'geo',
  };
}
