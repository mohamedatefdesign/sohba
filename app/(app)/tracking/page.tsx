import type { Metadata } from 'next';
import TrackingClient from '@/components/mine/TrackingClient';

export const metadata: Metadata = { title: 'متابعة العبادة' };

export default function Page() {
  return <TrackingClient />;
}
