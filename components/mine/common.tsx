'use client';
// what the four «بتاعي» screens share
import NavBar from '@/components/NavBar';
import Screen from '@/components/Screen';
import { FAILURE_TEXT, type Result } from '@/lib/mine/store';

export function MyScreen({ title, sub, up, children }: {
  title: string;
  sub: string;
  /** a level inside the screen */
  up?: { label: string; onUp: () => void } | null;
  children: React.ReactNode;
}) {
  return (
    <Screen
      desktop={
        <>
          <header className="desk-b-head">
            <div className="desk-b-head-text">
              {up ? <button type="button" className="adhkar-back" onClick={up.onUp}>› {up.label}</button> : null}
              <h1>{title}</h1>
              <p>{sub}</p>
            </div>
          </header>
          <div className="my-wrap">{children}</div>
        </>
      }
      mobile={
        <>
          <NavBar back up={up ?? null} title={title} sub={sub} />
          <div className="my-wrap">{children}</div>
        </>
      }
    />
  );
}

export const failure = (r: Result) => (r.ok ? '' : FAILURE_TEXT[r.why]);

export const Alert = ({ text }: { text: string }) => (text ? <p className="adhkar-card my-alert" role="alert">{text}</p> : null);

/** the way back after a delete. it stays until the next one */
export function Undo({ label, onUndo }: { label: string; onUndo: () => void }) {
  return (
    <div className="set-card my-glass my-undo" role="status">
      <span>{label}</span>
      <button type="button" className="rd-btn" onClick={onUndo}>رجّعه</button>
    </div>
  );
}
