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

/** call right before following a link to the mushaf */
export function visitAyah(surah: number, ayah: number) {
  const giveBack = lendPos(window.localStorage, surah, ayah);
  // the shell names the route on <body> after the new screen has mounted, which
  // is after the mushaf has read the place
  const seen = new MutationObserver(() => {
    seen.disconnect();
    giveBack();
  });
  seen.observe(document.body, { attributes: true, attributeFilter: ['data-route'] });
  window.addEventListener('pagehide', giveBack, { once: true });
}
