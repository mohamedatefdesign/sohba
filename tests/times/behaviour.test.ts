// The place's clock, midnight, DST, progress, Ramadan and the adhan window.
// Every instant is written in UTC, so the device's own zone cannot matter; the
// whole file runs once per device zone to prove it.
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { CITIES, setPlace } from '@/lib/place';
import {
  clockAt, daysInHijriMonth, dueAdhanEvents, greeting, hijriMonthView, isNight,
  nextPrayer, placeDay, skyPhase, sunPosition, type Day,
} from '@/lib/prayer';

const go = (id: string) => setPlace(CITIES.find((c) => c.id === id)!);
const utc = (iso: string) => new Date(`${iso}Z`);
/** the instant of `minutes` after midnight on `date`, for a place at UTC+offset */
const wall = (date: string, minutes: number, offset: number, seconds = 0) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + (minutes - offset * 60) * 60000 + seconds * 1000);
const never = () => false;
const dayOf = (date: string): Day => placeDay(utc(`${date}T10:00:00`))!;

const deviceTz = process.env.TZ;
afterAll(() => {
  if (deviceTz === undefined) delete process.env.TZ;
  else process.env.TZ = deviceTz;
});

describe.each(['Africa/Cairo', 'America/Los_Angeles', 'Pacific/Auckland'])('device in %s', (zone) => {
  beforeEach(() => {
    process.env.TZ = zone;
    go('cairo');
  });

  it('reads the chosen place clock, not the device clock', () => {
    go('newyork');
    const now = utc('2026-12-22T22:53:00'); // 17:53 in New York, after midnight in Cairo
    const day = placeDay(now)!;
    expect(day.key).toBe('2026-12-22');
    expect(clockAt(now).minuteOfDay).toBe(17 * 60 + 53);
    const next = nextPrayer(now)!;
    expect(next.key).toBe('isha');
    expect(next.tomorrow).toBe(false);
    expect(next.minutesLeft).toBe(day.isha - (17 * 60 + 53));
    expect(skyPhase(now, day).label).toBe('بعد المغرب');
    expect(isNight(now, day)).toBe(true);
    expect(sunPosition(now, day)).toBeNull();
    expect(greeting(now)).toBe('مساء الخير');
  });

  it('rolls the day over at the place midnight', () => {
    go('sydney'); // UTC+11 in December
    expect(placeDay(utc('2026-12-22T12:59:00'))!.key).toBe('2026-12-22');
    expect(placeDay(utc('2026-12-22T13:00:00'))!.key).toBe('2026-12-23');
    const after = nextPrayer(utc('2026-12-22T13:00:00'))!;
    expect([after.key, after.dayKey, after.tomorrow]).toEqual(['fajr', '2026-12-23', false]);
    const before = nextPrayer(utc('2026-12-22T12:59:00'))!;
    expect([before.key, before.dayKey, before.tomorrow]).toEqual(['fajr', '2026-12-23', true]);
    expect(before.minutesLeft - after.minutesLeft).toBe(1);
    expect(placeDay(utc('2026-12-22T12:59:00'), 1)!.key).toBe('2026-12-23');
  });

  it('measures the bar before Fajr from last night Isha', () => {
    const today = dayOf('2026-12-22');
    const yesterday = dayOf('2026-12-21');
    const next = nextPrayer(wall('2026-12-22', 180, 2))!; // 03:00 in Cairo
    expect(next.key).toBe('fajr');
    const expected = (180 + 1440 - yesterday.isha) / (today.fajr + 1440 - yesterday.isha);
    expect(next.progress).toBeCloseTo(expected, 5);
    expect(next.progress).toBeLessThan(0.9);
    // just after Isha the bar starts again from nothing
    expect(nextPrayer(wall('2026-12-22', today.isha, 2))!.progress).toBe(0);
  });

  it('keeps an Isha that falls after midnight', () => {
    go('paris'); // UTC+2
    const day = dayOf('2027-06-21');
    expect(day.isha).toBeGreaterThan(1440);

    const evening = wall('2027-06-21', 23 * 60 + 30, 2);
    expect(nextPrayer(evening)).toMatchObject({ key: 'isha', dayKey: '2027-06-21', tomorrow: false });
    expect(nextPrayer(evening)!.minutesLeft).toBe(day.isha - (23 * 60 + 30));
    expect(skyPhase(evening, placeDay(evening)!).label).toBe('بعد المغرب');
    expect(isNight(evening, placeDay(evening)!)).toBe(true);

    const late = wall('2027-06-22', 5, 2); // 00:05, Isha not in yet
    expect(nextPrayer(late)).toMatchObject({ key: 'isha', dayKey: '2027-06-21', tomorrow: false });
    expect(nextPrayer(late)!.minutesLeft).toBe(day.isha - 1445);
    expect(skyPhase(late, placeDay(late)!).label).toBe('بعد المغرب');
    expect(isNight(late, placeDay(late)!)).toBe(true);

    const after = wall('2027-06-21', day.isha + 1, 2);
    expect(nextPrayer(after)).toMatchObject({ key: 'fajr', dayKey: '2027-06-22' });
    expect(skyPhase(after, placeDay(after)!).label).toBe('قبل الفجر');

    expect(dueAdhanEvents(wall('2027-06-21', day.isha, 2, 30), 0, never))
      .toEqual([{ kind: 'adhan', key: 'isha', name: 'العشاء', at: day.isha, dayKey: '2027-06-21', what: 'a-isha' }]);
  });

  it.each([
    // city, the night the clocks change, offset that evening, offset the next morning
    ['london', '2027-03-27', '2027-03-28', 0, 1],
    ['newyork', '2027-03-13', '2027-03-14', -5, -4],
    ['london', '2027-10-30', '2027-10-31', 1, 0],
    ['cairo', '2027-04-29', '2027-04-30', 2, 3],
  ] as const)('counts real time across the %s clock change (%s)', (id, eve, morning, before, after) => {
    go(id);
    const a = dayOf(eve);
    const b = dayOf(morning);
    expect([a.offset, b.offset]).toEqual([before, after]);
    const now = wall(eve, 22 * 60, before);
    const next = nextPrayer(now)!;
    expect(next).toMatchObject({ key: 'fajr', dayKey: morning, at: b.fajr, tomorrow: true });
    expect(next.minutesLeft).toBe(120 + b.fajr - (after - before) * 60);
    expect(dueAdhanEvents(wall(morning, b.fajr, after), 0, never).map((e) => e.what)).toEqual(['a-fajr']);
  });

  it('puts Umm al-Qura Isha 120 minutes after Maghrib in Ramadan, 90 otherwise', () => {
    go('makkah');
    const gap = (date: string) => dayOf(date).isha - dayOf(date).maghrib;
    expect(dayOf('2027-02-15').hijriMonthNum).toBe(9);
    expect(gap('2027-02-15')).toBe(120);
    expect(gap('2026-12-22')).toBe(90);
    expect(gap('2027-04-15')).toBe(90);
  });

  it('counts Ramadan from its first day, on the place calendar', () => {
    const all = daysInHijriMonth(9, utc('2026-12-22T10:00:00'));
    expect([29, 30]).toContain(all.length);
    const [first, , third] = all;

    const during = hijriMonthView(9, wall(third.key, 720, 2))!;
    expect(during.first.key).toBe(first.key);
    expect(during.days).toHaveLength(all.length);
    expect(during.index).toBe(3);
    expect(during.before).toBe(false);

    // one minute before the first day starts in Cairo, and one minute after
    const eve = hijriMonthView(9, new Date(wall(first.key, 0, 2).getTime() - 60000))!;
    expect([eve.daysToGo, eve.before, eve.index]).toEqual([1, true, 0]);
    const start = hijriMonthView(9, wall(first.key, 1, 2))!;
    expect([start.daysToGo, start.before, start.index]).toEqual([0, false, 1]);
  });

  describe('adhan window', () => {
    const date = '2026-12-22';
    const whats = (now: Date, offset = 0, fired = never as (k: string, w: string) => boolean) =>
      dueAdhanEvents(now, offset, fired).map((e) => `${e.dayKey} ${e.what}`);

    it('fires from the minute itself up to two minutes late, never early', () => {
      const at = dayOf(date).asr;
      expect(whats(wall(date, at, 2, -1))).toEqual([]);
      expect(whats(wall(date, at, 2))).toEqual([`${date} a-asr`]);
      expect(whats(wall(date, at, 2, 90))).toEqual([`${date} a-asr`]);
      expect(whats(wall(date, at, 2, 120))).toEqual([`${date} a-asr`]);
      expect(whats(wall(date, at, 2, 121))).toEqual([]);
    });

    it('fires once per prayer per day', () => {
      const done = new Set<string>();
      const fired = (k: string, w: string) => done.has(`${k} ${w}`);
      let count = 0;
      for (let s = -5; s <= 130; s += 1) {
        for (const e of dueAdhanEvents(wall(date, dayOf(date).asr, 2, s), 0, fired)) {
          done.add(`${e.dayKey} ${e.what}`);
          count += 1;
        }
      }
      expect(count).toBe(1);
    });

    it('sends the reminder with the same window, and none when it is off', () => {
      const at = dayOf(date).maghrib;
      expect(whats(wall(date, at - 10, 2, 100), 10)).toEqual([`${date} r-maghrib`]);
      expect(whats(wall(date, at - 10, 2, 121), 10)).toEqual([]);
      expect(whats(wall(date, at - 10, 2), 0)).toEqual([]);
    });

    it('follows the chosen place', () => {
      go('newyork');
      const at = dayOf(date).isha;
      expect(whats(wall(date, at, -5))).toEqual([`${date} a-isha`]);
    });
  });
});
