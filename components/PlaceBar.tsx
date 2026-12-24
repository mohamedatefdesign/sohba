'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { CitySheet } from './Grouped';
import { CITIES, decline, hasChosen, placeFromCoords, setPlace, usePlace } from '@/lib/place';

/** Asked once, on the first visit, with the reason in one line. */
export function PlaceBar() {
  const place = usePlace();
  const [ready, setReady] = useState(true);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  // the strip outlives the screen now: its sheet must not follow to the next one
  const pathname = usePathname();
  useEffect(() => setPicking(false), [pathname]);

  useEffect(() => {
    setReady(hasChosen());
  }, [place]);

  // asked once, and never again: once a city is chosen the strip is gone and
  // the page starts at its content. changing the city lives in الإعدادات
  if (ready) return null;

  const ask = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setNote('المتصفح مش بيدّي موقع. اختار مدينتك من القايمة.');
      return;
    }
    setBusy(true);
    setNote(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        setPlace(placeFromCoords(pos.coords.latitude, pos.coords.longitude));
        setReady(true);
      },
      (err) => {
        setBusy(false);
        setNote(
          err.code === err.PERMISSION_DENIED
            ? 'من غير إذن الموقع، هنحسب بالقاهرة. تقدر تغيّر المدينة في أي وقت.'
            : 'معرفناش نجيب الموقع. هنحسب بالقاهرة لحد ما تغيّرها.'
        );
      },
      { timeout: 10000, maximumAge: 600000 }
    );
  };

  return (
    <div className="place-bar" dir="rtl">
      <div className="place-bar-text">
        <b>نحسب المواقيت لمكانك؟</b>
        <span>بنستخدم موقعك على جهازك بس، ومش بيتبعت لأي حد.</span>
      </div>
      <div className="place-bar-actions">
        <button type="button" className="place-btn is-main" onClick={ask} disabled={busy}>
          {busy ? 'بنجيب الموقع…' : 'استخدم موقعي'}
        </button>
        <button
          type="button"
          className="place-btn"
          onClick={() => {
            decline();
            setReady(true);
          }}
        >
          سيبها القاهرة
        </button>
        <select
          className="place-select"
          aria-label="اختار المدينة"
          defaultValue=""
          onChange={(e) => {
            const city = CITIES.find((c) => c.id === e.target.value);
            if (city) {
              setPlace({ ...city, source: 'manual' });
              setReady(true);
            }
          }}
        >
          <option value="">اختار مدينة</option>
          {CITIES.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
        {/* a phone picks from a sheet instead */}
        <button type="button" className="place-btn place-city" aria-haspopup="dialog" onClick={() => setPicking(true)}>اختار مدينة</button>
        {picking ? <CitySheet onClose={() => setPicking(false)} /> : null}
      </div>
      {note ? <p className="place-note">{note}</p> : null}
    </div>
  );
}
