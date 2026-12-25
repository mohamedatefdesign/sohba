/** localStorage as the tests need it: countable, fillable, and able to refuse */
export function fakeStorage(limit = Infinity) {
  const map = new Map<string, string>();
  const state = { limit, blocked: false };
  const check = () => {
    if (state.blocked) throw new Error('SecurityError');
  };
  const used = () => [...map].reduce((n, [k, v]) => n + k.length + v.length, 0);
  const store = {
    map,
    state,
    getItem: (k: string) => { check(); return map.get(k) ?? null; },
    setItem: (k: string, v: string) => {
      check();
      const after = used() - (map.has(k) ? k.length + map.get(k)!.length : 0) + k.length + v.length;
      if (after > state.limit) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
      map.set(k, v);
    },
    removeItem: (k: string) => { check(); map.delete(k); },
    used,
  };
  (globalThis as { localStorage?: unknown }).localStorage = store;
  return store;
}
