import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAGE_COLOURS, PAGE_COLOUR_KEY, parsePageColour } from '@/lib/pageColour';
import { BOOT_SCRIPT } from '@/lib/themeBoot';

const css = readFileSync(new URL('../../app/pagecolour.css', import.meta.url), 'utf8');

function boot(stored: string | null) {
  const attrs: Record<string, string> = {};
  const document = {
    body: { setAttribute: (k: string, v: string) => { attrs[k] = v; }, classList: { add: () => {} } },
    head: { appendChild: () => {} },
    createElement: () => ({}),
  };
  const localStorage = { getItem: (k: string) => (k === PAGE_COLOUR_KEY ? stored : null) };
  new Function('document', 'localStorage', 'location', BOOT_SCRIPT)(document, localStorage, { pathname: '/sohba/quran/' });
  return attrs['data-mushaf'];
}

const vars = (id: string): Record<string, string> => {
  const rule = new RegExp(`^\\[data-mushaf='${id}'\\] \\{([^}]*)\\}`, 'm').exec(css)![1];
  return Object.fromEntries([...rule.matchAll(/--mp-(\w+): ([^;]+);/g)].map((m) => [m[1], m[2]]));
};
const lum = (hex: string) => [1, 3, 5]
  .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('page colour', () => {
  it('junk and nothing give the default', () => {
    for (const bad of [null, '', 'neon', 'Cream', '"grey"', '__proto__', 'constructor']) expect(parsePageColour(bad), String(bad)).toBe('original');
    for (const o of PAGE_COLOURS) expect(parsePageColour(o.id)).toBe(o.id);
  });

  it('is on the body before the first paint, and only when it is not the default', () => {
    for (const bad of [null, '', 'neon', 'original']) expect(boot(bad), String(bad)).toBeUndefined();
    for (const o of PAGE_COLOURS.slice(1)) expect(boot(o.id)).toBe(o.id);
  });

  it('text holds 7:1 and the page number and ring 4.5:1 on every paper', () => {
    for (const { id } of PAGE_COLOURS) {
      const v = vars(id);
      expect(ratio(v.paper, v.ink), id).toBeGreaterThanOrEqual(7);
      expect(ratio(v.paper, v.folio), id).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('no rule of the default reaches the page, and no filter reaches text', () => {
    // every rule that paints the sheet asks for data-mushaf on the body
    for (const m of css.matchAll(/^([^\n{]*\.pg-(?:sheet|surah|loading|stage)[^\n{]*)\{/gm)) expect(m[1]).toContain('body[data-mushaf]');
    const filtered = [...css.matchAll(/([^{}\n]+)\{[^{}]*?[\s;]filter:/g)].map((m) => m[1].trim());
    expect(filtered).toEqual([
      'body[data-mushaf] .pg-sheet .pg-frame',
      "body[data-mushaf][data-route='/quran'] .pg-surah::before",
      '.mp-swatch::before',
    ]);
  });
});
