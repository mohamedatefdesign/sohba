import type { Metadata } from 'next';
import Stub from '@/components/Stub';

export const metadata: Metadata = { title: 'الراديو' };

export default function Page() {
  return <Stub active="/radio" title="الراديو" note="القنوات المباشرة والإذاعات من mp3quran، بتشتغل من هنا." />;
}
