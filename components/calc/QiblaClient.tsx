'use client';
import Link from 'next/link';
import { decimalYear, declination } from '@/lib/calc/declination';
import { AT_KAABA_KM, bearingWords, norm, qiblaBearing, qiblaDistanceKm, qiblaPlaceLine } from '@/lib/calc/qibla';
import { usePlace } from '@/lib/place';
import { useNow } from '@/lib/useNow';
import CalcScreen from './CalcScreen';
import { CompassPanel, Dial, useCompass } from './Compass';

function Qibla() {
  const now = useNow();
  const place = usePlace();
  const compass = useCompass();
  // before the clock is known the stored place is not in either
  const km = now ? qiblaDistanceKm(place.lat, place.lon) : null;
  const there = km != null && km < AT_KAABA_KM;
  const bearing = now && !there ? qiblaBearing(place.lat, place.lon) : null;
  const decl = now ? declination(place.lat, place.lon, decimalYear(now)) : null;
  const deg = bearing == null ? null : Math.round(bearing) % 360;
  const heading = compass.reading ? norm(compass.reading.magnetic + (decl ?? 0)) : null;

  return (
    <>
      <section className="set-card calc-card calc-center">
        <Dial bearing={bearing} heading={heading} />
        <p className="calc-big">
          <bdi className="mock-num">{deg ?? '—'}°</bdi>
          <span>{bearing == null ? (there ? 'أنت عند الكعبة' : 'اتجاه القبلة') : `ناحية ${bearingWords(bearing)}`}</span>
        </p>
        <p className="calc-text">من الشمال الحقيقي، مع اتجاه عقارب الساعة.</p>
        <p className="calc-text">
          المسافة للكعبة: <b>{km == null ? '—' : <><bdi className="mock-num">{Math.round(km).toLocaleString('en-US')}</bdi> كم</>}</b>
        </p>
        {bearing != null && decl != null ? (
          <p className="calc-small">لو معاك بوصلة عادية (مغناطيسية)، القبلة عليها حوالي <bdi className="mock-num">{Math.round(norm(bearing - decl)) % 360}°</bdi> في مكانك.</p>
        ) : null}
        <p className="calc-small">
          {now ? qiblaPlaceLine(place) : 'الاتجاه بيتحسب على جهازك من المكان اللي اخترته.'}{' '}
          <Link href="/settings">غيّر المكان</Link>
        </p>
      </section>
      <CompassPanel compass={compass} bearing={bearing} declination={decl} />
    </>
  );
}

export default function QiblaClient() {
  return (
    <CalcScreen title="القبلة" sub="اتجاه الكعبة والمسافة ليها">
      <Qibla />
    </CalcScreen>
  );
}
