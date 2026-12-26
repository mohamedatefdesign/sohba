'use client';
import { listedAt } from '@/lib/countdown';
import { clock, nextPrayer, placeDay, slotsFor } from '@/lib/prayer';

export default function PrayerStrip({ now }: { now: Date | null }) {
  const day = now ? placeDay(now) : null;
  if (!day) {
    return (
      <section className="mock-strip" aria-busy="true">
        {['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'].map((n) => (
          <div className="mock-prayer-cell" key={n}>
            <span className="mock-cell-name">{n}</span>
            <span className="mock-cell-time"><bdi className="mock-num">–:–</bdi><span className="mock-mer" style={{ visibility: 'hidden' }}>ص</span></span>
            <span className="mock-cell-dot" aria-hidden="true" />
          </div>
        ))}
      </section>
    );
  }
  const slots = slotsFor(day);
  // the cell that lights up is the next prayer, not the one that just passed:
  // after العشاء the next one is tomorrow's الفجر, so the strip rolls over midnight
  // (or stays on العشاء while last night's is still ahead, after midnight)
  const next = nextPrayer(now!);

  return (
    <section className="mock-strip">
      {slots.map((s) => {
        const c = clock(listedAt(s.key, s.at, next)!);
        return (
          <div className={`mock-prayer-cell${s.key === next?.key ? ' is-active' : ''}`} key={s.key}>
            <span className="mock-cell-name">{s.name}</span>
            <span className="mock-cell-time"><bdi className="mock-num">{c.time}</bdi><span className="mock-mer">{c.mer}</span></span>
            <span className="mock-cell-dot" aria-hidden="true" />
          </div>
        );
      })}
    </section>
  );
}
