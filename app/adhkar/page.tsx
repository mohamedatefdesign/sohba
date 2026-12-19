import type { Metadata } from 'next';
import AdhkarClient from '@/components/AdhkarClient';

export const metadata: Metadata = { title: 'الأذكار' };

export default function Page() {
  return <AdhkarClient />;
}
