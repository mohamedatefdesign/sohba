import { describe, expect, it } from 'vitest';
import data from '@/data/adhkar-full.json';
import { ALL_PIECES, DHIKR_KEY, PIECES, checkDhikr, counterOf, freshDhikr, mergeDhikr, overall, parseDhikr, shownPick, targetsFor, type DhikrState } from '@/lib/dhikr';
import { dhikrTexts } from '@/lib/dhikrData';
import { applyBackup, buildBackup, parseBackup, summary } from '@/lib/mine/backup';
import { fresh, restarted, tapped, type Sabha } from '@/lib/sabha';
import { fakeStorage } from '../mine/helpers';

const DAY = 'Fri Dec 25 2026';
const NEXT = 'Sat Dec 26 2026';

// which piece was asked for, without the marks: to check the offsets, never shown
const LABELS = [
  'سبحان الله', 'الحمد لله', 'لا إله إلا الله', 'الله أكبر', 'لا حول ولا قوة إلا بالله', 'سبحان الله وبحمده',
  'سبحان الله وبحمده سبحان الله العظيم', 'سبحان الله والحمد لله ولا إله إلا الله والله أكبر',
  'لا إله إلا الله وحده لا شريك له', 'سبحان الله وبحمده عدد خلقه', 'أستغفر الله وأتوب إليه',
  'اللهم صل وسلم على نبينا محمد', 'لا إله إلا أنت سبحانك إني كنت من الظالمين',
];
const letters = (s: string) => s.replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/[^\u0621-\u064A ]/g, '').trim();

describe('the pieces', () => {
  const { source } = dhikrTexts();
  const item = (p: (typeof PIECES)[number]) => data.categories[p.cat].items[p.item];
  // every definition is checked, also the one that is off
  const text = Object.fromEntries(ALL_PIECES.map((p) => [p.id, item(p).text.slice(p.from, p.to)]));

  it('leave 0/23 out of the list and its text out of the page', () => {
    expect(PIECES.map((p) => p.id)).toEqual(ALL_PIECES.map((p) => p.id).filter((id) => id !== '0/23'));
    expect(Object.keys(dhikrTexts().text)).toEqual(PIECES.map((p) => p.id));
    expect(shownPick('0/23')).toBe(PIECES[0].id);
    expect(shownPick('0/19')).toBe('0/19');
  });

  it('are the thirteen asked for, in order', () => {
    expect(ALL_PIECES.map((p) => p.id)).toEqual(['121/0', '129/10', '125/0', '121/1', '12/0', '0/16', '129/2', '129/7', '0/17', '0/19', '0/21', '0/23', '34/2']);
    // the two longest rows of the request are cut short with «...»
    ALL_PIECES.forEach((p, i) => {
      const got = letters(text[p.id]);
      const want = letters(LABELS[i]);
      expect(i === 8 || i === 9 ? got.startsWith(want) : got === want, p.id).toBe(true);
    });
  });

  it('each is one unbroken run of its item, to the letter, cut between words', () => {
    for (const p of ALL_PIECES) {
      const whole = item(p).text;
      const got = text[p.id];
      expect(whole.includes(got), p.id).toBe(true);
      expect(got, p.id).toBe(whole.slice(p.from, p.to));
      // no bracket, exclamation, stop or count note came along
      expect(got, p.id).not.toMatch(/[()!.«»]/);
      expect(got, p.id).toBe(got.trim());
      expect(whole.slice(0, p.from), p.id).not.toMatch(/[\u0621-\u0652\u0670]$/);
      expect(whole.slice(p.to), p.id).not.toMatch(/^[\u0621-\u0652\u0670]/);
    }
  });

  it('take their own count from the data, and no other number is offered', () => {
    for (const p of ALL_PIECES) {
      const own = item(p).count ?? 1;
      expect(p.own, p.id).toBe(own);
      expect(targetsFor(p.id), p.id).toEqual(own > 1 ? [33, 99, own] : [33, 99]);
    }
    expect(source).toBe('حصن المسلم');
  });
});

const tap = (s: DhikrState, id: string, n: number, day = DAY): DhikrState => {
  let c: Sabha = counterOf(s, id, day);
  for (let i = 0; i < n; i++) c = tapped(c, day);
  return { ...s, each: { ...s.each, [id]: c } };
};

describe('a count for each dhikr', () => {
  const two = (): DhikrState => tap(tap({ ...freshDhikr(), mode: 'dhikr' }, '121/0', 40), '0/19', 2);

  it('keeps count, rounds and total apart, and the overall count sums both modes', () => {
    const s = two();
    expect(s.each['121/0']).toMatchObject({ count: 7, laps: 1, total: 40 });
    expect(s.each['0/19']).toMatchObject({ count: 2, laps: 0, total: 2 });
    const free: Sabha = { ...fresh(33, DAY), total: 100 };
    expect(overall(free, s)).toBe(142);
    expect(overall(free, { ...s, mode: 'free' })).toBe(142);
  });

  it('a restart clears one dhikr and leaves the rest and every total', () => {
    const s = two();
    const after: DhikrState = { ...s, each: { ...s.each, '121/0': restarted(s.each['121/0']) } };
    expect(after.each['121/0']).toMatchObject({ count: 0, laps: 0, total: 40 });
    expect(after.each['0/19']).toBe(s.each['0/19']);
    expect(overall(fresh(33, DAY), after)).toBe(42);
  });

  it('counts to the item’s own number', () => {
    const s: DhikrState = { ...freshDhikr(), each: { '0/19': { ...fresh(33, DAY), target: 3 } } };
    expect(tap(s, '0/19', 3).each['0/19']).toMatchObject({ count: 0, laps: 1, total: 3 });
  });

  it('is read back as saved; a new day starts the round again', () => {
    const s = two();
    expect(parseDhikr(JSON.stringify(s), DAY)).toEqual(s);
    expect(parseDhikr(JSON.stringify(s), NEXT)!.each['121/0']).toMatchObject({ count: 0, laps: 1, total: 40, day: NEXT });
  });

  it('keeps a saved pick and count of the dhikr that is off', () => {
    const s = tap({ ...freshDhikr(), mode: 'dhikr', pick: '0/23' }, '0/23', 4);
    const raw = JSON.stringify(s);
    expect(parseDhikr(raw, DAY)).toEqual(s);
    expect(checkDhikr(raw)).toBe(raw);
    expect(overall(fresh(33, DAY), s)).toBe(4);
  });

  it('is safe when it is junk', () => {
    for (const raw of [null, '', 'no', 'null', '[]', '{}', '{"mode":"x"}']) expect(parseDhikr(raw, DAY), String(raw)).toBeNull();
    const got = parseDhikr('{"mode":"dhikr","pick":"9/9","each":{"9/9":{},"__proto__":{"total":5},"121/0":{"count":500,"laps":-1,"total":1.5,"target":100,"day":"Fri Dec 25 2026"}}}', DAY)!;
    expect(got).toEqual({ mode: 'dhikr', pick: '121/0', each: { '121/0': fresh(33, DAY) } });
  });
});

describe('the backup', () => {
  const one = (total: number) => ({ count: 1, laps: 0, target: 33, total, day: DAY });
  const record = (mode: string, pick: string, each: object) => JSON.stringify({ mode, pick, each });
  const file = () => {
    const storage = fakeStorage();
    storage.map.set(DHIKR_KEY, record('dhikr', '0/19', { '121/0': one(10), '0/19': { ...one(2), target: 3 } }));
    const built = buildBackup(new Date('2026-12-25T00:00:00Z'));
    if (!built.ok) throw new Error(built.error);
    const got = parseBackup(built.text);
    if (!got.ok) throw new Error(got.error);
    return got.backup;
  };

  it('exports the record and the preview counts its dhikrs', () => {
    const b = file();
    expect(JSON.parse(b.keys[DHIKR_KEY]).pick).toBe('0/19');
    expect(summary(b)).toMatchObject({ dhikr: 2, settings: 0 });
  });

  it('refuses anything unexpected', () => {
    const bad = [
      '{}', 'no', record('x', '0/19', {}), record('free', '9/9', {}), record('free', '0/19', []),
      record('free', '0/19', { '9/9': one(1) }),
      record('free', '0/19', { '121/0': { ...one(1), target: 100 } }),
      record('free', '0/19', { '121/0': { ...one(1), count: 33 } }),
      record('free', '0/19', { '121/0': { ...one(1), total: '1' } }),
      record('free', '0/19', { '121/0': { ...one(1), day: 'x'.repeat(41) } }),
    ];
    for (const raw of bad) expect(checkDhikr(raw), raw).toBeNull();
    const b = file();
    expect(parseBackup(JSON.stringify({ ...b, keys: { [DHIKR_KEY]: bad[6] } })).ok).toBe(false);
  });

  it('merge keeps the device and adds only the dhikrs it has not counted', () => {
    const b = file();
    const storage = fakeStorage();
    storage.map.set(DHIKR_KEY, record('free', '129/2', { '121/0': one(99), '0/19': { ...one(0), count: 0 } }));
    expect(applyBackup(b, 'merge', 1).ok).toBe(true);
    applyBackup(b, 'merge', 2);
    const got = JSON.parse(storage.map.get(DHIKR_KEY)!);
    expect(got).toMatchObject({ mode: 'free', pick: '129/2' });
    expect(got.each['121/0'].total).toBe(99);
    expect(got.each['0/19'].total).toBe(2);
    expect(mergeDhikr(storage.map.get(DHIKR_KEY)!, b.keys[DHIKR_KEY])).toBe(storage.map.get(DHIKR_KEY));
  });

  it('replace takes the file and leaves the free sabha’s key alone when the file has none', () => {
    const b = file();
    const storage = fakeStorage();
    storage.map.set('sohba.sabha.v1', 'kept');
    storage.map.set(DHIKR_KEY, record('free', '129/2', { '121/0': one(99) }));
    expect(applyBackup(b, 'replace', 1).ok).toBe(true);
    expect(storage.map.get(DHIKR_KEY)).toBe(b.keys[DHIKR_KEY]);
    expect(storage.map.get('sohba.sabha.v1')).toBe('kept');
  });
});
