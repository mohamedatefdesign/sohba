// Friday hadith: the named Friday books of five collections, matn taken verbatim after the isnad.
import fs from 'node:fs/promises';
const OUT = new URL('../data/', import.meta.url).pathname;
const BOOKS = [
  ['bukhari', 11, 'رواه البخاري'],
  ['muslim', 7, 'رواه مسلم'],
  ['nasai', 14, 'رواه النسائي'],
  ['tirmidhi', 4, 'رواه الترمذي'],
  ['malik', 5, 'رواه مالك'],
];
const MARKERS = [
  'قال رسول الله صلى الله عليه وسلم',
  'عن النبي صلى الله عليه وسلم',
  'أن رسول الله صلى الله عليه وسلم قال',
  'قال النبي صلى الله عليه وسلم',
  'أن النبي صلى الله عليه وسلم قال',
  'أن رسول الله صلى الله عليه وسلم',
];
const strip = (s) => s.replace(/[\u064B-\u0652]/g, '').replace(/\u200f/g, '');
const matn = (text) => {
  const t = strip(text);
  let at = -1;
  let marker = '';
  for (const m of MARKERS) {
    const i = t.lastIndexOf(m);
    if (i > at) { at = i; marker = m; }
  }
  if (at < 0) return null;
  let m = t.slice(at + marker.length).replace(/^[\s:"«».\u060c-]+/, '');
  m = m.replace(/^قال\s*["«]?\s*/, '').replace(/[\s"«».\u060c:]+$/, '');
  return m.trim();
};

const out = [];
for (const [book, section, source] of BOOKS) {
  const d = await (await fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-${book}/sections/${section}.json`, { redirect: 'follow' })).json();
  let taken = 0;
  for (const h of d.hadiths) {
    const m = matn(h.text);
    if (!m || m.length < 30 || m.length > 210) continue;
    out.push({ book, number: h.hadithnumber, text: m, source });
    if (++taken >= 4) break;
  }
}
await fs.writeFile(OUT + 'friday-hadith.json', JSON.stringify({ source: 'fawazahmed0/hadith-api, the named Friday books', hadiths: out }));
console.log('hadiths', out.length);
for (const h of out.slice(0, 4)) console.log(h.source, h.number, '|', h.text.slice(0, 90));
