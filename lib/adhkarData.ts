// the whole adhkar file. for the server pages and the tests only: a client
// component that imports this ships all of it to the browser.
import data from '@/data/adhkar-full.json';
import { CHAPTER_LIST } from './adhkarChapters';

export type Dhikr = { text: string; count: number | null; audio?: string };
export type ChapterData = { name: string; items: Dhikr[] };

const FILE = data as unknown as { source: string; categories: ChapterData[] };

export const CATEGORIES = FILE.categories;
export const SOURCE = FILE.source.split(' — ')[0];
export const ITEM_TOTAL = CATEGORIES.reduce((n, c) => n + c.items.length, 0);

/** the chapter a slug stands for, or null */
export function chapterBySlug(slug: string): ChapterData | null {
  const at = CHAPTER_LIST.findIndex((c) => c.slug === slug);
  return at < 0 ? null : CATEGORIES[at];
}
