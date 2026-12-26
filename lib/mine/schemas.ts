// the four collections and the backup note: their shape, and the changes made to
// them. pure, so every rule here is a unit test. all user text is plain text.
import { PRAYER_NAMES } from '../prayer';
import { SURAHS } from '../surahs';
import type { Schema } from './store';

export const LIMITS = { text: 4000, name: 60, note: 300, count: 10000, items: 500, lists: 100, favorites: 2000, custom: 30, days: 40000 };

// control characters and the bidi overrides that can make a line read as something else
const CONTROL = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g;

/** what a field keeps of what was typed */
export const cleanText = (s: string) => s.replace(/\r\n?/g, '\n').replace(CONTROL, '').trim();
export const cleanLine = (s: string) => cleanText(s.replace(/\s+/g, ' '));

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
/** cut to its limit before anything walks it: a huge array costs nothing */
const arr = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
const text = (v: unknown, max: number, line = false): string | null =>
  typeof v === 'string' && v.length > 0 && v.length <= max && (line ? cleanLine(v) : cleanText(v)) === v ? v : null;
const int = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const time = (v: unknown): v is number => int(v, 0, 8.64e15);
const ID = /^[a-z]{8,24}$/;
// an id is used as an object key: «constructor» is letters too
const isId = (v: unknown): v is string => typeof v === 'string' && ID.test(v) && !(v in Object.prototype);

/** letters only: the reader keys its place by it, and it says nothing about its owner */
export function newId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => String.fromCharCode(97 + (b % 26))).join('');
}

/** the first of each key */
function unique<T>(list: (T | null)[], key: (x: T) => string): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const x of list) {
    if (x === null) continue;
    const k = key(x);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
  }
  return out;
}

/* ---- favourites: references, never copies of the text ------------------- */

export type Ref =
  | { kind: 'chapter'; slug: string }
  | { kind: 'dhikr'; slug: string; i: number; h: string }
  | { kind: 'hadith'; col: string; book: string; n: number; h: string };
export type Favorite = Ref & { at: number };

/** enough to notice the text behind a reference has moved or changed */
export function textHash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** texts corrected in the data since they could have been saved: the old text's
    hash names the same dhikr. the stored reference is not rewritten, so a backup
    from before the correction still imports.
    dffb4385: one vowel in أذكار الصباح والمساء, item 23 */
const CORRECTED: Record<string, string> = { dffb4385: '1fec00b3' };
export const currentHash = (h: string) => CORRECTED[h] ?? h;

export const refKey = (r: Ref) =>
  r.kind === 'chapter' ? `c/${r.slug}` : r.kind === 'dhikr' ? `d/${r.slug}/${r.i}/${currentHash(r.h)}` : `h/${r.col}/${r.book}/${r.n}/${r.h}`;

const SLUG = /^[a-z][a-z-]{0,60}$/;
const HASH = /^[0-9a-f]{8}$/;

function favorite(v: unknown): Favorite | null {
  const x = obj(v);
  if (!time(x.at)) return null;
  const at = x.at;
  const slug = typeof x.slug === 'string' && SLUG.test(x.slug) ? x.slug : null;
  const h = typeof x.h === 'string' && HASH.test(x.h) ? x.h : null;
  if (x.kind === 'chapter' && slug) return { kind: 'chapter', slug, at };
  if (x.kind === 'dhikr' && slug && h && int(x.i, 0, 999)) return { kind: 'dhikr', slug, i: x.i, h, at };
  if (
    x.kind === 'hadith' && h && typeof x.col === 'string' && /^[a-z]{2,20}$/.test(x.col) &&
    typeof x.book === 'string' && /^[0-9]{1,5}$/.test(x.book) && typeof x.n === 'number' && x.n > 0 && x.n < 1e6
  ) return { kind: 'hadith', col: x.col, book: x.book, n: x.n, h, at };
  return null;
}

export type Favorites = { items: Favorite[] };
export const FAVORITES: Schema<Favorites> = {
  name: 'favorites',
  empty: () => ({ items: [] }),
  parse: (v) => ({ items: unique(arr(obj(v).items, LIMITS.favorites).map(favorite), refKey) }),
};

export const isFavorite = (f: Favorites, r: Ref) => f.items.some((x) => refKey(x) === refKey(r));

/** newest first */
export function toggleFavorite(f: Favorites, r: Ref, at: number): Favorites {
  return isFavorite(f, r)
    ? { items: f.items.filter((x) => refKey(x) !== refKey(r)) }
    : { items: [{ ...r, at }, ...f.items] };
}

/* ---- the user's own adhkar and duas ------------------------------------- */

export type Item = { id: string; text: string; count: number | null };

function item(v: unknown): Item | null {
  const x = obj(v);
  const t = text(x.text, LIMITS.text);
  if (!isId(x.id) || t === null) return null;
  if (x.count !== null && !int(x.count, 1, LIMITS.count)) return null;
  return { id: x.id, text: t, count: x.count };
}

const items = (v: unknown) => unique(arr(v, LIMITS.items).map(item), (x) => x.id);

export type Adhkar = { items: Item[] };
export const ADHKAR: Schema<Adhkar> = {
  name: 'adhkar',
  empty: () => ({ items: [] }),
  parse: (v) => ({ items: items(obj(v).items) }),
};

export type ListKind = 'section' | 'person';
export type DuaList = { id: string; kind: ListKind; name: string; note: string; items: Item[] };

function duaList(v: unknown): DuaList | null {
  const x = obj(v);
  const name = text(x.name, LIMITS.name, true);
  const note = x.note === '' ? '' : text(x.note, LIMITS.note);
  if (!isId(x.id) || name === null || note === null || (x.kind !== 'section' && x.kind !== 'person')) return null;
  return { id: x.id, kind: x.kind, name, note, items: items(x.items) };
}

export type Duas = { lists: DuaList[] };
export const DUAS: Schema<Duas> = {
  name: 'duas',
  empty: () => ({ lists: [] }),
  parse: (v) => ({ lists: unique(arr(obj(v).lists, LIMITS.lists).map(duaList), (x) => x.id) }),
};

export function move<T>(list: T[], from: number, by: -1 | 1): T[] {
  const to = from + by;
  if (from < 0 || to < 0 || to >= list.length) return list;
  const out = [...list];
  [out[from], out[to]] = [out[to], out[from]];
  return out;
}

/** undo: back to its place, unless another tab or an import already brought it back */
export function insertAt<T>(list: T[], at: number, x: T): T[] {
  const id = (x as { id?: unknown })?.id;
  if (id !== undefined && list.some((y) => (y as { id?: unknown }).id === id)) return list;
  const out = [...list];
  out.splice(Math.min(Math.max(0, at), out.length), 0, x);
  return out;
}

/** the counter keeps its place by position, so the place belongs to one exact
    list: change it, here or in another tab, and it has a new key. letters only */
export function counterKey(listKey: string, list: Item[]) {
  const sig = textHash(JSON.stringify(list.map((x) => [x.id, x.text, x.count])));
  return `${listKey}-${sig.replace(/[0-9]/g, (d) => 'ghijklmnop'[Number(d)])}`;
}

/* ---- worship tracking ---------------------------------------------------- */

// the prayers are called what the rest of the app calls them; the ids are stored
export const FIXED_TASKS = [
  { id: 'fajr', name: PRAYER_NAMES[0], group: 'prayers' },
  { id: 'dhuhr', name: PRAYER_NAMES[1], group: 'prayers' },
  { id: 'asr', name: PRAYER_NAMES[2], group: 'prayers' },
  { id: 'maghrib', name: PRAYER_NAMES[3], group: 'prayers' },
  { id: 'isha', name: PRAYER_NAMES[4], group: 'prayers' },
  { id: 'wird', name: 'الورد', group: 'daily' },
  { id: 'morning', name: 'أذكار الصباح', group: 'daily' },
  { id: 'evening', name: 'أذكار المساء', group: 'daily' },
] as const;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (s: string) => DAY.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** `from` is the first day the item counts on */
export type Custom = { id: string; name: string; from: string };
export type Tracking = { custom: Custom[]; days: Record<string, string[]> };

function custom(v: unknown): Custom | null {
  const x = obj(v);
  const name = text(x.name, LIMITS.name, true);
  if (!isId(x.id) || name === null || typeof x.from !== 'string' || !isDay(x.from)) return null;
  return { id: x.id, name, from: x.from };
}

const isTask = (s: unknown): s is string => typeof s === 'string' && (isId(s) || FIXED_TASKS.some((t) => t.id === s));

export const TRACKING: Schema<Tracking> = {
  name: 'tracking',
  empty: () => ({ custom: [], days: {} }),
  parse: (v) => {
    const x = obj(v);
    const days: [string, string[]][] = [];
    for (const [day, done] of Object.entries(obj(x.days))) {
      // a century, which fits under the cap whole: far dates cannot push today out
      if (!isDay(day) || day < '2000' || day >= '2100') continue;
      const list = unique(arr(done, FIXED_TASKS.length + LIMITS.custom * 4).map((d) => (isTask(d) ? d : null)), (d) => d);
      if (list.length) days.push([day, list]);
    }
    days.sort((a, b) => a[0].localeCompare(b[0]));
    return {
      custom: unique(arr(x.custom, LIMITS.custom).map(custom), (c) => c.id),
      days: Object.fromEntries(days.slice(-LIMITS.days)),
    };
  },
};

export function setDone(t: Tracking, day: string, task: string, done: boolean): Tracking {
  const was = t.days[day] ?? [];
  if (was.includes(task) === done) return t;
  const list = done ? [...was, task] : was.filter((x) => x !== task);
  const days = { ...t.days };
  if (list.length) days[day] = list;
  else delete days[day];
  return { ...t, days };
}

/** the items of one day, and how many are done. `wird` is read from the wird page */
export function dayOf(t: Tracking, day: string, wird: boolean) {
  const done = new Set(t.days[day] ?? []);
  if (wird) done.add('wird');
  const tasks = [
    ...FIXED_TASKS.map((x) => ({ id: x.id as string, name: x.name as string, group: x.group as 'prayers' | 'daily' | 'mine' })),
    ...t.custom.filter((c) => c.from <= day || done.has(c.id)).map((c) => ({ id: c.id, name: c.name, group: 'mine' as const })),
  ];
  return { tasks: tasks.map((x) => ({ ...x, done: done.has(x.id) })), done: tasks.filter((x) => done.has(x.id)).length, total: tasks.length };
}

/* ---- mushaf bookmarks: a page, or an ayah on it --------------------------- */

/** surah and ayah are 0 on a bookmark of the whole page */
export type Bookmark = { id: string; page: number; surah: number; ayah: number; name: string; at: number };
export type Bookmarks = { items: Bookmark[] };

function bookmark(v: unknown): Bookmark | null {
  const x = obj(v);
  const name = x.name === '' ? '' : text(x.name, LIMITS.name, true);
  if (!isId(x.id) || name === null || !int(x.page, 1, 604) || !time(x.at)) return null;
  const verses = SURAHS.find((s) => s.n === x.surah)?.verses;
  const whole = x.surah === 0 && x.ayah === 0;
  if (!whole && !(verses && int(x.ayah, 1, verses))) return null;
  return { id: x.id, page: x.page, surah: x.surah as number, ayah: x.ayah as number, name, at: x.at };
}

export const bookmarkKey = (b: { page: number; surah: number; ayah: number }) => `${b.page}/${b.surah}:${b.ayah}`;

export const BOOKMARKS: Schema<Bookmarks> = {
  name: 'bookmarks',
  empty: () => ({ items: [] }),
  parse: (v) => ({ items: unique(unique(arr(obj(v).items, LIMITS.items).map(bookmark), (b) => b.id), bookmarkKey) }),
};

/** newest first; the same place is kept once */
export function addBookmark(f: Bookmarks, b: Bookmark): Bookmarks {
  return f.items.some((x) => bookmarkKey(x) === bookmarkKey(b)) ? f : { items: [b, ...f.items] };
}

/* ---- when the last backup was made -------------------------------------- */

export type BackupNote = { last: number | null; since: number | null; dismissed: number | null };
const stamp = (v: unknown) => (time(v) ? v : null);
export const BACKUP: Schema<BackupNote> = {
  name: 'backup',
  empty: () => ({ last: null, since: null, dismissed: null }),
  parse: (v) => ({ last: stamp(obj(v).last), since: stamp(obj(v).since), dismissed: stamp(obj(v).dismissed) }),
};

export const REMIND_AFTER = 14 * 86400000;

/** 14 days without a backup, or since the first thing saved if there never was one */
export function remindBackup(n: BackupNote, hasData: boolean, now: number) {
  const from = n.last ?? n.since;
  if (!hasData || from === null) return false;
  return now - Math.max(from, n.dismissed ?? 0) >= REMIND_AFTER;
}
