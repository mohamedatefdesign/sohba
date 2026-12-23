import { beforeEach, describe, expect, it, vi } from 'vitest';

let store: Record<string, string>;
beforeEach(() => {
  vi.resetModules();
  store = {};
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => { store[k] = v; },
  });
});

const load = () => import('@/lib/friday');

describe('fridayOf', () => {
  it('takes the weekday from the place, not from the device', async () => {
    const { fridayOf } = await load();
    // Thursday 22:30 UTC: already Friday in Cairo, still Thursday in New York
    const now = new Date('2026-12-24T22:30:00Z');
    expect(fridayOf(now, 'Africa/Cairo')).toEqual({ key: '2026-12-25', days: 0 });
    expect(fridayOf(now, 'America/New_York')).toEqual({ key: '2026-12-25', days: 1 });
  });
  it('moves to the next week on Saturday, across a year end', async () => {
    const { fridayOf } = await load();
    expect(fridayOf(new Date('2026-12-26T10:00:00Z'), 'Africa/Cairo')).toEqual({ key: '2027-01-01', days: 6 });
  });
});

describe('friday checks', () => {
  it('is one shared state: a tick reaches every subscriber', async () => {
    const f = await load();
    const seen = vi.fn();
    f.subscribeChecks(seen);
    f.toggleCheck('2026-12-25', 'ghusl');
    expect(seen).toHaveBeenCalledTimes(1);
    expect(f.getChecks('2026-12-25')).toEqual({ ghusl: true });
    expect(f.getChecks('2026-12-25')).toBe(f.getChecks('2026-12-25'));
    f.toggleCheck('2026-12-25', 'ghusl');
    expect(f.getChecks('2026-12-25')).toEqual({ ghusl: false });
  });
  it('starts empty the following week and survives a reload', async () => {
    const f = await load();
    f.toggleCheck('2026-12-25', 'salah');
    expect(f.getChecks('2027-01-01')).toEqual({});
    vi.resetModules();
    expect((await load()).getChecks('2026-12-25')).toEqual({ salah: true });
  });
  it('ignores the old undated value and leaves it in place', async () => {
    store['sohba.friday.v1'] = '{"ghusl":true}';
    const f = await load();
    expect(f.getChecks('2026-12-25')).toEqual({});
    f.toggleCheck('2026-12-25', 'khutba');
    expect(store['sohba.friday.v1']).toBe('{"ghusl":true}');
  });
  it('still ticks when storage refuses to write or holds junk', async () => {
    store['sohba.friday.v2'] = 'null';
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store[k] ?? null,
      setItem: () => { throw new Error('quota'); },
    });
    const f = await load();
    f.toggleCheck('2026-12-25', 'ghusl');
    expect(f.getChecks('2026-12-25')).toEqual({ ghusl: true });
  });
});
