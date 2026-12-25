// the content sections are references only. every one has to resolve in the
// app's own data, and the pages have to print that data as it is.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { HadithDuasPage, QuranDuasPage, TopicPage, TopicsIndex } from '@/components/ContentClient';
import { Slot } from '@/components/Screen';
import { isRemembered, sectionOf } from '@/components/shellNav';
import { CHAPTER_LIST } from '@/lib/adhkarChapters';
import { CATEGORIES, SOURCE, chapterBySlug } from '@/lib/adhkarData';
import { hadithDuas, quranDuas } from '@/lib/duasData';
import { HADITH_DUAS } from '@/lib/hadithDuas';
import { hadithNumber } from '@/lib/hadithRef';
import { lendPos } from '@/lib/mushafVisit';
import { QURAN_DUAS } from '@/lib/quranDuas';
import { QURAN_POS_KEY } from '@/lib/quranPos';
import { SURAHS } from '@/lib/surahs';
import { TOPICS, TOPIC_GROUPS, chaptersOf, findTopics } from '@/lib/topics';

vi.mock('next/navigation', () => ({ usePathname: () => '/topics', useRouter: () => ({ push: () => {} }) }));

const src = (file: string) => readFileSync(fileURLToPath(new URL(`../../${file}`, import.meta.url)), 'utf8');
const escaped = (s: string) => renderToStaticMarkup(<>{s}</>);
const shown = (page: ReactElement, slot: 'desk' | 'mobile') => renderToStaticMarkup(<Slot.Provider value={slot}>{page}</Slot.Provider>);

describe('topics', () => {
  it('name only chapters that exist, once each, under a known group', () => {
    const slugs = CHAPTER_LIST.map((c) => c.slug);
    expect(new Set(TOPICS.map((t) => t.slug)).size).toBe(TOPICS.length);
    for (const t of TOPICS) {
      expect(t.chapters.length, t.slug).toBeGreaterThan(0);
      expect(new Set(t.chapters).size, t.slug).toBe(t.chapters.length);
      for (const c of t.chapters) expect(slugs, `${t.slug}: ${c}`).toContain(c);
      expect(chaptersOf(t).map((c) => c.slug)).toEqual(t.chapters);
      expect(TOPIC_GROUPS.map((g) => g.id)).toContain(t.group);
    }
    for (const g of TOPIC_GROUPS) expect(TOPICS.some((t) => t.group === g.id), g.id).toBe(true);
  });

  it('copy no dhikr into the mapping', () => {
    const file = src('lib/topics.ts');
    for (const c of CATEGORIES) for (const it of c.items) {
      const piece = it.text.replace(/^[\s()«»﴿﴾[\]]+/, '').slice(0, 24);
      if (piece.length === 24) expect(file).not.toContain(piece);
    }
  });

  it('are found by name and by the words people type', () => {
    for (const t of TOPICS) expect(findTopics(t.title).map((x) => x.slug), t.slug).toContain(t.slug);
    expect(findTopics('السفر').map((t) => t.slug)).toEqual(['travel']);
    expect(findTopics('العزاء').map((t) => t.slug)).toEqual(['deceased']);
    expect(findTopics('  ')).toEqual([]);
  });

  it('belong to one screen in the shell, whose place is kept', () => {
    for (const p of ['/topics', '/topics/travel', '/quran-duas', '/hadith-duas']) expect(sectionOf(p)).toBe('/topics');
    expect(isRemembered('/topics')).toBe(true);
    expect(isRemembered('/quran-duas')).toBe(true);
  });

  it('print every chapter of a topic with its address', () => {
    const t = TOPICS.find((x) => x.slug === 'travel')!;
    const chapters = chaptersOf(t).map((c) => ({ slug: c.slug, name: c.name, count: chapterBySlug(c.slug)!.items.length }));
    for (const slot of ['desk', 'mobile'] as const) {
      const html = shown(<TopicPage title={t.title} chapters={chapters} source={SOURCE} />, slot);
      for (const c of chapters) expect(html).toContain(`href="/adhkar/${c.slug}"`);
      expect(html).toContain('حصن المسلم');
      const index = shown(<TopicsIndex />, slot);
      for (const x of TOPICS) expect(index).toContain(`href="/topics/${x.slug}"`);
    }
  });
});

describe('duas from the Quran', () => {
  it('are the 48 places of the book, each a whole range of real ayahs', () => {
    expect(QURAN_DUAS.map((d) => d.k)).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    for (const d of QURAN_DUAS) {
      const s = SURAHS.find((x) => x.n === d.surah)!;
      expect(d.from >= 1 && d.from <= d.to && d.to <= s.verses, `${d.surah}:${d.from}-${d.to}`).toBe(true);
    }
  });

  it('show the app’s own text, uncut, with a way into the mushaf', () => {
    const duas = quranDuas();
    for (const [i, d] of duas.entries()) {
      const { verses } = JSON.parse(src(`public/quran/${d.surah}.json`)) as { verses: string[] };
      expect(d.ayahs.map((a) => a.text)).toEqual(verses.slice(QURAN_DUAS[i].from - 1, QURAN_DUAS[i].to));
    }
    for (const slot of ['desk', 'mobile'] as const) {
      const html = shown(<QuranDuasPage duas={duas} />, slot);
      for (const d of duas) for (const a of d.ayahs) expect(html).toContain(escaped(a.text));
      expect(html.match(/href="\/quran"/g)).toHaveLength(48);
      expect(html).toContain('الدعاء من الكتاب والسنة');
    }
  });
});

describe('duas from the two Sahihs', () => {
  it('holds ten, with Muslim 214 out until a reviewer answers', () => {
    expect(HADITH_DUAS).toHaveLength(10);
    expect(HADITH_DUAS.some((h) => h.slug === 'muslim' && h.ref === '214')).toBe(false);
  });

  it('point at hadiths the app holds, under a number that was checked', () => {
    expect(new Set(HADITH_DUAS.map((h) => `${h.slug}${h.n}`)).size).toBe(HADITH_DUAS.length);
    for (const h of HADITH_DUAS) {
      const label = hadithNumber(h.slug, h.n);
      // where the app has verified this row itself, the two must agree
      if (label.sunnah) expect(label.label, `${h.slug} ${h.n}`).toBe(/[a-z]/.test(h.ref) ? h.ref : escaped(h.ref).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]));
    }
    // the app numbers its own edition, but in the same order as the reference
    const muslim = HADITH_DUAS.filter((h) => h.slug === 'muslim').sort((a, b) => a.n - b.n).map((h) => parseInt(h.ref, 10));
    expect(muslim).toEqual([...muslim].sort((a, b) => a - b));
  });

  it('show each hadith whole, with its collection and number', () => {
    const duas = hadithDuas();
    expect(duas).toHaveLength(HADITH_DUAS.length);
    for (const slot of ['desk', 'mobile'] as const) {
      const html = shown(<HadithDuasPage duas={duas} />, slot);
      for (const d of duas) {
        expect(html).toContain(escaped(d.text));
        expect(html).toContain(d.book);
      }
    }
  });
});

describe('opening a place in the mushaf', () => {
  const store = (start: string | null) => {
    let v = start;
    return { getItem: (_: string) => v, setItem: (_: string, x: string) => { v = x; }, removeItem: () => { v = null; } };
  };

  it('lends the reading place and gives it back', () => {
    const own = JSON.stringify({ surah: 18, ayah: 40 });
    const s = store(own);
    const back = lendPos(s, 2, 201);
    expect(JSON.parse(s.getItem(QURAN_POS_KEY)!)).toEqual({ surah: 2, ayah: 201 });
    back();
    expect(s.getItem(QURAN_POS_KEY)).toBe(own);
  });

  it('leaves nothing behind where there was no place', () => {
    const s = store(null);
    lendPos(s, 2, 201)();
    expect(s.getItem(QURAN_POS_KEY)).toBeNull();
  });

  it('keeps an ayah the reader marked during the visit', () => {
    const s = store(null);
    const back = lendPos(s, 2, 201);
    s.setItem(QURAN_POS_KEY, '{"surah":3,"ayah":8}');
    back();
    expect(s.getItem(QURAN_POS_KEY)).toBe('{"surah":3,"ayah":8}');
  });

  it('does nothing when storage throws', () => {
    const broken = { getItem: () => { throw new Error('no'); }, setItem: () => {}, removeItem: () => {} };
    expect(() => lendPos(broken, 1, 1)()).not.toThrow();
  });
});
