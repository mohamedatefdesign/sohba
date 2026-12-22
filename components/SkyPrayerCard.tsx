'use client';
import { APP } from '@/lib/config';
import { clock, countdown, getDay, hijriLabel, nextPrayer, skyPhase, sunPosition } from '@/lib/prayer';
import { getPlace, placeLabel } from '@/lib/place';

const DASH = '—:—';

export default function SkyPrayerCard({ now }: { now: Date | null }) {
  const day = now ? getDay(now) : null;
  const next = now ? nextPrayer(now) : null;
  const phase = now && day ? skyPhase(now, day) : null;
  const sun = now && day ? sunPosition(now, day) : null;

  const minute = now ? now.getHours() * 60 + now.getMinutes() : 0;
  const left = next ? (next.tomorrow ? next.at + 1440 - minute : next.at - minute) : 0;
  const nextClock = next ? clock(next.at) : null;
  // seconds included: the countdown ticks, it does not wait a minute to move
  const secsLeft = next && now
    ? Math.max(0, Math.round(next.at * 60 - (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds())) + (next.tomorrow ? 86400 : 0))
    : 0;
  const hms = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    const d = (v: number) => String(v).padStart(2, '0');
    return `${h}:${d(m)}:${d(ss)}`;
  };
  const gregorian = now
    ? now.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: getPlace().tz })
    : null;
  const rise = day ? clock(day.sunrise) : null;
  const set = day ? clock(day.maghrib) : null;

  return (
    <section className="hero-sky">
      <div className="hero-sky-top">
        <div className={`mock-sky sky sky--${phase?.kind ?? 'day'}`}>
          <div className="sky-photo" aria-hidden="true" />
          <div className="sky-haze" aria-hidden="true" />
          <div className="sky-ground" aria-hidden="true" />
          {sun && (
            <>
              <span className="sky-wash" style={{ left: `${sun.left}%`, top: `${sun.top}%` }} aria-hidden="true" />
              <span className="sky-bloom" style={{ left: `${sun.left}%`, top: `${sun.top}%` }} aria-hidden="true" />
              <span className="sky-body" style={{ left: `${sun.left}%`, top: `${sun.top}%` }} aria-hidden="true" />
            </>
          )}
          <div className="sky-grain" aria-hidden="true">
            <svg><filter id="sky-grain-f"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" /></filter><rect width="100%" height="100%" filter="url(#sky-grain-f)" /></svg>
          </div>
        </div>
        {/* the arc sits outside the sky layers so the day mask that dissolves the
            photo cannot eat its ends: it is drawn over the strip, not inside it */}
        <svg className="sky-arc" viewBox="0 0 350 146" preserveAspectRatio="none" aria-hidden="true">
          <path className="sky-path" d="M339.5 118.3 Q 175.0 8.0 10.5 118.3" fill="none" stroke="#fff6e2" strokeOpacity="0.05" strokeWidth="1.4" />
        </svg>
        <div className="hero-sky-fade" aria-hidden="true" />
        <span className="mock-sky-chip">{phase?.label ?? ' '}</span>
        <div className="mock-sky-times">
          <span className="mock-sky-time"><i aria-hidden="true" />الشروق <bdi className="mock-num">{rise?.time ?? DASH}</bdi><span className="mock-mer">{rise?.mer ?? ''}</span></span>
          <span className="mock-sky-time"><i aria-hidden="true" />الغروب <bdi className="mock-num">{set?.time ?? DASH}</bdi><span className="mock-mer">{set?.mer ?? ''}</span></span>
        </div>
      </div>

      <div className="hero-sky-bottom">
        <div className="mock-hero-top">
          <span className="mock-label">الصلاة القادمة</span>
          <span className="mock-hero-dot" aria-hidden="true" />
        </div>
        <div className="mock-hero-main">
          <div className="mock-hero-name">
            <span className="mock-prayer">{next?.name ?? '—'}</span>
            <span className="mock-prayer-time"><bdi className="mock-num">{nextClock?.time ?? DASH}</bdi><span className="mock-mer">{nextClock?.mer ?? ''}</span></span>
          </div>
          <div className="mock-count">
            <span className="mock-count-label">باقي</span>
            <span className="mock-count-num"><bdi className="mock-num">{next ? hms(secsLeft) : DASH}</bdi></span>
          </div>
        </div>
        <div className="mock-track" aria-hidden="true"><span style={{ width: `${next ? Math.round(next.progress * 100) : 0}%` }} /></div>
        <div className="hero-sky-date">{day ? `${hijriLabel(day)} · ${gregorian ?? '—'} · ${placeLabel()}` : `— · ${placeLabel()}`}</div>
      </div>
    </section>
  );
}
