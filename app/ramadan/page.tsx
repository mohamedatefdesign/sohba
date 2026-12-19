import type { Metadata } from 'next';
import Stub from '@/components/Stub';

export const metadata: Metadata = { title: 'رمضان' };

export default function Page() {
  return <Stub active="/ramadan" title="رمضان" note="خُطة الشهر، التراويح، وليالي العشر — كل حاجة تخص رمضان في مكان واحد." />;
}
