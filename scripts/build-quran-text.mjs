// Split the Uthmani text into one file per surah so the reader loads a single surah.
import fs from 'node:fs/promises';
const OUT = new URL('../public/quran/', import.meta.url).pathname;
await fs.mkdir(OUT, { recursive: true });
const raw = await (await fetch('https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/ara-quranuthmanihaf.json', { redirect: 'follow' })).json();
const bySurah = new Map();
for (const v of raw.quran) {
  if (!bySurah.has(v.chapter)) bySurah.set(v.chapter, []);
  bySurah.get(v.chapter)[v.verse - 1] = v.text;
}
for (const [n, verses] of bySurah) {
  await fs.writeFile(`${OUT}${n}.json`, JSON.stringify({ n: Number(n), verses }));
}
await fs.writeFile(`${OUT}meta.json`, JSON.stringify({ source: 'fawazahmed0/quran-api ara-quranuthmanihaf (Unlicense)', surahs: bySurah.size, verses: raw.quran.length }));
console.log('surahs', bySurah.size, 'total verses', raw.quran.length);
