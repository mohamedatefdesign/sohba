'use client';
import Link from 'next/link';
import hadithData from '@/data/hadiths.json';
import { APP } from '@/lib/config';
import { greeting } from '@/lib/prayer';
import { useNow } from '@/lib/useNow';
import AppShell from './AppShell';
import adhkarData from '@/data/adhkar-full.json';
import HadithTicker, { type TickerItem } from './HadithTicker';
import { IconMore } from './icons';
import LiveCard from './LiveCard';
import PrayerStrip from './PrayerStrip';
import SkyPrayerCard from './SkyPrayerCard';
import WirdCard from './WirdCard';
import { placeLabel } from '@/lib/place';

const HADITHS: TickerItem[] = (hadithData.hadiths as { number: number; text: string; source: string }[]).map((h) => ({
  id: `h${h.number}`,
  text: h.text,
  source: h.source,
}));

// dhikr from Hisn al-Muslim, verbatim, the short ones so the ticker stays even
const MORNING = (adhkarData as unknown as { categories: { name: string; items: { text: string }[] }[] }).categories.find((c) => c.name.includes('الصباح'));
const DHIKR: TickerItem[] = (MORNING?.items ?? [])
  .map((it, i) => ({ id: `d${i}`, text: it.text.trim(), source: 'حصن المسلم · أذكار الصباح', quote: false }))
  .filter((d) => d.text.length <= 170)
  .slice(0, 6);

// one stream: a hadith, then a dhikr, then a hadith…
const TICKER: TickerItem[] = HADITHS.flatMap((h, i) => (DHIKR[i] ? [h, DHIKR[i]] : [h]));

function HomeDesk() {
  const now = useNow();
  return (
    <>
      <header className="desk-b-head">
        <div className="desk-b-head-text">
          <h1>{now ? `${greeting(now)}، ${APP.userName}` : `أهلاً، ${APP.userName}`}</h1>
          <p>{placeLabel()}</p>
        </div>
        <div className="desk-b-head-actions">
          <Link className="desk-avatar" href="/more" aria-label="المزيد">م</Link>
        </div>
      </header>

      <div className="desk-b-grid">
        <div className="desk-b-col desk-b-col-main">
          <SkyPrayerCard now={now} />
          <PrayerStrip now={now} />
          <WirdCard variant="desk" />
        </div>
        <div className="desk-b-col desk-b-col-side">
          <LiveCard />
          <HadithTicker items={TICKER} variant="desk" />
        </div>
      </div>
    </>
  );
}

function HomeMobile() {
  const now = useNow();
  return (
    <>
      <header className="mock-head">
        <div className="mock-head-text">
          <p className="masthead"><span className="brand-name">{APP.name}</span><span className="brand-tag">{APP.tagline}</span></p>
          <h1 className="mock-greet">{now ? `${greeting(now)}، ${APP.userName}` : `أهلاً، ${APP.userName}`}</h1>
          <p className="mock-hijri">{placeLabel()}</p>
        </div>
        <Link className="mock-icon-btn" href="/more" aria-label="المزيد"><IconMore /></Link>
      </header>

      <SkyPrayerCard now={now} />
      <PrayerStrip now={now} />
      <WirdCard variant="mobile" />
      <LiveCard variant="mobile" />
      <HadithTicker items={TICKER} variant="mobile" />
    </>
  );
}

export default function HomeClient() {
  return <AppShell active="/" desktop={<HomeDesk />} mobile={<HomeMobile />} />;
}
