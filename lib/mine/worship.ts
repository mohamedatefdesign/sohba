// what «عبادتي» works out beside the record itself: the month, the last seven
// days, the sentences for their counts, and which item a finished chapter is. pure.
import { addDays, dayOf, weekdayOf, type Tracking } from './schemas';

const arNum = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

/** the item a finished adhkar chapter stands for, or none. the morning and evening
    chapter is one: the place's clock says which of the two (from fajr, then from asr).
    a convenience of this list, never a statement about when anything may be read */
export function chapterItem(slug: string, minute: number, times: { fajr: number; asr: number }): string | null {
  if (slug === 'sleep') return 'sleep';
  if (slug === 'after-salah') return 'aftersalah';
  if (slug !== 'morning-evening' || minute < times.fajr) return null;
  return minute < times.asr ? 'morning' : 'evening';
}

/** «YYYY-MM», `by` months away */
export function shiftMonth(month: string, by: number): string {
  const d = new Date(`${month}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
}

/** the days of a month, and the empty cells before the first in a week that starts on saturday */
export function monthGrid(month: string) {
  const first = `${month}-01`;
  const days: string[] = [];
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) days.push(d);
  return { blanks: (weekdayOf(first) + 1) % 7, days };
}

export type Tally = { id: string; name: string; done: number; total: number };

/** counts for the seven days that end today */
export function weekSummary(t: Tracking, today: string, wird: (day: string) => boolean) {
  const prayers = { done: 0, total: 0 };
  const items = new Map<string, Tally>();
  for (let i = 6; i >= 0; i--) {
    const day = addDays(today, -i);
    for (const x of dayOf(t, day, wird(day), today).tasks) {
      const done = x.done ? 1 : 0;
      if (x.group === 'prayers') {
        prayers.done += done;
        prayers.total += 1;
        continue;
      }
      const was = items.get(x.id) ?? { id: x.id, name: x.name, done: 0, total: 0 };
      items.set(x.id, { ...was, done: was.done + done, total: was.total + 1 });
    }
  }
  return { prayers, items: [...items.values()] };
}

export function prayedLine(done: number, total: number): string {
  const of = `من ${arNum(total)}`;
  if (done === 0) return `الصلوات المتعلّمة: ${arNum(0)} ${of}`;
  if (done === 1) return `صليت صلاة واحدة ${of}`;
  if (done === 2) return `صليت صلاتين ${of}`;
  return done <= 10 ? `صليت ${arNum(done)} صلوات ${of}` : `صليت ${arNum(done)} ${of}`;
}

export function daysLine(done: number, total: number): string {
  const days = done === 1 ? 'يوم واحد' : done === 2 ? 'يومين' : done >= 3 && done <= 10 ? `${arNum(done)} أيام` : arNum(done);
  return `${days} من ${arNum(total)}`;
}
