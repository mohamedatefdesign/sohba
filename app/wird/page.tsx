import type { Metadata } from 'next';
import Stub from '@/components/Stub';

export const metadata: Metadata = { title: 'الورد' };

export default function Page() {
  return <Stub active="/wird" title="الورد" note="ورد النهاردة بيتسجل هنا: القرآن والأذكار والتسبيح، والتقدّم بيتحفظ على جهازك." />;
}
