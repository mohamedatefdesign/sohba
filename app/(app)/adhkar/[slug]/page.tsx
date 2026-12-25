import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AdhkarChapter from '@/components/AdhkarChapter';
import { CHAPTER_LIST } from '@/lib/adhkarChapters';
import { SOURCE, chapterBySlug } from '@/lib/adhkarData';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return CHAPTER_LIST.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: chapterBySlug((await params).slug)?.name };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const chapter = chapterBySlug(slug);
  if (!chapter) notFound();
  // this chapter only: the page does not carry the rest of the file
  return <AdhkarChapter slug={slug} chapter={chapter} source={SOURCE} />;
}
