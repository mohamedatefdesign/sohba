'use client';
import { useEffect, useRef, useState } from 'react';
import { RECITERS } from './live';

type Props = { value: string; onChange: (id: string) => void; variant: 'menu' | 'inline' };

// one choice out of 13: a trigger that states the current pick, and the list
// itself only when asked for. Two shapes so he can pick the one he likes.
export default function ReciterPicker({ value, onChange, variant }: Props) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number; maxH: number } | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const current = RECITERS.find((r) => r.id === value) ?? RECITERS[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // a panel anchored to the trigger, placed in the viewport so no card clips it
  useEffect(() => {
    if (!open) return;
    const place = () => {
      const el = trigger.current;
      if (!el || window.innerWidth <= 1024) {
        setPos(null);
        return;
      }
      const r = el.getBoundingClientRect();
      const right = Math.max(12, Math.round(window.innerWidth - r.right));
      const below = Math.round(window.innerHeight - r.bottom - 16);
      const above = Math.round(r.top - 24);
      // the panel takes the room that exists: below the trigger when there is
      // enough of it, otherwise above, and never taller than the space it has
      const belowEnough = below >= 340;
      const top = belowEnough ? Math.round(r.bottom + 8) : Math.max(12, r.top - 8 - Math.min(340, above));
      const maxH = Math.max(160, Math.min(340, belowEnough ? below : above));
      setPos({ top, right, maxH });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);

  const pick = (id: string) => {
    onChange(id);
    setOpen(false);
  };

  return (
    // the wrapper's own class must not be reciter-menu / reciter-grid: those
    // names style the dropdown panel, and sharing them drew a box round the row
    <div className={`reciter reciter-v-${variant}${open ? ' is-open' : ''}`} ref={box}>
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

      {open && variant === 'inline' && (
        <div className="reciter-grid" role="listbox" aria-label="المقرئ" style={pos ? { top: pos.top, right: pos.right, maxHeight: pos.maxH } : undefined}>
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
      )}

      {open && variant === 'menu' && (
        <div className="reciter-menu" role="listbox" aria-label="المقرئ" style={pos ? { top: pos.top, right: pos.right, maxHeight: pos.maxH } : undefined}>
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
    </div>
  );
}
