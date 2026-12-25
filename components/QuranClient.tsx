'use client';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import meta from '@/data/quran-meta.json';
import { BASE_PATH } from '@/lib/config';
import Link from 'next/link';
import Screen from './Screen';
import { IconPlay, IconPause, IconChevron, IconExpand, IconShrink } from './icons';
import { useLive } from './live';
import ReciterPicker from './ReciterPicker';
import { pressKey } from './pressKey';
import pageIndex from '@/data/mushaf-pages.json';
import { ayahsOfPage } from '@/lib/playerState';
import PageColourButton from './PageColour';
import MushafPageView, { pageOfAyah, pageOfSurah, lastAyahOfPage, firstAyahOfPage, TOTAL_PAGES } from './MushafPage';
import SurahPicker from './SurahPicker';
import { Count, FORMS } from './Count';

import { SURAHS, type Surah } from '@/lib/surahs';
import { LoadFail, Skeleton, useSlow } from './skel';
const JUZS = meta.juzs as unknown as Record<string, { parts: { chapter: number; from: number; to: number }[] }>;

const arabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const POS_KEY = 'sohba.quran.pos';
const pageAyahs = (p: number) => ayahsOfPage(pageIndex.ayah as Record<string, number>, p);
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
    const p = JSON.parse(localStorage.getItem(POS_KEY) ?? 'null') as Pos | null;
    const s = SURAHS.find((x) => x.n === p?.surah);
    return p && s && Number.isInteger(p.ayah) && p.ayah >= 1 && p.ayah <= s.verses ? p : null;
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

// the juz of a page, from the ayah the page opens with: a surah can span
// several juz, so the surah number alone does not answer it
function juzOfAyah(surah: number, ayah: number) {
  for (const [j, data] of Object.entries(JUZS)) {
    if (data.parts.some((p) => p.chapter === surah && ayah >= p.from && ayah <= p.to)) return Number(j);
  }
  return juzOf(surah);
}

function useSurah(n: number) {
  const [verses, setVerses] = useState<string[] | null>(null);
  const [nonce, setNonce] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    setVerses(null);
    setFailed(false);
    fetch(`${BASE_PATH}/quran/${n}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d: { verses: string[] }) => {
        if (alive) setVerses(d.verses);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [n, nonce]);
  return { verses, failed, retry: () => setNonce((v) => v + 1) };
}

function Reader({
  surah, pos, onPick, variant, wide, page, onPage, onAyahTap, onSurah, onSurahPick, allSurahs, fs, onFs,
}: {
  surah: Surah; pos: Pos | null; onPick: (a: number) => void; variant: 'menu' | 'inline';
  wide: boolean; page: number; onPage: (p: number) => void; onAyahTap: (s: number, a: number) => void; onSurah: (n: number) => void;
  onSurahPick: (n: number) => void; allSurahs: Surah[];
  fs?: boolean; onFs?: () => void;
}) {
  const { verses, failed: versesFailed, retry: retrySurah } = useSurah(surah.n);
  const versesSlow = useSlow(verses === null);
  const { recit, playing, playAyah, playPage, playSurah, togglePlay, reciter, setReciter, rate, rateUp, rateDown, stop, setEndGate, pageStop, clearPageStop } = useLive();
  const juz = juzOf(surah.n);
  // playback that runs on past a page stops at its last ayah, counts five
  // seconds, then turns the page by itself. a single tapped ayah never does.
  const lastOfPage = lastAyahOfPage[page];
  useEffect(() => {
    if (!wide) return;
    setEndGate((r) => !!lastOfPage && r.surah === lastOfPage.s && r.ayah === lastOfPage.a);
    return () => setEndGate(null);
  }, [lastOfPage, setEndGate, wide]);
  const [left, setLeft] = useState(5);
  useEffect(() => {
    if (!pageStop || !wide) return;
    let n = 5;
    setLeft(n);
    const iv = setInterval(() => {
      n -= 1;
      setLeft(n);
      if (n <= 0) {
        clearInterval(iv);
        clearPageStop();
        const nextPage = Math.min(TOTAL_PAGES, page + 1);
        playPage(pageAyahs(nextPage));
        onPage(nextPage);
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [pageStop, clearPageStop, playPage, onPage, page, wide]);
  const start = (ayah: number) => {
    playAyah({ surah: surah.n, surahName: surah.name, ayah, total: surah.verses });
    onPick(ayah);
  };
  const surahOn = recit?.surah === surah.n;
  // the ayah that is sounding carries its own control: its number circle turns
  // into the play/stop badge, so nothing ever sits over the verse text
  const soundingAyah = surahOn && recit.ayah > 0 ? recit.ayah : null;

  // the page row carries the start; the bar carries the control once it plays
  const playThisPage = () => {
    const ayahs = pageAyahs(page);
    if (!ayahs.length) { playSurah({ surah: surah.n, surahName: surah.name, total: surah.verses }); return; }
    playPage(ayahs);
  };

  return (
    <>
      <div className="desk-reader-head">
        <SurahPicker surahs={allSurahs} value={surah.n} onPick={onSurahPick} />
        <span className="desk-reader-meta">{surah.meccan ? 'مكية' : 'مدنية'} · <Count n={surah.verses} forms={FORMS.ayah} /> · الجزء <bdi className="mock-num">{arabicDigits(juz)}</bdi></span>
        <ReciterPicker value={reciter} onChange={setReciter} variant={variant} />
      </div>
      {wide && pageStop ? (
        <div className="pg-turn" role="status">
          <span>الصفحة التالية بعد <bdi className="mock-num">{arabicDigits(Math.max(left, 0))}</bdi> ثوانٍ</span>
          <button type="button" onClick={() => clearPageStop()}>إيقاف العدّ</button>
        </div>
      ) : null}
      {wide ? (
        <MushafPageView page={page} pos={pos} onPage={onPage} onAyah={onAyahTap} onSurah={onSurah} onPlayPage={playThisPage} fs={fs} onFs={onFs} />
      ) : (
      <div className="desk-reader-scroll">
        {surah.n !== 1 && surah.n !== 9 ? <p className="desk-basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p> : null}
        <div className="desk-mushaf">
          {verses === null ? (
            versesFailed || versesSlow ? <LoadFail onRetry={retrySurah} note="نص السورة ما وصلش" /> : <Skeleton rows={5} h={56} />
          ) : verses.map((text, i) => {
            const n = i + 1;
            const here = pos && pos.surah === surah.n && pos.ayah === n;
            const sounding = surahOn && recit.ayah === n;
            return (
              <span key={n} className={`desk-ayah${here ? ' is-here' : ''}${soundingAyah === n ? ' is-sounding' : ''}`} onClick={() => start(n)} role="button" tabIndex={0} onKeyDown={pressKey}>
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

/** reading mode: one class on <body> hides the shell and grows the page */
function useFullScreen(on: boolean) {
  useEffect(() => {
    document.body.classList.toggle('quran-fs', on);
    return () => document.body.classList.remove('quran-fs');
  }, [on]);
}

function QuranDesk() {
  const variant = useReciterVariant();
  const wide = useWide();
  const { recit, playAyah } = useLive();
  const [pos, setPos] = useState<Pos | null>(null);
  const [current, setCurrent] = useState(1);
  const [page, setPage] = useState(1);
  const [fs, setFs] = useState(false);
  useFullScreen(fs);
  useLayoutEffect(() => {
    const p = readPos();
    setPos(p);
    if (p) {
      setCurrent(p.surah);
      setPage(pageOfAyah(p.surah, p.ayah));
    }
  }, []);
  const surah = SURAHS.find((s) => s.n === current) ?? SURAHS[0];
  const pageOpens = firstAyahOfPage[page];

  // the header speaks for the page the reader is on: an arrow, a swipe or a
  // direct page link moves the surah name with it
  useEffect(() => {
    const f = firstAyahOfPage[page];
    if (f && f.s !== current) setCurrent(f.s);
  }, [page]);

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
          <p>سورة {surah.name} · الجزء <bdi className="mock-num">{arabicDigits(juzOfAyah(pageOpens?.s ?? surah.n, pageOpens?.a ?? 1))}</bdi>{pos && pos.surah === surah.n ? <> · واقف عند الآية <bdi className="mock-num">{arabicDigits(pos.ayah)}</bdi></> : null}</p>
        </div>
      </header>
      <div className="desk-quran-grid">

        <section className="desk-reader">
          <Reader surah={surah} pos={pos} onPick={pick} variant={variant} wide={wide} page={page} onPage={setPage} onAyahTap={tapAyah} onSurah={onSurahOnPage} onSurahPick={openSurah} allSurahs={SURAHS} fs={fs} onFs={() => setFs((v) => !v)} />
        </section>
      </div>
    </>
  );
}

function QuranMob() {
  const wide = useWide();
  const { recit, playAyah, playPage, playSurah, reciter, setReciter, setEndGate, pageStop, clearPageStop } = useLive();
  const [pos, setPos] = useState<Pos | null>(null);
  const [current, setCurrent] = useState(1);
  const [page, setPage] = useState(1);
  const [fs, setFs] = useState(false);
  useFullScreen(fs);
  useLayoutEffect(() => {
    const p = readPos();
    setPos(p);
    if (p) {
      setCurrent(p.surah);
      setPage(pageOfAyah(p.surah, p.ayah));
    }
  }, []);
  const surah = SURAHS.find((s) => s.n === current) ?? SURAHS[0];
  const pageOpens = firstAyahOfPage[page];
  useEffect(() => {
    const f = firstAyahOfPage[page];
    if (f && f.s !== current) setCurrent(f.s);
  }, [page]);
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
    if (wide) return;
    setEndGate((r) => !!lastOfPage && r.surah === lastOfPage.s && r.ayah === lastOfPage.a);
    return () => setEndGate(null);
  }, [lastOfPage, setEndGate, wide]);
  const [left, setLeft] = useState(5);
  useEffect(() => {
    if (!pageStop || wide) return;
    let n = 5;
    setLeft(n);
    const iv = setInterval(() => {
      n -= 1;
      setLeft(n);
      if (n <= 0) {
        clearInterval(iv);
        clearPageStop();
        const nextPage = Math.min(TOTAL_PAGES, page + 1);
        playPage(pageAyahs(nextPage));
        setPage(nextPage);
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [pageStop, clearPageStop, playPage, page, wide]);

  const juz = juzOfAyah(pageOpens?.s ?? surah.n, pageOpens?.a ?? 1);
  const playThisPage = () => {
    const ayahs = pageAyahs(page);
    if (!ayahs.length) { playSurah({ surah: surah.n, surahName: surah.name, total: surah.verses }); return; }
    playPage(ayahs);
  };

  // turning by hand drops a waiting countdown: it was counting from the old page
  const turnByHand = (p: number) => {
    clearPageStop();
    setPage(p);
  };

  // full screen: a tap outside the text puts the controls away and brings them
  // back. an ayah, a line or a button keeps its own tap
  const [bare, setBare] = useState(false);
  useEffect(() => {
    if (!fs) { setBare(false); return; }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFs(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [fs]);
  const tapAround = (e: React.MouseEvent) => {
    if (!fs || (e.target as HTMLElement).closest('.pg-line, .pg-surah, button')) return;
    setBare((v) => !v);
  };

  return (
    <div className={`mq${fs ? ' is-fs' : ''}${bare ? ' is-bare' : ''}`}>
      <div className="mq-top">
        <Link href="/" className="nav-back" aria-label="رجوع للرئيسية">
          <IconChevron className="nav-back-ico" />
        </Link>
        <div className="mq-title">
          <h1 className="sr-only">المصحف</h1>
          <SurahPicker surahs={SURAHS} value={surah.n} onPick={openSurah} note={<>الجزء <bdi className="mock-num">{arabicDigits(juz)}</bdi> · <Count n={surah.verses} forms={FORMS.ayah} /></>} />
        </div>
        <ReciterPicker value={reciter} onChange={setReciter} variant="menu" compact />
        <PageColourButton className="nav-btn" />
      </div>

      <div className="mq-page" onClick={tapAround}>
        {/* a wide screen has its own reader: this one stays empty there */}
        {!wide ? <MushafPageView phone page={page} pos={pos} onPage={turnByHand} onAyah={tapAyah} onSurah={onSurahOnPage} fs={fs} /> : null}
      </div>

      <div className="mq-foot">
        {pageStop ? (
          <div className="mq-turn" role="status">
            <span>الصفحة التالية بعد <bdi className="mock-num">{arabicDigits(Math.max(left, 0))}</bdi> ثوانٍ</span>
            <button type="button" onClick={() => clearPageStop()}>إيقاف العدّ</button>
          </div>
        ) : (
          <div className="mq-controls">
            <button type="button" className="mq-btn" onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1} aria-label="الصفحة السابقة">
              <IconChevron className="mq-prev" />
            </button>
            <span className="mq-count">صفحة <bdi className="mock-num">{arabicDigits(page)}</bdi></span>
            <button type="button" className="mq-btn mq-play" onClick={playThisPage} aria-label="اسمع هذه الصفحة">
              <IconPlay />
              <span>اسمع الصفحة</span>
            </button>
            <button type="button" className="mq-btn" onClick={() => setPage(Math.min(TOTAL_PAGES, page + 1))} disabled={page >= TOTAL_PAGES} aria-label="الصفحة التالية">
              <IconChevron />
            </button>
            <button type="button" className="mq-btn" onClick={() => setFs((v) => !v)} aria-pressed={fs} aria-label={fs ? 'خروج من ملء الشاشة' : 'المصحف في ملء الشاشة'}>
              {fs ? <IconShrink /> : <IconExpand />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function QuranClient() {
  return <Screen desktop={<QuranDesk />} mobile={<QuranMob />} />;
}
