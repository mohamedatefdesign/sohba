import type { Metadata } from 'next';
import TimesClient from '@/components/TimesClient';

export const metadata: Metadata = { title: 'المواقيت' };

export default function Page() {
  return <TimesClient />;
}
