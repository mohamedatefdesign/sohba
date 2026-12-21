import { getPlace } from './place';
import { hijri, methodById, offsetHoursFor, prayerTimes } from './solar';
import { getMethodId } from './prefs';

export type Day = {
  key: string;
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

/** One day's times for the place the app is set to, worked out on the device. */
export function getDay(d: Date): Day | null {
  const place = getPlace();
  const key = dateKey(d);
  const offset = offsetHoursFor(place.tz, d);
  const t = prayerTimes(d, place.lat, place.lon, offset, methodById(getMethodId(), place.tz));
  const h = hijri(d, place.tz);
  let weekday = '';
  try {
    weekday = d.toLocaleDateString('ar-EG', { weekday: 'long', timeZone: place.tz });
  } catch {
    weekday = d.toLocaleDateString('ar-EG', { weekday: 'long' });
  }
  return {
    key,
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
  at: number; // minute of day
  dayKey: string;
  tomorrow: boolean;
  prevName: string;
  prevAt: number;
  progress: number; // 0..1 through the window
};

export function nextPrayer(now: Date): NextPrayer | null {
  const today = getDay(now);
  if (!today) return null;
  const minute = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const todaySlots = slotsFor(today);

  const upcoming = todaySlots.find((s) => s.at > minute);
  if (upcoming) {
    const i = todaySlots.indexOf(upcoming);
    const prev = i === 0 ? { name: 'العشاء', at: getDay(new Date(now.getTime() - 86400000))?.isha ?? upcoming.at - 60 } : todaySlots[i - 1];
    const span = upcoming.at - prev.at || 1;
    return {
      name: upcoming.name,
      key: upcoming.key,
      at: upcoming.at,
      dayKey: today.key,
      tomorrow: false,
      prevName: prev.name,
      prevAt: prev.at,
      progress: Math.min(1, Math.max(0, (minute - prev.at) / span)),
    };
  }

  const tomorrowDate = new Date(now.getTime() + 86400000);
  const tomorrow = getDay(tomorrowDate);
  if (!tomorrow) return null;
  const span = 1440 - today.isha + tomorrow.fajr;
  return {
    name: 'الفجر',
    key: 'fajr',
    at: tomorrow.fajr,
    dayKey: tomorrow.key,
    tomorrow: true,
    prevName: 'العشاء',
    prevAt: today.isha,
    progress: Math.min(1, Math.max(0, (minute - today.isha) / span)),
  };
}

export type SkyPhase = { kind: 'night' | 'dawn' | 'day' | 'dusk'; label: string };

const DUSK_WINDOW = 75; // minutes before sunset when the sky turns

export function skyPhase(now: Date, day: Day): SkyPhase {
  const m = now.getHours() * 60 + now.getMinutes();
  if (m < day.fajr) return { kind: 'night', label: 'قبل الفجر' };
  if (m < day.sunrise) return { kind: 'dawn', label: 'وقت الفجر' };
  if (m < day.maghrib - DUSK_WINDOW) return { kind: 'day', label: 'وقت الضحى' };
  if (m < day.maghrib) return { kind: 'dusk', label: 'قبل الغروب' };
  if (m < day.isha) return { kind: 'dusk', label: 'بعد المغرب' };
  return { kind: 'night', label: 'بعد العشاء' };
}

/** Where the sun sits on the arc, 0 at sunrise and 1 at sunset. */
export function sunPosition(now: Date, day: Day) {
  const m = now.getHours() * 60 + now.getMinutes();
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

/** The hijri date is a calculation, so it says so wherever it is shown. */
export const HIJRI_TAG = 'تقديري';

export function hijriLabel(day: Day) {
  return `${day.weekday} ${day.hijriDay} ${day.hijriMonth} ${day.hijriYear} · ${HIJRI_TAG}`;
}

export function greeting(now: Date) {
  const h = now.getHours();
  if (h < 4) return 'أهلاً';
  if (h < 12) return 'صباح الخير';
  return 'مساء الخير';
}

/** The next run of a given hijri month (9 = Ramadan), starting from today. */
export function daysInHijriMonth(monthNum: number) {
  const out: { key: string; date: Date; day: Day }[] = [];
  const start = new Date();
  start.setHours(12, 0, 0, 0);
  let started = false;
  for (let i = 0; i < 420; i += 1) {
    const date = new Date(start.getTime() + i * 86400000);
    const day = getDay(date);
    if (!day) continue;
    if (day.hijriMonthNum === monthNum) {
      started = true;
      out.push({ key: day.key, date, day });
    } else if (started) {
      break;
    }
  }
  return out;
}
