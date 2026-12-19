import type { Metadata } from 'next';
import RadioClient from '@/components/RadioClient';

export const metadata: Metadata = { title: 'البث الحي' };

export default function Page() {
  return <RadioClient />;
}
