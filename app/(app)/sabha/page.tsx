import type { Metadata } from 'next';
import SabhaClient from '@/components/SabhaClient';
import { dhikrTexts } from '@/lib/dhikrData';

export const metadata: Metadata = { title: 'السبحة' };

export default function Page() {
  return <SabhaClient dhikr={dhikrTexts()} />;
}
