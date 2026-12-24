import type { Metadata } from 'next';
import SabhaClient from '@/components/SabhaClient';

export const metadata: Metadata = { title: 'السبحة' };

export default function Page() {
  return <SabhaClient />;
}
