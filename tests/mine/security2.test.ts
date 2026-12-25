import { beforeEach, describe, expect, it } from 'vitest';
import { MAX_BYTES, applyBackup, buildBackup, parseBackup } from '@/lib/mine/backup';
import { DUAS, TRACKING, setDone } from '@/lib/mine/schemas';
import { read, update } from '@/lib/mine/store';
import { fakeStorage } from './helpers';

// findings of the second security review of the import

let storage: ReturnType<typeof fakeStorage>;
beforeEach(() => { storage = fakeStorage(); });

const exported = () => {
  const b = buildBackup(new Date('2026-12-25T10:00:00Z'));
  if (!b.ok) throw new Error(b.error);
  return b;
};
const tamper = (fn: (v: any) => void) => {
  const v = JSON.parse(exported().text);
  fn(v);
  return parseBackup(JSON.stringify(v));
};
const wird = (chunks: number[], tasbih = 1) => JSON.stringify({ plan: 'fixed', start: '2026-12-25', days: { '2026-12-25': { chunks, adhkar: 1, tasbih } } });

describe('tracking days', () => {
  it('cannot be filled with far dates that push today out', () => {
    expect(tamper((v) => { v.mine.tracking.days['3000-01-01'] = ['fajr']; }).ok).toBe(false);
    expect(tamper((v) => { v.mine.tracking.days['1999-12-31'] = ['fajr']; }).ok).toBe(false);
  });

  it('still takes today when every day of the range is full', () => {
    const days: Record<string, string[]> = {};
    for (let t = Date.UTC(2000, 0, 1); t <= Date.UTC(2099, 11, 31); t += 86400000) {
      const d = new Date(t).toISOString().slice(0, 10);
      if (d !== '2026-12-25') days[d] = ['fajr'];
    }
    storage.map.set('sohba.mine.tracking', JSON.stringify({ v: 1, data: { custom: [], days } }));
    expect(update(TRACKING, (t) => setDone(t, '2026-12-25', 'fajr', true))).toEqual({ ok: true });
  });
});

describe('the wird record', () => {
  it('refuses places a portion cannot have, so the next tick never drops the day', () => {
    for (const chunks of [[100], [30], [1, 1], Array.from({ length: 200 }, (_, i) => i + 100)]) {
      expect(tamper((v) => { v.keys['sohba.wird.v2'] = wird(chunks); }).ok, String(chunks.slice(0, 3))).toBe(false);
    }
    expect(tamper((v) => { v.keys['sohba.wird.v2'] = wird([0, 1, 2, 3, 4, 5]); }).ok).toBe(true);
  });

  it('keeps a day whose counter has grown very large', () => {
    storage.map.set('sohba.wird.v2', wird([0], 1e9 + 1));
    expect(JSON.parse(exported().backup.keys['sohba.wird.v2']).days['2026-12-25'].tasbih).toBe(1e9 + 1);
  });
});

describe('merge', () => {
  it('keeps a note that was cleared on the device cleared', () => {
    const person = (note: string) => ({ lists: [{ id: 'aaaaaaaaaaaa', kind: 'person' as const, name: 'اسم', note, items: [] }] });
    update(DUAS, () => person('ملاحظة قديمة'));
    const file = exported().backup;
    update(DUAS, () => person(''));
    applyBackup(file, 'merge', 1);
    expect(read(DUAS).lists[0].note).toBe('');
  });
});

describe('size', () => {
  it('takes back the largest file a browser can make us write', () => {
    // about ten million characters of three bytes each, the most one site is given
    const items = (p: string) => Array.from({ length: 500 }, (_, i) => ({ id: `${p}${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}aaaaaaaaa`, text: '文'.repeat(4000), count: null }));
    update(DUAS, () => ({ lists: ['a', 'b', 'c'].map((p) => ({ id: `${p}aaaaaaaaaaa`, kind: 'section' as const, name: p, note: '', items: items(p) })) }));
    const bytes = new TextEncoder().encode(exported().text).length;
    expect(bytes).toBeGreaterThan(12 * 1024 * 1024);
    expect(bytes).toBeLessThanOrEqual(MAX_BYTES);
    expect(parseBackup(exported().text).ok).toBe(true);
  });
});
