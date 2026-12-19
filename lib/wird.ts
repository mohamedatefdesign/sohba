'use client';
import { useEffect, useState } from 'react';

export type Plan = 'khatma' | 'fixed';
export type DayRecord = { chunks: number[]; adhkar: number; tasbih: number };
export type WirdState = { plan: Plan; start: string; days: Record<string, DayRecord> };

const KEY = 'sohba.wird.v2';
const listeners = new Set<(s: WirdState) => void>();
let cache: WirdState | null = null;

export const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const empty = (): WirdState => ({ plan: 'khatma', start: todayKey(), days: {} });

export function readWird(): WirdState {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? { ...empty(), ...(JSON.parse(raw) as Partial<WirdState>) } : empty();
    if (!cache.days) cache.days = {};
  } catch {
    cache = empty();
  }
  return cache;
}

export function writeWird(next: WirdState) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode: memory only */
  }
  listeners.forEach((l) => l(next));
}

export function updateToday(fn: (day: DayRecord) => DayRecord) {
  const state = readWird();
  const key = todayKey();
  const day = state.days[key] ?? { chunks: [], adhkar: 0, tasbih: 0 };
  writeWird({ ...state, days: { ...state.days, [key]: fn(day) } });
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
  return state;
}

/** Days since the plan started, 0 for the first day. */
export function dayIndex(start: string) {
  const a = new Date(start + 'T00:00:00');
  const b = new Date(todayKey() + 'T00:00:00');
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 86400000));
}
