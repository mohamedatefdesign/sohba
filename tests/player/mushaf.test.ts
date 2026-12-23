import { afterEach, describe, expect, it, vi } from 'vitest';
import { MUSHAF_SHA, fetchPage, keepSuccess, pageUrls, validatePage, within } from '@/lib/mushafSource';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// placeholder glyphs and words: no mushaf text lives in the repo
const good = (page = 5) => ({ page, lines: [{ line: 1, type: 'text', words: [{ location: '2:25:1', word: 'x', qpcV2: 'y' }] }] });
const res = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 503, json: async () => body });

describe('source', () => {
  it('both urls are pinned to the commit', () => {
    const [a, b] = pageUrls(7);
    expect(a).toBe(`https://cdn.jsdelivr.net/gh/zonetecde/mushaf-layout@${MUSHAF_SHA}/mushaf/QPC2/page-007.json`);
    expect(b).toBe(`https://raw.githubusercontent.com/zonetecde/mushaf-layout/${MUSHAF_SHA}/mushaf/QPC2/page-007.json`);
  });
  it('rejects a wrong page, a wrong shape and a wrong span', () => {
    expect(() => validatePage(good(6), 5)).toThrow();
    expect(() => validatePage({ page: 5, lines: [] }, 5)).toThrow();
    expect(() => validatePage({ page: 5, lines: [{ type: 'text', words: [{ location: '2:25:1', word: 'x' }] }] }, 5)).toThrow();
    expect(() => validatePage(good(), 5, { first: '2:25', last: '2:29' })).toThrow();
    expect(validatePage(good(), 5, { first: '2:25', last: '2:25' }).page).toBe(5);
  });
  it('falls back when the primary fails', async () => {
    const seen: string[] = [];
    vi.stubGlobal('fetch', async (u: string) => {
      seen.push(u);
      return u.includes('jsdelivr') ? res(null, false) : res(good());
    });
    await expect(fetchPage(5)).resolves.toMatchObject({ page: 5 });
    expect(seen).toEqual(pageUrls(5));
  });
});

describe('cache', () => {
  it('a failed page is fetched again, a good one is not', async () => {
    let down = true;
    let n = 0;
    vi.stubGlobal('fetch', async () => {
      n += 1;
      if (down) throw new TypeError('blocked');
      return res(good());
    });
    const c = keepSuccess((p) => fetchPage(p));
    await expect(c.get(5)).rejects.toThrow('blocked');
    expect(c.peek(5)).toBeUndefined();
    down = false;
    await expect(c.get(5)).resolves.toMatchObject({ page: 5 });
    await c.get(5);
    expect(n).toBe(3);
  });
  it('a hung load is reported', async () => {
    vi.useFakeTimers();
    const p = expect(within(new Promise(() => {}), 1000)).rejects.toThrow('timeout');
    await vi.advanceTimersByTimeAsync(1000);
    await p;
  });
});
