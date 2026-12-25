/* The night, from Maghrib to the next Fajr, on real instants: the date and a
   change of clocks in between are taken care of. */
import { getPlace } from '@/lib/place';
import { instantOf, placeDay, type Day } from '@/lib/prayer';
import { placeNow } from '@/lib/time';

export type Night = {
  maghrib: number;
  fajr: number;
  middle: number;
  lastThird: number;
  lengthMin: number;
  /** the days the two ends belong to, for their printed times */
  from: Day;
  to: Day;
};

/**
 * Where the sun does not set, or does not rise, the prayer times stand in a day
 * of twelve hours so that there are times to show. That is no night to divide.
 */
export function standInDay(day: Day) {
  const { lat } = getPlace();
  if (day.maghrib - day.sunrise !== 720) return false;
  const [y, m, d] = day.key.split('-').map(Number);
  const nth = (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000 + 1;
  // the sun's declination to a degree or so: real twelve-hour days fall near
  // the equinoxes, far from where a stand-in can happen
  const decl = 23.44 * Math.sin((2 * Math.PI * (284 + nth)) / 365);
  return Math.abs(lat) + Math.abs(decl) > 85;
}

export function nightBetween(from: Day, to: Day): Night | null {
  if (standInDay(from) || standInDay(to)) return null;
  const maghrib = instantOf(from, from.maghrib);
  const fajr = instantOf(to, to.fajr);
  const length = fajr - maghrib;
  // where the sun never sets there is no night to divide
  if (!Number.isFinite(length) || length <= 0 || length >= 86400000) return null;
  return { maghrib, fajr, middle: maghrib + length / 2, lastThird: fajr - length / 3, lengthMin: Math.round(length / 60000), from, to };
}

/** The night that has not ended yet: before Fajr it is still last evening's. */
export function currentNight(now: Date): Night | null {
  const today = placeDay(now);
  if (!today) return null;
  const early = now.getTime() < instantOf(today, today.fajr);
  const from = early ? placeDay(now, -1) : today;
  const to = early ? today : placeDay(now, 1);
  return from && to ? nightBetween(from, to) : null;
}

/** An instant on the place's wall clock: minutes after midnight, and its date. */
export function wall(ms: number) {
  // to the nearest minute, the way the prayer times are
  const p = placeNow(new Date(Math.round(ms / 60000) * 60000), getPlace().tz);
  return { minutes: p.minuteOfDay, dateKey: p.dateKey };
}
