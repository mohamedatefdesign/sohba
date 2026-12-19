import type { Metadata } from 'next';
import QuranClient from '@/components/QuranClient';

export const metadata: Metadata = { title: 'القرآن' };

export default function Page() {
  return <QuranClient />;
}
