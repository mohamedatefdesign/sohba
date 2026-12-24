'use client';
import { useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';
import { LiveProvider } from './live';
import AdhanWatcher from './AdhanWatcher';

// the player sits in the root layout, above every page, so moving between
// screens never tears the stream down
export default function PlayerHost({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // while the player is up the page scrolls in its own box, so the browser's
  // scroll-to-top on navigation does not reach it: a new screen starts at its top
  useLayoutEffect(() => {
    const page = document.querySelector('.player-page');
    if (page) page.scrollTop = 0;
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <LiveProvider>
      <AdhanWatcher />
      {children}
    </LiveProvider>
  );
}
