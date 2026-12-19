import type { Metadata } from 'next';
import WirdClient from '@/components/WirdClient';

export const metadata: Metadata = { title: 'الورد' };

export default function Page() {
  return <WirdClient />;
}
