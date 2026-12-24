import type { Metadata } from 'next';
import HadithClient from '@/components/HadithClient';

export const metadata: Metadata = { title: 'الحديث' };

export default function Page() {
  return <HadithClient />;
}
