import type { Metadata } from 'next';
import ListenClient from '@/components/ListenClient';

export const metadata: Metadata = { title: 'استماع' };

export default function Page() {
  return <ListenClient />;
}
