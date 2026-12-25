// «open this place in the mushaf». the mushaf opens wherever sohba.quran.pos
// says, and that key is the reader's own place: it is lent for the one visit and
// given back, so following a dua never moves where you were reading. the mushaf
// itself is not changed.
import { QURAN_POS_KEY } from './quranPos';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** write the place to visit; the function returned puts the reader's own back */
export function lendPos(store: Store, surah: number, ayah: number): () => void {
  const lent = JSON.stringify({ surah, ayah });
  try {
    const own = store.getItem(QURAN_POS_KEY);
    store.setItem(QURAN_POS_KEY, lent);
    return () => {
      try {
        // marked another ayah meanwhile: that one is theirs now
        if (store.getItem(QURAN_POS_KEY) !== lent) return;
        if (own === null) store.removeItem(QURAN_POS_KEY);
        else store.setItem(QURAN_POS_KEY, own);
      } catch {
        /* storage gone */
      }
    };
  } catch {
    return () => {};
  }
}

/** how long a visit may wait for the mushaf before the place is given back anyway */
export const VISIT_MS = 10_000;

// one visit at a time: a second click must not take the first one's lent place
// for the reader's own
let pending: (() => void) | null = null;

/** call right before following a link to the mushaf */
export function visitAyah(surah: number, ayah: number) {
  pending?.();
  let store: Store;
  try {
    store = window.localStorage;
  } catch {
    return;
  }
  const giveBack = lendPos(store, surah, ayah);
  let seen: MutationObserver | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const done = () => {
    if (pending !== done) return;
    pending = null;
    clearTimeout(timer);
    seen?.disconnect();
    giveBack();
  };
  pending = done;
  // the shell names the route on <body> after the new screen has mounted, which
  // is after the mushaf has read the place
  seen = new MutationObserver(done);
  seen.observe(document.body, { attributes: true, attributeFilter: ['data-route'] });
  // the navigation failed or was called off, or the page is going away
  timer = setTimeout(done, VISIT_MS);
  window.addEventListener('pagehide', done, { once: true });
}
