import { afterEach, describe, expect, it, vi } from 'vitest';
import { VISIT_MS, lendPos, visitAyah } from '@/lib/mushafVisit';
import { QURAN_POS_KEY } from '@/lib/quranPos';

const own = JSON.stringify({ surah: 18, ayah: 40 });
const place = (surah: number, ayah: number) => JSON.stringify({ surah, ayah });

function environment() {
  let value: string | null = own;
  const observers: (() => void)[] = [];
  const pagehides: (() => void)[] = [];
  const storage = {
    getItem: (_key: string) => value,
    setItem: (_key: string, next: string) => { value = next; },
    removeItem: (_key: string) => { value = null; },
  };
  class Observer {
    constructor(callback: () => void) { observers.push(callback); }
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal('window', { localStorage: storage, addEventListener: (_event: string, cb: () => void) => pagehides.push(cb) });
  vi.stubGlobal('document', { body: {} });
  vi.stubGlobal('MutationObserver', Observer);
  return { storage, routeChange: () => observers.forEach((cb) => cb()), pagehide: () => pagehides.forEach((cb) => cb()) };
}
afterEach(() => vi.unstubAllGlobals());

describe('mushaf visit edge cases', () => {
  it('restores the original position after two quick clicks on different verses', () => {
    const env = environment();
    visitAyah(2, 201);
    visitAyah(3, 8);
    expect(env.storage.getItem(QURAN_POS_KEY)).toBe(place(3, 8));
    env.routeChange();
    expect(env.storage.getItem(QURAN_POS_KEY)).toBe(own);
  });

  it('restores the original position after two quick clicks on the same verse', () => {
    const env = environment();
    visitAyah(2, 201);
    visitAyah(2, 201);
    env.routeChange();
    expect(env.storage.getItem(QURAN_POS_KEY)).toBe(own);
    env.pagehide();
    expect(env.storage.getItem(QURAN_POS_KEY)).toBe(own);
  });

  it('does not throw when accessing localStorage itself is blocked', () => {
    vi.stubGlobal('window', { get localStorage(): Storage { throw new Error('blocked'); } });
    expect(() => visitAyah(2, 201)).not.toThrow();
  });

  it('keeps a reader mark changed while a visit is pending', () => {
    const env = environment();
    visitAyah(2, 201);
    env.storage.setItem(QURAN_POS_KEY, place(5, 6));
    env.routeChange();
    expect(env.storage.getItem(QURAN_POS_KEY)).toBe(place(5, 6));
  });

  it('gives the place back when the mushaf never opens', () => {
    vi.useFakeTimers();
    const env = environment();
    visitAyah(2, 201);
    vi.advanceTimersByTime(VISIT_MS);
    expect(env.storage.getItem(QURAN_POS_KEY)).toBe(own);
    vi.useRealTimers();
  });

  it('tolerates failures during restore', () => {
    let reads = 0;
    const s = { getItem: () => { if (reads++) throw new Error('blocked'); return own; }, setItem: () => {}, removeItem: () => {} };
    const restore = lendPos(s, 2, 201);
    expect(restore).not.toThrow();
  });
});
