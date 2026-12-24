// what auto day/night resolves to, from the same prayer numbers the app shows
import { getPlace } from '@/lib/place';
import { clockAt, isNight, placeDay } from '@/lib/prayer';
import type { Resolved } from '@/lib/themeBoot';

/** the skin auto picks at this instant, and until when it holds */
export function autoWindow(now: Date): Resolved | null {
  const day = placeDay(now);
  if (!day) return null;
  const m = clockAt(now).minuteOfDay;
  const night = isNight(now, day);
  let left: number;
  if (m < day.fajr) left = day.fajr - m;
  else if (!night) left = day.maghrib - m;
  else left = 1440 - m + (placeDay(now, 1)?.fajr ?? day.fajr);
  return {
    id: night ? 'night' : 'day',
    until: Math.floor(now.getTime() / 60000) * 60000 + left * 60000,
    fajr: day.fajr,
    maghrib: day.maghrib,
    tz: getPlace().tz,
  };
}
