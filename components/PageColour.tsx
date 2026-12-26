'use client';
import { useRef, useState } from 'react';
import { PAGE_COLOURS } from '@/lib/pageColour';
import { setPageColour, usePageColour } from '@/lib/prefs';
import { Choice, Group } from './Grouped';
import Menu from './Menu';

/** a small piece of the page in its real colours: paper, ink and the frame */
const Swatch = ({ id }: { id: string }) => <span className="mp-swatch" data-mushaf={id} aria-hidden="true" />;

/** the mushaf's own button: its icon is the page as it is now */
export default function PageColourButton({ className }: { className: string }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const id = usePageColour();
  const current = PAGE_COLOURS.find((o) => o.id === id)!;
  return (
    <>
      <button
        type="button"
        ref={trigger}
        className={`mp-btn ${className}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`لون الصفحة: ${current.label}`}
        title="لون الصفحة"
        onClick={() => setOpen((o) => !o)}
      >
        <Swatch id={id} />
      </button>
      <Menu open={open} anchor={trigger} onClose={() => setOpen(false)} width={250} title="لون الصفحة">
        <div className="reciter-menu" role="listbox" aria-label="لون الصفحة">
          {PAGE_COLOURS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="option"
              aria-selected={o.id === id}
              className={`reciter-row mp-row${o.id === id ? ' is-on' : ''}`}
              onClick={() => { setPageColour(o.id); setOpen(false); }}
            >
              <Swatch id={o.id} />
              <span>{o.label}</span>
              {o.id === id ? <span className="reciter-tick" aria-hidden="true" /> : null}
            </button>
          ))}
        </div>
      </Menu>
    </>
  );
}

/** the setting on a wide screen */
export function PageColourField() {
  const id = usePageColour();
  return (
    <div className="set-field">
      <span className="set-label"><b>لون الصفحة</b><i>ورقة المصحف بس، ونفس اللون في النهار والليل</i></span>
      <div className="mp-grid">
        {PAGE_COLOURS.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`set-font mp-tile${id === o.id ? ' is-on' : ''}`}
            aria-pressed={id === o.id}
            onClick={() => setPageColour(o.id)}
          >
            <Swatch id={o.id} />
            <b>{o.label}</b>
          </button>
        ))}
      </div>
    </div>
  );
}

/** the setting on a phone */
export function PageColourGroup() {
  const id = usePageColour();
  return (
    <Group label="لون الصفحة" note="ورقة المصحف بس، ونفس اللون في النهار والليل">
      {PAGE_COLOURS.map((o) => (
        <Choice key={o.id} title={<span className="mp-title"><Swatch id={o.id} />{o.label}</span>} on={id === o.id} onPick={() => setPageColour(o.id)} />
      ))}
    </Group>
  );
}
