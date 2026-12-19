'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import meta from '@/data/quran-meta.json';
import { BASE_PATH } from '@/lib/config';
import AppShell from './AppShell';
import { IconPlay, IconPause } from './icons';
import { useLive } from './live';
import ReciterPicker from './ReciterPicker';
import MushafPageView, { pageOfAyah, pageOfSurah, lastAyahOfPage, firstAyahOfPage, TOTAL_PAGES } from './MushafPage';
import SurahPicker from './SurahPicker';
import { Count, FORMS } from './Count';

type Surah = { n: number; name: string; verses: number; meccan: boolean };
const SURAHS: Surah[] = (meta.chapters as { n: number; name: string; verses: number; meccan: boolean }[]).map((c) => ({
  ...c,
  name: c.name.replace(/[\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim(),
}));
const JUZS = meta.juzs as unknown as Record<string, { parts: { chapter: number; from: number; to: number }[] }>;

const arabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const POS_KEY = 'sohba.quran.pos';
// one breakpoint decides the reader: from here up the real 604-page mushaf,
// below it the flowing text. flipping the phone over is this number alone
const PAGE_VIEW_MIN = 1025;

function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${PAGE_VIEW_MIN}px)`);
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}

// the two shapes of the reciter control; the url can pick one for comparison
function useReciterVariant(): 'menu' | 'inline' {
  const [v, setV] = useState<'menu' | 'inline'>('menu');
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('reciter');
    if (q === 'inline' || q === 'menu') setV(q);
  }, []);
  return v;
}

type Pos = { surah: number; ayah: number };

function readPos(): Pos | null {
  try {
    const raw = localStorage.getItem(POS_KEY);
    return raw ? (JSON.parse(raw) as Pos) : null;
  } catch {
    return null;
  }
}

function juzOf(surah: number) {
  for (const [j, data] of Object.entries(JUZS)) {
    if (data.parts.some((p) => p.chapter === surah)) return Number(j);
  }
  return 1;
}

function useSurah(n: number) {
  const [verses, setVerses] = useState<string[] | null>(null);
  useEffect(() => {
    let alive = true;
    setVerses(null);
    fetch(`${BASE_PATH}/quran/${n}.json`)
      .then((r) => r.json())
      .then((d: { verses: string[] }) => {
        if (alive) setVerses(d.verses);
      })
      .catch(() => {
        if (alive) setVerses([]);
      });
    return () => {
      alive = false;
    };
  }, [n]);
  return verses;
}

function Reader({
  surah, pos, onPick, variant, wide, page, onPage, onAyahTap, onSurah, onSurahPick, allSurahs, mob,
}: {
  surah: Surah; pos: Pos | null; onPick: (a: number) => void; variant: 'menu' | 'inline';
  wide: boolean; page: number; onPage: (p: number) => void; onAyahTap: (s: number, a: number) => void; onSurah: (n: number) => void;
  onSurahPick: (n: number) => void; allSurahs: Surah[]; mob?: boolean;
}) {
  const verses = useSurah(surah.n);
  const { recit, playing, playAyah, playPage, playSurah, togglePlay, reciter, setReciter, rate, rateUp, rateDown, stop, setEndGate, pageStop, clearPageStop } = useLive();
  const juz = juzOf(surah.n);
  // playback that runs on past a page stops at its last ayah, counts five
  // seconds, then turns the page by itself. a single tapped ayah never does.
  const lastOfPage = lastAyahOfPage[page];
  useEffect(() => {
    if (mob) return;
    setEndGate((r) => !!lastOfPage && r.surah === lastOfPage.s && r.ayah === lastOfPage.a);
    return () => setEndGate(null);
  }, [lastOfPage, setEndGate, mob]);
  const [left, setLeft] = useState(5);
  useEffect(() => {
    if (!pageStop || mob) return;
    let n = 5;
    setLeft(n);
    const iv = setInterval(() => {
      n -= 1;
      setLeft(n);
      if (n <= 0) {
        clearInterval(iv);
        clearPageStop();
        const nextPage = Math.min(TOTAL_PAGES, page + 1);
        const first = firstAyahOfPage[nextPage];
        const last = lastAyahOfPage[nextPage];
        if (first && last) {
          const target = allSurahs.find((x) => x.n === first.s) ?? surah;
          playPage({ surah: target.n, surahName: target.name, from: first.a, to: last.a, total: target.verses });
        }
        onPage(nextPage);
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [pageStop, clearPageStop, playPage, onPage, page, allSurahs, surah]);
  const start = (ayah: number) => {
    playAyah({ surah: surah.n, surahName: surah.name, ayah, total: surah.verses });
    onPick(ayah);
  };
  const surahOn = recit?.surah === surah.n;
  // the ayah that is sounding carries its own control: its number circle turns
  // into the play/stop badge, so nothing ever sits over the verse text
  const soundingAyah = surahOn && recit.ayah > 0 ? recit.ayah : null;

  return (
    <>
      <div className="desk-reader-head">
        <SurahPicker surahs={allSurahs} value={surah.n} onPick={onSurahPick} />
        <span className="desk-reader-meta">{surah.meccan ? 'مكية' : 'مدنية'} · <Count n={surah.verses} forms={FORMS.ayah} /> · الجزء <bdi className="mock-num">{arabicDigits(juz)}</bdi></span>
        <ReciterPicker value={reciter} onChange={setReciter} variant={variant} />
        {recit ? (
          <div className="reader-player" role="group" aria-label="المشغّل">
            <button type="button" className="rp-btn rp-play" onClick={togglePlay} aria-pressed={playing} aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}>
              {playing ? <IconPause /> : <IconPlay />}
            </button>
            <button type="button" className="rp-btn" onClick={rateDown} aria-label="أبطأ">−</button>
            <b className="rp-rate">{rate}×</b>
            <button type="button" className="rp-btn" onClick={rateUp} aria-label="أسرع">+</button>
            <button type="button" className="rp-btn rp-stop" onClick={stop} aria-label="إيقاف">✕</button>
          </div>
        ) : (
          <button
            className="reader-play"
            type="button"
            aria-label={wide ? 'اسمع هذه الصفحة' : `اسمع سورة ${surah.name}`}
            onClick={() => {
              // on the page itself the button reads the page aloud, gaplessly, so the
              // page can hand over to the next one when its last ayah is done
              const f = wide ? firstAyahOfPage[page] : null;
              const l = wide ? lastAyahOfPage[page] : null;
              if (!f || !l) { playSurah({ surah: surah.n, surahName: surah.name, total: surah.verses }); return; }
              const target = allSurahs.find((x) => x.n === f.s) ?? surah;
              playPage({ surah: target.n, surahName: target.name, from: f.a, to: l.a, total: target.verses });
            }}
          >
            <IconPlay className="i-play" /><IconPause className="i-pause" />
          </button>
        )}
      </div>
      {wide && pageStop && !mob ? (
        <div className="pg-turn" role="status">
          <span>الصفحة التالية بعد <bdi className="mock-num">{arabicDigits(Math.max(left, 0))}</bdi> ثوانٍ</span>
          <button type="button" onClick={() => clearPageStop()}>إيقاف العدّ</button>
        </div>
      ) : null}
      {wide ? (
        <MushafPageView page={page} pos={pos} onPage={onPage} onAyah={onAyahTap} onSurah={onSurah} />
      ) : (
      <div className="desk-reader-scroll">
        {surah.n !== 1 && surah.n !== 9 ? <p className="desk-basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p> : null}
        <div className="desk-mushaf">
          {verses === null ? <span className="desk-ayah">…</span> : verses.map((text, i) => {
            const n = i + 1;
            const here = pos && pos.surah === surah.n && pos.ayah === n;
            const sounding = surahOn && recit.ayah === n;
            return (
              <span key={n} className={`desk-ayah${here ? ' is-here' : ''}${soundingAyah === n ? ' is-sounding' : ''}`} onClick={() => start(n)} role="button" tabIndex={0}>
                {text} <span className="desk-ayah-num">
                  <span className="ayah-num-digit">{arabicDigits(n)}</span>
                  {soundingAyah === n ? (
                    <button type="button" className="ayah-num-play" onClick={(e) => { e.stopPropagation(); togglePlay(); }} aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}>
                      {playing ? <IconPause /> : <IconPlay />}
                    </button>
                  ) : null}
                </span>
                {sounding ? <i className="ayah-playing" aria-hidden="true" /> : null}

              </span>
            );
          })}
        </div>
      </div>
      )}
    </>
  );
}

function QuranDesk() {
  const variant = useReciterVariant();
  const wide = useWide();
  const { recit, playAyah } = useLive();
  const [pos, setPos] = useState<Pos | null>(null);
  const [current, setCurrent] = useState(1);
  const [page, setPage] = useState(1);
  useEffect(() => {
    const p = readPos();
    setPos(p);
    if (p) {
      setCurrent(p.surah);
      setPage(pageOfAyah(p.surah, p.ayah));
    }
  }, []);
  const surah = SURAHS.find((s) => s.n === current) ?? SURAHS[0];

  // while a recitation runs the page follows it, so the badge never sits on a
  // page the reader has already left
  useEffect(() => {
    if (!wide || !recit || !recit.ayah) return;
    const p = pageOfAyah(recit.surah, recit.ayah);
    setPage((cur) => (cur === p ? cur : p));
  }, [wide, recit?.surah, recit?.ayah]);

  const pick = (a: number) => {
    const next = { surah: current, ayah: a };
    setPos(next);
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const tapAyah = (s: number, a: number) => {
    const target = SURAHS.find((x) => x.n === s);
    if (!target) return;
    playAyah({ surah: s, surahName: target.name, ayah: a, total: target.verses });
    setCurrent(s);
    const next = { surah: s, ayah: a };
    setPos(next);
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  // a page can carry the end of one surah and the start of the next: the
  // header speaks for the surah the page opens with, unless a recitation is
  // running for another one
  const onSurahOnPage = (n: number) => {
    if (recit && recit.surah !== n) return;
    setCurrent((cur) => (cur === n ? cur : n));
  };

  const openSurah = (n: number) => {
    setCurrent(n);
    if (wide) setPage(pageOfSurah(n));
  };

  return (
    <>
      <header className="desk-b-head">
        <div className="desk-b-head-text">
          <h1>المصحف</h1>
          <p>سورة {surah.name} · الجزء <bdi className="mock-num">{arabicDigits(juzOf(surah.n))}</bdi>{pos && pos.surah === surah.n ? <> · واقف عند الآية <bdi className="mock-num">{pos.ayah}</bdi></> : null}</p>
        </div>
      </header>
      <div className="desk-quran-grid">

        <section className="desk-reader">
          <Reader surah={surah} pos={pos} onPick={pick} variant={variant} wide={wide} page={page} onPage={setPage} onAyahTap={tapAyah} onSurah={onSurahOnPage} onSurahPick={openSurah} allSurahs={SURAHS} />
        </section>
      </div>
    </>
  );
}

function QuranMob() {
  const variant = useReciterVariant();
  const wide = useWide();
  const { recit, playing, playAyah, playPage, playSurah, togglePlay, reciter, setReciter, rate, rateUp, rateDown, stop, setEndGate, pageStop, clearPageStop } = useLive();
  const [pos, setPos] = useState<Pos | null>(null);
  const [current, setCurrent] = useState(1);
  const [page, setPage] = useState(1);
  const [listOpen, setListOpen] = useState(false);
  useEffect(() => {
    const p = readPos();
    setPos(p);
    if (p) {
      setCurrent(p.surah);
      setPage(pageOfAyah(p.surah, p.ayah));
    }
  }, []);
  const surah = SURAHS.find((s) => s.n === current) ?? SURAHS[0];
  const pick = (a: number) => {
    const next = { surah: current, ayah: a };
    setPos(next);
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };
  const openSurah = (n: number) => {
    setCurrent(n);
    setPage(pageOfSurah(n));
  };
  const tapAyah = (s: number, a: number) => {
    const target = SURAHS.find((x) => x.n === s);
    if (!target) return;
    playAyah({ surah: s, surahName: target.name, ayah: a, total: target.verses });
    setCurrent(s);
    const next = { surah: s, ayah: a };
    setPos(next);
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };
  const onSurahOnPage = (n: number) => {
    if (recit && recit.surah !== n) return;
    setCurrent((cur) => (cur === n ? cur : n));
  };
  // the phone reads the page aloud too, and turns it after the same countdown
  const lastOfPage = lastAyahOfPage[page];
  useEffect(() => {
    setEndGate((r) => !!lastOfPage && r.surah === lastOfPage.s && r.ayah === lastOfPage.a);
    return () => setEndGate(null);
  }, [lastOfPage, setEndGate]);
  const [left, setLeft] = useState(5);
  const playThisPage = () => {
    const f = firstAyahOfPage[page];
    const l = lastAyahOfPage[page];
    if (!f || !l) { playSurah({ surah: surah.n, surahName: surah.name, total: surah.verses }); return; }
    const target = SURAHS.find((x) => x.n === f.s) ?? surah;
    playPage({ surah: target.n, surahName: target.name, from: f.a, to: l.a, total: target.verses });
  };
  useEffect(() => {
    if (!pageStop) return;
    let n = 5;
    setLeft(n);
    const iv = setInterval(() => {
      n -= 1;
      setLeft(n);
      if (n <= 0) {
        clearInterval(iv);
        clearPageStop();
        const nextPage = Math.min(TOTAL_PAGES, page + 1);
        const f = firstAyahOfPage[nextPage];
        const l = lastAyahOfPage[nextPage];
        if (f && l) {
          const target = SURAHS.find((x) => x.n === f.s) ?? surah;
          playPage({ surah: target.n, surahName: target.name, from: f.a, to: l.a, total: target.verses });
        }
        setPage(nextPage);
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [pageStop, clearPageStop, playPage, page, surah]);

  return (
    <>
      <header className="mock-head">
        <div className="mock-head-text">
          <h1 className="mob-title">المصحف</h1>
          <p className="mob-sub">سورة {surah.name} · الجزء <bdi className="mock-num">{arabicDigits(juzOf(surah.n))}</bdi></p>
        </div>
        <div className="mock-head-acts">
          {recit?.surah !== surah.n && (
            <button
              className="reader-play"
              type="button"
              aria-label="اسمع هذه الصفحة"
              onClick={playThisPage}
            >
              <IconPlay className="i-play" /><IconPause className="i-pause" />
            </button>
          )}
          <span className="mock-icon-btn" onClick={() => setListOpen(!listOpen)} role="button" tabIndex={0} aria-label="كل السور">
            <bdi className="mock-num">١١٤</bdi>
          </span>
        </div>
      </header>

      <div className="mob-chips">
        {SURAHS.slice(Math.max(0, surah.n - 3), Math.max(6, surah.n + 2)).map((s) => (
          <span key={s.n} className={`mob-chip${s.n === current ? ' is-on' : ''}`} onClick={() => { setCurrent(s.n); setPage(pageOfSurah(s.n)); }} role="button" tabIndex={0}>{s.name}</span>
        ))}
      </div>

      <div className="listen-row">
        <ReciterPicker value={reciter} onChange={setReciter} variant={variant} />
      </div>

      {listOpen ? (
        <div className="desk-surah-list" style={{ maxHeight: 320 }}>
          {SURAHS.map((s) => (
            <span key={s.n} className={`desk-surah${s.n === current ? ' is-on' : ''}`} onClick={() => { setCurrent(s.n); setPage(pageOfSurah(s.n)); setListOpen(false); }} role="button" tabIndex={0}>
              {s.name}<span><Count n={s.verses} forms={FORMS.ayah} /></span>
            </span>
          ))}
        </div>
      ) : (
        <section className="mob-reader">
          {pageStop ? (
            <div className="pg-turn pg-turn-mob" role="status">
              <span>الصفحة التالية بعد <bdi className="mock-num">{arabicDigits(Math.max(left, 0))}</bdi> ثوانٍ</span>
              <button type="button" onClick={() => clearPageStop()}>إيقاف العدّ</button>
            </div>
          ) : null}
          <div className="desk-reader">
            <Reader surah={surah} pos={pos} onPick={pick} variant={variant} wide={!wide} mob page={page} onPage={setPage} onAyahTap={tapAyah} onSurah={onSurahOnPage} onSurahPick={openSurah} allSurahs={SURAHS} />
          </div>
        </section>
      )}
    </>
  );
}

export default function QuranClient() {
  return <AppShell active="/quran" desktop={<QuranDesk />} mobile={<QuranMob />} />;
}
