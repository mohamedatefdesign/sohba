'use client';
import { useEffect, useState } from 'react';
import { useNow } from '@/lib/useNow';
import { clock, getDay } from '@/lib/prayer';
import { alreadyFired, chime, getAdhanPrefs, markFired, notify, voiceById, type AdhanPrefs } from '@/lib/adhan';
import { useLive } from './live';

const PRAYERS: [string, string][] = [
  ['fajr', 'الفجر'],
  ['dhuhr', 'الظهر'],
  ['asr', 'العصر'],
  ['maghrib', 'المغرب'],
  ['isha', 'العشاء'],
];

type Banner = { title: string; body: string; kind: 'remind' | 'adhan'; blocked?: boolean };

// watches the clock and sounds the reminder and the adhan while the app is open
export default function AdhanWatcher() {
  const now = useNow();
  const live = useLive();
  const [prefs, setPrefs] = useState<AdhanPrefs>(() => getAdhanPrefs());
  const [banner, setBanner] = useState<Banner | null>(null);

  useEffect(() => {
    const sync = () => setPrefs(getAdhanPrefs());
    window.addEventListener('sohba-adhan', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('sohba-adhan', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (!now || !prefs.on) return;
    const day = getDay(now);
    if (!day) return;
    const minute = now.getHours() * 60 + now.getMinutes();
    const voice = voiceById(prefs.voice);
    for (const [key, name] of PRAYERS) {
      const at = day[key as 'fajr'];
      const c = clock(at);
      if (prefs.offset > 0 && minute === at - prefs.offset && !alreadyFired(day.key, `r-${key}`)) {
        markFired(day.key, `r-${key}`);
        chime();
        const title = `أذان ${name} بعد ${prefs.offset} دقيقة`;
        const line = `${c.time} ${c.mer} · ${voice.name}`;
        setBanner({ title, body: `${line} · التنبيه جوه الصفحة`, kind: 'remind' });
        void notify(title, `الميعاد ${c.time} ${c.mer}`).then((sent) => {
          if (sent) setBanner((b) => (b?.title === title ? { ...b, body: `${line} · وصلك إشعار` } : b));
        });
      }
      if (minute === at && !alreadyFired(day.key, `a-${key}`)) {
        markFired(day.key, `a-${key}`);
        void notify(`أذان ${name}`, `${voice.name} · ${c.time} ${c.mer}`);
        live.playAdhan(prefs.voice);
        setBanner({ title: `أذان ${name}`, body: `${voice.name} · ${c.time} ${c.mer}`, kind: 'adhan' });
      }
    }
  }, [now, prefs, live]);

  if (!banner) return null;
  const startAdhan = () => {
    live.playAdhan(prefs.voice);
    setBanner((b) => (b ? { ...b, blocked: false } : b));
  };
  return (
    <div className={`adhan-banner is-${banner.kind}`} dir="rtl" role="status">
      <div className="adhan-banner-text">
        <b>{banner.title}</b>
        <span>
          {banner.kind === 'adhan' && live.adhanLoading
            ? 'بيحمّل الأذان… ثانية واحدة'
            : banner.kind === 'adhan' && !live.adhanOn
              ? 'المتصفح منع الصوت من غير لمسة — دوس تشغيل'
              : banner.body}
        </span>
      </div>
      {banner.kind === 'remind' && (
        <button className="adhan-banner-btn" type="button" onClick={startAdhan}>اسمع الأذان</button>
      )}
      {banner.kind === 'adhan' && !live.adhanOn && !live.adhanLoading && (
        <button className="adhan-banner-btn" type="button" onClick={startAdhan}>شغّل الأذان</button>
      )}
      {banner.kind === 'adhan' && live.adhanOn && (
        <button className="adhan-banner-btn is-ghost" type="button" onClick={live.stopAdhan}>إيقاف</button>
      )}
      <button className="adhan-banner-x" type="button" aria-label="إغلاق التنبيه" onClick={() => setBanner(null)}>✕</button>
    </div>
  );
}
