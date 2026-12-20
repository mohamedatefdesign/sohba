'use client';
import { APP } from '@/lib/config';
import { clock, daysInHijriMonth, dateKey, getDay } from '@/lib/prayer';
import { useNow } from '@/lib/useNow';
import AppShell from './AppShell';
import { IconRamadan } from './icons';
import { placeLabel } from '@/lib/place';

function useRamadan(now: Date | null) {
  if (!now) return null;
  const all = daysInHijriMonth(9);
  if (!all.length) return null;
  // the bundle can hold more than one Ramadan: take the one running now, or the next one
  const years = [...new Set(all.map((d) => d.day.hijriYear))];
  const todayKey0 = dateKey(now);
  const pick = years
    .map((y) => all.filter((d) => d.day.hijriYear === y))
    .find((group) => group[group.length - 1].key >= todayKey0) ?? all.filter((d) => d.day.hijriYear === years[years.length - 1]);
  const days = pick;
  const first = days[0];
  const last = days[days.length - 1];
  const today = dateKey(now);
  const inMonth = days.find((d) => d.key === today);
  const before = now < first.date;
  const daysToGo = Math.ceil((first.date.getTime() - new Date(today + 'T00:00:00').getTime()) / 86400000);
  return { days, first, last, inMonth, before, daysToGo, index: inMonth ? days.findIndex((d) => d.key === today) + 1 : 0 };
}

const fmtDate = (d: Date) => d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
const fastLen = (day: { fajr: number; maghrib: number }) => {
  const m = day.maghrib - day.fajr;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};

function Table() {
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
          <div className={`desk-wrow${r.inMonth?.key === d.key ? ' is-today' : ''}`} key={d.key}>
            <span className="desk-wday"><bdi className="mock-num">{i + 1}</bdi>{r.inMonth?.key === d.key ? <b className="desk-wtag">اليوم</b> : null}</span>
            <span className="desk-wtime">{fmtDate(d.date)}</span>
            <span className="desk-wtime"><bdi className="mock-num">{f.time}</bdi><span className="mock-mer">{f.mer}</span></span>
            <span className="desk-wtime"><bdi className="mock-num">{f.time}</bdi><span className="mock-mer">{f.mer}</span></span>
            <span className="desk-wtime"><bdi className="mock-num">{m.time}</bdi><span className="mock-mer">{m.mer}</span></span>
            <span className="desk-wtime"><bdi className="mock-num">{isha.time}</bdi><span className="mock-mer">{isha.mer}</span></span>
            <span className="desk-wtime"><bdi className="mock-num">{fastLen(d.day)}</bdi></span>
          </div>
        );
      })}
    </div>
  );
}

function RamDesk() {
  const now = useNow();
  const r = useRamadan(now);
  return (
    <>
      <header className="desk-b-head">
        <div className="desk-b-head-text">
          <h1 className="ram-title"><IconRamadan aria-hidden="true" />رمضان</h1>
          <p>{r ? `رمضان ${r.first.day.hijriYear} · ${fmtDate(r.first.date)} – ${fmtDate(r.last.date)} · تقديري · ${placeLabel()}` : placeLabel()}</p>
        </div>
        <div className="desk-b-head-actions">
          <span className="desk-b-chip">{r ? (r.inMonth ? `اليوم ${r.index} من رمضان` : `باقي ${r.daysToGo} يوم تقديري`) : ''}</span>
        </div>
      </header>
      <section className="desk-card desk-week">
        <div className="desk-week-head">
          <h2>الشهر · {r ? `${r.days.length} يوم تقديري` : ''}</h2>
          <span className="desk-week-legend">الإمساك = الفجر · الإفطار = المغرب</span>
        </div>
        <p className="calc-note">بداية رمضان ونهايته تقديرية، وبتتأكد بإعلان دار الإفتاء بعد رؤية الهلال. الإمساك والإفطار أوقات صلاة محسوبة.</p>
        <Table />
      </section>
    </>
  );
}

function RamMob() {
  const now = useNow();
  const r = useRamadan(now);
  return (
    <>
      <header className="mock-head">
        <div className="mock-head-text">
          <h1 className="mob-title ram-title"><IconRamadan aria-hidden="true" />رمضان</h1>
          <p className="mob-sub">{r ? `رمضان ${r.first.day.hijriYear} · ${r.days.length} يوم تقديري` : placeLabel()}</p>
        </div>
      </header>

      <section className="mock-hero">
        <div className="mock-hero-top"><span className="mock-label">{r?.inMonth ? 'انت في رمضان' : 'باقي على رمضان · تقديري'}</span><span className="mock-hero-dot" aria-hidden="true" /></div>
        <div className="mock-hero-main">
          <div className="mock-hero-name">
            <span className="mock-prayer">{r?.inMonth ? `اليوم ${r.index}` : 'رمضان'}</span>
            <span className="mock-prayer-time"><bdi className="mock-num">{r ? fmtDate(r.first.date) : '—'}</bdi></span>
          </div>
          <div className="mock-count">
            <span className="mock-count-label">باقي</span>
            <span className="mock-count-num"><bdi className="mock-num">{r && !r.inMonth ? r.daysToGo : r?.days.length ?? 0}</bdi><span className="mob-unit">{r?.inMonth ? 'يوم' : 'أيام'}</span></span>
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
            <div className={`mob-row${r.inMonth?.key === d.key ? ' is-next' : ''}`} key={d.key}>
              <div>
                <div className="mob-row-name">اليوم {i + 1} · {fmtDate(d.date)}</div>
                <div className="mob-row-note">الإمساك {f.time} {f.mer} · الإفطار {m.time} {m.mer} · {fastLen(d.day)}</div>
              </div>
              <div className="mob-row-time"><bdi className="mock-num">{fastLen(d.day)}</bdi></div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export default function RamadanClient() {
  return <AppShell active="/ramadan" desktop={<RamDesk />} mobile={<RamMob />} />;
}
