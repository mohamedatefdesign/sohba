'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Screen from './Screen';
import NavBar from './NavBar';
import Menu from './Menu';
import { IconCheck, IconChevron } from './icons';
import { SABHA_KEY, fresh, parseSabha, restarted, tapped, totalCleared, type Sabha, type Target } from '@/lib/sabha';
import { DHIKR_KEY, PIECES, counterOf, freshDhikr, overall, parseDhikr, shownPick, targetsFor, type DhikrState, type Mode } from '@/lib/dhikr';
import type { DhikrTexts } from '@/lib/dhikrData';

const today = () => new Date().toDateString();

type Both = { free: Sabha; dhikr: DhikrState };

const empty = (): Both => ({ free: fresh(33, today()), dhikr: freshDhikr() });

const stored = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const read = (): Both => ({
  free: parseSabha(stored(SABHA_KEY), today()) ?? fresh(33, today()),
  dhikr: parseDhikr(stored(DHIKR_KEY), today()) ?? freshDhikr(),
});

/* one counter for the whole app: the desk and phone trees both read the same state */
let current: Both | null = null;
let server: Both | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function snapshot(): Both {
  if (!current) current = read();
  return current;
}

// the server and the first paint: one object, so React sees it stand still
const unread = () => current ?? (server ??= empty());

/** writes only the record that changed */
function commit(next: Both) {
  const was = snapshot();
  current = next;
  try {
    if (next.free !== was.free) localStorage.setItem(SABHA_KEY, JSON.stringify(next.free));
    if (next.dhikr !== was.dhikr) localStorage.setItem(DHIKR_KEY, JSON.stringify(next.dhikr));
  } catch {
    /* keeps counting for this visit */
  }
  emit();
}

/** the counter on screen, changed by `run` */
function change(run: (c: Sabha) => Sabha): Sabha {
  const s = snapshot();
  const { mode, each } = s.dhikr;
  const pick = shownPick(s.dhikr.pick);
  const next = run(mode === 'dhikr' ? counterOf(s.dhikr, pick, today()) : s.free);
  commit(mode === 'dhikr' ? { ...s, dhikr: { ...s.dhikr, each: { ...each, [pick]: next } } } : { ...s, free: next });
  return next;
}

const choose = (part: Partial<Pick<DhikrState, 'mode' | 'pick'>>) => {
  const s = snapshot();
  commit({ ...s, dhikr: { ...s.dhikr, ...part } });
};

function useSabha() {
  const state = useSyncExternalStore(
    (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    snapshot,
    unread
  );
  const [justDone, setJustDone] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    current = read();
    emit();
  }, []);

  const tap = useCallback(() => {
    const next = change((c) => tapped(c, today()));
    if (next.count === 0) {
      setJustDone(true);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setJustDone(false), 1600);
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([18, 60, 18]);
        } catch {
          /* ignore */
        }
      }
    }
  }, []);

  const setTarget = useCallback((target: Target) => {
    change((c) => ({ ...c, target, count: 0 }));
  }, []);

  const reset = useCallback(() => void change(restarted), []);
  // the overall count is both modes, so its clear is too
  const clearTotal = useCallback(() => {
    const { free, dhikr } = snapshot();
    const each = Object.fromEntries(Object.entries(dhikr.each).map(([id, c]) => [id, totalCleared(c)]));
    commit({ free: totalCleared(free), dhikr: { ...dhikr, each } });
  }, []);

  // the «done» badge belongs to the counter it was earned on
  const at = state.dhikr.mode === 'dhikr' ? shownPick(state.dhikr.pick) : 'free';
  useEffect(() => setJustDone(false), [at]);

  return { state, at, tap, setTarget, reset, clearTotal, justDone };
}

function Beads({ count, target }: { count: number; target: number }) {
  const R = 46;
  const beads = Array.from({ length: target }, (_, i) => {
    const a = (i / target) * Math.PI * 2 - Math.PI / 2;
    return { i, x: 50 + R * Math.cos(a), y: 50 + R * Math.sin(a), on: i < count };
  });
  return (
    <svg className="sabha-ring" viewBox="0 0 100 100" aria-hidden="true">
      {beads.map((b) => (
        <circle key={b.i} cx={b.x} cy={b.y} r={target <= 33 ? 1.7 : 1.1} className={`sabha-bead${b.on ? ' is-on' : ''}`} />
      ))}
    </svg>
  );
}

/** longer pieces are set smaller; all of them share one box, so it never changes height */
const size = (text: string) => (text.length > 90 ? ' is-longest' : text.length > 45 ? ' is-long' : '');

function DhikrCard({ dhikr, pick, shown }: { dhikr: DhikrTexts; pick: string; shown: boolean }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const close = useCallback(() => setOpen(false), []);

  return (
    <div className="dhikr-slot">
      <button
        type="button"
        ref={trigger}
        className={`adhkar-card dhikr-card${shown ? '' : ' is-away'}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="dhikr-stack">
          {PIECES.map(({ id }) => (
            <span key={id} className={`dhikr-text${size(dhikr.text[id])}${id === pick ? ' is-on' : ''}`}>{dhikr.text[id]}</span>
          ))}
        </span>
        <span className="dhikr-src">{dhikr.source}<IconChevron className="dhikr-chev" /></span>
      </button>
      {shown ? null : <span className="sabha-kicker">اضغط على الدايرة</span>}

      <Menu open={open && shown} anchor={trigger} onClose={close} width={380} title="اختار الذكر">
        <div className="reciter-menu dhikr-list" role="listbox" aria-label="اختار الذكر">
          {PIECES.map(({ id }) => (
            <button
              key={id}
              type="button"
              role="option"
              aria-selected={id === pick}
              className={`reciter-row${id === pick ? ' is-on' : ''}`}
              onClick={() => { choose({ pick: id }); close(); trigger.current?.focus(); }}
            >
              <span>{dhikr.text[id]}</span>
              {id === pick ? <span className="reciter-tick" aria-hidden="true" /> : null}
            </button>
          ))}
        </div>
      </Menu>
    </div>
  );
}

const MODES: [Mode, string][] = [['free', 'سبحة حرة'], ['dhikr', 'سبحة ذكر']];

function Sabha({ mode, dhikr }: { mode: 'desk' | 'mob'; dhikr: DhikrTexts }) {
  const { state, at, tap, setTarget, reset, clearTotal, justDone } = useSabha();
  // both clears ask once more, and only one can be waiting
  const [armed, setArmed] = useState<'reset' | 'total' | null>(null);
  const confirm = (what: 'reset' | 'total', run: () => void) => () => {
    if (armed === what) run();
    setArmed(armed === what ? null : what);
  };

  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(null), 3000);
    return () => window.clearTimeout(t);
  }, [armed]);
  // a waiting clear never follows to another counter
  useEffect(() => setArmed(null), [at]);

  const inDhikr = state.dhikr.mode === 'dhikr';
  const pick = shownPick(state.dhikr.pick);
  const { count, target, laps, total } = inDhikr ? counterOf(state.dhikr, pick, today()) : state.free;
  const n = (v: number) => <bdi className="mock-num">{v.toLocaleString('en-US')}</bdi>;

  const head =
    mode === 'desk' ? (
      <header className="desk-b-head">
        <div className="desk-b-head-text">
          <h1>السبحة</h1>
          <p>عدّاد التسبيح · محفوظ على جهازك</p>
        </div>
      </header>
    ) : (
      <NavBar back title="السبحة" sub="عدّاد التسبيح · محفوظ على جهازك" />
    );

  return (
    <>
    {head}
    <div className={`sabha sabha-${mode}${justDone ? ' is-done' : ''}`}>
      <div className="sabha-targets sabha-modes" role="group" aria-label="نوع السبحة">
        {MODES.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`sabha-target${state.dhikr.mode === id ? ' is-on' : ''}`}
            aria-pressed={state.dhikr.mode === id}
            onClick={() => { if (id !== state.dhikr.mode) choose({ mode: id }); }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="sabha-tally note-card">
        <p><span>خلصت</span> {n(laps)}</p>
        <p><span>{inDhikr ? 'الذكر ده' : 'الحرة'}</span> {n(total)}</p>
        <p><span>الكلي</span> {n(overall(state.free, state.dhikr))}</p>
      </div>

      <DhikrCard dhikr={dhikr} pick={pick} shown={inDhikr} />

      <button type="button" className="sabha-stage" onClick={tap} aria-label={`سبّح، العدد ${count} من ${target}`}>
        <Beads count={count} target={target} />
        <span className="sabha-count">
          <bdi className="mock-num">{count}</bdi>
          <span className="sabha-of">من {target}</span>
        </span>
        {justDone ? <span className="sabha-done"><IconCheck /> تمّ {target}</span> : null}
      </button>

      <div className="sabha-foot">
        <div className="sabha-targets" role="group" aria-label="الهدف">
          {(inDhikr ? targetsFor(pick) : [33, 99]).map((t) => (
            <button
              key={t}
              type="button"
              className={`sabha-target${target === t ? ' is-on' : ''}`}
              aria-pressed={target === t}
              onClick={() => { if (t !== target) setTarget(t); }}
            >
              <bdi className="mock-num">{t}</bdi>
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`sabha-reset${armed === 'reset' ? ' is-armed' : ''}`}
          onClick={confirm('reset', reset)}
        >
          {armed === 'reset' ? 'امسح العدّ والمرات؟' : 'ابدأ من الأول'}
        </button>
        {/* under the other clear, so neither question moves anything */}
        <button
          type="button"
          className={`sabha-reset sabha-clear${armed === 'total' ? ' is-armed' : ''}`}
          onClick={confirm('total', clearTotal)}
        >
          {armed === 'total' ? 'متأكد؟ صفّر الكلي' : 'صفّر العدد الكلي'}
        </button>
      </div>
      <p className="sabha-note note-card">العدد محفوظ على جهازك، ولو قفلت الصفحة وفتحتها تاني هتلاقيه زي ما هو.</p>
    </div>
    </>
  );
}

export default function SabhaClient({ dhikr }: { dhikr: DhikrTexts }) {
  return <Screen desktop={<Sabha mode="desk" dhikr={dhikr} />} mobile={<Sabha mode="mob" dhikr={dhikr} />} />;
}
