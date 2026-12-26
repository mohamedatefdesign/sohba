'use client';
// «عبادتي» on the home screen: today's items, ticked in place. its height does
// not depend on what is stored, so nothing under it moves when the record arrives
import Link from 'next/link';
import { arNum } from '@/components/Count';
import { IconCheck, IconChevron } from '@/components/icons';
import { TRACKING, dayOf, type Task } from '@/lib/mine/schemas';
import { clock } from '@/lib/prayer';
import { Alert } from './common';
import { sourceOf, timesOf, useWorship } from './worshipData';

export default function WorshipCard() {
  const { today, tracking, toggle, error, wird } = useWorship();
  const ready = Boolean(today && tracking);
  // before the clock and the record are read: the default items, none of them tappable
  const day = today ?? '2000-01-01';
  const view = dayOf(tracking ?? TRACKING.empty(), day, ready && wird(day), day);
  const times = ready ? timesOf(day) : null;
  const prayers = view.tasks.filter((x) => x.group === 'prayers');
  const others = view.tasks.filter((x) => x.group !== 'prayers');
  const more = others.length - 4;
  const tick = (x: Task) => ({
    type: 'button' as const,
    role: 'checkbox',
    'aria-checked': x.done,
    disabled: !ready,
    onClick: () => toggle(day, x),
  });
  const box = (x: Task) => <span className="my-box" aria-hidden="true">{x.done ? <IconCheck /> : null}</span>;

  return (
    <section className="set-card my-glass ib-home" aria-label="عبادتي">
      <div className="ib-home-head">
        <h2>عبادتي</h2>
        <p role="status">{ready ? `${arNum(view.done)} من ${arNum(view.total)}` : ''}</p>
      </div>
      <ul className="ib-home-prayers">
        {prayers.map((x) => {
          const c = times ? clock(times[x.id as 'fajr']) : null;
          return (
            <li key={x.id}>
              <button {...tick(x)} className="ib-pray">
                <span>{x.name}</span>
                <small><bdi className="mock-num">{c?.time ?? '–:–'}</bdi><span style={c ? undefined : { visibility: 'hidden' }}>{c?.mer ?? 'ص'}</span></small>
                {box(x)}
              </button>
            </li>
          );
        })}
      </ul>
      <ul className="ib-home-items">
        {others.slice(0, 4).map((x) => (
          <li key={x.id}>
            <button {...tick(x)} className="ib-item">
              {box(x)}
              <span>
                <bdi className={x.auto ? 'is-one' : undefined}>{x.name}</bdi>
                {x.auto ? <small>{sourceOf(x.id)}</small> : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Alert text={error} />
      <Link className="ib-home-link" href="/tracking">
        <span>{more > 0 ? `كل الحاجات · كمان ${arNum(more)}` : 'افتح عبادتي'}</span>
        <IconChevron />
      </Link>
    </section>
  );
}
