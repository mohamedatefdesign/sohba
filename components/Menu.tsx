'use client';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import BottomSheet from './BottomSheet';
import { usePhone } from './usePhone';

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
  title = '',
  children,
}: {
  /** the heading of the phone's sheet */
  title?: string;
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

  const phone = usePhone();

  useLayoutEffect(() => {
    if (!open || phone) return;
    const place = () => {
      const el = anchor.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const w = Math.round(Math.min(Math.max(width ?? r.width + 120, 250), Math.min(380, vw - 24)));
      // the menu hangs from the trigger's own edge, and never leaves the screen
      const right = Math.round(Math.min(Math.max(12, vw - r.right), Math.max(12, vw - w - 12)));
      // a trigger can sit partly or wholly off-screen; measure against the screen
      const t0 = Math.max(0, Math.min(vh, r.top));
      const b0 = Math.max(0, Math.min(vh, r.bottom));
      const below = Math.round(vh - b0 - 12);
      const above = Math.round(t0 - 12);
      const belowEnough = below >= 300;
      const maxH = Math.max(180, Math.min(420, belowEnough ? below : above));
      const wanted = belowEnough ? Math.round(b0 + 8) : Math.round(t0 - 8 - maxH);
      const top = Math.max(12, Math.min(wanted, vh - maxH - 12));
      setBox({ top, right, width: w, maxH });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, anchor, width, phone]);

  const placed = box !== null;
  useEffect(() => {
    if (!open || !placed || phone) return;
    const el = layer.current?.querySelector<HTMLElement>('input, [aria-selected="true"], button');
    el?.focus({ preventScroll: true });
    if (el?.getAttribute('aria-selected') === 'true') el.scrollIntoView({ block: 'nearest' });
  }, [open, placed, phone]);

  useEffect(() => {
    if (!open || phone) return;
    const onDown = (e: Event) => {
      const t = e.target as Node;
      if (layer.current?.contains(t)) return;
      if (anchor.current?.contains(t)) return; // the trigger closes it itself
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && !(e.key === 'Tab' && layer.current?.contains(e.target as Node))) return;
      // the layer lives at the end of <body>: leaving it any other way loses the reader's place
      if (e.key === 'Escape') { onClose(); anchor.current?.focus(); }
      else if (!layer.current?.querySelector('input')) { e.preventDefault(); onClose(); anchor.current?.focus(); }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, anchor, onClose, phone]);

  if (!open) return null;
  if (phone) {
    return <BottomSheet title={title} onClose={onClose} className={className}>{children}</BottomSheet>;
  }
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
