/* Calendar dates, Gregorian and Umm al-Qura, both ways. No clock and no zone:
   a date is a day number, read at noon UTC. */
import { hijri } from '@/lib/solar';

export type Ymd = { y: number; m: number; d: number };

const DAY = 86400000;
export const dayNumber = ({ y, m, d }: Ymd) => Math.floor(Date.UTC(y, m - 1, d, 12) / DAY);
export const fromDayNumber = (n: number): Ymd => {
  const t = new Date(n * DAY);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};
export const noonUtc = (n: number) => new Date(n * DAY + DAY / 2);

const pad = (n: number) => String(n).padStart(2, '0');
export const isoOf = ({ y, m, d }: Ymd) => `${y}-${pad(m)}-${pad(d)}`;

/** A real calendar date from an <input type="date"> value, or null. */
export function parseIso(s: string): Ymd | null {
  const hit = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!hit) return null;
  const at = { y: Number(hit[1]), m: Number(hit[2]), d: Number(hit[3]) };
  return isoOf(fromDayNumber(dayNumber(at))) === s ? at : null;
}

/** The years the Umm al-Qura table is published for (1318 to 1500 AH). */
export const FIRST: Ymd = { y: 1900, m: 4, d: 30 };
export const LAST: Ymd = { y: 2077, m: 11, d: 16 };
export const FIRST_HIJRI_YEAR = 1318;
export const LAST_HIJRI_YEAR = 1500;

/** A browser without this calendar answers with another one, without saying. */
export function hasUmmAlQura() {
  try {
    return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: 'UTC' }).resolvedOptions().calendar === 'islamic-umalqura';
  } catch {
    return false;
  }
}

// each call of hijri() builds a formatter, and the searches here ask for the
// same days again and again
const known = new Map<number, Ymd | null>();

/** The Hijri date of a day number. y/m/d here are Hijri. */
export function hijriOfDay(n: number): Ymd | null {
  let at = known.get(n);
  if (at === undefined) {
    const h = hijri(noonUtc(n), 'UTC');
    const found = { y: Number(h.year), m: h.monthNum, d: Number(h.day) };
    at = found.y && found.m && found.d ? found : null;
    if (known.size > 40000) known.clear();
    known.set(n, at);
  }
  return at;
}

export function toHijri(g: Ymd): Ymd | null {
  const n = dayNumber(g);
  if (n < dayNumber(FIRST) || n > dayNumber(LAST)) return null;
  return hijriOfDay(n);
}

export type FromHijri =
  | { ok: true; date: Ymd }
  | { ok: false; why: 'input' | 'range' }
  /** the month is shorter than the day asked for */
  | { ok: false; why: 'short'; length: number };

// about where a hijri date falls, from the mean lengths; the table corrects it
const guess = (y: number, m: number, d: number) =>
  dayNumber({ y: 622, m: 7, d: 19 }) + Math.round((y - 1) * 354.36707 + (m - 1) * 29.530589 + d - 1);

export function fromHijri(y: number, m: number, d: number): FromHijri {
  if (![y, m, d].every(Number.isInteger) || m < 1 || m > 12 || d < 1 || d > 30) return { ok: false, why: 'input' };
  if (y < FIRST_HIJRI_YEAR || y > LAST_HIJRI_YEAR) return { ok: false, why: 'range' };
  const about = guess(y, m, d);
  let length = 0;
  for (let n = about - 40; n <= about + 40; n++) {
    const h = hijriOfDay(n);
    if (!h || h.y !== y || h.m !== m) continue;
    length = Math.max(length, h.d);
    if (h.d === d) {
      const date = fromDayNumber(n);
      return n < dayNumber(FIRST) || n > dayNumber(LAST) ? { ok: false, why: 'range' } : { ok: true, date };
    }
  }
  return length ? { ok: false, why: 'short', length } : { ok: false, why: 'range' };
}

/** Whole number typed with either kind of digits, or NaN. */
export function typedNumber(s: string) {
  const t = s.trim().replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0));
  return /^\d{1,4}$/.test(t) ? Number(t) : NaN;
}
