/* Sohba service worker. Read docs/SERVICE_WORKER.md before changing it. */

// bump when the caching rules change: the old page and asset caches are deleted
const VERSION = 'v1';
// bump only when the cached surah/hadith files must be thrown away
const CONTENT_VERSION = 'v1';
// kill switch: set to true and deploy. Deletes Sohba's caches and unregisters.
const KILL = false;

const BASE = '/sohba/';
// other apps share this origin: only ever touch caches with this prefix
const PREFIX = 'sohba-';
const CACHES = {
  page: `${PREFIX}pages-${VERSION}`,
  static: `${PREFIX}static-${VERSION}`,
  content: `${PREFIX}content-${CONTENT_VERSION}`,
};
// most entries kept per cache; the oldest goes first. every adhkar chapter is a
// page (132 of them, about two entries each): 80 would push the other screens out
const LIMITS = { page: 400, static: 300, content: 280 };
// with a saved copy in hand, do not wait longer than this for the network
const TIMEOUT_MS = 4000;

/** which cache a URL belongs to, or null for "leave it to the browser" */
function classify(url) {
  const u = new URL(url, self.location.origin);
  if (u.origin !== self.location.origin || !u.pathname.startsWith(BASE)) return null;
  const path = u.pathname.slice(BASE.length);
  if (path === 'sw.js' || path.startsWith('audio/') || /\.(mp3|mp4|m4a|aac|ogg|m3u8|ts)$/i.test(path)) return null;
  if (path.startsWith('_next/static/')) return 'static';
  if (/^quran\/\d+\.json$/.test(path)) return 'content';
  // the whole-collection search files are megabytes each: not kept
  if (path.startsWith('data/')) {
    return /^data\/hadith\/(collections|[a-z]+\/(index|[\w-]+))\.json$/.test(path) && !path.endsWith('-search.json') ? 'content' : null;
  }
  // HTML, and the .txt payloads the app router fetches between pages
  if (path === '' || path.endsWith('/') || /\.(html|txt)$/.test(path) || !/\.[^/]*$/.test(path)) return 'page';
  if (/^(icon\.svg|manifest\.webmanifest|icons\/[\w-]+\.png|mushaf\/[\w-]+\.(svg|json))$/.test(path)) return 'static';
  return null;
}

// the query is only a cache buster on a static host
const keyOf = (url) => {
  const u = new URL(url, self.location.origin);
  return u.origin + u.pathname;
};

async function store(kind, key, res) {
  if (!res || res.status !== 200 || res.redirected) return;
  try {
    const cache = await caches.open(CACHES[kind]);
    await cache.put(key, res);
    const keys = await cache.keys();
    for (const old of keys.slice(0, Math.max(0, keys.length - LIMITS[kind]))) await cache.delete(old);
  } catch {
    /* storage full: the network answer still reaches the page */
  }
}

async function match(kind, key) {
  const cache = await caches.open(CACHES[kind]);
  return cache.match(key, { ignoreVary: true });
}

async function cacheFirst(event) {
  const key = keyOf(event.request.url);
  const hit = await match('static', key);
  if (hit) return hit;
  const res = await fetch(event.request);
  event.waitUntil(store('static', key, res.clone()));
  return res;
}

const offlinePage = () =>
  new Response(
    '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>صُحبة</title>' +
      '<body style="background:#0b0e08;color:#efd9a6;font:18px/1.8 system-ui;text-align:center;padding:20vh 24px">' +
      '<p>مفيش نت، والصفحة دي لسه ما اتحفظتش على الجهاز.</p><p><a style="color:inherit" href="/sohba/">الرئيسية</a></p>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );

async function networkFirst(event, kind) {
  const { request } = event;
  const key = keyOf(request.url);
  const saved = await match(kind, key);
  // no-cache: ask the server, never settle for the browser's own HTTP cache
  const network = fetch(request, { cache: 'no-cache' }).then((res) => {
    if (res.status === 200) event.waitUntil(store(kind, key, res.clone()));
    return res;
  });
  if (!saved) {
    try {
      return await network;
    } catch (err) {
      if (request.mode === 'navigate') return offlinePage();
      throw err;
    }
  }
  event.waitUntil(network.catch(() => {}));
  let timer;
  const slow = new Promise((resolve) => {
    timer = setTimeout(() => resolve(saved), TIMEOUT_MS);
  });
  const fresh = network.then(
    (res) => (res.status >= 500 ? saved : res),
    () => saved,
  );
  return Promise.race([fresh, slow]).finally(() => clearTimeout(timer));
}

// what the page loaded before this worker was in control, sent by the page
async function warm(urls) {
  for (const url of urls.slice(0, 200)) {
    const kind = typeof url === 'string' ? classify(url) : null;
    if (!kind) continue;
    const key = keyOf(url);
    try {
      const saved = await match(kind, key);
      // a page is refreshed; a file already held is only moved to the young end
      if (saved && !(kind === 'page' && key.endsWith('/'))) {
        if (kind === 'static') await store(kind, key, saved);
        continue;
      }
      await store(kind, key, await fetch(key, { cache: kind === 'static' ? 'default' : 'no-cache' }));
    } catch {
      /* offline: try again next visit */
    }
  }
}

async function dropCaches(keep) {
  const names = await caches.keys();
  await Promise.all(names.filter((n) => n.startsWith(PREFIX) && !keep.includes(n)).map((n) => caches.delete(n)));
}

// safe to take over at once: HTML is network-first and assets are content-hashed
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    KILL
      ? dropCaches([]).then(() => self.registration.unregister())
      : dropCaches(Object.values(CACHES)).then(() => self.clients.claim()),
  );
});

if (!KILL) {
  self.addEventListener('fetch', (event) => {
    const { request } = event;
    // ranges are media seeking: never answered from a cache
    if (request.method !== 'GET' || request.headers.has('range')) return;
    const kind = classify(request.url);
    if (!kind) return;
    const hashed = new URL(request.url).pathname.startsWith(`${BASE}_next/static/`);
    event.respondWith(hashed ? cacheFirst(event) : networkFirst(event, kind));
  });

  self.addEventListener('message', (event) => {
    const data = event.data;
    if (data && data.type === 'CACHE_URLS' && Array.isArray(data.urls)) event.waitUntil(warm(data.urls));
  });
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => new URL(c.url).pathname.startsWith(BASE));
      return open ? open.focus() : self.clients.openWindow(BASE);
    }),
  );
});
