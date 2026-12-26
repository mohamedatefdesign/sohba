// «سبحة ذكر»: which dhikr the sabha offers, and what it keeps for each one.
//
// no dhikr is typed here. a piece is a place in data/adhkar-full.json (category,
// item) and the start and end of one unbroken run of that item's text; `own` is
// the item's count in the same file. the tests check both against the data.
import { fresh, type Sabha } from './sabha';

export type Piece = { id: string; cat: number; item: number; from: number; to: number; own: number };

const piece = (cat: number, item: number, from: number, to: number, own: number): Piece => ({ id: `${cat}/${item}`, cat, item, from, to, own });

/** every definition, in the order the list shows them */
export const ALL_PIECES: readonly Piece[] = [
  piece(121, 0, 2, 19, 1),
  piece(129, 10, 28, 45, 1),
  piece(125, 0, 2, 27, 1),
  piece(121, 1, 2, 18, 1),
  piece(12, 0, 115, 156, 1),
  piece(0, 16, 2, 32, 100),
  piece(129, 2, 135, 194, 1),
  piece(129, 7, 73, 160, 1),
  piece(0, 17, 2, 121, 10),
  piece(0, 19, 2, 109, 3),
  piece(0, 21, 2, 41, 100),
  piece(0, 23, 2, 55, 10),
  piece(34, 2, 2, 70, 1),
];

/** kept out of the list until tifo decides. 0/23: one word of the source file has
    a vowel that item 0/15 of the same file writes differently. to switch it on,
    take it out of this set */
const OFF: ReadonlySet<string> = new Set(['0/23']);

/** what the list offers */
export const PIECES: readonly Piece[] = ALL_PIECES.filter((p) => !OFF.has(p.id));

/** the dhikr to show for a saved pick. the pick itself is stored as it was */
export const shownPick = (id: string) => (OFF.has(id) ? PIECES[0].id : id);

// every definition: a count or a pick saved for one that is off stays good
const byId = new Map(ALL_PIECES.map((p) => [p.id, p]));

/** 33 and 99, and the item's own count where the data has one over 1 */
export function targetsFor(id: string): number[] {
  const own = byId.get(id)?.own ?? 1;
  return own > 1 && own !== 33 && own !== 99 ? [33, 99, own] : [33, 99];
}

export const DHIKR_KEY = 'sohba.sabha.dhikr.v1';

export type Mode = 'free' | 'dhikr';
/** `each` holds only the dhikrs that were used */
export type DhikrState = { mode: Mode; pick: string; each: Record<string, Sabha> };

export const freshDhikr = (): DhikrState => ({ mode: 'free', pick: PIECES[0].id, each: {} });

export const counterOf = (s: DhikrState, id: string, day: string): Sabha => s.each[id] ?? fresh(33, day);

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const json = (raw: string | null): Obj => {
  try {
    return obj(JSON.parse(raw ?? 'null'));
  } catch {
    return {};
  }
};
const whole = (v: unknown) => (Number.isSafeInteger(v) && (v as number) > 0 ? (v as number) : 0);
const isWhole = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;

/** what storage holds, read on `day`: a bad field reads as its empty value, an unknown dhikr is left out */
export function parseDhikr(raw: string | null, day: string): DhikrState | null {
  const v = json(raw);
  if (v.mode !== 'free' && v.mode !== 'dhikr') return null;
  const out = freshDhikr();
  out.mode = v.mode;
  if (typeof v.pick === 'string' && byId.has(v.pick)) out.pick = v.pick;
  const each = obj(v.each);
  for (const { id } of ALL_PIECES) {
    if (!Object.hasOwn(each, id)) continue;
    const c = obj(each[id]);
    const target = targetsFor(id).includes(c.target as number) ? (c.target as number) : 33;
    // a new day starts the round again, as in the free sabha
    const count = c.day === day && whole(c.count) < target ? whole(c.count) : 0;
    out.each[id] = { count, laps: whole(c.laps), target, total: whole(c.total), day };
  }
  return out;
}

/** the strict rule the backup uses: the text to keep, or null for anything unexpected */
export function checkDhikr(raw: string): string | null {
  const v = json(raw);
  if ((v.mode !== 'free' && v.mode !== 'dhikr') || typeof v.pick !== 'string' || !byId.has(v.pick)) return null;
  if (!v.each || typeof v.each !== 'object' || Array.isArray(v.each)) return null;
  const each: Record<string, Sabha> = {};
  for (const [id, rec] of Object.entries(v.each as Obj)) {
    const c = obj(rec);
    if (!byId.has(id) || !targetsFor(id).includes(c.target as number)) return null;
    if (!isWhole(c.count) || (c.count as number) >= (c.target as number) || !isWhole(c.laps) || !isWhole(c.total)) return null;
    if (typeof c.day !== 'string' || c.day.length > 40) return null;
    each[id] = { count: c.count as number, laps: c.laps as number, target: c.target as number, total: c.total as number, day: c.day };
  }
  return JSON.stringify({ mode: v.mode, pick: v.pick, each });
}

const used = (c: Sabha | undefined) => !!c && c.count + c.laps + c.total > 0;

/** two checked records: the device's choices and counts stay, the file adds the dhikrs not counted here */
export function mergeDhikr(mine: string, theirs: string): string {
  const a = JSON.parse(mine) as DhikrState;
  const b = JSON.parse(theirs) as DhikrState;
  const each = { ...a.each };
  for (const [id, c] of Object.entries(b.each)) if (!used(each[id]) && used(c)) each[id] = c;
  return JSON.stringify({ mode: a.mode, pick: a.pick, each });
}

/** how many dhikrs a checked record has counts for */
export const dhikrUsed = (raw: string | null) => (raw ? Object.values((parseDhikr(raw, '')?.each ?? {})).filter(used).length : 0);

/** every tap in both modes */
export const overall = (free: Sabha, s: DhikrState) => Object.values(s.each).reduce((n, c) => n + c.total, free.total);
