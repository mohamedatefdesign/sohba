import { beforeEach, describe, expect, it } from 'vitest';
import { comingDays, fastClock, leftOut } from '@/lib/calc/fasting';
import { dayNumber, fromHijri, isoOf, toHijri, type Ymd } from '@/lib/calc/hijriDate';
import { createOwed, OWED_KEY, parseOwed } from '@/lib/calc/owed';
import { CAIRO, setPlace } from '@/lib/place';

const greg = (y: number, m: number, d: number): Ymd => {
  const r = fromHijri(y, m, d);
  if (!r.ok) throw new Error(`${y}-${m}-${d}`);
  return r.date;
};
const n = (y: number, m: number, d: number) => dayNumber(greg(y, m, d));

// eight Hijri years
const YEARS = [1445, 1446, 1447, 1448, 1449, 1450, 1451, 1452];
const from = greg(1445, 1, 1);
const span = n(1453, 1, 1) - dayNumber(from);
const listed = comingDays(from, span);
const has = (y: number, m: number, d: number) => listed.some((x) => x.hijri.y === y && x.hijri.m === m && x.hijri.d === d);

describe('the fasting calendar', () => {
  it('lists only Mondays, Thursdays and the 13th to 15th, by their own date', () => {
    expect(listed.length).toBeGreaterThan(YEARS.length * 100);
    for (const d of listed) {
      expect(d.weekday).toBe(new Date(isoOf(d.date)).getUTCDay());
      expect(d.hijri).toEqual(toHijri(d.date));
      expect(d.why).toEqual([...(d.weekday === 1 ? ['mon'] : []), ...(d.weekday === 4 ? ['thu'] : []), ...(d.hijri.d >= 13 && d.hijri.d <= 15 ? ['white'] : [])]);
      expect(d.why.length).toBeGreaterThan(0);
    }
  });

  it.each(YEARS)('leaves out Ramadan, the Eids, tashreeq and the days around them: %d', (y) => {
    for (const d of listed.filter((x) => x.hijri.y === y)) {
      const { m, d: day } = d.hijri;
      expect(m, isoOf(d.date)).not.toBe(9);
      expect(m === 10 && (day === 1 || day === 2), isoOf(d.date)).toBe(false);
      expect(m === 12 && day >= 9 && day <= 14, isoOf(d.date)).toBe(false);
    }
    // the edges, day by day, whatever weekday they fall on
    for (let i = 1; i <= 29; i++) expect(leftOut(n(y, 9, i)), `Ramadan ${i}`).toBe(true);
    for (const at of [n(y, 9, 29) + 1, n(y, 10, 1), n(y, 10, 2), n(y, 12, 9), n(y, 12, 10), n(y, 12, 11), n(y, 12, 12), n(y, 12, 13), n(y, 12, 14)]) expect(leftOut(at)).toBe(true);
    for (const at of [n(y, 10, 3), n(y, 12, 8), n(y, 12, 15), n(y, 1, 10)]) expect(leftOut(at)).toBe(false);
    expect(has(y, 12, 15)).toBe(true);
    expect(has(y, 1, 13) && has(y, 1, 14) && has(y, 1, 15)).toBe(true);
    expect(has(y, 9, 13)).toBe(false);
  });

  it('misses no Monday or Thursday that is not left out', () => {
    const got = new Set(listed.map((x) => isoOf(x.date)));
    for (let k = dayNumber(from); k < dayNumber(from) + span; k++) {
      const t = new Date(k * 86400000);
      if ((t.getUTCDay() === 1 || t.getUTCDay() === 4) && !leftOut(k)) expect(got.has(t.toISOString().slice(0, 10))).toBe(true);
    }
  });
});

describe('today\'s fast', () => {
  beforeEach(() => setPlace(CAIRO));
  // Cairo, 25 December 2026, UTC+2: Fajr about 05:17, Maghrib about 17:01
  const at = (hhmm: string) => fastClock(new Date(`2026-12-25T${hhmm}:00+02:00`))!;

  it('counts to Fajr, then to Maghrib, then to tomorrow\'s Fajr', () => {
    const early = at('03:00');
    expect(early.ahead).toBe('fajr');
    expect(early.at).toBe(early.today.fajr);
    const noon = at('12:00');
    expect(noon.ahead).toBe('maghrib');
    expect(noon.minutesLeft).toBe(noon.today.maghrib - 12 * 60);
    const night = at('23:00');
    expect(night.ahead).toBe('next');
    expect(night.minutesLeft).toBeGreaterThan(6 * 60);
    expect(night.minutesLeft).toBeLessThan(7 * 60);
  });

  it('follows the place\'s date, not the device\'s', () => {
    // 23:30 UTC on the 24th is already the 25th in Cairo
    expect(fastClock(new Date('2026-12-24T23:30:00Z'))!.today.key).toBe('2026-12-25');
  });
});

describe('days to make up', () => {
  const box = () => {
    const data = new Map<string, string>();
    return { data, full: false, getItem: (k: string) => data.get(k) ?? null, setItem(k: string, v: string) { if (this.full) throw new Error('quota'); data.set(k, v); } };
  };

  it('adds, takes away, undoes, and stores only the number', () => {
    const s = box();
    const o = createOwed(() => s);
    o.load();
    o.change(-1);
    expect(o.get()).toMatchObject({ count: 0, undo: [] });
    o.change(1); o.change(1); o.change(1); o.change(-1);
    expect(o.get().count).toBe(2);
    expect([...s.data]).toEqual([[OWED_KEY, '2']]);
    o.undo();
    expect(o.get().count).toBe(3);
    o.undo(); o.undo(); o.undo(); o.undo();
    expect(o.get()).toMatchObject({ count: 0, undo: [] });
  });

  it('reads junk as nothing and keeps counting when storage refuses', () => {
    for (const junk of [null, '', '-3', '1.5', '1e3', '{"a":1}', '99999']) expect(parseOwed(junk)).toBe(0);
    const s = box();
    s.data.set(OWED_KEY, '7');
    const o = createOwed(() => s);
    o.load();
    s.full = true;
    o.change(1); o.change(1);
    expect(o.get()).toMatchObject({ count: 9, saved: false });
    o.load();
    expect(o.get().count).toBe(9);
  });

  it('starts from another tab\'s number', () => {
    const s = box();
    const o = createOwed(() => s);
    s.data.set(OWED_KEY, '4');
    o.change(1);
    expect(o.get().count).toBe(5);
  });
});
