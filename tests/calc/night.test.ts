import { beforeEach, describe, expect, it } from 'vitest';
import { currentNight, nightBetween, wall } from '@/lib/calc/night';
import { CAIRO, CITIES, setPlace } from '@/lib/place';
import { getDay, instantOf } from '@/lib/prayer';

const HOUR = 3600000;

describe('the night', () => {
  beforeEach(() => setPlace(CAIRO));

  it('halves and thirds the span from Maghrib to the next Fajr', () => {
    const a = getDay(new Date(2026, 11, 25, 12))!;
    const b = getDay(new Date(2026, 11, 26, 12))!;
    const x = nightBetween(a, b)!;
    expect(x.maghrib).toBe(instantOf(a, a.maghrib));
    expect(x.fajr).toBe(instantOf(b, b.fajr));
    const len = x.fajr - x.maghrib;
    expect(x.middle - x.maghrib).toBeCloseTo(len / 2, 0);
    expect(x.fajr - x.lastThird).toBeCloseTo(len / 3, 0);
    expect(x.lengthMin).toBe(1440 - a.maghrib + b.fajr);
    // a winter night in Cairo: the middle is before 12, the last third after it
    expect(wall(x.middle).dateKey).toBe('2026-12-25');
    expect(wall(x.lastThird).dateKey).toBe('2026-12-26');
  });

  it('stays on last evening\'s night after midnight, until Fajr', () => {
    const before = currentNight(new Date('2026-12-25T02:00:00+02:00'))!;
    expect([before.from.key, before.to.key]).toEqual(['2026-12-24', '2026-12-25']);
    const after = currentNight(new Date('2026-12-25T09:00:00+02:00'))!;
    expect([after.from.key, after.to.key]).toEqual(['2026-12-25', '2026-12-26']);
  });

  it('uses real time across a change of clocks', () => {
    setPlace(CITIES.find((c) => c.id === 'newyork')!);
    // clocks go forward in New York on 14 March 2027
    const a = getDay(new Date(2027, 2, 13, 12))!;
    const b = getDay(new Date(2027, 2, 14, 12))!;
    const x = nightBetween(a, b)!;
    // one hour less than the two printed times suggest
    expect(x.lengthMin).toBe(1440 - a.maghrib + b.fajr - 60);
  });

  it('handles a very short night and a middle after 12', () => {
    setPlace({ id: 'geo', label: 'x', lat: 64.15, lon: -21.94, tz: 'Atlantic/Reykjavik', source: 'geo' });
    const x = currentNight(new Date('2027-06-21T12:00:00Z'))!;
    expect(x.lengthMin).toBeGreaterThan(0);
    expect(x.lengthMin).toBeLessThan(240);
    expect(x.maghrib).toBeLessThan(x.middle);
    expect(x.middle).toBeLessThan(x.lastThird);
    expect(x.lastThird).toBeLessThan(x.fajr);
  });

  it('dates each end by the instant, also for a Maghrib after midnight', () => {
    setPlace({ id: 'geo', label: 'x', lat: 64.15, lon: -21.94, tz: 'Atlantic/Reykjavik', source: 'geo' });
    const x = currentNight(new Date('2027-06-21T12:00:00Z'))!;
    expect(x.from.maghrib).toBeGreaterThanOrEqual(1440);
    expect(wall(x.maghrib).dateKey).toBe('2027-06-22');
    expect(wall(x.fajr).dateKey).toBe('2027-06-22');
    expect(wall(x.maghrib).minutes).toBe(x.from.maghrib - 1440);
  });

  it('divides no night where the sun does not set or does not rise', () => {
    setPlace({ id: 'geo', label: 'x', lat: 69.65, lon: 18.96, tz: 'Europe/Oslo', source: 'geo' });
    expect(currentNight(new Date('2027-06-21T12:00:00Z'))).toBeNull();
    expect(currentNight(new Date('2026-12-25T12:00:00Z'))).toBeNull();
    // the same town has ordinary nights in spring
    expect(currentNight(new Date('2027-03-18T12:00:00Z'))).not.toBeNull();
  });

  it('answers nothing when there is no night to divide', () => {
    const a = getDay(new Date(2026, 11, 25, 12))!;
    expect(nightBetween(a, a)).toBeNull();
    expect(nightBetween({ ...a, maghrib: NaN }, a)).toBeNull();
  });

  it('is never longer than a day nor out of order, in every city, all year', () => {
    for (const c of CITIES) {
      setPlace(c);
      for (let i = 0; i < 365; i += 11) {
        const x = currentNight(new Date(Date.UTC(2027, 0, 1 + i, 12)))!;
        expect(x.lengthMin, `${c.id} ${i}`).toBeGreaterThan(3 * 60);
        expect(x.fajr - x.maghrib, `${c.id} ${i}`).toBeLessThan(17 * HOUR);
      }
    }
  });
});
