import type { Metadata } from 'next';
import MyAdhkarClient from '@/components/mine/MyAdhkarClient';

export const metadata: Metadata = { title: 'أذكاري' };

export default function Page() {
  return <MyAdhkarClient />;
}
