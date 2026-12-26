'use client';
// where the reader is, shared by the mushaf's two screens. both are mounted at
// once, so only the one on screen («active») saves anything or holds the screen
// awake
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { firstOn, pageOfAyah } from '@/lib/mushafNav';
import { useAwake } from '@/lib/mushafPrefs';
import { QURAN_PAGE_KEY, QURAN_POS_KEY, lastPlace, parsePos, saveAyah, savePage } from '@/lib/quranPos';
import { keepAwake } from '@/lib/wakeLock';

/** how long a page is open before it is the reader's place */
export const DWELL_MS = 2000;

export type Pos = { surah: number; ayah: number };

export function useReading(active: boolean) {
  const [pos, setPos] = useState<Pos | null>(null);
  const [current, setCurrent] = useState(1);
  const [page, setPage] = useState(1);
  /** an ayah shown with the mark for a visit: a search result, a bookmark */
  const [flag, setFlag] = useState<string | null>(null);
  const at = useRef(1);
  // true only for a page the reader, or the recitation, turned to. opening the
  // mushaf and visiting a place from elsewhere never move his own
  const read = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useLayoutEffect(() => {
    let posRaw: string | null = null;
    let pageRaw: string | null = null;
    try {
      posRaw = localStorage.getItem(QURAN_POS_KEY);
      pageRaw = localStorage.getItem(QURAN_PAGE_KEY);
    } catch {
      /* no storage: the first page */
    }
    const own = parsePos(posRaw);
    setPos(own);
    const last = lastPlace(posRaw, pageRaw);
    if (!last) return;
    const p = last.page ?? (last.kind === 'ayah' ? pageOfAyah(last.surah, last.ayah) : 1);
    at.current = p;
    setPage(p);
    setCurrent(last.kind === 'ayah' ? last.surah : firstOn(p).s);
  }, []);

  useEffect(() => {
    if (!active || !read.current) return;
    timer.current = setTimeout(() => savePage(localStorage, page, firstOn(page).s), DWELL_MS);
    return () => clearTimeout(timer.current);
  }, [page, active]);

  const go = (p: number, reading: boolean, mark: string | null) => {
    read.current = reading;
    at.current = p;
    setFlag(mark);
    setPage(p);
  };

  /** a turn by hand, by the countdown, or by following a recitation */
  const turn = (p: number) => {
    if (p !== at.current) go(p, true, null);
  };
  /** open a page from the tools; `reading` false leaves his own place where it is */
  const open = (p: number, mark: string | null, reading: boolean) => go(p, reading, mark);

  /** an ayah he tapped is his place at once */
  const keep = (surah: number, ayah: number) => {
    clearTimeout(timer.current);
    read.current = false;
    setFlag(null);
    setPos({ surah, ayah });
    saveAyah(localStorage, surah, ayah, pageOfAyah(surah, ayah));
  };

  const awake = useAwake();
  useEffect(() => {
    if (!active || !awake) return;
    return keepAwake();
  }, [active, awake]);

  return { pos, current, setCurrent, page, flag, turn, open, keep };
}
