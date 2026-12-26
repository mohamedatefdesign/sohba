import { afterEach, describe, expect, it, vi } from 'vitest';
import { drawShare } from '@/components/drawShare';
import { APP } from '@/lib/config';
import { CATEGORIES } from '@/lib/adhkarData';
import { OWN_SOURCE_LINE, SHARE, sharedText, wrapText } from '@/lib/shareImage';

type Drawn = { text: string; font: string; maxWidth?: number };
const look = { family: 'test-serif', noteFamily: 'test-sans', bg: '#ffffff', ink: '#000000' };

// Exercise the real drawing pipeline without a browser or a real font. The fixed
// width keeps these assertions about content and pagination, not font metrics.
function canvasHarness() {
  const pictures: { drawn: Drawn[]; height: number }[] = [];
  const createElement = vi.fn(() => {
    const drawn: Drawn[] = [];
    const ctx = {
      font: '', direction: '', textAlign: '', textBaseline: '', fillStyle: '',
      measureText: (s: string) => ({ width: s.length * 22 }),
      fillRect: vi.fn(),
      fillText(text: string, _x: number, _y: number, maxWidth?: number) {
        drawn.push({ text, font: this.font, maxWidth });
      },
    };
    return {
      width: 0, height: 0, lang: '', dir: '',
      getContext: () => ctx,
      toBlob(done: (blob: Blob) => void) {
        pictures.push({ drawn, height: this.height });
        done(new Blob(['image'], { type: 'image/png' }));
      },
    };
  });
  vi.stubGlobal('document', { createElement, fonts: { load: vi.fn().mockResolvedValue([]) } });
  return pictures;
}

afterEach(() => vi.unstubAllGlobals());

describe('Phase 5 independent QA', () => {
  it('draws the complete short text at 64px and includes only the expected footer and repeat', async () => {
    const pictures = canvasHarness();
    const text = 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ';
    const result = await drawShare(text, OWN_SOURCE_LINE, look, 3);
    expect(result).toHaveLength(1);
    expect(pictures[0].height).toBe(1350);
    expect(pictures[0].drawn.map((d) => d.text)).toEqual([text, 'التكرار: ٣', OWN_SOURCE_LINE, APP.name]);
    expect(pictures[0].drawn[0]).toMatchObject({ font: '400 64px test-serif', maxWidth: SHARE.width - 2 * SHARE.pad });
    expect(sharedText(text, OWN_SOURCE_LINE, APP.name, 3)).toBe(`${text}\n\nالتكرار: ٣\n${OWN_SOURCE_LINE}\n${APP.name}`);
    expect(pictures[0].drawn.map((d) => d.text).join(' ')).not.toContain('حصن المسلم');
  });

  it('draws all long-text words once on numbered pictures and suppresses a repeat of one', async () => {
    const pictures = canvasHarness();
    const text = Array.from({ length: 600 }, (_, i) => `word${i}`).join(' ');
    const result = await drawShare(text, 'source', look, 1);
    expect(result).not.toBeNull();
    expect(pictures.length).toBeGreaterThan(1);
    expect(pictures.length).toBeLessThanOrEqual(4);
    const main = pictures.flatMap((p) => p.drawn.filter((d) => d.font === '400 44px test-serif').map((d) => d.text));
    expect(main.join(' ')).toBe(text);
    pictures.forEach((p, i) => {
      expect(p.height).toBeLessThanOrEqual(4096);
      expect(p.drawn.map((d) => d.text)).toContain(`${APP.name} · ${'٠١٢٣٤'[i + 1]} من ${'٠١٢٣٤'[pictures.length]}`);
      expect(p.drawn.map((d) => d.text).join(' ')).not.toContain('التكرار:');
    });
  });

  it('offers text rather than drawing a fifth picture', async () => {
    const pictures = canvasHarness();
    const text = Array.from({ length: 4000 }, (_, i) => `word${i}`).join(' ');
    expect(await drawShare(text, 'source', look)).toBeNull();
    expect(pictures).toHaveLength(0);
    expect(sharedText(text, 'source', APP.name)).toBe(`${text}\n\nsource\n${APP.name}`);
  });

  it('preserves every dhikr paragraph and its spaces through wrapping', () => {
    const measure = (s: string) => s.length * 17;
    for (const { items } of CATEGORIES) for (const { text } of items) {
      for (const paragraph of text.split('\n')) {
        const lines = wrapText(paragraph, SHARE.width - 2 * SHARE.pad, measure);
        expect(lines.join(' ')).toBe(paragraph);
        for (const line of lines.slice(1)) expect(line).not.toMatch(/^[\p{Pe}\p{Pf}\p{Pd}\p{Po}]+(?: |$)/u);
      }
    }
  });
});
