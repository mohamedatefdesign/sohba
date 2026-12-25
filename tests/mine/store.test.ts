import { beforeEach, describe, expect, it } from 'vitest';
import {
  ADHKAR, DUAS, FAVORITES, TRACKING, LIMITS, cleanText, dayOf, insertAt, isFavorite, move, newId, remindBackup,
  setDone, textHash, toggleFavorite, addDays, type Ref,
} from '@/lib/mine/schemas';
import { PREFIX, peek, read, subscribe, update, writeAll } from '@/lib/mine/store';
import { fakeStorage } from './helpers';

let storage: ReturnType<typeof fakeStorage>;
beforeEach(() => { storage = fakeStorage(); });

const item = (text: string, count: number | null = null) => ({ id: newId(), text, count });
const add = (text: string) => update(ADHKAR, (a) => ({ items: [...a.items, item(text)] }));
const KEY = `${PREFIX}adhkar`;

describe('the storage layer', () => {
  it('starts empty and keeps what is written, versioned', () => {
    expect(read(ADHKAR)).toEqual({ items: [] });
    expect(add('أ')).toEqual({ ok: true });
    expect(JSON.parse(storage.map.get(KEY)!)).toMatchObject({ v: 1, data: { items: [{ text: 'أ' }] } });
  });

  it('reads junk as empty and sets it aside before writing over it', () => {
    for (const junk of ['{', 'null', '5', '"x"', '{"v":1}', '{"v":1,"data":{"items":"no"}}', '{"data":[1,2]}']) {
      storage = fakeStorage();
      storage.map.set(KEY, junk);
      expect(read(ADHKAR)).toEqual({ items: [] });
      expect(add('جديد').ok).toBe(true);
      const aside = [...storage.map].filter(([k]) => k.startsWith(`${KEY}.bak.`)).map(([, v]) => v);
      expect(aside, junk).toEqual([junk]);
    }
  });

  it('drops only the bad entry, and keeps the old text aside', () => {
    const good = item('سليم');
    const raw = JSON.stringify({ v: 1, data: { items: [good, { id: 'x', text: 5 }, null] } });
    storage.map.set(KEY, raw);
    expect(read(ADHKAR).items).toEqual([good]);
    add('تاني');
    expect(read(ADHKAR).items).toHaveLength(2);
    expect([...storage.map.values()]).toContain(raw);
  });

  it('never writes over a newer version', () => {
    const raw = '{"v":2,"data":{"items":[],"more":1}}';
    storage.map.set(KEY, raw);
    expect(add('أ')).toEqual({ ok: false, why: 'newer' });
    expect(storage.map.get(KEY)).toBe(raw);
  });

  it('reports a full or blocked storage and keeps the old data', () => {
    add('قديم');
    const before = storage.map.get(KEY);
    storage.state.limit = storage.used() + 5;
    expect(add('x'.repeat(500))).toEqual({ ok: false, why: 'quota' });
    expect(storage.map.get(KEY)).toBe(before);
    expect(read(ADHKAR).items).toHaveLength(1);
    storage.state.blocked = true;
    expect(add('أ')).toEqual({ ok: false, why: 'blocked' });
  });

  it('refuses a write the next read would drop', () => {
    expect(add('x'.repeat(LIMITS.text + 1))).toEqual({ ok: false, why: 'invalid' });
    expect(add('  ')).toEqual({ ok: false, why: 'invalid' });
    expect(storage.map.has(KEY)).toBe(false);
  });

  it('builds on what another tab wrote, and hears it', () => {
    add('من هنا');
    const theirs = item('من التاب التاني');
    let heard = 0;
    const handlers: Record<string, (e: { key: string | null }) => void> = {};
    (globalThis as { window?: unknown }).window = {
      addEventListener: (n: string, f: (e: { key: string | null }) => void) => { handlers[n] = f; },
      removeEventListener: () => {},
    };
    const off = subscribe(() => heard++);
    storage.map.set(KEY, JSON.stringify({ v: 1, data: { items: [...read(ADHKAR).items, theirs] } }));
    handlers.storage({ key: KEY });
    handlers.storage({ key: 'other.app' });
    expect(heard).toBe(1);
    add('بعدها');
    expect(read(ADHKAR).items.map((x) => x.text)).toEqual(['من هنا', 'من التاب التاني', 'بعدها']);
    off();
    delete (globalThis as { window?: unknown }).window;
  });

  it('gives react the same object until the text changes', () => {
    add('أ');
    expect(peek(ADHKAR)).toBe(peek(ADHKAR));
  });

  it('writes several keys all or nothing', () => {
    storage.map.set('a', 'old-a');
    storage.map.set('b', 'old-b');
    storage.state.limit = storage.used() + 10;
    expect(writeAll([['a', 'new-a'], ['c', 'x'.repeat(100)], ['b', 'new-b']])).toEqual({ ok: false, why: 'quota' });
    expect(Object.fromEntries(storage.map)).toEqual({ a: 'old-a', b: 'old-b' });
  });
});

describe('the schemas', () => {
  it('cannot be used to pollute a prototype', () => {
    const evil = JSON.parse('{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"items":[{"__proto__":{"polluted":1}}],"days":{"__proto__":["fajr"],"constructor":["fajr"]},"lists":[{"__proto__":{"a":1}}]}');
    for (const s of [FAVORITES, ADHKAR, DUAS, TRACKING]) s.parse(evil);
    expect(({} as { polluted?: number }).polluted).toBeUndefined();
    expect(Object.keys(TRACKING.parse(evil).days)).toEqual([]);
  });

  it('strips control and direction-override characters, keeps lines and markup as text', () => {
    expect(cleanText('  a\r\nb\u0000\u202Ec  ')).toBe('a\nbc');
    const html = '<img src=x onerror=alert(1)> https://example.com';
    expect(ADHKAR.parse({ items: [item(html)] }).items[0].text).toBe(html);
  });

  it('checks ids, counts and lengths', () => {
    const bad = [{ ...item('أ'), id: 'a b' }, item('أ', 0), item('أ', 1.5), item('أ', LIMITS.count + 1), item(' أ'), { ...item('أ'), count: undefined }];
    for (const x of bad) expect(ADHKAR.parse({ items: [x] }).items).toEqual([]);
    expect(DUAS.parse({ lists: [{ id: newId(), kind: 'person', name: 'x'.repeat(61), note: '', items: [] }] }).lists).toEqual([]);
    expect(newId()).toMatch(/^[a-z]{12}$/);
  });

  it('keeps favourites as references and toggles them', () => {
    const refs: Ref[] = [
      { kind: 'chapter', slug: 'sleep' },
      { kind: 'dhikr', slug: 'sleep', i: 0, h: textHash('x') },
      { kind: 'hadith', col: 'bukhari', book: '1', n: 5.2, h: textHash('y') },
    ];
    let f = FAVORITES.empty();
    refs.forEach((r, i) => { f = toggleFavorite(f, r, i); });
    expect(FAVORITES.parse(f)).toEqual(f);
    expect(f.items[0].kind).toBe('hadith');
    expect(JSON.stringify(f)).not.toContain('"text"');
    f = toggleFavorite(f, refs[1], 9);
    expect(isFavorite(f, refs[1])).toBe(false);
    expect(FAVORITES.parse({ items: [{ kind: 'hadith', col: '../x', book: '1', n: 1, h: textHash('y'), at: 1 }] }).items).toEqual([]);
  });

  it('orders and puts back', () => {
    expect(move([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(move([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
    expect(insertAt([1, 3], 1, 2)).toEqual([1, 2, 3]);
  });

  it('ticks a day, counts it, and counts an added item only from its day', () => {
    const custom = { id: newId(), name: 'رياضة', from: '2026-12-20' };
    let t = { ...TRACKING.empty(), custom: [custom] };
    t = setDone(t, '2026-12-25', 'fajr', true);
    t = setDone(t, '2026-12-25', 'fajr', true);
    expect(dayOf(t, '2026-12-25', true)).toMatchObject({ done: 2, total: 9 });
    expect(dayOf(t, '2026-12-19', false)).toMatchObject({ done: 0, total: 8 });
    expect(setDone(t, '2026-12-25', 'fajr', false).days).toEqual({});
    expect(TRACKING.parse(t)).toEqual(t);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(TRACKING.parse({ days: { '2026-02-30': ['fajr'], '2026-02-01': ['nope', 'isha', 'isha'] } }).days).toEqual({ '2026-02-01': ['isha'] });
  });

  it('reminds after 14 days only when there is data, and can be put off', () => {
    const day = 86400000;
    const none = { last: null, since: null, dismissed: null };
    expect(remindBackup({ ...none, since: 0 }, true, 14 * day)).toBe(true);
    expect(remindBackup({ ...none, since: 0 }, true, 13 * day)).toBe(false);
    expect(remindBackup({ ...none, since: 0 }, false, 99 * day)).toBe(false);
    expect(remindBackup(none, true, 99 * day)).toBe(false);
    expect(remindBackup({ ...none, since: 0, last: 30 * day }, true, 40 * day)).toBe(false);
    expect(remindBackup({ ...none, since: 0, dismissed: 20 * day }, true, 30 * day)).toBe(false);
    expect(remindBackup({ ...none, since: 0, dismissed: 20 * day }, true, 34 * day)).toBe(true);
  });
});
