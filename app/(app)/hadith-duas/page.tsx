import type { Metadata } from 'next';
import { HadithDuasPage } from '@/components/ContentClient';
import { hadithDuas } from '@/lib/duasData';

export const metadata: Metadata = { title: 'أدعية من الصحيحين' };

export default function Page() {
  return <HadithDuasPage duas={hadithDuas()} />;
}
