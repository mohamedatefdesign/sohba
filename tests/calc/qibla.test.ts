import { describe, expect, it } from 'vitest';
import { bearingWords, qiblaBearing, qiblaDistanceKm, qiblaPlaceLine } from '@/lib/calc/qibla';
import { readHeading, turnTo } from '@/lib/calc/heading';
import { decimalYear, declination } from '@/lib/calc/declination';

// reference values, fetched 2026-12-25:
//  aladhan: GET https://api.aladhan.com/v1/qibla/{lat}/{lon} (AlAdhan qibla API)
//  wgs84, km: GeographicLib (Karney) inverse geodesic on the WGS 84 ellipsoid to
//  21.422487, 39.826206. both are independent of the spherical formula here
const CITIES: [string, number, number, number, number, number][] = [
  // name, lat, lon, aladhan, wgs84 azimuth, wgs84 km
  ['Cairo', 30.0444, 31.2357, 136.137, 135.982, 1285.6],
  ['London', 51.5074, -0.1278, 118.987, 118.868, 4794.8],
  ['New York', 40.7128, -74.006, 58.482, 58.396, 10323.9],
  ['Jakarta', -6.2088, 106.8456, 295.152, 295.025, 7922.2],
  ['Kuala Lumpur', 3.139, 101.6869, 292.538, 292.442, 6979.2],
  ['Istanbul', 41.0082, 28.9784, 151.621, 151.514, 2400.3],
  ['Sydney', -33.8688, 151.2093, 277.5, 277.319, 13236.9],
  ['Karachi', 24.8607, 67.0011, 267.741, 267.785, 2804.3],
  ['Rabat', 34.0209, -6.8416, 94.618, 94.532, 4764.9],
  ['Toronto', 43.6532, -79.3832, 54.581, 54.493, 10513.8],
  ['Moscow', 55.7558, 37.6173, 176.356, 176.346, 3815.9],
  ['Cape Town', -33.9249, 18.4241, 23.353, 23.467, 6532.0],
  ['Tokyo', 35.6762, 139.6503, 292.999, 293.072, 9487.9],
];

describe('qibla', () => {
  it.each(CITIES)('%s', (_name, lat, lon, aladhan, azimuth, km) => {
    const b = qiblaBearing(lat, lon);
    expect(Math.abs(b - aladhan)).toBeLessThan(0.05);
    // a sphere against the ellipsoid
    expect(Math.abs(b - azimuth)).toBeLessThan(0.25);
    expect(Math.abs(qiblaDistanceKm(lat, lon) - km) / km).toBeLessThan(0.006);
  });

  it('names the direction', () => {
    expect([0, 22, 23, 90, 136, 359].map(bearingWords)).toEqual(['الشمال', 'الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الشمال']);
  });

  it('says whose direction it is', () => {
    expect(qiblaPlaceLine({ id: 'geo', label: 'موقعك الحالي', source: 'geo' })).toContain('لموقعك الحالي');
    expect(qiblaPlaceLine({ id: 'cairo', label: 'القاهرة', source: 'manual' })).toContain('لمدينة القاهرة');
    // a browser position near a known city keeps the city's coordinates
    expect(qiblaPlaceLine({ id: 'geo-cairo', label: 'القاهرة', source: 'geo' })).toContain('لمدينة القاهرة');
  });
});

describe('declination', () => {
  // NOAA/NCEI "Test Values for WMM2025" (WMM2025testvalues.pdf):
  // date, height km, lat, lon, declination
  const NOAA: [number, number, number, number, number][] = [
    [2025, 0, 80, 0, 1.28], [2025, 0, 0, 120, -0.16], [2025, 0, -80, 240, 68.78],
    [2025, 100, 80, 0, 0.85], [2025, 100, 0, 120, -0.15], [2025, 100, -80, 240, 68.21],
    [2027.5, 0, 80, 0, 2.59], [2027.5, 0, 0, 120, -0.24], [2027.5, 0, -80, 240, 68.49],
    [2027.5, 100, 80, 0, 2.16], [2027.5, 100, 0, 120, -0.23], [2027.5, 100, -80, 240, 67.93],
  ];
  it.each(NOAA)('%d at %d km, %d %d', (year, h, lat, lon, d) => {
    expect(Math.abs(declination(lat, lon, year, h)! - d)).toBeLessThan(0.006);
  });

  it('has nothing to say outside the five years of the model', () => {
    expect(declination(30, 31, 2024.9)).toBeNull();
    expect(declination(30, 31, 2030)).toBeNull();
    expect(decimalYear(new Date(Date.UTC(2027, 6, 2, 12)))).toBeCloseTo(2027.5, 2);
  });
});

describe('the compass reading', () => {
  it('takes Safari\'s heading and its accuracy', () => {
    expect(readHeading({ alpha: 10, webkitCompassHeading: 350, webkitCompassAccuracy: 15 }, 90)).toEqual({ kind: 'heading', magnetic: 80, accuracy: 15 });
    expect(readHeading({ alpha: 0, webkitCompassHeading: 12, webkitCompassAccuracy: -1 })).toEqual({ kind: 'uncalibrated' });
    expect(readHeading({ alpha: 0, webkitCompassHeading: -1 })).toEqual({ kind: 'uncalibrated' });
  });
  it('takes an absolute alpha, which counts the other way', () => {
    expect(readHeading({ alpha: 90, type: 'deviceorientationabsolute' })).toEqual({ kind: 'heading', magnetic: 270, accuracy: null });
    expect(readHeading({ alpha: 0, absolute: true })).toEqual({ kind: 'heading', magnetic: 0, accuracy: null });
  });
  it('refuses an orientation with no north in it', () => {
    expect(readHeading({ alpha: 90, absolute: false, type: 'deviceorientation' })).toBeNull();
    expect(readHeading({ alpha: null, absolute: true })).toBeNull();
  });
  it('turns the short way round', () => {
    expect(turnTo(10, 350)).toBe(20);
    expect(turnTo(350, 10)).toBe(-20);
    expect(turnTo(180, 0)).toBe(180);
  });
});
