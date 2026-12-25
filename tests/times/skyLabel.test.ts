// the sky card names the daylight hours by the last prayer passed
import { describe, expect, it } from 'vitest';
import { skyPhase, type Day } from '@/lib/prayer';
import { setPlace, CITIES } from '@/lib/place';

setPlace(CITIES.find((c) => c.id === 'cairo')!);

/** the instant of a Cairo wall time (UTC+2 in December) */
const at = (minutes: number) => new Date(Date.parse('2026-12-22T00:00:00Z') + (minutes - 120) * 60000);
const day = (over: Partial<Day> = {}) => ({ fajr: 315, sunrise: 405, dhuhr: 715, asr: 865, maghrib: 1020, isha: 1100, ...over }) as Day;
const of = (m: number, d = day()) => [skyPhase(at(m), d).kind, skyPhase(at(m), d).label];

describe('the sky label', () => {
  it('changes at sunrise, dhuhr, asr and the dusk window', () => {
    expect(of(404)).toEqual(['dawn', 'وقت الفجر']);
    expect(of(405)).toEqual(['day', 'وقت الضحى']);
    expect(of(714)).toEqual(['day', 'وقت الضحى']);
    expect(of(715)).toEqual(['day', 'بعد الظهر']);
    expect(of(864)).toEqual(['day', 'بعد الظهر']);
    expect(of(865)).toEqual(['day', 'بعد العصر']);
    expect(of(1020 - 76)).toEqual(['day', 'بعد العصر']);
    expect(of(1020 - 75)).toEqual(['dusk', 'قبل الغروب']);
  });

  it('goes straight to dusk when asr falls inside the dusk window', () => {
    const d = day({ asr: 960 }); // 60 minutes before maghrib
    expect(of(944, d)).toEqual(['day', 'بعد الظهر']);
    expect(of(945, d)).toEqual(['dusk', 'قبل الغروب']);
    expect(of(960, d)).toEqual(['dusk', 'قبل الغروب']);
  });
});
