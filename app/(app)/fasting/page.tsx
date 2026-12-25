import type { Metadata } from 'next';
import FastingClient from '@/components/calc/FastingClient';

export const metadata: Metadata = { title: 'الصيام' };

export default function Page() {
  return <FastingClient />;
}
