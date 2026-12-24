import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { NO_PHOTOS, PHOTOS, parsePhotoChoice, photoCss } from '@/lib/photos';
import { BAR, BOOT_SCRIPT, RESOLVED_KEY } from '@/lib/themeBoot';
import { autoWindow } from '@/lib/autoTheme';

const file = (name: string) => fileURLToPath(new URL(`../../app/photos/${name}`, import.meta.url));

/** width and height from a webp header (lossy, lossless or extended) */
function webp(path: string) {
  const b = readFileSync(path);
  expect(b.toString('ascii', 0, 4) + b.toString('ascii', 8, 12)).toBe('RIFFWEBP');
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, data: b };
  if (kind === 'VP8L') return { w: 1 + (b.readUInt32LE(21) & 0x3fff), h: 1 + ((b.readUInt32LE(21) >> 14) & 0x3fff), data: b };
  return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), data: b };
}

const SIZE = { phone: { kb: 160, w: 1080 }, wide: { kb: 320, w: 1920 } };

describe('the photo registry', () => {
  it('has one day and one night sample per set, with unique ids', () => {
    expect(new Set(PHOTOS.map((p) => p.id)).size).toBe(PHOTOS.length);
    for (const set of ['phone', 'wide'] as const) {
      for (const mode of ['day', 'night'] as const) expect(PHOTOS.some((p) => p.set === set && p.mode === mode)).toBe(true);
    }
  });

  it('has every field filled', () => {
    for (const p of PHOTOS) {
      for (const k of ['id', 'name', 'focal', 'scrim', 'page', 'bar', 'ink', 'accent', 'reading', 'by', 'unsplash', 'image', 'thumb'] as const) {
        expect(p[k], `${p.id}.${k}`).toBeTruthy();
      }
      expect(p.ink).toMatch(/^\d+, \d+, \d+$/);
      expect(p.accent).toMatch(/^\d+, \d+, \d+$/);
      for (const v of [p.page, p.bar, p.reading]) expect(v).toMatch(/^#[0-9a-f]{6}$/);
      expect(Object.values(p.button).every(Boolean)).toBe(true);
      expect(p.unsplash).toHaveLength(11);
      if (p.mode === 'day') expect(p.quiet).toBeTruthy();
    }
  });

  it('ships files that exist, within budget, without metadata', () => {
    for (const p of PHOTOS) {
      const { kb, w } = SIZE[p.set];
      expect(statSync(file(`${p.id}.webp`)).size, p.id).toBeLessThanOrEqual(kb * 1024);
      expect(statSync(file(`${p.id}-thumb.webp`)).size, `${p.id} thumb`).toBeLessThanOrEqual(12 * 1024);
      const big = webp(file(`${p.id}.webp`));
      expect(big.w).toBe(w);
      expect(big.h > big.w).toBe(p.set === 'phone');
      for (const f of [`${p.id}.webp`, `${p.id}-thumb.webp`]) {
        const raw = webp(file(f)).data.toString('latin1');
        expect(raw.includes('EXIF') || raw.includes('XMP '), f).toBe(false);
      }
    }
  });

  it('writes one rule per photo, behind its own breakpoint, and never touches glass', () => {
    const css = photoCss();
    for (const p of PHOTOS) expect(css).toContain(`body[data-theme="${p.mode}"][data-photo-${p.set}="${p.id}"]`);
    expect(css).not.toMatch(/--glass|--tile/);
    expect(css).not.toContain('!important');
  });
});

describe('the stored choice', () => {
  it('keeps what fits and drops the rest', () => {
    const good = { phone: { day: '22', night: '02' }, wide: { day: '23', night: '18' } };
    expect(parsePhotoChoice(JSON.stringify(good))).toEqual(good);
    for (const junk of [null, '', '{', 'null', '7', '"22"', '[]', '{"phone":5}', '{"phone":{"day":22}}']) {
      expect(parsePhotoChoice(junk), String(junk)).toEqual(NO_PHOTOS);
    }
    // unknown id, wrong set, wrong mode
    expect(parsePhotoChoice('{"phone":{"day":"99","night":"18"},"wide":{"day":"18","night":"18"}}')).toEqual({ phone: {}, wide: { night: '18' } });
    expect(parsePhotoChoice('{"phone":{"day":"__proto__"}}')).toEqual(NO_PHOTOS);
  });
});

/** the boot script over a fake page */
function boot(store: Record<string, string>, now: number, phone = true) {
  const attrs: Record<string, string> = {};
  let bar = '';
  const document = {
    body: { setAttribute: (k: string, v: string) => { attrs[k] = v; }, classList: { add: () => {} } },
    head: { appendChild: (m: { content: string }) => { bar = m.content; } },
    createElement: () => ({ name: '', content: '' }),
  };
  const Clock = class extends Date {
    constructor(at?: number) { super(at ?? now); }
    static now() { return now; }
  };
  new Function('document', 'localStorage', 'location', 'Date', 'window', BOOT_SCRIPT)(
    document, { getItem: (k: string) => store[k] ?? null }, { pathname: '/sohba/' }, Clock, { matchMedia: () => ({ matches: phone }) },
  );
  return { ...attrs, bar } as Record<string, string | undefined>;
}

describe('the photo before the first paint', () => {
  const noon = new Date('2026-12-24T10:00:00Z');
  const evening = new Date('2026-12-24T19:00:00Z');
  const photos = JSON.stringify({ phone: { day: '22', night: '02' }, wide: { day: '23', night: '18' } });
  const of = (id: string) => PHOTOS.find((p) => p.id === id)!;

  it('sets the photo of the skin for both sets and paints the bars for this screen', () => {
    const day = { 'sohba.theme': 'day', 'sohba.photos': photos };
    expect(boot(day, noon.getTime())).toMatchObject({ 'data-photo-phone': '22', 'data-photo-wide': '23', bar: of('22').bar });
    expect(boot(day, noon.getTime(), false).bar).toBe(of('23').bar);
    expect(boot({ ...day, 'sohba.theme': 'night' }, noon.getTime())).toMatchObject({ 'data-photo-phone': '02', 'data-photo-wide': '18' });
  });

  it('follows the automatic look between the two chosen photos', () => {
    for (const [now, id] of [[noon, '22'], [evening, '02']] as const) {
      const store = { 'sohba.theme': 'classic', 'sohba.theme.auto': '1', 'sohba.photos': photos, [RESOLVED_KEY]: JSON.stringify(autoWindow(now)) };
      expect(boot(store, now.getTime() + 1000)['data-photo-phone']).toBe(id);
    }
  });

  it('shows no photo on classic, with nothing chosen, or on junk', () => {
    for (const store of [
      { 'sohba.theme': 'classic', 'sohba.photos': photos },
      { 'sohba.theme': 'day' },
      { 'sohba.theme': 'day', 'sohba.photos': '{' },
      { 'sohba.theme': 'day', 'sohba.photos': '{"phone":{"day":"99"},"wide":{"day":"18"}}' },
      { 'sohba.theme': 'day', 'sohba.photos': '{"phone":{"day":"constructor"},"wide":null}' },
    ] as Record<string, string>[]) {
      const got = boot(store, noon.getTime());
      expect(got).not.toHaveProperty('data-photo-phone');
      expect(got).not.toHaveProperty('data-photo-wide');
      expect(got.bar).toBe(BAR[got['data-theme'] as 'day']);
    }
  });
});
