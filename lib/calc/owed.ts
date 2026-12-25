/* Days to make up: a number the person keeps, on this device only. Undo lasts as
   long as the visit; only the number is stored. */
export const OWED_KEY = 'sohba.fasting.owed';
export const OWED_MAX = 9999;

export const parseOwed = (raw: string | null) => (raw && /^\d{1,4}$/.test(raw) ? Number(raw) : 0);

export type Owed = { count: number; undo: number[]; saved: boolean };

export function createOwed(store: () => Pick<Storage, 'getItem' | 'setItem'>) {
  let state: Owed = { count: 0, undo: [], saved: true };
  const subs = new Set<() => void>();
  const set = (next: Owed) => {
    state = next;
    subs.forEach((fn) => fn());
  };
  const write = (count: number) => {
    try {
      store().setItem(OWED_KEY, String(count));
      return true;
    } catch {
      return false;
    }
  };
  const read = () => {
    try {
      return parseOwed(store().getItem(OWED_KEY));
    } catch {
      return state.count;
    }
  };
  return {
    get: () => state,
    subscribe: (fn: () => void) => {
      subs.add(fn);
      return () => {
        subs.delete(fn);
      };
    },
    /** the stored number, on arrival and when another tab changes it */
    load() {
      // a number that could not be written is the only copy there is
      if (!state.saved) return;
      const count = read();
      if (count !== state.count) set({ count, undo: [], saved: true });
    },
    change(by: 1 | -1) {
      const from = state.saved ? read() : state.count;
      const count = Math.min(OWED_MAX, Math.max(0, from + by));
      if (count === from) return;
      set({ count, undo: [...state.undo, from].slice(-50), saved: write(count) });
    },
    undo() {
      if (!state.undo.length) return;
      const count = state.undo[state.undo.length - 1];
      set({ count, undo: state.undo.slice(0, -1), saved: write(count) });
    },
  };
}
