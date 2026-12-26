import type { Metadata } from 'next';
import QiblaClient from '@/components/calc/QiblaClient';

export const metadata: Metadata = { title: 'القبلة' };

export default function Page() {
  return <QiblaClient />;
}
