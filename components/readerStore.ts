'use client';
// the reader's one state. the shell renders a screen twice (wide and phone), so
// the place, the pending advance and the undo history cannot live in either.
import { useSyncExternalStore } from 'react';
import { TRACKING, autoTick } from '@/lib/mine/schemas';
import { save } from '@/lib/mine/use';
import { chapterItem } from '@/lib/mine/worship';
import { getPlace } from '@/lib/place';
import { placeDay } from '@/lib/prayer';
import { READER_KEY, START, countOne, fitTo, moveTo, needed, parseSaved, uncount, type Progress, type Saved, type View } from '@/lib/reader';
import { placeNow } from '@/lib/time';

/** the moment a finished dhikr stays before the next one comes */
export const ADVANCE_MS = 1200;

type State = { saved: Saved; pending: string | null };

let state: State | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const history = new Map<string, number[]>();
const listeners = new Set<() => void>();

const today = () => placeNow(new Date(), getPlace().tz).dateKey;

function read(): State {
  const day = today();
  if (state?.saved.day === day) return state;
  let raw: string | null = null;
  try {
    raw = state ? JSON.stringify(state.saved) : localStorage.getItem(READER_KEY);
  } catch {
    /* blocked storage: memory only */
  }
  history.clear();
  state = { saved: parseSaved(raw, day), pending: null };
  return state;
}

function set(saved: Saved, pending: string | null) {
  state = { saved, pending };
  try {
    localStorage.setItem(READER_KEY, JSON.stringify(saved));
  } catch {
    /* private mode: the place still holds for this visit */
  }
  listeners.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

/** null on the server and while hydrating */
export const useReader = () => useSyncExternalStore(subscribe, read, () => null);

function change(slug: string, counts: (number | null)[], fn: (p: Progress) => Progress, pending: string | null = null) {
  const { saved } = read();
  const next = fn(fitTo(saved.chapters[slug], counts));
  set({ ...saved, chapters: { ...saved.chapters, [slug]: next } }, pending);
}

export function stay() {
  clearTimeout(timer);
  if (state?.pending) set(state.saved, null);
}

export function go(slug: string, counts: (number | null)[], to: number) {
  clearTimeout(timer);
  change(slug, counts, (p) => moveTo(p, to, counts.length));
}

/** a chapter read to its end ticks its item in «عبادتي». other lists are not one */
function tickWorship(slug: string) {
  const now = new Date();
  const times = placeDay(now);
  const clock = placeNow(now, getPlace().tz);
  const item = times ? chapterItem(slug, clock.minuteOfDay, times) : null;
  if (item) save(TRACKING, (t) => autoTick(t, clock.dateKey, item));
}

export function count(slug: string, counts: (number | null)[]) {
  const now = fitTo(read().saved.chapters[slug], counts);
  const { next, finished } = countOne(now, counts);
  // a finished dhikr: the button now means «the next one»
  if (next === now) return go(slug, counts, now.at + 1);
  history.set(slug, [...(history.get(slug) ?? []), now.at]);
  clearTimeout(timer);
  change(slug, counts, () => next, finished ? slug : null);
  if (finished && counts.every((c, i) => next.done[i] >= needed(c))) tickWorship(slug);
  if (finished) {
    timer = setTimeout(() => go(slug, counts, now.at + 1), ADVANCE_MS);
    try { navigator.vibrate?.(18); } catch { /* no motor */ }
  }
}

export function undo(slug: string, counts: (number | null)[]) {
  clearTimeout(timer);
  const last = history.get(slug)?.pop();
  change(slug, counts, (p) => uncount(p, last));
}

export function restart(slug: string, counts: (number | null)[]) {
  clearTimeout(timer);
  history.delete(slug);
  change(slug, counts, () => fitTo(START, counts));
}

export function setView(view: View) {
  clearTimeout(timer);
  set({ ...read().saved, view }, null);
}
