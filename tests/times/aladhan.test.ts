// Offline: our times against committed Aladhan answers (see fetch-aladhan.mjs).
import { describe, expect, it } from 'vitest';
import fixtures from './fixtures/aladhan.json';
import { CITIES, setPlace } from '@/lib/place';
import { getDay } from '@/lib/prayer';
import { EGYPTIAN, ISNA, KARACHI, MWL, UMM_AL_QURA, methodFor } from '@/lib/solar';

const TOLERANCE = 2; // minutes
const METHODS: Record<number, unknown> = { 1: KARACHI, 2: ISNA, 3: MWL, 4: UMM_AL_QURA, 5: EGYPTIAN };
const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

/** ours - reference, on a 24h clock (the reference has no date) */
const diff = (ours: number, ref: string) => {
  const [h, m] = ref.split(':').map(Number);
  return ((((ours - (h * 60 + m)) % 1440) + 2160) % 1440) - 720;
};

describe('Aladhan reference times', () => {
  it('covers every city on the three common dates', () => {
    expect(CITIES).toHaveLength(41);
    for (const c of CITIES) {
      for (const date of ['2026-12-22', '2027-02-15', '2027-06-21']) {
        expect(fixtures.rows.some((r) => r.city === c.id && r.date === date), `${c.id} ${date}`).toBe(true);
      }
    }
  });

  it.each(CITIES)('$id', (city) => {
    setPlace(city);
    const rows = fixtures.rows.filter((r) => r.city === city.id);
    const bad: string[] = [];
    for (const row of rows) {
      expect(METHODS[row.method]).toBe(methodFor(city.tz));
      const [y, m, d] = row.date.split('-').map(Number);
      const day = getDay(new Date(y, m - 1, d, 12))!;
      for (const k of KEYS) {
        const off = diff(day[k], row[k]);
        if (Math.abs(off) > TOLERANCE) bad.push(`${row.date} ${k} ${off} min (ref ${row[k]})`);
      }
      // one day, in order: an Isha after midnight counts past 1440, never wraps to the morning
      KEYS.slice(1).forEach((k, i) => expect(day[k], `${row.date} ${k}`).toBeGreaterThan(day[KEYS[i]]));
    }
    expect(bad).toEqual([]);
  });
});
