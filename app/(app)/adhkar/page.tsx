import type { Metadata } from 'next';
import AdhkarClient from '@/components/AdhkarClient';
import { CATEGORIES, SOURCE } from '@/lib/adhkarData';

export const metadata: Metadata = { title: 'الأذكار' };

export default function Page() {
  return <AdhkarClient counts={CATEGORIES.map((c) => c.items.length)} source={SOURCE} />;
}
