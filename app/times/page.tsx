import type { Metadata } from 'next';
import Stub from '@/components/Stub';

export const metadata: Metadata = { title: 'المواقيت' };

export default function Page() {
  return <Stub active="/times" title="المواقيت" note="مواقيت الصلاة للقاهرة من Aladhan، وتقدر تغيّر البلد والتاريخ من هنا." />;
}
