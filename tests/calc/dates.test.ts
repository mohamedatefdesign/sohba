import { describe, expect, it } from 'vitest';
import { dayNumber, FIRST, fromDayNumber, fromHijri, hasUmmAlQura, isoOf, LAST, parseIso, toHijri, typedNumber } from '@/lib/calc/hijriDate';

// AlAdhan date conversion, Umm al-Qura method, fetched 2026-12-25:
// GET https://api.aladhan.com/v1/gToH/{DD-MM-YYYY}?calendarMethod=UAQ
const PUBLISHED: [string, number, number, number][] = [
  ['2000-01-01', 1420, 9, 24], ['2000-04-06', 1421, 1, 1], ['2008-09-01', 1429, 9, 1], ['2015-07-15', 1436, 9, 28],
  ['2024-03-11', 1445, 9, 1], ['2024-04-10', 1445, 10, 1], ['2024-06-16', 1445, 12, 10], ['2025-03-01', 1446, 9, 1],
  ['2025-03-30', 1446, 10, 1], ['2025-06-06', 1446, 12, 10], ['2026-02-18', 1447, 9, 1], ['2026-03-20', 1447, 10, 1],
  ['2026-05-27', 1447, 12, 10], ['2026-12-25', 1448, 7, 16],
];

describe('date conversion', () => {
  it('runs on the Umm al-Qura calendar', () => expect(hasUmmAlQura()).toBe(true));

  it.each(PUBLISHED)('%s', (iso, y, m, d) => {
    const g = parseIso(iso)!;
    expect(toHijri(g)).toEqual({ y, m, d });
    expect(fromHijri(y, m, d)).toEqual({ ok: true, date: g });
  });

  it('goes there and back for every day from 1990 to 2060', () => {
    const bad: string[] = [];
    let prev = toHijri({ y: 1989, m: 12, d: 31 })!;
    for (let n = dayNumber({ y: 1990, m: 1, d: 1 }); n <= dayNumber({ y: 2060, m: 12, d: 31 }); n++) {
      const g = fromDayNumber(n);
      const h = toHijri(g)!;
      const back = fromHijri(h.y, h.m, h.d);
      if (!back.ok || isoOf(back.date) !== isoOf(g)) bad.push(isoOf(g));
      // each day follows the one before it
      const next = h.d === prev.d + 1 ? h.m === prev.m : h.d === 1 && (prev.d === 29 || prev.d === 30);
      if (!next) bad.push(`step ${isoOf(g)}`);
      prev = h;
    }
    expect(bad).toEqual([]);
  }, 120000);

  it('keeps to the published range', () => {
    expect(toHijri(FIRST)).toEqual({ y: 1318, m: 1, d: 1 });
    expect(toHijri(LAST)).toEqual({ y: 1500, m: 12, d: 30 });
    expect(toHijri(fromDayNumber(dayNumber(FIRST) - 1))).toBeNull();
    expect(toHijri(fromDayNumber(dayNumber(LAST) + 1))).toBeNull();
    expect(fromHijri(1317, 12, 1)).toEqual({ ok: false, why: 'range' });
    expect(fromHijri(1501, 1, 1)).toEqual({ ok: false, why: 'range' });
  });

  it('refuses what is not a date', () => {
    for (const s of ['', '2026-02-30', '2026-13-01', '26-1-1', 'abc']) expect(parseIso(s), s).toBeNull();
    for (const [y, m, d] of [[1447, 0, 1], [1447, 13, 1], [1447, 1, 0], [1447, 1, 31], [NaN, 1, 1], [1447.5, 1, 1]]) {
      expect(fromHijri(y, m, d)).toEqual({ ok: false, why: 'input' });
    }
    // Shawwal 1447 has 29 days (AlAdhan, above: month.days)
    expect(fromHijri(1447, 10, 30)).toEqual({ ok: false, why: 'short', length: 29 });
    expect([typedNumber('١٤٤٧'), typedNumber(' 1447 '), typedNumber('12a'), typedNumber('')]).toEqual([1447, 1447, NaN, NaN]);
  });
});
