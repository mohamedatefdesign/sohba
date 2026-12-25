'use client';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { chapterHref, CHAPTER_LIST } from '@/lib/adhkarChapters';
import { comingDays, fastClock, type Why } from '@/lib/calc/fasting';
import { dayNumber, parseIso } from '@/lib/calc/hijriDate';
import { standInDay } from '@/lib/calc/night';
import { createOwed, OWED_KEY, OWED_MAX } from '@/lib/calc/owed';
import { placeLabel } from '@/lib/place';
import { clock, countdown, HIJRI_TAG } from '@/lib/prayer';
import { useNow } from '@/lib/useNow';
import CalcScreen from './CalcScreen';
import { hijriMonthOn, shortDate } from './format';

// one counter for the wide screen's copy and the phone's
const owed = createOwed(() => localStorage);
const EMPTY = owed.get();

const IFTAR = CHAPTER_LIST.find((c) => c.slug === 'breaking-fast');
const WHY: Record<Why, string> = { mon: 'اتنين', thu: 'خميس', white: '13–15 الهجري' };
const STEP = 60;

function Today() {
  const now = useNow();
  const fast = now ? fastClock(now) : null;
  const end = (at: number | undefined) => (at == null ? { time: '—:—', mer: '' } : clock(at));
  const fajr = end(fast?.today.fajr);
  const maghrib = end(fast?.today.maghrib);
  return (
    <section className="mock-hero calc-hero">
      <p className="calc-kicker">{fast ? `${fast.today.weekday} · ${fast.today.hijriDay} ${fast.today.hijriMonth} · ${HIJRI_TAG} · ${placeLabel()}` : 'النهاردة'}</p>
      <p className="calc-count">
        <span>{!fast ? 'باقي' : fast.ahead === 'maghrib' ? 'باقي على المغرب' : fast.ahead === 'fajr' ? 'باقي على الفجر' : 'باقي على فجر بكرة'}</span>
        <bdi className="mock-num">{fast ? countdown(Math.ceil(fast.minutesLeft)) : '—:—'}</bdi>
        <span>ساعة : دقيقة</span>
      </p>
      <div className="calc-ends">
        <span>الفجر · بداية الصيام<b><bdi className="mock-num">{fajr.time}</bdi> {fajr.mer}</b></span>
        <span>المغرب · نهاية الصيام<b><bdi className="mock-num">{maghrib.time}</bdi> {maghrib.mer}</b></span>
      </div>
      {fast && standInDay(fast.today) ? <p className="calc-kicker">الشمس في المكان ده النهاردة مش بتغرب أو مش بتطلع، فالمواعيد دي تقديرية من حساب التطبيق.</p> : null}
    </section>
  );
}

function Calendar() {
  const now = useNow();
  const [span, setSpan] = useState(STEP);
  const today = now ? fastClock(now)?.today.key : undefined;
  const days = useMemo(() => (today ? comingDays(parseIso(today)!, span) : []), [today, span]);
  return (
    <section className="calc-card">
      <h2>الاتنين والخميس و13 و14 و15</h2>
      <p className="calc-small">
        التواريخ الهجرية تقديرية بتقويم أم القرى، وبتتأكد بإعلان الرؤية. القايمة مش فيها أيام رمضان، ولا 1 شوال، ولا من 10 لـ13 ذو الحجة. وكمان مش فيها اليوم اللي قبل أيام العيدين دي واللي بعدها، لأن ميعادها بيتحدد بالرؤية.
      </p>
      <ul className="calc-rows">
        {days.map((d) => {
          const n = dayNumber(d.date);
          return (
            <li key={n}>
              <span>{shortDate(n)}<small>{d.hijri.d} {hijriMonthOn(n)} · {HIJRI_TAG}</small></span>
              <span className="calc-chips">{d.why.map((w) => <i key={w}>{WHY[w]}</i>)}</span>
            </li>
          );
        })}
      </ul>
      {today && !days.length ? <p className="calc-text">مفيش أيام من دي في المدة دي.</p> : null}
      <button type="button" className="rd-btn" onClick={() => setSpan((s) => s + STEP)} disabled={!today || span >= 360}>اعرض شهرين كمان</button>
    </section>
  );
}

function Owed() {
  const s = useSyncExternalStore(owed.subscribe, owed.get, () => EMPTY);
  useEffect(() => {
    owed.load();
    const other = (e: StorageEvent) => {
      if (e.key === OWED_KEY || e.key === null) owed.load();
    };
    window.addEventListener('storage', other);
    return () => window.removeEventListener('storage', other);
  }, []);
  return (
    <section className="set-card calc-card calc-center">
      <h2>أيام للقضا</h2>
      <p className="calc-big" role="status"><bdi className="mock-num">{s.count}</bdi></p>
      <div className="calc-acts">
        <button type="button" className="rd-btn is-primary" onClick={() => owed.change(1)} disabled={s.count >= OWED_MAX}>زوّد يوم</button>
        <button type="button" className="rd-btn" onClick={() => owed.change(-1)} disabled={s.count === 0}>شيل يوم</button>
        <button type="button" className="rd-btn" onClick={owed.undo} disabled={!s.undo.length}>رجّع آخر تغيير</button>
      </div>
      <p className="calc-small">{s.saved ? 'العدد محفوظ على جهازك بس.' : 'مش قادرين نحفظ العدد على الجهاز: هيفضل طول ما الصفحة مفتوحة.'}</p>
    </section>
  );
}

export default function FastingClient() {
  return (
    <CalcScreen title="الصيام" sub="مواعيد النهاردة والأيام الجاية">
      <Today />
      {IFTAR ? <p className="calc-links"><Link href={chapterHref(IFTAR.slug)} className="rd-btn">{IFTAR.name}</Link></p> : null}
      <Owed />
      <Calendar />
    </CalcScreen>
  );
}
