'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

// a continuous vertical ticker: the items travel from bottom to top at a steady
// speed, like a news ticker — no per-item hold, no rotation
export type TickerItem = { id: string; text: string; source: string; quote?: boolean };

const SECONDS_PER_ITEM = 7; // how long one item takes to cross the window

export default function HadithTicker({ items, variant }: { items: TickerItem[]; variant: 'desk' | 'mobile' }) {
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  const seconds = Math.max(20, items.length * SECONDS_PER_ITEM);
  const list = reduced ? items : [...items, ...items];

  const head = (
    <>
      <h2>من السنة</h2>
      <Link className="mock-more" href="/hadith">المزيد</Link>
    </>
  );

  return (
    <article
      className={`${variant === 'desk' ? 'desk-hadith-card' : 'mock-hadith'} ticker-card${paused ? ' is-paused' : ''}`}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onClick={(e) => {
        // a phone has no hover: a tap stops it where it is, another tap carries on
        if ((e.target as HTMLElement).closest('a')) return;
        setPaused((p) => !p);
      }}
    >
      <div className={variant === 'desk' ? 'desk-hadith-head' : 'mock-hadith-head'}>{head}</div>
      <div className="ticker">
        <div className="ticker-viewport">
          <div
            className={`ticker-track${reduced ? ' is-static' : ''}`}
            style={reduced ? undefined : { animationDuration: `${seconds}s` }}
          >
            {list.map((h, i) => (
              <div className="ticker-item" key={`${h.id}-${i}`} aria-hidden={i >= items.length ? true : undefined}>
                <p className="desk-hadith-text">{h.quote === false ? h.text : `«${h.text}»`}</p>
                <span className="desk-hadith-src">{h.source}</span>
              </div>
            ))}
          </div>
        </div>
        <span className="ticker-fade-top" aria-hidden="true" />
        <span className="ticker-fade-bottom" aria-hidden="true" />
      </div>
    </article>
  );
}
