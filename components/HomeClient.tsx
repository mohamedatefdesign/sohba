'use client';
import Link from 'next/link';
import hadithData from '@/data/hadiths.json';
import { APP } from '@/lib/config';
import { greeting } from '@/lib/prayer';
import { useNow } from '@/lib/useNow';
import Screen from './Screen';
import NavBar from './NavBar';
import HadithTicker, { type TickerItem } from './HadithTicker';
import { ContinueReading, NowCards, QuickGrid } from './HomeCards';
import LiveCard from './LiveCard';
import PrayerStrip from './PrayerStrip';
import SkyPrayerCard from './SkyPrayerCard';
import WirdCard from './WirdCard';
import WorshipCard from './mine/WorshipCard';
import { placeLabel } from '@/lib/place';
import { useName } from '@/lib/prefs';

const HADITHS: TickerItem[] = (hadithData.hadiths as { number: number; text: string; source: string }[]).map((h) => ({
  id: `h${h.number}`,
  text: h.text,
  source: h.source,
}));

// one stream: a hadith, then a dhikr, then a hadith…
const mix = (dhikr: TickerItem[]) => HADITHS.flatMap((h, i) => (dhikr[i] ? [h, dhikr[i]] : [h]));

function greetingFor(now: Date | null, name: string) {
  const base = now ? greeting(now) : 'أهلاً';
  return name ? `${base} يا ${name}` : base;
}

function HomeDesk({ ticker }: { ticker: TickerItem[] }) {
  const now = useNow();
  const name = useName();
  return (
    <>
      <header className="desk-b-head">
        <div className="desk-b-head-text">
          <h1>{greetingFor(now, name)}</h1>
          <p>{placeLabel()}</p>
        </div>
        <div className="desk-b-head-actions">
          <Link className="desk-avatar" href="/settings" aria-label="الإعدادات">{name.trim() ? name.trim()[0] : 'م'}</Link>
        </div>
      </header>

      <div className="desk-b-grid">
        <div className="desk-b-col desk-b-col-main">
          <SkyPrayerCard now={now} />
          <PrayerStrip now={now} />
          <NowCards now={now} />
          <WorshipCard />
          <QuickGrid />
          <WirdCard variant="desk" />
        </div>
        <div className="desk-b-col desk-b-col-side">
          <ContinueReading />
          <LiveCard />
          <HadithTicker items={ticker} variant="desk" />
        </div>
      </div>
    </>
  );
}

function HomeMobile({ ticker }: { ticker: TickerItem[] }) {
  const now = useNow();
  const name = useName();
  return (
    <>
      <NavBar
        title={greetingFor(now, name)}
        barTitle={APP.name}
        sub={placeLabel()}
        kicker={<p className="masthead"><span className="brand-name">{APP.name}</span><span className="brand-tag">{APP.tagline}</span></p>}
        accessory={<Link className="mock-avatar" href="/settings" aria-label="الإعدادات">{name.trim() ? name.trim()[0] : 'م'}</Link>}
      />

      <SkyPrayerCard now={now} />
      <PrayerStrip now={now} />
      <NowCards now={now} />
      <WorshipCard />
      <QuickGrid />
      <WirdCard variant="mobile" />
      <ContinueReading />
      <LiveCard variant="mobile" />
      <HadithTicker items={ticker} variant="mobile" />
    </>
  );
}

export default function HomeClient({ dhikr = [] }: { dhikr?: TickerItem[] }) {
  const ticker = mix(dhikr);
  return <Screen desktop={<HomeDesk ticker={ticker} />} mobile={<HomeMobile ticker={ticker} />} />;
}
