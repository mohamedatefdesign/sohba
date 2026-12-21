'use client';
import { useEffect, useState } from 'react';

/** true once `active` has been true for `ms` without changing: the wait is too long to be silent */
export function useSlow(active: boolean, ms = 25000) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!active) {
      setSlow(false);
      return;
    }
    const t = setTimeout(() => setSlow(true), ms);
    return () => clearTimeout(t);
  }, [active, ms]);
  return slow;
}

/** the shape of what is coming, so nothing jumps when it lands */
export function Skeleton({ rows = 4, h = 64, className = '' }: { rows?: number; h?: number; className?: string }) {
  return (
    <div className={`skel ${className}`} role="status" aria-live="polite">
      <span className="sr-only">بنجهّز المحتوى</span>
      {Array.from({ length: rows }).map((_, i) => (
        <span key={i} className="skel-row" style={{ height: h }} aria-hidden="true" />
      ))}
    </div>
  );
}

export function LoadFail({ onRetry, note = 'البيانات ما وصلتش' }: { onRetry: () => void; note?: string }) {
  return (
    <div className="skel-fail" role="alert">
      <span>{note} — جرّب تاني.</span>
      <button type="button" onClick={onRetry}>إعادة المحاولة</button>
    </div>
  );
}
