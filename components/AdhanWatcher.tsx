'use client';
import { useEffect, useRef, useState } from 'react';
import { clock, dueAdhanEvents } from '@/lib/prayer';
import { loadPlace } from '@/lib/place';
import { loadPrefs } from '@/lib/prefs';
import { alreadyFired, chime, getAdhanPrefs, markFired, notify, voiceById, type AdhanPrefs } from '@/lib/adhan';
import { useLive } from './live';

type Banner = { title: string; body: string; kind: 'remind' | 'adhan'; blocked?: boolean };

// watches the clock and sounds the reminder and the adhan while the app is open
export default function AdhanWatcher() {
  // its own clock: this sits in the root layout, outside AppShell's NowProvider,
  // where useNow() is always null and nothing would ever sound
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    loadPlace();
    loadPrefs();
    const tick = () => setNow(new Date());
    tick();
    const t = setInterval(tick, 1000);
    // a sleeping tab catches up the moment it is looked at again
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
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

  // also remembered here: with storage blocked, the late window must not repeat the adhan
  const sounded = useRef(new Set<string>());

  useEffect(() => {
    if (!now || !prefs.on) return;
    const voice = voiceById(prefs.voice);
    const fired = (dayKey: string, what: string) => sounded.current.has(`${dayKey} ${what}`) || alreadyFired(dayKey, what);
    for (const e of dueAdhanEvents(now, prefs.offset, fired)) {
      sounded.current.add(`${e.dayKey} ${e.what}`);
      const c = clock(e.at);
      markFired(e.dayKey, e.what);
      if (e.kind === 'remind') {
        chime();
        const title = `أذان ${e.name} بعد ${prefs.offset} دقيقة`;
        const line = `${c.time} ${c.mer} · ${voice.name}`;
        setBanner({ title, body: `${line} · التنبيه جوه الصفحة`, kind: 'remind' });
        void notify(title, `الميعاد ${c.time} ${c.mer}`).then((sent) => {
          if (sent) setBanner((b) => (b?.title === title ? { ...b, body: `${line} · وصلك إشعار` } : b));
        });
      } else {
        void notify(`أذان ${e.name}`, `${voice.name} · ${c.time} ${c.mer}`);
        live.playAdhan(prefs.voice);
        setBanner({ title: `أذان ${e.name}`, body: `${voice.name} · ${c.time} ${c.mer}`, kind: 'adhan' });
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
