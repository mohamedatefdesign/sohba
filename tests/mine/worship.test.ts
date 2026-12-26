import { beforeEach, describe, expect, it } from 'vitest';
import {
  TRACKING, autoTick, dayOf, mergeTracking, moveItem, orderedItems, setDone, setMosque, setShown, toggleWeekday, type Tracking,
} from '@/lib/mine/schemas';
import { applyBackup, parseBackup, summary } from '@/lib/mine/backup';
import { chapterItem, daysLine, monthGrid, prayedLine, shiftMonth, weekSummary } from '@/lib/mine/worship';
import { read, update } from '@/lib/mine/store';
import { matches } from '@/lib/search';
import { sectionByHref } from '@/lib/sections';
import { placeNow } from '@/lib/time';
import { fakeStorage } from './helpers';

let storage: ReturnType<typeof fakeStorage>;
beforeEach(() => { storage = fakeStorage(); });

const ids = (t: Tracking, day: string, today?: string) => dayOf(t, day, false, today).tasks.map((x) => x.id);
const task = (t: Tracking, day: string, id: string, wird = false) => dayOf(t, day, wird).tasks.find((x) => x.id === id)!;
const DAY = '2026-12-25'; // a friday
const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

// exactly what the live version writes
const LIVE: Tracking = {
  custom: [{ id: 'ffffffffffff', name: 'حاجة', from: '2026-12-01' }],
  days: { '2026-12-23': ['fajr', 'wird', 'ffffffffffff'], '2026-12-24': ['isha', 'morning'] },
};

describe('the upgrade', () => {
  it('reads what the live version saved, unchanged, and shows the same items', () => {
    storage.map.set('sohba.mine.tracking', JSON.stringify({ v: 1, data: LIVE }));
    expect(read(TRACKING)).toEqual(LIVE);
    expect(ids(read(TRACKING), DAY, DAY)).toEqual([...PRAYERS, 'wird', 'morning', 'evening', 'ffffffffffff']);
    expect(dayOf(read(TRACKING), '2026-12-23', false).done).toBe(3);
    update(TRACKING, (t) => setDone(t, DAY, 'fajr', true));
    expect(read(TRACKING).days).toMatchObject(LIVE.days);
    expect([...storage.map.keys()].some((k) => k.includes('.bak.'))).toBe(false);
  });

  it('imports a backup made by the live version, and adds no new field', () => {
    const file = JSON.stringify({
      app: 'sohba', version: 1, date: '2026-12-20T10:00:00.000Z',
      mine: { favorites: { items: [] }, adhkar: { items: [] }, duas: { lists: [] }, tracking: LIVE }, keys: {},
    });
    const got = parseBackup(file);
    expect(got.ok).toBe(true);
    if (!got.ok) return;
    expect(summary(got.backup).days).toBe(2);
    for (const mode of ['replace', 'merge'] as const) {
      expect(applyBackup(got.backup, mode, 1)).toEqual({ ok: true });
      expect(read(TRACKING)).toEqual(LIVE);
    }
  });

  it('keeps the new fields through the schema, and drops junk in them', () => {
    let t = setShown(LIVE, 'quran', true, DAY);
    t = toggleWeekday(moveItem(t, 'quran', 1), 'quran', 1);
    t = autoTick(setMosque(t, DAY, 'fajr', true), DAY, 'evening');
    t = setDone(t, DAY, 'evening', false);
    expect(TRACKING.parse(t)).toEqual(t);
    expect(TRACKING.parse({ ...LIVE, shown: { quran: 'yes', nope: true }, week: { quran: [1, 1], wird: [] }, since: { dua: 'x' }, order: [5, 'x'], mosque: [] })).toEqual(LIVE);
  });
});

describe('choosing', () => {
  it('turns a ready item on from today, off again, and keeps past ticks', () => {
    let t = setShown(TRACKING.empty(), 'charity', true, DAY);
    expect(ids(t, DAY, DAY)).toContain('charity');
    expect(ids(t, '2026-12-24', DAY)).not.toContain('charity');
    t = setDone(t, DAY, 'charity', true);
    t = setShown(t, 'charity', false, DAY);
    expect(ids(t, DAY, DAY)).not.toContain('charity');
    expect(ids(t, DAY, '2026-12-26')).toContain('charity');
  });

  it('reorders among the items that are on, custom ones included', () => {
    const t = moveItem(LIVE, 'ffffffffffff', -1);
    expect(ids(t, DAY).slice(5)).toEqual(['wird', 'morning', 'ffffffffffff', 'evening']);
    expect(moveItem(t, 'wird', -1)).toBe(t);
    expect(orderedItems(t)).toHaveLength(11);
  });

  it('shows and counts a weekday item on its days only', () => {
    let t = TRACKING.empty();
    for (const d of [0, 1, 2, 3, 4, 6]) t = toggleWeekday(t, 'wird', d);
    expect(t.week).toEqual({ wird: [5] });
    expect(ids(t, DAY, DAY)).toContain('wird');
    expect(ids(t, '2026-12-26', '2026-12-26')).not.toContain('wird');
    expect(dayOf(t, '2026-12-26', true, '2026-12-26').total).toBe(7);
    // the last day stays; all seven is «every day» again
    expect(toggleWeekday(t, 'wird', 5)).toBe(t);
    for (const d of [0, 1, 2, 3, 4, 6]) t = toggleWeekday(t, 'wird', d);
    expect(t).not.toHaveProperty('week');
  });

  it('counts nothing for the mosque mark', () => {
    const t = setMosque(TRACKING.empty(), DAY, 'fajr', true);
    expect(dayOf(t, DAY, false).done).toBe(0);
    expect(setMosque(t, DAY, 'fajr', false)).not.toHaveProperty('mosque');
  });
});

describe('automatic ticks', () => {
  it('ticks from a chapter, says so, and stays off once taken back', () => {
    let t = autoTick(TRACKING.empty(), DAY, 'morning');
    expect(task(t, DAY, 'morning')).toMatchObject({ done: true, auto: true });
    t = setDone(t, DAY, 'morning', false);
    expect(task(t, DAY, 'morning').done).toBe(false);
    expect(autoTick(t, DAY, 'morning')).toBe(t);
    // by hand it can be ticked again, and tomorrow is a new day
    t = setDone(t, DAY, 'morning', true);
    expect(task(t, DAY, 'morning')).toMatchObject({ done: true, auto: false });
    expect(task(autoTick(t, '2026-12-26', 'morning'), '2026-12-26', 'morning').auto).toBe(true);
  });

  it('does not write for an item that is off or already ticked by hand', () => {
    const t = setDone(TRACKING.empty(), DAY, 'morning', true);
    expect(autoTick(t, DAY, 'morning')).toBe(t);
    expect(autoTick(t, DAY, 'sleep')).toBe(t);
  });

  it('lets the wird tick be taken back for that day', () => {
    const t = TRACKING.empty();
    expect(task(t, DAY, 'wird', true)).toMatchObject({ done: true, auto: true });
    const off = setDone(t, DAY, 'wird', false, true);
    expect(task(off, DAY, 'wird', true).done).toBe(false);
    expect(task(off, '2026-12-26', 'wird', true).done).toBe(true);
    // a tick made by hand and taken back does not block the wird later
    const hand = setDone(setDone(t, DAY, 'wird', true), DAY, 'wird', false);
    expect(task(hand, DAY, 'wird', true).done).toBe(true);
  });

  it('matches chapters to items by the place clock', () => {
    const times = { fajr: 300, asr: 900 };
    expect([299, 300, 899, 900, 1439].map((m) => chapterItem('morning-evening', m, times))).toEqual([null, 'morning', 'morning', 'evening', 'evening']);
    expect(chapterItem('sleep', 0, times)).toBe('sleep');
    expect(chapterItem('after-salah', 0, times)).toBe('aftersalah');
    expect(chapterItem('waking', 400, times)).toBeNull();
  });
});

describe('days and months', () => {
  it('turns over at the place midnight', () => {
    const before = placeNow(new Date('2026-12-31T21:59:59Z'), 'Africa/Cairo').dateKey;
    const after = placeNow(new Date('2026-12-31T22:00:00Z'), 'Africa/Cairo').dateKey;
    expect([before, after]).toEqual(['2026-12-31', '2027-01-01']);
    const t = setDone(TRACKING.empty(), before, 'isha', true);
    expect(dayOf(t, after, false, after).done).toBe(0);
  });

  it('lays a month out from saturday, across year and leap edges', () => {
    expect(monthGrid('2026-12').blanks).toBe(3); // tuesday
    expect(monthGrid('2027-05').blanks).toBe(0); // saturday
    expect(monthGrid('2028-02').days).toHaveLength(29);
    expect(monthGrid('2027-02').days.at(-1)).toBe('2027-02-28');
    expect([shiftMonth('2027-01', -1), shiftMonth('2026-12', 1)]).toEqual(['2026-12', '2027-01']);
  });

  it('counts the seven days that end today', () => {
    let t = setDone(TRACKING.empty(), '2026-12-19', 'fajr', true);
    t = setDone(t, '2026-12-18', 'dhuhr', true);
    t = setDone(t, DAY, 'evening', true);
    const s = weekSummary(t, DAY, (d) => d === DAY);
    expect(s.prayers).toEqual({ done: 1, total: 35 });
    expect(s.items.find((x) => x.id === 'evening')).toMatchObject({ done: 1, total: 7 });
    expect(s.items.find((x) => x.id === 'wird')).toMatchObject({ done: 1, total: 7 });
  });

  it('says one, two, few and many', () => {
    expect([0, 1, 2, 3, 10, 11, 30].map((n) => prayedLine(n, 35))).toEqual([
      'الصلوات المتعلّمة: ٠ من ٣٥', 'صليت صلاة واحدة من ٣٥', 'صليت صلاتين من ٣٥', 'صليت ٣ صلوات من ٣٥', 'صليت ١٠ صلوات من ٣٥', 'صليت ١١ من ٣٥', 'صليت ٣٠ من ٣٥',
    ]);
    expect([0, 1, 2, 3, 7].map((n) => daysLine(n, 7))).toEqual(['٠ من ٧', 'يوم واحد من ٧', 'يومين من ٧', '٣ أيام من ٧', '٧ أيام من ٧']);
  });
});

describe('merge and name', () => {
  it('joins two records without changing what the device shows', () => {
    const mine = setShown(autoTick(TRACKING.empty(), DAY, 'morning'), 'dua', true, DAY);
    let theirs = setShown(setShown(TRACKING.empty(), 'dua', true, DAY), 'dua', false, DAY);
    theirs = setDone(autoTick(theirs, DAY, 'morning'), DAY, 'morning', false);
    theirs = setMosque(theirs, DAY, 'asr', true);
    const all = mergeTracking(mine, theirs);
    expect(task(all, DAY, 'morning').done).toBe(true);
    expect(all.shown).toEqual({ dua: true });
    expect(all.mosque).toEqual({ [DAY]: ['asr'] });
    expect(TRACKING.parse(all)).toEqual(all);
  });

  it('is found by the new name and by the old words', () => {
    const s = sectionByHref('/tracking')!;
    expect(s.name).toBe('عبادتي');
    for (const q of ['عبادتي', 'متابعة العبادة', 'المتابعة']) expect(matches(q, s.name, ...s.words)).toBe(true);
  });
});
