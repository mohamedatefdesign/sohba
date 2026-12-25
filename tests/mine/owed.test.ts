import { beforeEach, describe, expect, it } from 'vitest';
import { OWED_KEY, createOwed } from '@/lib/calc/owed';
import { applyBackup, buildBackup, hasData, parseBackup, somethingToKeep, summary } from '@/lib/mine/backup';
import { FIXED_TASKS } from '@/lib/mine/schemas';
import { PRAYER_NAMES } from '@/lib/prayer';
import { fakeStorage } from './helpers';

// the days owed for fasting travel with the backup

let storage: ReturnType<typeof fakeStorage>;
beforeEach(() => { storage = fakeStorage(); });

const NOW = new Date('2026-12-25T10:00:00Z');
const exported = () => {
  const b = buildBackup(NOW);
  if (!b.ok) throw new Error(b.error);
  return b;
};
/** a file made on a device that owed this many days, read on an empty one */
function fileWith(count: string) {
  storage.map.set(OWED_KEY, count);
  const { backup } = exported();
  storage = fakeStorage();
  return backup;
}

describe('fasting days owed in the backup', () => {
  it('is exported, counts as data and shows in the preview as its own line', () => {
    storage.map.set(OWED_KEY, '7');
    const { backup, text } = exported();
    expect(backup.keys[OWED_KEY]).toBe('7');
    expect(summary(backup)).toMatchObject({ owed: 7, settings: 0 });
    expect(hasData()).toBe(true);
    expect(somethingToKeep()).toBe(true);
    expect(parseBackup(text).ok).toBe(true);
  });

  it('is not data at zero or absent', () => {
    expect(summary(exported().backup).owed).toBe(0);
    storage.map.set(OWED_KEY, '0');
    expect(hasData()).toBe(false);
  });

  it('leaves junk on the device out of the file', () => {
    for (const raw of ['', '-1', '1.5', '10000', 'abc', ' 3']) {
      storage.map.set(OWED_KEY, raw);
      expect(exported().backup.keys, raw).not.toHaveProperty([OWED_KEY]);
    }
  });

  it('refuses a file whose number is not one', () => {
    for (const bad of ['-1', '1.5', '10000', '1e3', '<b>', '', 3]) {
      const v = JSON.parse(exported().text);
      v.keys[OWED_KEY] = bad;
      expect(parseBackup(JSON.stringify(v)).ok, String(bad)).toBe(false);
    }
  });

  it('merge keeps the number on the device, and takes the file\'s where there is none', () => {
    const file = fileWith('9');
    expect(applyBackup(file, 'merge', 1)).toEqual({ ok: true });
    expect(storage.map.get(OWED_KEY)).toBe('9');
    storage.map.set(OWED_KEY, '2');
    applyBackup(file, 'merge', 2);
    expect(storage.map.get(OWED_KEY)).toBe('2');
    storage.map.set(OWED_KEY, '0');
    applyBackup(file, 'merge', 3);
    expect(storage.map.get(OWED_KEY)).toBe('0');
  });

  it('replace takes the file\'s number, and the fasting page reads it', () => {
    const file = fileWith('9');
    storage.map.set(OWED_KEY, '2');
    expect(applyBackup(file, 'replace', 1)).toEqual({ ok: true });
    const owed = createOwed(() => storage);
    owed.load();
    expect(owed.get().count).toBe(9);
  });
});

describe('tracking prayer names', () => {
  it('are the app\'s own, on the same stored ids', () => {
    const prayers = FIXED_TASKS.filter((t) => t.group === 'prayers');
    expect(prayers.map((t) => t.id)).toEqual(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']);
    expect(prayers.map((t) => t.name)).toEqual([...PRAYER_NAMES]);
  });
});
