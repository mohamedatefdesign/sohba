'use client';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

type Box = { top: number; right: number; width: number; maxH: number };

/**
 * A menu is drawn at the end of <body> in viewport coordinates: no card's
 * transform, overflow or stacking order can move it, cut it, or paint over it.
 * It sits against its trigger, flips above when the space below is short, and
 * never grows past the screen — the list inside scrolls instead.
 */
export default function Menu({
  open,
  anchor,
  onClose,
  width,
  className,
  children,
}: {
  open: boolean;
  anchor: RefObject<HTMLElement | null>;
  onClose: () => void;
  /** preferred width; defaults to the trigger width plus room for the text */
  width?: number;
  className?: string;
  children: ReactNode;
}) {
  const [box, setBox] = useState<Box | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const el = anchor.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const w = Math.round(Math.min(Math.max(width ?? r.width + 120, 250), Math.min(380, vw - 24)));
      // the menu hangs from the trigger's own edge, and never leaves the screen
      const right = Math.round(Math.min(Math.max(12, vw - r.right), Math.max(12, vw - w - 12)));
      const below = Math.round(vh - r.bottom - 12);
      const above = Math.round(r.top - 12);
      const belowEnough = below >= 300;
      const maxH = Math.max(180, Math.min(420, belowEnough ? below : above));
      const top = belowEnough ? Math.round(r.bottom + 8) : Math.max(12, Math.round(r.top - 8 - maxH));
      setBox({ top, right, width: w, maxH });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, anchor, width]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: Event) => {
      const t = e.target as Node;
      if (layer.current?.contains(t)) return;
      if (anchor.current?.contains(t)) return; // the trigger closes it itself
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, anchor, onClose]);

  if (!open) return null;
  return createPortal(
    <div
      ref={layer}
      className={`menu-layer${className ? ` ${className}` : ''}`}
      style={box ? { top: box.top, right: box.right, width: box.width, maxHeight: box.maxH } : { opacity: 0, pointerEvents: 'none' }}
    >
      {children}
    </div>,
    document.body,
  );
}
