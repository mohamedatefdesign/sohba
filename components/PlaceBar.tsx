'use client';
import { useEffect, useState } from 'react';
import { CITIES, decline, hasChosen, placeFromCoords, setPlace, usePlace } from '@/lib/place';

/** Asked once, on the first visit, with the reason in one line. */
export function PlaceBar() {
  const place = usePlace();
  const [ready, setReady] = useState(true);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    setReady(hasChosen());
  }, [place]);

  if (ready && !editing) {
    return (
      <div className="place-mini" dir="rtl">
        <span>المواقيت محسوبة لـ <b>{place.label}</b></span>
        <button type="button" className="place-btn" onClick={() => setEditing(true)}>تغيير المدينة</button>
      </div>
    );
  }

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
      </div>
      {editing ? (
        <button type="button" className="place-btn" onClick={() => setEditing(false)}>قفل</button>
      ) : null}
      {note ? <p className="place-note">{note}</p> : null}
    </div>
  );
}
