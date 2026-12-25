import { pad2, timeLeft } from '@/lib/countdown';

/**
 * A ticking h:mm:ss with each part named under it. The digits are hidden from a
 * screen reader, which gets hours and minutes as plain text that is not a live
 * region, so nothing is announced as the seconds pass.
 */
export default function Countdown({ minutesLeft }: { minutesLeft: number | null }) {
  const left = minutesLeft == null ? null : timeLeft(minutesLeft);
  const parts = [
    { unit: 'ساعة', value: left ? String(left.h) : '—' },
    { unit: 'دقيقة', value: left ? pad2(left.m) : '—' },
    { unit: 'ثانية', value: left ? pad2(left.s) : '—' },
  ];
  return (
    <span className="cd">
      <span className="cd-grid" dir="ltr" aria-hidden="true">
        {parts.map((p, i) => (
          <span className="cd-part" key={p.unit}>
            {i ? <span className="cd-sep">:</span> : null}
            <span className="cd-col"><bdi className="mock-num">{p.value}</bdi><span className="cd-unit">{p.unit}</span></span>
          </span>
        ))}
      </span>
      {left ? <span className="sr-only">{left.h} ساعة و{left.m} دقيقة</span> : null}
    </span>
  );
}
