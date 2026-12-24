'use client';
import { useEffect, useState } from 'react';
import AppShell from './AppShell';
import NavBar from './NavBar';
import ReciterPicker from './ReciterPicker';
import { IconPause, IconPlay } from './icons';
import { RECITERS, useLive } from './live';
import { SURAHS } from '@/lib/surahs';

const arabicDigits = (n: number | string) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

// the clock stays latin everywhere in the app, so the player's time does too
function time(s: number) {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

function Listen({ phone }: { phone?: boolean }) {
  const { reciter, setReciter, playSurah, pause, togglePlay, playing, now, status, elapsed, total, setAutoNext } = useLive();
  // this screen plays a surah after a surah: the queue walks on by itself here,
  // and only here. leaving the screen puts the queue back to stopping at the end
  useEffect(() => {
    setAutoNext(true);
    return () => setAutoNext(false);
  }, [setAutoNext]);
  const [picked, setPicked] = useState<number | null>(null);

  const list = RECITERS.find((r) => r.id === reciter)?.surahs;
  const has = (n: number) => !list || list.includes(n);
  const nameOf = (n: number) => SURAHS.find((s) => s.n === n)?.name ?? '';

  const start = (n: number) => {
    const s = SURAHS.find((x) => x.n === n);
    if (!s) return;
    setPicked(n);
    playSurah({ surah: s.n, surahName: s.name, total: s.verses });
  };

  const reciting = now?.kind === 'تلاوة';
  const currentName = reciting ? now!.name.replace(/^سورة /, '') : picked ? nameOf(picked) : '';
  const reciterName = RECITERS.find((r) => r.id === reciter)?.name ?? '';

  return (
    <>
      {phone ? <NavBar title="استماع" sub="اختر السورة والمقرئ" /> : (
        <header className="mock-head">
          <div className="mock-head-text">
            <h1 className="mob-title">استماع</h1>
            <p className="mob-sub">اختر السورة والمقرئ</p>
          </div>
        </header>
      )}

      <div className="lis-wrap">
        <ReciterPicker value={reciter} onChange={setReciter} variant="inline" />

        {currentName ? (
          <div className="lis-now">
            <div className="lis-now-text">
              <b>سورة {currentName}</b>
              <span className="lis-by">{reciterName}</span>
              {status === 'error' && now?.id === 'unavailable' ? null : total > 0 ? (
                <i className="lis-meta">{time(elapsed)} / {time(total)}</i>
              ) : status === 'loading' ? (
                <i className="lis-meta">جاري التحميل…</i>
              ) : null}
              {status === 'error' && now?.id === 'unavailable' ? <i className="lis-note">{now.sub}</i> : null}
            </div>
            <button
              type="button"
              className="lis-play"
              aria-label={playing ? 'إيقاف' : 'تشغيل'}
              disabled={status === 'error' && now?.id === 'unavailable'}
              onClick={() => {
                if (playing) pause();
                else if (reciting) togglePlay();
                else if (picked) start(picked);
              }}
            >
              {playing ? <IconPause /> : <IconPlay />}
            </button>
          </div>
        ) : null}

        <div className="lis-grid" role="group" aria-label="السور">
          {SURAHS.map((s) => {
            const off = !has(s.n);
            const on = currentName === s.name;
            return (
              <button
                key={s.n}
                type="button"
                aria-current={on || undefined}
                className={`lis-cell${on ? ' is-on' : ''}${off ? ' is-off' : ''}`}
                disabled={off}
                aria-disabled={off}
                title={off ? `${reciterName} لم يسجّل هذه السورة` : undefined}
                onClick={() => start(s.n)}
              >
                <b className="mock-num">{arabicDigits(s.n)}</b>
                <span>{s.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default function ListenClient() {
  return <AppShell active="/listen" desktop={<Listen />} mobile={<Listen phone />} />;
}
