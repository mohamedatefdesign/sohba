import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '@/lib/adhkarData';
import { SHARE, contrast, paginate, palette, parseColour, sharedText, wrapText } from '@/lib/shareImage';

// 17px a letter is near what Amiri at 44px gives; marks take no room
const measure = (s: string) => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').length * 17;
const width = SHARE.width - SHARE.pad * 2;

const HADITH = fileURLToPath(new URL('../../public/data/hadith', import.meta.url));
const hadiths = readdirSync(HADITH, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) =>
  readdirSync(`${HADITH}/${d.name}`).filter((f) => f !== 'index.json').flatMap((f) =>
    (JSON.parse(readFileSync(`${HADITH}/${d.name}/${f}`, 'utf8')) as { t: string }[]).map((h) => h.t)));
const longest = (list: string[]) => list.reduce((a, b) => (b.length > a.length ? b : a));
const dhikr = CATEGORIES.flatMap((c) => c.items.map((i) => i.text));

describe('the share picture: the text', () => {
  it('is never changed: joining the lines gives every dhikr back', () => {
    for (const t of dhikr) expect(wrapText(t, width, measure).join(' ')).toBe(t);
  });

  it('gives the longest hadith back too, and keeps doubled spaces and line breaks', () => {
    for (const t of [longest(hadiths), 'أ  ب', ' أ ب ']) expect(wrapText(t, width, measure).join(' ')).toBe(t);
    expect(wrapText('أ ب\nج', width, measure)).toEqual(['أ ب', 'ج']);
  });

  it('cuts no word, even one wider than the line', () => {
    expect(wrapText('ابابابابابابا ب', 30, measure)).toEqual(['ابابابابابابا', 'ب']);
  });
});

describe('the share picture: pages', () => {
  const room = (note: number) => SHARE.pad * 2 + SHARE.gap + note * SHARE.noteLine;

  it('uses 1080x1350 for a short text and grows for a longer one', () => {
    expect(paginate(3, 2)).toEqual([{ from: 0, to: 3, height: 1350 }]);
    expect(paginate(20, 2)![0].height).toBe(room(2) + 20 * SHARE.textLine);
  });

  it('puts every line on exactly one image, none taller than the safe height, and stops after four', () => {
    let last = 0;
    for (let lines = 1; lines < 400; lines++) {
      const pages = paginate(lines, 2);
      if (!pages) continue;
      last = lines;
      expect(pages.length).toBeLessThanOrEqual(4);
      expect(pages[0].from).toBe(0);
      expect(pages.at(-1)!.to).toBe(lines);
      pages.forEach((p, i) => {
        expect(p.height).toBeLessThanOrEqual(SHARE.maxHeight);
        expect(room(2) + (p.to - p.from) * SHARE.textLine).toBeLessThanOrEqual(p.height);
        if (i) expect(p.from).toBe(pages[i - 1].to);
      });
    }
    expect(last).toBeGreaterThan(150);
    expect(paginate(last + 1, 2)).toBeNull();
  });

  // the longest hadith is not asserted here: whether it fits in four images is the
  // real face's doing. measured in Chromium and WebKit with Amiri it takes four
  it('draws the longest dhikr as one picture', () => {
    expect(paginate(wrapText(longest(dhikr), width, measure).length, 2)).toHaveLength(1);
  });
});

describe('the share picture: colours and plain text', () => {
  it('flattens a see-through ink onto the surface', () => {
    expect(palette('#000000', 'rgba(255, 255, 255, 0.8)')).toEqual({ bg: '#000000', ink: '#cccccc' });
  });

  it('falls back to black or white when the pair cannot be read, or cannot be understood', () => {
    expect(palette('#f9faf5', 'rgb(240, 240, 240)').ink).toBe('#000000');
    expect(palette(' #10172a', 'junk').ink).toBe('#ffffff');
    for (const [bg, ink] of [['#171b12', 'rgba(246, 240, 228, 0.96)'], ['#f9faf5', 'rgb(31, 36, 25)']]) {
      const p = palette(bg, ink);
      expect(contrast(parseColour(p.ink)!.rgb, parseColour(p.bg)!.rgb)).toBeGreaterThan(7);
    }
  });

  it('shares as text: the words, the source, the app', () => {
    expect(sharedText('نص', 'باب · حصن المسلم', 'صُحبة')).toBe('نص\n\nباب · حصن المسلم\nصُحبة');
  });
});
