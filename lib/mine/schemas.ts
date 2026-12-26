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

/* ---- worship tracking («عبادتي») ----------------------------------------- */

// the prayers are called what the rest of the app calls them; the ids are stored.
// the others are the ready list: `on` is what a page shows before anything is chosen
export const FIXED_TASKS = [
  { id: 'fajr', name: PRAYER_NAMES[0], group: 'prayers', on: true },
  { id: 'dhuhr', name: PRAYER_NAMES[1], group: 'prayers', on: true },
  { id: 'asr', name: PRAYER_NAMES[2], group: 'prayers', on: true },
  { id: 'maghrib', name: PRAYER_NAMES[3], group: 'prayers', on: true },
  { id: 'isha', name: PRAYER_NAMES[4], group: 'prayers', on: true },
  { id: 'quran', name: 'قريت قرآن', group: 'daily', on: false },
  { id: 'wird', name: 'الورد', group: 'daily', on: true },
  { id: 'morning', name: 'أذكار الصباح', group: 'daily', on: true },
  { id: 'evening', name: 'أذكار المساء', group: 'daily', on: true },
  { id: 'aftersalah', name: 'أذكار بعد الصلاة', group: 'daily', on: false },
  { id: 'sleep', name: 'أذكار النوم', group: 'daily', on: false },
  { id: 'sabha', name: 'السبحة', group: 'daily', on: false },
  { id: 'fasting', name: 'صيام', group: 'daily', on: false },
  { id: 'charity', name: 'صدقة', group: 'daily', on: false },
  { id: 'dua', name: 'دعاء', group: 'daily', on: false },
] as const;

export type Group = 'prayers' | 'daily' | 'mine';
export const PRAYER_IDS: readonly string[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (s: string) => DAY.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 0 = Sunday */
export const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

/** `from` is the first day the item counts on */
export type Custom = { id: string; name: string; from: string };
type DayLists = Record<string, string[]>;
/** everything after `days` was added later: it is left out while empty, so data
    and backups written before it stay exactly as they were */
export type Tracking = {
  custom: Custom[];
  /** ticked by hand */
  days: DayLists;
  /** ticked by the app (an adhkar chapter finished). the wird is read, not stored */
  auto?: DayLists;
  /** an automatic tick the user took back: it stays off for that day */
  off?: DayLists;
  /** «في المسجد», beside a prayer. counted nowhere */
  mosque?: DayLists;
  /** the user's order of the items that are not prayers */
  order?: string[];
  /** ready items turned on or off */
  shown?: Record<string, boolean>;
  /** the day a ready item was turned on: earlier days do not count it */
  since?: Record<string, string>;
  /** weekdays an item is for; absent is every day */
  week?: Record<string, number[]>;
};

function custom(v: unknown): Custom | null {
  const x = obj(v);
  const name = text(x.name, LIMITS.name, true);
  if (!isId(x.id) || name === null || typeof x.from !== 'string' || !isDay(x.from)) return null;
  return { id: x.id, name, from: x.from };
}

const isTask = (s: unknown): s is string => typeof s === 'string' && (isId(s) || FIXED_TASKS.some((t) => t.id === s));
const MAX_IDS = FIXED_TASKS.length + LIMITS.custom * 4;
const taskList = (v: unknown) => unique(arr(v, MAX_IDS).map((d) => (isTask(d) ? d : null)), (d) => d);

function dayLists(v: unknown): DayLists {
  const days: [string, string[]][] = [];
  for (const [day, done] of Object.entries(obj(v))) {
    // a century, which fits under the cap whole: far dates cannot push today out
    if (!isDay(day) || day < '2000' || day >= '2100') continue;
    const list = taskList(done);
    if (list.length) days.push([day, list]);
  }
  days.sort((a, b) => a[0].localeCompare(b[0]));
  return Object.fromEntries(days.slice(-LIMITS.days));
}

/** a record keyed by item id, each value through its own rule */
function byTask<T>(v: unknown, keep: (x: unknown) => T | null): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [id, x] of Object.entries(obj(v)).slice(0, MAX_IDS)) {
    const good = isTask(id) ? keep(x) : null;
    if (good !== null) out[id] = good;
  }
  return out;
}

const weekdays = (v: unknown): number[] | null => {
  if (!Array.isArray(v) || !v.length || v.length > 6) return null;
  return v.every((d, i) => int(d, 0, 6) && (i === 0 || d > v[i - 1])) ? (v as number[]) : null;
};

/** adds the fields that hold something */
function filled(base: Tracking, more: Omit<Tracking, 'custom' | 'days'>): Tracking {
  const out: Record<string, unknown> = { custom: base.custom, days: base.days };
  for (const [k, v] of Object.entries(more)) if (v && Object.keys(v).length) out[k] = v;
  return out as Tracking;
}

export const TRACKING: Schema<Tracking> = {
  name: 'tracking',
  empty: () => ({ custom: [], days: {} }),
  parse: (v) => {
    const x = obj(v);
    return filled(
      { custom: unique(arr(x.custom, LIMITS.custom).map(custom), (c) => c.id), days: dayLists(x.days) },
      {
        auto: dayLists(x.auto),
        off: dayLists(x.off),
        mosque: dayLists(x.mosque),
        order: taskList(x.order),
        shown: byTask(x.shown, (b) => (typeof b === 'boolean' ? b : null)),
        since: byTask(x.since, (d) => (typeof d === 'string' && isDay(d) ? d : null)),
        week: byTask(x.week, weekdays),
      },
    );
  },
};

/** one day's list in one of the maps, changed; an emptied day or map is removed */
function withDay(t: Tracking, field: 'days' | 'auto' | 'off' | 'mosque', day: string, task: string, on: boolean): Tracking {
  const was = t[field]?.[day] ?? [];
  if (was.includes(task) === on) return t;
  const list = on ? [...was, task] : was.filter((x) => x !== task);
  const map = { ...t[field] };
  if (list.length) map[day] = list;
  else delete map[day];
  const next = { ...t, [field]: map };
  if (field !== 'days' && !Object.keys(map).length) delete next[field];
  return next;
}

/** `wasAuto` marks a tick that was read from elsewhere (the wird), not stored here */
export function setDone(t: Tracking, day: string, task: string, done: boolean, wasAuto = false): Tracking {
  if (done) return withDay(t, 'days', day, task, true);
  const automatic = wasAuto || Boolean(t.auto?.[day]?.includes(task));
  const next = withDay(withDay(t, 'days', day, task, false), 'auto', day, task, false);
  return automatic ? withDay(next, 'off', day, task, true) : next;
}

export const setMosque = (t: Tracking, day: string, prayer: string, on: boolean) => withDay(t, 'mosque', day, prayer, on);

export const isShown = (t: Tracking, id: string) => t.shown?.[id] ?? FIXED_TASKS.find((x) => x.id === id)?.on ?? true;

/** whether the item is one of that day's, by the user's choices */
export function isActive(t: Tracking, id: string, day: string): boolean {
  if (PRAYER_IDS.includes(id)) return true;
  const own = t.custom.find((c) => c.id === id);
  if (own ? own.from > day : !isShown(t, id) || (t.since?.[id] ?? '') > day) return false;
  return t.week?.[id]?.includes(weekdayOf(day)) ?? true;
}

/** an item the app saw being done. nothing is written for an item that is not
    that day's, already ticked, or one the user has taken back */
export function autoTick(t: Tracking, day: string, task: string): Tracking {
  if (!isActive(t, task, day) || t.off?.[day]?.includes(task) || t.days[day]?.includes(task)) return t;
  return withDay(t, 'auto', day, task, true);
}

type Row = { id: string; name: string; group: Group };

/** every item that is not a prayer, in the user's order, on or off */
export function orderedItems(t: Tracking): Row[] {
  const all: Row[] = [
    ...FIXED_TASKS.filter((x) => x.group !== 'prayers').map((x): Row => ({ id: x.id, name: x.name, group: x.group })),
    ...t.custom.map((c): Row => ({ id: c.id, name: c.name, group: 'mine' })),
  ];
  const at = (id: string) => {
    const i = t.order?.indexOf(id) ?? -1;
    return i < 0 ? MAX_IDS : i;
  };
  return all.sort((a, b) => at(a.id) - at(b.id));
}

/** one step up or down among the items that are on */
export function moveItem(t: Tracking, id: string, by: -1 | 1): Tracking {
  const all = orderedItems(t).map((x) => x.id);
  const on = all.filter((x) => isShown(t, x));
  const other = on[on.indexOf(id) + by];
  if (!on.includes(id) || other === undefined) return t;
  const [a, b] = [all.indexOf(id), all.indexOf(other)];
  [all[a], all[b]] = [all[b], all[a]];
  return { ...t, order: all };
}

export function setShown(t: Tracking, id: string, on: boolean, today: string): Tracking {
  if (isShown(t, id) === on) return t;
  const next: Tracking = { ...t, shown: { ...t.shown, [id]: on } };
  if (on) next.since = { ...t.since, [id]: today };
  return next;
}

/** the last chosen weekday cannot be taken away: an item for no day is turned off instead */
export function toggleWeekday(t: Tracking, id: string, weekday: number): Tracking {
  const was = t.week?.[id] ?? [0, 1, 2, 3, 4, 5, 6];
  const list = was.includes(weekday) ? was.filter((d) => d !== weekday) : [...was, weekday].sort((a, b) => a - b);
  if (!list.length) return t;
  const week = { ...t.week };
  if (list.length === 7) delete week[id];
  else week[id] = list;
  const next: Tracking = { ...t, week };
  if (!Object.keys(week).length) delete next.week;
  return next;
}

export type Task = Row & { done: boolean; auto: boolean };

/** the items of one day, and how many are done. `wird` is read from the wird page.
    a past day keeps what was ticked on it, whatever is chosen now; `today` follows the choices */
export function dayOf(t: Tracking, day: string, wird: boolean, today?: string) {
  const hand = new Set(t.days[day] ?? []);
  const seen = new Set(t.auto?.[day] ?? []);
  const off = new Set(t.off?.[day] ?? []);
  const all: Row[] = [
    ...FIXED_TASKS.filter((x) => x.group === 'prayers').map((x): Row => ({ id: x.id, name: x.name, group: x.group })),
    ...orderedItems(t),
  ];
  const tasks: Task[] = [];
  for (const x of all) {
    const recorded = hand.has(x.id) || seen.has(x.id);
    if (!isActive(t, x.id, day) && !(recorded && day !== today)) continue;
    const auto = !hand.has(x.id) && !off.has(x.id) && (seen.has(x.id) || (x.id === 'wird' && wird));
    tasks.push({ ...x, done: hand.has(x.id) || auto, auto });
  }
  return { tasks, done: tasks.filter((x) => x.done).length, total: tasks.length };
}

/** joins two records: nothing ticked or chosen on this device changes */
export function mergeTracking(a: Tracking, b: Tracking): Tracking {
  const join = (x: DayLists = {}, y: DayLists = {}) => {
    const out: DayLists = { ...x };
    for (const [day, list] of Object.entries(y)) out[day] = [...new Set([...(out[day] ?? []), ...list])];
    return Object.fromEntries(Object.entries(out).sort(([p], [q]) => p.localeCompare(q)));
  };
  // the file cannot take back a tick the device shows
  const theirOff: DayLists = {};
  for (const [day, list] of Object.entries(b.off ?? {})) {
    const left = list.filter((id) => !a.auto?.[day]?.includes(id));
    if (left.length) theirOff[day] = left;
  }
  return filled(
    { custom: [...a.custom, ...b.custom.filter((c) => !a.custom.some((x) => x.id === c.id))], days: join(a.days, b.days) },
    {
      auto: join(a.auto, b.auto),
      off: join(a.off, theirOff),
      mosque: join(a.mosque, b.mosque),
      order: a.order ?? b.order,
      shown: { ...b.shown, ...a.shown },
      since: { ...b.since, ...a.since },
      week: { ...b.week, ...a.week },
    },
  );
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
