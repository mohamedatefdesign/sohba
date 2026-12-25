import type { Metadata } from 'next';
import MyDuasClient from '@/components/mine/MyDuasClient';

// the title stays this one on every level: no name ever reaches it
export const metadata: Metadata = { title: 'أدعيتي' };

export default function Page() {
  return <MyDuasClient />;
}
