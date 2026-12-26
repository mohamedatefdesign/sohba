// the one correction made to the source text: a vowel in «نَبِيِّنَا», decided by
// tifo on 2026-12-26. the file it came from still has the old one
import { describe, expect, it } from 'vitest';
import full from '@/data/adhkar-full.json';
import short from '@/data/adhkar.json';
import { CHAPTER_LIST } from '@/lib/adhkarChapters';
import { dhikrTexts } from '@/lib/dhikrData';
import { resolveDhikr } from '@/lib/mine/refs';
import { isFavorite, textHash, toggleFavorite, FAVORITES } from '@/lib/mine/schemas';

// written in code points: the order of the two marks decides what a search finds
const RIGHT = '\u0646\u064e\u0628\u0650\u064a\u0651\u0650\u0646\u064e\u0627';
const WRONG = '\u0646\u064e\u0628\u064e\u064a\u0651\u0650\u0646\u064e\u0627';

const item = full.categories[0].items[23];
const before = item.text.replace(RIGHT, WRONG);
const saved = { kind: 'dhikr' as const, slug: 'morning-evening', i: 23, h: textHash(before) };

describe('«نَبِيِّنَا»', () => {
  it('reads so in the chapter and in the sabha', () => {
    expect(CHAPTER_LIST[0].slug).toBe('morning-evening');
    expect(item.text).toContain(RIGHT);
    expect(dhikrTexts().text['0/23']).toContain(RIGHT);
  });

  it('has the old spelling nowhere in the data', () => {
    for (const data of [full, short]) expect(JSON.stringify(data)).not.toContain(WRONG);
  });

  it('keeps a favourite saved before the correction', () => {
    expect(saved.h).not.toBe(textHash(item.text));
    expect(resolveDhikr(full, saved)).toMatchObject({ i: 23, text: item.text });
    const kept = FAVORITES.parse({ items: [{ ...saved, at: 1 }] });
    expect(kept.items[0]).toMatchObject({ h: saved.h });
    const now = { ...saved, h: textHash(item.text) };
    expect(isFavorite(kept, now)).toBe(true);
    expect(toggleFavorite(kept, now, 2).items).toEqual([]);
  });
});
