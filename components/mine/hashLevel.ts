'use client';
// a level inside a screen with an address of its own, so the system's Back works.
// the address carries an opaque id and never a name.
import { useSyncExternalStore } from 'react';

const CHANGED = 'sohba-level';
let pushed = false;

const subscribe = (fn: () => void) => {
  const events = ['popstate', 'hashchange', CHANGED];
  events.forEach((e) => window.addEventListener(e, fn));
  return () => events.forEach((e) => window.removeEventListener(e, fn));
};
const id = () => /^#l=([a-z]{8,24})$/.exec(window.location.hash)?.[1] ?? null;

export const useLevel = () => useSyncExternalStore(subscribe, id, () => null);

export function openLevel(to: string) {
  window.history.pushState(null, '', `#l=${to}`);
  pushed = true;
  window.dispatchEvent(new Event(CHANGED));
  window.scrollTo(0, 0);
}

export function closeLevel() {
  if (pushed) {
    pushed = false;
    window.history.back();
  } else {
    window.history.replaceState(null, '', window.location.pathname);
    window.dispatchEvent(new Event(CHANGED));
  }
}
