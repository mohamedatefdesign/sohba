import { describe, expect, it } from 'vitest';
import { autoWindow } from '@/lib/autoTheme';
import { BOOT_SCRIPT, RESOLVED_KEY } from '@/lib/themeBoot';
import { isNight, placeDay } from '@/lib/prayer';
import { routeOf, tabOf } from '@/components/shellNav';

/** the script as the browser runs it, over a fake page */
function boot(store: Record<string, string> | 'throws', now: number, path = '/sohba/times/') {
  const attrs: Record<string, string> = {};
  const classes: string[] = [];
  let bar = '';
  const document = {
    body: { setAttribute: (k: string, v: string) => { attrs[k] = v; }, classList: { add: (c: string) => classes.push(c) } },
    head: { appendChild: (m: { content: string }) => { bar = m.content; } },
    createElement: () => ({ name: '', content: '' }),
  };
  const localStorage = {
    getItem: (k: string) => {
      if (store === 'throws') throw new Error('blocked');
      return store[k] ?? null;
    },
  };
  const Clock = class extends Date {
    constructor(at?: number) { super(at ?? now); }
    static now() { return now; }
  };
  new Function('document', 'localStorage', 'location', 'Date', BOOT_SCRIPT)(document, localStorage, { pathname: path }, Clock);
  return { ...attrs, classes, bar } as Record<string, unknown>;
}

// Cairo, 2026-12-24, at three points of the day (UTC+2)
const at = (utc: string) => new Date(`2026-12-24T${utc}:00Z`);
const night = at('01:00');
const noon = at('10:00');
const evening = at('19:00');

describe('auto day/night validity window', () => {
  it('agrees with isNight and ends where it flips', () => {
    for (const now of [night, noon, evening]) {
      const w = autoWindow(now)!;
      expect(w.id).toBe(isNight(now, placeDay(now)!) ? 'night' : 'day');
      expect(w.until).toBeGreaterThan(now.getTime());
      const before = new Date(w.until - 60000);
      const after = new Date(w.until + 60000);
      expect(autoWindow(before)!.id).toBe(w.id);
      expect(autoWindow(after)!.id).not.toBe(w.id);
    }
  });
});

describe('boot script', () => {
  const auto = { 'sohba.theme': 'classic', 'sohba.theme.auto': '1' };
  const stored = (now: Date) => ({ ...auto, [RESOLVED_KEY]: JSON.stringify(autoWindow(now)) });

  it('applies the stored theme, face, size and route', () => {
    expect(boot({ 'sohba.theme': 'day', 'sohba.font': 'amiri', 'sohba.type': 'xl' }, noon.getTime())).toMatchObject({
      'data-theme': 'day', 'data-font': 'amiri', 'data-type': 'xl', 'data-route': '/times', classes: ['font-amiri'], bar: '#e6eadc',
    });
  });

  it('uses the stored resolution while it is valid', () => {
    expect(boot(stored(noon), noon.getTime() + 60000)['data-theme']).toBe('day');
    expect(boot(stored(evening), evening.getTime() + 60000)['data-theme']).toBe('night');
  });

  it('reads the stored fajr and maghrib on the place clock once expired', () => {
    // resolved at noon, opened two days later in the evening
    expect(boot(stored(noon), evening.getTime() + 2 * 86400000)['data-theme']).toBe('night');
    expect(boot(stored(evening), noon.getTime() + 2 * 86400000)['data-theme']).toBe('day');
  });

  it('never shows classic with auto on, even with nothing stored', () => {
    expect(['day', 'night']).toContain(boot(auto, noon.getTime())['data-theme']);
  });

  it('guesses on the chosen place clock on a first-ever auto load', () => {
    const ten = new Date('2026-12-24T10:00:00Z').getTime(); // 12:00 Cairo, 19:00 Tokyo
    expect(boot(auto, ten)['data-theme']).toBe('day');
    expect(boot({ ...auto, 'sohba.place.v1': '{"tz":"Asia/Tokyo"}' }, ten)['data-theme']).toBe('night');
  });

  it('falls back to defaults on junk and on storage that throws', () => {
    const plain = { 'data-theme': 'classic', 'data-font': 'plex', 'data-type': 'md' };
    expect(boot('throws', noon.getTime())).toMatchObject(plain);
    expect(boot({ 'sohba.theme': '{', 'sohba.font': '9', 'sohba.type': 'huge', 'sohba.theme.auto': 'yes' }, noon.getTime())).toMatchObject(plain);
    for (const junk of ['{', 'null', '5', '{"id":"classic"}', '{"id":"day","until":1e99,"fajr":"a","tz":"No/Where","maghrib":[]}']) {
      expect(['day', 'night']).toContain(boot({ ...auto, [RESOLVED_KEY]: junk }, noon.getTime())['data-theme']);
    }
  });

  it('leaves data-route alone on a path that is not a screen', () => {
    expect(boot({}, noon.getTime(), '/sohba/nothing/')).not.toHaveProperty('data-route');
  });
});

describe('active tab from the path', () => {
  it('drops the export trailing slash and puts other screens under more', () => {
    expect(routeOf('/quran/')).toBe('/quran');
    expect(routeOf('/')).toBe('/');
    expect(routeOf(null)).toBe('/');
    expect(tabOf(routeOf('/times/'))).toBe('/times');
    expect(tabOf(routeOf('/adhkar/'))).toBe('/more');
  });
});
