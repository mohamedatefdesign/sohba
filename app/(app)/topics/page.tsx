import type { Metadata } from 'next';
import { TopicsIndex } from '@/components/ContentClient';

export const metadata: Metadata = { title: 'أدعية وأذكار حسب الموضوع' };

export default function Page() {
  return <TopicsIndex />;
}
