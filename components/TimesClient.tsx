'use client';
import { useState } from 'react';
import { APP } from '@/lib/config';
import { clock, clockAt, nextPrayer, placeDay } from '@/lib/prayer';
import { placeDate } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import Screen from './Screen';
import NavBar from './NavBar';
import AdhanCard from './AdhanCard';
import Countdown from './Countdown';
import { listedAt } from '@/lib/countdown';
import NightCard from './calc/NightCard';
import { getPlace, placeLabel, usePlace } from '@/lib/place';
import { methodLabel } from '@/lib/solar';

type Row = { key: string; name: string; at: number | null; isPrayer: boolean };
// before the clock is known the rows hold their place, so nothing moves when it is
const timeOf = (at: number | null) => (at == null ? { time: '—:—', mer: '' } : clock(at));
const EMPTY_WEEK = Array.from({ length: 7 }, () => null);
const order: [string, string, boolean][] = [
  ['fajr', 'الفجر', true],
  ['sunrise', 'الشروق', false],
  ['dhuhr', 'الظهر', true],
  ['asr', 'العصر', true],
  ['maghrib', 'المغرب', true],
  ['isha', 'العشاء', true],
];

// the week can run into the next month: each end is named when they differ
function weekRange(a: Date, b: Date, dash: string) {
  const month = (d: Date) => d.toLocaleDateString('ar-EG', { month: 'long' });
  const head = a.getMonth() === b.getMonth() ? `${a.getDate()}` : `${a.getDate()} ${month(a)}`;
  return `${head}${dash}${b.getDate()} ${month(b)}`;
}

/** how much a prayer moved over the week, with the noun agreeing with the number */
function minutes(n: number) {
  const a = Math.abs(n);
  if (a === 0) return 'زي ما هو';
  const dir = n > 0 ? 'بيتأخر' : 'بيتقدم';
  if (a === 1) return `${dir} دقيقة`;
  if (a === 2) return `${dir} دقيقتين`;
  return `${dir} ${a} ${a <= 10 ? 'دقايق' : 'دقيقة'}`;
}

function useWeek(now: Date | null) {
  if (!now) return [];
  const out = [];
  for (let i = 0; i < 7; i++) {
    const d = placeDate(now, getPlace().tz, i);
    const day = placeDay(now, i);
    if (day) out.push({ date: d, day });
  }
  return out;
}

function TimesDesk() {
  const now = useNow();
  const place = usePlace();
  const day = now ? placeDay(now) : null;
  const next = now ? nextPrayer(now) : null;
  const week = useWeek(now);
  const minute = now ? clockAt(now).minuteOfDay : 0;
  const nextClock = next ? clock(next.at) : null;

  const rows: Row[] = order.map(([key, name, isPrayer]) => ({ key, name, at: day ? day[key as 'fajr'] : null, isPrayer }));
  const drift = (a?: number, b?: number) => (a != null && b != null ? b - a : 0);
  const daylight = day ? day.maghrib - day.sunrise : 0;

  return (
    <>
      <header className="desk-b-head">
        <div className="desk-b-head-text">
          <h1>المواقيت</h1>
          <p>
            {placeLabel()}
            {day ? ` · ${day.weekday} ${day.hijriDay} ${day.hijriMonth} ${day.hijriYear} · تقديري` : ''}
          </p>
        </div>
      </header>

      <div className="desk-times-grid">
        <section className="desk-card is-gold desk-now-card">
          <div className="desk-now-head">
            <span>النهاردة{day ? ` · ${day.weekday}` : ''}</span>
            <span>{day ? `${day.hijriDay} ${day.hijriMonth}` : ''}</span>
          </div>
          <div className="desk-now-main">
            <div>
              <div className="desk-now-name">{next?.name ?? '—'}</div>
              <div className="desk-now-time">
                <bdi className="mock-num">{nextClock?.time ?? '—:—'}</bdi>
                <span className="mock-mer">{nextClock?.mer ?? ''}</span>
              </div>
            </div>
            <span className="desk-now-count">باقي <Countdown plain minutesLeft={next?.minutesLeft ?? null} /></span>
          </div>
          <span className="desk-bar" aria-hidden="true"><span style={{ width: `${next ? Math.round(next.progress * 100) : 0}%` }} /></span>
          <div className="desk-now-list">
            {rows.map((r) => {
              const c = timeOf(listedAt(r.key, r.at, next));
              const isNext = next ? r.name === next.name : false;
              const past = r.at != null && r.at <= minute && !isNext;
              return (
                <div className={`desk-now-row${isNext ? ' is-next' : ''}${past || !r.isPrayer ? ' is-dim' : ''}`} key={r.key}>
                  <span>{r.name}</span>
                  <b><bdi className="mock-num">{c.time}</bdi><span className="mock-mer">{c.mer}</span></b>
                </div>
              );
            })}
          </div>
          <p className="desk-now-note">{placeLabel()} · طريقة {methodLabel(place.tz)}</p>
        </section>

        <section className="desk-card desk-week">
          <div className="desk-week-head">
            <h2>الأسبوع · {week.length ? weekRange(week[0].date, week[week.length - 1].date, '–') : ''}</h2>
            <span className="desk-week-legend">الخط الفاتح = النهار من الشروق للمغرب</span>
          </div>
          <div className="desk-week-table">
            <div className="desk-wrow is-head"><span>اليوم</span><span>الفجر</span><span>الظهر</span><span>العصر</span><span>المغرب</span><span>العشاء</span><span>النهار</span></div>
            {week.length === 0 ? EMPTY_WEEK.map((_, i) => (
              <div className={`desk-wrow${i === 0 ? ' is-today' : ''}`} key={i} aria-hidden="true">
                <span className="desk-wday">—<span><bdi className="mock-num">—</bdi></span>{i === 0 ? <b className="desk-wtag">اليوم</b> : null}</span>
                {[0, 1, 2, 3, 4].map((k) => <span className="desk-wtime" key={k}><bdi className="mock-num">—:—</bdi></span>)}
                <span className="desk-wtrack" />
              </div>
            )) : week.map(({ date, day: d }, i) => (
              <div className={`desk-wrow${i === 0 ? ' is-today' : ''}${date.getDay() === 5 ? ' is-friday' : ''}`} key={d.key}>
                <span className="desk-wday">{d.weekday}<span><bdi className="mock-num">{date.getDate()}</bdi></span>
                  {i === 0 ? <b className="desk-wtag">اليوم</b> : date.getDay() === 5 ? <b className="desk-wtag is-soft">جمعة</b> : null}
                </span>
                {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((k) => {
                  const c = clock(d[k]);
                  return <span className="desk-wtime" key={k}><bdi className="mock-num">{c.time}</bdi><span className="mock-mer">{c.mer}</span></span>;
                })}
                <span className="desk-wtrack">
                  <i style={{ insetInlineStart: `${(d.sunrise / 1440) * 100}%`, width: `${((d.maghrib - d.sunrise) / 1440) * 100}%` }} />
                </span>
              </div>
            ))}
          </div>
          <div className="desk-week-stats">
            <span><b>{Math.floor(daylight / 60)} س {daylight % 60} د</b>طول النهار</span>
            <span><b>{minutes(drift(week[0]?.day.fajr, week[6]?.day.fajr))}</b>الفجر</span>
            <span><b>{minutes(drift(week[0]?.day.isha, week[6]?.day.isha))}</b>العشاء</span>
          </div>
          <p className="desk-week-foot">الشروق مش صلاة — بيحدد آخر وقت الفجر.</p>
        </section>
      </div>

      <NightCard />

      <AdhanCard variant="desk" />
    </>
  );
}

function TimesMob() {
  const now = useNow();
  const place = usePlace();
  const [tab, setTab] = useState<'today' | 'week'>('today');
  const day = now ? placeDay(now) : null;
  const next = now ? nextPrayer(now) : null;
  const week = useWeek(now);
  const minute = now ? clockAt(now).minuteOfDay : 0;
  const nextClock = next ? clock(next.at) : null;
  const leftMin = next ? Math.ceil(next.minutesLeft) : 0;
  const rows: Row[] = order.map(([key, name, isPrayer]) => ({ key, name, at: day ? day[key as 'fajr'] : null, isPrayer }));
  const daylight = day ? day.maghrib - day.sunrise : 0;

  return (
    <>
      <NavBar title="المواقيت" sub={day ? `${day.weekday} ${day.hijriDay} ${day.hijriMonth} ${day.hijriYear} · تقديري · ${placeLabel()}` : placeLabel()} />

      <div className="mob-seg">
        <button type="button" className={`mob-seg-opt${tab === 'today' ? ' is-on' : ''}`} aria-pressed={tab === 'today'} onClick={() => setTab('today')}>النهاردة</button>
        <button type="button" className={`mob-seg-opt${tab === 'week' ? ' is-on' : ''}`} aria-pressed={tab === 'week'} onClick={() => setTab('week')}>الأسبوع</button>
      </div>

      {tab === 'today' ? (
        <>
          <section className="mock-hero">
            <div className="mock-hero-top"><span className="mock-label">الصلاة القادمة</span><span className="mock-hero-dot" aria-hidden="true" /></div>
            <div className="mock-hero-main">
              <div className="mock-hero-name">
                <span className="mock-prayer">{next?.name ?? '—'}</span>
                <span className="mock-prayer-time"><bdi className="mock-num">{nextClock?.time ?? '—:—'}</bdi><span className="mock-mer">{nextClock?.mer ?? ''}</span></span>
              </div>
              <div className="mock-count">
                <span className="mock-count-label">باقي</span>
                <span className="mock-count-num"><Countdown minutesLeft={next?.minutesLeft ?? null} /></span>
              </div>
            </div>
            <div className="mock-track" aria-hidden="true"><span style={{ width: `${next ? Math.round(next.progress * 100) : 0}%` }} /></div>
          </section>

          <div className="mob-rows">
            {rows.map((r) => {
              const c = timeOf(listedAt(r.key, r.at, next));
              const isNext = next ? r.name === next.name : false;
              const past = r.at != null && r.at <= minute && !isNext;
              return (
                <div className={`mob-row${isNext ? ' is-next' : ''}${past ? ' is-past' : ''}`} key={r.key}>
                  <div>
                    <div className="mob-row-name">{r.name}</div>
                    <div className="mob-row-note">{isNext ? <>الصلاة الجاية · <span className="cd-plain">باقي <Countdown plain minutesLeft={next!.minutesLeft} /></span></> : !r.isPrayer ? 'مش صلاة — بيحدد آخر وقت الفجر' : past ? 'عدّت' : <span aria-hidden="true">&nbsp;</span>}</div>
                  </div>
                  <div className="mob-row-time"><bdi className="mock-num">{c.time}</bdi><span className="mock-mer">{c.mer}</span></div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div className="mob-sect"><h2>الأسبوع</h2><span>{week.length ? weekRange(week[0].date, week[week.length - 1].date, ' – ') : ''}</span></div>
          <div className="mob-week">
            <div className="mob-wrow is-head"><span>اليوم</span><span>الفجر</span><span>الظهر</span><span>العصر</span><span>المغرب</span><span>العشاء</span></div>
            {week.length === 0 ? EMPTY_WEEK.map((_, i) => (
              <div className={`mob-wrow${i === 0 ? ' is-today' : ''}`} key={i} aria-hidden="true">
                <span className="mob-wd">— <b><bdi className="mock-num">—</bdi></b></span>
                {[0, 1, 2, 3, 4].map((k) => <span key={k}><bdi className="mock-num">—:—</bdi></span>)}
              </div>
            )) : week.map(({ date, day: d }, i) => (
              <div className={`mob-wrow${i === 0 ? ' is-today' : ''}`} key={d.key}>
                <span className="mob-wd">{d.weekday} <b><bdi className="mock-num">{date.getDate()}</bdi></b></span>
                {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((k) => {
                  const c = clock(d[k]);
                  return <span key={k}><bdi className="mock-num">{c.time}</bdi></span>;
                })}
              </div>
            ))}
          </div>
        </>
      )}

      <NightCard />

      <AdhanCard variant="mob" />

      <p className="mob-note note-card">
        طول النهار: <b>{Math.floor(daylight / 60)} س {daylight % 60} د</b><br />
        {placeLabel()} · طريقة {methodLabel(place.tz)}.
      </p>
    </>
  );
}

export default function TimesClient() {
  return <Screen desktop={<TimesDesk />} mobile={<TimesMob />} />;
}
