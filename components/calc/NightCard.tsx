'use client';
import { currentNight, wall } from '@/lib/calc/night';
import { dayNumber, parseIso } from '@/lib/calc/hijriDate';
import { clock } from '@/lib/prayer';
import { placeLabel } from '@/lib/place';
import { useNow } from '@/lib/useNow';
import { shortDate } from './format';

const dateOf = (key: string) => shortDate(dayNumber(parseIso(key)!));
const hours = (m: number) => `${Math.floor(m / 60)} س ${m % 60} د`;

/** The night that is running or coming: its ends, its middle, its last third. */
export default function NightCard() {
  const now = useNow();
  const night = now ? currentNight(now) : null;
  const middle = night ? wall(night.middle) : null;
  const third = night ? wall(night.lastThird) : null;
  const rows = [
    { id: 'maghrib', name: 'المغرب', at: night?.from.maghrib, date: night?.from.key, main: false },
    { id: 'middle', name: 'نص الليل', at: middle?.minutes, date: middle?.dateKey, main: true },
    { id: 'third', name: 'أول التلت الأخير', at: third?.minutes, date: third?.dateKey, main: true },
    { id: 'fajr', name: 'الفجر', at: night?.to.fajr, date: night?.to.key, main: false },
  ];
  return (
    <section className="calc-card">
      <h2>أوقات الليل</h2>
      <p className="calc-small">
        {night ? <>ليلة {night.from.weekday} على {night.to.weekday} · {placeLabel()} · طول الليل {hours(night.lengthMin)}</> : now ? 'مفيش ليل نقدر نقسمه في المكان ده النهاردة.' : 'بيتحسب من مواقيت المكان اللي اخترته.'}
      </p>
      <ul className="calc-rows">
        {rows.map((r) => {
          const c = r.at == null ? { time: '—:—', mer: '' } : clock(r.at);
          return (
            <li key={r.id} className={r.main ? 'is-main' : undefined}>
              <span>{r.name}<small>{r.date ? dateOf(r.date) : ' '}</small></span>
              <b><bdi className="mock-num">{c.time}</bdi> <span className="mock-mer">{c.mer}</span></b>
            </li>
          );
        })}
      </ul>
      <p className="calc-small">
        الحساب: الليل من المغرب للفجر اللي بعده. نص الليل = المغرب + نص المدة، وأول التلت الأخير = الفجر ناقص تلت المدة. المغرب والفجر من مواقيت التطبيق.
      </p>
    </section>
  );
}
