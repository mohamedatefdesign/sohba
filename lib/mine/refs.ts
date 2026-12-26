// a saved reference against the data as it is now. the text is found by its
// position, then by its hash if the list moved; otherwise it is gone.
import { CHAPTER_LIST } from '@/lib/adhkarChapters';
import { currentHash, textHash } from './schemas';

export type AdhkarFile = { categories: { name: string; items: { text: string }[] }[] };
export type HadithRow = { n: number; t: string };

export function resolveDhikr(file: AdhkarFile, ref: { slug: string; i: number; h: string }) {
  const at = CHAPTER_LIST.findIndex((c) => c.slug === ref.slug);
  const chapter = file.categories[at];
  if (!chapter) return null;
  let i = ref.i;
  const h = currentHash(ref.h);
  if (!chapter.items[i] || textHash(chapter.items[i].text) !== h) i = chapter.items.findIndex((x) => textHash(x.text) === h);
  return i < 0 ? null : { chapter: chapter.name, i, text: chapter.items[i].text };
}

export function resolveHadith(rows: HadithRow[], ref: { n: number; h: string }): HadithRow | null {
  const is = (r: HadithRow) => typeof r?.t === 'string' && textHash(r.t) === ref.h;
  return rows.find((r) => r?.n === ref.n && is(r)) ?? rows.find(is) ?? null;
}
