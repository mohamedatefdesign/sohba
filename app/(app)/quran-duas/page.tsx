import type { Metadata } from 'next';
import { QuranDuasPage } from '@/components/ContentClient';
import { quranDuas } from '@/lib/duasData';

export const metadata: Metadata = { title: 'أدعية من القرآن' };

export default function Page() {
  return <QuranDuasPage duas={quranDuas()} />;
}
