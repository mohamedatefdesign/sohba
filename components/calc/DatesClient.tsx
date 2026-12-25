'use client';
import { useId, useMemo, useState } from 'react';
import { dayNumber, FIRST, FIRST_HIJRI_YEAR, fromHijri, hasUmmAlQura, isoOf, LAST, LAST_HIJRI_YEAR, parseIso, toHijri, typedNumber } from '@/lib/calc/hijriDate';
import { placeLabel, usePlace } from '@/lib/place';
import { HIJRI_TAG } from '@/lib/prayer';
import { placeNow } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import CalcScreen from './CalcScreen';
import { hijriMonthOn, longDate } from './format';

const rangeLine = () => `التحويل متاح من ${longDate(dayNumber(FIRST))} لحد ${longDate(dayNumber(LAST))} (${FIRST_HIJRI_YEAR}–${LAST_HIJRI_YEAR} هـ).`;

/** today on the place's clock, or nothing before it is known */
function useToday() {
  const now = useNow();
  const place = usePlace();
  return now ? placeNow(now, place.tz).dateKey : '';
}

function Result({ text, error }: { text?: string; error?: string }) {
  return (
    <p className={`calc-result${error ? ' is-error' : ''}`} role="status">
      {error ?? text ?? '—'}
      {!error && text ? <em>{HIJRI_TAG}</em> : null}
    </p>
  );
}

function FromGregorian() {
  const today = useToday();
  const id = useId();
  // null follows today
  const [typed, setTyped] = useState<string | null>(null);
  const value = typed ?? today;
  const date = parseIso(value);
  const h = date ? toHijri(date) : null;
  const error = !today ? undefined : !date ? 'اكتب تاريخ ميلادي كامل وصحيح.' : !h ? rangeLine() : undefined;
  return (
    <>
      <label className="calc-field" htmlFor={id}>التاريخ الميلادي
        <input id={id} type="date" className="set-input" value={value} min={isoOf(FIRST)} max={isoOf(LAST)} onChange={(e) => setTyped(e.target.value)} />
      </label>
      <Result error={error} text={h && date ? `${h.d} ${hijriMonthOn(dayNumber(date))} ${h.y} هـ` : undefined} />
      <button type="button" className="rd-btn" onClick={() => setTyped(null)} disabled={typed === null}>ارجع للنهاردة</button>
    </>
  );
}

// the twelve names, read off a year of the calendar itself
const monthNames = () => Array.from({ length: 12 }, (_, i) => {
  const r = fromHijri(1447, i + 1, 1);
  return r.ok ? hijriMonthOn(dayNumber(r.date)) : String(i + 1);
});

function FromHijriForm() {
  const today = useToday();
  const id = useId();
  const [typed, setTyped] = useState<{ d: string; m: string; y: string } | null>(null);
  const months = useMemo(() => (today ? monthNames() : []), [today]);
  const now = today ? toHijri(parseIso(today)!) : null;
  const value = typed ?? (now ? { d: String(now.d), m: String(now.m), y: String(now.y) } : { d: '', m: '', y: '' });
  const set = (part: 'd' | 'm' | 'y', v: string) => setTyped({ ...value, [part]: v });
  const r = today ? fromHijri(typedNumber(value.y), Number(value.m), Number(value.d)) : null;
  const error = !r || r.ok ? undefined
    : r.why === 'short' ? `الشهر ده ${r.length} يوم بس في التقويم.`
    : r.why === 'range' ? rangeLine()
    : 'اكتب اليوم والشهر والسنة الهجرية.';
  return (
    <>
      <div className="calc-hijri">
        <label className="calc-field" htmlFor={`${id}d`}>اليوم
          <select id={`${id}d`} className="set-select" value={value.d} onChange={(e) => set('d', e.target.value)}>
            {Array.from({ length: 30 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
        <label className="calc-field" htmlFor={`${id}m`}>الشهر
          <select id={`${id}m`} className="set-select" value={value.m} onChange={(e) => set('m', e.target.value)}>
            {months.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
          </select>
        </label>
        <label className="calc-field" htmlFor={`${id}y`}>السنة
          <input id={`${id}y`} className="set-input" inputMode="numeric" autoComplete="off" maxLength={4} value={value.y} onChange={(e) => set('y', e.target.value)} />
        </label>
      </div>
      <Result error={error} text={r?.ok ? longDate(dayNumber(r.date)) : undefined} />
      <button type="button" className="rd-btn" onClick={() => setTyped(null)} disabled={typed === null}>ارجع للنهاردة</button>
    </>
  );
}

function Converter() {
  const [way, setWay] = useState<'g' | 'h'>('g');
  const ready = Boolean(useNow());
  const supported = !ready || hasUmmAlQura();
  return (
    <>
      <div className="mob-seg">
        <button type="button" className={`mob-seg-opt${way === 'g' ? ' is-on' : ''}`} aria-pressed={way === 'g'} onClick={() => setWay('g')}>ميلادي لهجري</button>
        <button type="button" className={`mob-seg-opt${way === 'h' ? ' is-on' : ''}`} aria-pressed={way === 'h'} onClick={() => setWay('h')}>هجري لميلادي</button>
      </div>
      <section className="set-card calc-card">
        {!supported ? <p className="calc-text">المتصفح ده مفيهوش تقويم أم القرى، فمش هنقدر نحوّل.</p> : way === 'g' ? <FromGregorian /> : <FromHijriForm />}
      </section>
      <p className="calc-small calc-card">
        الحساب بتقويم أم القرى اللي جوه المتصفح. التاريخ الهجري تقديري، وبداية الشهور بتتأكد بإعلان الرؤية وممكن تختلف يوم. «النهاردة» بتوقيت {ready ? placeLabel() : 'المكان المختار'}.
      </p>
    </>
  );
}

export default function DatesClient() {
  return (
    <CalcScreen title="تحويل التاريخ" sub="ميلادي وهجري">
      <Converter />
    </CalcScreen>
  );
}
