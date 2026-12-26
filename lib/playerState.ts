// the player's state transitions, free of React and the DOM so they can be tested

export type Status = 'idle' | 'loading' | 'playing' | 'error';
export type Ayah = { s: number; a: number };

export const LOAD_TIMEOUT_MS = 25000;

/** the one stall timer: nothing sits on «جاري التحميل» forever, and it ends in a
 *  visible error, never a silent idle. a late 'playing' event still wins */
export function armLoadingTimeout(status: Status, setStatus: (f: (s: Status) => Status) => void) {
  if (status !== 'loading') return undefined;
  const t = setTimeout(() => setStatus((s) => (s === 'loading' ? 'error' : s)), LOAD_TIMEOUT_MS);
  return () => clearTimeout(t);
}

/* ---- a station with a second address ------------------------------------- */

/** how long the official stream has to make a sound before the relay is tried */
export const FALLBACK_AFTER_MS = 6000;

/** the same station on its second address: plain audio, and nothing behind it */
export function toFallback<T extends { stream: string; hls: boolean; fallback?: string }>(item: T): (T & { relay: true }) | null {
  return item.fallback ? { ...item, stream: item.fallback, hls: false, fallback: undefined, relay: true } : null;
}

/** what a failed stream means. with a second address, a stream that never
 *  sounded goes straight to it; otherwise it is rebuilt once, as before */
export function failAction(x: { hasFallback: boolean; heard: boolean; tries: number }): 'retry' | 'fallback' | 'error' {
  if (x.hasFallback) return x.heard && x.tries < 1 ? 'retry' : 'fallback';
  return x.tries < 1 ? 'retry' : 'error';
}

export function armFallbackTimeout(status: Status, hasFallback: boolean, go: () => void) {
  if (status !== 'loading' || !hasFallback) return undefined;
  const t = setTimeout(go, FALLBACK_AFTER_MS);
  return () => clearTimeout(t);
}

/** the status after play() was rejected; null when it was only cut short. a
 *  relay starts long after the tap, so a phone may refuse it: then the play
 *  button is shown, and the next tap starts it */
export function refusedStatus(name: string | undefined, relay: boolean): Status | null {
  if (name === 'AbortError') return null;
  return name === 'NotAllowedError' && relay ? 'idle' : 'error';
}

export type Ended = 'ignore' | 'dhikr-done' | 'page-gate' | 'next-surah' | 'surah-done' | 'next-ayah' | 'stop';

/** what the audio element's 'ended' means right now */
export function endedAction(x: {
  kind: string | undefined;
  recit: { ayah: number; total: number; mode?: 'surah' | 'ayah' } | null;
  wantPlay: boolean;
  gated: boolean;
  autoNext: boolean;
  hasNextSurah: boolean;
}): Ended {
  // a dhikr has no recitation behind it, so it is asked about first
  if (x.kind === 'ذكر') return 'dhikr-done';
  if (!x.wantPlay) return 'ignore';
  const r = x.recit;
  if (!r) return 'stop';
  if (r.mode !== 'surah') return 'stop';
  if (x.gated) return 'page-gate';
  const next = x.autoNext && x.hasNextSurah;
  if (r.ayah === 0) return next ? 'next-surah' : 'surah-done';
  if (r.ayah >= r.total) return next ? 'next-surah' : 'stop';
  return 'next-ayah';
}

export type Tap = 'pause-page' | 'resume-page' | 'replay-page' | 'pause' | 'reload' | 'start' | 'none';

/** what the play button does */
export function tapAction(x: {
  status: Status;
  /** a page is scheduled on the Web Audio clock right now */
  pageLive: boolean;
  /** a page that ended or stopped at a failed ayah can be picked up again */
  pageKept: boolean;
  hasStream: boolean;
}): Tap {
  if (x.status === 'error' && x.pageKept) return 'replay-page';
  if (x.pageLive) return x.status === 'playing' || x.status === 'loading' ? 'pause-page' : 'resume-page';
  if (x.pageKept) return 'replay-page';
  if (x.status === 'playing') return 'pause';
  if (!x.hasStream) return 'none';
  return x.status === 'error' ? 'reload' : 'start';
}

/** every ayah on a mushaf page, in reading order, across surahs */
export function ayahsOfPage(index: Record<string, number>, page: number): Ayah[] {
  return Object.keys(index)
    .filter((k) => index[k] === page)
    .map((k) => {
      const [s, a] = k.split(':').map(Number);
      return { s, a };
    })
    .sort((x, y) => x.s - y.s || x.a - y.a);
}
