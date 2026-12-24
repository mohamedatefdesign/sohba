'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { APP } from '@/lib/config';
import { clock, hijriMonthView, type Day } from '@/lib/prayer';
import { useNow } from '@/lib/useNow';
import AppShell from './AppShell';
import NavBar from './NavBar';
import BottomSheet from './BottomSheet';
import { usePhone } from './usePhone';
import { IconRamadan } from './icons';
import { arNum, dayPhrase, dayUnit } from './Count';
import { placeLabel } from '@/lib/place';

// today, the countdown and the running day are all the chosen place's calendar
function useRamadan(now: Date | null) {
  return now ? hijriMonthView(9, now) : null;
}

const fmtDate = (d: Date) => d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
const fastLen = (day: { fajr: number; maghrib: number }) => {
  const m = day.maghrib - day.fajr;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};

function Table({ onPick }: { onPick: (key: string) => void }) {
  const now = useNow();
  const r = useRamadan(now);
  if (!r) return null;
  return (
    <div className="desk-week-table">
      <div className="desk-wrow is-head"><span>اليوم</span><span>التاريخ</span><span>الإمساك</span><span>الفجر</span><span>الإفطار</span><span>العشاء</span><span>الصيام</span></div>
      {r.days.map((d, i) => {
        const f = clock(d.day.fajr);
        const m = clock(d.day.maghrib);
        const isha = clock(d.day.isha);
        return (
          <button
            type="button"
            className={`desk-wrow${r.inMonth?.key === d.key ? ' is-today' : ''}`}
            key={d.key}
            onClick={() => onPick(d.key)}
          >
            <span className="desk-wday"><bdi className="mock-num">{arNum(i + 1)}</bdi>{r.inMonth?.key === d.key ? <b className="desk-wtag">اليوم</b> : null}</span>
            <span className="desk-wtime">{fmtDate(d.date)}</span>
            <span className="desk-wtime"><bdi className="mock-num">{f.time}</bdi><span className="mock-mer">{f.mer}</span></span>
            <span className="desk-wtime"><bdi className="mock-num">{f.time}</bdi><span className="mock-mer">{f.mer}</span></span>
            <span className="desk-wtime"><bdi className="mock-num">{m.time}</bdi><span className="mock-mer">{m.mer}</span></span>
            <span className="desk-wtime"><bdi className="mock-num">{isha.time}</bdi><span className="mock-mer">{isha.mer}</span></span>
            <span className="desk-wtime"><bdi className="mock-num">{fastLen(d.day)}</bdi></span>
          </button>
        );
      })}
    </div>
  );
}

function RamDesk() {
  const now = useNow();
  const r = useRamadan(now);
  // the desktop table opens the same day card the phone rows do
  const [sel, setSel] = useState<string | null>(null);
  return (
    <>
      <header className="desk-b-head">
        <div className="desk-b-head-text">
          <h1 className="ram-title"><IconRamadan aria-hidden="true" />رمضان</h1>
          <p>{r ? `رمضان ${arNum(Number(r.first.day.hijriYear))} · ${fmtDate(r.first.date)} – ${fmtDate(r.last.date)} · تقديري · ${placeLabel()}` : placeLabel()}</p>
        </div>
        <div className="desk-b-head-actions">
          <span className="desk-b-chip">{r ? (r.inMonth ? `اليوم ${arNum(r.index)} من رمضان` : `باقي ${dayPhrase(r.daysToGo)} تقديري`) : ''}</span>
        </div>
      </header>
      <section className="desk-card desk-week">
        <div className="desk-week-head">
          <h2>الشهر · {r ? `${dayPhrase(r.days.length)} تقديري` : ''}</h2>
          <span className="desk-week-legend">الإمساك = الفجر · الإفطار = المغرب</span>
        </div>
        <p className="calc-note">بداية رمضان ونهايته تقديرية، وبتتأكد بإعلان دار الإفتاء بعد رؤية الهلال. الإمساك والإفطار أوقات صلاة محسوبة.</p>
        <Table onPick={setSel} />
      </section>
      {(() => {
        const idx = r?.days.findIndex((d) => d.key === sel) ?? -1;
        const d = idx >= 0 ? r?.days[idx] : null;
        return d ? <DayCard day={d} n={idx + 1} onClose={() => setSel(null)} /> : null;
      })()}
    </>
  );
}

function RamMob() {
  const now = useNow();
  const r = useRamadan(now);
  // a day opens its own card: the five times, sunrise and the length of the fast
  const [sel, setSel] = useState<string | null>(null);
  return (
    <>
      <NavBar back title="رمضان" icon={<IconRamadan aria-hidden="true" />} sub={r ? `رمضان ${arNum(Number(r.first.day.hijriYear))} · ${dayPhrase(r.days.length)} تقديري` : placeLabel()} />

      <section className="mock-hero">
        <div className="mock-hero-top"><span className="mock-label">{r?.inMonth ? 'انت في رمضان' : 'باقي على رمضان · تقديري'}</span><span className="mock-hero-dot" aria-hidden="true" /></div>
        <div className="mock-hero-main">
          <div className="mock-hero-name">
            <span className="mock-prayer">{r?.inMonth ? `اليوم ${arNum(r.index)}` : 'رمضان'}</span>
            <span className="mock-prayer-time"><bdi className="mock-num">{r ? fmtDate(r.first.date) : '—'}</bdi></span>
          </div>
          <div className="mock-count">
            <span className="mock-count-label">باقي</span>
            {(() => {
              const n = r ? (r.inMonth ? r.days.length : r.daysToGo) : 0;
              return (
                <span className="mock-count-num">
                  {n === 2 ? 'يومان' : <><bdi className="mock-num">{arNum(n)}</bdi><span className="mob-unit">{dayUnit(n)}</span></>}
                </span>
              );
            })()}
          </div>
        </div>
      </section>

      <div className="mob-sect"><h2>الشهر</h2><span>{r ? `${fmtDate(r.first.date)} – ${fmtDate(r.last.date)} · تقديري` : ''}</span></div>
      <p className="calc-note">البداية والنهاية تقديرية وبتتأكد بإعلان دار الإفتاء بعد رؤية الهلال.</p>
      <div className="mob-rows">
        {r?.days.map((d, i) => {
          const f = clock(d.day.fajr);
          const m = clock(d.day.maghrib);
          return (
            <button
              type="button"
              className={`mob-row${r.inMonth?.key === d.key ? ' is-next' : ''}`}
              key={d.key}
              onClick={() => setSel(d.key)}
            >
              <div>
                <div className="mob-row-name">اليوم {arNum(i + 1)} · {fmtDate(d.date)}</div>
                <div className="mob-row-note">الإمساك {f.time} {f.mer} · الإفطار {m.time} {m.mer}</div>
              </div>
              <div className="mob-row-time">
                <span className="mob-row-time-label">طول الصيام</span>
                <bdi className="mock-num">{fastLen(d.day)}</bdi>
              </div>
            </button>
          );
        })}
      </div>
      {(() => {
        const idx = r?.days.findIndex((d) => d.key === sel) ?? -1;
        const d = idx >= 0 ? r?.days[idx] : null;
        return d ? <DayCard day={d} n={idx + 1} onClose={() => setSel(null)} /> : null;
      })()}
    </>
  );
}

function DayCard({ day, n, onClose }: { day: { key: string; date: Date; day: Day }; n: number; onClose: () => void }) {
  // the sheet portals to <body> so it is not trapped inside .app-mobile, which is
  // display:none above 1025px — the desktop table opens the same card
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);
  const close = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // on a phone this is the app's one sheet, which keeps focus and Escape itself
  const phone = usePhone();
  useEffect(() => {
    if (!host || phone) return;
    const from = document.activeElement as HTMLElement | null;
    close.current?.focus();
    // one control in the sheet: Tab stays on it, Escape closes
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
      if (e.key === 'Tab') { e.preventDefault(); close.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      from?.focus();
    };
  }, [host, phone]);
  // imsak is the fajr time itself (the page legend says so), so one row carries it
  const rows: { label: string; at: number }[] = [
    { label: 'الفجر · الإمساك', at: day.day.fajr },
    { label: 'الشروق', at: day.day.sunrise },
    { label: 'الظهر', at: day.day.dhuhr },
    { label: 'العصر', at: day.day.asr },
    { label: 'المغرب · الإفطار', at: day.day.maghrib },
    { label: 'العشاء', at: day.day.isha },
  ];
  const body = (
    <>
      <p className="day-sheet-hint">الفجر هو آخر وقت الإمساك، والمغرب هو الإفطار.</p>
      <div className="day-sheet-times">
        {rows.map((r) => {
          const c = clock(r.at);
          return (
            <div className="day-sheet-row" key={r.label}>
              <span>{r.label}</span>
              <b><bdi className="mock-num">{c.time}</bdi><i className="mock-mer">{c.mer}</i></b>
            </div>
          );
        })}
      </div>
      <p className="day-sheet-note">طول الصيام <bdi className="mock-num">{fastLen(day.day)}</bdi> · {placeLabel()} · المواعيد محسوبة على الجهاز وتقديرية</p>
    </>
  );
  if (phone) {
    return (
      <BottomSheet title={`اليوم ${arNum(n)} من رمضان · ${fmtDate(day.date)}`} onClose={onClose} className="is-day">
        <div className="day-body">{body}</div>
      </BottomSheet>
    );
  }
  if (!host) return null;
  return createPortal(
    <div className="day-sheet-wrap" role="presentation" onClick={onClose}>
      <div className="day-sheet" role="dialog" aria-modal="true" aria-label={`مواعيد اليوم ${n} من رمضان`} onClick={(e) => e.stopPropagation()}>
        <div className="day-sheet-head">
          <span>اليوم <bdi className="mock-num">{arNum(n)}</bdi> من رمضان · <bdi className="mock-num">{fmtDate(day.date)}</bdi></span>
          <button type="button" ref={close} onClick={onClose} aria-label="إغلاق">✕</button>
        </div>
        {body}
      </div>
    </div>,
    host,
  );
}

export default function RamadanClient() {
  return <AppShell active="/ramadan" desktop={<RamDesk />} mobile={<RamMob />} />;
}
