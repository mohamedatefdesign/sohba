// where each tab was left, kept for as long as the app is open
import { BASE_PATH } from '@/lib/config';
import { routeOf, scrollMemory } from './shellNav';

export const memory = scrollMemory();
let pending: string | null = null;

/** ask the next screen to come back to where it was */
export const willReturnTo = (path: string) => { pending = path; };

// the browser's Back and Forward come back to the place too
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => { pending = routeOf(window.location.pathname.slice(BASE_PATH.length)); });
}

/** what scrolls: the page on a phone, the main column on a wide screen */
const desk = () => (window.matchMedia('(min-width: 1025px)').matches ? document.querySelector('.desk-b-main') : null);
export const scrolledTo = () => desk()?.scrollTop ?? window.scrollY;

/** called by the shell when the screen changes */
export function restoreScroll(path: string) {
  if (pending !== path) return undefined;
  const y = memory.read(path);
  let frame = 0;
  let tries = 0;
  let gone = false;
  const step = () => {
    if (gone) return;
    const box = desk();
    if (box) box.scrollTop = y;
    else window.scrollTo(0, y);
    // not tall enough yet: try again next frame
    if (++tries < 30 && Math.abs(scrolledTo() - y) > 1) frame = requestAnimationFrame(step);
    else pending = null;
  };
  // after the navigation's own jump to the top, which is made by the other
  // layout effects of this commit, and still before the screen is painted
  queueMicrotask(step);
  return () => {
    gone = true;
    cancelAnimationFrame(frame);
  };
}
