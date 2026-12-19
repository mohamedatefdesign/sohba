import type { Metadata } from 'next';
import Stub from '@/components/Stub';

export const metadata: Metadata = { title: 'المزيد' };

export default function Page() {
  return <Stub active="/more" title="المزيد" note="الإعدادات، البلد والمواقيت، وكل الشاشات التانية." />;
}
