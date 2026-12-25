import { describe, expect, it } from 'vitest';
import data from '@/data/adhkar-full.json';
import { CHAPTER_GROUPS, CHAPTER_LIST } from '@/lib/adhkarChapters';
import { CATEGORIES, chapterBySlug } from '@/lib/adhkarData';
import { fold, matches } from '@/lib/search';

describe('adhkar chapter addresses', () => {
  it('follows the order and the names of the data, all 132', () => {
    expect(CHAPTER_LIST.map((c) => c.name)).toEqual(data.categories.map((c) => c.name));
    expect(CHAPTER_LIST).toHaveLength(132);
  });

  it('has short, ascii, unique slugs that never change under a shared link', () => {
    for (const c of CHAPTER_LIST) expect(c.slug).toMatch(/^[a-z]+(-[a-z]+)*$/);
    for (const c of CHAPTER_LIST) expect(c.slug.length, c.slug).toBeLessThanOrEqual(32);
    expect(new Set(CHAPTER_LIST.map((c) => c.slug)).size).toBe(132);
    // a change here breaks links people have shared
    expect([0, 1, 2, 26, 131].map((i) => CHAPTER_LIST[i].slug)).toEqual(['morning-evening', 'sleep', 'waking', 'after-salah', 'manners']);
  });

  it('puts every chapter in exactly one group, and leaves no group empty', () => {
    const ids = CHAPTER_GROUPS.map((g) => g.id) as string[];
    for (const c of CHAPTER_LIST) expect(ids.filter((id) => id === c.group), c.slug).toHaveLength(1);
    for (const id of ids) expect(CHAPTER_LIST.some((c) => c.group === id), id).toBe(true);
    expect(ids.reduce((n, id) => n + CHAPTER_LIST.filter((c) => c.group === id).length, 0)).toBe(132);
  });

  it('gives a slug its own chapter, verbatim', () => {
    for (let i = 0; i < CHAPTER_LIST.length; i++) expect(chapterBySlug(CHAPTER_LIST[i].slug)).toBe(CATEGORIES[i]);
    expect(chapterBySlug('nothing')).toBeNull();
    expect(chapterBySlug('constructor')).toBeNull();
  });
});

describe('arabic search', () => {
  it('ignores diacritics, hamza, ta marbuta and alef forms', () => {
    expect(fold('الدُّعاءُ عِنْدَ')).toBe('الدعا عند');
    expect(fold('أإآٱ ة ى ؤ ئ')).toBe('اااا ه ي و ي');
    expect(matches('اذكار الصباح', 'أذكار الصباح والمساء')).toBe(true);
    expect(matches('الاذان', 'أذكار الآذان')).toBe(true);
    expect(matches('لبس الثوب', 'دعاء ُلبْس الثوب')).toBe(true);
    expect(matches('تهنئه', 'ﺗﻬنئة المولود له وجوابه')).toBe(true);
    expect(matches('المجلس', 'كفارة اﻟﻤﺠلس')).toBe(true);
    expect(matches('سجده', 'دعاء سجود التلاوة')).toBe(false);
  });

  it('asks for every word, and finds nothing for an empty query', () => {
    expect(matches('دعاء السفر', 'دعاء السفر')).toBe(true);
    expect(matches('دعاء القمر', 'دعاء السفر')).toBe(false);
    for (const q of ['', '   ', 'ً', '()']) expect(matches(q, 'دعاء السفر')).toBe(false);
  });
});
