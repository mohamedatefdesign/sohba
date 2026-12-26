import type { Metadata } from 'next';
import NightClient from '@/components/calc/NightClient';

export const metadata: Metadata = { title: 'الليل' };

export default function Page() {
  return <NightClient />;
}
