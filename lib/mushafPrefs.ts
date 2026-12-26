// the mushaf's own two settings: the screen kept awake, and the page dimmed for
// night reading. no hooks here but the one that reads them
import { useSyncExternalStore } from 'react';

export const AWAKE_KEY = 'sohba.mushaf.awake';
export const DIM_KEY = 'sohba.mushaf.dim';

/** how much black is laid over the sheet at each step. the darkest keeps every
    page colour at 7:1 (tests/content/mushafPrefs.test.ts) */
export const DIM_ALPHA = [0, 0.06, 0.12, 0.18, 0.24] as const;
export const DIM_MAX = DIM_ALPHA.length - 1;

/** off by default: anything odd is off */
export const parseDim = (raw: string | null) => {
  const n = Number(raw);
  return raw !== null && /^\d$/.test(raw) && n <= DIM_MAX ? n : 0;
};

const listeners = new Set<() => void>();
const get = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const set = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* kept for this visit only */
  }
  held.set(key, value);
  listeners.forEach((fn) => fn());
};
// what was chosen on this visit, in case storage refused it
const held = new Map<string, string>();
const read = (key: string) => held.get(key) ?? get(key);

const subscribe = (fn: () => void) => {
  const onStorage = () => { held.clear(); fn(); };
  listeners.add(fn);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
};

export const useDim = () => useSyncExternalStore(subscribe, () => parseDim(read(DIM_KEY)), () => 0);
export const setDim = (n: number) => set(DIM_KEY, String(n));

/** on by default */
export const useAwake = () => useSyncExternalStore(subscribe, () => read(AWAKE_KEY) !== '0', () => true);
export const setAwake = (on: boolean) => set(AWAKE_KEY, on ? '1' : '0');
