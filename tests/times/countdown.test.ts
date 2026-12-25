import { describe, expect, it } from 'vitest';
import { hms, timeLeft } from '@/lib/countdown';
import { instantOf, nextPrayer, placeDay } from '@/lib/prayer';

describe('the countdown to a prayer', () => {
  it('splits 573 minutes into hours, minutes and seconds', () => {
    expect(timeLeft(573)).toEqual({ h: 9, m: 33, s: 0 });
    expect(hms(timeLeft(573))).toBe('9:33:00');
  });

  it('holds at exactly one hour, and keeps the hours under it', () => {
    expect(hms(timeLeft(60))).toBe('1:00:00');
    expect(hms(timeLeft(59 / 60))).toBe('0:00:59');
  });

  it('rounds the total once, so no part reads 60', () => {
    expect(hms(timeLeft(59.9999))).toBe('1:00:00');
    expect(hms(timeLeft(0.999999))).toBe('0:01:00');
  });

  it('adds no second for the float tail of a whole number of seconds', () => {
    const wrong = [];
    for (let s = 0; s < 36000; s += 1) {
      const t = timeLeft((s * 1000) / 60000);
      if (t.h * 3600 + t.m * 60 + t.s !== s) wrong.push(s);
    }
    expect(wrong).toEqual([]);
  });

  it('is zero at zero and never negative', () => {
    expect(hms(timeLeft(0))).toBe('0:00:00');
    expect(hms(timeLeft(-5))).toBe('0:00:00');
  });

  it('counts across midnight to the next Fajr', () => {
    const noon = new Date('2026-12-25T10:00:00Z');
    const today = placeDay(noon)!;
    const tomorrow = placeDay(noon, 1)!;
    const fajr = instantOf(tomorrow, tomorrow.fajr);
    const before = new Date(instantOf(today, 1439) + 30000); // 23:59:30 at the place
    const after = new Date(before.getTime() + 60000);
    const secs = (at: Date) => {
      const t = timeLeft(nextPrayer(at)!.minutesLeft);
      return t.h * 3600 + t.m * 60 + t.s;
    };
    expect(secs(before)).toBe((fajr - before.getTime()) / 1000);
    expect(secs(before) - secs(after)).toBe(60);
  });
});
