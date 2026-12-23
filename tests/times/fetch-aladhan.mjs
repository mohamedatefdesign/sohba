// Regenerates fixtures/aladhan.json. Run once, by hand (needs the network):
//   node tests/times/fetch-aladhan.mjs
// The tests themselves are offline and only read the JSON.
//
// One GET per city and date:
//   https://api.aladhan.com/v1/timings/DD-MM-YYYY?latitude&longitude&method&school=0
//     &latitudeAdjustmentMethod=3 (angle based)&timezonestring=<IANA zone>
// `method` is the Aladhan id of the convention methodFor(tz) picks in lib/solar.ts
// (the test asserts the two still agree).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);
const src = readFileSync(new URL('lib/place.ts', root), 'utf8');
const list = src.slice(src.indexOf('export const CITIES'), src.indexOf('const KEY'));
const cities = [...list.matchAll(/id: '([^']+)'.*?lat: (-?[\d.]+), lon: (-?[\d.]+), tz: '([^']+)'/g)]
  .map(([, id, lat, lon, tz]) => ({ id, lat: Number(lat), lon: Number(lon), tz }));

// mirrors methodFor(): 4 Umm al-Qura, 5 Egypt, 1 Karachi, 2 ISNA, 3 MWL
function methodId(tz) {
  if (tz.startsWith('Asia/Riyadh') || tz === 'Asia/Aden') return 4;
  if (['Africa/Cairo', 'Africa/Khartoum', 'Africa/Tripoli', 'Asia/Gaza'].includes(tz)) return 5;
  if (tz.startsWith('Asia/Karachi') || tz.startsWith('Asia/Kolkata') || tz === 'Asia/Dhaka' || tz === 'Asia/Kabul') return 1;
  if (tz.startsWith('America/') || tz === 'Asia/Tokyo') return 2;
  return 3;
}

const DATES = ['2026-12-22', '2027-02-15', '2027-06-21'];
// each side of the first and last day the old high-latitude code was broken
const EDGES = {
  london: ['2027-05-23', '2027-05-24', '2027-07-21', '2027-07-22'],
  berlin: ['2027-05-18', '2027-05-19', '2027-07-26', '2027-07-27'],
  paris: ['2027-06-12', '2027-06-13', '2027-06-30', '2027-07-01'],
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const rows = [];
for (const c of cities) {
  for (const date of [...DATES, ...(EDGES[c.id] ?? [])]) {
    const [y, m, d] = date.split('-');
    const method = methodId(c.tz);
    const url = `https://api.aladhan.com/v1/timings/${d}-${m}-${y}?latitude=${c.lat}&longitude=${c.lon}`
      + `&method=${method}&school=0&latitudeAdjustmentMethod=3&timezonestring=${encodeURIComponent(c.tz)}`;
    let data;
    for (let i = 0; !data; i++) {
      const res = await fetch(url);
      if (res.ok) data = (await res.json()).data;
      else if (i > 5) throw new Error(`${res.status} ${url}`);
      else await sleep(3000 * (i + 1));
    }
    const t = data.timings;
    const times = {};
    for (const k of ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) {
      const v = String(t[k]).slice(0, 5);
      if (!/^\d\d:\d\d$/.test(v)) throw new Error(`bad ${k} ${url}`);
      times[k.toLowerCase()] = v;
    }
    rows.push({ city: c.id, date, method, ...times });
    await sleep(250);
  }
  console.log(c.id, rows.length);
}

const dir = new URL('fixtures/', import.meta.url);
mkdirSync(dir, { recursive: true });
const body = rows.map((r) => `    ${JSON.stringify(r)}`).join(',\n');
writeFileSync(
  fileURLToPath(new URL('aladhan.json', dir)),
  `{\n  "source": "api.aladhan.com/v1/timings, school=0, latitudeAdjustmentMethod=3; see fetch-aladhan.mjs",\n`
  + `  "fetched": "${new Date().toISOString().slice(0, 10)}",\n  "rows": [\n${body}\n  ]\n}\n`,
);
console.log(`${cities.length} cities, ${rows.length} rows`);
