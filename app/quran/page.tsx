import type { Metadata } from 'next';
import Stub from '@/components/Stub';

export const metadata: Metadata = { title: 'القرآن' };

export default function Page() {
  return <Stub active="/quran" title="القرآن" note="المصحف بالرسم العثماني، تقرأ بالجزء أو الصفحة وتكمل من آخر موضع وقفت عنده." />;
}
