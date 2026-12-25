// where the adhkar reader is in each chapter, for one day. pure: the store that
// keeps it in the browser is components/readerStore.ts

export const READER_KEY = 'sohba.adhkar.reader';

export type View = 'one' | 'list';
/** `at` is the dhikr shown (the number of items = the end), `done` the repeats counted per dhikr */
export type Progress = { at: number; done: number[] };
export type Saved = { view: View; day: string; chapters: Record<string, Progress> };

export const START: Progress = { at: 0, done: [] };

const whole = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : 0);

/** the stored value, whatever it holds. another day keeps the chosen view only */
export function parseSaved(raw: string | null, day: string): Saved {
  const out: Saved = { view: 'one', day, chapters: {} };
  let v: { view?: unknown; day?: unknown; chapters?: unknown } | null = null;
  try {
    v = JSON.parse(raw ?? '');
  } catch {
    return out;
  }
  if (v?.view === 'list') out.view = 'list';
  if (v?.day !== day || !v.chapters || typeof v.chapters !== 'object') return out;
  for (const [slug, p] of Object.entries(v.chapters as Record<string, Partial<Progress> | null>)) {
    if (!/^[a-z-]+$/.test(slug) || !p || typeof p !== 'object') continue;
    out.chapters[slug] = { at: whole(p.at), done: Array.isArray(p.done) ? p.done.slice(0, 500).map(whole) : [] };
  }
  return out;
}

/** how many taps finish a dhikr: a dhikr with no count in the data takes one «تم» */
export const needed = (count: number | null | undefined) => (typeof count === 'number' && count > 0 ? count : 1);

/** a stored place laid over the chapter as it is: nothing out of range */
export function fitTo(p: Progress | undefined, counts: (number | null)[]): Progress {
  return {
    at: Math.min(p?.at ?? 0, counts.length),
    done: counts.map((c, i) => Math.min(p?.done[i] ?? 0, needed(c))),
  };
}

/** one repeat of the dhikr shown. `finished` when this tap completed it */
export function countOne(p: Progress, counts: (number | null)[]): { next: Progress; finished: boolean } {
  const i = p.at;
  if (i >= counts.length || p.done[i] >= needed(counts[i])) return { next: p, finished: false };
  const done = [...p.done];
  done[i] += 1;
  return { next: { at: i, done }, finished: done[i] >= needed(counts[i]) };
}

/** takes back the last repeat: `last` is the dhikr it was counted on, which is shown again */
export function uncount(p: Progress, last: number | undefined): Progress {
  const i = last !== undefined && p.done[last] > 0 ? last : p.at;
  if (!(p.done[i] > 0)) return p;
  const done = [...p.done];
  done[i] -= 1;
  return { at: i, done };
}

export const moveTo = (p: Progress, to: number, total: number): Progress => ({ ...p, at: Math.max(0, Math.min(total, to)) });
