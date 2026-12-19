import { useSyncExternalStore } from 'react';

// what the app remembers about the person using it: a name and a calculation
// method. Both live on the device only, no account, no server.
const NAME_KEY = 'sohba.name';
const METHOD_KEY = 'sohba.method';

export type MethodId = 'auto' | 'egypt' | 'umm' | 'mwl' | 'isna' | 'karachi';

export const METHOD_OPTIONS: { id: MethodId; label: string }[] = [
  { id: 'auto', label: 'تلقائي حسب المدينة' },
  { id: 'egypt', label: 'الهيئة المصرية العامة للمساحة' },
  { id: 'umm', label: 'أم القرى' },
  { id: 'mwl', label: 'رابطة العالم الإسلامي' },
  { id: 'isna', label: 'الجمعية الإسلامية لأمريكا الشمالية' },
  { id: 'karachi', label: 'جامعة العلوم الإسلامية بكراتشي' },
];

let name = '';
let method: MethodId = 'auto';
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export function loadPrefs() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    name = (localStorage.getItem(NAME_KEY) ?? '').trim();
    const m = localStorage.getItem(METHOD_KEY);
    if (m && METHOD_OPTIONS.some((o) => o.id === m)) method = m as MethodId;
  } catch {
    /* defaults stand */
  }
}

export const getName = () => name;
export const getMethodId = () => method;

export function setName(v: string) {
  name = v.replace(/\s+/g, ' ').slice(0, 40);
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    /* the name still holds for this visit */
  }
  emit();
}

export function setMethodId(m: MethodId) {
  method = m;
  try {
    localStorage.setItem(METHOD_KEY, m);
  } catch {
    /* ignore */
  }
  emit();
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const useName = () => useSyncExternalStore(subscribe, getName, () => '');
export const useMethodId = () => useSyncExternalStore(subscribe, getMethodId, () => 'auto' as MethodId);
