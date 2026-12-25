// the one or two shortcuts at the top of home. a convenience for the hour of the
// day at the chosen place, not a statement about when anything may be done.

export type Times = { fajr: number; dhuhr: number; asr: number; maghrib: number; isha: number };

export type NowInput = {
  /** minutes after midnight on the place's clock */
  minute: number;
  /** 0 = Sunday, on the place's calendar */
  weekday: number;
  /** today's prayer times at the place, minutes after midnight */
  times: Times;
  /** yesterday's isha: 1440 or more when it fell after midnight */
  lastIsha: number;
  wirdDone: boolean;
};

export type NowCard = { id: 'morning' | 'evening' | 'sleep' | 'friday' | 'wird'; href: string };

const MORNING_EVENING = '/adhkar/morning-evening';

function adhkarNow({ minute: m, times: t, lastIsha }: NowInput): NowCard | null {
  if (m < t.fajr) {
    // still the night after isha, unless that isha has not come yet
    return m >= lastIsha - 1440 ? { id: 'sleep', href: '/adhkar/sleep' } : null;
  }
  if (m < t.dhuhr) return { id: 'morning', href: MORNING_EVENING };
  if (m >= t.asr && m < t.maghrib) return { id: 'evening', href: MORNING_EVENING };
  if (m >= t.isha) return { id: 'sleep', href: '/adhkar/sleep' };
  return null;
}

/** none, one or two cards: the hour's adhkar, then friday, then an unfinished wird */
export function nowCards(input: NowInput): NowCard[] {
  return [
    adhkarNow(input),
    input.weekday === 5 ? ({ id: 'friday', href: '/friday' } as const) : null,
    input.wirdDone ? null : ({ id: 'wird', href: '/wird' } as const),
  ].filter((c): c is NowCard => c !== null).slice(0, 2);
}
