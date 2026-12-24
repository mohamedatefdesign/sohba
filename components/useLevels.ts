'use client';
import { useLayoutEffect, useRef } from 'react';
import { levelScroll } from './shellNav';

/** the levels inside one screen: a new one opens at its head, going back finds the list where it was */
export function useLevels(depth: number) {
  const kept = useRef(levelScroll());
  const want = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (want.current === null) return;
    window.scrollTo(0, want.current);
    want.current = null;
  }, [depth]);
  return {
    down: () => { kept.current.down(window.scrollY); want.current = 0; },
    up: () => { want.current = kept.current.up(); },
  };
}
