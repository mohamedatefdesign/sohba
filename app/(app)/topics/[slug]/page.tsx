import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TopicPage } from '@/components/ContentClient';
import { SOURCE, chapterBySlug } from '@/lib/adhkarData';
import { TOPICS, chaptersOf, topicBySlug } from '@/lib/topics';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return TOPICS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: topicBySlug((await params).slug)?.title };
}

export default async function Page({ params }: Props) {
  const topic = topicBySlug((await params).slug);
  if (!topic) notFound();
  const chapters = chaptersOf(topic).map((c) => ({ slug: c.slug, name: c.name, count: chapterBySlug(c.slug)!.items.length }));
  return <TopicPage title={topic.title} chapters={chapters} source={SOURCE} />;
}
