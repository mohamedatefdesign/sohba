'use client';
// one dhikr at a time, and the counter under the thumb
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { ChapterData } from '@/lib/adhkarData';
import { textHash } from '@/lib/mine/schemas';
import { START, fitTo, needed, type Progress } from '@/lib/reader';
import { OWN_SOURCE_LINE, adhkarSourceLine } from '@/lib/shareImage';
import FavButton from './mine/FavButton';
import { PlayButton, useDhikrSound } from './AdhkarChapter';
import { arNum } from './Count';
import { IconCheck, IconChevron } from './icons';
import { count, go, restart, stay, undo, useReader } from './readerStore';
import ShareButton from './ShareButton';
import { EDGE, swipeTurn } from './shellNav';
import { willReturnTo } from './shellScroll';

// without JavaScript there is no counter: the chapter reads as a list
const NO_JS = '<style>.rd-card[hidden]{display:block}.rd-bar,.rd-head,.rd-seg{display:none}</style>';

/** `own` is a list the user wrote: marked as theirs, and it has no chapter to go back to */
export default function AdhkarReader({ slug, chapter, own }: { slug: string; chapter: ChapterData; own?: { back: () => void } }) {
  const state = useReader();
  const sound = useDhikrSound(chapter);
  const counts = chapter.items.map((it) => it.count);
  const total = counts.length;
  const p: Progress = fitTo(state?.saved.chapters[slug] ?? START, counts);
  const ended = p.at >= total;
  const item = ended ? null : chapter.items[p.at];
  const need = item ? needed(item.count) : 0;
  const left = need - (p.done[p.at] ?? 0);
  const finished = !ended && left <= 0;
  const all = counts.every((c, i) => p.done[i] >= needed(c));
  const some = p.done.some((n) => n > 0);
  const root = useRef<HTMLDivElement | null>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const shown = useRef(p.at);
  // only the copy on screen listens and scrolls
  const visible = () => Boolean(root.current?.getClientRects().length);

  // leaving the page calls the pending advance off
  useEffect(() => () => stay(), []);

  // a new dhikr is read from its first line
  useEffect(() => {
    if (shown.current === p.at) return;
    shown.current = p.at;
    if (!visible()) return;
    const top = root.current!.getBoundingClientRect().top;
    if (top >= 44) return;
    const box = root.current!.closest('.desk-b-main');
    if (box) box.scrollBy(0, top - 16);
    else window.scrollBy(0, top - 56);
  }, [p.at]);

  useEffect(() => {
    // right to left: the next one is to the left
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !visible()) return;
      if ((e.target as HTMLElement).closest?.('input, select, textarea, .player-bar, .reciter-menu, [role="dialog"]')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(slug, counts, p.at + 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(slug, counts, p.at - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const at = Math.min(p.at + 1, total);
  const progress = ended ? 1 : (p.at + (p.done[p.at] ?? 0) / need) / total;
  const where = `${arNum(at)} من ${arNum(total)}`;
  const words = own ? { done: 'خلصت القايمة', end: 'وصلت لآخر القايمة' } : { done: 'خلصت الباب', end: 'وصلت لآخر الباب' };

  return (
    <div
      className="rd"
      ref={root}
      onTouchStart={(e) => { from.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }}
      onTouchEnd={(e) => {
        const a = from.current;
        from.current = null;
        if (!a) return;
        const t = e.changedTouches[0];
        // the same direction as the mushaf
        const turn = swipeTurn(a, { x: t.clientX, y: t.clientY }, window.innerWidth, EDGE);
        if (turn) go(slug, counts, p.at + (turn === 'next' ? 1 : -1));
      }}
    >
      <noscript dangerouslySetInnerHTML={{ __html: NO_JS }} />

      <div className="rd-head">
        <span className="rd-line" role="progressbar" aria-label={own ? 'التقدّم في القايمة' : 'التقدّم في الباب'} aria-valuemin={0} aria-valuemax={total} aria-valuenow={ended ? total : p.at} aria-valuetext={where}>
          <i style={{ width: `${Math.round(progress * 100)}%` }} />
        </span>
        <span className="rd-where">{where}</span>
      </div>

      {chapter.items.map((it, i) => (
        <article className={`rd-card${own ? ' is-own' : ''}`} key={i} hidden={i !== p.at}>
          {own ? <small className="my-own">من كلامي</small> : null}
          <p className="rd-text" dir={own ? 'auto' : undefined}>{it.text}</p>
          <div className="my-card-foot">
            <span>{it.count ? <span className="adhkar-rep">× <bdi className="mock-num">{it.count}</bdi></span> : null}</span>
            {/* the user's own words are never put under the book's name */}
            <span className="card-acts">
              <ShareButton text={it.text} count={it.count} source={own ? OWN_SOURCE_LINE : adhkarSourceLine(chapter.name)} />
              {own ? null : <FavButton target={{ kind: 'dhikr', slug, i, h: textHash(it.text) }} label="الذكر" />}
            </span>
          </div>
        </article>
      ))}

      {ended ? (
        <section className="rd-card rd-end">
          <span className="rd-end-mark" aria-hidden="true"><IconCheck /></span>
          <h2>{all ? words.done : words.end}</h2>
          <div className="rd-end-acts">
            {own ? (
              <button type="button" className="rd-btn is-primary" onClick={own.back}>رجوع للقايمة</button>
            ) : (
              <Link href="/adhkar" className="rd-btn is-primary" onClick={() => willReturnTo('/adhkar')}>رجوع للأبواب</Link>
            )}
            <button type="button" className="rd-btn" onClick={() => restart(slug, counts)}>ابدأ من الأول</button>
          </div>
        </section>
      ) : null}

      <p className="rd-said" role="status" aria-live="polite">
        {!state ? '' : ended ? (all ? words.done : words.end) : finished ? 'خلص' : left < need ? `باقي ${arNum(left)}` : `الذكر ${where}، باقي ${arNum(left)}`}
      </p>

      <div className="rd-bar">
        {state?.pending === slug ? (
          <div className="rd-wait">
            <span>ننقل للي بعده…</span>
            <button type="button" onClick={stay}>خليك هنا</button>
          </div>
        ) : null}
        <div className="rd-keys">
          <button type="button" className="rd-key rd-prev" aria-label="الذكر اللي قبله" disabled={p.at === 0} onClick={() => go(slug, counts, p.at - 1)}>
            <IconChevron />
          </button>
          <button type="button" className="rd-key rd-undo" aria-label="رجّع آخر عدّة" disabled={!some} onClick={() => undo(slug, counts)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l5 5-5 5" /><path d="M20 11H9.5a5.5 5.5 0 0 0 0 11" transform="translate(0 -3)" /></svg>
          </button>
          <button type="button" className={`rd-count${finished ? ' is-done' : ''}`} disabled={ended} aria-label={finished ? 'اللي بعده' : !item || item.count ? 'عدّ' : 'تم'} onClick={() => count(slug, counts)}>
            {ended || finished ? <IconCheck /> : item?.count ? <span><b>{arNum(left)}</b><small>باقي</small></span> : <em>تم</em>}
          </button>
          <span className="rd-key rd-sound">
            {item?.audio ? <PlayButton on={sound.isOn(p.at)} onClick={() => sound.toggle(p.at)} /> : null}
          </span>
          <button type="button" className="rd-key rd-next" aria-label="الذكر اللي بعده" disabled={ended} onClick={() => go(slug, counts, p.at + 1)}>
            <IconChevron />
          </button>
        </div>
      </div>
    </div>
  );
}
