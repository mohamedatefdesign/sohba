'use client';
// a day page: what was ticked, on the place's calendar. counts and nothing more.
import Link from 'next/link';
import { useState } from 'react';
import { arNum } from '@/components/Count';
import { IconCheck } from '@/components/icons';
import { LIMITS, TRACKING, addDays, cleanLine, dayOf, insertAt, newId, setDone, type Custom } from '@/lib/mine/schemas';
import { save, useCollection } from '@/lib/mine/use';
import { wirdDone } from '@/lib/mine/wirdDone';
import { usePlace } from '@/lib/place';
import { placeNow } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import { useWird } from '@/lib/wird';
import BackupPanel, { BackupReminder } from './Backup';
import { Alert, MyScreen, Undo, failure } from './common';

const dayName = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('ar-EG', { timeZone: 'UTC', ...options }).format(new Date(`${day}T12:00:00Z`));

const GROUPS = [['prayers', 'الصلوات'], ['daily', 'اليومي'], ['mine', 'بتوعي']] as const;

function Body() {
  const now = useNow();
  const { tz } = usePlace();
  const tracking = useCollection(TRACKING);
  const wird = useWird();
  const [picked, setPicked] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [removed, setRemoved] = useState<{ item: Custom; at: number } | null>(null);
  const [error, setError] = useState('');

  if (!now || !tracking) return <p className="set-card my-glass my-empty">علّم على صلواتك ووردك وأذكارك يوم بيوم. البيانات بتفضل على جهازك.</p>;

  const today = placeNow(now, tz).dateKey;
  const day = picked && picked <= today ? picked : today;
  const view = dayOf(tracking, day, wirdDone(wird, day));
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const go = (d: string) => setPicked(d >= today ? null : d);
  const apply = (fn: Parameters<typeof save<typeof tracking>>[1]) => {
    const done = save(TRACKING, fn);
    setError(failure(done));
    return done.ok;
  };
  const add = () => {
    const clean = cleanLine(name);
    if (clean && apply((t) => ({ ...t, custom: [...t.custom, { id: newId(), name: clean, from: today }] }))) setName('');
  };

  return (
    <>
      <div className="set-card my-glass my-day">
        <div className="my-day-head">
          <button type="button" className="rd-btn" onClick={() => go(addDays(day, -1))}>اليوم اللي قبله</button>
          <h2 aria-live="polite">{day === today ? 'النهاردة' : dayName(day, { weekday: 'long' })}<span>{dayName(day, { day: 'numeric', month: 'long' })}</span></h2>
          <button type="button" className="rd-btn" disabled={day === today} onClick={() => go(addDays(day, 1))}>اليوم اللي بعده</button>
        </div>
        <ul className="my-week" aria-label="آخر ٧ أيام">
          {week.map((d) => {
            const x = dayOf(tracking, d, wirdDone(wird, d));
            return (
              <li key={d}>
                <button type="button" aria-pressed={d === day} aria-label={`${dayName(d, { weekday: 'long', day: 'numeric', month: 'long' })}: ${arNum(x.done)} من ${arNum(x.total)}`} onClick={() => go(d)}>
                  <span>{dayName(d, { weekday: 'narrow' })}</span>
                  <b>{arNum(x.done)}</b>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="my-score" role="status">{arNum(view.done)} من {arNum(view.total)}</p>
      </div>

      <Alert text={error} />
      {removed ? (
        <Undo label="اتشال من القايمة." onUndo={() => { if (apply((t) => ({ ...t, custom: insertAt(t.custom, removed.at, removed.item) }))) setRemoved(null); }} />
      ) : null}

      {GROUPS.map(([group, label]) => {
        const rows = view.tasks.filter((x) => x.group === group);
        return rows.length ? (
          <section className={group === 'mine' ? 'my-tasks' : 'set-card my-glass my-tasks'} key={group} aria-label={label}>
            <h2 className={group === 'mine' ? 'my-head' : undefined}>{label}</h2>
            <ul>
              {rows.map((x) => {
                // the wird page's own record is shown here and never written from here
                const locked = x.id === 'wird' && wirdDone(wird, day);
                return (
                  <li key={x.id} className={group === 'mine' ? 'set-card my-glass' : undefined}>
                    <button type="button" role="checkbox" aria-checked={x.done} aria-disabled={locked || undefined} className="my-tick" onClick={() => { if (!locked) apply((t) => setDone(t, day, x.id, !x.done)); }}>
                      <span className="my-box" aria-hidden="true">{x.done ? <IconCheck /> : null}</span>
                      <span><bdi>{x.name}</bdi>{locked ? <small>من صفحة الورد</small> : null}</span>
                    </button>
                    {group === 'mine' ? (
                      <button
                        type="button"
                        className="rd-btn"
                        aria-label={`شيل ${x.name} من القايمة`}
                        onClick={() => {
                          const at = tracking.custom.findIndex((c) => c.id === x.id);
                          const item = tracking.custom[at];
                          if (apply((t) => ({ ...t, custom: t.custom.filter((c) => c.id !== x.id) }))) setRemoved({ item, at });
                        }}
                      >
                        شيله
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {group === 'daily' ? <Link className="my-link" href="/wird">صفحة الورد</Link> : null}
          </section>
        ) : null;
      })}

      <form className="adhkar-card my-form" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <label htmlFor="my-task">ضيف حاجة تتابعها كل يوم</label>
        <div className="my-row">
          <input id="my-task" className="set-input my-grow" dir="auto" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          <button type="submit" className="rd-btn is-primary" disabled={!cleanLine(name)}>ضيف</button>
        </div>
      </form>
    </>
  );
}

export default function TrackingClient() {
  return (
    <MyScreen title="متابعة العبادة" sub="يوم بيوم · على جهازك">
      <BackupReminder />
      <Body />
      <BackupPanel />
    </MyScreen>
  );
}
