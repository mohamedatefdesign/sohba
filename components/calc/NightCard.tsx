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
  // each row's time and date come from its instant: far north, Maghrib can be
  // after midnight, on the next date
  const row = (id: string, name: string, ms: number | undefined, main = false) => ({ id, name, main, ...(ms == null ? { minutes: null, dateKey: '' } : wall(ms)) });
  const rows = [
    row('maghrib', 'المغرب', night?.maghrib),
    row('middle', 'نص الليل', night?.middle, true),
    row('third', 'أول التلت الأخير', night?.lastThird, true),
    row('fajr', 'الفجر', night?.fajr),
  ];
  return (
    <section className="set-card calc-card">
      <h2>أوقات الليل</h2>
      <p className="calc-small">
        {night ? <>ليلة {night.from.weekday} على {night.to.weekday} · {placeLabel()} · طول الليل {hours(night.lengthMin)}</> : now ? 'مفيش ليل نقدر نقسمه في المكان ده النهاردة.' : 'بيتحسب من مواقيت المكان اللي اخترته.'}
      </p>
      <ul className="calc-rows">
        {rows.map((r) => {
          const c = r.minutes == null ? { time: '—:—', mer: '' } : clock(r.minutes);
          return (
            <li key={r.id} className={r.main ? 'is-main' : undefined}>
              <span>{r.name}<small>{r.dateKey ? dateOf(r.dateKey) : ' '}</small></span>
              <b><bdi className="mock-num">{c.time}</bdi> <span className="mock-mer">{c.mer}</span></b>
            </li>
          );
        })}
      </ul>
      <p className="calc-small">
        الحساب: الليل من المغرب للفجر اللي بعده، بمواقيت التطبيق.<br />
        نص الليل: المغرب ومعاه نص المدة.<br />
        أول التلت الأخير: الفجر ناقص تلت المدة.
      </p>
    </section>
  );
}
