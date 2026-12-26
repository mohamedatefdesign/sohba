// The Cairo station's fallback in a real browser, on an https page.
// usage: npm run build && node scripts/radio-check.mjs <dir with playwright in node_modules> [--engine=webkit] [--real]
// The stations are answered by this script with generated sound (ffmpeg on the
// PATH, or FFMPEG=). --real lets every station through to the network instead and reports.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const deps = args.find((a) => !a.startsWith('--'));
if (!deps) { console.error('usage: node scripts/radio-check.mjs <dir with playwright> [--engine=webkit] [--real]'); process.exit(2); }
const engine = args.find((a) => a.startsWith('--engine='))?.split('=')[1] ?? 'chromium';
const real = args.includes('--real');
const pw = createRequire(path.resolve(deps, 'package.json'))('playwright');
const OUT = path.join(import.meta.dirname, '..', 'out');
const channels = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', 'data', 'channels.json'), 'utf8'));
const ORIGIN = 'https://sohba.test';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.m3u8': 'application/vnd.apple.mpegurl', '.ts': 'video/mp2t', '.mp3': 'audio/mpeg' };

const sound = fs.mkdtempSync(path.join(os.tmpdir(), 'sohba-radio-'));
if (!real) {
  const ff = (...a) => execFileSync(process.env.FFMPEG ?? 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=60', '-c:a', 'libmp3lame', '-b:a', '64k', ...a], { cwd: sound });
  ff('relay.mp3');
  ff('-f', 'hls', '-hls_time', '6', '-hls_playlist_type', 'vod', 'main.m3u8');
}

const browser = await pw[engine].launch();
const results = [];
const check = (name, ok, detail) => { results.push(ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` | ${detail}` : ''}`); };

/** main: 'works' | 'dead' | 'hangs'; relay: 'works' | 'dead' */
async function open(route, { main = 'works', relay = 'works', refuse = false } = {}) {
  const net = { main, relay, asked: { main: 0, relay: 0 } };
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route('**/*', async (r) => {
    const url = new URL(r.request().url());
    if (url.origin === ORIGIN) {
      let f = path.join(OUT, decodeURIComponent(url.pathname).replace(/^\/sohba/, ''));
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      return fs.existsSync(f) ? r.fulfill({ path: f, contentType: TYPES[path.extname(f)] }) : r.fulfill({ status: 404 });
    }
    if (real) return r.continue();
    const headers = { 'access-control-allow-origin': '*' };
    const give = (file) => r.fulfill({ path: path.join(sound, file), contentType: TYPES[path.extname(file)], headers });
    if (url.hostname === 'service.webvideocore.net' || url.pathname.startsWith('/main')) {
      const segment = /\/(main\d+\.ts)$/.exec(url.pathname)?.[1];
      if (segment) return give(segment);
      net.asked.main += 1;
      if (net.main === 'hangs') return undefined;
      if (net.main === 'dead') return r.abort('failed');
      // the playlist's segments are asked for beside it
      return give('main.m3u8');
    }
    if (url.hostname === 'stream.zeno.fm') {
      net.asked.relay += 1;
      return net.relay === 'dead' ? r.abort('failed') : give('relay.mp3');
    }
    if (url.hostname.endsWith('mp3quran.net') || url.hostname === 'everyayah.com') return net.main === 'dead' ? r.abort('failed') : give('relay.mp3');
    return r.abort();
  });
  // a phone that starts sound only from a tap: the relay is asked for long after one
  // (the browser's own activation is no use here: every page.evaluate grants it)
  if (refuse) await ctx.addInitScript(() => {
    let tapped = -Infinity;
    addEventListener('click', (e) => { if (e.isTrusted) tapped = performance.now(); }, true);
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      return this.src.includes('zeno.fm') && performance.now() - tapped > 1000
        ? Promise.reject(new DOMException('not from a tap', 'NotAllowedError'))
        : play.call(this);
    };
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${ORIGIN}/sohba/${route}/`);
  await page.waitForTimeout(800);
  const state = () => page.evaluate(() => {
    const bar = document.querySelector('.player-bar');
    const media = [...document.querySelectorAll('video, audio')].filter((m) => m.currentSrc || m.getAttribute('src'));
    const on = media.find((m) => !m.paused);
    return {
      name: bar?.querySelector('.pb-text b')?.textContent ?? null,
      note: bar?.querySelector('.pb-text i')?.textContent ?? null,
      playing: Boolean(bar?.querySelector('.pb-play.is-playing')),
      loading: Boolean(bar?.querySelector('.pb-play.is-loading')),
      sounding: on ? (on.currentSrc.includes('zeno.fm') ? 'relay' : on.currentSrc.startsWith('blob:') || on.currentSrc.includes('webvideocore') ? 'main' : on.currentSrc) : null,
      time: on?.currentTime ?? 0,
      window: !document.querySelector('.video-win').classList.contains('is-off'),
      offered: Boolean(bar?.querySelector('[aria-label="كبّر الصورة"], [aria-label="صغّر الصورة"]')),
    };
  });
  const until = async (test, ms) => {
    const from = Date.now();
    let s = await state();
    while (!test(s) && Date.now() - from < ms) { await page.waitForTimeout(200); s = await state(); }
    return { ...s, after: Date.now() - from };
  };
  const row = (name) => page.locator('.app-mobile .radio-row').filter({ has: page.locator('b', { hasText: new RegExp(`^${name}$`) }) });
  return { ctx, page, net, errors, state, until, row };
}

const CHANNEL = 'القرآن الكريم من القاهرة';
const STATION = 'إذاعة القرآن الكريم من القاهرة';
const sounding = (which) => (s) => s.playing && s.sounding === which && s.time > 0.3;
const brief = (s) => `${s.after ?? 0}ms playing=${s.playing} loading=${s.loading} source=${s.sounding} «${s.note}»`;

if (real) {
  const all = [...channels.radios, ...channels.channels.filter((c) => !channels.radios.some((r) => r.stream === c.stream))];
  for (const item of all) {
    const isRadio = channels.radios.includes(item);
    const h = await open('radio');
    const asked = [];
    h.page.on('request', (r) => { if (!r.url().startsWith(ORIGIN)) asked.push(r.url().slice(0, 70)); });
    const failed = [];
    h.page.on('requestfailed', (r) => failed.push(`${new URL(r.url()).host} ${r.failure()?.errorText}`));
    h.page.on('console', (m) => { if (/mixed content/i.test(m.text())) failed.push(m.text().slice(0, 160)); });
    await h.row(item.name).first().click();
    const s = await h.until((x) => (x.playing && x.time > 1) || /تعذّر/.test(x.note ?? ''), 30000);
    console.log(`${isRadio ? 'radio  ' : 'channel'} ${item.id} ${item.name}\n   ${s.playing && s.time > 1 ? 'PLAYS' : 'FAILS'} ${brief(s)}\n   asked ${[...new Set(asked.map((u) => u.split('?')[0]))].slice(0, 4).join(' , ')}${failed.length ? `\n   failed ${[...new Set(failed)].slice(0, 3).join(' ; ')}` : ''}`);
    await h.ctx.close();
  }
} else {
  for (const [label, name, tapped] of [['radio list', STATION, 'row'], ['channel list', CHANNEL, 'row']]) {
    // main dead: the relay plays, under the same name
    let h = await open('radio', { main: 'dead' });
    await h.row(name)[tapped === 'row' ? 'first' : 'last']().click();
    let s = await h.until(sounding('relay'), 9000);
    check(`${label}: main refused, the fallback plays`, sounding('relay')(s) && s.after <= 7000 && s.name === name && !s.window && !s.offered && h.net.asked.relay >= 1, `${brief(s)} name=${s.name} window=${s.window} offered=${s.offered}`);
    // and the official one is used again by itself once it answers
    h.net.main = 'works';
    const relayAsked = h.net.asked.relay;
    await h.page.locator('.player-bar [aria-label="إغلاق المشغّل"]').click();
    await h.row(name).first().click();
    s = await h.until(sounding('main'), 9000);
    check(`${label}: main back, it is the one used`, sounding('main')(s) && h.net.asked.relay === relayAsked, brief(s));
    check(`${label}: no page errors`, h.errors.length === 0, h.errors.slice(0, 2).join(' ; '));
    await h.ctx.close();

    h = await open('radio', { main: 'works' });
    await h.row(name).first().click();
    s = await h.until(sounding('main'), 9000);
    await h.page.waitForTimeout(7000);
    s = await h.state();
    check(`${label}: main works, the fallback is never asked for`, s.sounding === 'main' && h.net.asked.relay === 0, `relay requests ${h.net.asked.relay} ${brief(s)}`);
    await h.ctx.close();

    h = await open('radio', { main: 'dead', relay: 'dead' });
    await h.row(name).first().click();
    s = await h.until((x) => /تعذّر/.test(x.note ?? ''), 15000);
    check(`${label}: both fail, the error shows`, /تعذّر/.test(s.note ?? '') && !s.playing && !s.loading && h.net.asked.relay >= 1, `${brief(s)} relay requests ${h.net.asked.relay}`);
    await h.ctx.close();
  }

  let h = await open('radio', { main: 'hangs' });
  await h.row(STATION).click();
  let s = await h.until(sounding('relay'), 12000);
  check('main never answers: the fallback within about six seconds', sounding('relay')(s) && s.after <= 7500, brief(s));
  await h.ctx.close();

  h = await open('radio', { main: 'works' });
  await h.row(CHANNEL).click();
  await h.until(sounding('main'), 9000);
  await h.page.locator('.player-bar [aria-label="كبّر الصورة"]').click();
  const opened = (await h.state()).window;
  h.net.main = 'dead';
  // a drop while it sounds: the element says so, and it is rebuilt once first
  await h.page.evaluate(() => document.querySelector('video').dispatchEvent(new Event('error')));
  s = await h.until(sounding('relay'), 16000);
  check('main drops while sounding with the window open: fallback, window closed', opened && sounding('relay')(s) && !s.window && !s.offered, `${brief(s)} window=${s.window}`);
  await h.ctx.close();

  h = await open('radio', { main: 'hangs', refuse: true });
  await h.row(STATION).click();
  s = await h.until((x) => h.net.asked.relay > 0 && !x.loading, 12000);
  await h.page.waitForTimeout(1500);
  s = await h.state();
  check('a phone refuses the late play(): the play button, no spinner', !s.playing && !s.loading && !/تعذّر/.test(s.note ?? ''), brief(s));
  const mains = h.net.asked.main;
  await h.page.locator('.player-bar .pb-play').click();
  s = await h.until(sounding('relay'), 5000);
  check('one more tap starts the fallback directly', sounding('relay')(s) && h.net.asked.main === mains, `${brief(s)} main asked again ${h.net.asked.main - mains}`);
  await h.ctx.close();

  // recitation is as it was: it plays, it fails as before, and no relay is involved
  for (const main of ['works', 'dead']) {
    h = await open('listen', { main });
    await h.page.locator('.app-mobile .lis-cell').first().click();
    s = await h.until((x) => (main === 'works' ? x.playing && x.time > 0.3 : /تعذّر/.test(x.note ?? '')), 12000);
    check(`recitation, source ${main}`, (main === 'works' ? s.playing : /تعذّر/.test(s.note ?? '')) && h.net.asked.relay === 0, `${brief(s)} relay requests ${h.net.asked.relay}`);
    await h.ctx.close();
  }
}

await browser.close();
fs.rmSync(sound, { recursive: true, force: true });
if (!real) console.log(`${engine}: ${results.filter(Boolean).length} of ${results.length} passed`);
process.exitCode = results.every(Boolean) ? 0 : 1;
