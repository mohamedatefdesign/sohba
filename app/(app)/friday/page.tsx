import type { Metadata } from 'next';
import FridayClient from '@/components/FridayClient';

export const metadata: Metadata = { title: 'يوم الجمعة' };

export default function Page() {
  return <FridayClient />;
}
