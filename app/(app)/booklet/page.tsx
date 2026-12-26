import type { Metadata } from 'next';
import BookletClient from '@/components/BookletClient';
import { CHAPTER_LIST } from '@/lib/adhkarChapters';
import { CATEGORIES, SOURCE } from '@/lib/adhkarData';

export const metadata: Metadata = { title: 'كتيّب الأذكار' };

// every chapter's text comes with this page, so it works offline once opened.
// the sound addresses are left out: paper has no use for them
export default function Page() {
  const chapters = CHAPTER_LIST.map((c, i) => ({ slug: c.slug, name: c.name, items: CATEGORIES[i].items.map(({ text, count }) => ({ text, count })) }));
  return <BookletClient chapters={chapters} source={SOURCE} />;
}
