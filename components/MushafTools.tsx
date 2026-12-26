'use client';
// the mushaf's one options sheet: where you are, going somewhere else, search,
// bookmarks, night dimming and the screen. opened from the page number, so the
// bars carry nothing new
import { useEffect, useRef, useState } from 'react';
import { JUZ_LIST, PAGES, ayahsOn, firstOn, juzOfPage, parsePageNumber, progress } from '@/lib/mushafNav';
import { DIM_MAX, setAwake, setDim, useAwake, useDim } from '@/lib/mushafPrefs';
import { BOOKMARKS, LIMITS, addBookmark, bookmarkKey, cleanLine, insertAt, newId, type Bookmark } from '@/lib/mine/schemas';
import { FAILURE_TEXT, type Result } from '@/lib/mine/store';
import { save, useCollection } from '@/lib/mine/use';
import { usePlace } from '@/lib/place';
import { surahName } from '@/lib/surahs';
import { canKeepAwake } from '@/lib/wakeLock';
import BottomSheet from './BottomSheet';
import { Count, arNum, type CountForms } from './Count';
import QuranSearch from './QuranSearch';

const PAGE_FORMS: CountForms = { one: 'صفحة واحدة', two: 'صفحتين', few: 'صفحات', many: 'صفحة' };

type View = 'main' | 'search' | 'marks';
const TITLE: Record<View, string> = { main: 'أدوات المصحف', search: 'بحث في القرآن', marks: 'علامات المصحف' };

export type ToolsProps = {
  page: number;
  surah: number;
  pos: { surah: number; ayah: number } | null;
  onClose: () => void;
  /** the reader turning to a page himself */
  onTurn: (page: number) => void;
  /** open a place with its ayah marked; `reading` false is only a look */
  onOpen: (page: number, ayah: string | null, reading: boolean) => void;
};

/** a slider that runs right to left: left is forward. webkit keeps its arrows
    the other way round, so both are decided here. null for any other key */
const rtlStep = (key: string) => (key === 'ArrowLeft' ? 1 : key === 'ArrowRight' ? -1 : null);

/** the surah, juz and page of a page, in words */
const whereIs = (p: number) => `صفحة ${arNum(p)}، سورة ${surahName(firstOn(p).s)}، الجزء ${arNum(juzOfPage(p))}`;

function Scrubber({ page, onTurn }: { page: number; onTurn: (p: number) => void }) {
  const [at, setAt] = useState(page);
  const ref = useRef<HTMLInputElement>(null);
  const turn = useRef(onTurn);
  turn.current = onTurn;
  useEffect(() => setAt(page), [page]);
  // react's onChange fires while dragging: the browser's own «change» is the release
  useEffect(() => {
    const el = ref.current!;
    const done = () => turn.current(Number(el.value));
    el.addEventListener('change', done);
    return () => el.removeEventListener('change', done);
  }, []);
  return (
    <div className="mx-scrub">
      <output className="mx-where" aria-hidden="true">{whereIs(at)}</output>
      <input
        ref={ref}
        type="range"
        dir="rtl"
        min={1}
        max={PAGES}
        value={at}
        onChange={(e) => setAt(Number(e.target.value))}
        onKeyDown={(e) => {
          const by = rtlStep(e.key);
          if (by === null) return;
          e.preventDefault();
          const to = Math.min(PAGES, Math.max(1, at + by));
          setAt(to);
          turn.current(to);
        }}
        aria-label="اسحب لصفحة"
        aria-valuetext={whereIs(at)}
      />
    </div>
  );
}

function GoTo({ page, onTurn, onClose }: Pick<ToolsProps, 'page' | 'onTurn' | 'onClose'>) {
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(false);
  const [juzs, setJuzs] = useState(false);
  const go = (p: number) => { onTurn(p); onClose(); };
  return (
    <section className="mx-sec" aria-label="روح لصفحة">
      <h3>روح لصفحة</h3>
      <Scrubber page={page} onTurn={onTurn} />
      <form
        className="mx-row"
        onSubmit={(e) => {
          e.preventDefault();
          const p = parsePageNumber(text);
          if (p === null) setWrong(true);
          else go(p);
        }}
      >
        <input
          className="mx-input"
          inputMode="numeric"
          enterKeyHint="go"
          value={text}
          onChange={(e) => { setText(e.target.value); setWrong(false); }}
          placeholder="رقم الصفحة"
          aria-label="رقم الصفحة"
          aria-invalid={wrong}
        />
        <button type="submit" className="mx-btn">افتح</button>
      </form>
      {wrong ? <p className="mx-note" role="alert">اكتب رقم من ١ لـ ٦٠٤</p> : null}
      <button type="button" className="mx-btn" aria-expanded={juzs} onClick={() => setJuzs((v) => !v)}>الأجزاء</button>
      {juzs ? (
        <ul className="mx-juzs">
          {JUZ_LIST.map((j) => (
            <li key={j.juz}>
              <button type="button" className="mx-btn" aria-current={juzOfPage(page) === j.juz ? 'true' : undefined} onClick={() => go(j.page)}>
                <b>الجزء {arNum(j.juz)}</b>
                <i>صفحة {arNum(j.page)}</i>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

/** what a bookmark on this page can stand on: the page, or one of its ayahs */
function MarkHere({ page, pos }: Pick<ToolsProps, 'page' | 'pos'>) {
  const marks = useCollection(BOOKMARKS);
  const ayahs = ayahsOn(page);
  const tapped = pos && ayahs.some((x) => x.s === pos.surah && x.a === pos.ayah) ? `${pos.surah}:${pos.ayah}` : '';
  const [picked, setPicked] = useState<{ page: number; key: string } | null>(null);
  const [error, setError] = useState('');
  const key = picked?.page === page ? picked.key : '';
  const [s, a] = key ? key.split(':').map(Number) : [0, 0];
  const target = { page, surah: s, ayah: a };
  const has = marks?.items.find((x) => bookmarkKey(x) === bookmarkKey(target));
  const note = (r: Result) => setError(r.ok ? '' : FAILURE_TEXT[r.why]);
  return (
    <section className="mx-sec" aria-label="علامة">
      <h3>علامة</h3>
      <div className="mx-row">
        <select className="mx-input" value={key} onChange={(e) => setPicked({ page, key: e.target.value })} aria-label="العلامة على إيه">
          <option value="">الصفحة كلها</option>
          {ayahs.map((x) => (
            <option key={`${x.s}:${x.a}`} value={`${x.s}:${x.a}`}>
              سورة {surahName(x.s)}، الآية {arNum(x.a)}{tapped === `${x.s}:${x.a}` ? ' (آخر آية لمستها)' : ''}
            </option>
          ))}
        </select>
        {has ? (
          <button type="button" className="mx-btn" aria-pressed="true" onClick={() => note(save(BOOKMARKS, (f) => ({ items: f.items.filter((x) => x.id !== has.id) })))}>شيل العلامة</button>
        ) : (
          <button type="button" className="mx-btn is-primary" aria-pressed="false" onClick={() => note(save(BOOKMARKS, (f) => addBookmark(f, { id: newId(), ...target, name: '', at: Date.now() })))}>علّم</button>
        )}
      </div>
      {error ? <p className="mx-note" role="alert">{error}</p> : null}
    </section>
  );
}

function Marks({ onOpen, onClose }: Pick<ToolsProps, 'onOpen' | 'onClose'>) {
  const marks = useCollection(BOOKMARKS);
  const { tz } = usePlace();
  const [gone, setGone] = useState<{ item: Bookmark; index: number } | null>(null);
  const [naming, setNaming] = useState<{ id: string; text: string } | null>(null);
  const [error, setError] = useState('');
  const note = (r: Result) => setError(r.ok ? '' : FAILURE_TEXT[r.why]);
  const day = (at: number) => {
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
    try {
      return new Intl.DateTimeFormat('ar-EG', { ...opts, timeZone: tz }).format(at);
    } catch {
      return new Intl.DateTimeFormat('ar-EG', opts).format(at);
    }
  };
  const items = marks?.items ?? [];
  return (
    <div className="mx-marks">
      {gone ? (
        <div className="mx-row mx-undo" role="status">
          <span>شلنا العلامة</span>
          <button type="button" className="mx-btn" onClick={() => { note(save(BOOKMARKS, (f) => ({ items: insertAt(f.items, gone.index, gone.item) }))); setGone(null); }}>رجّعها</button>
        </div>
      ) : null}
      {error ? <p className="mx-note" role="alert">{error}</p> : null}
      {items.length === 0 ? <p className="mx-note">لسه مفيش علامات. علّم صفحة أو آية من «أدوات المصحف».</p> : null}
      <ul className="mx-list">
        {items.map((b, index) => {
          const s = b.surah || firstOn(b.page).s;
          const label = `سورة ${surahName(s)}${b.ayah ? `، الآية ${arNum(b.ayah)}` : ''}`;
          return (
            <li key={b.id} className="mx-mark">
              <button type="button" className="mx-hit" onClick={() => { onOpen(b.page, b.ayah ? `${b.surah}:${b.ayah}` : null, true); onClose(); }}>
                {b.name ? <b>{b.name}</b> : null}
                <span>{label}</span>
                <span className="mx-where">صفحة {arNum(b.page)} · الجزء {arNum(juzOfPage(b.page))} · {day(b.at)}</span>
              </button>
              {naming?.id === b.id ? (
                <form
                  className="mx-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const name = cleanLine(naming.text).slice(0, LIMITS.name).trim();
                    note(save(BOOKMARKS, (f) => ({ items: f.items.map((x) => (x.id === b.id ? { ...x, name } : x)) })));
                    setNaming(null);
                  }}
                >
                  <input className="mx-input" autoFocus maxLength={LIMITS.name} value={naming.text} onChange={(e) => setNaming({ id: b.id, text: e.target.value })} aria-label="اسم العلامة" />
                  <button type="submit" className="mx-btn">احفظ</button>
                </form>
              ) : (
                <div className="mx-row">
                  <button type="button" className="mx-btn" onClick={() => setNaming({ id: b.id, text: b.name })} aria-label={`${b.name ? 'عدّل اسم' : 'سمّي'} علامة صفحة ${arNum(b.page)}`}>
                    {b.name ? 'عدّل الاسم' : 'سمّيها'}
                  </button>
                  <button type="button" className="mx-btn" onClick={() => { const r = save(BOOKMARKS, (f) => ({ items: f.items.filter((x) => x.id !== b.id) })); note(r); if (r.ok) setGone({ item: b, index }); }} aria-label={`امسح علامة صفحة ${arNum(b.page)}`}>
                    امسح
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function MushafTools({ page, surah, pos, onClose, onTurn, onOpen }: ToolsProps) {
  const [view, setView] = useState<View>('main');
  const marks = useCollection(BOOKMARKS);
  const dim = useDim();
  const awake = useAwake();
  const at = progress(page, surah);
  const body = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  // the button that changed the view is gone with it: focus goes into the new one
  useEffect(() => {
    if (!moved.current) return;
    body.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  }, [view]);
  const show = (v: View) => { moved.current = true; setView(v); };

  return (
    <BottomSheet title={TITLE[view]} onClose={onClose} className="mx-sheet">
      <div className="mx" ref={body}>
        {view !== 'main' ? <button type="button" className="mx-btn mx-back" data-autofocus={view === 'marks' || undefined} onClick={() => show('main')}>رجوع للأدوات</button> : null}
        {view === 'search' ? <QuranSearch onOpen={(p, ayah) => { onOpen(p, ayah, false); onClose(); }} /> : null}
        {view === 'marks' ? <Marks onOpen={onOpen} onClose={onClose} /> : null}
        {view === 'main' ? (
          <>
            <div className="mx-progress">
              <b>صفحة {arNum(page)} من ٦٠٤ · {arNum(at.percent)}٪</b>
              <span>
                {at.juzLeft ? <>باقي في الجزء {arNum(at.juz)}: <Count n={at.juzLeft} forms={PAGE_FORMS} /></> : <>آخر صفحة في الجزء {arNum(at.juz)}</>}
              </span>
              <span>
                {at.surahLeft ? <>باقي في سورة {at.surahName}: <Count n={at.surahLeft} forms={PAGE_FORMS} /></> : <>آخر صفحة في سورة {at.surahName}</>}
              </span>
            </div>
            <div className="mx-row">
              <button type="button" className="mx-btn" data-autofocus onClick={() => show('search')}>بحث في القرآن</button>
              <button type="button" className="mx-btn" onClick={() => show('marks')}>العلامات{marks?.items.length ? ` (${arNum(marks.items.length)})` : ''}</button>
            </div>
            <MarkHere page={page} pos={pos} />
            <GoTo page={page} onTurn={onTurn} onClose={onClose} />
            <section className="mx-sec" aria-label="القراءة">
              <h3>القراءة</h3>
              <label className="mx-dim">
                <span>تعتيم الصفحة</span>
                <input type="range" dir="rtl" min={0} max={DIM_MAX} value={dim} onChange={(e) => setDim(Number(e.target.value))} onKeyDown={(e) => { const by = rtlStep(e.key); if (by !== null) { e.preventDefault(); setDim(Math.min(DIM_MAX, Math.max(0, dim + by))); } }} aria-valuetext={dim ? `درجة ${arNum(dim)} من ${arNum(DIM_MAX)}` : 'مقفول'} />
              </label>
              {canKeepAwake() ? (
                <button type="button" role="switch" aria-checked={awake} className="mx-btn mx-switch" onClick={() => setAwake(!awake)}>
                  <span>الشاشة تفضل منوّرة</span>
                  <span className="mx-knob" aria-hidden="true"><i /></span>
                </button>
              ) : null}
            </section>
          </>
        ) : null}
      </div>
    </BottomSheet>
  );
}
