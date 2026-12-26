'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { ChapterData } from '@/lib/adhkarData';
import { BASE_PATH } from '@/lib/config';
import { adhkarSourceLine } from '@/lib/shareImage';
import { textHash } from '@/lib/mine/schemas';
import FavButton from './mine/FavButton';
import { Count, FORMS } from './Count';
import { IconChevron, IconPause, IconPlay } from './icons';
import { useLive } from './live';
import NavBar from './NavBar';
import AdhkarReader from './AdhkarReader';
import { go, setView, useReader } from './readerStore';
import Screen from './Screen';
import ShareButton from './ShareButton';
import { willReturnTo } from './shellScroll';

/** the dhikr's own sound reports into the same bottom bar as the Quran and the
    radios, so whichever screen it started from, one bar controls it */
export function useDhikrSound(chapter: ChapterData) {
  const { now, playing: sounding, playDhikr, pause } = useLive();
  const playing = now?.kind === 'ذكر' && sounding && now.id.startsWith('dhikr-') ? now.id.slice(6) : null;
  return {
    isOn: (i: number) => playing === `${chapter.name}-${i}`,
    toggle: (i: number) => {
      const audio = chapter.items[i].audio;
      if (!audio) return;
      if (playing === `${chapter.name}-${i}`) pause();
      else playDhikr({ key: `${chapter.name}-${i}`, label: chapter.name, sub: 'ذكر · حصن المسلم', src: `${BASE_PATH}/${audio}` });
    },
  };
}

export function PlayButton({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button type="button" className={`adhkar-play${on ? ' is-on' : ''}`} aria-label={on ? 'إيقاف الذكر' : 'اسمع الذكر'} onClick={onClick}>
      {on ? <IconPause /> : <IconPlay />}
    </button>
  );
}

/** the whole chapter, one card under the other */
export function ChapterList({ chapter, slug }: { chapter: ChapterData; slug: string }) {
  const sound = useDhikrSound(chapter);
  return (
    <div className="adhkar-items">
      {chapter.items.map((it, i) => (
        <article className="adhkar-card" key={i} data-i={i}>
          <p className="adhkar-body">{it.text}</p>
          <div className="adhkar-foot">
            {it.count ? <span className="adhkar-rep">× <bdi className="mock-num">{it.count}</bdi></span> : null}
            <span className="card-acts">
              <ShareButton text={it.text} count={it.count} source={adhkarSourceLine(chapter.name)} />
              <FavButton target={{ kind: 'dhikr', slug, i, h: textHash(it.text) }} label="الذكر" />
            </span>
            {it.audio ? <PlayButton on={sound.isOn(i)} onClick={() => sound.toggle(i)} /> : null}
          </div>
        </article>
      ))}
    </div>
  );
}

const toIndex = () => willReturnTo('/adhkar');

export const Source = ({ source, card }: { source: string; card?: boolean }) => (
  <p className={`adhkar-src${card ? ' note-card' : ''}`}>
    الأذكار من حصن المسلم · <bdi>{source}</bdi> · لا تُغيّر ألفاظها
  </p>
);

const VIEWS = [['one', 'ذكر ذكر'], ['list', 'الباب كله']] as const;

function Views({ slug, chapter }: { slug: string; chapter: ChapterData }) {
  const view = useReader()?.saved.view ?? 'one';
  const head = useRef<HTMLDivElement | null>(null);

  // a saved dhikr opens here: #d=<its place in the chapter>
  useEffect(() => {
    const at = /^#d=(\d{1,3})$/.exec(window.location.hash);
    // the copy that is on screen takes it
    if (!at || !head.current?.getClientRects().length) return;
    const i = Number(at[1]);
    if (i >= chapter.items.length) return;
    go(slug, chapter.items.map((it) => it.count), i);
    requestAnimationFrame(() => head.current?.closest('.adhkar-wrap')?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'center' }));
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }, [slug, chapter]);

  return (
    <>
      <div className="my-chapter-fav" ref={head}>
        <FavButton target={{ kind: 'chapter', slug }} label="الباب" text="احفظ الباب" />
      </div>
      <div className="rd-seg" role="group" aria-label="طريقة العرض">
        {VIEWS.map(([id, label]) => (
          <button type="button" key={id} aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>
        ))}
      </div>
      {view === 'list' ? <ChapterList chapter={chapter} slug={slug} /> : <AdhkarReader slug={slug} chapter={chapter} />}
    </>
  );
}

export default function AdhkarChapter({ slug, chapter, source }: { slug: string; chapter: ChapterData; source: string }) {
  const body = (
    <div className="adhkar-wrap" key={slug}>
      <Views slug={slug} chapter={chapter} />
      <Source source={source} />
    </div>
  );
  const count = <Count n={chapter.items.length} forms={FORMS.dhikr} />;
  return (
    <Screen
      desktop={
        <>
          <header className="desk-b-head">
            <div className="desk-b-head-text">
              <Link href="/adhkar" className="adhkar-back" onClick={toIndex}><IconChevron /> الأبواب</Link>
              <h1>{chapter.name}</h1>
              <p>{count}</p>
            </div>
          </header>
          {body}
        </>
      }
      mobile={
        <>
          <NavBar back up={{ label: 'الأبواب', href: '/adhkar' }} title={chapter.name} sub={count} />
          {body}
        </>
      }
    />
  );
}
