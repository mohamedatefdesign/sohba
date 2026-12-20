'use client';
import { useRef, useState } from 'react';
import { RECITERS } from './live';
import Menu from './Menu';

type Props = { value: string; onChange: (id: string) => void; variant: 'menu' | 'inline' };

// one choice out of 13: a trigger that states the current pick, and the list
// itself only when asked for. Two shapes so he can pick the one he likes.
export default function ReciterPicker({ value, onChange, variant }: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const current = RECITERS.find((r) => r.id === value) ?? RECITERS[0];

  const pick = (id: string) => {
    onChange(id);
    setOpen(false);
  };

  return (
    // the wrapper's own class must not be reciter-menu / reciter-grid: those
    // names style the dropdown panel, and sharing them drew a box round the row
    <div className={`reciter reciter-v-${variant}${open ? ' is-open' : ''}`}>
      <button
        type="button"
        ref={trigger}
        className="reciter-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="reciter-key">المقرئ</span>
        <b className="reciter-value">{current.name}</b>
        <span className="reciter-caret" aria-hidden="true" />
      </button>

      <Menu open={open} anchor={trigger} onClose={() => setOpen(false)} width={variant === 'inline' ? 300 : 260}>
        {variant === 'inline' ? (
          <div className="reciter-grid" role="listbox" aria-label="المقرئ">
            {RECITERS.map((r) => (
              <button
                key={r.id}
                type="button"
                role="option"
                aria-selected={r.id === value}
                className={`reciter-chip${r.id === value ? ' is-on' : ''}`}
                onClick={() => pick(r.id)}
              >
                {r.name}
              </button>
            ))}
          </div>
        ) : (
          <div className="reciter-menu" role="listbox" aria-label="المقرئ">
            {RECITERS.map((r) => (
              <button
                key={r.id}
                type="button"
                role="option"
                aria-selected={r.id === value}
                className={`reciter-row${r.id === value ? ' is-on' : ''}`}
                onClick={() => pick(r.id)}
              >
                <span>{r.name}</span>
                {r.id === value ? <span className="reciter-tick" aria-hidden="true" /> : null}
              </button>
            ))}
          </div>
        )}
      </Menu>
    </div>
  );
}
