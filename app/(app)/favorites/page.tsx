import type { Metadata } from 'next';
import FavoritesClient from '@/components/mine/FavoritesClient';

export const metadata: Metadata = { title: 'المفضلة' };

export default function Page() {
  return <FavoritesClient />;
}
