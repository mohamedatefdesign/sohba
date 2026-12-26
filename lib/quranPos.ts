// the reader's own place in the mushaf, kept two ways: the ayah last tapped, and
// the page last read
import { SURAHS, surahName } from './surahs';

export const QURAN_POS_KEY = 'sohba.quran.pos';
/** the last page read: {page, surah, pos, tap} */
export const QURAN_PAGE_KEY = 'sohba.quran.page';

/** the stored value, whatever it holds: a real ayah or nothing */
export function parsePos(raw: string | null) {
  try {
    const p = JSON.parse(raw ?? 'null') as { surah?: unknown; ayah?: unknown } | null;
    const s = SURAHS.find((x) => x.n === p?.surah);
    const a = p?.ayah;
    return s && typeof a === 'number' && Number.isInteger(a) && a >= 1 && a <= s.verses ? { surah: s.n, name: s.name, ayah: a } : null;
  } catch {
    return null;
  }
}

export type PageNote = {
  page: number;
  surah: number;
  /** the tapped ayah as it stood when this was written: «surah:ayah» */
  pos: string | null;
  /** written by tapping that ayah, not by turning to the page */
  tap: boolean;
};

export function parsePageNote(raw: string | null): PageNote | null {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<PageNote> | null;
    if (!v || !Number.isInteger(v.page) || v.page! < 1 || v.page! > 604) return null;
    if (!SURAHS.some((s) => s.n === v.surah)) return null;
    if (v.pos !== null && !(typeof v.pos === 'string' && /^\d{1,3}:\d{1,3}$/.test(v.pos))) return null;
    return { page: v.page!, surah: v.surah!, pos: v.pos, tap: v.tap === true };
  } catch {
    return null;
  }
}

export const posMark = (p: { surah: number; ayah: number } | null) => (p ? `${p.surah}:${p.ayah}` : null);

export type Place =
  | { kind: 'ayah'; surah: number; ayah: number; name: string; page: number | null }
  | { kind: 'page'; surah: number; name: string; page: number };

/**
 * the newer of the two. no clock is needed: the page note remembers the tapped
 * ayah it was written beside, so an ayah that differs from it was written since
 * (an older version of the app, a backup, a visit from a dua)
 */
export function lastPlace(posRaw: string | null, pageRaw: string | null): Place | null {
  const pos = parsePos(posRaw);
  const note = parsePageNote(pageRaw);
  if (note && note.pos === posMark(pos)) {
    if (note.tap && pos) return { kind: 'ayah', surah: pos.surah, ayah: pos.ayah, name: pos.name, page: note.page };
    return { kind: 'page', surah: note.surah, name: surahName(note.surah), page: note.page };
  }
  return pos ? { kind: 'ayah', surah: pos.surah, ayah: pos.ayah, name: pos.name, page: null } : null;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** a tapped ayah: the old key as it always was, and the page it is on */
export function saveAyah(store: Store, surah: number, ayah: number, page: number) {
  try {
    store.setItem(QURAN_POS_KEY, JSON.stringify({ surah, ayah }));
    store.setItem(QURAN_PAGE_KEY, JSON.stringify({ page, surah, pos: `${surah}:${ayah}`, tap: true }));
  } catch {
    /* storage refused: the reading goes on */
  }
}

/** a page that was read: the tapped ayah is left alone */
export function savePage(store: Store, page: number, surah: number) {
  try {
    const pos = posMark(parsePos(store.getItem(QURAN_POS_KEY)));
    store.setItem(QURAN_PAGE_KEY, JSON.stringify({ page, surah, pos, tap: false }));
  } catch {
    /* storage refused */
  }
}
