'use client';
import { APP } from '@/lib/config';
import { clock, getDay } from '@/lib/prayer';
import { fridayOf, getChecks, NO_CHECKS, subscribeChecks, toggleCheck } from '@/lib/friday';
import { placeDate } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import { useSyncExternalStore } from 'react';
import AppShell from './AppShell';
import { IconCheck } from './icons';
import { arNum, dayPhrase, dayUnit } from './Count';
import { getPlace, placeLabel } from '@/lib/place';

const CHECKS = [
  { key: 'ghusl', label: 'الغسل والتبكير', note: 'الفجر' },
  { key: 'khutba', label: 'حضور الخطبة', note: 'وقت المسجد' },
  { key: 'salah', label: 'صلاة الجمعة', note: 'بعد الخطبة' },
] as const;

function useChecks() {
  const now = useNow();
  const key = now ? fridayOf(now, getPlace().tz).key : null;
  const state = useSyncExternalStore(subscribeChecks, () => (key ? getChecks(key) : NO_CHECKS), () => NO_CHECKS);
  const toggle = (k: string) => { if (key) toggleCheck(key, k); };
  return { state, toggle };
}

function useFriday(now: Date | null) {
  if (!now) return null;
  const { tz } = getPlace();
  const { days } = fridayOf(now, tz);
  const date = placeDate(now, tz, days);
  const day = getDay(date);
  if (!day) return null;
  return { date, days, day, khutba: day.dhuhr };
}

function Timeline({ now }: { now: Date | null }) {
  const f = useFriday(now);
  const stations = f
    ? [
        { time: `${clock(f.day.fajr).time} ${clock(f.day.fajr).mer}`, title: 'الغسل والتبكير', meta: 'الغسل والتطيّب والبدري للمسجد — اليوم بيبدأ من هنا.', badge: 'عليك' },
        { time: 'بعد الفجر', title: 'سورة الكهف', meta: 'السورة كاملة، وبتتقرأ في أي وقت من يوم الجمعة.', badge: 'مستحب' },
        { time: 'قبل الظهر', title: 'أذكار الجمعة', meta: 'الصلاة على النبي والتكبير بين الخطبة والصلاة.', badge: 'مستحب' },
        { time: `${clock(f.day.dhuhr).time} ${clock(f.day.dhuhr).mer}`, title: 'الظهر', meta: `وقت الظهر محسوب لـ${placeLabel()} · الخطبة والصلاة وقتهم بيحدده المسجد.`, badge: 'عليك' },
        { time: 'بعد الظهر', title: 'صلاة الجمعة', meta: 'ركعتين بعد الخطبة.', badge: 'عليك' },
        { time: `${clock(f.day.asr).time} ${clock(f.day.asr).mer}`, title: 'بعد العصر', meta: 'وقت الدعاء آخر النهار.', badge: 'مستحب' },
      ]
    : [];

  return (
    <div className="mob-tl">
      {stations.map((s, i) => (
        <div className={`mob-tl-row${s.badge === 'عليك' && i === 0 ? ' is-due' : ''}`} key={i}>
          <div className="mob-tl-time">{s.time}</div>
          <div className="mob-tl-card">
            <div className="mob-tl-title">{s.title}<span className={`mob-badge ${s.badge === 'عليك' ? 'is-due' : 'is-soft'}`}>{s.badge}</span></div>
            <div className="mob-tl-meta">{s.meta}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Checks({ compact }: { compact?: boolean }) {
  const { state, toggle } = useChecks();
  return (
    <div className="mob-checks">
      {CHECKS.map((c) => (
        <div key={c.key} className={`mob-check${state[c.key] ? ' is-done' : ''}`} onClick={() => toggle(c.key)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(c.key); } }} role="button" tabIndex={0} aria-pressed={!!state[c.key]}>
          <span className="mob-check-dot">{state[c.key] ? <IconCheck /> : null}</span>
          <span>{c.label}</span>
          <span className="mob-check-time">{c.note}</span>
        </div>
      ))}
    </div>
  );
}

function FridayDesk() {
  const now = useNow();
  const f = useFriday(now);
  const { state } = useChecks();
  const doneCount = CHECKS.filter((c) => state[c.key]).length;

  return (
    <>
      <header className="desk-b-head">
        <div className="desk-b-head-text">
          <h1>يوم الجمعة</h1>
          <p>{f ? `${f.date.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })} · ${f.day.hijriDay} ${f.day.hijriMonth} ${f.day.hijriYear} · تقديري · ${placeLabel()}` : placeLabel()}</p>
        </div>
      </header>
      <div className="desk-friday-grid">
        <section className="desk-day-card">
          <div className="desk-week-head"><h2>خطة اليوم</h2><span className="desk-week-legend">من الفجر للعصر</span></div>
          <p className="calc-note">الأوقات محسوبة لـ{placeLabel()}. مفيش وقت خطبة منشور، والمسجد هو اللي بيحدده.</p>
          <div className="desk-day-scroll"><Timeline now={now} /></div>
        </section>
        <div className="desk-friday-col">
          <section className="desk-card">
            <div className="desk-card-head"><h2>{f?.days === 0 ? 'عليك النهاردة' : 'عليك يوم الجمعة'}</h2><span className="mock-more"><bdi className="mock-num">{doneCount}</bdi> من <bdi className="mock-num">3</bdi></span></div>
            <Checks />
          </section>
        </div>
      </div>
    </>
  );
}

function FridayMob() {
  const now = useNow();
  const f = useFriday(now);
  const { state } = useChecks();
  const doneCount = CHECKS.filter((c) => state[c.key]).length;
  const khutba = f ? clock(f.khutba) : null;

  return (
    <>
      <header className="mock-head">
        <div className="mock-head-text">
          <h1 className="mob-title">يوم الجمعة</h1>
          <p className="mob-sub">{f ? `${f.days === 0 ? 'النهاردة' : `باقي ${dayPhrase(f.days)}`} · الظهر ${khutba?.time} ${khutba?.mer} محسوب` : placeLabel()}</p>
        </div>
      </header>

      <section className="mock-hero">
        <div className="mock-hero-top"><span className="mock-label">الجمعة الجاية · الظهر محسوب</span><span className="mock-hero-dot" aria-hidden="true" /></div>
        <div className="mock-hero-main">
          <div className="mock-hero-name">
            <span className="mock-prayer">الظهر</span>
            <span className="mock-prayer-time"><bdi className="mock-num">{khutba?.time ?? '—:—'}</bdi><span className="mock-mer">{khutba?.mer ?? ''}</span></span>
          </div>
          <div className="mock-count">
            <span className="mock-count-label">باقي</span>
            <span className="mock-count-num">{f && f.days === 2 ? 'يومان' : <><bdi className="mock-num">{f ? arNum(f.days) : '—'}</bdi><span className="mob-unit">{f ? dayUnit(f.days) : 'يوم'}</span></>}</span>
          </div>
        </div>
        <div className="mock-track" aria-hidden="true"><span style={{ width: `${f ? ((7 - f.days) / 7) * 100 : 0}%` }} /></div>
      </section>

      <div className="mob-sect"><h2>{f?.days === 0 ? 'عليك النهاردة' : 'عليك يوم الجمعة'}</h2><span><bdi className="mock-num">{doneCount}</bdi> من <bdi className="mock-num">3</bdi></span></div>
      <Checks />

      <div className="mob-sect"><h2>خطة اليوم</h2></div>
      <Timeline now={now} />
    </>
  );
}

export default function FridayClient() {
  return <AppShell active="/friday" desktop={<FridayDesk />} mobile={<FridayMob />} />;
}
