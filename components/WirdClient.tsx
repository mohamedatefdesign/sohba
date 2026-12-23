'use client';
import { useEffect, useState } from 'react';
import { ADHKAR, ADHKAR_TOTAL, TASBIH_TARGET, TASBIH_TEXT, quranPortion } from '@/lib/portion';
import { APP } from '@/lib/config';
import { hijriLabel, placeDay } from '@/lib/prayer';
import { useNow } from '@/lib/useNow';
import { dayIndex, todayKey, updateToday, useWird, writeWird, type Plan } from '@/lib/wird';
import AppShell from './AppShell';
import { IconAdhkar, IconCheck, IconChevron, IconQuran, IconSparkle } from './icons';
import { useWirdToday } from './WirdCard';
import { placeLabel } from '@/lib/place';
import { pressKey } from './pressKey';

const PLAN_LABEL: Record<Plan, string> = { khatma: 'ختمة · جزء كل يوم', fixed: 'ثابت · 20 آية كل يوم' };

function useDebt() {
  const state = useWird();
  if (!state) return null;
  const y = new Date(Date.now() - 86400000);
  const key = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  const rec = state.days[key];
  const index = dayIndex(state.start) - 1;
  if (index < 0) return null;
  const prevPortion = quranPortion(state.plan, index);
  const doneChunks = rec?.chunks.length ?? 0;
  if (doneChunks >= prevPortion.chunks.length) return null;
  const pages = state.plan === 'khatma' ? 20 : 4;
  return { pages, perDay: Math.ceil(pages / 3) };
}

function QuranBody({ portion, done }: { portion: ReturnType<typeof quranPortion>; done: number[] }) {
  const pct = Math.round((done.length / portion.chunks.length) * 100);
  return (
    <div className="desk-portion">
      <div className="desk-portion-head">
        <span>{portion.title}</span>
        <b><bdi className="mock-num">{done.length}</bdi> من <bdi className="mock-num">{portion.chunks.length}</bdi></b>
      </div>
      <span className="desk-bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
      <ul className="desk-chunks">
        {portion.chunks.map((c) => {
          const isDone = done.includes(c.key);
          return (
            <li
              key={c.key}
              role="button"
              tabIndex={0}
              aria-pressed={isDone}
              onKeyDown={pressKey}
              className={`desk-chunk${isDone ? ' is-done' : ''}`}
              onClick={() => updateToday((d) => ({ ...d, chunks: isDone ? d.chunks.filter((k) => k !== c.key) : [...d.chunks, c.key] }))}
            >
              <span className="desk-chunk-range">{c.label}</span>
              <span className="desk-chunk-meta">{c.sub}</span>
              <span className="desk-chunk-time">{isDone ? <i aria-hidden="true"><IconCheck /></i> : null}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function AdhkarBody({ count }: { count: number }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="adhkar-list">
      {ADHKAR.map((item, i) => {
        const isDone = i < count;
        return (
          <div
            key={i}
            role="button"
            tabIndex={0}
            aria-pressed={isDone}
            onKeyDown={pressKey}
            className={`adhkar-item${isDone ? ' is-done' : ''}`}
            onClick={() => updateToday((d) => ({ ...d, adhkar: isDone ? i : i + 1 }))}
          >
            <span className={`adhkar-text${open === i ? ' is-open' : ''}`} onClick={(e) => { e.stopPropagation(); setOpen(open === i ? null : i); }}>
              {item.text}
            </span>
            <span className="adhkar-count">{isDone ? <IconCheck /> : `${i + 1}/${ADHKAR_TOTAL}`}</span>
          </div>
        );
      })}
    </div>
  );
}

function TasbihBody({ count }: { count: number }) {
  return (
    <button
      type="button"
      className="tasbih-btn"
      onClick={() => updateToday((d) => ({ ...d, tasbih: d.tasbih >= TASBIH_TARGET ? 0 : d.tasbih + 1 }))}
    >
      <span className="tasbih-num"><bdi className="mock-num">{count}</bdi> / {TASBIH_TARGET}</span>
      <span className="tasbih-text">{TASBIH_TEXT}</span>
      <span className="desk-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (count / TASBIH_TARGET) * 100)}%` }} /></span>
    </button>
  );
}

function PlanCard({ plan }: { plan: Plan }) {
  const state = useWird();
  const set = (p: Plan) => {
    if (!state) return;
    writeWird({ ...state, plan: p });
  };
  return (
    <section className="desk-plan-card">
      <div className="desk-card-head"><h2>خطة الورد</h2><span className="mock-more">{PLAN_LABEL[plan]}</span></div>
      <div className="desk-plan-options">
        <button type="button" className={`desk-plan-opt${plan === 'khatma' ? ' is-on' : ''}`} aria-pressed={plan === 'khatma'} onClick={() => set('khatma')}>
          ختمة<span>جزء كل يوم · تخلص في 30 يوم</span>
        </button>
        <button type="button" className={`desk-plan-opt${plan === 'fixed' ? ' is-on' : ''}`} aria-pressed={plan === 'fixed'} onClick={() => set('fixed')}>
          ثابت<span>20 آية كل يوم</span>
        </button>
      </div>
      <p className="desk-plan-note">أي تغيير بيسري من بكره، مش على النهاردة.</p>
    </section>
  );
}

function DebtCard({ onPay }: { onPay: () => void }) {
  const debt = useDebt();
  if (!debt) {
    return (
      <section className="desk-debt-card">
        <div className="desk-card-head"><h2>الدين</h2><span className="desk-debt-badge">مفيش</span></div>
        <div className="desk-debt-text"><p className="desk-debt-title">مفيش عليك حاجة</p><p className="desk-debt-sub">ورد امبارح خلص</p></div>
      </section>
    );
  }
  return (
    <section className="desk-debt-card">
      <div className="desk-card-head"><h2>الدين</h2><span className="desk-debt-badge"><bdi className="mock-num">{debt.pages}</bdi> صفحة</span></div>
      <div className="desk-debt-text">
        <p className="desk-debt-title">عليك ورد امبارح</p>
        <p className="desk-debt-sub">اتوزّع على 3 أيام جايّة</p>
      </div>
      <div className="desk-debt-split"><span>الزيادة اليومية</span><b><bdi className="mock-num">{debt.perDay}</bdi> صفحات كل يوم</b></div>
      <div className="desk-debt-actions"><button type="button" className="desk-part-btn" onClick={onPay}>اقضِه دلوقتي</button></div>
    </section>
  );
}

function WeekCard() {
  const debt = useDebt();
  const days = ['السبت', 'الأحد', 'الاتنين', 'الثلاث', 'الأربع', 'الخميس', 'الجمعة'];
  // the visitor's weekday, known only after mount: the prerendered page carries the build's
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => setToday(new Date().getDay()), []);
  const order = [6, 0, 1, 2, 3, 4, 5];
  return (
    <section className="desk-week-card">
      <div className="desk-card-head"><h2>الأيام الجايّة</h2><span className="mock-more">{debt ? '3 شايلة زيادة' : 'مفيش زيادة'}</span></div>
      <div className="desk-week-days">
        {order.map((d, i) => {
          const isToday = d === today;
          const ahead = today === null ? 0 : (i - order.indexOf(today) + 7) % 7;
          const plus = debt && ahead >= 1 && ahead <= 3;
          return (
            <span key={d} className={`desk-day${isToday ? ' is-today' : ''}${plus ? ' is-plus' : ''}`}>
              {days[order.indexOf(d)]}
              <b>{isToday ? 'اليوم' : plus ? `+${debt!.perDay}` : '0'}</b>
            </span>
          );
        })}
      </div>
      <p className="desk-week-note">الزيادة بتتقسم بالتساوي، ولو فات يوم تاني بتتوزّع تاني.</p>
    </section>
  );
}

function DebtMob({ onPay }: { onPay: () => void }) {
  const debt = useDebt();
  if (!debt) return null;
  return (
    <div className="mob-rows" style={{ marginTop: 10 }}>
      <div className="mob-row is-next" onClick={onPay} role="button" tabIndex={0} onKeyDown={pressKey}>
        <div>
          <div className="mob-row-name">عليك ورد امبارح</div>
          <div className="mob-row-note">{debt.pages} صفحة · يتوزّعوا على 3 أيام · {debt.perDay} صفحات كل يوم</div>
        </div>
        <div className="mob-row-time">اقضِه</div>
      </div>
    </div>
  );
}

function WirdDesk() {
  const now = useNow();
  const day = now ? placeDay(now) : null;
  const { state, portion, day: rec, quranDone, adhkarDone, tasbihDone, done } = useWirdToday();
  const [open, setOpen] = useState<string>('quran');

  const parts = [
    { key: 'quran', name: 'قرآن', Icon: IconQuran, isDone: quranDone, meta: `${portion.title} · ${portion.sub}`, body: <QuranBody portion={portion} done={rec.chunks} /> },
    { key: 'adhkar', name: 'أذكار', Icon: IconAdhkar, isDone: adhkarDone, meta: `أذكار الصباح · ${rec.adhkar} من ${ADHKAR_TOTAL}`, body: <AdhkarBody count={rec.adhkar} /> },
    { key: 'tasbih', name: 'تسبيح', Icon: IconSparkle, isDone: tasbihDone, meta: `${rec.tasbih} من ${TASBIH_TARGET} · ${TASBIH_TEXT}`, body: <TasbihBody count={rec.tasbih} /> },
  ];

  return (
    <>
      <header className="desk-b-head">
        <div className="desk-b-head-text">
          <h1>ورد النهاردة</h1>
          <p>{day ? `${hijriLabel(day)} · ${placeLabel()}` : placeLabel()} · {state ? PLAN_LABEL[state.plan] : ''}</p>
        </div>
        <div className="desk-wird-score">
          <div className="desk-wird-score-top"><span>خلّصت</span><b><bdi className="mock-num">{done}</bdi> من <bdi className="mock-num">3</bdi></b></div>
          <span className="desk-bar" aria-hidden="true"><span style={{ width: `${(done / 3) * 100}%` }} /></span>
        </div>
      </header>

      <div className="desk-wird-grid">
        <section className="desk-parts">
          {parts.map(({ key, name, Icon, isDone, meta, body }) => {
            const isOpen = open === key;
            return (
              <article className={`desk-part-row${isOpen ? ' is-open' : ''}${isDone ? ' is-done' : ''}`} key={key}>
                <div className="desk-part-row-head" onClick={() => setOpen(isOpen ? '' : key)} role="button" tabIndex={0} aria-expanded={isOpen} onKeyDown={pressKey}>
                  <span className="desk-part-ico" aria-hidden="true"><Icon /></span>
                  <div className="desk-part-row-text"><h3>{name}</h3><p>{meta}</p></div>
                  <span className={`desk-part-state${isDone ? ' is-done' : ''}`}>{isDone ? (<><i aria-hidden="true"><IconCheck /></i>تمّ</>) : isOpen ? 'شغّال' : 'كمّل'}</span>
                  <span className="desk-part-chev" aria-hidden="true"><IconChevron /></span>
                </div>
                {isOpen ? <div className="desk-part-body">{body}</div> : null}
              </article>
            );
          })}
          <p className="desk-parts-foot">الورد بيفتح من الفجر للفجر اللي بعده، والتقدّم بيتحفظ على جهازك.</p>
        </section>

        <div className="desk-wird-side">
          <PlanCard plan={state?.plan ?? 'khatma'} />
          <DebtCard onPay={() => setOpen('quran')} />
          <WeekCard />
        </div>
      </div>
    </>
  );
}

function WirdMob() {
  const now = useNow();
  const day = now ? placeDay(now) : null;
  const { state, portion, day: rec, quranDone, adhkarDone, tasbihDone, done } = useWirdToday();
  const [open, setOpen] = useState<string>('quran');
  const next = !quranDone ? 'quran' : !adhkarDone ? 'adhkar' : 'tasbih';
  const plan = state?.plan ?? 'khatma';
  const planLabel = PLAN_LABEL[plan];
  // opening a part that is already open moved nothing: bring it into view
  const showPart = (key: string) => {
    setOpen(key);
    requestAnimationFrame(() => document.getElementById(`part-${key}`)?.scrollIntoView({ block: 'start' }));
  };

  const parts = [
    { key: 'quran', name: 'قرآن', Icon: IconQuran, isDone: quranDone, meta: `${portion.title} · ${portion.sub}`, body: <QuranBody portion={portion} done={rec.chunks} /> },
    { key: 'adhkar', name: 'أذكار', Icon: IconAdhkar, isDone: adhkarDone, meta: `أذكار الصباح · ${rec.adhkar} من ${ADHKAR_TOTAL}`, body: <AdhkarBody count={rec.adhkar} /> },
    { key: 'tasbih', name: 'تسبيح', Icon: IconSparkle, isDone: tasbihDone, meta: `${rec.tasbih} من ${TASBIH_TARGET} · ${TASBIH_TEXT}`, body: <TasbihBody count={rec.tasbih} /> },
  ];

  return (
    <>
      <header className="mock-head">
        <div className="mock-head-text">
          <h1 className="mob-title">ورد النهاردة</h1>
          <p className="mob-sub">{day ? `${hijriLabel(day)} · ${placeLabel()}` : placeLabel()}</p>
        </div>
      </header>

      <div className="mock-progress">
        <div className="mock-progress-bar"><span style={{ width: `${(done / 3) * 100}%` }} /></div>
        <span className="mock-progress-label"><bdi className="mock-num">{done}</bdi> من <bdi className="mock-num">3</bdi></span>
      </div>

      <div className="mock-parts">
        {parts.map(({ key, name, Icon, isDone, meta, body }) => (
          <div key={key} className={`mock-part${isDone ? ' is-done' : ''}`}>
            <div className="mock-part-row" id={`part-${key}`} onClick={() => setOpen(open === key ? '' : key)} role="button" tabIndex={0} aria-expanded={open === key} onKeyDown={pressKey}>
              <span className="mock-part-icon"><Icon /></span>
              <div className="mock-part-text">
                <span className="mock-part-name">{name}</span>
                <span className="mock-part-meta">{meta}</span>
              </div>
              <span className={`mock-part-state${isDone ? ' mock-state-done' : ''}`}>
                {isDone ? (<><i aria-hidden="true"><IconCheck /></i>تم</>) : open === key ? 'شغّال' : 'كمّل'}
              </span>
            </div>
            {open === key ? <div className="desk-part-body">{body}</div> : null}
          </div>
        ))}
      </div>

      <div className="mob-sect"><h2>خطة الورد</h2><span>{planLabel}</span></div>
      <div className="mob-rows">
        {(['khatma', 'fixed'] as Plan[]).map((p) => (
          <div key={p} className={`mob-row${plan === p ? ' is-next' : ''}`} onClick={() => state && writeWird({ ...state, plan: p })} role="button" tabIndex={0} aria-pressed={plan === p} onKeyDown={pressKey}>
            <div>
              <div className="mob-row-name">{p === 'khatma' ? 'ختمة' : 'ثابت'}</div>
              <div className="mob-row-note">{p === 'khatma' ? 'جزء كل يوم · تخلص في 30 يوم' : '20 آية كل يوم'}</div>
            </div>
            <div className="mob-row-time">{plan === p ? 'مختارة' : ''}</div>
          </div>
        ))}
      </div>

      <DebtMob onPay={() => showPart('quran')} />

      <div className="mock-cta" onClick={() => showPart(next)} role="button" tabIndex={0} onKeyDown={pressKey}>كمّل الورد</div>
    </>
  );
}

export default function WirdClient() {
  return <AppShell active="/wird" desktop={<WirdDesk />} mobile={<WirdMob />} />;
}
