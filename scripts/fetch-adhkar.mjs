// Adhkar text: Hisn al-Muslim JSON (rn0x/Adhkar-json). Only the categories the app shows.
import fs from 'node:fs/promises';
const OUT = new URL('../data/', import.meta.url).pathname;
const raw = await (await fetch('https://cdn.jsdelivr.net/gh/rn0x/Adhkar-json@main/adhkar.json', { redirect: 'follow' })).json();
const WANT = ['أذكار الصباح والمساء', 'أذكار النوم'];
const out = {};
for (const cat of raw) {
  if (!WANT.includes(cat.category)) continue;
  out[cat.category] = cat.array.map((it) => ({ text: it.text.trim(), count: Number(it.count) || 1 }));
}
await fs.writeFile(OUT + 'adhkar.json', JSON.stringify({ source: 'github.com/rn0x/Adhkar-json (Hisn al-Muslim)', categories: out }));
for (const [k, v] of Object.entries(out)) console.log(k, v.length, 'items; first count', v[0].count);
