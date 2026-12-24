import type { Metadata } from 'next';
import SourcesClient from '@/components/SourcesClient';

export const metadata: Metadata = { title: 'مصادر دينية' };

export default function Page() {
  return <SourcesClient />;
}
