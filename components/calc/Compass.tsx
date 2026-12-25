'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { readHeading, ROUGH_DEG, turnTo, type OrientationLike } from '@/lib/calc/heading';
import { norm } from '@/lib/calc/qibla';

type State = 'off' | 'waiting' | 'on' | 'denied' | 'missing' | 'uncalibrated';
type Permission = { requestPermission?: () => Promise<string> };
const EVENTS = ['deviceorientationabsolute', 'deviceorientation'] as const;
// how long a phone with a compass may take to say something
const WAIT_MS = 3000;

const screenAngle = () => window.screen?.orientation?.angle ?? (window as { orientation?: number }).orientation ?? 0;

/**
 * The live compass, started by a tap (iOS asks for permission only from one).
 * It listens only while this screen is open and visible.
 */
export function useCompass() {
  const [state, setState] = useState<State>('off');
  const [reading, setReading] = useState<{ magnetic: number; accuracy: number | null } | null>(null);
  const off = useRef<(() => void) | null>(null);
  const alive = useRef(true);

  const stop = useCallback((next: State = 'off') => {
    off.current?.();
    off.current = null;
    setReading(null);
    setState(next);
  }, []);

  const start = useCallback(async () => {
    const source = (window as unknown as { DeviceOrientationEvent?: Permission }).DeviceOrientationEvent;
    if (!source) return setState('missing');
    if (source.requestPermission) {
      let answer = 'denied';
      try {
        answer = await source.requestPermission();
      } catch {
        /* refused, or not asked from a tap */
      }
      if (!alive.current) return;
      if (answer !== 'granted') return setState('denied');
    }
    off.current?.();
    setState('waiting');
    const timer = window.setTimeout(() => stop('missing'), WAIT_MS);
    const on = (e: Event) => {
      const r = readHeading(e as unknown as OrientationLike, screenAngle());
      if (!r) return;
      window.clearTimeout(timer);
      if (r.kind === 'uncalibrated') {
        setReading(null);
        setState('uncalibrated');
        return;
      }
      const magnetic = Math.round(r.magnetic) % 360;
      setReading((c) => (c && c.magnetic === magnetic && c.accuracy === r.accuracy ? c : { magnetic, accuracy: r.accuracy }));
      setState('on');
    };
    EVENTS.forEach((n) => window.addEventListener(n, on));
    off.current = () => {
      window.clearTimeout(timer);
      EVENTS.forEach((n) => window.removeEventListener(n, on));
    };
  }, [stop]);

  useEffect(() => {
    alive.current = true;
    const hide = () => {
      if (document.visibilityState === 'hidden' && off.current) stop();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      alive.current = false;
      document.removeEventListener('visibilitychange', hide);
      off.current?.();
      off.current = null;
    };
  }, [stop]);

  return { state, reading, start, stop: () => stop() };
}

/** North and the qibla on one circle. Live, it turns under the phone's top edge. */
export function Dial({ bearing, heading }: { bearing: number | null; heading: number | null }) {
  const turn = heading ?? 0;
  const label = bearing == null ? 'دايرة الاتجاه' : `القبلة على ${Math.round(bearing) % 360} درجة من الشمال`;
  return (
    <svg className="calc-dial" viewBox="0 0 300 300" role="img" aria-label={label}>
      <g transform={`rotate(${-turn} 150 150)`}>
        <circle className="calc-ring" cx="150" cy="150" r="138" />
        {Array.from({ length: 24 }, (_, i) => (
          <line key={i} className="calc-tick" x1="150" y1="12" x2="150" y2={i % 6 === 0 ? 26 : 19} transform={`rotate(${i * 15} 150 150)`} />
        ))}
        {['شمال', 'شرق', 'جنوب', 'غرب'].map((w, i) => (
          // carried round to its side, then turned back so the word stays upright
          <text key={w} className={`calc-point${i === 0 ? ' is-north' : ''}`} x="150" y="47" transform={`rotate(${i * 90} 150 150) rotate(${turn - i * 90} 150 42)`}>{w}</text>
        ))}
        {bearing == null ? null : (
          <g transform={`rotate(${bearing} 150 150)`}>
            <line className="calc-needle" x1="150" y1="150" x2="150" y2="84" />
            <path className="calc-head" d="M150 62 162 90 138 90z" />
            <rect className="calc-kaaba" x="140" y="98" width="20" height="20" rx="3" />
          </g>
        )}
      </g>
      <circle className="calc-hub" cx="150" cy="150" r="6" />
      {heading == null ? null : <path className="calc-top" d="M150 2 157 14 143 14z" />}
    </svg>
  );
}

const MESSAGES: Record<Exclude<State, 'on' | 'off'>, string> = {
  waiting: 'بنستنى قراءة البوصلة…',
  denied: 'الإذن بالحساس اترفض، فالبوصلة المباشرة مش هتشتغل. تقدر تسمح بيه من إعدادات المتصفح للموقع ده، أو تعتمد على الدايرة والدرجة.',
  missing: 'الجهاز أو المتصفح ده مش بيدّي اتجاه بوصلة. استخدم الدايرة والدرجة مع أي بوصلة.',
  uncalibrated: 'البوصلة بتقول إنها محتاجة معايرة: ابعد عن الحديد والمغناطيس، وحرّك الموبايل على شكل 8 كام مرة.',
};

export function CompassPanel({ compass, bearing, declination }: {
  compass: ReturnType<typeof useCompass>;
  bearing: number | null;
  /** null when the model does not cover today: the reading stays magnetic */
  declination: number | null;
}) {
  const { state, reading, start, stop } = compass;
  const heading = reading ? norm(reading.magnetic + (declination ?? 0)) : null;
  const turn = heading != null && bearing != null ? Math.round(turnTo(bearing, heading)) : null;
  const running = state === 'on' || state === 'waiting' || state === 'uncalibrated';
  const rough = state === 'on' && reading?.accuracy != null && reading.accuracy > ROUGH_DEG;
  const message = state !== 'on' && state !== 'off'
    ? MESSAGES[state]
    : rough ? `القراءة دلوقتي تقريبية: الجهاز بيقدّر الغلط بحوالي ${Math.round(reading!.accuracy!)}°. عايرها بحركة على شكل 8.` : '';
  return (
    <>
      <section className="set-card calc-card">
        <h2>البوصلة المباشرة</h2>
        <button type="button" className={`rd-btn${running ? '' : ' is-primary'}`} onClick={running ? stop : start} disabled={bearing == null}>
          {running ? 'وقّف البوصلة' : 'شغّل البوصلة'}
        </button>
        {turn != null ? (
          <p className="calc-turn">
            {Math.abs(turn) <= 5 ? 'أعلى الموبايل ناحية القبلة تقريبًا' : `لفّ ${Math.abs(turn)}° ناحية ${turn > 0 ? 'اليمين' : 'اليسار'}`}
          </p>
        ) : null}
        <p className="calc-text" role="status">{message}</p>
      </section>
      {/* long to read: its own solid card under the glass one */}
      <p className="calc-small calc-card">
        امسك الموبايل مسطّح. بوصلة الموبايل ممكن تغلط جنب الحديد أو المغناطيس أو الأجهزة، وكمان مع جراب فيه مغناطيس. لو الاتجاه بيتنطط أو مش منطقي، ابعد عنهم وحرّك الموبايل على شكل 8 لحد ما يظبط.
        {declination == null
          ? ' البوصلة بتقرا الشمال المغناطيسي، ومعندناش تصحيح للتاريخ ده، فممكن يكون فيه فرق كام درجة أو أكتر حسب البلد.'
          : ' البوصلة بتقرا الشمال المغناطيسي، وإحنا بنصحّحه للشمال الحقيقي بموديل WMM2025 العالمي. الموبايلات نفسها بتفرق، فاعتبرها دليل تقريبي.'}
      </p>
    </>
  );
}
