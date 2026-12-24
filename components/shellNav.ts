// the phone shell's decisions, free of React and the DOM so they can be tested

export const TAB_ROOTS = ['/', '/quran', '/listen', '/times', '/more'] as const;

export const isTabRoot = (path: string) => (TAB_ROOTS as readonly string[]).includes(path);

/** the tab a screen lives under: screens without one of their own are under «المزيد» */
export const tabOf = (path: string) => (isTabRoot(path) ? path : '/more');

/** what a tap on a tab does: the screen you are on goes to its top, any other is opened */
export const tabTap = (tab: string, path: string): 'top' | 'open' => (tab === path ? 'top' : 'open');

/** a sheet dragged this far, or flicked, is put away */
export function dragCloses(dy: number, ms: number, height: number) {
  if (dy <= 0) return false;
  return dy > Math.min(140, height * 0.3) || (dy > 40 && dy / Math.max(1, ms) > 0.6);
}

/** where each tab was left */
export function scrollMemory() {
  const at = new Map<string, number>();
  return {
    save: (path: string, y: number) => { if (isTabRoot(path)) at.set(path, Math.max(0, y)); },
    read: (path: string) => at.get(path) ?? 0,
  };
}
