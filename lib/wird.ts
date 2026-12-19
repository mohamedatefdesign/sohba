'use client';
import { useEffect, useState } from 'react';

export type WirdState = { quran: boolean; adhkar: boolean; tasbih: boolean };
const KEY = 'sohba.wird.v1';
const EMPTY: WirdState = { quran: false, adhkar: false, tasbih: false };

let cache: WirdState | null = null;
const listeners = new Set<(s: WirdState) => void>();

export function readWird(): WirdState {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<WirdState>) } : { ...EMPTY };
  } catch {
    cache = { ...EMPTY };
  }
  return cache;
}

export function writeWird(next: WirdState) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode: keep it in memory */
  }
  listeners.forEach((l) => l(next));
}

export function useWird() {
  const [state, setState] = useState<WirdState | null>(null);
  useEffect(() => {
    setState(readWird());
    const l = (s: WirdState) => setState(s);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return { wird: state, setWird: writeWird };
}

export const WIRD_PARTS = [
  { key: 'quran', name: 'قرآن', cta: 'اقرأ' },
  { key: 'adhkar', name: 'أذكار', cta: 'ابدأ' },
  { key: 'tasbih', name: 'تسبيح', cta: 'ابدأ' },
] as const;
