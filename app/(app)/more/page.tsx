import type { Metadata } from 'next';
import MoreClient from '@/components/MoreClient';

export const metadata: Metadata = { title: 'كل الأقسام' };

export default function Page() {
  return <MoreClient />;
}
