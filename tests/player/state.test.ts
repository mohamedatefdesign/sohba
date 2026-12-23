import { afterEach, describe, expect, it, vi } from 'vitest';
import index from '@/data/mushaf-pages.json';
import { armLoadingTimeout, ayahsOfPage, endedAction, tapAction, type Status } from '@/lib/playerState';

afterEach(() => vi.useRealTimers());

const base = { kind: 'تلاوة', wantPlay: true, gated: false, autoNext: false, hasNextSurah: true };

describe('ended', () => {
  it('a dhikr ends the bar although there is no recitation', () => {
    expect(endedAction({ ...base, kind: 'ذكر', recit: null })).toBe('dhikr-done');
  });
  it('recitation transitions', () => {
    const r = (ayah: number, mode: 'surah' | 'ayah' = 'surah') => ({ ayah, total: 7, mode });
    expect(endedAction({ ...base, recit: r(3) })).toBe('next-ayah');
    expect(endedAction({ ...base, recit: r(3, 'ayah') })).toBe('stop');
    expect(endedAction({ ...base, recit: r(7) })).toBe('stop');
    expect(endedAction({ ...base, recit: r(7), autoNext: true })).toBe('next-surah');
    expect(endedAction({ ...base, recit: r(0) })).toBe('surah-done');
    expect(endedAction({ ...base, recit: r(3), gated: true })).toBe('page-gate');
    expect(endedAction({ ...base, recit: r(3), wantPlay: false })).toBe('ignore');
    expect(endedAction({ ...base, recit: null })).toBe('stop');
  });
});

describe('stalled load', () => {
  const run = () => {
    let status: Status = 'loading';
    armLoadingTimeout(status, (f) => { status = f(status); });
    return { get: () => status, set: (s: Status) => { status = s; } };
  };
  it('stays loading past 12s, then fails visibly', () => {
    vi.useFakeTimers();
    const x = run();
    vi.advanceTimersByTime(12000);
    expect(x.get()).toBe('loading');
    vi.advanceTimersByTime(13000);
    expect(x.get()).toBe('error');
  });
  it('does not overwrite a start that already happened', () => {
    vi.useFakeTimers();
    const x = run();
    x.set('playing');
    vi.advanceTimersByTime(30000);
    expect(x.get()).toBe('playing');
  });
});

describe('play button', () => {
  const t = (status: Status, pageLive: boolean, pageKept: boolean, hasStream: boolean) =>
    tapAction({ status, pageLive, pageKept, hasStream });
  it('covers each state', () => {
    expect(t('playing', true, true, false)).toBe('pause-page');
    expect(t('loading', true, true, false)).toBe('pause-page');
    expect(t('idle', true, true, false)).toBe('resume-page');
    expect(t('error', false, true, false)).toBe('replay-page');
    expect(t('error', true, true, false)).toBe('replay-page');
    expect(t('idle', false, true, false)).toBe('replay-page');
    expect(t('playing', false, false, true)).toBe('pause');
    expect(t('error', false, false, true)).toBe('reload');
    expect(t('idle', false, false, true)).toBe('start');
    expect(t('error', false, false, false)).toBe('none');
  });
});

describe('page ayahs', () => {
  const ay = index.ayah as Record<string, number>;
  it('page 604 is three whole surahs, not ayahs 1-6 of the first', () => {
    const list = ayahsOfPage(ay, 604).map((x) => `${x.s}:${x.a}`);
    expect(list).toEqual(['112:1', '112:2', '112:3', '112:4', '113:1', '113:2', '113:3', '113:4', '113:5', '114:1', '114:2', '114:3', '114:4', '114:5', '114:6']);
  });
  it('the 604 pages together are the 6236 ayahs', () => {
    let n = 0;
    for (let p = 1; p <= 604; p += 1) n += ayahsOfPage(ay, p).length;
    expect(n).toBe(6236);
  });
});
