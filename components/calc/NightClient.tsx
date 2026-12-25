'use client';
import Link from 'next/link';
import CalcScreen from './CalcScreen';
import NightCard from './NightCard';

export default function NightClient() {
  return (
    <CalcScreen title="الليل" sub="نص الليل وأول التلت الأخير">
      <NightCard />
      <p className="calc-links"><Link href="/times" className="rd-btn">مواقيت الصلاة</Link></p>
    </CalcScreen>
  );
}
