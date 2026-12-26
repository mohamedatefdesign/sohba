// the time left to a prayer, one form for every screen that shows it

export type Left = { h: number; m: number; s: number };

/**
 * Hours, minutes and seconds left, from total seconds rounded up once, so the
 * parts never read 60 and never go below zero. The milliseconds are recovered
 * first: a float tail must not add a second.
 */
export function timeLeft(minutesLeft: number): Left {
  const total = Math.max(0, Math.ceil(Math.round(minutesLeft * 60000) / 1000));
  return { h: Math.floor(total / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 };
}

export const pad2 = (v: number) => String(v).padStart(2, '0');

/**
 * The time a list of today's prayers prints for `key`. The next one is the time
 * being counted down to: after Isha that is tomorrow's Fajr, a minute or so away
 * from today's.
 */
export const listedAt = (key: string, today: number | null, next: { key: string; at: number } | null) =>
  next?.key === key ? next.at : today;

/** h:mm:ss, the hours kept at zero too */
export const hms = ({ h, m, s }: Left) => `${h}:${pad2(m)}:${pad2(s)}`;
