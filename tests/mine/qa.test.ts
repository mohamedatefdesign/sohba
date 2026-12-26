import { beforeEach, describe, expect, it } from 'vitest';
import { ADHKAR, DUAS, FAVORITES, TRACKING, counterKey, dayOf, insertAt, type Item } from '@/lib/mine/schemas';
import { applyBackup, buildBackup, EXISTING, mergeMine, parseBackup, type Mine } from '@/lib/mine/backup';
import { read, update, writeAll } from '@/lib/mine/store';
import { placeNow } from '@/lib/time';
import { ADHAN_VOICES } from '@/lib/adhan';
import { fakeStorage } from './helpers';

const empty = (): Mine => ({ favorites: FAVORITES.empty(), adhkar: ADHKAR.empty(), duas: DUAS.empty(), tracking: TRACKING.empty() });
const item = (id: string, text: string): Item => ({ id, text, count: null });
beforeEach(() => { fakeStorage(); });

describe('adversarial data handling', () => {
  // intended: the backup's wording is already on the device, so nothing is lost
  it('does not add a second copy of words the list already holds', () => {
    const a = empty(); const b = empty();
    a.adhkar.items = [item('aaaaaaaaaaaa', 'edited'), item('bbbbbbbbbbbb', 'original')];
    b.adhkar.items = [item('aaaaaaaaaaaa', 'original')];
    const merged = mergeMine(a, b);
    expect(merged.adhkar.items.map((x) => x.text)).toEqual(['edited', 'original']);
  });

  // intended, and said on the import screen: merge keeps the device's single fields
  it('keeps the device name and note of a loved one edited on both sides', () => {
    const a = empty(); const b = empty();
    a.duas.lists = [{ id: 'aaaaaaaaaaaa', kind: 'person', name: 'new name', note: 'new note', items: [] }];
    b.duas.lists = [{ id: 'aaaaaaaaaaaa', kind: 'person', name: 'old name', note: 'old note', items: [] }];
    const lists = mergeMine(a, b).duas.lists;
    expect(lists).toHaveLength(1);
    expect(lists[0]).toMatchObject({ name: 'new name', note: 'new note' });
  });

  // with every later write refused the first key cannot be put back; what matters
  // is that no key that held data is ever left empty
  it('does not erase any key when rollback itself cannot write', () => {
    const s = fakeStorage();
    s.map.set('a', 'old-a'); s.map.set('b', 'old-b');
    let writes = 0;
    const original = s.setItem;
    s.setItem = (k, v) => { if (++writes >= 2) throw Object.assign(new Error('quota'), { name: 'QuotaExceededError' }); original(k, v); };
    expect(writeAll([['a', 'new-a'], ['b', 'new-b']]).ok).toBe(false);
    expect(Object.fromEntries(s.map)).toEqual({ a: 'new-a', b: 'old-b' });
  });

  it('keys the counter by the exact list, in letters only', () => {
    const list = [item('aaaaaaaaaaaa', 'one'), item('bbbbbbbbbbbb', 'two')];
    expect(counterKey('mine', list)).toMatch(/^mine-[a-p]{8}$/);
    expect(counterKey('mine', list)).toBe(counterKey('mine', [...list]));
    expect(counterKey('mine', [list[1], list[0]])).not.toBe(counterKey('mine', list));
  });

  it('undo can restore an item when another tab restored that same item first', () => {
    const old = item('aaaaaaaaaaaa', 'original');
    update(ADHKAR, () => ({ items: [old] }));
    update(ADHKAR, () => ({ items: [] }));
    update(ADHKAR, () => ({ items: [{ ...old, text: 'other tab edit' }] }));
    const result = update(ADHKAR, (data) => ({ items: insertAt(data.items, 0, old) }));
    expect(result.ok).toBe(true);
    expect(read(ADHKAR).items.some((x) => x.text === 'other tab edit')).toBe(true);
  });

  it('counts custom items only when active, including historically checked ones', () => {
    const t = { custom: [{ id: 'aaaaaaaaaaaa', name: 'custom', from: '2026-12-25' }], days: { '2026-12-24': ['aaaaaaaaaaaa'] } };
    expect(dayOf(t, '2026-12-24', false)).toMatchObject({ done: 1, total: 9 });
    expect(dayOf(t, '2026-12-23', false)).toMatchObject({ done: 0, total: 8 });
  });

  it('uses the selected place on opposite sides of midnight and year boundaries', () => {
    const now = new Date('2026-12-31T12:30:00Z');
    expect(placeNow(now, 'Pacific/Kiritimati').dateKey).toBe('2027-01-01');
    expect(placeNow(now, 'Pacific/Honolulu').dateKey).toBe('2026-12-31');
  });

  it('round trips every supported existing key to an empty device', () => {
    const s = fakeStorage();
    const fixtures: Record<string, string> = {
      'sohba.wird.v2': JSON.stringify({ plan: 'fixed', start: '2026-12-25', days: {} }),
      'sohba.name': 'Name', 'sohba.method': 'egypt', 'sohba.font': 'amiri', 'sohba.theme': 'night',
      'sohba.theme.auto': '1', 'sohba.type': 'lg',
      'sohba.place.v1': JSON.stringify({ id: 'cairo', label: 'Cairo', lat: 30, lon: 31, tz: 'Africa/Cairo', source: 'manual' }),
      'sohba.place.declined': '1', 'sohba.photos': JSON.stringify({ phone: {}, wide: {} }),
      'sohba.adhkar.reader': JSON.stringify({ view: 'one', day: '2026-12-25', chapters: { mine: { at: 1, done: [3] } } }),
      'sohba.quran.pos': JSON.stringify({ surah: 1, ayah: 2 }), 'sohba.quran.reciter': 'Alafasy_128kbps',
      'sohba.fasting.owed': '12', 'sohba.mushaf.page': 'grey',
      'sohba.sabha.dhikr.v1': JSON.stringify({ mode: 'dhikr', pick: '0/19', each: { '0/19': { count: 1, laps: 0, target: 3, total: 1, day: 'Fri Dec 25 2026' } } }),
      'sohba.quran.page': JSON.stringify({ page: 3, surah: 2, pos: '1:2', tap: false }), 'sohba.mushaf.awake': '0', 'sohba.mushaf.dim': '2',
      'sohba.sabha.v1': JSON.stringify({ count: 3, laps: 1, total: 36, target: 33, day: 'Fri Dec 25 2026' }),
    };
    // Include a voice selected from the app's own valid options.
    const voice = ADHAN_VOICES[0].id;
    fixtures['sohba.adhan'] = JSON.stringify({ on: true, voice, offset: 10 });
    expect(Object.keys(fixtures).sort()).toEqual(Object.keys(EXISTING).sort());
    for (const [k, v] of Object.entries(fixtures)) s.map.set(k, v);
    const built = buildBackup(new Date('2026-12-25T00:00:00Z'));
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const parsed = parseBackup(built.text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const wiped = fakeStorage();
    expect(applyBackup(parsed.backup, 'replace', 1).ok).toBe(true);
    for (const [k, v] of Object.entries(fixtures)) expect(wiped.map.get(k), k).toBe(EXISTING[k](v));
  });
});
