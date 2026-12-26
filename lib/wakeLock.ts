// keeps the screen on while the page is visible. free of React so it can be
// tested: a lock is asked for when visible, asked for again on return, and
// released when the caller leaves

type Lock = { release: () => Promise<void>; released?: boolean };
type Nav = { wakeLock?: { request: (type: 'screen') => Promise<Lock> } };
type Doc = {
  visibilityState: string;
  addEventListener: (t: 'visibilitychange', fn: () => void) => void;
  removeEventListener: (t: 'visibilitychange', fn: () => void) => void;
};

export const canKeepAwake = () => typeof navigator !== 'undefined' && !!(navigator as Nav).wakeLock?.request;

/** returns the way to stop */
export function keepAwake(nav: Nav = navigator as Nav, doc: Doc = document): () => void {
  if (!nav.wakeLock?.request) return () => {};
  let lock: Lock | null = null;
  let asking = false;
  let stopped = false;
  const drop = (l: Lock | null) => void l?.release().catch(() => {});
  const ask = async () => {
    if (stopped || asking || doc.visibilityState !== 'visible' || (lock && !lock.released)) return;
    asking = true;
    try {
      const got = await nav.wakeLock!.request('screen');
      if (stopped) drop(got);
      else lock = got;
    } catch {
      /* refused (battery saver): the screen sleeps as it always did */
    } finally {
      asking = false;
    }
  };
  const onChange = () => void ask();
  doc.addEventListener('visibilitychange', onChange);
  void ask();
  return () => {
    stopped = true;
    doc.removeEventListener('visibilitychange', onChange);
    drop(lock);
    lock = null;
  };
}
