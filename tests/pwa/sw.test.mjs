import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ORIGIN = 'https://x.test';
const SOURCE = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8');

// a CacheStorage that keeps insertion order, as the real one does
function fakeCaches() {
  const all = new Map();
  const url = (k) => (typeof k === 'string' ? k : k.url);
  return {
    all,
    async open(name) {
      if (!all.has(name)) all.set(name, new Map());
      const m = all.get(name);
      return {
        async put(k, v) { m.delete(url(k)); m.set(url(k), v); },
        async match(k) { return m.get(url(k))?.clone(); },
        async keys() { return [...m.keys()]; },
        async delete(k) { return m.delete(url(k)); },
      };
    },
    async keys() { return [...all.keys()]; },
    async delete(n) { return all.delete(n); },
  };
}

function load(source = SOURCE, caches = fakeCaches()) {
  const listeners = {};
  const self = {
    location: new URL(ORIGIN + '/sohba/sw.js'),
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn() },
    registration: { unregister: vi.fn() },
  };
  const net = vi.fn(async (req) => new Response('net:' + (req.url ?? req)));
  vm.runInNewContext(source, { self, caches, fetch: (...a) => net(...a), URL, Response, setTimeout, clearTimeout });

  const dispatch = async (type, extra = {}) => {
    const waits = [];
    let response;
    listeners[type]?.({ ...extra, waitUntil: (p) => waits.push(p), respondWith: (p) => { response = p; } });
    const res = response && (await response);
    for (let i = 0; i < waits.length; i++) await waits[i];
    return res;
  };
  const get = (path, { mode = 'cors', headers = {} } = {}) =>
    dispatch('fetch', { request: { url: new URL(path, ORIGIN).href, method: 'GET', mode, headers: new Headers(headers) } });
  return { self, caches, net, dispatch, get, listeners };
}

const text = async (res) => res && res.text();
const offline = async () => { throw new TypeError('offline'); };

describe('service worker', () => {
  let sw;
  beforeEach(() => { sw = load(); });

  it('leaves audio, streams, ranges, search files and other origins alone', async () => {
    for (const path of [
      '/sohba/audio/adhkar/27-1.mp3',
      '/sohba/data/hadith/bukhari-search.json',
      '/sohba/sw.js',
      '/other-app/',
      'https://raw.githubusercontent.com/zonetecde/mushaf-layout/v2/mushaf/QPC2/page-001.json',
      'https://archive.org/download/a/a.mp3',
      'https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p1.woff2',
    ]) expect(await sw.get(path), path).toBeUndefined();
    expect(await sw.get('/sohba/quran/1.json', { headers: { range: 'bytes=0-' } })).toBeUndefined();
    expect(sw.net).not.toHaveBeenCalled();
  });

  it('serves a visited page, surah and hadith chapter offline', async () => {
    const paths = ['/sohba/times/', '/sohba/quran/2.json', '/sohba/data/hadith/bukhari/64.json', '/sohba/data/hadith/bukhari/index.json'];
    for (const p of paths) await sw.get(p);
    sw.net.mockImplementation(offline);
    for (const p of paths) expect(await text(await sw.get(p))).toBe('net:' + ORIGIN + p);
  });

  it('asks the network first for HTML', async () => {
    await sw.get('/sohba/', { mode: 'navigate' });
    sw.net.mockImplementation(async () => new Response('newer'));
    expect(await text(await sw.get('/sohba/', { mode: 'navigate' }))).toBe('newer');
  });

  it('asks the cache first for hashed assets', async () => {
    await sw.get('/sohba/_next/static/chunks/a1.js');
    await sw.get('/sohba/_next/static/chunks/a1.js');
    expect(sw.net).toHaveBeenCalledTimes(1);
  });

  it('keeps the saved page when the server errors, and does not save errors', async () => {
    await sw.get('/sohba/');
    sw.net.mockImplementation(async () => new Response('boom', { status: 503 }));
    expect(await text(await sw.get('/sohba/'))).toBe('net:' + ORIGIN + '/sohba/');
    await sw.get('/sohba/quran/3.json');
    sw.net.mockImplementation(offline);
    await expect(sw.get('/sohba/quran/3.json')).rejects.toThrow('offline');
  });

  it('explains itself for a page never visited', async () => {
    sw.net.mockImplementation(offline);
    const res = await sw.get('/sohba/sabha/', { mode: 'navigate' });
    expect(res.status).toBe(503);
    expect(await res.text()).toContain('مفيش نت');
  });

  it('keeps every screen and every adhkar chapter a reader has opened', async () => {
    await sw.get('/sohba/times/');
    for (let i = 0; i < 132; i++) for (const p of ['/', '/__next.txt']) await sw.get(`/sohba/adhkar/c${i}${p}`);
    sw.net.mockImplementation(offline);
    expect(await text(await sw.get('/sohba/times/'))).toBe('net:' + ORIGIN + '/sohba/times/');
    expect(sw.caches.all.get('sohba-pages-v1').size).toBe(265);
  });

  it('caps the content cache, oldest first', async () => {
    for (let i = 1; i <= 290; i++) await sw.get(`/sohba/data/hadith/muslim/${i}.json`);
    const kept = [...sw.caches.all.get('sohba-content-v1').keys()];
    expect(kept).toHaveLength(280);
    expect(kept[0]).toContain('/muslim/11.json');
  });

  it('saves what the page loaded before the worker was in control', async () => {
    await sw.dispatch('message', { data: { type: 'CACHE_URLS', urls: [ORIGIN + '/sohba/wird/', ORIGIN + '/sohba/_next/static/chunks/a1.js', 'https://archive.org/x.mp3'] } });
    expect(sw.net).toHaveBeenCalledTimes(2);
    sw.net.mockImplementation(offline);
    expect(await text(await sw.get('/sohba/wird/', { mode: 'navigate' }))).toContain('/sohba/wird/');
  });

  it('deletes only its own old caches on upgrade and keeps opened surahs', async () => {
    await sw.get('/sohba/');
    await sw.get('/sohba/quran/1.json');
    await sw.caches.open('portfolio-v1');
    const next = load(SOURCE.replace("const VERSION = 'v1'", "const VERSION = 'v2'"), sw.caches);
    await next.dispatch('install');
    await next.dispatch('activate');
    expect(next.self.skipWaiting).toHaveBeenCalled();
    expect((await sw.caches.keys()).sort()).toEqual(['portfolio-v1', 'sohba-content-v1']);
  });

  it('kill switch removes caches, unregisters and stops intercepting', async () => {
    await sw.get('/sohba/');
    await sw.get('/sohba/quran/1.json');
    await sw.caches.open('portfolio-v1');
    const dead = load(SOURCE.replace('const KILL = false', 'const KILL = true'), sw.caches);
    await dead.dispatch('activate');
    expect(await sw.caches.keys()).toEqual(['portfolio-v1']);
    expect(dead.self.registration.unregister).toHaveBeenCalled();
    expect(dead.listeners.fetch).toBeUndefined();
    expect(dead.listeners.message).toBeUndefined();
  });
});
