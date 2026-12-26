// for the server page and the tests only: adhkarData carries the whole file
import { CATEGORIES } from './adhkarData';
import data from '@/data/adhkar-full.json';
import { PIECES } from './dhikr';

export type DhikrTexts = { source: string; text: Record<string, string> };

export const dhikrTexts = (): DhikrTexts => ({
  // the book's name, as the file gives it after its address
  source: (data as { source: string }).source.split(' — ')[1],
  text: Object.fromEntries(PIECES.map((p) => [p.id, CATEGORIES[p.cat].items[p.item].text.slice(p.from, p.to)])),
});
