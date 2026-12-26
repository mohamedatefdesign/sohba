'use client';
// the record as the home card and the page both read and tick it
import { useState } from 'react';
import { TRACKING, setDone, type Task, type Tracking } from '@/lib/mine/schemas';
import { save, useCollection } from '@/lib/mine/use';
import { wirdDone } from '@/lib/mine/wirdDone';
import { usePlace } from '@/lib/place';
import { getDay } from '@/lib/prayer';
import { placeNow } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import { useWird } from '@/lib/wird';
import { failure } from './common';

/** where a tick the app made came from */
export const sourceOf = (id: string) => (id === 'wird' ? 'من صفحة الورد' : 'من باب الأذكار');

/** the times of a day on the place's calendar */
export function timesOf(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return getDay(new Date(y, m - 1, d, 12));
}

export function useWorship() {
  const now = useNow();
  const { tz } = usePlace();
  const tracking = useCollection(TRACKING);
  const wird = useWird();
  const [error, setError] = useState('');
  // the place's calendar, read on every tick of the clock: an open page passes midnight
  const today = now ? placeNow(now, tz).dateKey : null;

  const apply = (fn: (t: Tracking) => Tracking) => {
    const done = save(TRACKING, fn);
    setError(failure(done));
    return done.ok;
  };
  const toggle = (day: string, x: Task) => apply((t) => setDone(t, day, x.id, !x.done, x.auto));

  return { today, tracking, apply, toggle, error, wird: (day: string) => wirdDone(wird, day) };
}
