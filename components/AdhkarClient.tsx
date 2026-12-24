'use client';
import { useState } from 'react';
import Link from 'next/link';
import data from '@/data/adhkar-full.json';
import AppShell from './AppShell';
import NavBar from './NavBar';
import { useLevels } from './useLevels';
import { IconAdhkar, IconMore, IconPlay, IconPause } from './icons';
import { BASE_PATH } from '@/lib/config';
import { useLive } from './live';
import { Count, FORMS } from './Count';

type Item = { text: string; count: number | null; audio?: string };
type Cat = { name: string; items: Item[] };
const CATS = (data as unknown as { source: string; categories: Cat[] }).categories;
const byName = (n: string) => CATS.find((c) => c.name === n) ?? null;

const ar = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

function Section({ cat, onBack, playing, onPlay }: { cat: Cat; onBack?: () => void; playing: string | null; onPlay: (key: string, src: string) => void }) {
  return (
    <>
      {onBack ? <button type="button" className="adhkar-back" onClick={onBack}>› رجوع للأقسام</button> : null}
      <div className="adhkar-head">
        <h2>{cat.name}</h2>
        <span><Count n={cat.items.length} forms={FORMS.dhikr} /></span>
      </div>
      <div className="adhkar-items">
        {cat.items.map((it, i) => (
          <article className="adhkar-card" key={i}>
            <p className="adhkar-body">{it.text}</p>
            <div className="adhkar-foot">
              {it.count ? <span className="adhkar-rep">× <bdi className="mock-num">{it.count}</bdi></span> : null}
              {it.audio ? (
                <button
                  type="button"
                  className={`adhkar-play${playing === `${cat.name}-${i}` ? ' is-on' : ''}`}
                  aria-label={playing === `${cat.name}-${i}` ? 'إيقاف الذكر' : 'اسمع الذكر'}
                  onClick={() => onPlay(`${cat.name}-${i}`, `${BASE_PATH}/${it.audio}`)}
                >
                  {playing === `${cat.name}-${i}` ? <IconPause /> : <IconPlay />}
                </button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function Index({ onPick }: { onPick: (n: string) => void }) {
  return (
    <>
      <div className="adhkar-head adhkar-head-rest">
        <h2>الأبواب</h2>
        <span><Count n={CATS.length} forms={FORMS.bab} /></span>
      </div>
      <div className="adhkar-index">
        {CATS.map((c) => (
          <button type="button" className="adhkar-row" key={c.name} onClick={() => onPick(c.name)}>
            <span>{c.name}</span>
            <span className="adhkar-row-n"><Count n={c.items.length} forms={FORMS.dhikr} /></span>
          </button>
        ))}
      </div>
    </>
  );
}

function Body({ phone }: { phone?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const levels = useLevels(open ? 1 : 0);
  const { now, playing: sounding, playDhikr, pause } = useLive();
  const cat = open ? byName(open) : null;
  // the dhikr's own sound reports into the same bottom bar as the Quran and the
  // radios, so whichever screen it started from, one bar controls it
  const playing = now?.kind === 'ذكر' && sounding && now.id.startsWith('dhikr-') ? now.id.slice(6) : null;
  const onPlay = (key: string, src: string) => {
    if (playing === key) {
      pause();
      return;
    }
    playDhikr({ key, label: cat?.name ?? 'ذكر', sub: 'ذكر · حصن المسلم', src });
  };
  const pick = (name: string) => {
    if (phone) levels.down();
    setOpen(name);
  };
  return (
    <>
      {phone ? (
        <NavBar
          back
          up={cat ? { label: 'الأبواب', onUp: () => { levels.up(); setOpen(null); } } : null}
          title="الأذكار"
          sub={<><bdi className="mock-num">{ar(267)}</bdi> ذكرًا في <bdi className="mock-num">{ar(CATS.length)}</bdi> بابًا</>}
        />
      ) : null}
      <div className="adhkar-wrap">
        {cat ? <Section cat={cat} onBack={phone ? undefined : () => setOpen(null)} playing={playing} onPlay={onPlay} /> : <Index onPick={pick} />}
        <p className="adhkar-src">
          الأذكار من حصن المسلم · <bdi>{(data as { source: string }).source.split(' — ')[0]}</bdi> · لا تُغيّر ألفاظها
        </p>
      </div>
    </>
  );
}

export default function AdhkarClient() {
  return (
    <AppShell
      active="/adhkar"
      desktop={
        <>
          <header className="desk-b-head">
            <div className="desk-b-head-text">
              <h1>الأذكار</h1>
              <p>أذكار حصن المسلم · <bdi className="mock-num">{ar(267)}</bdi> ذكرًا في <bdi className="mock-num">{ar(CATS.length)}</bdi> بابًا</p>
            </div>
          </header>
          <Body />
        </>
      }
      mobile={<Body phone />}
    />
  );
}
