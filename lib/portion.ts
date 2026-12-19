import meta from '@/data/quran-meta.json';
import adhkarData from '@/data/adhkar.json';
import type { Plan } from './wird';

export const CHAPTERS = (meta.chapters as { n: number; name: string; verses: number }[]).map((c) => ({
  ...c,
  name: c.name.replace(/[\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim(),
}));
const JUZS = meta.juzs as unknown as Record<string, { count: number; pages: [number, number]; parts: { chapter: number; from: number; to: number }[] }>;

export const surahName = (n: number) => CHAPTERS.find((c) => c.n === n)?.name ?? '';

export type Chunk = { key: number; label: string; sub: string };

const PAGES_PER_CHUNK = 4;

export type Portion = {
  kind: 'juz' | 'verses';
  title: string;
  sub: string;
  chunks: Chunk[];
};

/** Today's Quran portion: a whole juz for a khatma, twenty verses for the fixed plan. */
export function quranPortion(plan: Plan, index: number): Portion {
  if (plan === 'khatma') {
    const juzNo = (index % 30) + 1;
    const juz = JUZS[String(juzNo)];
    const [from, to] = juz.pages;
    const first = juz.parts[0];
    const chunks: Chunk[] = [];
    let page = from;
    let i = 0;
    while (page <= to) {
      const end = Math.min(to, page + PAGES_PER_CHUNK - 1);
      chunks.push({ key: i++, label: end === page ? `صفحة ${page}` : `صفحة ${page}–${end}`, sub: `${end - page + 1} صفحات` });
      page = end + 1;
    }
    return {
      kind: 'juz',
      title: `الجزء ${juzNo}`,
      sub: `${juz.count} آية · ${to - from + 1} صفحة · من سورة ${surahName(first.chapter)}`,
      chunks,
    };
  }

  // fixed plan: twenty verses a day, walking the whole Quran from the first page
  const total = CHAPTERS.reduce((n, c) => n + c.verses, 0);
  let cursor = (index * 20) % total;
  const chunks: Chunk[] = [];
  let taken = 0;
  let chunkIndex = 0;
  while (taken < 20) {
    const size = Math.min(4, 20 - taken);
    const start = locate(cursor);
    const end = locate(cursor + size - 1);
    chunks.push({
      key: chunkIndex++,
      label: start.chapter === end.chapter ? `${surahName(start.chapter)} ${start.verse}–${end.verse}` : `${surahName(start.chapter)} ${start.verse} – ${surahName(end.chapter)} ${end.verse}`,
      sub: `${size} آيات`,
    });
    cursor = (cursor + size) % total;
    taken += size;
  }
  const first = locate((index * 20) % total);
  const last = locate(((index * 20) % total) + 19);
  return {
    kind: 'verses',
    title: `ورد ${first.chapter === last.chapter ? surahName(first.chapter) : `${surahName(first.chapter)} – ${surahName(last.chapter)}`}`,
    sub: `20 آية · من ${surahName(first.chapter)} ${first.verse}`,
    chunks,
  };
}

function locate(offset: number) {
  let left = offset;
  for (const c of CHAPTERS) {
    if (left < c.verses) return { chapter: c.n, verse: left + 1 };
    left -= c.verses;
  }
  return { chapter: 1, verse: 1 };
}

export const ADHKAR = (adhkarData.categories as Record<string, { text: string; count: number }[]>)['أذكار الصباح والمساء'];
export const ADHKAR_TOTAL = ADHKAR.length;
export const TASBIH_TARGET = 100;
export const TASBIH_TEXT = 'سبحان الله وبحمده';
