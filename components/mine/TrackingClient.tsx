'use client';
// «عبادتي»: what was ticked, on the place's calendar. counts and nothing more.
import Link from 'next/link';
import { useRef, useState } from 'react';
import { arNum } from '@/components/Count';
import { IconCheck } from '@/components/icons';
import { LIMITS, addDays, cleanLine, dayOf, insertAt, newId, setMosque, type Custom, type Task } from '@/lib/mine/schemas';
import { HIJRI_TAG, clock } from '@/lib/prayer';
import BackupPanel, { BackupReminder } from './Backup';
import { Alert, MyScreen, Undo } from './common';
import { ChooseItems, MonthView, WeekCounts, dayName } from './WorshipParts';
import { sourceOf, timesOf, useWorship } from './worshipData';

function Body() {
  const { today, tracking, apply, toggle, error, wird } = useWorship();
  const [picked, setPicked] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [removed, setRemoved] = useState<{ item: Custom; at: number } | null>(null);
  const top = useRef<HTMLDivElement | null>(null);

  if (!today || !tracking) return <p className="set-card my-glass my-empty">علّم على صلواتك ووردك وأذكارك يوم بيوم. البيانات بتفضل على جهازك.</p>;

  const day = picked && picked <= today ? picked : today;
  const view = dayOf(tracking, day, wird(day), today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const go = (d: string) => setPicked(d >= today ? null : d);
  const times = timesOf(day);
  const add = () => {
    const clean = cleanLine(name);
    if (clean && apply((t) => ({ ...t, custom: [...t.custom, { id: newId(), name: clean, from: today }] }))) setName('');
  };
  const remove = (id: string) => {
    const at = tracking.custom.findIndex((c) => c.id === id);
    const item = tracking.custom[at];
    if (apply((t) => ({ ...t, custom: t.custom.filter((c) => c.id !== id) }))) setRemoved({ item, at });
  };
  const tick = (x: Task, under?: React.ReactNode) => (
    <button type="button" role="checkbox" aria-checked={x.done} className="my-tick" onClick={() => toggle(day, x)}>
      <span className="my-box" aria-hidden="true">{x.done ? <IconCheck /> : null}</span>
      <span><bdi>{x.name}</bdi>{x.auto ? <small>{sourceOf(x.id)}</small> : null}{under}</span>
    </button>
  );
  const others = view.tasks.filter((x) => x.group !== 'prayers');

  return (
    <>
      <div className="set-card my-glass my-day" ref={top}>
        <div className="my-day-head">
          <button type="button" className="rd-btn" onClick={() => go(addDays(day, -1))}>اليوم اللي قبله</button>
          <h2 aria-live="polite">{day === today ? 'النهاردة' : dayName(day, { weekday: 'long' })}<span>{dayName(day, { day: 'numeric', month: 'long' })}</span></h2>
          <button type="button" className="rd-btn" disabled={day === today} onClick={() => go(addDays(day, 1))}>اليوم اللي بعده</button>
        </div>
        {times ? <p className="ib-hijri">{times.hijriDay} {times.hijriMonth} {times.hijriYear} · {HIJRI_TAG}</p> : null}
        <ul className="my-week" aria-label="آخر ٧ أيام">
          {week.map((d) => {
            const x = dayOf(tracking, d, wird(d), today);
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

      <section className="set-card my-glass my-tasks" aria-label="الصلوات">
        <h2>الصلوات</h2>
        <ul>
          {view.tasks.filter((x) => x.group === 'prayers').map((x) => {
            const c = times ? clock(times[x.id as 'fajr']) : null;
            const mosque = Boolean(tracking.mosque?.[day]?.includes(x.id));
            return (
              <li key={x.id}>
                {tick(x, c ? <small className="ib-time"><bdi className="mock-num">{c.time}</bdi> {c.mer}</small> : null)}
                <button type="button" className="ib-mosque" aria-pressed={mosque} aria-label={`${x.name} في المسجد`} onClick={() => apply((t) => setMosque(t, day, x.id, !mosque))}>
                  {mosque ? <IconCheck /> : null}<span>في المسجد</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {others.length ? (
        <section className="my-tasks" aria-label="اليومي">
          <h2 className="my-head">اليومي</h2>
          <ul>
            {others.map((x) => (
              <li key={x.id} className="set-card my-glass">
                {tick(x)}
                {x.id === 'wird' ? <Link className="my-link" href="/wird" aria-label="صفحة الورد">افتح</Link> : null}
                {x.id === 'sabha' ? <Link className="my-link" href="/sabha" aria-label="صفحة السبحة">افتح</Link> : null}
                {x.group === 'mine' ? (
                  <button type="button" className="rd-btn" aria-label={`شيل ${x.name} من القايمة`} onClick={() => remove(x.id)}>شيله</button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ChooseItems tracking={tracking} today={today} apply={apply} />

      <form className="adhkar-card my-form" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <label htmlFor="my-task">ضيف حاجة تتابعها</label>
        <div className="my-row">
          <input id="my-task" className="set-input my-grow" dir="auto" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          <button type="submit" className="rd-btn is-primary" disabled={!cleanLine(name)}>ضيف</button>
        </div>
      </form>

      <MonthView tracking={tracking} today={today} day={day} wird={wird} onPick={(d) => { go(d); top.current?.scrollIntoView({ block: 'nearest' }); }} />
      <WeekCounts tracking={tracking} today={today} wird={wird} />
    </>
  );
}

export default function TrackingClient() {
  return (
    <MyScreen title="عبادتي" sub="يوم بيوم · على جهازك">
      <BackupReminder />
      <Body />
      <BackupPanel />
    </MyScreen>
  );
}
