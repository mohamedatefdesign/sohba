'use client';
import Link from 'next/link';
import { ADHKAR_TOTAL, TASBIH_TARGET, quranPortion } from '@/lib/portion';
import { dayIndex, todayKey, useWird } from '@/lib/wird';
import { IconAdhkar, IconCheck, IconChevron, IconQuran, IconSparkle } from './icons';

export function useWirdToday() {
  const state = useWird();
  const index = state ? dayIndex(state.start) : 0;
  const portion = quranPortion(state?.plan ?? 'khatma', index);
  const day = state?.days[todayKey()] ?? { chunks: [], adhkar: 0, tasbih: 0 };
  const quranDone = day.chunks.length >= portion.chunks.length;
  const adhkarDone = day.adhkar >= ADHKAR_TOTAL;
  const tasbihDone = day.tasbih >= TASBIH_TARGET;
  const done = [quranDone, adhkarDone, tasbihDone].filter(Boolean).length;
  return { state, index, portion, day, quranDone, adhkarDone, tasbihDone, done };
}

export default function WirdCard({ variant }: { variant: 'desk' | 'mobile' }) {
  const { day, quranDone, adhkarDone, tasbihDone, done, portion } = useWirdToday();
  const pct = (done / 3) * 100;

  const summary = !done
    ? 'لسه ما بدأتش — ابدأ بجزء صغير'
    : done === 3
      ? 'خلصت ورد النهاردة، تقبّل الله'
      : `${[quranDone ? 'القرآن' : '', adhkarDone ? 'الأذكار' : '', tasbihDone ? 'التسبيح' : ''].filter(Boolean).join(' و')} تمّ · باقي ${[!quranDone ? 'القرآن' : '', !adhkarDone ? 'الأذكار' : '', !tasbihDone ? 'التسبيح' : ''].filter(Boolean).join(' و')}`;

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
          <p className="mock-wird-sub">{summary}</p>
        </div>
        <span className="mock-chev" aria-hidden="true"><IconChevron /></span>
      </Link>
    );
  }

  const parts = [
    { key: 'quran', name: 'قرآن', Icon: IconQuran, done: quranDone, meta: `${portion.title} · ${portion.chunks.length} أقسام`, cta: 'اقرأ' },
    { key: 'adhkar', name: 'أذكار', Icon: IconAdhkar, done: adhkarDone, meta: `أذكار الصباح · ${day.adhkar} من ${ADHKAR_TOTAL}`, cta: 'كمّل' },
    { key: 'tasbih', name: 'تسبيح', Icon: IconSparkle, done: tasbihDone, meta: `${day.tasbih} من ${TASBIH_TARGET} · سبحان الله وبحمده`, cta: 'ابدأ' },
  ];

  return (
    <section className="desk-wird">
      <div className="desk-wird-head">
        <div className="desk-wird-head-text">
          <h2>ورد النهاردة</h2>
          <p>{summary}</p>
        </div>
        <span className="desk-wird-count"><bdi className="mock-num">{done}</bdi> من <bdi className="mock-num">3</bdi></span>
      </div>
      <div className="desk-wird-parts">
        {parts.map(({ key, name, Icon, done: isDone, meta, cta }) => (
          <article className={`desk-part-cell${isDone ? ' is-done' : ''}`} key={key}>
            <div className="desk-part-top">
              <span className="desk-part-ico" aria-hidden="true"><Icon /></span>
              <span className="desk-part-name">{name}</span>
            </div>
            <p className="desk-part-meta">{meta}</p>
            <span className={`desk-part-state${isDone ? ' is-done' : ''}`}>
              {isDone ? (<><i aria-hidden="true"><IconCheck /></i>تمّ</>) : cta}
            </span>
          </article>
        ))}
      </div>
      <div className="desk-wird-foot">
        <span className="desk-bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
        <Link className="desk-wird-btn" href="/wird">كمّل الورد</Link>
      </div>
    </section>
  );
}
