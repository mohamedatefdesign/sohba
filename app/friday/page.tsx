import type { Metadata } from 'next';
import Stub from '@/components/Stub';

export const metadata: Metadata = { title: 'يوم الجمعة' };

export default function Page() {
  return <Stub active="/friday" title="يوم الجمعة" note="خطبة الجمعة وأحاديث الجمعة من كتب الحديث المعتمدة." />;
}
