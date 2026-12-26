// export and import. the file is data somebody hands us: it is sized, parsed and
// checked field by field, and only what passed is ever written. nothing in it is
// run or read as markup.
import { RECITERS } from '@/components/live';
import { ADHAN_VOICES } from '@/lib/adhan';
import { OWED_KEY, parseOwed } from '@/lib/calc/owed';
import { PAGE_COLOURS, PAGE_COLOUR_KEY } from '@/lib/pageColour';
import { DHIKR_KEY, checkDhikr, dhikrUsed, mergeDhikr } from '@/lib/dhikr';
import { PHOTOS_KEY, parsePhotoChoice } from '@/lib/photos';
import { parsePlace } from '@/lib/place';
import { FONT_OPTIONS, METHOD_OPTIONS, THEME_OPTIONS, TYPE_OPTIONS } from '@/lib/prefs';
import { AWAKE_KEY, DIM_KEY, DIM_MAX } from '@/lib/mushafPrefs';
import { QURAN_PAGE_KEY, QURAN_POS_KEY, parsePageNote, parsePos } from '@/lib/quranPos';
import { READER_KEY, parseSaved } from '@/lib/reader';
import {
  ADHKAR, BACKUP, BOOKMARKS, DUAS, FAVORITES, TRACKING, LIMITS, bookmarkKey, isDay, mergeTracking, newId, refKey,
  type Adhkar, type Bookmarks, type Duas, type Favorites, type Item, type Tracking,
} from './schemas';
import { wirdDone } from './wirdDone';
import { decode, envelope, keyOf, peek, read, same, writeAll, FAILURE_TEXT, type Schema } from './store';

/** above what the browser can hold for one site (ten million characters of up to
    three bytes), so our own file always fits */
export const MAX_BYTES = 40 * 1024 * 1024;

/** bookmarks came later: a file from before them has none, and says nothing about them */
export type Mine = { favorites: Favorites; adhkar: Adhkar; duas: Duas; tracking: Tracking; bookmarks?: Bookmarks };
export type Backup = { app: 'sohba'; version: 1; date: string; mine: Mine; keys: Record<string, string> };

const COLLECTIONS: { [K in keyof Mine]-?: Schema<NonNullable<Mine[K]>> } = { favorites: FAVORITES, adhkar: ADHKAR, duas: DUAS, tracking: TRACKING, bookmarks: BOOKMARKS };
const NAMES = Object.keys(COLLECTIONS) as (keyof Mine)[];

/* ---- the keys the app already had, each through its own rules ------------ */

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const json = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};
const oneOf = (list: readonly string[]) => (raw: string) => (list.includes(raw) ? raw : null);
// no lower bound than this on a counter: the app's next tap must not make it invalid
const whole = (v: unknown, max = Number.MAX_SAFE_INTEGER) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;
/** a day's ticked parts are places in its portion (six at most), each once */
const places = (v: unknown) => Array.isArray(v) && v.length <= 30 && v.every((c) => whole(c, 29)) && new Set(v).size === v.length;

type Wird = { plan: 'khatma' | 'fixed'; start: string; days: Record<string, { chunks: number[]; adhkar: number; tasbih: number }> };

function wird(raw: string): string | null {
  const v = obj(json(raw));
  if ((v.plan !== 'khatma' && v.plan !== 'fixed') || typeof v.start !== 'string' || !isDay(v.start)) return null;
  const days: Wird['days'] = {};
  for (const [day, rec] of Object.entries(obj(v.days))) {
    const r = obj(rec);
    if (!isDay(day) || !places(r.chunks) || !whole(r.adhkar) || !whole(r.tasbih)) continue;
    days[day] = { chunks: r.chunks as number[], adhkar: r.adhkar as number, tasbih: r.tasbih as number };
  }
  return JSON.stringify({ plan: v.plan, start: v.start, days });
}

/** raw stored text in, the text that may be kept out; null is refused */
export const EXISTING: Record<string, (raw: string) => string | null> = {
  'sohba.wird.v2': wird,
  'sohba.name': (raw) => (raw.length <= 40 ? raw.replace(/[\u0000-\u001F\u007F]/g, '') : null),
  'sohba.method': oneOf(METHOD_OPTIONS.map((o) => o.id)),
  'sohba.font': oneOf(FONT_OPTIONS.map((o) => o.id)),
  'sohba.theme': oneOf(THEME_OPTIONS.map((o) => o.id)),
  'sohba.theme.auto': oneOf(['0', '1']),
  'sohba.type': oneOf(TYPE_OPTIONS.map((o) => o.id)),
  'sohba.place.v1': (raw) => {
    const p = parsePlace(raw);
    if (!p || p.label.length > 60 || p.id.length > 40 || p.tz.length > 60 || !(Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180)) return null;
    const source = p.source === 'geo' || p.source === 'manual' ? p.source : 'default';
    return JSON.stringify({ id: p.id, label: p.label, lat: p.lat, lon: p.lon, tz: p.tz, source });
  },
  'sohba.place.declined': oneOf(['1']),
  [PAGE_COLOUR_KEY]: oneOf(PAGE_COLOURS.map((o) => o.id)),
  [PHOTOS_KEY]: (raw) => (json(raw) ? JSON.stringify(parsePhotoChoice(raw)) : null),
  [READER_KEY]: (raw) => {
    const day = obj(json(raw)).day;
    return typeof day === 'string' && isDay(day) ? JSON.stringify(parseSaved(raw, day)) : null;
  },
  [QURAN_POS_KEY]: (raw) => {
    const p = parsePos(raw);
    return p ? JSON.stringify({ surah: p.surah, ayah: p.ayah }) : null;
  },
  [QURAN_PAGE_KEY]: (raw) => {
    const p = parsePageNote(raw);
    return p ? JSON.stringify(p) : null;
  },
  [AWAKE_KEY]: oneOf(['0', '1']),
  [DIM_KEY]: oneOf(Array.from({ length: DIM_MAX + 1 }, (_, i) => String(i))),
  'sohba.quran.reciter': oneOf(RECITERS.map((r) => r.id)),
  'sohba.sabha.v1': (raw) => {
    const v = obj(json(raw));
    if (!whole(v.count, 1000) || !whole(v.laps) || !whole(v.total) || (v.target !== 33 && v.target !== 99) || typeof v.day !== 'string' || v.day.length > 40) return null;
    return JSON.stringify({ count: v.count, laps: v.laps, target: v.target, total: v.total, day: v.day });
  },
  [DHIKR_KEY]: checkDhikr,
  'sohba.adhan': (raw) => {
    const v = obj(json(raw));
    if (typeof v.on !== 'boolean' || !ADHAN_VOICES.some((x) => x.id === v.voice) || ![0, 5, 10, 15].includes(v.offset as number)) return null;
    return JSON.stringify({ on: v.on, voice: v.voice, offset: v.offset });
  },
  // days to make up: merge keeps the device's own number, as for any other key
  [OWED_KEY]: (raw) => (/^\d{1,4}$/.test(raw) ? String(parseOwed(raw)) : null),
};

const stored = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

/* ---- export -------------------------------------------------------------- */

export type Built = { ok: true; text: string; backup: Backup } | { ok: false; error: string };

export function buildBackup(now: Date): Built {
  if (NAMES.some((n) => peek(COLLECTIONS[n] as Schema<unknown>).newer)) return { ok: false, error: FAILURE_TEXT.newer };
  const keys: Record<string, string> = {};
  for (const [key, check] of Object.entries(EXISTING)) {
    const raw = stored(key);
    const good = raw === null ? null : check(raw);
    if (good !== null) keys[key] = good;
  }
  const mine: Mine = { favorites: read(FAVORITES), adhkar: read(ADHKAR), duas: read(DUAS), tracking: read(TRACKING) };
  // left out while there are none, so an older version of the app still takes the file
  const marks = read(BOOKMARKS);
  if (marks.items.length) mine.bookmarks = marks;
  const backup: Backup = { app: 'sohba', version: 1, date: now.toISOString(), mine, keys };
  return { ok: true, text: JSON.stringify(backup), backup };
}

/* ---- import -------------------------------------------------------------- */

export type Parsed = { ok: true; backup: Backup } | { ok: false; error: string };

const NOT_OURS = 'الملف ده مش نسخة احتياطية من صُحبة.';
const BROKEN = 'في الملف حاجة مش متوقعة، فما استوردناش منه أي حاجة.';
export const TOO_BIG = 'الملف أكبر من المسموح.';

export function parseBackup(text: string): Parsed {
  const no = (error: string): Parsed => ({ ok: false, error });
  if (text.length > MAX_BYTES) return no(TOO_BIG);
  const v = obj(json(text));
  if (v.app !== 'sohba') return no(NOT_OURS);
  if (typeof v.version === 'number' && v.version > 1) return no('الملف ده من نسخة أحدث من التطبيق. حدّث الصفحة وجرّب تاني.');
  if (v.version !== 1 || typeof v.date !== 'string' || v.date.length > 40 || Number.isNaN(Date.parse(v.date))) return no(BROKEN);
  if (Object.keys(v).some((k) => !['app', 'version', 'date', 'mine', 'keys'].includes(k))) return no(BROKEN);
  const m = obj(v.mine);
  if (Object.keys(m).some((k) => !(NAMES as string[]).includes(k))) return no(BROKEN);
  const mine = {} as Mine;
  for (const name of NAMES) {
    const schema = COLLECTIONS[name] as Schema<unknown>;
    // a missing collection would read as an empty one, and «replace» would empty it
    if (!Object.hasOwn(m, name)) {
      if (name === 'bookmarks') continue;
      return no(BROKEN);
    }
    const clean = schema.parse(m[name]);
    // strict here: a single bad field refuses the file, rather than dropping it quietly
    if (!same(clean, m[name])) return no(BROKEN);
    (mine as Record<string, unknown>)[name] = clean;
  }
  if (!v.keys || typeof v.keys !== 'object' || Array.isArray(v.keys)) return no(BROKEN);
  const keys: Record<string, string> = {};
  for (const [key, raw] of Object.entries(obj(v.keys))) {
    if (!Object.hasOwn(EXISTING, key) || typeof raw !== 'string') return no(BROKEN);
    const good = EXISTING[key](raw);
    if (good === null) return no(BROKEN);
    // a wird day that does not pass is not dropped quietly from an import
    if (key === 'sohba.wird.v2' && !same(json(good), json(raw))) return no(BROKEN);
    keys[key] = good;
  }
  return { ok: true, backup: { app: 'sohba', version: 1, date: v.date, mine, keys } };
}

export function summary(b: Backup) {
  const lists = b.mine.duas.lists;
  return {
    favorites: b.mine.favorites.items.length,
    adhkar: b.mine.adhkar.items.length,
    sections: lists.filter((l) => l.kind === 'section').length,
    people: lists.filter((l) => l.kind === 'person').length,
    duas: lists.reduce((n, l) => n + l.items.length, 0),
    days: new Set([b.mine.tracking.days, b.mine.tracking.auto, b.mine.tracking.mosque].flatMap((m) => Object.keys(m ?? {}))).size,
    bookmarks: b.mine.bookmarks?.items.length ?? 0,
    wirdDays: b.keys['sohba.wird.v2'] ? Object.keys((json(b.keys['sohba.wird.v2']) as Wird).days).length : 0,
    owed: parseOwed(b.keys[OWED_KEY] ?? null),
    dhikr: dhikrUsed(b.keys[DHIKR_KEY] ?? null),
    settings: Object.keys(b.keys).filter((k) => k !== 'sohba.wird.v2' && k !== OWED_KEY && k !== DHIKR_KEY).length,
  };
}

/** anything a «replace» could write over: the settings and places count too */
export function somethingToKeep(): boolean {
  const s = buildBackup(new Date(0));
  return !s.ok || Object.keys(s.backup.keys).length > 0 || hasData();
}

/** items turned on or off, reordered or given weekdays: a «replace» would lose them */
const chose = (t: Tracking) => Boolean(t.order || t.shown || t.week);

export function hasData(): boolean {
  const s = buildBackup(new Date(0));
  if (!s.ok) return true;
  const c = summary(s.backup);
  return c.favorites + c.bookmarks + c.adhkar + c.sections + c.people + c.days + c.wirdDays + c.owed + c.dhikr + s.backup.mine.tracking.custom.length > 0 || chose(s.backup.mine.tracking);
}

/* ---- merge: nothing on the device is removed or changed ------------------ */

function mergeItems(mine: Item[], theirs: Item[]): Item[] {
  const out = [...mine];
  const sig = (x: Item) => `${x.count} ${x.text}`;
  const ids = new Set(out.map((x) => x.id));
  const texts = new Set(out.map(sig));
  const push = (x: Item) => {
    out.push(x);
    ids.add(x.id);
    texts.add(sig(x));
  };
  for (const x of theirs) {
    if (!ids.has(x.id)) push(x);
    // the same entry edited on one side: both versions are kept, once
    else if (!texts.has(sig(x))) push({ ...x, id: newId() });
  }
  return out;
}

export function mergeMine(a: Mine, b: Mine): Mine {
  const favs = new Set(a.favorites.items.map(refKey));
  const lists = a.duas.lists.map((l) => ({ ...l }));
  for (const l of b.duas.lists) {
    // two sections of one name are one section; two people of one name are two people
    const twin = lists.find((x) => x.id === l.id) ?? (l.kind === 'section' ? lists.find((x) => x.kind === 'section' && x.name === l.name) : undefined);
    if (!twin) lists.push(l);
    else {
      // the device's note stays, also when it was cleared there
      twin.items = mergeItems(twin.items, l.items);
    }
  }
  const marks = a.bookmarks?.items ?? [];
  const placed = new Set(marks.map(bookmarkKey));
  const ids = new Set(marks.map((x) => x.id));
  const more = (b.bookmarks?.items ?? []).filter((x) => !placed.has(bookmarkKey(x))).map((x) => (ids.has(x.id) ? { ...x, id: newId() } : x));
  return {
    bookmarks: { items: [...marks, ...more] },
    favorites: { items: [...a.favorites.items, ...b.favorites.items.filter((f) => !favs.has(refKey(f)))] },
    adhkar: { items: mergeItems(a.adhkar.items, b.adhkar.items) },
    duas: { lists },
    tracking: mergeTracking(a.tracking, b.tracking),
  };
}

/** the wird's days and the dhikr counts are joined; any other key is taken only where the device has none */
export function mergeKey(key: string, mine: string | null, theirs: string): string {
  if (mine === null || EXISTING[key](mine) === null) return theirs;
  if (key === DHIKR_KEY) return mergeDhikr(EXISTING[key](mine)!, theirs);
  if (key !== 'sohba.wird.v2') return mine;
  const a = json(EXISTING[key](mine)!) as Wird;
  const b = json(theirs) as Wird;
  const days = { ...a.days };
  for (const [day, r] of Object.entries(b.days)) {
    const x = days[day];
    days[day] = x
      ? { chunks: [...new Set([...x.chunks, ...r.chunks])], adhkar: Math.max(x.adhkar, r.adhkar), tasbih: Math.max(x.tasbih, r.tasbih) }
      : r;
  }
  return JSON.stringify({ plan: a.plan, start: a.start < b.start ? a.start : b.start, days });
}

export type Mode = 'merge' | 'replace';

/** a wird tick this device shows is not taken back by the file's undo */
function keptWird(device: Tracking, theirs: Mine): Mine {
  const off = theirs.tracking.off;
  const raw = stored('sohba.wird.v2');
  const good = raw === null ? null : wird(raw);
  if (!off || good === null) return theirs;
  const state = json(good) as Wird;
  const left = Object.entries(off)
    .map(([day, ids]) => [day, ids.filter((id) => id !== 'wird' || device.off?.[day]?.includes(id) || !wirdDone(state, day))] as const)
    .filter(([, ids]) => ids.length);
  const tracking: Tracking = { ...theirs.tracking, off: Object.fromEntries(left) };
  if (!left.length) delete tracking.off;
  return { ...theirs, tracking };
}

export function applyBackup(b: Backup, mode: Mode, now: number): { ok: true } | { ok: false; error: string } {
  const no = (error: string) => ({ ok: false as const, error });
  const entries: [string, string | null][] = [];
  const current = {} as Mine;
  for (const name of NAMES) {
    const schema = COLLECTIONS[name] as Schema<unknown>;
    const raw = stored(keyOf(schema));
    const got = decode(schema, raw);
    if (got.newer) return no(FAILURE_TEXT.newer);
    (current as Record<string, unknown>)[name] = got.data;
    // something there could not be read: it is set aside, not written over
    if (!got.whole && raw !== null) entries.push([`${keyOf(schema)}.bak.${now}`, raw]);
  }
  const next = mode === 'merge' ? mergeMine(current, keptWird(current.tracking, b.mine)) : b.mine;
  for (const name of NAMES) {
    const schema = COLLECTIONS[name] as Schema<unknown>;
    // the file says nothing about it: what is here stays
    if (next[name] === undefined) continue;
    if (!same(schema.parse(next[name]), next[name])) {
      return no(`الدمج هيعدّي الحد المسموح (${LIMITS.items} في القايمة الواحدة)، فما غيرناش حاجة.`);
    }
    entries.push([keyOf(schema), envelope(next[name])]);
  }
  for (const [key, value] of Object.entries(b.keys)) {
    const out = mode === 'merge' ? mergeKey(key, stored(key), value) : value;
    // a joined record its own rules would drop is not written
    if (key === 'sohba.wird.v2' && !same(json(wird(out) ?? ''), json(out))) return no('دمج الورد طلع برّه الحدود، فما غيرناش حاجة.');
    entries.push([key, out]);
  }
  const note = read(BACKUP);
  entries.push([keyOf(BACKUP), envelope({ ...note, since: note.since ?? now })]);
  const done = writeAll(entries);
  return done.ok ? { ok: true } : no(FAILURE_TEXT[done.why]);
}
