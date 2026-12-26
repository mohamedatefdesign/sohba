// the keys the three parts of this release added, through one export and back
import { describe, expect, it } from 'vitest';
import { DHIKR_KEY } from '@/lib/dhikr';
import { applyBackup, buildBackup, parseBackup } from '@/lib/mine/backup';
import { PAGE_COLOUR_KEY } from '@/lib/pageColour';
import { PHOTOS_KEY } from '@/lib/photos';
import { fakeStorage } from './helpers';

const added = {
  [PAGE_COLOUR_KEY]: 'old',
  [PHOTOS_KEY]: JSON.stringify({ phone: { day: 'cream', night: 'navy' }, wide: { day: 'cream', night: 'navy' } }),
  [DHIKR_KEY]: JSON.stringify({ mode: 'dhikr', pick: '0/23', each: { '0/23': { count: 4, laps: 1, target: 10, total: 14, day: 'Fri Dec 25 2026' } } }),
};

describe('the backup holds every new key', () => {
  it('page colour, solid backgrounds and dhikr counts come back to the letter', () => {
    const from = fakeStorage();
    for (const [k, v] of Object.entries(added)) from.map.set(k, v);
    const built = buildBackup(new Date('2026-12-26T00:00:00Z'));
    if (!built.ok) throw new Error(built.error);
    const got = parseBackup(built.text);
    if (!got.ok) throw new Error(got.error);
    for (const mode of ['merge', 'replace'] as const) {
      const to = fakeStorage();
      expect(applyBackup(got.backup, mode, 1).ok).toBe(true);
      for (const [k, v] of Object.entries(added)) expect(to.map.get(k), `${mode} ${k}`).toBe(v);
    }
  });
});
