/* "Now" as the chosen place's wall clock, not the device's. */

export type PlaceNow = {
  /** YYYY-MM-DD on the place's calendar */
  dateKey: string;
  year: number;
  /** 1-12 */
  month: number;
  day: number;
  /** 0 = Sunday */
  weekday: number;
  hour: number;
  minute: number;
  second: number;
  /** hour * 60 + minute */
  minuteOfDay: number;
};

const pad = (n: number) => String(n).padStart(2, '0');

export function placeNow(now: Date, tz: string): PlaceNow {
  let year = now.getFullYear();
  let month = now.getMonth() + 1;
  let day = now.getDate();
  let hour = now.getHours();
  let minute = now.getMinutes();
  let second = now.getSeconds();
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(now);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
    year = get('year');
    month = get('month');
    day = get('day');
    hour = get('hour') % 24;
    minute = get('minute');
    second = get('second');
  } catch {
    /* unknown zone: the device clock is the only one left */
  }
  return {
    dateKey: `${year}-${pad(month)}-${pad(day)}`,
    year,
    month,
    day,
    weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay(),
    hour,
    minute,
    second,
    minuteOfDay: hour * 60 + minute,
  };
}

/** Local noon on the place's calendar date, for code that reads local date getters. */
export function placeDate(now: Date, tz: string, addDays = 0): Date {
  const p = placeNow(now, tz);
  return new Date(p.year, p.month - 1, p.day + addDays, 12, 0, 0, 0);
}
