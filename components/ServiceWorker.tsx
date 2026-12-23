'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { BASE_PATH } from '@/lib/config';

/** hands the worker this page and what it loaded, so a reload works offline */
export function warm(reg: ServiceWorkerRegistration) {
  const urls = [location.origin + location.pathname, ...performance.getEntriesByType('resource').map((e) => e.name)];
  reg.active?.postMessage({ type: 'CACHE_URLS', urls });
}

export function registerSw() {
  // updateViaCache none: a new worker (or the kill switch) is seen at once
  return navigator.serviceWorker
    .register(`${BASE_PATH}/sw.js`, { scope: `${BASE_PATH}/`, updateViaCache: 'none' })
    .then(() => navigator.serviceWorker.ready);
}

export default function ServiceWorker() {
  const pathname = usePathname();

  useEffect(() => {
    // the dev server's files are not hashed: caching them would pin old code
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    let reg: ServiceWorkerRegistration | null = null;
    let gone = false;
    const run = () => void registerSw().then((r) => { reg = r; if (!gone) warm(r); }).catch(() => {});
    // an installed app can stay open for days: look for a new worker on return
    const onShow = () => { if (document.visibilityState === 'visible') void reg?.update().catch(() => {}); };
    const onTakeover = () => { if (reg) warm(reg); };
    run();
    document.addEventListener('visibilitychange', onShow);
    navigator.serviceWorker.addEventListener('controllerchange', onTakeover);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', onShow);
      navigator.serviceWorker.removeEventListener('controllerchange', onTakeover);
    };
  }, [pathname]);

  return null;
}
