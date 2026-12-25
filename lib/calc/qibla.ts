/* The great-circle bearing from a place to the Kaaba, from true north. */
import { distanceKm } from '@/lib/place';

export const KAABA = { lat: 21.4225, lon: 39.8262 } as const;

const DEG = Math.PI / 180;
export const norm = (a: number) => ((a % 360) + 360) % 360;

/** Initial bearing of the shortest path, degrees clockwise from true north. */
export function qiblaBearing(lat: number, lon: number): number {
  const a = lat * DEG;
  const b = KAABA.lat * DEG;
  const d = (KAABA.lon - lon) * DEG;
  const y = Math.sin(d) * Math.cos(b);
  const x = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d);
  return norm(Math.atan2(y, x) / DEG);
}

export const qiblaDistanceKm = (lat: number, lon: number) => distanceKm(lat, lon, KAABA.lat, KAABA.lon);

/** Closer than this a bearing says nothing: the person is at the Haram. */
export const AT_KAABA_KM = 0.5;

const POINTS = ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'];
export const bearingWords = (deg: number) => POINTS[Math.round(norm(deg) / 45) % 8];

/**
 * What the direction was worked out for. A location the browser gave near a known
 * city is kept as that city's own coordinates, so it is not the exact spot either.
 */
export function qiblaPlaceLine(place: { id: string; label: string; source: string }) {
  if (place.id === 'geo') return 'الاتجاه محسوب لموقعك الحالي.';
  if (place.source === 'geo') return `موقعك قريب من ${place.label}، والاتجاه محسوب لمدينة ${place.label} مش لمكانك بالظبط.`;
  return `الاتجاه محسوب لمدينة ${place.label}، مش لمكانك بالظبط.`;
}
