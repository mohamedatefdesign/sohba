'use client';
import { clock, getDay, slotsFor } from '@/lib/prayer';

export default function PrayerStrip({ now }: { now: Date | null }) {
  const day = now ? getDay(now) : null;
  if (!day) {
    return (
      <section className="mock-strip" aria-busy="true">
        {['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'].map((n) => (
          <div className="mock-prayer-cell" key={n}>
            <span className="mock-cell-name">{n}</span>
            <span className="mock-cell-time"><bdi className="mock-num">—:—</bdi></span>
            <span className="mock-cell-dot" aria-hidden="true" />
          </div>
        ))}
      </section>
    );
  }
  const minute = now!.getHours() * 60 + now!.getMinutes();
  const slots = slotsFor(day);
  const started = slots.filter((s) => s.at <= minute);
  const activeKey = started.length ? started[started.length - 1].key : slots[slots.length - 1].key;

  return (
    <section className="mock-strip">
      {slots.map((s) => {
        const c = clock(s.at);
        return (
          <div className={`mock-prayer-cell${s.key === activeKey ? ' is-active' : ''}`} key={s.key}>
            <span className="mock-cell-name">{s.name}</span>
            <span className="mock-cell-time"><bdi className="mock-num">{c.time}</bdi><span className="mock-mer">{c.mer}</span></span>
            <span className="mock-cell-dot" aria-hidden="true" />
          </div>
        );
      })}
    </section>
  );
}
