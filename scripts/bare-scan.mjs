// Text on the bare photo, over-tall blurred surfaces and contrast, in every state.
// usage: npm run build && node scripts/bare-scan.mjs <dir with playwright in node_modules> [out] [--only=ids] [--contrast] [--photos=ids] [--shots=dir] [--json=file]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = (k) => args.find((a) => a === `--${k}` || a.startsWith(`--${k}=`))?.split('=')[1] ?? (args.includes(`--${k}`) ? '' : null);
const [deps, out = 'out'] = args.filter((a) => !a.startsWith('--'));
if (!deps) { console.error('usage: node scripts/bare-scan.mjs <dir with playwright> [out] [--only=ids] [--contrast] [--photos=ids] [--shots=dir] [--json=file]'); process.exit(2); }
const { chromium } = createRequire(path.resolve(deps, 'package.json'))('playwright');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((q, s) => {
  let f = path.join(out, decodeURIComponent(q.url.split('?')[0]).replace(/^\/sohba/, ''));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(s);
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const BASE = `http://127.0.0.1:${server.address().port}/sohba`;

// ---------- the states ----------
const tap = (sel) => async (p, root) => { await p.locator(sel.replaceAll('ROOT', root)).filter({ visible: true }).first().click(); };
const type = (sel, text, enter) => async (p, root) => { const f = p.locator(sel.replaceAll('ROOT', root)).filter({ visible: true }).first(); await f.fill(text); if (enter) await f.press('Enter'); };
const seq = (...steps) => async (p, root) => { for (const s of steps) { await s(p, root); await p.waitForTimeout(450); } };
const hadith = (name, chapter) => [tap(`ROOT .adhkar-row:has-text("${name}")`), ...(chapter == null ? [] : [async (p, root) => { await p.locator(`${root} .adhkar-index:not(.had-cols) .adhkar-row`).nth(chapter).click(); }])];
const search = (text, name = 'صحيح البخاري') => [...hadith(name), async (p, root, phone) => {
  if (phone) await p.locator(`${root} .nav-up`).click(); else await p.locator(`${root} .adhkar-back`).click();
}, type('ROOT .had-search input', text, true)];
const view = (v) => ({ 'sohba.adhkar.reader': JSON.stringify({ view: v, chapters: {} }) });

const S = [];
const add = (id, route, steps = [], o = {}) => S.push({ id, route, steps, ...o });
add('home', '');
add('home-first-visit', '', [], { keep: { 'sohba.place.declined': null } });
add('home-city-sheet', '', [tap('.place-city')], { only: 'phone', keep: { 'sohba.place.declined': null } });
add('home-continue', '', [], { keep: { 'sohba.quran.pos': JSON.stringify({ surah: 2, ayah: 5 }) } });
add('quran', 'quran');
add('quran-surah-menu', 'quran', [tap('ROOT .surah-trigger')]);
add('quran-surah-none', 'quran', [tap('ROOT .surah-trigger'), type('.surah-search input', 'ززز')]);
add('quran-reciter-menu', 'quran', [tap('ROOT [aria-label^="المقرئ"], ROOT .reciter-trigger')]);
add('quran-full-screen', 'quran', [tap('ROOT [aria-label="المصحف في ملء الشاشة"], ROOT .pg-fs')]);
add('quran-load-fail', 'quran', [], { block: '**/data/mushaf/**', only: 'wide' });
// the mushaf's tools sheet and what hides inside it
const tools = tap('ROOT .mx-count, ROOT button.pg-count');
const inSheet = (text) => tap(`.mx-sheet button:has-text("${text}")`);
const oneMark = { 'sohba.mine.bookmarks': JSON.stringify({ v: 1, data: { items: [{ id: 'aaaaaaaaaaaa', page: 1, surah: 1, ayah: 2, name: 'اسم طويل شوية علشان نشوف السطر', at: 1 }] } }) };
add('quran-tools', 'quran', [tools]);
add('quran-tools-juz', 'quran', [tools, inSheet('الأجزاء')]);
add('quran-tools-wrong-page', 'quran', [tools, type('.mx-sheet input[aria-label="رقم الصفحة"]', '999', true)]);
add('quran-tools-marked', 'quran', [tools, inSheet('علّم')]);
add('quran-marks-empty', 'quran', [tools, inSheet('العلامات')]);
add('quran-marks', 'quran', [tools, inSheet('العلامات')], { keep: oneMark });
add('quran-marks-rename', 'quran', [tools, inSheet('العلامات'), inSheet('عدّل الاسم')], { keep: oneMark });
add('quran-marks-removed', 'quran', [tools, inSheet('العلامات'), inSheet('امسح')], { keep: oneMark });
add('quran-search', 'quran', [tools, inSheet('بحث في القرآن')]);
add('quran-search-results', 'quran', [tools, inSheet('بحث في القرآن'), type('.mx-sheet input[type="search"]', 'الحي القيوم'), async (p) => p.waitForSelector('.mx-hit', { timeout: 20000 })]);
add('quran-search-none', 'quran', [tools, inSheet('بحث في القرآن'), type('.mx-sheet input[type="search"]', 'زخخخ'), async (p) => p.waitForTimeout(2500)]);
add('quran-search-fail', 'quran', [tools, inSheet('بحث في القرآن'), async (p) => p.waitForTimeout(1500)], { block: '**/quran/1*.json' });
add('listen', 'listen');
add('listen-reciter-menu', 'listen', [tap('ROOT .reciter-trigger')]);
add('listen-playing', 'listen', [tap('ROOT .lis-cell')]);
add('times', 'times');
add('times-week', 'times', [tap('ROOT .mob-seg-opt:has-text("الأسبوع")')], { only: 'phone' });
add('more', 'more');
add('more-results', 'more', [type('ROOT .find-input', 'ال')]);
add('more-empty', 'more', [type('ROOT .find-input', 'ززز')]);
add('wird', 'wird');
add('wird-adhkar-open', 'wird', [tap('ROOT [aria-expanded="false"]:has-text("أذكار")')]);
add('wird-tasbih-open', 'wird', [tap('ROOT [aria-expanded="false"]:has-text("تسبيح")')]);
add('wird-all-closed', 'wird', [tap('ROOT [aria-expanded="true"]')]);
add('adhkar', 'adhkar');
add('adhkar-results', 'adhkar', [type('ROOT .find-input', 'النوم')]);
add('adhkar-empty', 'adhkar', [type('ROOT .find-input', 'ززز')]);
add('chapter-one', 'adhkar/sleep', [], { keep: view('one') });
add('chapter-list', 'adhkar/sleep', [], { keep: view('list') });
add('chapter-end', 'adhkar/sleep', [async (p, root) => { const n = p.locator(`${root} .rd-next`); for (let i = 0; i < 60 && await n.isEnabled(); i++) await n.click(); }], { keep: view('one') });
add('sabha', 'sabha');
add('sabha-reset-armed', 'sabha', [tap('ROOT .sabha-stage'), tap('ROOT .sabha-reset')]);
add('sabha-clear-armed', 'sabha', [tap('ROOT .sabha-clear')]);
add('quran-page-colour', 'quran', [tap('ROOT .mp-btn')]);
add('share-sheet', 'adhkar/sleep', [tap('ROOT .share-btn'), async (p) => p.waitForSelector('.share-shots img')], { keep: view('list') });
add('booklet', 'booklet');
add('booklet-chosen', 'booklet', [tap('ROOT .bk-row')]);
const dhikrMode = tap('ROOT .sabha-modes .sabha-target:has-text("سبحة ذكر")');
add('sabha-dhikr', 'sabha', [dhikrMode]);
add('sabha-dhikr-list', 'sabha', [dhikrMode, tap('ROOT .dhikr-card')]);
add('hadith', 'hadith');
add('hadith-short-query', 'hadith', [type('ROOT .had-search input', 'ال')]);
add('hadith-nothing-open', 'hadith', [type('ROOT .had-search input', 'الصلاة', true)]);
add('hadith-chapters', 'hadith', hadith('صحيح البخاري'));
add('hadith-list', 'hadith', hadith('صحيح البخاري', 0));
add('hadith-long', 'hadith', hadith('صحيح مسلم', 50));
// the longest hadith in muslim/50 is far down: draw on until it is there, and bring it up
const longest = async (p, root) => {
  const more = p.locator(`${root} .had-more`);
  while (await more.count()) await more.evaluate((e) => e.click());
  await p.evaluate((r) => [...document.querySelectorAll(`${r} .adhkar-card`)].reduce((a, e) => (e.textContent.length > a.textContent.length ? e : a)).scrollIntoView(), root);
};
add('hadith-long-scrolled', 'hadith', [...hadith('صحيح مسلم', 50), longest]);
add('hadith-muslim-results', 'hadith', search('تخلفت عن رسول الله', 'صحيح مسلم'));
add('hadith-results', 'hadith', search('الصلاة'));
add('hadith-long-results', 'hadith', search('حديث الإفك'));
add('hadith-empty', 'hadith', search('ززززز'));
add('hadith-load-fail', 'hadith', hadith('صحيح البخاري'), { block: '**/data/hadith/**' });
add('friday', 'friday');
add('friday-checked', 'friday', [tap('ROOT .mob-check')]);
add('ramadan', 'ramadan');
add('ramadan-day', 'ramadan', [tap('ROOT .mob-row, ROOT button.desk-wrow')]);
add('radio', 'radio');
add('sources', 'sources');
add('settings', 'settings');
add('settings-city-sheet', 'settings', [tap('ROOT .grp-row:has-text("المدينة")')], { only: 'phone' });
add('settings-reciter-sheet', 'settings', [tap('ROOT .grp-row:has-text("المقرئ")')], { only: 'phone' });
add('settings-photo', 'settings', [tap('ROOT .grp-row:has-text("الخلفية"), ROOT .ph-open')]);
add('not-found', '404.html');

// ---------- calculations, «بتاعي» and the topic pages ----------
// the same hash the app keeps beside a saved reference
const textHash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(16).padStart(8, '0'); };
const data = (p) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', p), 'utf8'));
/** the last hadith of a long chapter: the furthest card a saved link can point at */
export const FAR = { col: 'abudawud', book: '2', ...data('public/data/hadith/abudawud/2.json').filter((h) => h.t.trim()).at(-1) };
const dhikr = data('data/adhkar-full.json').categories[0].items[2];
const LONG = 'دعاء طويل بكلامي علشان نشوف الكارت لما النص يبقى أكتر من سطر. '.repeat(6).trim();
const own = [{ id: 'aaaaaaaaaaaa', text: 'ذكر بكلامي', count: 3 }, { id: 'bbbbbbbbbbbb', text: LONG, count: null }, { id: 'cccccccccccc', text: 'ذكر تالت', count: 100 }];
const kept = (v) => JSON.stringify({ v: 1, data: v });
export const MINE = {
  'sohba.mine.favorites': kept({ items: [
    { kind: 'chapter', slug: 'sleep', at: 3 },
    { kind: 'dhikr', slug: 'morning-evening', i: 2, h: textHash(dhikr.text), at: 2 },
    { kind: 'hadith', col: FAR.col, book: FAR.book, n: FAR.n, h: textHash(FAR.t), at: 1 },
  ] }),
  'sohba.mine.adhkar': kept({ items: own }),
  'sohba.mine.duas': kept({ lists: [
    { id: 'dddddddddddd', kind: 'section', name: 'قسم عندي', note: '', items: own },
    { id: 'eeeeeeeeeeee', kind: 'person', name: 'حد بحبه', note: 'ملاحظة عنه', items: own.slice(0, 1) },
  ] }),
  'sohba.mine.tracking': kept({ custom: [{ id: 'ffffffffffff', name: 'حاجة بتابعها', from: '2026-12-01' }, { id: 'gggggggggggg', name: 'حاجة تانية اسمها أطول شوية من سطر واحد', from: '2026-12-01' }], days: { '2026-12-23': ['fajr', 'dhuhr'], '2026-12-24': ['fajr'] } }),
  'sohba.fasting.owed': '7',
};
const BACKUP_FILE = JSON.stringify({
  app: 'sohba', version: 1, date: '2026-12-20T10:00:00.000Z',
  mine: Object.fromEntries(['favorites', 'adhkar', 'duas', 'tracking'].map((n) => [n, JSON.parse(MINE[`sohba.mine.${n}`]).data])),
  keys: { 'sohba.fasting.owed': '12', 'sohba.name': 'اسم' },
});
const importFile = async (p, root) => { await p.locator(`${root} .my-file input`).setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(BACKUP_FILE) }); };
const press = (text) => tap(`ROOT button:has-text("${text}")`);
const full = { keep: MINE };

add('qibla', 'qibla');
add('qibla-compass', 'qibla', [press('شغّل البوصلة'), async (p) => p.waitForTimeout(3200)]);
add('night', 'night');
add('fasting', 'fasting', [], full);
add('fasting-changed', 'fasting', [press('زوّد يوم')]);
add('fasting-long', 'fasting', [press('اعرض شهرين كمان'), press('اعرض شهرين كمان'), press('اعرض شهرين كمان')]);
add('dates', 'dates');
add('dates-hijri', 'dates', [press('هجري لميلادي')]);
add('dates-wrong', 'dates', [type('ROOT input[type="date"]', '1800-01-01')]);
add('favorites-empty', 'favorites');
add('favorites', 'favorites', [], full);
add('favorites-removed', 'favorites', [press('شيله')], full);
add('my-adhkar-empty', 'my-adhkar');
add('my-adhkar', 'my-adhkar', [], full);
add('my-adhkar-editor', 'my-adhkar', [press('ضيف ذكر')], full);
add('my-adhkar-count', 'my-adhkar', [press('العدّاد')], full);
add('my-adhkar-removed', 'my-adhkar', [press('امسح')], full);
add('my-duas-empty', 'my-duas');
add('my-duas', 'my-duas', [], full);
add('my-duas-add-person', 'my-duas', [press('ضيف حد بتحبه')], full);
add('my-duas-section', 'my-duas', [tap('ROOT .my-open')], full);
add('my-duas-person-edit', 'my-duas', [tap('ROOT .my-open:has-text("حد بحبه")'), press('عدّل الاسم')], full);
add('my-duas-removed', 'my-duas', [tap('ROOT .my-open'), press('امسح القسم'), async (p) => p.waitForTimeout(500)], full);
add('tracking-empty', 'tracking');
add('tracking', 'tracking', [], full);
add('tracking-removed', 'tracking', [press('شيله')], full);
add('tracking-reminder', 'tracking', [], { keep: { ...MINE, 'sohba.mine.backup': kept({ since: 1 }) } });
// «عبادتي»: every ready item on, an automatic tick, a mosque mark, the choice open
const worshipDay = '2026-12-24';
export const WORSHIP = { keep: { ...MINE, 'sohba.mine.tracking': kept({
  ...JSON.parse(MINE['sohba.mine.tracking']).data,
  days: { '2026-12-03': ['fajr'], '2026-12-23': ['fajr', 'dhuhr', 'sleep'], [worshipDay]: ['fajr', 'isha', 'quran'] },
  auto: { [worshipDay]: ['morning', 'aftersalah'] },
  mosque: { [worshipDay]: ['fajr'] },
  shown: { quran: true, aftersalah: true, sleep: true, sabha: true, fasting: true, charity: true, dua: true },
  week: { fasting: [1, 4] },
}) } };
add('home-worship', '', [], WORSHIP);
add('tracking-full', 'tracking', [], WORSHIP);
add('tracking-choose', 'tracking', [press('اختار ورتّب')], WORSHIP);
add('tracking-weekdays', 'tracking', [press('اختار ورتّب'), tap('ROOT [aria-label=\"أيام الورد\"]')], WORSHIP);
add('tracking-month-day', 'tracking', [tap('ROOT .ib-grid button:has-text(\"٣\")')], WORSHIP);
add('settings-backup', 'settings', [], full);
add('settings-import', 'settings', [importFile], full);
add('settings-import-bad', 'settings', [async (p, root) => p.locator(`${root} .my-file input`).setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from('{}') })]);
add('topics', 'topics');
add('topics-misc', 'topics/misc');
add('topics-in-salah', 'topics/in-salah');
add('quran-duas', 'quran-duas');
add('hadith-duas', 'hadith-duas');
add('more-topic-results', 'more', [type('ROOT .find-input', 'النوم')]);
add('hadith-saved-link', 'hadith', [async (p) => p.waitForTimeout(1500)], { hash: `#h=${FAR.col}/${FAR.book}/${FAR.n}` });

export const VIEWPORTS = { phone: { width: 393, height: 852 }, wide: { width: 1366, height: 900 } };

// ---------- what runs in the page ----------
const scan = () => {
  const alpha = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return 0; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? +p[3] : 1; };
  const surface = (s) => (s.backdropFilter && s.backdropFilter !== 'none') || alpha(s.backgroundColor) >= 0.35
    || (s.backgroundImage.includes('gradient') && (s.backgroundImage.match(/rgba?\([^)]+\)/g) ?? []).some((x) => alpha(x) >= 0.35))
    || s.backgroundImage.includes('url(') && s.backgroundImage.includes('.svg');
  const covered = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) if (surface(getComputedStyle(n))) return true; return false; };
  const sheet = document.querySelector('.sheet, .day-sheet, .menu-layer');
  const blocks = new Map();
  const walk = document.createTreeWalker(sheet ?? document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode, el = node.parentElement, t = node.textContent.trim();
    if (!t || el.closest('script,style,noscript,svg,option,.sr-only,.rd-said,.nav-small') || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) || covered(el)) continue;
    let block = el;
    while (/^(inline|contents)$/.test(getComputedStyle(block).display) && block.parentElement) block = block.parentElement;
    const range = document.createRange(); range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((r) => r.width > 1);
    if (!rects.length) continue;
    const b = blocks.get(block) ?? { text: '', tops: [], el };
    b.text += (b.text ? ' ' : '') + t;
    for (const r of rects) if (!b.tops.some((y) => Math.abs(y - (r.top + r.height / 2)) < 9)) b.tops.push(r.top + r.height / 2);
    blocks.set(block, b);
  }
  return [...blocks].map(([block, b]) => {
    const lines = b.tops.length;
    const back = b.el.closest('.nav-up, a.adhkar-back, button.adhkar-back');
    const control = b.el.closest('button, [role="button"], input, select, a.adhkar-row, a.mob-item, .grp-row');
    const table = b.el.closest('.mob-wrow, .desk-wrow, .mob-tl');
    // the mushaf's top bar names the surah: that control is the screen's title
    const title = b.el.closest('.mq-title');
    const heading = b.el.closest('h1, h2, h3, .masthead');
    const why = back ? 'back link' : title ? 'page title' : control || table ? '' : heading ? 'heading' : lines === 1 ? 'one line' : '';
    const name = (e) => (e.getAttribute('class') || e.tagName.toLowerCase()).split(' ').join('.');
    return { where: `${name(block.parentElement)} > ${name(block)}`, lines, text: b.text.slice(0, 40), ok: !!why, why };
  });
};

const tall = () => {
  const found = [];
  for (const e of document.querySelectorAll('body *')) for (const pseudo of [null, '::before', '::after']) {
    const s = getComputedStyle(e, pseudo);
    if (!s.backdropFilter || s.backdropFilter === 'none') continue;
    if (pseudo && (s.content === 'none' || s.content === 'normal')) continue;
    const h = pseudo ? parseFloat(s.height) || 0 : e.getBoundingClientRect().height;
    if (h > 1000) found.push(`${(e.getAttribute('class') || e.tagName).split(' ').join('.')}${pseudo ?? ''} ${Math.round(h)}px`);
  }
  return found;
};

// pieces of text on screen, with the colour they are drawn in
const pieces = () => {
  const items = [];
  const sheet = document.querySelector('.sheet, .day-sheet, .menu-layer');
  const walk = document.createTreeWalker(sheet ?? document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    if (!n.textContent.trim() || el.closest('script,style,noscript,.pg-sheet,svg,option,select,.sr-only,.rd-said,:disabled,[aria-hidden="true"]') || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    if (op < 0.3) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    const own = el.getBoundingClientRect();
    for (const r of rg.getClientRects()) {
      // a font box can be taller than its line: what is above or below the element is not behind the text
      const top = Math.max(r.top, own.top), bottom = Math.min(r.bottom, own.bottom);
      const b = { x: r.x, y: top, top, bottom, left: r.left, right: r.right, width: r.width, height: bottom - top };
      if (b.width < 4 || b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth) continue;
      // cut by its own scrolling box (the booklet's preview): the page behind the box
      // is not what lies under these words. only lines wholly inside are measured
      let cut = false;
      for (let e = el.parentElement; e && e !== document.body && !cut; e = e.parentElement) {
        if (!/auto|scroll/.test(getComputedStyle(e).overflowY) || e.scrollHeight <= e.clientHeight) continue;
        const k = e.getBoundingClientRect();
        cut = b.top < k.top - 1 || b.bottom > k.bottom + 1;
      }
      if (cut) continue;
      // scrolled under the stuck navigation bar: the bar is drawn there, not this text
      const bar = document.querySelector('.nav-bar.is-stuck');
      if (bar && !el.closest('.nav-bar') && b.top < bar.getBoundingClientRect().bottom) continue;
      const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
      if (hit && !el.contains(hit) && !hit.contains(el)) continue;
      const cs = getComputedStyle(el), size = parseFloat(cs.fontSize);
      const c = cs.color.match(/[\d.]+/g).map(Number);
      items.push({ text: n.textContent.trim().slice(0, 30), cls: (el.getAttribute('class') || el.tagName).slice(0, 30), c, a: (c[3] ?? 1) * op, large: size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700), x: b.x, y: b.y, w: b.width, h: b.height });
    }
  }
  return items;
};

/** the 10th percentile of what lies under each piece: busy detail counts, an average would hide it */
const measure = async ({ items, png }) => {
  const img = new Image(); img.src = `data:image/png;base64,${png}`; await img.decode();
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const lum = (r) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r[0]) + 0.7152 * f(r[1]) + 0.0722 * f(r[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  return items.map((it) => {
    const x0 = Math.max(0, Math.floor(it.x)), y0 = Math.max(0, Math.floor(it.y));
    const d = g.getImageData(x0, y0, Math.max(1, Math.floor(it.w)), Math.max(1, Math.floor(it.h))).data;
    const w = Math.max(1, Math.floor(it.w)), rs = [];
    for (let i = 0; i < d.length; i += 4 * 3) {
      if (Math.floor(i / 4 / w) % 2) continue;
      const bg = [d[i], d[i + 1], d[i + 2]];
      rs.push(ratio(it.c.slice(0, 3).map((v, k) => v * it.a + bg[k] * (1 - it.a)), bg));
    }
    rs.sort((a, b) => a - b);
    return { text: it.text, cls: it.cls, y: Math.round(it.y), r: rs[Math.floor(rs.length * 0.1)], need: it.large ? 3 : 4.5 };
  });
};

// ---------- the run ----------
export async function open(browser, s, { view = 'phone', theme = 'day', photo, width, type = 'md', base = BASE } = {}) {
  const vp = width ? { width, height: VIEWPORTS[view].height } : VIEWPORTS[view];
  const ctx = await browser.newContext({ viewport: vp, hasTouch: view === 'phone', serviceWorkers: 'block', reducedMotion: 'reduce', timezoneId: 'Africa/Cairo' });
  await ctx.route((u) => u.hostname !== '127.0.0.1' || /\.mp3$/.test(u.pathname), (r) => r.abort());
  if (s.block) await ctx.route(s.block, (r) => r.abort());
  const store = { 'sohba.theme': theme, 'sohba.theme.auto': '0', 'sohba.place.declined': '1', 'sohba.type': type, ...(photo ? { 'sohba.photos': JSON.stringify({ [view]: { [theme]: photo } }) } : {}), ...s.keep };
  await ctx.addInitScript((kv) => { for (const [k, v] of Object.entries(kv)) if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }, store);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(new Date('2026-12-24T10:00:00Z'));
  await page.goto(`${base}/${s.route}${s.route && !s.route.endsWith('.html') ? '/' : ''}${s.hash ?? ''}`, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  const root = view === 'phone' ? '.app-mobile' : '.app-desk';
  for (const step of s.steps) { await step(page, root, view === 'phone'); await page.waitForTimeout(600); }
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(0, 0);
  return { ctx, page };
}

export async function contrastOf(page) {
  const all = [];
  const scroller = await page.evaluate(() => (document.querySelector('.sheet, .day-sheet, .menu-layer') ? null : document.querySelector('.app-desk')?.checkVisibility() ? '.desk-b-main' : 'window'));
  for (let step = 0; step < 4; step++) {
    const items = await page.evaluate(pieces);
    const style = await page.addStyleTag({ content: '*, *::before, *::after, ::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important; -webkit-text-stroke-color: transparent !important; text-shadow: none !important; transition: none !important; caret-color: transparent !important; outline-color: transparent !important; }' });
    await page.waitForTimeout(80);
    const png = (await page.screenshot({ animations: 'disabled' })).toString('base64');
    all.push(...await page.evaluate(measure, { items, png }));
    await style.evaluate((e) => e.remove());
    if (!scroller) break;
    const moved = await page.evaluate((sel) => { const e = sel === 'window' ? document.scrollingElement : document.querySelector(sel); const y = e.scrollTop; e.scrollTop = y + e.clientHeight * 0.7; return e.scrollTop !== y; }, scroller);
    if (!moved) break;
    await page.waitForTimeout(150);
  }
  return all;
}

export const STATES = S;

if (path.basename(process.argv[1]) === 'bare-scan.mjs') {
  const only = flag('only'), shots = flag('shots'), contrast = flag('contrast') !== null, json = flag('json');
  // --slice=2/3 runs the second third of the states, so one run stays short
  const [part, parts] = (flag('slice') ?? '1/1').split('/').map(Number);
  const states = S.filter((s) => !only || only.split(',').some((o) => s.id === o)).filter((_, i) => i % parts === part - 1);
  const browser = await chromium.launch();
  const report = { bare: [], tall: [], tallWide: [], surfaces: [], contrast: [], broken: [], measured: 0, states: 0 };
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const runs = contrast
    ? [['phone', 'day', '22'], ['phone', 'day', '17'], ['phone', 'night', '04'], ['phone', 'night', '16'], ['wide', 'day', '23'], ['wide', 'night', '18'], ['wide', 'night', '08'], ['phone', 'day', 'cream'], ['phone', 'night', 'navy'], ['wide', 'day', 'cream'], ['wide', 'night', 'navy']]
    : [['phone', 'day', '22'], ['wide', 'day', '23']];
  const photos = flag('photos')?.split(',');
  // --jobs=N keeps N states open at once, so a full run fits in a few minutes
  const jobs = Number(flag('jobs') ?? 1);
  const pooled = async (list, fn) => { let next = 0; await Promise.all(Array.from({ length: jobs }, async () => { while (next < list.length) await fn(list[next++]); })); };
  const todo = runs.filter((r) => !photos || photos.includes(r[2])).flatMap((r) => states.filter((s) => !s.only || s.only === r[0]).map((s) => [...r, s]));
  await pooled(todo, async ([v, theme, photo, s]) => {
    const tag = `${s.id} ${v} ${photo}`;
    let h;
    try {
      h = await open(browser, s, { view: v, theme, photo });
      report.states++;
      for (const b of await h.page.evaluate(scan)) if (!report.bare.some((x) => x.state === s.id && x.view === v && x.where === b.where && x.ok === b.ok)) report.bare.push({ state: s.id, view: v, ...b });
      if (shots) await h.page.screenshot({ path: `${shots}/${s.id}-${v}-${photo}.png` });
      if (contrast) {
        const m = await contrastOf(h.page);
        report.measured += m.length;
        for (const x of m) if (x.r < x.need && !report.contrast.some((y) => y.tag === tag && y.cls === x.cls)) report.contrast.push({ tag, ...x, r: +x.r.toFixed(2) });
      }
    } catch (e) {
      report.broken.push(`${tag}: ${e.message.split('\n')[0]}`);
    }
    await h?.ctx.close();
  });
  // the tall check: the narrowest phone with the largest text, and the narrowest wide screen
  if (!contrast) await pooled([['phone', 320, '22', 'tall'], ['wide', 1025, '23', 'tallWide']].flatMap((r) => states.filter((s) => !s.only || s.only === r[0]).map((s) => [...r, s])), async ([view, width, photo, into, s]) => {
    let h;
    try {
      h = await open(browser, s, { view, theme: 'day', photo, width, type: 'xl' });
      for (const t of await h.page.evaluate(tall)) report[into].push(`${s.id}: ${t}`);
    } catch (e) {
      report.broken.push(`${s.id} ${width}/xl: ${e.message.split('\n')[0]}`);
    }
    await h?.ctx.close();
  });
  // long reading is opaque and nothing on it is composited, in every look
  if (!contrast) for (const [theme, photo] of [['classic'], ['day'], ['night'], ['day', '22']]) for (const s of S.filter((x) => ['hadith-list', 'hadith-long-scrolled', 'hadith-muslim-results', 'hadith-results', 'chapter-list'].includes(x.id) && states.includes(x))) {
    const h = await open(browser, s, { theme, photo });
    const got = await h.page.evaluate(() => [...document.querySelectorAll('.app-mobile .adhkar-card')].map((e) => { const c = getComputedStyle(e); return { bg: c.backgroundColor, odd: [c.backdropFilter, c.filter, c.willChange, c.mixBlendMode].join() }; }));
    const bad = got.filter((g) => !/^rgb\(/.test(g.bg) || g.odd !== 'none,none,auto,normal');
    report.surfaces.push({ state: s.id, look: `${theme}${photo ? '/' + photo : ''}`, cards: got.length, bg: got[0]?.bg, bad: bad.length });
    await h.ctx.close();
  }
  await browser.close();
  server.close();
  if (json) fs.writeFileSync(json, JSON.stringify(report, null, 1));
  const fails = report.bare.filter((b) => !b.ok);
  console.log(`states run ${report.states}, broken ${report.broken.length}`);
  for (const b of report.broken) console.log('  BROKEN', b);
  console.log(`text on the photo that breaks the rule: ${fails.length}`);
  for (const b of fails) console.log(`  ${b.view} ${b.state} [${b.where}] ${b.lines}L «${b.text}»`);
  if (contrast) {
    console.log(`contrast: ${report.measured} pieces measured, ${report.contrast.length} below AA`);
    for (const c of report.contrast) console.log(`  ${c.tag} .${c.cls} ${c.r} «${c.text}»`);
  } else {
    console.log(`blurred surfaces over 1000px at 320/xl: ${report.tall.length}`);
    for (const t of report.tall) console.log('  ', t);
    console.log(`the same at 1025/xl: ${report.tallWide.length}`);
    for (const t of report.tallWide) console.log('  ', t);
    console.log('reading cards:');
    for (const x of report.surfaces) console.log(`   ${x.state} ${x.look}: ${x.cards} cards, ${x.bg}, ${x.bad} not solid`);
  }
  process.exitCode = fails.length || report.broken.length || report.tall.length || report.tallWide.length || report.surfaces.some((x) => x.bad || !x.cards) || report.contrast.length ? 1 : 0;
} else server.close();
