'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { IconChevron } from './icons';
import { willReturnTo } from './shellScroll';
import { navState } from './shellNav';

/**
 * The phone's navigation bar: a large title in the page that hands over to a
 * small centred one in the bar once it has scrolled away. A screen reached
 * through «الأقسام» gets a way back to it; a tab's own screen gets none.
 */
export default function NavBar({
  title,
  barTitle,
  sub,
  back,
  up,
  icon,
  kicker,
  accessory,
}: {
  title: ReactNode;
  /** the short title in the bar, where the large one is a sentence */
  barTitle?: string;
  sub?: ReactNode;
  back?: boolean;
  /** a level inside the screen: back goes up to it instead of to «الأقسام».
      a level with its own address is a link, one without is a button */
  up?: ({ label: string; onUp: () => void; href?: undefined } | { label: string; href: string; onUp?: undefined }) | null;
  icon?: ReactNode;
  kicker?: ReactNode;
  accessory?: ReactNode;
}) {
  const bar = useRef<HTMLDivElement | null>(null);
  const large = useRef<HTMLElement | null>(null);
  const [at, setAt] = useState({ stuck: false, small: false });

  useEffect(() => {
    const on = () => {
      if (!bar.current || !large.current || !bar.current.offsetHeight) return;
      const heading = large.current.querySelector('h1') ?? large.current;
      // its height, not where it is now: the bar sticks at the very top
      const next = navState(window.scrollY, heading.getBoundingClientRect().bottom, bar.current.offsetHeight, !!bar.current.querySelector('.nav-up'));
      setAt((c) => (c.stuck === next.stuck && c.small === next.small ? c : next));
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <>
      <div ref={bar} className={`nav-bar${back ? '' : ' is-root'}${at.stuck ? ' is-stuck' : ''}${at.small ? ' is-small' : ''}`}>
        {up?.href ? (
          <Link href={up.href} scroll={false} className="nav-up" onClick={() => willReturnTo(up.href)}>
            <IconChevron className="nav-back-ico" />
            <span>{up.label}</span>
          </Link>
        ) : up ? (
          <button type="button" className="nav-up" onClick={up.onUp}>
            <IconChevron className="nav-back-ico" />
            <span>{up.label}</span>
          </button>
        ) : back ? (
          <Link href="/more" scroll={false} className="nav-up" onClick={() => willReturnTo('/more')}>
            <IconChevron className="nav-back-ico" />
            <span>الأقسام</span>
          </Link>
        ) : null}
        <span className="nav-small" aria-hidden="true">{barTitle ?? title}</span>
      </div>
      <header ref={large} className="nav-large">
        <div className="nav-large-text">
          {kicker}
          <h1 className={`mob-title${icon ? ' ram-title' : ''}`}>{icon}{title}</h1>
          {sub ? <p className="mob-sub">{sub}</p> : null}
        </div>
        {accessory}
      </header>
    </>
  );
}
