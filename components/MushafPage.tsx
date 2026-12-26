'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LoadFail } from './skel';
import { addFont, fetchPage, keepSuccess, type Line, type PageData } from '@/lib/mushafSource';
import pageIndex from '@/data/mushaf-pages.json';
import { useLive } from './live';
import { IconPause, IconPlay } from './icons';
import { pressKey } from './pressKey';
import { fitPage } from './pageFit';
import { EDGE, dragAxis, dragEnd, dragStarts } from './shellNav';
import { DIM_ALPHA, useDim } from '@/lib/mushafPrefs';
import PageColourButton from './PageColour';

// the real Madani mushaf: 604 pages, 15 lines each. the page layout and the
// per-page glyph fonts come from the King Fahd Complex edition that quran.com
// publishes; the page json is the precomputed layout of that same edition
const IDX = pageIndex as { surah: Record<string, number>; ayah: Record<string, number> };
export const pageOfSurah = (n: number) => IDX.surah[String(n)] ?? 1;
export const pageOfAyah = (s: number, a: number) => IDX.ayah[`${s}:${a}`] ?? 1;
export const TOTAL_PAGES = 604;

// the ayah that closes each page, so playback can tell when a page is done
export const lastAyahOfPage: Record<number, { s: number; a: number }> = {};
export const firstAyahOfPage: Record<number, { s: number; a: number }> = {};
for (const k of Object.keys(IDX.ayah)) {
  const [s, a] = k.split(':').map(Number);
  const pg = IDX.ayah[k];
  if (!firstAyahOfPage[pg]) firstAyahOfPage[pg] = { s, a };
  lastAyahOfPage[pg] = { s, a };
}

const fontSrc = (p: number) => `https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p${p}.woff2`;
const fontFam = (p: number) => `qpc2-p${p}`;
const BSML = 'sohba-bsml';

// only good results are kept: a page or font that failed is asked for again
const pages = keepSuccess<PageData>((p) => {
  const f = firstAyahOfPage[p];
  const l = lastAyahOfPage[p];
  return fetchPage(p, { first: `${f.s}:${f.a}`, last: `${l.s}:${l.a}` });
});
const fonts = keepSuccess<void>((p) => addFont(fontFam(p), fontSrc(p), 'woff2'));

// the basmala font is the app's own file, at a hashed url only the stylesheet
// knows. it is loaded as a face of our own so that a failed load can be retried
function bsmlUrl() {
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRule[] = [];
    try { rules = Array.from(sheet.cssRules); } catch { continue; }
    for (const r of rules) {
      if (!(r instanceof CSSFontFaceRule) || !r.style.getPropertyValue('font-family').includes('QPC2 BSML')) continue;
      const url = /url\(["']?([^"')]+)/.exec(r.style.getPropertyValue('src'))?.[1];
      if (url) return new URL(url, sheet.href ?? window.location.href).href;
    }
  }
  throw new Error('basmala font rule not found');
}
const basmalaFont = keepSuccess<void>(async () => addFont(BSML, bsmlUrl(), 'truetype'));

// a page is handed to the screen only with every font it needs: glyph codes in
// any other font are other words
async function loadSheet(p: number) {
  const [d] = await Promise.all([pages.get(p), fonts.get(p)]);
  if (d.lines.some((l) => l.type === 'basmala')) await basmalaFont.get(0);
  return d;
}

// the turn replaces the sheet, so what a swipe must silence is kept outside it
let swipedAt = 0;

const arabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

// every line of a page is justified to the same width: the glyph advances of
// the page font add up to 16em to within a hair (measured across pages, the
// widest line came out at 16.001em), and a line box is 1.644em tall
const LINE_EM = 16.03;
const PITCH = 1.644;
// the leading opens up to fill the frame, but only this far: past it the page
// stops reading as a mushaf page and starts looking like loose lines
const PITCH_MAX = 2.2;
const PAD = 0.95;
// the sheet's own top and bottom padding, kept in step with app.css (.pg-sheet)
const VPAD = 14;
const LINES = 15;
// the page fills the frame instead of sitting inside it, so it carries no side
// margin of its own; the wrap around it holds the gutter off the screen edge
const GUT = 0;
// the frame traced from the Madinah mushaf: its text area is 73% of the page
// width and the band is 13.52% on every side (the asset's own slot, 9.3382 of
// 69.084 in its viewBox). the type is fitted inside that, not inside the sheet
const BAND = 0.1352;

type Part = { text: string; mark?: boolean };
type Run = { key: string; surah: number; ayah: number; parts: Part[] };

function runsOf(line: Line): Run[] {
  const runs: Run[] = [];
  for (const w of line.words || []) {
    const [s, a] = w.location.split(':');
    const key = `${s}:${a}`;
    const g = w.qpcV2 || '';
    const plain = (w.word || '').trim();
    let parts: Part[];
    if (/^[٠-٩]+$/.test(plain)) {
      // the ayah marker standing on its own
      parts = [{ text: g, mark: true }];
    } else if (g.includes(' ') && /[٠-٩]$/.test(plain)) {
      // the marker merged into the last word of the ayah
      const cut = g.lastIndexOf(' ');
      parts = [{ text: g.slice(0, cut + 1) }, { text: g.slice(cut + 1), mark: true }];
    } else {
      parts = [{ text: g }];
    }
    const last = runs[runs.length - 1];
    if (last && last.key === key) last.parts.push(...parts);
    else runs.push({ key, surah: Number(s), ayah: Number(a), parts });
  }
  return runs;
}

function Sheet({
  page,
  pos,
  onAyah,
  phone,
  near,
  flag,
  marked,
}: {
  page: PageData;
  /** a neighbour waiting beside the page, for the turn that follows the finger */
  near?: 'next' | 'prev';
  /** an ayah shown with the mark for a visit */
  flag?: string | null;
  /** the page holds a bookmark */
  marked?: boolean;
  /** the phone sizes the page from the free box; the controls are outside it */
  phone?: boolean;
  pos: { surah: number; ayah: number } | null;
  onAyah: (s: number, a: number) => void;
}) {
  const dim = useDim();
  const { recit, playing, togglePlay } = useLive();
  const stageRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  // foot: the room the page row and the player keep at the bottom of the screen.
  // the paper runs to the bottom edge, the text stops above them
  const [box, setBox] = useState({ w: 0, h: 0, foot: 0 });
  // how wide this page's column really is, in em: the widest line of the page
  // measured after it renders. pages are not all the same width (some run a few
  // percent wider), so the size follows the page rather than a guess, and no
  // letter is ever left outside the column
  const [col, setCol] = useState({ p: 0, em: 0 });
  // the foot is whatever the page row and the player take at the bottom of the
  // screen: the paper runs under them, the text stops above them
  const fit = () => {
    const el = stageRef.current;
    if (!el) return;
    if (phone) {
      // nothing sits over the phone's stage: its own inner box is all there is
      const cs = getComputedStyle(el);
      const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const h = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      setBox((b) => (b.w === w && b.h === h ? b : { w, h, foot: 0 }));
      return;
    }
    const box = el.getBoundingClientRect();
    const bottom = box.bottom;
    const mid = box.top + box.height / 2;
    let foot = 0;
    for (const sel of ['.pg-bar', '.player-bar']) {
      const b = document.querySelector(sel);
      if (!b) continue;
      const r = b.getBoundingClientRect();
      // only what sits at the foot counts: in full screen the player rides at
      // the head, and reading it as a foot collapsed the page to 8px type
      if (r.height > 0 && r.top > mid) foot = Math.max(foot, bottom - r.top);
    }
    setBox({ w: el.clientWidth, h: el.clientHeight, foot: foot > 0 ? foot + 4 : 0 });
  };

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // the player coming or going changes the foot, and the stage keeps its height
  useLayoutEffect(() => { fit(); }, [playing]);

  // the frame keeps one size from page to page: the column is never narrower
  // than the standard page, so a short page does not blow its type up
  const pageEm = col.p === page.page && col.em > 0 ? col.em : LINE_EM;
  const em = Math.max(LINE_EM, pageEm);
  // the width is the hard limit: the column is the page's own, so a glyph may
  // never leave it. the height is filled with what the width allows, and the
  // leftover is the page's own margin
  // the paper keeps the size it had before the frame existed: the frame is drawn
  // inside it, and only the type is fitted into the frame's window. growing the
  // sheet to make room for the band would make the page bigger than it was
  const heads = page.lines.filter((l) => l.type === 'surah-header').length;
  const byW0 = box.w ? (box.w - GUT * 2) / em : 0;
  const byH0 = box.h ? (box.h - box.foot - VPAD) / (LINES * PITCH) : 0;
  const fs0 = byW0 && byH0 ? Math.max(8, Math.min(byW0, byH0)) : 0;
  const textW0 = fs0 * em;
  const textH0 = fs0 * LINES * PITCH + heads * (0.24 * fs0 + 2);
  const sheetW = box.w ? Math.min(box.w, textW0) : textW0;
  const sheetH = box.h ? (box.foot > 0 ? box.h : Math.min(box.h, textH0)) : textH0;
  // the band is the asset's own 9.3382 of 69.0843, so it follows the sheet width
  const band = sheetW * BAND;
  const mob = phone ? fitPage(box.w, box.h, em) : null;
  const innerW = sheetW - 2 * band;
  const innerH = sheetH - 2 * band - box.foot - VPAD;
  const byW = innerW / em;
  const byH = innerH / (LINES * PITCH);
  const fs = mob ? mob.fs : phone ? 0 : byW && byH ? Math.max(7, Math.min(byW, byH)) : 0;
  // the leading takes the height the frame has: the glyphs are set by the width,
  // and the space between the lines closes what is left, up to the cap. every
  // page gets the same leading for the same frame, so turning a page is not a
  // change of spacing
  const headExtra = heads * (0.24 * fs + 2);
  const pitch = mob ? mob.pitch : fs ? Math.min(PITCH_MAX, Math.max(PITCH, (innerH - headExtra) / (LINES * fs))) : PITCH;

  useLayoutEffect(() => {
    const sh = sheetRef.current;
    if (!sh || !fs) return;
    const rng = document.createRange();
    let widest = 0;
    sh.querySelectorAll('.pg-line').forEach((l) => {
      rng.selectNodeContents(l);
      const w = rng.getBoundingClientRect().width;
      if (w > widest) widest = w;
    });
    if (!widest) return;
    const next = Math.min(18, Math.max(8, widest / fs));
    if (Math.abs(next - (col.p === page.page ? col.em : 0)) > 0.01) setCol({ p: page.page, em: next });
  }, [fs, page.page, col]);

  // a page that becomes the neighbour, or stops being one, starts at its head
  useEffect(() => {
    if (stageRef.current) stageRef.current.scrollTop = 0;
  }, [page.page, near]);

  const sounding = recit && recit.ayah > 0 ? `${recit.surah}:${recit.ayah}` : null;
  const here = pos ? `${pos.surah}:${pos.ayah}` : null;
  const fam = fontFam(page.page);
  const short = page.lines.length < LINES;

  return (
    <div
      className={near ? 'pg-stage pg-near' : 'pg-stage'}
      ref={stageRef}
      data-turn={near ?? 'cur'}
      inert={near ? true : undefined}
    >
      {fs > 0 ? (
        <div
          ref={sheetRef}
          className={`pg-sheet${short ? ' is-short' : ''}${dim ? ' is-dim' : ''}`}
          data-page={page.page}
          style={{ ['--pg-dim' as string]: DIM_ALPHA[dim], ...(mob
            // the phone's sheet grows with its lines, so no line can be cut off
            ? { width: mob.width, minHeight: mob.height, fontSize: fs, lineHeight: `${fs * pitch}px`, ['--pg-band' as string]: `${mob.band}px` }
            : { width: sheetW, height: sheetH, fontSize: fs, lineHeight: `${fs * pitch}px`, ['--pg-band' as string]: `${band}px` }) }}
        >
          {/* the frame is the printed page's own border, drawn from the traced
              asset: four corners and four repeating edges */}
          <div className="pg-frame" aria-hidden="true">
            <i className="pg-f-tl" /><i className="pg-f-tr" /><i className="pg-f-bl" /><i className="pg-f-br" />
            <i className="pg-f-t" /><i className="pg-f-b" /><i className="pg-f-l" /><i className="pg-f-r" />
          </div>
          <span className="pg-num" aria-hidden="true">{arabicDigits(page.page)}</span>
          {marked ? <><i className="pg-ribbon" aria-hidden="true" /><span className="sr-only">صفحة معلّمة</span></> : null}
          {page.lines.map((ln, i) => {
            if (ln.type === 'surah-header') {
              return (
                <div className="pg-surah" key={i}>
                  <span>{ln.text}</span>
                </div>
              );
            }
            if (ln.type === 'basmala') {
              return (
                <div className="pg-line pg-basmala-line" key={i} style={{ fontFamily: BSML }}>
                  {ln.qpcV2}
                </div>
              );
            }
            return (
              <div className="pg-line" key={i} style={{ fontFamily: fam }}>
                {runsOf(ln).map((r) => {
                  const isHere = here === r.key || flag === r.key;
                  const isOn = sounding === r.key;
                  return (
                    <span
                      key={r.key}
                      className={`pg-ayah${isHere ? ' is-here' : ''}${isOn ? ' is-sounding' : ''}`}
                      onClick={() => onAyah(r.surah, r.ayah)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={pressKey}
                    >
                      {r.parts.map((p, j) =>
                        p.mark ? (
                          <span className="pg-mark" key={j}>
                            <span className="pg-mark-g">{p.text}</span>
                            {isOn ? (
                              <button
                                type="button"
                                className="pg-badge"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  togglePlay();
                                }}
                                aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
                              >
                                {playing ? <IconPause /> : <IconPlay />}
                              </button>
                            ) : null}
                          </span>
                        ) : (
                          <span key={j}>{p.text}</span>
                        ),
                      )}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export default function MushafPageView({
  page,
  pos,
  onPage,
  onAyah,
  onSurah,
  onPlayPage,
  fs,
  onFs,
  phone,
  flag,
  marked,
  onTools,
}: {
  flag?: string | null;
  /** pages that hold a bookmark */
  marked?: Set<number>;
  /** the page number opens the mushaf's tools */
  onTools?: () => void;
  page: number;
  /** phone: only the page; the screen draws its own controls */
  phone?: boolean;
  pos: { surah: number; ayah: number } | null;
  onPage: (p: number) => void;
  onAyah: (s: number, a: number) => void;
  onSurah?: (n: number) => void;
  /** the page row carries the start; the bar carries the control once it plays */
  onPlayPage?: () => void;
  /** reading mode: the page fills the screen and only the page row stays */
  fs?: boolean;
  onFs?: () => void;
}) {
  // the pages in hand, by number: one page's data or failure is never shown
  // under another's number
  const [ready, setReady] = useState<Record<number, PageData>>({});
  const [failed, setFailed] = useState(0);
  const [nonce, setNonce] = useState(0);
  const data = ready[page];
  const dim = useDim();
  const swipe = !!phone || !!fs;

  useEffect(() => {
    let alive = true;
    setFailed(0);
    // only the page and the two beside it are held on to
    const hold = (d: PageData) => setReady((r) => {
      if (r[d.page] === d) return r;
      const kept: Record<number, PageData> = { [d.page]: d };
      for (const p of [page - 1, page, page + 1]) if (r[p]) kept[p] = r[p];
      return kept;
    });
    loadSheet(page).then(
      (d) => {
        // a late fetch must never speak for a page the reader has left
        if (!alive) return;
        hold(d);
        const head = d.lines.find((l) => l.type === 'surah-header');
        if (head?.surah) onSurah?.(Number(head.surah));
      },
      () => {
        if (alive) setFailed(page);
      },
    );
    // the next page is worth having before it is asked for, and the one behind
    // when the finger can pull it
    for (const p of swipe ? [page + 1, page - 1] : [page + 1]) {
      if (p >= 1 && p <= TOTAL_PAGES) void loadSheet(p).then((d) => { if (alive) hold(d); }, () => {});
    }
    return () => {
      alive = false;
    };
  }, [page, nonce, swipe]);

  /* ---- the turn that follows the finger: transforms only ---------------- */
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; axis: 'x' | null; dx: number; trail: [number, number][] } | null>(null);
  const settling = useRef<ReturnType<typeof setTimeout>>(undefined);
  const busy = useRef(false);

  const rest = () => {
    clearTimeout(settling.current);
    busy.current = false;
    drag.current = null;
    const w = wrap.current;
    if (!w) return;
    w.classList.remove('is-turning', 'is-settling');
    w.querySelectorAll<HTMLElement>('[data-turn]').forEach((e) => { e.style.transform = ''; });
  };
  // the new page is in place in the same frame the old transforms go
  useLayoutEffect(() => { rest(); }, [page, swipe]);
  useEffect(() => () => clearTimeout(settling.current), []);

  const slide = (dx: number) => {
    const w = wrap.current!;
    const width = w.clientWidth;
    w.querySelectorAll<HTMLElement>('[data-turn]').forEach((e) => {
      const side = e.dataset.turn === 'next' ? -width : e.dataset.turn === 'prev' ? width : 0;
      e.style.transform = `translate3d(${side + dx}px, 0, 0)`;
    });
  };
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const touchStart = (e: React.TouchEvent) => {
    // a second finger is a pinch, not a turn
    if (busy.current) return;
    if (drag.current || e.touches.length > 1) { rest(); return; }
    if (!swipe || !(e.target as HTMLElement).closest('.pg-stage')) return;
    // a zoomed page is being moved around
    if (phone && (window.visualViewport?.scale ?? 1) > 1.01) return;
    const t = e.touches[0];
    if (!dragStarts(t.clientX, window.innerWidth, phone ? EDGE : 0)) return;
    drag.current = { x: t.clientX, y: t.clientY, axis: null, dx: 0, trail: [[e.timeStamp, t.clientX]] };
    // the neighbours are drawn now, off to the sides, before the first move
    if (!still()) { wrap.current!.classList.add('is-turning'); slide(0); }
  };

  const touchMove = (e: React.TouchEvent) => {
    const d = drag.current;
    if (!d || busy.current) return;
    if (e.touches.length > 1) { rest(); return; }
    const t = e.touches[0];
    if (!d.axis) {
      const axis = dragAxis(t.clientX - d.x, t.clientY - d.y);
      if (!axis) return;
      if (axis === 'y') { rest(); return; }
      d.axis = axis;
    }
    d.dx = t.clientX - d.x;
    d.trail.push([e.timeStamp, t.clientX]);
    while (d.trail.length > 2 && e.timeStamp - d.trail[0][0] > 100) d.trail.shift();
    // past the first and the last page there is nothing to pull: it only gives a little
    const none = (page >= TOTAL_PAGES && d.dx > 0) || (page <= 1 && d.dx < 0);
    if (!still()) slide(none ? d.dx * 0.2 : d.dx);
  };

  const touchEnd = (e: React.TouchEvent) => {
    const d = drag.current;
    if (busy.current) return;
    if (!d || !d.axis) { rest(); return; }
    drag.current = null;
    swipedAt = Date.now();
    const [t0, x0] = d.trail[0];
    const x1 = e.changedTouches[0].clientX;
    const vx = (x1 - x0) / Math.max(16, e.timeStamp - t0);
    const width = wrap.current!.clientWidth;
    const turn = dragEnd(x1 - d.x, vx, width);
    const to = turn === 'next' ? page + 1 : turn === 'prev' ? page - 1 : 0;
    const there = to >= 1 && to <= TOTAL_PAGES;
    if (still()) {
      rest();
      if (there) onPage(to);
      return;
    }
    busy.current = true;
    wrap.current!.classList.add('is-settling');
    slide(there ? (turn === 'next' ? width : -width) : 0);
    settling.current = setTimeout(() => {
      if (!there) rest();
      else onPage(to);
    }, 230);
  };

  const sheets = [page, ...(swipe ? [page + 1, page - 1] : [])]
    .filter((p) => ready[p])
    .map((p) => (
      <Sheet
        key={p}
        page={ready[p]}
        near={p === page ? undefined : p > page ? 'next' : 'prev'}
        pos={pos}
        flag={p === page ? flag : null}
        marked={marked?.has(p)}
        onAyah={onAyah}
        phone={phone}
      />
    ));

  return (
    <>
      <div
        className={`pg-wrap${swipe ? ' has-turn' : ''}${dim ? ' is-dim' : ''}`}
        style={dim ? { ['--pg-dim' as string]: DIM_ALPHA[dim] } : undefined}
        ref={wrap}
        onTouchStart={touchStart}
        onTouchMove={touchMove}
        onTouchEnd={touchEnd}
        onTouchCancel={rest}
        // the click a swipe may leave behind must not play the ayah under it
        onClickCapture={(e) => { if (Date.now() - swipedAt < 400) { e.stopPropagation(); e.preventDefault(); } }}
      >
        {data ? null : failed === page ? (
          <div className="pg-stage" role="alert">
            <LoadFail onRetry={() => setNonce((n) => n + 1)} note="صفحة المصحف ما وصلتش" />
          </div>
        ) : (
          <div className="pg-stage pg-loading" role="status" aria-live="polite">
            <span className="sr-only">بنجهّز الصفحة</span>
          </div>
        )}
        {sheets}
        {phone ? null : <>
        <div className="pg-bar">
          <button type="button" className="pg-nav" onClick={() => onPage(Math.max(1, page - 1))} disabled={page <= 1} aria-label="الصفحة السابقة">
            ‹
          </button>
          <button type="button" className="pg-count" onClick={onTools} aria-haspopup="dialog" title="أدوات المصحف">
            صفحة <bdi className="mock-num">{arabicDigits(page)}</bdi> من <bdi className="mock-num">٦٠٤</bdi>
            <span className="mx-caret" aria-hidden="true" />
            <span className="sr-only">أدوات المصحف</span>
          </button>
          {onPlayPage && (
            /* the small icon sat one thumb-width from the arrows and a tap that
               landed a few pixels off turned the page instead of playing, so the
               control says what it does and stands clear of its neighbours */
            <button type="button" className="pg-nav pg-play" onClick={onPlayPage} aria-label="اسمع هذه الصفحة">
              <IconPlay />
              <span>اسمع الصفحة</span>
            </button>
          )}
          <button
            type="button"
            className="pg-nav"
            onClick={() => onPage(Math.min(TOTAL_PAGES, page + 1))}
            disabled={page >= TOTAL_PAGES}
            aria-label="الصفحة التالية"
          >
            ›
          </button>
          {onFs && (
            <button
              type="button"
              className={`pg-nav pg-fs${fs ? ' is-on' : ''}`}
              onClick={onFs}
              aria-pressed={fs}
              aria-label={fs ? 'خروج من ملء الشاشة' : 'المصحف في ملء الشاشة'}
              title={fs ? 'خروج من ملء الشاشة' : 'ملء الشاشة'}
            >
              {fs ? '⤡' : '⤢'}
            </button>
          )}
          <PageColourButton className="pg-nav" />
        </div>
        <p className="pg-credit">
          تخطيط الصفحات وخطوطها: مجمع الملك فهد لطباعة المصحف الشريف · المصدر: quran.com
        </p>
        </>}
      </div>
    </>
  );
}
