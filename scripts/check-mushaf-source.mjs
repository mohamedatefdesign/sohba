// checks the pinned mushaf layout: all 604 pages, the 6236 ayahs in order, and
// agreement with data/mushaf-pages.json. the pages are read into memory only
// (the source has no licence); what gets written is one sha256 per page.
//   node scripts/check-mushaf-source.mjs            check against the list
//   node scripts/check-mushaf-source.mjs --write    write the list (only if clean)
//   --fallback   read from raw.githubusercontent instead of jsDelivr
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { MUSHAF_PAGES, MUSHAF_SHA, pageUrls, validatePage } from '../lib/mushafSource.ts';

const root = new URL('../', import.meta.url);
const json = async (p) => JSON.parse(await fs.readFile(new URL(p, root), 'utf8'));
const index = await json('data/mushaf-pages.json');
const meta = await json('data/quran-meta.json');
const LIST = new URL('scripts/mushaf-pages.sha256', root);
const write = process.argv.includes('--write');
const source = process.argv.includes('--fallback') ? 1 : 0;

async function get(p) {
  let err;
  for (let i = 0; i < 4; i += 1) {
    try {
      const r = await fetch(pageUrls(p)[source], { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      err = e;
      await new Promise((ok) => setTimeout(ok, 1000 * (i + 1)));
    }
  }
  throw err;
}

const problems = [];
const raw = new Array(MUSHAF_PAGES + 1);
let next = 1;
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (next <= MUSHAF_PAGES) {
      const p = next++;
      try {
        raw[p] = await get(p);
      } catch (e) {
        problems.push(`page ${p}: fetch failed (${e.message})`);
      }
    }
  }),
);

const expected = meta.chapters.flatMap((c) => Array.from({ length: c.verses }, (_, i) => `${c.n}:${i + 1}`));
const seen = []; // ayah keys in reading order
const pageOf = {};
const words = {};
const sums = [];
let fetched = 0;
for (let p = 1; p <= MUSHAF_PAGES; p += 1) {
  if (!raw[p]) continue;
  fetched += 1;
  sums.push(`${createHash('sha256').update(raw[p]).digest('hex')}  page-${String(p).padStart(3, '0')}.json`);
  let page;
  try {
    page = validatePage(JSON.parse(raw[p].toString('utf8')), p);
  } catch (e) {
    problems.push(e.message);
    continue;
  }
  for (const w of page.lines.flatMap((l) => l.words ?? [])) {
    const [s, a, n] = w.location.split(':').map(Number);
    const key = `${s}:${a}`;
    if (seen[seen.length - 1] !== key) {
      seen.push(key);
      pageOf[key] = p;
    } else if (pageOf[key] !== p) problems.push(`${key} is split over pages ${pageOf[key]} and ${p}`);
    words[key] = (words[key] ?? 0) + 1;
    if (n !== words[key]) problems.push(`${w.location}: word out of order (expected ${words[key]})`);
  }
}

if (expected.length !== 6236) problems.push(`quran-meta counts ${expected.length} ayahs`);
if (seen.length !== expected.length) problems.push(`pages hold ${seen.length} ayah runs, expected ${expected.length}`);
const firstBad = expected.findIndex((k, i) => seen[i] !== k);
if (firstBad >= 0) problems.push(`order breaks at position ${firstBad}: ${seen[firstBad]} instead of ${expected[firstBad]}`);
if (Object.keys(index.ayah).length !== expected.length) problems.push('index ayah count differs');
for (const k of expected) if (index.ayah[k] !== pageOf[k]) problems.push(`${k}: index page ${index.ayah[k]}, layout page ${pageOf[k]}`);
for (const c of meta.chapters) {
  if (index.surah[c.n] !== pageOf[`${c.n}:1`]) problems.push(`surah ${c.n}: index page ${index.surah[c.n]}, layout page ${pageOf[`${c.n}:1`]}`);
}

const list = sums.join('\n') + '\n';
let listNote = 'not compared';
if (!write) {
  const want = (await fs.readFile(LIST, 'utf8').catch(() => '')).replace(/\r/g, '');
  if (!want) problems.push('no checksum list; run with --write');
  else if (want !== list) problems.push('checksums differ from scripts/mushaf-pages.sha256');
  else listNote = 'match';
}

console.log(`source ${pageUrls(1)[source]}`);
console.log(`sha ${MUSHAF_SHA}`);
console.log(`pages fetched ${fetched}/${MUSHAF_PAGES}, ayahs in order ${firstBad < 0 ? seen.length : firstBad}/${expected.length}, checksums ${listNote}`);
console.log(`problems ${problems.length}`);
for (const m of problems.slice(0, 40)) console.log('  ' + m);
if (problems.length) process.exitCode = 1;
else if (write) {
  await fs.writeFile(LIST, list);
  console.log('wrote scripts/mushaf-pages.sha256');
}
