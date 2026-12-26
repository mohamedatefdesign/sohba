'use client';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { nowCards, type NowCard } from '@/lib/nowCards';
import { clockAt, placeDay } from '@/lib/prayer';
import { QURAN_PAGE_KEY, QURAN_POS_KEY, lastPlace } from '@/lib/quranPos';
import { SECTIONS, sectionByHref } from '@/lib/sections';
import { arNum } from './Count';
import { IconAdhkar, IconChevron, IconQuran } from './icons';
import { useWirdToday } from './WirdCard';

const TITLE: Record<NowCard['id'], string> = {
  morning: 'أذكار الصباح', evening: 'أذكار المساء', sleep: 'أذكار النوم', friday: 'يوم الجمعة', wird: 'ورد النهاردة',
};

/** the shortcuts for this hour at the place */
export function NowCards({ now }: { now: Date | null }) {
  const { done, state } = useWirdToday();
  const day = now ? placeDay(now) : null;
  const before = now ? placeDay(now, -1) : null;
  // the clock is not known on the first load: the row keeps its height
  if (!now || !day || !before || !state) return <div className="now-row is-blank" aria-hidden="true" />;
  const clock = clockAt(now);
  const cards = nowCards({ minute: clock.minuteOfDay, weekday: clock.weekday, times: day, lastIsha: before.isha, wirdDone: done === 3 });
  if (!cards.length) return null;
  const note: Record<NowCard['id'], string> = {
    morning: 'الصباح والمساء', evening: 'الصباح والمساء', sleep: 'من حصن المسلم', friday: 'خطة اليوم', wird: `باقي ${arNum(3 - done)} من ٣`,
  };
  return (
    <nav className="now-row" aria-label="اختصارات دلوقتي">
      {cards.map(({ id, href }) => {
        const Icon = id === 'friday' || id === 'wird' ? sectionByHref(href)!.Icon : IconAdhkar;
        return (
          <Link className="mob-item now-card" href={href} key={id}>
            <span className="now-ico" aria-hidden="true"><Icon /></span>
            <span className="now-text"><b>{TITLE[id]}</b><i>{note[id]}</i></span>
            {cards.length === 1 ? <span className="mob-item-chev" aria-hidden="true"><IconChevron /></span> : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function QuickGrid() {
  return (
    <nav className="quick" aria-label="الأقسام">
      {SECTIONS.filter((s) => s.quick).map(({ href, name, Icon }) => (
        <Link className="mob-item quick-item" href={href} key={href}>
          <span className="mob-item-ico" aria-hidden="true"><Icon /></span>
          <b>{name}</b>
        </Link>
      ))}
    </nav>
  );
}

const never = () => () => {};
const readKey = (key: string) => () => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const readPos = readKey(QURAN_POS_KEY);
const readPage = readKey(QURAN_PAGE_KEY);

/** back to the mushaf where the reader stopped; nothing before there is a place */
export function ContinueReading() {
  const pos = useSyncExternalStore(never, readPos, () => null);
  const page = useSyncExternalStore(never, readPage, () => null);
  const at = lastPlace(pos, page);
  if (!at) return null;
  return (
    <Link className="mob-item continue-card" href="/quran">
      <span className="mob-item-ico" aria-hidden="true"><IconQuran /></span>
      <span className="now-text"><b>كمّل القراءة</b><i>سورة {at.name} · {at.kind === 'ayah' ? <>الآية {arNum(at.ayah)}</> : <>صفحة {arNum(at.page)}</>}</i></span>
      <span className="mob-item-chev" aria-hidden="true"><IconChevron /></span>
    </Link>
  );
}
