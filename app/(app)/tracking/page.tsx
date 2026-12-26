import type { Metadata } from 'next';
import TrackingClient from '@/components/mine/TrackingClient';

export const metadata: Metadata = { title: 'عبادتي' };

export default function Page() {
  return <TrackingClient />;
}
