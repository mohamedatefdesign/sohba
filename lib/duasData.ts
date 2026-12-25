// the texts behind the two reference lists, read from the app's own files while
// the pages are built. server only.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HADITH_DUAS } from './hadithDuas';
import { hadithNumber } from './hadithRef';
import { QURAN_DUAS } from './quranDuas';
import { surahName } from './surahs';

const read = <T,>(...path: string[]) => JSON.parse(readFileSync(join(process.cwd(), 'public', ...path), 'utf8')) as T;

export type QuranDua = { k: number; surah: number; name: string; from: number; ayahs: { n: number; text: string }[] };

export function quranDuas(): QuranDua[] {
  return QURAN_DUAS.map(({ k, surah, from, to }) => {
    const { verses } = read<{ verses: string[] }>('quran', `${surah}.json`);
    const ayahs = Array.from({ length: to - from + 1 }, (_, i) => ({ n: from + i, text: verses[from + i - 1] }));
    if (ayahs.some((a) => !a.text)) throw new Error(`no such ayah: ${surah}:${from}-${to}`);
    return { k, surah, name: surahName(surah), from, ayahs };
  });
}

const BOOKS = { bukhari: 'صحيح البخاري', muslim: 'صحيح مسلم' };

export type HadithText = { k: number; book: string; ref: string; /** the app's own running number, where it differs */ own: string | null; text: string };

export function hadithDuas(): HadithText[] {
  return HADITH_DUAS.map(({ k, slug, chapter, n, ref }) => {
    const row = read<{ n: number; t: string }[]>('data', 'hadith', slug, `${chapter}.json`).find((h) => h.n === n);
    if (!row) throw new Error(`no such hadith: ${slug} ${n}`);
    const label = hadithNumber(slug, n);
    return { k, book: BOOKS[slug], ref, own: label.sunnah ? null : label.label, text: row.t };
  });
}
