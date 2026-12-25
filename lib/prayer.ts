import { getPlace } from './place';
import { hijri, methodById, offsetHoursFor, prayerTimes } from './solar';
import { getMethodId } from './prefs';
import { placeDate, placeNow } from './time';

export type Day = {
  key: string;
  /** the place's UTC offset in hours that the minutes below are written in */
  offset: number;
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
  hijriDay: string;
  hijriMonth: string;
  hijriMonthNum: number;
  hijriYear: string;
  weekday: string;
};

export const PRAYER_NAMES = ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'] as const;
export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
const ORDER: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const cache = new Map<string, Day>();

/**
 * One day's times for the place the app is set to, worked out on the device.
 * Only the calendar date of `d` is read (its local getters); for "today" pass
 * placeDate(now, tz), never `now` itself: the device may be on another day.
 */
export function getDay(d: Date): Day | null {
  const place = getPlace();
  const key = dateKey(d);
  const methodId = getMethodId();
  const cacheKey = `${key}|${place.tz}|${place.lat}|${place.lon}|${methodId}`;
  const hit = cache.get(cacheKey);
  if (hit) return hit;

  // noon at the place, so the offset, hijri date and weekday are the place's own
  const utcNoon = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  const guess = offsetHoursFor(place.tz, new Date(utcNoon));
  const offset = offsetHoursFor(place.tz, new Date(utcNoon - guess * 3600000));
  const noon = new Date(utcNoon - offset * 3600000);

  const t = prayerTimes(d, place.lat, place.lon, offset, methodById(methodId, place.tz));
  const h = hijri(noon, place.tz);
  let weekday = '';
  try {
    weekday = noon.toLocaleDateString('ar-EG', { weekday: 'long', timeZone: place.tz });
  } catch {
    weekday = noon.toLocaleDateString('ar-EG', { weekday: 'long' });
  }
  const day: Day = {
    key,
    offset,
    fajr: t.fajr,
    sunrise: t.sunrise,
    dhuhr: t.dhuhr,
    asr: t.asr,
    maghrib: t.maghrib,
    isha: t.isha,
    hijriDay: h.day,
    hijriMonth: h.month,
    hijriMonthNum: h.monthNum,
    hijriYear: h.year,
    weekday,
  };
  if (cache.size > 2000) cache.clear();
  cache.set(cacheKey, day);
  return day;
}

/** The place's clock and calendar at `now`. */
export const clockAt = (now: Date) => placeNow(now, getPlace().tz);

/** The times of the day it is at the place, `addDays` from today. */
export const placeDay = (now: Date, addDays = 0) => getDay(placeDate(now, getPlace().tz, addDays));

/** The real instant (ms) of a minute-of-day on that day; holds across midnight and DST. */
export function instantOf(day: Day, minutes: number) {
  const [y, m, d] = day.key.split('-').map(Number);
  return Date.UTC(y, m - 1, d, 0, minutes) - day.offset * 3600000;
}

/** 12-hour parts of a minute-of-day value. */
export function clock(minutes: number) {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mm = m % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { time: `${h12}:${String(mm).padStart(2, '0')}`, mer: h24 < 12 ? 'ص' : 'م' };
}

export function countdown(minutesLeft: number) {
  const total = Math.max(0, Math.round(minutesLeft));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

export type PrayerSlot = { key: PrayerKey; name: string; at: number };

export function slotsFor(day: Day): PrayerSlot[] {
  return ORDER.map((key, i) => ({ key, name: PRAYER_NAMES[i], at: day[key] }));
}

export type NextPrayer = {
  name: string;
  key: PrayerKey;
  at: number; // minutes after midnight of dayKey (1440+ when Isha is past midnight)
  dayKey: string;
  tomorrow: boolean;
  /** real time left, with a fraction for the seconds */
  minutesLeft: number;
  prevName: string;
  prevAt: number;
  progress: number; // 0..1 through the window
};

type Timed = PrayerSlot & { dayKey: string; time: number };

/** Yesterday's, today's and tomorrow's prayers on one line of real time. */
function timeline(now: Date): Timed[] {
  return [-1, 0, 1].flatMap((add) => {
    const day = placeDay(now, add);
    return day ? slotsFor(day).map((s) => ({ ...s, dayKey: day.key, time: instantOf(day, s.at) })) : [];
  });
}

export function nextPrayer(now: Date): NextPrayer | null {
  const t = now.getTime();
  const all = timeline(now);
  const i = all.findIndex((s) => s.time > t);
  if (i < 1) return null;
  const next = all[i];
  const prev = all[i - 1];
  return {
    name: next.name,
    key: next.key,
    at: next.at,
    dayKey: next.dayKey,
    tomorrow: next.dayKey > clockAt(now).dateKey,
    minutesLeft: (next.time - t) / 60000,
    prevName: prev.name,
    prevAt: prev.at,
    progress: Math.min(1, Math.max(0, (t - prev.time) / (next.time - prev.time || 1))),
  };
}

export type SkyPhase = { kind: 'night' | 'dawn' | 'day' | 'dusk'; label: string };

const DUSK_WINDOW = 75; // minutes before sunset when the sky turns

export function skyPhase(now: Date, day: Day): SkyPhase {
  const m = clockAt(now).minuteOfDay;
  if (m < day.fajr) {
    // last night's Isha may still be ahead, after midnight
    const before = placeDay(now, -1);
    if (before && now.getTime() < instantOf(before, before.isha)) return { kind: 'dusk', label: 'بعد المغرب' };
    return { kind: 'night', label: 'قبل الفجر' };
  }
  if (m < day.sunrise) return { kind: 'dawn', label: 'وقت الفجر' };
  // the daylight hours keep one sky and are named by the last prayer passed
  if (m < day.maghrib - DUSK_WINDOW) return { kind: 'day', label: m < day.dhuhr ? 'وقت الضحى' : m < day.asr ? 'بعد الظهر' : 'بعد العصر' };
  if (m < day.maghrib) return { kind: 'dusk', label: 'قبل الغروب' };
  if (m < day.isha) return { kind: 'dusk', label: 'بعد المغرب' };
  return { kind: 'night', label: 'بعد العشاء' };
}

/** The night skin's hours: maghrib to fajr on the place's clock. */
export function isNight(now: Date, day: Day) {
  const m = clockAt(now).minuteOfDay;
  return m >= day.maghrib || m < day.fajr;
}

/** Where the sun sits on the arc, 0 at sunrise and 1 at sunset. */
export function sunPosition(now: Date, day: Day) {
  const m = clockAt(now).minuteOfDay;
  const span = day.maghrib - day.sunrise || 1;
  const t = (m - day.sunrise) / span;
  if (t < 0 || t > 1) return null;
  const W = 350;
  const H = 146;
  const x0 = 10.5;
  const x1 = 339.5;
  const cx = 175;
  const y0 = 118.3;
  const cy = 8;
  const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
  const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y0;
  return { left: (x / W) * 100, top: (y / H) * 100 };
}

/** How late the adhan may still sound: a background tab's timer can be held back. */
export const LATE_MS = 2 * 60000;

export type AdhanEvent = {
  kind: 'remind' | 'adhan';
  key: PrayerKey;
  name: string;
  at: number;
  /** the day the prayer belongs to, for firing once */
  dayKey: string;
  /** the id to store with markFired */
  what: string;
};

/** The reminders and adhans that should sound at `now` and have not yet. */
export function dueAdhanEvents(
  now: Date,
  reminderMinutes: number,
  fired: (dayKey: string, what: string) => boolean,
): AdhanEvent[] {
  const out: AdhanEvent[] = [];
  for (const s of timeline(now)) {
    const add = (kind: AdhanEvent['kind'], time: number, what: string) => {
      const late = now.getTime() - time;
      if (late >= 0 && late <= LATE_MS && !fired(s.dayKey, what)) {
        out.push({ kind, key: s.key, name: s.name, at: s.at, dayKey: s.dayKey, what });
      }
    };
    if (reminderMinutes > 0) add('remind', s.time - reminderMinutes * 60000, `r-${s.key}`);
    add('adhan', s.time, `a-${s.key}`);
  }
  return out;
}

/** The hijri date is a calculation, so it says so wherever it is shown. */
export const HIJRI_TAG = 'تقديري';

export function hijriLabel(day: Day) {
  return `${day.weekday} ${day.hijriDay} ${day.hijriMonth} ${day.hijriYear} · ${HIJRI_TAG}`;
}

export function greeting(now: Date) {
  const h = clockAt(now).hour;
  if (h < 4) return 'أهلاً';
  if (h < 12) return 'صباح الخير';
  return 'مساء الخير';
}

/**
 * The hijri month (9 = Ramadan) running at the place now, or else the next one,
 * from its first day.
 */
export function daysInHijriMonth(monthNum: number, now: Date = new Date()) {
  const out: { key: string; date: Date; day: Day }[] = [];
  const today = placeDate(now, getPlace().tz);
  const at = (i: number) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i, 12);
    const day = getDay(date);
    return day && day.hijriMonthNum === monthNum ? { key: day.key, date, day } : null;
  };
  let first = 0;
  while (first > -31 && at(first) && at(first - 1)) first -= 1;
  for (let i = first; i < 420; i += 1) {
    const found = at(i);
    if (found) out.push(found);
    else if (out.length) break;
  }
  return out;
}

/** Where today at the place stands against that month. */
export function hijriMonthView(monthNum: number, now: Date) {
  const days = daysInHijriMonth(monthNum, now);
  if (!days.length) return null;
  const today = clockAt(now).dateKey;
  const first = days[0];
  const last = days[days.length - 1];
  const found = days.findIndex((d) => d.key === today);
  return {
    days,
    first,
    last,
    inMonth: found < 0 ? undefined : days[found],
    before: today < first.key,
    daysToGo: Math.round((Date.parse(first.key) - Date.parse(today)) / 86400000),
    index: found + 1,
  };
}
