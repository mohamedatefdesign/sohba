// the counter as it is saved. `total` is every tap ever made on this device:
// only its own clear takes it back to zero.

/** 33 or 99; a dhikr may also offer its own count (lib/dhikr.ts) */
export type Target = number;
export type Sabha = { count: number; laps: number; target: Target; total: number; day: string };

export const SABHA_KEY = 'sohba.sabha.v1';

export const fresh = (target: Target, day: string): Sabha => ({ count: 0, laps: 0, target, total: 0, day });

const whole = (v: unknown) => (Number.isSafeInteger(v) && (v as number) > 0 ? (v as number) : 0);

/** what storage holds, read on `day`; a field that is not a count reads as zero */
export function parseSabha(raw: string | null, day: string): Sabha | null {
  try {
    const s = JSON.parse(raw ?? 'null') as Sabha | null;
    if (typeof s?.count !== 'number') return null;
    // a new day starts the round again; the rounds and the overall count stay
    return { count: s.day === day ? whole(s.count) : 0, laps: whole(s.laps), target: s.target === 99 ? 99 : 33, total: whole(s.total), day };
  } catch {
    return null;
  }
}

export function tapped(s: Sabha, day: string): Sabha {
  const done = s.count + 1 >= s.target;
  return { ...s, count: done ? 0 : s.count + 1, laps: s.laps + (done ? 1 : 0), total: s.total + 1, day };
}

/** «ابدأ من الأول»: the round and the rounds, not the overall count */
export const restarted = (s: Sabha): Sabha => ({ ...s, count: 0, laps: 0 });

export const totalCleared = (s: Sabha): Sabha => ({ ...s, total: 0 });
