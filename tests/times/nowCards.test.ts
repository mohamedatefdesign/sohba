import { describe, expect, it } from 'vitest';
import { nowCards, type NowInput } from '@/lib/nowCards';
import { parsePos } from '@/lib/quranPos';

// a December day in Cairo, to the nearest minutes
const times = { fajr: 315, dhuhr: 712, asr: 871, maghrib: 1023, isha: 1105 };
const at = (hhmm: string, over: Partial<NowInput> = {}) => {
  const [h, m] = hhmm.split(':').map(Number);
  return nowCards({ minute: h * 60 + m, weekday: 4, times, lastIsha: 1105, wirdDone: true, ...over }).map((c) => c.id);
};

describe('now cards', () => {
  it('follows the prayer times, each window opening on its first minute', () => {
    expect(at('5:14')).toEqual(['sleep']);
    expect(at('5:15')).toEqual(['morning']);
    expect(at('11:51')).toEqual(['morning']);
    expect(at('11:52')).toEqual([]);
    expect(at('14:30')).toEqual([]);
    expect(at('14:31')).toEqual(['evening']);
    expect(at('17:02')).toEqual(['evening']);
    expect(at('17:03')).toEqual([]);
    expect(at('18:24')).toEqual([]);
    expect(at('18:25')).toEqual(['sleep']);
    expect(at('23:59')).toEqual(['sleep']);
    expect(at('0:00')).toEqual(['sleep']);
  });

  it('opens the same chapter in the morning and the evening, and the sleep one at night', () => {
    const href = (hhmm: string) => nowCards({ minute: Number(hhmm) * 60, weekday: 1, times, lastIsha: 1105, wirdDone: true })[0]?.href;
    expect(href('7')).toBe('/adhkar/morning-evening');
    expect(href('16')).toBe('/adhkar/morning-evening');
    expect(href('22')).toBe('/adhkar/sleep');
  });

  it('waits for an isha that falls after midnight', () => {
    const north = { times: { ...times, isha: 1470 }, lastIsha: 1470 };
    expect(at('0:10', north)).toEqual([]);
    expect(at('0:30', north)).toEqual(['sleep']);
    expect(at('23:50', north)).toEqual([]);
  });

  it('adds friday and an unfinished wird, two cards at most', () => {
    expect(at('12:30', { weekday: 5 })).toEqual(['friday']);
    expect(at('12:30', { wirdDone: false })).toEqual(['wird']);
    expect(at('12:30', { weekday: 5, wirdDone: false })).toEqual(['friday', 'wird']);
    expect(at('8:00', { weekday: 5, wirdDone: false })).toEqual(['morning', 'friday']);
    expect(at('8:00', { wirdDone: false })).toEqual(['morning', 'wird']);
  });
});

describe('the place in the mushaf', () => {
  it('takes a real ayah and nothing else', () => {
    expect(parsePos('{"surah":2,"ayah":255}')).toMatchObject({ surah: 2, ayah: 255, name: expect.any(String) });
    for (const junk of [null, '', '{', 'null', '5', '{"surah":2}', '{"surah":2,"ayah":287}', '{"surah":2,"ayah":0}', '{"surah":2,"ayah":1.5}', '{"surah":115,"ayah":1}', '{"surah":"2","ayah":1}', '{"surah":2,"ayah":"5"}']) {
      expect(parsePos(junk), String(junk)).toBeNull();
    }
  });
});
