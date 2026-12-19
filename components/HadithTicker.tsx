'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const HOLD = 7500; // how long each hadith stays on screen
const SLIDE = 900; // how long the move takes

export type Hadith = { number: number; text: string; source: string };

export default function HadithTicker({ items, variant }: { items: Hadith[]; variant: 'desk' | 'mobile' }) {
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduced(mq.matches);
    apply();
    setReady(true);
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  const loop = items.length > 1 && !reduced;
  const list = loop ? [...items, items[0]] : items;

  useEffect(() => {
    if (!loop || paused) return;
    const t = setTimeout(() => {
      setAnimate(true);
      setIndex((i) => i + 1);
    }, HOLD);
    return () => clearTimeout(t);
  }, [index, loop, paused]);

  useEffect(() => {
    if (!loop || index !== items.length) return;
    const t = setTimeout(() => {
      setAnimate(false);
      setIndex(0);
    }, SLIDE + 40);
    return () => clearTimeout(t);
  }, [index, items.length, loop]);

  const head = (
    <>
      <h2>من السنة</h2>
      <Link className="mock-more" href="/friday">المزيد</Link>
    </>
  );

  return (
    <article
      className={`${variant === 'desk' ? 'desk-hadith-card' : 'mock-hadith'} ticker-card${paused ? ' is-paused' : ''}`}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className={variant === 'desk' ? 'desk-hadith-head' : 'mock-hadith-head'}>{head}</div>
      <div className="ticker">
        <div className="ticker-viewport">
          <div
            className="ticker-track"
            style={{
              transform: `translateY(-${index * 100}%)`,
              transition: animate && ready ? `transform ${SLIDE}ms cubic-bezier(0.4, 0, 0.2, 1)` : 'none',
            }}
          >
            {list.map((h, i) => (
              <div className="ticker-item" key={`${h.number}-${i}`}>
                <p className="desk-hadith-text">«{h.text}»</p>
                <span className="desk-hadith-src">{h.source}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
