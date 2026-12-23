'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import AppShell from './AppShell';
import { IconCheck } from './icons';

type Target = 33 | 99;
type State = { count: number; laps: number; target: Target; total: number; day: string };

const KEY = 'sohba.sabha.v1';
const today = () => new Date().toDateString();

function fresh(target: Target): State {
  return { count: 0, laps: 0, target, total: 0, day: today() };
}

function read(): State | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as State;
    if (typeof s?.count !== 'number') return null;
    if (s.day !== today()) return { ...fresh(s.target ?? 33), laps: s.laps ?? 0, total: s.total ?? 0 };
    return s;
  } catch {
    return null;
  }
}

/* one counter for the whole app: the desk and phone trees both read the same state */
let current: State | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function snapshot(): State {
  if (!current) current = read() ?? fresh(33);
  return current;
}

function commit(next: State) {
  current = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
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
    () => current ?? fresh(33)
  );
  const [justDone, setJustDone] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    current = read() ?? fresh(33);
    emit();
  }, []);

  const tap = useCallback(() => {
    const prev = snapshot();
    const count = prev.count + 1;
    const done = count >= prev.target;
    const next: State = done
      ? { ...prev, count: 0, laps: prev.laps + 1, total: prev.total + 1, day: today() }
      : { ...prev, count, total: prev.total + 1, day: today() };
    commit(next);
    if (done) {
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

  const reset = useCallback(() => {
    commit(fresh(snapshot().target));
  }, []);

  return { state, tap, setTarget, reset, justDone };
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
  const { state, tap, setTarget, reset, justDone } = useSabha();
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!confirmReset) return;
    const t = window.setTimeout(() => setConfirmReset(false), 3000);
    return () => window.clearTimeout(t);
  }, [confirmReset]);

  const count = state?.count ?? 0;
  const target = state?.target ?? 33;

  const head =
    mode === 'desk' ? (
      <header className="desk-b-head">
        <div className="desk-b-head-text">
          <h1>السبحة</h1>
          <p>عدّاد التسبيح · محفوظ على جهازك</p>
        </div>
      </header>
    ) : (
      <header className="mock-head">
        <div className="mock-head-text">
          <h1 className="mob-title">السبحة</h1>
          <p className="mob-sub">عدّاد التسبيح · محفوظ على جهازك</p>
        </div>
      </header>
    );

  return (
    <>
    {head}
    <div className={`sabha sabha-${mode}${justDone ? ' is-done' : ''}`}>
      <div className="sabha-top">
        <span className="sabha-kicker">اضغط على الدايرة</span>
        {state && state.laps > 0 ? <span className="sabha-laps">خلصت <bdi className="mock-num">{state.laps}</bdi> مرة</span> : null}
      </div>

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
          className={`sabha-reset${confirmReset ? ' is-armed' : ''}`}
          onClick={() => {
            if (confirmReset) {
              reset();
              setConfirmReset(false);
            } else {
              setConfirmReset(true);
            }
          }}
        >
          {confirmReset ? 'متأكد؟ امسح' : 'ابدأ من الأول'}
        </button>
      </div>
      <p className="sabha-note">العدد محفوظ على جهازك، ولو قفلت الصفحة وفتحتها تاني هتلاقيه زي ما هو.</p>
    </div>
    </>
  );
}

export default function SabhaClient() {
  return <AppShell active="/sabha" desktop={<Sabha mode="desk" />} mobile={<Sabha mode="mob" />} />;
}
