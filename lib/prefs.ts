import { useSyncExternalStore } from 'react';
import { PAGE_COLOUR_KEY, parsePageColour, type PageColourId } from '@/lib/pageColour';
import { NO_PHOTOS, PHOTOS_KEY, parsePhotoChoice, type PhotoChoice, type PhotoMode, type PhotoSet } from '@/lib/photos';

// what the app remembers about the person using it: a name and a calculation
// method. Both live on the device only, no account, no server.
const NAME_KEY = 'sohba.name';
const METHOD_KEY = 'sohba.method';
const FONT_KEY = 'sohba.font';
const THEME_KEY = 'sohba.theme';
const THEME_AUTO_KEY = 'sohba.theme.auto';
const TYPE_KEY = 'sohba.type';

export type MethodId = 'auto' | 'egypt' | 'umm' | 'mwl' | 'isna' | 'karachi';
export type FontId = 'plex' | 'amiri' | 'cairo';
export type ThemeId = 'classic' | 'day' | 'night';
export type TypeId = 'sm' | 'md' | 'lg' | 'xl';

export const FONT_OPTIONS: { id: FontId; label: string; note: string }[] = [
  { id: 'plex', label: 'الافتراضي', note: 'IBM Plex Sans Arabic — خط حديث واسع الحروف، الأوضح في الأحجام الصغيرة' },
  { id: 'amiri', label: 'نسخ تقليدي', note: 'Amiri — نسخ بخط المصاحف، أهدأ وأقرب للطباعة' },
  { id: 'cairo', label: 'كايرو', note: 'Cairo — خط واجهة عصري واضح، يطبّق على الواجهة والأحاديث والأذكار (المصحف يفضل بخطه العثماني)' },
];

// the skin of the app. classic is the original dark olive look, untouched.
export const THEME_OPTIONS: { id: ThemeId; label: string; note: string }[] = [
  { id: 'classic', label: 'الحالي', note: 'التصميم الأساسي كما هو — زيتوني غامق وذهبي' },
  { id: 'day', label: 'نهار', note: 'ضباب طبيعة زيتوني، تدرّج غامق فوقه، وكروت زجاج بحدود فاتحة' },
  { id: 'night', label: 'ليل', note: 'صورة ليلية للمسجد بالهلال والنجوم، وكروت زجاج غامقة' },
];

// how big the interface reads. one multiplier drives the whole UI scale, so a
// screen never has to be re-tuned: the mushaf's page lines are not on this scale
export const TYPE_OPTIONS: { id: TypeId; label: string; note: string; scale: number }[] = [
  { id: 'sm', label: 'صغير', note: 'أصغر بـ٨٪ — مساحة أكبر على الشاشة', scale: 0.92 },
  { id: 'md', label: 'عادي', note: 'المقاس الحالي', scale: 1 },
  { id: 'lg', label: 'كبير', note: 'أكبر بـ٢٠٪', scale: 1.2 },
  { id: 'xl', label: 'كبير جداً', note: 'أكبر بـ٤٠٪ — أوضح قراءة', scale: 1.4 },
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
let theme: ThemeId = 'classic';
let themeAuto = false;
let type: TypeId = 'md';
let photos: PhotoChoice = NO_PHOTOS;
let pageColour: PageColourId = 'original';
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
    if (f === 'amiri' || f === 'plex' || f === 'cairo') font = f;
    const t = localStorage.getItem(THEME_KEY);
    if (t && THEME_OPTIONS.some((o) => o.id === t)) theme = t as ThemeId;
    themeAuto = localStorage.getItem(THEME_AUTO_KEY) === '1';
    const ty = localStorage.getItem(TYPE_KEY);
    if (ty && TYPE_OPTIONS.some((o) => o.id === ty)) type = ty as TypeId;
    photos = parsePhotoChoice(localStorage.getItem(PHOTOS_KEY));
    pageColour = parsePageColour(localStorage.getItem(PAGE_COLOUR_KEY));
  } catch {
    /* defaults stand */
  }
  // whoever is already rendered reads these on mount, before this load ran:
  // tell them the stored values are in
  emit();
}

export const getName = () => name;
export const getMethodId = () => method;
export const getFontId = () => font;
export const getThemeId = () => theme;
export const getThemeAuto = () => themeAuto;
export const getTypeId = () => type;
export const getPhotoChoice = () => photos;
export const getPageColour = () => pageColour;

export function setPageColour(c: PageColourId) {
  pageColour = c;
  if (c === 'original') delete document.body.dataset.mushaf;
  else document.body.dataset.mushaf = c;
  try {
    localStorage.setItem(PAGE_COLOUR_KEY, c);
  } catch {
    /* the colour still holds for this visit */
  }
  emit();
}

/** keeps `id` as this set's photo for this mode; null goes back to the original look */
export function setPhoto(set: PhotoSet, mode: PhotoMode, id: string | null) {
  const next = { ...photos[set] };
  if (id) next[mode] = id;
  else delete next[mode];
  photos = { ...photos, [set]: next };
  try {
    localStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
  } catch {
    /* ignore */
  }
  emit();
}

export function setThemeId(t: ThemeId) {
  theme = t;
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {
    /* ignore */
  }
  emit();
}

export function setThemeAuto(v: boolean) {
  themeAuto = v;
  try {
    localStorage.setItem(THEME_AUTO_KEY, v ? '1' : '0');
  } catch {
    /* ignore */
  }
  emit();
}

export function setFontId(f: FontId) {
  font = f;
  try {
    localStorage.setItem(FONT_KEY, f);
  } catch {
    /* ignore */
  }
  emit();
}

export function setTypeId(t: TypeId) {
  type = t;
  try {
    localStorage.setItem(TYPE_KEY, t);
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

/** false until the stored values are in: on the server and while hydrating too */
export const usePrefsLoaded = () => useSyncExternalStore(subscribe, () => loaded, () => false);
export const useName = () => useSyncExternalStore(subscribe, getName, () => '');
export const useMethodId = () => useSyncExternalStore(subscribe, getMethodId, () => 'auto' as MethodId);
export const useFontId = () => useSyncExternalStore(subscribe, getFontId, () => 'plex' as FontId);
export const useThemeId = () => useSyncExternalStore(subscribe, getThemeId, () => 'classic' as ThemeId);
export const useThemeAuto = () => useSyncExternalStore(subscribe, getThemeAuto, () => false);
export const useTypeId = () => useSyncExternalStore(subscribe, getTypeId, () => 'md' as TypeId);
export const usePhotoChoice = () => useSyncExternalStore(subscribe, getPhotoChoice, () => NO_PHOTOS);
export const usePageColour = () => useSyncExternalStore(subscribe, getPageColour, () => 'original' as PageColourId);
