/* The days the fasting screen lists, and the two ends of today's fast. */
import { instantOf, placeDay, type Day } from '@/lib/prayer';
import { dayNumber, fromDayNumber, hijriOfDay, noonUtc, type Ymd } from './hijriDate';

const isEid = (h: Ymd) => (h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13);

/**
 * Days the list leaves out: all of Ramadan, 1 Shawwal, 10 to 13 Dhu al-Hijja,
 * and, the dates being estimates, the day before and after those. A day whose
 * Hijri date is unknown is left out too.
 */
export function leftOut(n: number): boolean {
  const at = [n - 1, n, n + 1].map(hijriOfDay);
  const [before, day, after] = at;
  if (!before || !day || !after) return true;
  return day.m === 9 || isEid(day) || isEid(before) || isEid(after);
}

export type Why = 'mon' | 'thu' | 'white';

export type FastDay = { date: Ymd; weekday: number; hijri: Ymd; why: Why[] };

/** Coming Mondays, Thursdays and 13th to 15th of the Hijri month, from `from` on. */
export function comingDays(from: Ymd, span: number): FastDay[] {
  const out: FastDay[] = [];
  const start = dayNumber(from);
  for (let n = start; n < start + span; n++) {
    const hijri = hijriOfDay(n);
    if (!hijri) continue;
    const weekday = noonUtc(n).getUTCDay();
    const why: Why[] = [];
    if (weekday === 1) why.push('mon');
    if (weekday === 4) why.push('thu');
    if (hijri.d >= 13 && hijri.d <= 15) why.push('white');
    if (why.length && !leftOut(n)) out.push({ date: fromDayNumber(n), weekday, hijri, why });
  }
  return out;
}

export type FastClock = {
  today: Day;
  /** which of today's two ends is ahead; 'next' is tomorrow's Fajr */
  ahead: 'fajr' | 'maghrib' | 'next';
  at: number;
  minutesLeft: number;
};

export function fastClock(now: Date): FastClock | null {
  const today = placeDay(now);
  const tomorrow = placeDay(now, 1);
  if (!today || !tomorrow) return null;
  const t = now.getTime();
  const ends = [
    { ahead: 'fajr' as const, ms: instantOf(today, today.fajr), at: today.fajr },
    { ahead: 'maghrib' as const, ms: instantOf(today, today.maghrib), at: today.maghrib },
    { ahead: 'next' as const, ms: instantOf(tomorrow, tomorrow.fajr), at: tomorrow.fajr },
  ];
  const next = ends.find((e) => e.ms > t);
  return next ? { today, ahead: next.ahead, at: next.at, minutesLeft: (next.ms - t) / 60000 } : null;
}
