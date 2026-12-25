'use client';
import { useState, type ReactNode } from 'react';
import { CITIES, setPlace, usePlace } from '@/lib/place';
import BottomSheet from './BottomSheet';
import { IconCheck, IconChevron } from './icons';

/** an inset grouped list: a label, the rows in one box, a note under them */
export function Group({ label, note, long, children }: { label?: string; note?: ReactNode; /** can grow past a screen: a solid surface, not glass */ long?: boolean; children: ReactNode }) {
  return (
    <section className="grp">
      {label ? <h2 className="grp-label">{label}</h2> : null}
      <div className={`grp-box${long ? ' is-long' : ''}`}>
        {children}
        {note ? <p className="grp-note">{note}</p> : null}
      </div>
    </section>
  );
}

export function Switch({ label, on, onToggle }: { label: ReactNode; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="grp-row" onClick={onToggle}>
      <span className="grp-text"><b>{label}</b></span>
      <span className="grp-switch" aria-hidden="true"><i /></span>
    </button>
  );
}

export function Choice({ title, note, extra, on, onPick }: { title: ReactNode; note?: ReactNode; extra?: ReactNode; on: boolean; onPick: () => void }) {
  return (
    <button type="button" className="grp-row" aria-pressed={on} onClick={onPick}>
      <span className="grp-text"><b>{title}</b>{note ? <i>{note}</i> : null}{extra}</span>
      <span className="grp-check" aria-hidden="true">{on ? <IconCheck /> : null}</span>
    </button>
  );
}

export function CitySheet({ onClose }: { onClose: () => void }) {
  const place = usePlace();
  return (
    <BottomSheet title="المدينة" onClose={onClose}>
      <div className="reciter-menu" role="listbox" aria-label="المدينة">
        {CITIES.map((c) => (
          <button
            key={c.id}
            type="button"
            role="option"
            aria-selected={c.id === place.id}
            className={`reciter-row${c.id === place.id ? ' is-on' : ''}`}
            onClick={() => { setPlace({ ...c, source: 'manual' }); onClose(); }}
          >
            <span>{c.label}</span>
            {c.id === place.id ? <span className="reciter-tick" aria-hidden="true" /> : null}
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}

export function CityRow() {
  const place = usePlace();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="grp-row" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className="grp-text"><b>المدينة</b></span>
        <span className="grp-value">{CITIES.find((c) => c.id === place.id)?.label ?? place.label}</span>
        <IconChevron className="grp-chev" />
      </button>
      {open ? <CitySheet onClose={() => setOpen(false)} /> : null}
    </>
  );
}
