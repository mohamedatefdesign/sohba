/* The Friday checklist: one shared state, kept under the date of the Friday it belongs to. */
import { placeNow } from '@/lib/time';

export type Checks = Record<string, boolean>;
type Stored = { date: string; done: Checks };

// v1 had no date, so nothing in it can be placed in a week: it is left alone and not read
const KEY = 'sohba.friday.v2';
export const NO_CHECKS: Checks = {};

/** The Friday being prepared for (today, if it is Friday at the chosen place). */
export function fridayOf(now: Date, tz: string) {
  const p = placeNow(now, tz);
  const days = (5 - p.weekday + 7) % 7;
  const key = new Date(Date.UTC(p.year, p.month - 1, p.day + days)).toISOString().slice(0, 10);
  return { key, days };
}

let cache: { raw: string | null; value: Stored | null } = { raw: null, value: null };
const listeners = new Set<() => void>();

function read(): Stored | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== cache.raw) {
      cache = { raw, value: null };
      cache.value = raw ? (JSON.parse(raw) as Stored | null) : null;
    }
  } catch {
    /* blocked or unreadable storage: what is in memory is all there is */
  }
  return cache.value;
}

export function getChecks(friday: string): Checks {
  const s = read();
  return s?.date === friday && s.done ? s.done : NO_CHECKS;
}

export function toggleCheck(friday: string, k: string) {
  const done = getChecks(friday);
  cache.value = { date: friday, done: { ...done, [k]: !done[k] } };
  try {
    const raw = JSON.stringify(cache.value);
    localStorage.setItem(KEY, raw);
    cache.raw = raw;
  } catch {
    /* the tick still holds for this visit */
  }
  listeners.forEach((fn) => fn());
}

export function subscribeChecks(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
