// Quran structure for the wird portion: chapter names and the verse ranges of each juz.
import fs from 'node:fs/promises';
const OUT = new URL('../data/', import.meta.url).pathname;
const info = await (await fetch('https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/info.json', { redirect: 'follow' })).json();

const chapters = info.chapters.map((c) => ({
  n: c.chapter,
  name: c.arabicname.replace(/^سُوْرَةُ\s*/, '').replace(/_/g, ' ').trim(),
  verses: c.verses.length,
  meccan: c.revelation === 'Mecca',
}));

// juz -> list of {chapter, from, to} built from each verse's juz number
const juzMap = {};
for (const c of info.chapters) {
  for (const v of c.verses) {
    const j = String(v.juz);
    if (!juzMap[j]) juzMap[j] = [];
    const last = juzMap[j][juzMap[j].length - 1];
    if (last && last.chapter === c.chapter) last.to = v.verse;
    else juzMap[j].push({ chapter: c.chapter, from: v.verse, to: v.verse });
  }
}
// page range of each juz
const juzPages = {};
for (const c of info.chapters) {
  for (const v of c.verses) {
    const j = String(v.juz);
    if (!juzPages[j]) juzPages[j] = { from: v.page, to: v.page };
    else juzPages[j].to = Math.max(juzPages[j].to, v.page);
  }
}
const juzs = {};
for (const [j, parts] of Object.entries(juzMap)) {
  juzs[j] = {
    count: parts.reduce((n, p) => n + (p.to - p.from + 1), 0),
    pages: [juzPages[j].from, juzPages[j].to],
    parts,
  };
}
await fs.writeFile(OUT + 'quran-meta.json', JSON.stringify({ source: 'fawazahmed0/quran-api info.json', chapters, juzs }));
console.log('chapters', chapters.length, 'juzs', Object.keys(juzs).length, 'juz29', JSON.stringify(juzs['29']));
