/* The share picture's layout, with no DOM: what goes on which image, and in
   which colours. The drawing itself is in components/drawShare.ts.

   The text is never changed: it is only broken at its own spaces, so joining the
   lines with a space gives the data back to the letter. */

export const SHARE = {
  width: 1080,
  minHeight: 1350,
  /** 1080x4096 is 4.4M pixels, well inside what iOS Safari will draw (16.7M) */
  maxHeight: 4096,
  maxPages: 4,
  pad: 84,
  textSize: 44,
  textLine: 88,
  noteSize: 30,
  noteLine: 52,
  /** between the text and the source under it */
  gap: 56,
} as const;

export type Measure = (s: string) => number;

/** punctuation and closing brackets standing alone, as the data sometimes has them */
const TRAILS = /^[\p{Pe}\p{Pf}\p{Pd}\p{Po}\u200e\u200f]+$/u;

/** breaks at spaces and at the text's own line breaks; a word is never cut, and
    a lone stop or closing bracket never starts a line: the word before it goes
    down with it. such a pair wider than the line is left to the drawing to fit */
export function wrapText(text: string, width: number, measure: Measure): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    // an empty word is a doubled space: it stays with the word before it
    const words: string[] = [];
    for (const w of paragraph.split(' ')) {
      if (words.length && (!w || TRAILS.test(w))) words[words.length - 1] += ` ${w}`;
      else words.push(w);
    }
    let line = words[0];
    for (const word of words.slice(1)) {
      const next = `${line} ${word}`;
      if (line && measure(next) > width) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line);
  }
  return lines;
}

export type Page = { from: number; to: number; height: number };

/** null: the text needs more images than we make, so it is offered as text */
export function paginate(lines: number, noteLines: number): Page[] | null {
  const foot = SHARE.gap + noteLines * SHARE.noteLine;
  const frame = SHARE.pad * 2 + foot;
  const room = Math.floor((SHARE.maxHeight - frame) / SHARE.textLine);
  const count = Math.max(1, Math.ceil(lines / room));
  if (count > SHARE.maxPages) return null;
  // spread evenly: the last image is not left with a line or two
  const each = Math.ceil(lines / count);
  return Array.from({ length: count }, (_, i) => {
    const from = i * each;
    const to = Math.min(lines, from + each);
    return { from, to, height: Math.max(SHARE.minHeight, frame + (to - from) * SHARE.textLine) };
  });
}

/** a short text is not left small in its frame: the largest of these that still
    fits the 1080x1350 picture. anything longer stays at textSize */
export const LARGER = [64, 58, 52, 48] as const;

export type Fit = { size: number; lineHeight: number; lines: string[]; pages: Page[] };

export function fitText(wrapAt: (size: number) => string[], noteLines: number): Fit | null {
  const frame = SHARE.pad * 2 + SHARE.gap + noteLines * SHARE.noteLine;
  for (const size of LARGER) {
    const lines = wrapAt(size);
    const lineHeight = size * 2;
    if (frame + lines.length * lineHeight <= SHARE.minHeight) return { size, lineHeight, lines, pages: [{ from: 0, to: lines.length, height: SHARE.minHeight }] };
  }
  const lines = wrapAt(SHARE.textSize);
  const pages = paginate(lines.length, noteLines);
  return pages && { size: SHARE.textSize, lineHeight: SHARE.textLine, lines, pages };
}

export type Rgb = [number, number, number];

/** '#rrggbb', 'rgb()' or 'rgba()', as computed styles give them */
export function parseColour(s: string): { rgb: Rgb; a: number } | null {
  const v = s.trim();
  const hex = /^#([0-9a-f]{6})$/i.exec(v);
  if (hex) return { rgb: [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)) as Rgb, a: 1 };
  const fn = /^rgba?\(([^)]+)\)$/i.exec(v);
  if (!fn) return null;
  const n = fn[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  if (n.length < 3 || n.some((x) => Number.isNaN(x))) return null;
  return { rgb: [n[0], n[1], n[2]], a: n[3] ?? 1 };
}

const luminance = ([r, g, b]: Rgb) => {
  const lin = (c: number) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const hexOf = (c: Rgb) => `#${c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;

/** the theme's reading surface and ink as two solid colours that can be read */
export function palette(surface: string, ink: string): { bg: string; ink: string } {
  const bg = parseColour(surface)?.rgb ?? [255, 255, 255];
  const front = parseColour(ink);
  const solid = front ? (front.rgb.map((c, i) => Math.round(c * front.a + bg[i] * (1 - front.a))) as Rgb) : null;
  if (solid && contrast(solid, bg) >= 4.5) return { bg: hexOf(bg), ink: hexOf(solid) };
  return { bg: hexOf(bg), ink: luminance(bg) > 0.18 ? '#000000' : '#ffffff' };
}

export const adhkarSourceLine = (chapter: string) => `${chapter} · حصن المسلم`;

/** the source line of words the user wrote themselves */
export const OWN_SOURCE_LINE = 'من كلامي';

/** from the data's own count, and only when it asks for more than once */
export const repeatLine = (count: number | null | undefined) =>
  count && count > 1 ? `التكرار: ${String(count).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])}` : null;

export const sharedText = (text: string, source: string, app: string, count?: number | null) =>
  [text, '', repeatLine(count), source, app].filter((x) => x !== null).join('\n');
