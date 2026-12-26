// the phone shell's decisions, free of React and the DOM so they can be tested

export const TAB_ROOTS = ['/', '/quran', '/listen', '/times', '/more'] as const;

/** the pathname as the tabs and the stylesheet spell it: no trailing slash */
export const routeOf = (pathname: string | null) => (pathname ?? '/').replace(/\/+$/, '') || '/';

export const isTabRoot = (path: string) => (TAB_ROOTS as readonly string[]).includes(path);

/** the screen a path belongs to: a chapter page is part of the adhkar screen, and
    a topic or a dua list is part of the topics screen */
export const sectionOf = (path: string) => {
  if (path.startsWith('/adhkar/')) return '/adhkar';
  return path.startsWith('/topics/') || path === '/quran-duas' || path === '/hadith-duas' ? '/topics' : path;
};

/** whose scroll position is kept: the tabs, and the chapter index under them */
export const isRemembered = (path: string) => isTabRoot(path) || ['/adhkar', '/topics', '/quran-duas'].includes(path);

/** the tab a screen lives under: screens without one of their own are under «المزيد» */
export const tabOf = (path: string) => (isTabRoot(path) ? path : '/more');

/** what a tap on a tab does: the screen you are on goes to its top, any other is opened */
export const tabTap = (tab: string, path: string): 'top' | 'open' => (tab === path ? 'top' : 'open');

/**
 * when the navigation bar shows its material and its small title: both once the
 * large title has gone under the bar. a bar that already holds a way back takes
 * its material as soon as the page moves, so nothing runs through that link
 */
export function navState(scrollY: number, titleBottom: number, barHeight: number, hasBack: boolean) {
  const small = scrollY > 4 && titleBottom <= barHeight + 2;
  return { stuck: small || (hasBack && scrollY > 4), small };
}

/** a sheet dragged this far, or flicked, is put away */
export function dragCloses(dy: number, ms: number, height: number) {
  if (dy <= 0) return false;
  return dy > Math.min(140, height * 0.3) || (dy > 40 && dy / Math.max(1, ms) > 0.6);
}

/** where each tab and the chapter index were left */
export function scrollMemory() {
  const at = new Map<string, number>();
  return {
    save: (path: string, y: number) => { if (isRemembered(path)) at.set(path, Math.max(0, y)); },
    read: (path: string) => at.get(path) ?? 0,
  };
}

/** the system's own back swipe starts at the very edge of the screen */
export const EDGE = 24;

type Point = { x: number; y: number };

/**
 * what a one-finger drag over the page asks for. a swipe to the right brings the
 * next page. `edge` is the strip at either side that is left to the system
 */
export function swipeTurn(from: Point, to: Point, width: number, edge = 0): 'next' | 'prev' | null {
  if (from.x < edge || from.x > width - edge) return null;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.6) return null;
  return dx > 0 ? 'next' : 'prev';
}

/** where each list was left on the way into it, newest last */
export function levelScroll() {
  const at: number[] = [];
  return {
    down: (y: number) => { at.push(Math.max(0, y)); },
    up: () => at.pop() ?? 0,
  };
}
