// where a page sits: its surah and juz, what is left of each, and the numbers a
// reader types. pure, so it can be tested
import meta from '@/data/quran-meta.json';
import pageIndex from '@/data/mushaf-pages.json';
import { SURAHS } from './surahs';

export const PAGES = 604;
const AYAH = pageIndex.ayah as Record<string, number>;
const JUZS = meta.juzs as unknown as Record<string, { parts: { chapter: number; from: number; to: number }[] }>;

export const pageOfAyah = (s: number, a: number) => AYAH[`${s}:${a}`] ?? 1;

const FIRST: Record<number, { s: number; a: number }> = {};
const ON: Record<number, { s: number; a: number }[]> = {};
for (const k of Object.keys(AYAH)) {
  const [s, a] = k.split(':').map(Number);
  (ON[AYAH[k]] ??= []).push({ s, a });
}
for (const p of Object.keys(ON)) {
  ON[Number(p)].sort((x, y) => x.s - y.s || x.a - y.a);
  FIRST[Number(p)] = ON[Number(p)][0];
}

/** every ayah on a page, in reading order */
export const ayahsOn = (page: number) => ON[page] ?? [];
export const firstOn = (page: number) => FIRST[page] ?? { s: 1, a: 1 };

export function juzOfAyah(surah: number, ayah: number) {
  for (const [j, data] of Object.entries(JUZS)) {
    if (data.parts.some((p) => p.chapter === surah && ayah >= p.from && ayah <= p.to)) return Number(j);
  }
  return 1;
}

/** the juz of the ayah a page opens with */
export const juzOfPage = (page: number) => juzOfAyah(firstOn(page).s, firstOn(page).a);

export const JUZ_LIST = Array.from({ length: 30 }, (_, i) => {
  const parts = JUZS[String(i + 1)].parts;
  const head = parts[0];
  const tail = parts[parts.length - 1];
  return { juz: i + 1, page: pageOfAyah(head.chapter, head.from), last: pageOfAyah(tail.chapter, tail.to) };
});

/** counts only: the page, how far through, and the pages after this one */
export function progress(page: number, surah: number) {
  const s = SURAHS.find((x) => x.n === surah);
  // a surah that is not on this page cannot be what the page is counted against
  const n = s && ayahsOn(page).some((x) => x.s === s.n) ? s : SURAHS.find((x) => x.n === firstOn(page).s)!;
  const juz = juzOfPage(page);
  return {
    page,
    percent: Math.floor((page * 100) / PAGES),
    juz,
    juzLeft: Math.max(0, JUZ_LIST[juz - 1].last - page),
    surah: n.n,
    surahName: n.name,
    surahLeft: Math.max(0, pageOfAyah(n.n, n.verses) - page),
  };
}

/** Latin, Arabic-Indic and Persian digits; anything else is not a page */
export function parsePageNumber(text: string): number | null {
  const t = text
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
  if (!/^\d{1,4}$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= PAGES ? n : null;
}
