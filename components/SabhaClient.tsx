'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Screen from './Screen';
import NavBar from './NavBar';
import { IconCheck } from './icons';
import { SABHA_KEY, fresh, parseSabha, restarted, tapped, totalCleared, type Sabha, type Target } from '@/lib/sabha';

const today = () => new Date().toDateString();

function read(): Sabha | null {
  try {
    return parseSabha(localStorage.getItem(SABHA_KEY), today());
  } catch {
    return null;
  }
}

/* one counter for the whole app: the desk and phone trees both read the same state */
let current: Sabha | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function snapshot(): Sabha {
  if (!current) current = read() ?? fresh(33, today());
  return current;
}

function commit(next: Sabha) {
  current = next;
  try {
    localStorage.setItem(SABHA_KEY, JSON.stringify(next));
  } catch {
    /* keeps counting for this visit */
  }
  emit();
}

function useSabha() {
  const state = useSyncExternalStore(
    (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    snapshot,
    () => current ?? fresh(33, today())
  );
  const [justDone, setJustDone] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    current = read() ?? fresh(33, today());
    emit();
  }, []);

  const tap = useCallback(() => {
    const next = tapped(snapshot(), today());
    commit(next);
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
    commit({ ...snapshot(), target, count: 0 });
  }, []);

  const reset = useCallback(() => commit(restarted(snapshot())), []);
  const clearTotal = useCallback(() => commit(totalCleared(snapshot())), []);

  return { state, tap, setTarget, reset, clearTotal, justDone };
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
        <circle key={b.i} cx={b.x} cy={b.y} r={target === 33 ? 1.7 : 1.1} className={`sabha-bead${b.on ? ' is-on' : ''}`} />
      ))}
    </svg>
  );
}

function Sabha({ mode }: { mode: 'desk' | 'mob' }) {
  const { state, tap, setTarget, reset, clearTotal, justDone } = useSabha();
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

  const { count, target, laps, total } = state;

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
      <div className="sabha-tally note-card">
        <p><span>خلصت</span> <bdi className="mock-num">{laps.toLocaleString('en-US')}</bdi></p>
        <p><span>العدد الكلي</span> <bdi className="mock-num">{total.toLocaleString('en-US')}</bdi></p>
        <button type="button" className={`sabha-clear${armed === 'total' ? ' is-armed' : ''}`} onClick={confirm('total', clearTotal)}>
          {armed === 'total' ? 'متأكد؟ صفّر الكلي' : 'صفّر العدد الكلي'}
        </button>
      </div>

      <span className="sabha-kicker">اضغط على الدايرة</span>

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
          {[33, 99].map((t) => (
            <button
              key={t}
              type="button"
              className={`sabha-target${target === t ? ' is-on' : ''}`}
              aria-pressed={target === t}
              onClick={() => { if (t !== target) setTarget(t as Target); }}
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
      </div>
      <p className="sabha-note note-card">العدد محفوظ على جهازك، ولو قفلت الصفحة وفتحتها تاني هتلاقيه زي ما هو.</p>
    </div>
    </>
  );
}

export default function SabhaClient() {
  return <Screen desktop={<Sabha mode="desk" />} mobile={<Sabha mode="mob" />} />;
}
