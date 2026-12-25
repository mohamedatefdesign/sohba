import type { Metadata } from 'next';
import DatesClient from '@/components/calc/DatesClient';

export const metadata: Metadata = { title: 'تحويل التاريخ' };

export default function Page() {
  return <DatesClient />;
}
