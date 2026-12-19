// Build-time data fetch. Run: node scripts/fetch-data.mjs
// Writes data/*.json into the repo so the static site ships real data and needs no server.
import fs from 'node:fs/promises';

const OUT = new URL('../data/', import.meta.url).pathname;
await fs.mkdir(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJSON = async (url) => {
  const r = await fetch(url, { redirect: 'follow' });
  if (!r.ok) throw new Error(`${url} -> ${r.status}`);
  return r.json();
};
const clean = (t) => String(t).replace(/\s*\([A-Za-z]{2,6}\)\s*$/, '').trim();
const undiacritic = (s) => String(s).replace(/[\u064B-\u0652\u0670\u0640]/g, '').trim();

/* ---------------- 1. Prayer times + hijri dates: Aladhan, method 5 (Egypt), Cairo ------------- */
const days = {};
for (let y = 2026; y <= 2028; y++) {
  for (let m = 1; m <= 12; m++) {
    const j = await getJSON(
      `https://api.aladhan.com/v1/calendarByCity/${y}/${m}?city=Cairo&country=Egypt&method=5`
    );
    if (j.code !== 200) throw new Error(`aladhan ${y}-${m}: ${j.status}`);
    for (const d of j.data) {
      const [dd, mm, yyyy] = d.date.gregorian.date.split('-');
      const t = d.timings;
      // tuple: fajr, sunrise, dhuhr, asr, maghrib, isha, hijriDay, hijriMonthAr, hijriMonthNum, hijriYear, weekdayAr
      days[`${yyyy}-${mm}-${dd}`] = [
        clean(t.Fajr), clean(t.Sunrise), clean(t.Dhuhr), clean(t.Asr), clean(t.Maghrib), clean(t.Isha),
        String(d.date.hijri.day), undiacritic(d.date.hijri.month.ar), d.date.hijri.month.number,
        String(d.date.hijri.year), d.date.hijri.weekday.ar,
      ];
    }
    await sleep(180);
  }
}
await fs.writeFile(
  OUT + 'cairo-prayer.json',
  JSON.stringify({
    source: 'Aladhan v1 calendarByCity, city=Cairo country=Egypt method=5',
    fetched: new Date().toISOString().slice(0, 10),
    fields: ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha', 'hijriDay', 'hijriMonth', 'hijriMonthNum', 'hijriYear', 'weekday'],
    days,
  })
);
console.log('prayer days:', Object.keys(days).length);

/* ---------------- 2. Live channels + radios: mp3quran v4 -------------------------------- */
const tv = await getJSON('https://api.mp3quran.net/v4/tv');
const radios = await getJSON('https://api.mp3quran.net/v4/radios');
const pick = (name) => {
  const hit = radios.data.find((r) => r.name.trim() === name);
  if (!hit) throw new Error('radio not found: ' + name);
  return hit;
};
const makkah = tv.data.find((c) => c.name.includes('القرآن الكريم'));
const madinah = tv.data.find((c) => c.name.includes('السنة النبوية'));
const quranRadio = pick('إذاعة القرآن الكريم - السعودية');
if (!makkah || !madinah) throw new Error('tv channels missing');

const channels = [
  { id: 'makkah', name: makkah.name, sub: 'بث مباشر من مكة المكرمة', kind: 'قناة', tile: 'مكة', stream: makkah.stream_url, hls: true },
  { id: 'madinah', name: madinah.name, sub: 'بث مباشر من المدينة المنورة', kind: 'قناة', tile: 'المدينة', stream: madinah.stream_url, hls: true },
  { id: 'radio', name: quranRadio.name, sub: 'إذاعة · السعودية', kind: 'إذاعة', tile: 'الإذاعة', stream: quranRadio.stream_url, hls: false },
];
// ten radios for the radio screen, skipping the channel already above and the translation/tafsir feeds
const skip = new Set(['translations', 'tafsir']);
const radioList = radios.data
  .filter((r) => r.id !== quranRadio.id && !skip.has(r.category?.code) && !/\*/.test(r.name))
  .slice(0, 10)
  .map((r) => ({ id: r.id, name: r.name, stream: r.stream_url, category: r.category?.name ?? '' }));

await fs.writeFile(
  OUT + 'channels.json',
  JSON.stringify({ source: 'api.mp3quran.net /v4/tv and /v4/radios', fetched: new Date().toISOString().slice(0, 10), channels, radios: radioList })
);
console.log('channels:', channels.map((c) => c.name).join(' · '), '| radios:', radioList.length);

/* ---------------- 3. Hadith for the home ticker: Bukhari, matn verified verbatim ---------- */
const MARKERS = [
  'قال رسول الله صلى الله عليه وسلم',
  'عن النبي صلى الله عليه وسلم',
  'أن رسول الله صلى الله عليه وسلم قال',
  'قال النبي صلى الله عليه وسلم',
  'أن النبي صلى الله عليه وسلم قال',
];
const stripHarakat = (s) => s.replace(/[\u064B-\u0652]/g, '').replace(/\u200f/g, '');
const matn = (text) => {
  const t = stripHarakat(text);
  let at = -1;
  let marker = '';
  for (const m of MARKERS) {
    const i = t.lastIndexOf(m);
    if (i > at) { at = i; marker = m; }
  }
  if (at < 0) return null;
  let m = t.slice(at + marker.length);
  m = m.replace(/^[\s:"«».\u060c-]+/, '');
  m = m.replace(/^قال\s*["«]?\s*/, '');
  m = m.replace(/[\s"«».\u060c:]+$/, '');
  return m.trim();
};

const section = await getJSON('https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-bukhari/sections/80.json');
const WANTED = [6309, 6340, 6405, 6406, 6407];
const hadiths = [];
for (const n of WANTED) {
  const h = section.hadiths.find((x) => x.hadithnumber === n);
  if (!h) throw new Error('hadith missing: ' + n);
  const m = matn(h.text);
  if (!m || m.length < 20 || m.length > 200) throw new Error('matn extraction failed: ' + n + ' -> ' + m);
  hadiths.push({ number: n, text: m, source: 'رواه البخاري' });
}
await fs.writeFile(
  OUT + 'hadiths.json',
  JSON.stringify({
    source: 'fawazahmed0/hadith-api, ara-bukhari section 80 (Invocations), matn taken verbatim after the isnad',
    fetched: new Date().toISOString().slice(0, 10),
    hadiths,
  })
);
for (const h of hadiths) console.log(h.number, '|', h.text);
