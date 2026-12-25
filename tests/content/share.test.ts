import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '@/lib/adhkarData';
import { LARGER, SHARE, contrast, fitText, paginate, palette, parseColour, repeatLine, sharedText, wrapText } from '@/lib/shareImage';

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

  const one = (s: string) => s.length * 10;

  it('never starts a line with a lone stop or closing bracket: the word before it goes down too', () => {
    for (const mark of ['.', '))', '﴾', '»', '،', '؟', '. .', '".']) {
      const t = `كلمة أولى تانية ${mark}`;
      // room for the three words, not for the mark after them
      const lines = wrapText(t, one('كلمة أولى تانية'), one);
      expect(lines, mark).toEqual(['كلمة أولى', `تانية ${mark}`]);
      expect(lines.join(' ')).toBe(t);
    }
    // an opening bracket is free to start one
    expect(wrapText('كلمة أولى ﴿ تانية', one('كلمة أولى'), one)).toEqual(['كلمة أولى', '﴿ تانية']);
    // a doubled space before the stop, as some data has it
    expect(wrapText('أولى تانية  .', one('أولى تانية '), one)).toEqual(['أولى', 'تانية  .']);
  });

  it('keeps the stop with a word that fills the whole width', () => {
    const word = 'ابابابابابابا';
    for (const t of [`${word} .`, `ب ${word} . ج`]) {
      const lines = wrapText(t, one(word), one);
      expect(lines).toContain(`${word} .`);
      expect(lines.join(' ')).toBe(t);
    }
  });

  it('leaves no line of the data starting with such a mark', () => {
    for (const t of [...dhikr, ...hadiths.slice(0, 4000), longest(hadiths)]) {
      for (const line of wrapText(t, width, measure).slice(1)) expect(line).not.toMatch(/^[\p{Pe}\p{Pf}\p{Pd}\p{Po}]+( |$)/u);
    }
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

describe('the share picture: type size', () => {
  // a text of n letters, at about 0.4em a letter
  const at = (letters: number) => (size: number) => Array.from({ length: Math.ceil((letters * size * 0.4) / width) }, () => 'س');

  it('gives a short text the largest size that stays in one 1080x1350 picture', () => {
    expect(fitText(at(60), 2)).toMatchObject({ size: 64, lineHeight: 128, pages: [{ height: 1350 }] });
    const sizes = [60, 300, 420, 520, 650, 900].map((n) => fitText(at(n), 2)!.size);
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
    expect(sizes.some((s) => s > 44 && s < 64)).toBe(true);
    for (const n of [60, 300, 420, 520]) {
      const f = fitText(at(n), 2)!;
      if (f.size > SHARE.textSize) expect([LARGER.includes(f.size as 64), f.pages.length, f.pages[0].height]).toEqual([true, 1, 1350]);
    }
  });

  it('leaves a long text at 44px, grown or on several pictures', () => {
    expect(fitText(at(1700), 2)).toMatchObject({ size: 44, lineHeight: 88 });
    expect(fitText(at(1700), 2)!.pages[0].height).toBeGreaterThan(1350);
    expect(fitText(at(40000), 2)).toBeNull();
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
    expect(sharedText('نص', 'باب', 'صُحبة', 1)).toBe('نص\n\nباب\nصُحبة');
    expect(sharedText('نص', 'باب', 'صُحبة', 33)).toBe('نص\n\nالتكرار: ٣٣\nباب\nصُحبة');
  });

  it('names the repeat count only when it is over one', () => {
    expect([null, 0, 1].map(repeatLine)).toEqual([null, null, null]);
    expect(repeatLine(3)).toBe('التكرار: ٣');
  });
});
