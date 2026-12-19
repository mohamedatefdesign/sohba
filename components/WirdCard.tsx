'use client';
import Link from 'next/link';
import { IconAdhkar, IconCheck, IconChevron, IconQuran, IconSparkle } from './icons';
import { useWird, WIRD_PARTS, type WirdState } from '@/lib/wird';

const ICONS = { quran: IconQuran, adhkar: IconAdhkar, tasbih: IconSparkle };

function summary(wird: WirdState) {
  const done = WIRD_PARTS.filter((p) => wird[p.key]).map((p) => p.name);
  const left = WIRD_PARTS.filter((p) => !wird[p.key]).map((p) => p.name);
  if (!done.length) return 'لسه ما بدأتش — ابدأ بجزء صغير';
  if (!left.length) return 'خلصت ورد النهاردة، تقبّل الله';
  return `${done.join(' و')} تمّ · باقي ${left.join(' و')}`;
}

export default function WirdCard({ variant }: { variant: 'desk' | 'mobile' }) {
  const { wird } = useWird();
  const done = wird ? WIRD_PARTS.filter((p) => wird[p.key]).length : 0;
  const pct = (done / WIRD_PARTS.length) * 100;

  if (variant === 'mobile') {
    const R = 18.5;
    const C = 2 * Math.PI * R;
    return (
      <Link className="mock-wird" href="/wird">
        <span className="mock-ring" aria-hidden="true">
          <svg viewBox="0 0 44 44">
            <circle cx="22" cy="22" r={R} fill="none" stroke="#f4f1e8" strokeOpacity="0.12" strokeWidth="3" />
            <circle cx="22" cy="22" r={R} fill="none" stroke="#d8b26a" strokeWidth="3" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 22 22)" />
          </svg>
          <b><bdi className="mock-num">{done}/3</bdi></b>
        </span>
        <div className="mock-wird-text">
          <h2 className="mock-wird-title">ورد النهاردة</h2>
          <p className="mock-wird-sub">{wird ? summary(wird) : '…'}</p>
        </div>
        <span className="mock-chev" aria-hidden="true"><IconChevron /></span>
      </Link>
    );
  }

  return (
    <section className="desk-wird">
      <div className="desk-wird-head">
        <div className="desk-wird-head-text">
          <h2>ورد النهاردة</h2>
          <p>{wird ? summary(wird) : '…'}</p>
        </div>
        <span className="desk-wird-count"><bdi className="mock-num">{done}</bdi> من <bdi className="mock-num">3</bdi></span>
      </div>
      <div className="desk-wird-parts">
        {WIRD_PARTS.map((p) => {
          const isDone = Boolean(wird?.[p.key]);
          const Icon = ICONS[p.key];
          return (
            <article className={`desk-part-cell${isDone ? ' is-done' : ''}`} key={p.key}>
              <div className="desk-part-top">
                <span className="desk-part-ico" aria-hidden="true"><Icon /></span>
                <span className="desk-part-name">{p.name}</span>
              </div>
              <p className="desk-part-meta">{isDone ? 'تمّ النهاردة' : 'لسه ما بدأتش'}</p>
              <span className={`desk-part-state${isDone ? ' is-done' : ''}`}>
                {isDone ? (<><i aria-hidden="true"><IconCheck /></i>تمّ</>) : p.cta}
              </span>
            </article>
          );
        })}
      </div>
      <div className="desk-wird-foot">
        <span className="desk-bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
        <Link className="desk-wird-btn" href="/wird">كمّل الورد</Link>
      </div>
    </section>
  );
}
