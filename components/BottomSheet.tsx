'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { dragCloses } from './shellNav';

const FOCUSABLE = 'button:not(:disabled), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

// open sheets hold the page still; the last one to leave lets it go
let locks = 0;

/**
 * The phone's one sheet: grabber, drag down, backdrop, Escape, a focus trap
 * that gives focus back, and a page that does not scroll behind it. It follows
 * the visual viewport, so a search field stays above the keyboard.
 */
export default function BottomSheet({
  title,
  onClose,
  children,
  className,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const wrap = useRef<HTMLDivElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const drag = useRef<{ y: number; t: number; dy: number } | null>(null);

  useEffect(() => {
    const from = document.activeElement as HTMLElement | null;
    if (locks++ === 0) document.body.classList.add('has-sheet');
    const box = panel.current!;
    // the current choice comes into view; the search field is not focused, so
    // the keyboard only rises when asked for
    const on = box.querySelector<HTMLElement>('[aria-selected="true"]');
    on?.scrollIntoView({ block: 'center' });
    (on ?? box).focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current(); return; }
      if (e.key !== 'Tab') return;
      const all = Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!all.length) { e.preventDefault(); return; }
      const first = all[0];
      const last = all[all.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === box)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    // capture: a sheet closes before anything behind it hears Escape
    document.addEventListener('keydown', onKey, true);

    const vv = window.visualViewport;
    const follow = () => {
      const w = wrap.current;
      if (!w || !vv) return;
      w.style.height = `${vv.height}px`;
      w.style.top = `${vv.offsetTop}px`;
    };
    follow();
    vv?.addEventListener('resize', follow);
    vv?.addEventListener('scroll', follow);

    return () => {
      document.removeEventListener('keydown', onKey, true);
      vv?.removeEventListener('resize', follow);
      vv?.removeEventListener('scroll', follow);
      if (--locks === 0) document.body.classList.remove('has-sheet');
      if (from?.isConnected) from.focus({ preventScroll: true });
    };
  }, []);

  // drag the head of the sheet down to put it away
  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    drag.current = { y: e.clientY, t: e.timeStamp, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    panel.current!.classList.add('is-dragging');
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    d.dy = Math.max(0, e.clientY - d.y);
    panel.current!.style.transform = `translateY(${d.dy}px)`;
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const box = panel.current!;
    box.classList.remove('is-dragging');
    if (dragCloses(d.dy, e.timeStamp - d.t, box.offsetHeight)) close.current();
    else box.style.transform = '';
  };

  return createPortal(
    <div className="sheet-wrap" ref={wrap} dir="rtl">
      <div className="sheet-scrim" onClick={() => close.current()} />
      <div ref={panel} className={`sheet${className ? ` ${className}` : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <div className="sheet-head" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <span className="sheet-grabber" aria-hidden="true" />
          <b className="sheet-title">{title}</b>
          <button type="button" className="sheet-done" onClick={() => close.current()}>تم</button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
