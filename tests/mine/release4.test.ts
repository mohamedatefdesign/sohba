// every key and record the parts of this release added, through one export and back
import { describe, expect, it } from 'vitest';
import { DHIKR_KEY } from '@/lib/dhikr';
import { applyBackup, buildBackup, parseBackup } from '@/lib/mine/backup';
import { AWAKE_KEY, DIM_KEY } from '@/lib/mushafPrefs';
import { PAGE_COLOUR_KEY } from '@/lib/pageColour';
import { PHOTOS_KEY } from '@/lib/photos';
import { QURAN_PAGE_KEY, QURAN_POS_KEY } from '@/lib/quranPos';
import { fakeStorage } from './helpers';

const added = {
  [PAGE_COLOUR_KEY]: 'old',
  [PHOTOS_KEY]: JSON.stringify({ phone: { day: 'cream', night: 'navy' }, wide: { day: 'cream', night: 'navy' } }),
  [DHIKR_KEY]: JSON.stringify({ mode: 'dhikr', pick: '0/23', each: { '0/23': { count: 4, laps: 1, target: 10, total: 14, day: 'Fri Dec 25 2026' } } }),
  [QURAN_POS_KEY]: JSON.stringify({ surah: 2, ayah: 253 }),
  [QURAN_PAGE_KEY]: JSON.stringify({ page: 42, surah: 2, pos: '2:253', tap: true }),
  [AWAKE_KEY]: '0',
  [DIM_KEY]: '2',
};

const records = {
  'sohba.mine.bookmarks': { items: [{ id: 'aaaaaaaaaaaa', page: 42, surah: 2, ayah: 253, name: 'علامة', at: 5 }] },
  'sohba.mine.tracking': {
    custom: [{ id: 'bbbbbbbbbbbb', name: 'حاجة بتابعها', from: '2026-12-01' }],
    days: { '2026-12-24': ['fajr'] },
    auto: { '2026-12-24': ['sleep'] },
    off: { '2026-12-23': ['morning'] },
    mosque: { '2026-12-24': ['fajr'] },
    order: ['bbbbbbbbbbbb', 'sleep'],
    shown: { sleep: true },
    since: { sleep: '2026-12-20' },
    week: { bbbbbbbbbbbb: [1, 4] },
  },
};

describe('the backup holds every new key', () => {
  it('settings, places, counts, bookmarks and «عبادتي» come back to the letter', () => {
    const from = fakeStorage();
    for (const [k, v] of Object.entries(added)) from.map.set(k, v);
    for (const [k, data] of Object.entries(records)) from.map.set(k, JSON.stringify({ v: 1, data }));
    const built = buildBackup(new Date('2026-12-26T00:00:00Z'));
    if (!built.ok) throw new Error(built.error);
    const got = parseBackup(built.text);
    if (!got.ok) throw new Error(got.error);
    for (const mode of ['merge', 'replace'] as const) {
      const to = fakeStorage();
      expect(applyBackup(got.backup, mode, 1).ok).toBe(true);
      for (const [k, v] of Object.entries(added)) expect(to.map.get(k), `${mode} ${k}`).toBe(v);
      for (const [k, data] of Object.entries(records)) expect(JSON.parse(to.map.get(k)!).data, `${mode} ${k}`).toEqual(data);
    }
  });
});
