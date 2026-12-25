// which surface text sits on. the computed values in every theme are checked in a
// browser by scripts/bare-scan.mjs; this keeps the stylesheets from drifting back
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PHOTOS } from '@/lib/photos';

const css = (name: string) => readFileSync(fileURLToPath(new URL(`../../app/${name}`, import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const sheets = ['app.css', 'design.css', 'responsive.css', 'theme.css', 'shell.css'].map(css);

/** every innermost rule: its selectors and its declarations */
const rules = sheets.flatMap((s) => [...s.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.trim(), body })));
const naming = (cls: string) => rules.filter((r) => new RegExp(`\\${cls}(?![\\w-])`).test(r.sel));

describe('the week table', () => {
  it('is in the glass card lists, with its fallback where blur is missing', () => {
    const glass = naming('.mob-week').filter((r) => r.sel.includes('.mob-row,'));
    expect(glass.some((r) => /backdrop-filter:\s*blur\(var\(--glass-blur\)\)/.test(r.body))).toBe(true);
    expect(glass.some((r) => /background-color:\s*#1b2018/.test(r.body))).toBe(true);
    expect(glass.some((r) => r.sel.startsWith('body[data-theme="day"]'))).toBe(true);
  });
});

describe('long reading text', () => {
  const card = naming('.adhkar-card');

  it('sits on the solid surface, set by every rule that paints it', () => {
    const painted = card.flatMap((r) => [...r.body.matchAll(/(?:^|[;\s])background(?:-color)?:\s*([^;]+)/g)].map((m) => m[1].trim()));
    expect(painted.length).toBeGreaterThan(0);
    for (const value of painted) expect(value).toBe('var(--read-surface)');
  });

  it('has nothing on it that iOS has to composite', () => {
    for (const r of card) expect(r.body, r.sel).not.toMatch(/(?:backdrop-filter|filter|will-change|mix-blend-mode)\s*:/);
  });

  it('has an opaque surface colour in classic, day, night and every photo', () => {
    const own = [...css('app.css').matchAll(/--read-surface:\s*([^;]+);/g)].map((m) => m[1].trim());
    expect(own).toHaveLength(3);
    for (const colour of [...own, ...PHOTOS.map((p) => p.reading)]) expect(colour).toMatch(/^#[0-9a-f]{6}$/i);
  });
});
