import { describe, expect, it } from 'vitest';
import { START, countOne, fitTo, moveTo, needed, parseSaved, uncount } from '@/lib/reader';

const DAY = '2026-12-25';
const counts = [3, 1, null];

describe('reader counting', () => {
  it('counts down the repeats and says when the dhikr is finished', () => {
    let p = fitTo(START, counts);
    const seen: boolean[] = [];
    for (let i = 0; i < 3; i++) {
      const r = countOne(p, counts);
      p = r.next;
      seen.push(r.finished);
    }
    expect(seen).toEqual([false, false, true]);
    expect(p.done[0]).toBe(3);
    // a finished one does not count past its number
    expect(countOne(p, counts).next).toBe(p);
  });

  it('takes one «تم» for a dhikr with no count', () => {
    expect(needed(null)).toBe(1);
    const r = countOne(moveTo(fitTo(START, counts), 2, 3), counts);
    expect(r.finished).toBe(true);
    expect(r.next.done).toEqual([0, 0, 1]);
  });

  it('undoes the last repeat, going back to its dhikr', () => {
    const p = { at: 1, done: [3, 0, 0] };
    expect(uncount(p, 0)).toEqual({ at: 0, done: [2, 0, 0] });
    // nothing remembered and nothing counted here: nothing changes
    expect(uncount(p, undefined)).toBe(p);
    expect(uncount({ at: 0, done: [1, 0, 0] }, undefined)).toEqual({ at: 0, done: [0, 0, 0] });
  });

  it('stays inside the chapter, the end being one past the last', () => {
    const p = fitTo(START, counts);
    expect(moveTo(p, -1, 3).at).toBe(0);
    expect(moveTo(p, 9, 3).at).toBe(3);
    expect(countOne(moveTo(p, 3, 3), counts).finished).toBe(false);
    expect(fitTo({ at: 40, done: [99, 9, 9, 9] }, counts)).toEqual({ at: 3, done: [3, 1, 1] });
  });
});

describe('the stored place', () => {
  const good = { view: 'list', day: DAY, chapters: { sleep: { at: 2, done: [1, 3] } } };

  it('comes back the same day', () => {
    expect(parseSaved(JSON.stringify(good), DAY)).toEqual(good);
  });

  it('starts over another day and keeps the chosen view', () => {
    expect(parseSaved(JSON.stringify(good), '2026-12-26')).toEqual({ view: 'list', day: '2026-12-26', chapters: {} });
  });

  it('tolerates junk', () => {
    for (const junk of [null, '', '{', 'null', '7', '"x"', '[]', '{"view":9}', `{"day":"${DAY}","chapters":5}`]) {
      expect(parseSaved(junk, DAY), String(junk)).toEqual({ view: 'one', day: DAY, chapters: {} });
    }
    const odd = `{"day":"${DAY}","chapters":{"sleep":{"at":-3,"done":["a",1.5,2,null]},"__proto__":{"at":1},"waking":null,"wudu":{"at":"2","done":{}}}}`;
    expect(parseSaved(odd, DAY).chapters).toEqual({ sleep: { at: 0, done: [0, 0, 2, 0] }, wudu: { at: 0, done: [] } });
  });
});
