import { describe, expect, it } from 'vitest';
import { fresh, parseSabha, restarted, tapped, totalCleared, type Sabha } from '@/lib/sabha';

const DAY = 'Fri Dec 25 2026';
const NEXT = 'Sat Dec 26 2026';
const taps = (s: Sabha, n: number, day = DAY) => Array.from({ length: n }).reduce<Sabha>((x) => tapped(x, day), s);
const reload = (s: Sabha, day = DAY) => parseSabha(JSON.stringify(s), day)!;

describe('the overall count', () => {
  it('grows by one on every tap, across rounds', () => {
    expect(taps(fresh(33, DAY), 70)).toMatchObject({ count: 4, laps: 2, total: 70 });
  });

  it('stays through a change of target, a new day and a restart', () => {
    let s = taps(fresh(33, DAY), 40);
    s = taps({ ...s, target: 99, count: 0 }, 100);
    expect(s).toMatchObject({ count: 1, laps: 2, total: 140 });
    s = reload(s, NEXT);
    expect(s).toMatchObject({ count: 0, laps: 2, total: 140, target: 99, day: NEXT });
    expect(restarted(taps(s, 5, NEXT))).toEqual({ count: 0, laps: 0, total: 145, target: 99, day: NEXT });
  });

  it('is cleared only by its own clear, which leaves the round alone', () => {
    expect(totalCleared(taps(fresh(33, DAY), 40))).toMatchObject({ count: 7, laps: 1, total: 0 });
  });
});

describe('what was saved before', () => {
  it('is read as it is: nobody starts again from zero', () => {
    const old = { count: 3, laps: 2, total: 100421, target: 33 as const, day: DAY };
    expect(reload(old)).toEqual(old);
    expect(reload(old, NEXT)).toEqual({ ...old, count: 0, day: NEXT });
  });

  it('is safe when it is junk', () => {
    for (const raw of [null, '', 'no', '{', 'null', '7', '[]', '{"count":"3"}']) expect(parseSabha(raw, DAY), String(raw)).toBeNull();
    expect(parseSabha('{"count":-4,"laps":"2","total":1.5,"target":7,"day":"Fri Dec 25 2026"}', DAY)).toEqual(fresh(33, DAY));
    expect(parseSabha('{"count":2,"total":1e999}', DAY)).toEqual(fresh(33, DAY));
  });
});
