import { hms, pad2, timeLeft } from '@/lib/countdown';

/**
 * A ticking h:mm:ss. The big form names each part under it; `plain` is the one
 * line for rows and chips. The digits are hidden from a screen reader, which
 * gets hours and minutes as plain text that is not a live region, so nothing is
 * announced as the seconds pass.
 */
export default function Countdown({ minutesLeft, plain }: { minutesLeft: number | null; plain?: boolean }) {
  const left = minutesLeft == null ? null : timeLeft(minutesLeft);
  const spoken = left ? <span className="sr-only">{left.h} ساعة و{left.m} دقيقة</span> : null;
  if (plain) {
    return (
      <span className="cd cd-plain">
        <bdi className="mock-num" aria-hidden="true">{left ? hms(left) : '—'}</bdi>
        {spoken}
      </span>
    );
  }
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
      {spoken}
    </span>
  );
}
