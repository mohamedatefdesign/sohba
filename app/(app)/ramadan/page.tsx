import type { Metadata } from 'next';
import RamadanClient from '@/components/RamadanClient';

export const metadata: Metadata = { title: 'رمضان' };

export default function Page() {
  return <RamadanClient />;
}
