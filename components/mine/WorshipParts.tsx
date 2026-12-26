'use client';
// the month, the week's counts and the choice of items
import { useState } from 'react';
import { arNum } from '@/components/Count';
import { IconCheck } from '@/components/icons';
import { PRAYER_IDS, dayOf, isShown, moveItem, orderedItems, setShown, toggleWeekday, type Tracking } from '@/lib/mine/schemas';
import { daysLine, monthGrid, prayedLine, shiftMonth, weekSummary } from '@/lib/mine/worship';
import { HIJRI_TAG } from '@/lib/prayer';
import { timesOf } from './worshipData';

export const dayName = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('ar-EG', { timeZone: 'UTC', ...options }).format(new Date(`${day}T12:00:00Z`));

/** saturday first, as `getUTCDay` numbers */
const WEEK = [6, 0, 1, 2, 3, 4, 5];
// 2026-01-04 is a sunday
const weekdayName = (n: number, form: 'long' | 'narrow') => dayName(`2026-01-${String(4 + n).padStart(2, '0')}`, { weekday: form });

function hijriSpan(first: string, last: string) {
  const a = timesOf(first);
  const b = timesOf(last);
  if (!a || !b) return '';
  const start = a.hijriMonth === b.hijriMonth ? '' : `${a.hijriMonth}${a.hijriYear === b.hijriYear ? '' : ` ${a.hijriYear}`} – `;
  return `${start}${b.hijriMonth} ${b.hijriYear} · ${HIJRI_TAG}`;
}

export function MonthView({ tracking, today, day, wird, onPick }: {
  tracking: Tracking; today: string; day: string; wird: (day: string) => boolean; onPick: (day: string) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const month = picked ?? today.slice(0, 7);
  const { blanks, days } = monthGrid(month);
  const go = (by: number) => {
    const next = shiftMonth(month, by);
    setPicked(next >= today.slice(0, 7) ? null : next);
  };

  return (
    <section className="set-card my-glass ib-month" aria-label="الشهر">
      <div className="my-day-head">
        <button type="button" className="rd-btn" aria-label="الشهر اللي قبله" onClick={() => go(-1)}>قبله</button>
        <h2 aria-live="polite">{dayName(days[0], { month: 'long', year: 'numeric' })}<span>{hijriSpan(days[0], days[days.length - 1])}</span></h2>
        <button type="button" className="rd-btn" aria-label="الشهر اللي بعده" disabled={month >= today.slice(0, 7)} onClick={() => go(1)}>بعده</button>
      </div>
      <p className="ib-hint">في كل خانة: تاريخ اليوم، وتحته عدد اللي اتعلّم.</p>
      <div className="ib-grid">
        {WEEK.map((n) => <span className="ib-wd" key={n} aria-hidden="true">{weekdayName(n, 'narrow')}</span>)}
        {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
        {days.map((d) => {
          const future = d > today;
          const x = future ? null : dayOf(tracking, d, wird(d), today);
          return (
            <button
              type="button"
              key={d}
              className={d === today ? 'is-today' : undefined}
              disabled={future}
              aria-pressed={d === day}
              aria-label={`${dayName(d, { weekday: 'long', day: 'numeric', month: 'long' })}${x ? `: ${arNum(x.done)} من ${arNum(x.total)}` : ''}`}
              onClick={() => onPick(d)}
            >
              <b>{arNum(Number(d.slice(8)))}</b>
              <span>{x?.done ? arNum(x.done) : '\u00a0'}</span>
              <i aria-hidden="true" style={{ width: x?.total ? `${Math.round((x.done / x.total) * 80)}%` : 0 }} />
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function WeekCounts({ tracking, today, wird }: { tracking: Tracking; today: string; wird: (day: string) => boolean }) {
  const { prayers, items } = weekSummary(tracking, today, wird);
  return (
    <section className="adhkar-card ib-week" aria-label="آخر ٧ أيام بالعدد">
      <h2>آخر ٧ أيام</h2>
      <p>{prayedLine(prayers.done, prayers.total)}</p>
      <dl>
        {items.map((x) => (
          <div key={x.id}>
            <dt><bdi>{x.name}</bdi></dt>
            <dd>{daysLine(x.done, x.total)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function ChooseItems({ tracking, today, apply }: {
  tracking: Tracking; today: string; apply: (fn: (t: Tracking) => Tracking) => boolean;
}) {
  const [open, setOpen] = useState(false);
  const [daysFor, setDaysFor] = useState<string | null>(null);
  const items = orderedItems(tracking).filter((x) => !PRAYER_IDS.includes(x.id));
  const on = items.filter((x) => isShown(tracking, x.id));
  const off = items.filter((x) => !isShown(tracking, x.id));

  return (
    <section className="ib-choose" aria-label="اختيار الحاجات">
      <button type="button" className="rd-btn ib-choose-open" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'خلصت الاختيار' : 'اختار ورتّب اللي تتابعه'}
      </button>
      {open ? (
        <>
          <p className="adhkar-card ib-note">السبحة بتتعلّم بإيدك: العدّاد مش بيسجّل المرات يوم بيوم.</p>
          <ul>
            {[...on, ...off].map((x) => {
              const shown = isShown(tracking, x.id);
              const week = tracking.week?.[x.id];
              const at = on.findIndex((y) => y.id === x.id);
              return (
                <li className="set-card my-glass" key={x.id}>
                  {x.group === 'mine' ? (
                    <b className="ib-own"><bdi>{x.name}</bdi></b>
                  ) : (
                    <button type="button" role="checkbox" aria-checked={shown} className="my-tick" onClick={() => apply((t) => setShown(t, x.id, !shown, today))}>
                      <span className="my-box" aria-hidden="true">{shown ? <IconCheck /> : null}</span>
                      <span>{x.name}</span>
                    </button>
                  )}
                  {shown ? (
                    <div className="my-row">
                      <button type="button" className="rd-btn" aria-label={`طلّع ${x.name} لفوق`} disabled={at === 0} onClick={() => apply((t) => moveItem(t, x.id, -1))}>لفوق</button>
                      <button type="button" className="rd-btn" aria-label={`نزّل ${x.name} لتحت`} disabled={at === on.length - 1} onClick={() => apply((t) => moveItem(t, x.id, 1))}>لتحت</button>
                      <button type="button" className="rd-btn" aria-label={`أيام ${x.name}`} aria-expanded={daysFor === x.id} onClick={() => setDaysFor(daysFor === x.id ? null : x.id)}>
                        {week ? `أيام محددة: ${arNum(week.length)}` : 'كل يوم'}
                      </button>
                    </div>
                  ) : null}
                  {shown && daysFor === x.id ? (
                    <div className="ib-days" role="group" aria-label={`أيام ${x.name}`}>
                      {WEEK.map((n) => {
                        const picked = week?.includes(n) ?? true;
                        return (
                          <button type="button" key={n} aria-pressed={picked} onClick={() => apply((t) => toggleWeekday(t, x.id, n))}>
                            <span aria-hidden="true">{picked ? <IconCheck /> : null}</span>
                            {weekdayName(n, 'long')}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </section>
  );
}
