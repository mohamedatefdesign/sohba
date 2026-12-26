import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { NO_PHOTOS, PHOTOS, SOLIDS, parsePhotoChoice, photoCss } from '@/lib/photos';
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
  it('holds the 22 photos, each in its set, with its own name and id', () => {
    const ids = (set: string, mode: string) => PHOTOS.filter((p) => p.set === set && p.mode === mode).map((p) => p.id).sort();
    expect(ids('phone', 'day')).toEqual(['17', '22']);
    expect(ids('phone', 'night')).toEqual(['02', '03', '04', '05', '06', '11', '12', '14', '16', '19']);
    expect(ids('wide', 'day')).toEqual(['23']);
    expect(ids('wide', 'night')).toEqual(['01', '07', '08', '10', '15', '18', '20', '21', '24']);
    for (const k of ['id', 'name', 'image', 'thumb', 'unsplash'] as const) expect(new Set(PHOTOS.map((p) => p[k])).size, k).toBe(22);
  });

  // the point of the second pass: the scrim stays light enough to see the photo
  it('keeps the average scrim at .50 by day and .45 by night, with no hard band', () => {
    for (const p of PHOTOS) {
      const s = [...p.scrim.matchAll(/, ([\d.]+)\) (\d+)%/g)].map((m) => [Number(m[2]), Number(m[1])]);
      expect(s[0][0], p.id).toBe(0);
      expect(s[s.length - 1][0], p.id).toBe(100);
      let area = 0;
      for (let i = 1; i < s.length; i++) {
        area += ((s[i][0] - s[i - 1][0]) * (s[i][1] + s[i - 1][1])) / 2;
        expect(Math.abs(s[i][1] - s[i - 1][1]) / (s[i][0] - s[i - 1][0]), p.id).toBeLessThanOrEqual(0.021);
      }
      expect(area / 100, p.id).toBeLessThanOrEqual(p.mode === 'day' ? 0.5 : 0.45);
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

describe('the solid colours', () => {
  const both = JSON.stringify({ phone: { day: 'cream', night: 'navy' }, wide: { day: 'cream', night: 'navy' } });

  it('are one per look, in the colours asked for, with no file and no credit', () => {
    expect(SOLIDS).toEqual([
      { id: 'cream', name: 'كريمي سادة', mode: 'day', colour: '#e9ecdd' },
      { id: 'navy', name: 'كحلي سادة', mode: 'night', colour: '#0b1226' },
    ]);
    for (const s of SOLIDS) expect(PHOTOS.map((p) => p.id)).not.toContain(s.id);
  });

  it('fit both screen sets, only in their own look, beside the photos already stored', () => {
    expect(parsePhotoChoice(both)).toEqual(JSON.parse(both));
    const mixed = { phone: { day: '22', night: 'navy' }, wide: { day: 'cream', night: '18' } };
    expect(parsePhotoChoice(JSON.stringify(mixed))).toEqual(mixed);
    expect(parsePhotoChoice('{"phone":{"day":"navy"},"wide":{"night":"cream"}}')).toEqual(NO_PHOTOS);
  });

  it('paint one flat colour: no image, gradient, ink or glass of their own', () => {
    const css = photoCss([]);
    for (const s of SOLIDS) {
      for (const set of ['phone', 'wide']) {
        const on = `body[data-theme="${s.mode}"][data-solid-${set}="${s.id}"]`;
        expect(css).toContain(`${on} .app-atmo{background:${s.colour}}`);
        expect(css).toContain(`${on}[data-route="/quran"]{background:${s.colour}}`);
        expect(css).toContain(`${on} .app-grain{display:none}`);
      }
    }
    expect(css).not.toMatch(/url\(|gradient|--glass|--tile|--th-ink|--th-accent|!important/);
    // the framework's 404 page writes black on <body>: at night the app's ink wins
    expect(css).toContain('[data-solid-phone="navy"]{--th-page:#0b1226;background:#0b1226;color:rgba(var(--t-ink),var(--flat,1))}');
  });

  it('are set before the first paint, with the bars in the same colour', () => {
    const at = new Date('2026-12-24T10:00:00Z').getTime();
    for (const s of SOLIDS) {
      for (const phone of [true, false]) {
        const got = boot({ 'sohba.theme': s.mode, 'sohba.photos': both }, at, phone);
        expect(got).toMatchObject({ 'data-solid-phone': s.id, 'data-solid-wide': s.id, bar: s.colour });
        expect(got).not.toHaveProperty('data-photo-phone');
        expect(got).not.toHaveProperty('data-photo-wide');
      }
    }
    expect(boot({ 'sohba.theme': 'classic', 'sohba.photos': both }, at)).not.toHaveProperty('data-solid-phone');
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
