// the one place the user's own data is kept: this browser, nothing else.
//
// each collection is one key holding { v, data }. reading is lenient (junk is
// dropped from view), writing is strict, and nothing that could not be read is
// ever written over without a copy of it being set aside first.

export const VERSION = 1;
export const PREFIX = 'sohba.mine.';

export type Schema<T> = {
  name: string;
  empty: () => T;
  /** a clean copy of whatever it is given: unknown fields and bad entries are left out */
  parse: (v: unknown) => T;
};

export type Failure = 'quota' | 'blocked' | 'newer' | 'invalid';
export type Result = { ok: true } | { ok: false; why: Failure };

export const FAILURE_TEXT: Record<Failure, string> = {
  quota: 'مساحة التخزين في المتصفح اتملت، والتغيير ده ما اتحفظش. اللي محفوظ قبل كده زي ما هو.',
  blocked: 'المتصفح مانع التخزين (ممكن تكون في تصفح خاص)، فالتغيير ده ما اتحفظش.',
  newer: 'البيانات دي اتحفظت بنسخة أحدث من التطبيق. حدّث الصفحة قبل ما تعدّل.',
  invalid: 'التغيير ده ما اتحفظش: يا إما فاضي يا إما عدّيت الحد المسموح.',
};

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export function subscribe(fn: () => void) {
  if (!listeners.size && typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size && typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

/** another tab wrote: a null key is a whole clear */
function onStorage(e: StorageEvent) {
  if (e.key === null || e.key.startsWith(PREFIX)) emit();
}

export const keyOf = (schema: { name: string }) => PREFIX + schema.name;

function rawOf(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** equal as data: the order of an object's keys does not matter */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  // before any key is listed: a huge array is refused for the price of its length
  if (Array.isArray(a) && a.length !== (b as unknown[]).length) return false;
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => Object.hasOwn(b, k) && same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

type Decoded<T> = { data: T; newer: boolean; whole: boolean };

export function decode<T>(schema: Schema<T>, raw: string | null): Decoded<T> {
  if (raw === null) return { data: schema.empty(), newer: false, whole: true };
  try {
    const e = JSON.parse(raw) as { v?: unknown; data?: unknown } | null;
    if (typeof e?.v === 'number' && e.v > VERSION) return { data: schema.empty(), newer: true, whole: false };
    const data = schema.parse(e?.data);
    return { data, newer: false, whole: e?.v === VERSION && same(data, e.data) };
  } catch {
    return { data: schema.empty(), newer: false, whole: false };
  }
}

const cache = new Map<string, { raw: string | null; got: Decoded<unknown> }>();

/** the same object for as long as the stored text is the same */
export function peek<T>(schema: Schema<T>): Decoded<T> {
  const key = keyOf(schema);
  const raw = rawOf(key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.got as Decoded<T>;
  const got = decode(schema, raw);
  cache.set(key, { raw, got });
  return got;
}

export const read = <T>(schema: Schema<T>): T => peek(schema).data;

const reason = (e: unknown): Failure =>
  (e as { name?: string })?.name === 'QuotaExceededError' || (e as { name?: string })?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ? 'quota' : 'blocked';

/** reads what is stored now (another tab may have written), changes it, writes it back */
export function update<T>(schema: Schema<T>, change: (data: T) => T): Result {
  const key = keyOf(schema);
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return { ok: false, why: 'blocked' };
  }
  const got = decode(schema, raw);
  if (got.newer) return { ok: false, why: 'newer' };
  const next = change(got.data);
  if (next === got.data) return { ok: true };
  // what the schema would drop on the next read is not accepted now
  if (!same(schema.parse(next), next)) return { ok: false, why: 'invalid' };
  try {
    // something in there could not be read: keep it aside before writing over it
    if (!got.whole && raw !== null) localStorage.setItem(`${key}.bak.${Date.now()}`, raw);
    localStorage.setItem(key, JSON.stringify({ v: VERSION, data: next }));
  } catch (e) {
    return { ok: false, why: reason(e) };
  }
  emit();
  afterWrite.forEach((fn) => fn(schema.name));
  return { ok: true };
}

const afterWrite = new Set<(name: string) => void>();
export const onWrite = (fn: (name: string) => void) => { afterWrite.add(fn); };

export const envelope = (data: unknown) => JSON.stringify({ v: VERSION, data });

/** puts the old values back without ever removing one that was there before:
    a key holds its new text or its old one at every moment */
function rollBack(before: [string, string | null][]) {
  // keys that did not exist go first: that is room for the rest
  for (const [k, v] of before) if (v === null) attempt(() => localStorage.removeItem(k));
  let left = before.filter((x): x is [string, string] => x[1] !== null);
  // an old value may only fit once another has shrunk back
  for (let n = left.length + 1; left.length && n > left.length; ) {
    n = left.length;
    left = left.filter(([k, v]) => !attempt(() => localStorage.setItem(k, v)));
  }
}

function attempt(fn: () => void) {
  try {
    fn();
    return true;
  } catch {
    return false;
  }
}

/** writes several keys, all of them or none. null removes a key */
export function writeAll(entries: [string, string | null][]): Result {
  let before: [string, string | null][];
  try {
    before = entries.map(([k]) => [k, localStorage.getItem(k)]);
  } catch {
    return { ok: false, why: 'blocked' };
  }
  let written = 0;
  try {
    for (const [k, v] of entries) {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
      written++;
    }
  } catch (e) {
    rollBack(before.slice(0, written));
    emit();
    return { ok: false, why: reason(e) };
  }
  emit();
  return { ok: true };
}

let asked = false;
/** asks the browser to keep the data, once, after something of the user's was saved */
export function askToPersist() {
  if (asked || typeof navigator === 'undefined' || !navigator.storage?.persist) return;
  asked = true;
  const key = `${PREFIX}persist-asked`;
  void (async () => {
    try {
      if (localStorage.getItem(key) || (await navigator.storage.persisted?.())) return;
      localStorage.setItem(key, '1');
      await navigator.storage.persist();
    } catch {
      /* the browser decides */
    }
  })();
}
