// where each tab was left, kept for as long as the app is open
import { scrollMemory } from './shellNav';

export const memory = scrollMemory();
let pending: string | null = null;

/** ask the next screen to come back to where it was */
export const willReturnTo = (path: string) => { pending = path; };

/** called by the shell when the screen changes */
export function restoreScroll(path: string) {
  if (pending !== path) return undefined;
  const y = memory.read(path);
  let frame = 0;
  let tries = 0;
  // after the navigation's own jump to the top, and once the page is tall enough
  const step = () => {
    window.scrollTo(0, y);
    if (++tries < 30 && Math.abs(window.scrollY - y) > 1) frame = requestAnimationFrame(step);
    else pending = null;
  };
  frame = requestAnimationFrame(() => { frame = requestAnimationFrame(step); });
  return () => cancelAnimationFrame(frame);
}
