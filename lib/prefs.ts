import { useSyncExternalStore } from 'react';

// what the app remembers about the person using it: a name and a calculation
// method. Both live on the device only, no account, no server.
const NAME_KEY = 'sohba.name';
const METHOD_KEY = 'sohba.method';
const FONT_KEY = 'sohba.font';

export type MethodId = 'auto' | 'egypt' | 'umm' | 'mwl' | 'isna' | 'karachi';
export type FontId = 'plex' | 'amiri';

export const FONT_OPTIONS: { id: FontId; label: string; note: string }[] = [
  { id: 'plex', label: 'الافتراضي', note: 'IBM Plex Sans Arabic — خط حديث واسع الحروف، الأوضح في الأحجام الصغيرة' },
  { id: 'amiri', label: 'نسخ تقليدي', note: 'Amiri — نسخ بخط المصاحف، أهدأ وأقرب للطباعة' },
];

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
let font: FontId = 'plex';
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
    const f = localStorage.getItem(FONT_KEY);
    if (f === 'amiri' || f === 'plex') font = f;
    // whoever is already rendered reads these on mount, before this load ran:
    // tell them the stored values are in
    emit();
  } catch {
    /* defaults stand */
  }
}

export const getName = () => name;
export const getMethodId = () => method;
export const getFontId = () => font;

export function setFontId(f: FontId) {
  font = f;
  try {
    localStorage.setItem(FONT_KEY, f);
  } catch {
    /* ignore */
  }
  emit();
}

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
export const useFontId = () => useSyncExternalStore(subscribe, getFontId, () => 'plex' as FontId);
