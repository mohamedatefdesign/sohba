'use client';
import { useEffect, useState } from 'react';
import { ADHAN_LIMIT, ADHAN_VOICES, DEFAULT_PREFS, getAdhanPrefs, primeChime, setAdhanPrefs, voiceById, type AdhanPrefs } from '@/lib/adhan';
import { useLive } from './live';

const OFFSETS = [0, 5, 10, 15];

// where the adhan is set up: which muezzin, how long before, and a way to hear it
export default function AdhanCard({ variant }: { variant: 'desk' | 'mob' }) {
  const live = useLive();
  // the first render is the prerendered one: it cannot know the saved prefs or
  // the browser's notification permission, so both arrive after mount. reading
  // them here instead is what threw React #418 on /times/ at every width.
  const [prefs, setPrefs] = useState<AdhanPrefs>(DEFAULT_PREFS);
  const [note, setNote] = useState('');
  const [permission, setPermission] = useState<string>('none');

  useEffect(() => {
    setPrefs(getAdhanPrefs());
    setPermission(typeof Notification === 'undefined' ? 'none' : Notification.permission);
    const sync = () => setPrefs(getAdhanPrefs());
    window.addEventListener('sohba-adhan', sync);
    return () => window.removeEventListener('sohba-adhan', sync);
  }, []);

  const enable = () => {
    // this tap is what lets the browser start a sound later, at prayer time
    live.unlockAdhan();
    primeChime();
    setPrefs(setAdhanPrefs({ on: true }));
    setNote('الصوت اتفتح على الجهاز ده. سيب الصفحة مفتوحة لحد ميعاد الصلاة.');
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      void Notification.requestPermission().then(setPermission);
    }
  };

  const preview = () => {
    if (live.adhanOn) {
      live.stopAdhan();
      return;
    }
    primeChime();
    live.playAdhan(prefs.voice);
  };

  return (
    <section className={`adhan-card is-${variant}`} aria-label="الأذان">
      <div className="adhan-head">
        <div>
          <h2>الأذان</h2>
          <p>{prefs.on ? `بيشتغل على ${voiceById(prefs.voice).name}` : 'مقفول — مفيش صوت هيطلع'}</p>
        </div>
        {prefs.on ? (
          <button
            className="adhan-switch is-on"
            type="button"
            aria-pressed
            onClick={() => {
              setPrefs(setAdhanPrefs({ on: false }));
              live.stopAdhan();
              setNote('الأذان مقفول. تقدر ترجّعه في أي وقت.');
            }}
          >
            <i aria-hidden="true" />مفتوح
          </button>
        ) : (
          <button className="adhan-btn is-primary" type="button" onClick={enable}>فعّل الأذان</button>
        )}
      </div>

      <div className="adhan-block">
        <div className="adhan-block-head">
          <span className="adhan-label">المؤذن</span>
          <button
            className={`adhan-btn is-small${live.adhanLoading ? ' is-busy' : ''}`}
            type="button"
            onClick={preview}
            disabled={live.adhanLoading}
            aria-busy={live.adhanLoading}
          >
            {live.adhanLoading ? 'بيحمّل…' : live.adhanOn ? 'إيقاف الصوت' : 'جرّب الصوت'}
          </button>
        </div>
        <div className="adhan-voices">
          {ADHAN_VOICES.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`adhan-voice${prefs.voice === v.id ? ' is-on' : ''}`}
              aria-pressed={prefs.voice === v.id}
              onClick={() => setPrefs(setAdhanPrefs({ voice: v.id }))}
            >
              <b>{v.name}</b>
              <span>{v.note}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="adhan-block">
        <span className="adhan-label">تنبيه قبل الأذان</span>
        <div className="adhan-chips" role="group" aria-label="تنبيه قبل الأذان">
          {OFFSETS.map((m) => (
            <button
              key={m}
              type="button"
              className={`adhan-chip${prefs.offset === m ? ' is-on' : ''}`}
              aria-pressed={prefs.offset === m}
              onClick={() => setPrefs(setAdhanPrefs({ offset: m }))}
            >
              {m === 0 ? 'بدون' : `${m} دقيقة`}
            </button>
          ))}
        </div>
      </div>

      <div className="adhan-foot">
        <span className="adhan-note">
          {note ||
            (permission === 'granted'
              ? 'إشعارات المتصفح مسموحة — هيوصلك إشعار برضه طول ما التطبيق مفتوح.'
              : permission === 'denied'
                ? 'إشعارات المتصفح مرفوضة — التنبيه هيظهر جوه الصفحة بس.'
                : 'التنبيه هيظهر جوه الصفحة. إشعارات المتصفح بتتطلب لما تفعّل.')}
          <br />
          {ADHAN_LIMIT}
        </span>
      </div>
    </section>
  );
}
