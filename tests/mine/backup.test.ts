import { beforeEach, describe, expect, it } from 'vitest';
import adhkar from '@/data/adhkar-full.json';
import { hadithNumber, numberingNote } from '@/lib/hadithRef';
import { MAX_BYTES, applyBackup, buildBackup, hasData, parseBackup, somethingToKeep, summary } from '@/lib/mine/backup';
import { parseSaved } from '@/lib/reader';
import { PAGE_COLOURS, PAGE_COLOUR_KEY } from '@/lib/pageColour';
import { resolveDhikr, resolveHadith } from '@/lib/mine/refs';
import { ADHKAR, DUAS, FAVORITES, LIMITS, TRACKING, newId, textHash, setDone, toggleFavorite } from '@/lib/mine/schemas';
import { PREFIX, read, update } from '@/lib/mine/store';
import { wirdDone } from '@/lib/mine/wirdDone';
import { ADHKAR_TOTAL, TASBIH_TARGET, quranPortion } from '@/lib/portion';
import { fakeStorage } from './helpers';

let storage: ReturnType<typeof fakeStorage>;
beforeEach(() => { storage = fakeStorage(); });

const NOW = new Date('2026-12-25T10:00:00Z');
const WIRD = JSON.stringify({ plan: 'khatma', start: '2026-12-01', days: { '2026-12-20': { chunks: [0, 1], adhkar: 3, tasbih: 5 } } });

function seed() {
  update(FAVORITES, (f) => toggleFavorite(f, { kind: 'chapter', slug: 'sleep' }, 1));
  update(ADHKAR, () => ({ items: [{ id: 'aaaaaaaaaaaa', text: 'ذكري', count: 3 }] }));
  update(DUAS, () => ({ lists: [{ id: 'bbbbbbbbbbbb', kind: 'person' as const, name: 'اسم', note: 'ملاحظة', items: [{ id: 'cccccccccccc', text: 'دعاء', count: null }] }] }));
  update(TRACKING, (t) => setDone(t, '2026-12-25', 'fajr', true));
  storage.map.set('sohba.wird.v2', WIRD);
  storage.map.set('sohba.name', 'تيفو');
  storage.map.set('sohba.theme', 'night');
  storage.map.set('sohba.place.v1', '{"id":"cairo","label":"القاهرة","lat":30,"lon":31,"tz":"Africa/Cairo","source":"manual","extra":1}');
  storage.map.set('sohba.photos', '{"phone":{"day":"22","night":"nope"},"wide":{"day":"cream","night":"navy"}}');
  storage.map.set('sohba.adhkar.reader', '{"view":"list","day":"2026-12-25","chapters":{"mine":{"at":1,"done":[1]}}}');
  storage.map.set('sohba.font', 'comic');
  storage.map.set('unrelated', 'secret');
}

const exported = () => {
  const b = buildBackup(NOW);
  if (!b.ok) throw new Error(b.error);
  return b;
};
const tamper = (fn: (v: any) => void) => {
  const v = JSON.parse(exported().text);
  fn(v);
  return parseBackup(JSON.stringify(v));
};

describe('page colour', () => {
  it('is exported and imported when it is one of the five', () => {
    for (const id of PAGE_COLOURS.map((o) => o.id)) {
      storage.map.set(PAGE_COLOUR_KEY, id);
      const { backup, text } = exported();
      expect(backup.keys[PAGE_COLOUR_KEY]).toBe(id);
      expect(parseBackup(text).ok).toBe(true);
    }
  });

  it('junk is left out of an export and refuses an import', () => {
    storage.map.set(PAGE_COLOUR_KEY, 'neon');
    expect(exported().backup.keys[PAGE_COLOUR_KEY]).toBeUndefined();
    for (const bad of ['neon', '', '"grey"', 5, null]) expect(tamper((v) => { v.keys[PAGE_COLOUR_KEY] = bad; }).ok, String(bad)).toBe(false);
  });
});

describe('export', () => {
  it('holds a version, a date, every collection and only the keys that pass their own rules', () => {
    seed();
    const { backup, text } = exported();
    expect(backup).toMatchObject({ app: 'sohba', version: 1, date: NOW.toISOString() });
    expect(Object.keys(backup.keys).sort()).toEqual(['sohba.adhkar.reader', 'sohba.name', 'sohba.photos', 'sohba.place.v1', 'sohba.theme', 'sohba.wird.v2']);
    expect(backup.keys['sohba.place.v1']).not.toContain('extra');
    expect(backup.keys['sohba.photos']).not.toContain('nope');
    expect(JSON.parse(backup.keys['sohba.photos'])).toEqual({ phone: { day: '22' }, wide: { day: 'cream', night: 'navy' } });
    expect(text).not.toContain('secret');
    expect(parseBackup(text).ok).toBe(true);
  });

  it('an empty device exports a file that imports', () => {
    expect(parseBackup(exported().text).ok).toBe(true);
    expect(hasData()).toBe(false);
    seed();
    expect(hasData()).toBe(true);
  });

  it('refuses when a collection is from a newer app', () => {
    storage.map.set(`${PREFIX}duas`, '{"v":9,"data":{}}');
    expect(buildBackup(NOW).ok).toBe(false);
  });
});

describe('import validation', () => {
  beforeEach(seed);

  it('rejects what is not ours', () => {
    for (const text of ['', '{', '[]', 'null', '{"app":"other"}', '<html>']) expect(parseBackup(text).ok, text).toBe(false);
  });

  it('rejects by size before parsing', () => {
    expect(parseBackup(' '.repeat(MAX_BYTES + 1)).ok).toBe(false);
  });

  it('rejects any wrong field, type or unknown key, as a whole', () => {
    const cases: ((v: any) => void)[] = [
      (v) => { v.version = 2; },
      (v) => { v.date = 'yesterday'; },
      (v) => { v.extra = 1; },
      (v) => { delete v.mine; },
      (v) => { delete v.mine.duas; },
      (v) => { delete v.keys; },
      (v) => { v.keys = []; },
      (v) => { v.mine.other = {}; },
      (v) => { v.mine.adhkar.items[0].text = 5; },
      (v) => { v.mine.adhkar.items[0].html = '<b>'; },
      (v) => { v.mine.adhkar.items[0].count = '3'; },
      (v) => { v.mine.adhkar.items.push(v.mine.adhkar.items[0]); },
      (v) => { v.mine.duas.lists[0].kind = 'x'; },
      (v) => { v.mine.favorites.items[0].slug = '../../x'; },
      (v) => { v.mine.tracking.days['not-a-day'] = ['fajr']; },
      (v) => { v.keys['evil.key'] = '1'; },
      (v) => { v.keys['sohba.theme'] = 'pink'; },
      (v) => { v.keys['sohba.theme'] = 1; },
      (v) => { v.keys['sohba.wird.v2'] = '{}'; },
    ];
    cases.forEach((fn, i) => expect(tamper(fn).ok, String(i)).toBe(false));
  });

  it('refuses a __proto__ key and pollutes nothing', () => {
    for (const at of ['"keys":{', '"mine":{', '{']) {
      const text = exported().text.replace(at, `${at}"__proto__":{"polluted":1},`);
      expect(parseBackup(text).ok, at).toBe(false);
    }
    expect(({} as { polluted?: number }).polluted).toBeUndefined();
  });

  it('says what the file holds', () => {
    expect(summary(exported().backup)).toEqual({ favorites: 1, adhkar: 1, sections: 0, people: 1, duas: 1, days: 1, bookmarks: 0, wirdDays: 1, owed: 0, dhikr: 0, settings: 5 });
  });
});

describe('import', () => {
  const file = () => { seed(); return exported().backup; };

  it('restores a wiped device exactly', () => {
    const backup = file();
    storage = fakeStorage();
    expect(applyBackup(backup, 'merge', 5)).toEqual({ ok: true });
    expect(read(DUAS).lists[0].name).toBe('اسم');
    expect(storage.map.get('sohba.name')).toBe('تيفو');
    expect(JSON.parse(storage.map.get('sohba.wird.v2')!).start).toBe('2026-12-01');
  });

  it('merge keeps everything on the device and does not multiply on a second run', () => {
    const backup = file();
    update(ADHKAR, () => ({ items: [{ id: 'aaaaaaaaaaaa', text: 'اتعدّل', count: null }] }));
    update(TRACKING, (t) => setDone(t, '2026-12-25', 'isha', true));
    storage.map.set('sohba.theme', 'day');
    storage.map.set('sohba.wird.v2', JSON.stringify({ plan: 'fixed', start: '2026-12-24', days: { '2026-12-24': { chunks: [1], adhkar: 1, tasbih: 1 } } }));
    applyBackup(backup, 'merge', 5);
    applyBackup(backup, 'merge', 6);
    expect(read(ADHKAR).items.map((x) => x.text)).toEqual(['اتعدّل', 'ذكري']);
    expect(read(DUAS).lists).toHaveLength(1);
    expect(read(DUAS).lists[0].items).toHaveLength(1);
    expect(read(FAVORITES).items).toHaveLength(1);
    expect(read(TRACKING).days['2026-12-25']).toEqual(['fajr', 'isha']);
    expect(storage.map.get('sohba.theme')).toBe('day');
    const wird = JSON.parse(storage.map.get('sohba.wird.v2')!);
    expect(wird).toMatchObject({ plan: 'fixed', start: '2026-12-01' });
    expect(Object.keys(wird.days).sort()).toEqual(['2026-12-20', '2026-12-24']);
  });

  it('replace takes the file, sets unreadable data aside and leaves other keys', () => {
    const backup = file();
    update(ADHKAR, () => ({ items: [{ id: newId(), text: 'هيتبدّل', count: null }] }));
    storage.map.set(`${PREFIX}duas`, 'broken');
    expect(applyBackup(backup, 'replace', 7)).toEqual({ ok: true });
    expect(read(ADHKAR).items.map((x) => x.text)).toEqual(['ذكري']);
    expect(storage.map.get(`${PREFIX}duas.bak.7`)).toBe('broken');
    expect(storage.map.get('unrelated')).toBe('secret');
  });

  it('changes nothing when the storage cannot take it all', () => {
    const backup = file();
    storage = fakeStorage();
    update(ADHKAR, () => ({ items: [{ id: newId(), text: 'القديم', count: null }] }));
    const before = new Map(storage.map);
    storage.state.limit = storage.used() + 100;
    expect(applyBackup(backup, 'replace', 5).ok).toBe(false);
    expect(storage.map).toEqual(before);
  });

  it('refuses to write over data from a newer app', () => {
    const backup = file();
    storage.map.set(`${PREFIX}adhkar`, '{"v":9,"data":{}}');
    expect(applyBackup(backup, 'replace', 5).ok).toBe(false);
    expect(storage.map.get(`${PREFIX}adhkar`)).toBe('{"v":9,"data":{}}');
  });
});

describe('security review findings', () => {
  const person = (id: string, note: string) => ({ id, kind: 'person' as const, name: 'نفس الاسم', note, items: [] });

  it('survives an inherited name used as a collection or a list id', () => {
    expect(hadithNumber('constructor', 1).sunnah).toBe(false);
    expect(numberingNote('constructor')).toContain('ترقيم النسخة');
    expect(DUAS.parse({ lists: [person('constructor', '')] }).lists).toEqual([]);
  });

  it('keeps two people of one name apart, with both notes', () => {
    update(DUAS, () => ({ lists: [person('aaaaaaaaaaaa', 'الأول')] }));
    const b = exported().backup;
    update(DUAS, () => ({ lists: [person('bbbbbbbbbbbb', 'التاني')] }));
    applyBackup(b, 'merge', 1);
    expect(read(DUAS).lists.map((l) => l.note)).toEqual(['التاني', 'الأول']);
  });

  it('counts settings and places as something a replace must keep a copy of', () => {
    expect(somethingToKeep()).toBe(false);
    storage.map.set('sohba.sabha.v1', '{"count":3,"laps":1,"total":36,"target":33,"day":"Fri Dec 25 2026"}');
    expect(hasData()).toBe(false);
    expect(somethingToKeep()).toBe(true);
  });

  it('refuses a wird day that would be dropped, and a merge that would outgrow the rules', () => {
    seed();
    const day = (chunks: number[]) => JSON.stringify({ plan: 'khatma', start: '2026-12-01', days: { '2026-12-20': { chunks, adhkar: 0, tasbih: 0 } } });
    expect(tamper((v) => { v.keys['sohba.wird.v2'] = day(Array.from({ length: 201 }, (_, i) => i)); }).ok).toBe(false);
    const b = exported().backup;
    b.keys['sohba.wird.v2'] = day(Array.from({ length: 150 }, (_, i) => i));
    storage.map.set('sohba.wird.v2', day(Array.from({ length: 150 }, (_, i) => i + 150)));
    const before = new Map(storage.map);
    expect(applyBackup(b, 'merge', 1).ok).toBe(false);
    expect(storage.map).toEqual(before);
  });

  it('cuts a huge array before walking it', () => {
    let touched = 0;
    const huge = Array.from({ length: 100000 }, () => ({ get id() { touched++; return 'x'; } }));
    ADHKAR.parse({ items: huge });
    expect(touched).toBeLessThanOrEqual(LIMITS.items);
    seed();
    expect(tamper((v) => { v.mine.adhkar.items = Array(100000).fill(0); }).ok).toBe(false);
  });

  it('reads a wird record with non-numbers as not done, without throwing', () => {
    const chunks = quranPortion('khatma', 0).chunks.map((c) => c.key);
    const state = { plan: 'khatma' as const, start: '2026-12-25', days: { '2026-12-25': { chunks, adhkar: { toString: 1, valueOf: 1 } as unknown as number, tasbih: 999 } } };
    expect(wirdDone(state, '2026-12-25')).toBe(false);
  });

  it('keeps the counter place of a list longer than two hundred', () => {
    const raw = JSON.stringify({ view: 'one', day: '2026-12-25', chapters: { mine: { at: 400, done: Array(401).fill(1) } } });
    expect(parseSaved(raw, '2026-12-25').chapters.mine.done).toHaveLength(401);
  });
});

describe('references and the wird', () => {
  const data = adhkar as unknown as Parameters<typeof resolveDhikr>[0];

  it('finds a saved dhikr by place, then by text, and says when it is gone', () => {
    const text = data.categories[0].items[2].text;
    const slug = 'morning-evening';
    expect(resolveDhikr(data, { slug, i: 2, h: textHash(text) })).toMatchObject({ i: 2, text });
    expect(resolveDhikr(data, { slug, i: 9, h: textHash(text) })).toMatchObject({ i: 2 });
    expect(resolveDhikr(data, { slug, i: 2, h: '00000000' })).toBeNull();
    expect(resolveDhikr(data, { slug: 'no-such', i: 0, h: textHash(text) })).toBeNull();
  });

  it('does the same for a hadith', () => {
    const rows = [{ n: 1, t: 'a' }, { n: 2, t: 'b' }];
    expect(resolveHadith(rows, { n: 2, h: textHash('b') })?.n).toBe(2);
    expect(resolveHadith(rows, { n: 1, h: textHash('b') })?.n).toBe(2);
    expect(resolveHadith(rows, { n: 2, h: textHash('z') })).toBeNull();
  });

  it('reads the wird as done only when all three parts are', () => {
    const chunks = quranPortion('khatma', 1).chunks.map((c) => c.key);
    const rec = { chunks, adhkar: ADHKAR_TOTAL, tasbih: TASBIH_TARGET };
    const state = { plan: 'khatma' as const, start: '2026-12-24', days: { '2026-12-25': rec } };
    expect(wirdDone(state, '2026-12-25')).toBe(true);
    expect(wirdDone(state, '2026-12-24')).toBe(false);
    expect(wirdDone({ ...state, days: { '2026-12-25': { ...rec, tasbih: 0 } } }, '2026-12-25')).toBe(false);
    expect(wirdDone(null, '2026-12-25')).toBe(false);
  });
});
