// where the mushaf page layout comes from, and what counts as a page worth
// showing. no imports: scripts/check-mushaf-source.mjs runs this file under node.
// the data itself (zonetecde/mushaf-layout) has no licence: it is fetched, never
// committed.

export const MUSHAF_SHA = 'd826d1b6640483ae02707a050774e6b0665ffce2';
export const MUSHAF_PAGES = 604;

export type Word = { location: string; qpcV2: string; word: string };
export type Line = {
  line: number;
  type: string;
  text?: string;
  verseRange?: string;
  qpcV2?: string;
  surah?: string;
  words?: Word[];
};
export type PageData = { page: number; lines: Line[] };
/** first and last "surah:ayah" the app's own index puts on a page */
export type PageSpan = { first: string; last: string };

const file = (p: number) => `mushaf/QPC2/page-${String(p).padStart(3, '0')}.json`;
export const pageUrls = (p: number) => [
  `https://cdn.jsdelivr.net/gh/zonetecde/mushaf-layout@${MUSHAF_SHA}/${file(p)}`,
  `https://raw.githubusercontent.com/zonetecde/mushaf-layout/${MUSHAF_SHA}/${file(p)}`,
];

const str = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

/** the page as given, or a throw: nothing half-right reaches the screen */
export function validatePage(d: unknown, p: number, span?: PageSpan): PageData {
  const bad = (why: string): never => {
    throw new Error(`mushaf page ${p}: ${why}`);
  };
  const page = d as PageData;
  if (!page || typeof page !== 'object') bad('not an object');
  if (page.page !== p) bad(`says it is page ${page.page}`);
  if (!Array.isArray(page.lines) || page.lines.length < 1 || page.lines.length > 15) bad('bad line count');
  const ayahs: string[] = [];
  for (const l of page.lines) {
    if (l?.type === 'surah-header') {
      if (!str(l.surah) || !str(l.text)) bad('empty surah header');
    } else if (l?.type === 'basmala') {
      if (!str(l.qpcV2)) bad('empty basmala');
    } else if (l?.type === 'text') {
      if (!Array.isArray(l.words) || !l.words.length) bad('line without words');
      for (const w of l.words!) {
        if (!str(w?.qpcV2) || typeof w.word !== 'string' || !/^\d+:\d+:\d+$/.test(w.location)) bad('bad word');
        ayahs.push(w.location.slice(0, w.location.lastIndexOf(':')));
      }
    } else bad(`unknown line type ${l?.type}`);
  }
  if (!ayahs.length) bad('no ayah text');
  if (span && (ayahs[0] !== span.first || ayahs[ayahs.length - 1] !== span.last))
    bad(`holds ${ayahs[0]}..${ayahs[ayahs.length - 1]}, expected ${span.first}..${span.last}`);
  return page;
}

/** primary then fallback, both at the same commit; throws when neither gives a good page */
export async function fetchPage(p: number, span?: PageSpan, timeoutMs = 10000): Promise<PageData> {
  let last: unknown;
  for (const url of pageUrls(p)) {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const r = await fetch(url, { signal: ac.signal });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return validatePage(await r.json(), p, span);
    } catch (e) {
      last = e;
    } finally {
      clearTimeout(t);
    }
  }
  throw last;
}

/** one request per key, success kept, failure forgotten so the next ask really asks again */
export function keepSuccess<T>(load: (key: number) => Promise<T>) {
  const done = new Map<number, T>();
  const running = new Map<number, Promise<T>>();
  const get = (key: number): Promise<T> => {
    if (done.has(key)) return Promise.resolve(done.get(key) as T);
    let pr = running.get(key);
    if (!pr) {
      pr = load(key)
        .then((v) => {
          done.set(key, v);
          return v;
        })
        .finally(() => running.delete(key));
      running.set(key, pr);
    }
    return pr;
  };
  return { get, peek: (key: number) => done.get(key) };
}

/** a FontFace load cannot be aborted, so a hung one is at least reported */
export function within<T>(pr: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((ok, no) => {
    const t = setTimeout(() => no(new Error('timeout')), ms);
    pr.then(ok, no).finally(() => clearTimeout(t));
  });
}

/** a fresh FontFace every time: a face that failed once never fetches again */
export async function addFont(family: string, url: string, format: 'woff2' | 'truetype', timeoutMs = 20000) {
  const face = new FontFace(family, `url("${url}") format("${format}")`, { display: 'block' });
  await within(face.load(), timeoutMs);
  document.fonts.add(face);
}
