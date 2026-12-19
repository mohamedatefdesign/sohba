'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import meta from '@/data/quran-meta.json';
import { IconPause, IconPlay } from './icons';
import { useLive } from './live';
import ReciterPicker from './ReciterPicker';
import SurahPicker from './SurahPicker';

type Surah = { n: number; name: string; verses: number; meccan: boolean };
const SURAHS: Surah[] = (meta.chapters as Surah[]).map((c) => ({
  ...c,
  name: c.name.replace(/[\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim(),
}));
const POS_KEY = 'sohba.quran.pos';

export default function LiveCard({ variant }: { variant?: 'mobile' }) {
  const { channels, now, channel, channelId, playing, status, play, toggle, reciter, setReciter, recit, playSurah, pause, stop, setInlinePlayer, surahEnd, clearSurahEnd } = useLive();
  const channelOn = now?.id === channel.id && playing;

  // the surah starts where he left the reader
  const [surahN, setSurahN] = useState(1);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(POS_KEY);
      if (raw) {
        const p = JSON.parse(raw) as { surah?: number };
        if (p?.surah) setSurahN(p.surah);
      }
    } catch {
      /* ignore */
    }
  }, []);
  const surah = SURAHS.find((s) => s.n === surahN) ?? SURAHS[0];
  const quranPlaying = recit?.surah === surah.n && playing;

  // the surah that just finished: five seconds, then the next one, unless he stops it
  const [left, setLeft] = useState(5);
  useEffect(() => {
    if (!surahEnd) return;
    setLeft(5);
    const tick = setInterval(() => setLeft((n) => n - 1), 1000);
    return () => clearInterval(tick);
  }, [surahEnd]);
  useEffect(() => {
    if (!surahEnd || left > 0) return;
    const nextN = surahEnd.surah >= 114 ? 1 : surahEnd.surah + 1;
    const nxt = SURAHS.find((s) => s.n === nextN);
    clearSurahEnd();
    if (nxt) {
      setSurahN(nxt.n);
      playSurah({ surah: nxt.n, surahName: nxt.name, total: nxt.verses });
    }
  }, [left, surahEnd, clearSurahEnd, playSurah]);

  // on the desktop dashboard the player lives inside this card, so the shell
  // hides its floating window here
  const inline = variant !== 'mobile';
  useEffect(() => {
    if (!inline) return;
    setInlinePlayer(true);
    return () => setInlinePlayer(false);
  }, [inline, setInlinePlayer]);

  return (
    <article className={`live-card${variant === 'mobile' ? ' mock-live' : ''}`}>
      <Link className="live-hit" href="/radio" aria-label="افتح الراديو والقنوات" />
      <div className="live-head">
        <span className="live-badge"><i className="live-dot" aria-hidden="true" />بث مباشر</span>
        <span className="live-kind">{channel.kind}</span>
      </div>
      <div className="live-main">
        <span className="live-tile" aria-hidden="true">{channel.tile}</span>
        <span className="live-text">
          <b className="live-name">{channel.name}</b>
          <span className="live-sub">{status === 'error' ? 'تعذّر تشغيل البث، جرّب تاني' : channel.sub}</span>
        </span>
        <button
          className={`live-play${channelOn ? ' is-playing' : ''}`}
          type="button"
          aria-pressed={channelOn}
          aria-label={channelOn ? 'إيقاف البث' : 'تشغيل البث'}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggle();
          }}
        >
          <IconPlay className="i-play" />
          <IconPause className="i-pause" />
        </button>
      </div>
      <div className="live-switch" role="group" aria-label="القنوات">
        {channels.map((c) => (
          <button
            key={c.id}
            className={`live-chip${c.id === channelId ? ' is-on' : ''}`}
            type="button"
            aria-pressed={c.id === channelId}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              play(c.id);
            }}
          >
            {c.tile}
          </button>
        ))}
      </div>

      <div className={`live-inline${now ? ' is-on' : ''}`}>
        <button
          className={`live-inline-play${playing ? ' is-playing' : ''}${status === 'loading' ? ' is-loading' : ''}`}
          type="button"
          aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
          aria-pressed={playing}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (playing) pause(); else play(channelId); }}
        >
          <IconPlay className="i-play" /><IconPause className="i-pause" />
        </button>
        <span className="live-inline-text">
          <b>{(now ?? channel).name}</b>
          <i>{status === 'error' ? 'تعذّر التشغيل' : (now ?? channel).sub}</i>
        </span>
        {now ? (
          <button className="live-inline-x" type="button" aria-label="إغلاق البث" onClick={(e) => { e.preventDefault(); e.stopPropagation(); stop(); }}>✕</button>
        ) : null}
      </div>

      {surahEnd ? (
        <div className="live-count">
          <span>السورة التالية بعد <bdi className="mock-num">{'٠١٢٣٤٥٦٧٨٩'[Math.max(0, left)]}</bdi> ثوانٍ</span>
          <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); clearSurahEnd(); }}>إيقاف العدّ</button>
        </div>
      ) : null}

      {(
        <div className="live-quran">
          <div className="live-quran-head">
            <span className="live-quran-label">القرآن</span>
            <ReciterPicker value={reciter} onChange={setReciter} variant="menu" />
          </div>
          <div className="live-quran-row">
            <SurahPicker surahs={SURAHS} value={surah.n} onPick={setSurahN} />
            <button
              type="button"
              className={`live-quran-play${quranPlaying ? ' is-playing' : ''}`}
              aria-label={quranPlaying ? 'إيقاف التلاوة' : 'تشغيل التلاوة'}
              aria-pressed={quranPlaying}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (quranPlaying) pause();
                else playSurah({ surah: surah.n, surahName: surah.name, total: surah.verses });
              }}
            >
              <IconPlay className="i-play" />
              <IconPause className="i-pause" />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
