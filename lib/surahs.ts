import meta from '@/data/quran-meta.json';
import names from '@/data/surah-names.json';

export type Surah = { n: number; name: string; verses: number; meccan: boolean };

// one spelling for every surah, everywhere it appears: the header, the chips,
// the picker, the player bar and the reading position. the mushaf page data
// spells names in the Uthmani way (الْاِخْلَاصِ), which loses the hamza when
// the marks come off, so the names come from their own table instead.
const NAMES = names as Record<string, string>;

export const SURAHS: Surah[] = (meta.chapters as Surah[]).map((c) => ({
  ...c,
  name: NAMES[String(c.n)] ?? c.name.replace(/[\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim(),
}));

export const surahName = (n: number) => SURAHS.find((c) => c.n === n)?.name ?? '';
