/* Prayer times computed on the device.
   No coordinates leave the browser: the same numbers Aladhan returns for Cairo
   come out of these formulas locally, for any point on the map.
   Method: Egyptian General Authority of Survey (Fajr 19.5°, Isha 17.5°),
   the method the app has always shown, Asr on the Shafi'i shadow factor. */

import { getMethodId } from './prefs';

export type Method = {
  fajr: number;
  isha: number;
  asrFactor: number;
  /** Isha as minutes after Maghrib, for methods with no Isha angle (isha: 0) */
  maghribMinutes: number;
  /** the same gap during Ramadan, when it differs */
  ramadanMinutes?: number;
};

export const EGYPTIAN: Method = { fajr: 19.5, isha: 17.5, asrFactor: 1, maghribMinutes: 0 };
export const UMM_AL_QURA: Method = { fajr: 18.5, isha: 0, asrFactor: 1, maghribMinutes: 90, ramadanMinutes: 120 };
export const MWL: Method = { fajr: 18, isha: 17, asrFactor: 1, maghribMinutes: 0 };
export const ISNA: Method = { fajr: 15, isha: 15, asrFactor: 1, maghribMinutes: 0 };
export const KARACHI: Method = { fajr: 18, isha: 18, asrFactor: 1, maghribMinutes: 0 };

/** The name of the convention, for the line under the times. */
export function methodLabel(tz: string): string {
  const m = methodById(getMethodId(), tz);
  if (m === UMM_AL_QURA) return 'أم القرى';
  if (m === EGYPTIAN) return 'الهيئة المصرية العامة للمساحة';
  if (m === KARACHI) return 'جامعة العلوم الإسلامية بكراتشي';
  if (m === ISNA) return 'الجمعية الإسلامية لأمريكا الشمالية';
  return 'رابطة العالم الإسلامي';
}

/** The convention actually used: the person's choice, or the one its city implies. */
export function methodById(id: string, tz: string): Method {
  switch (id) {
    case 'egypt':
      return EGYPTIAN;
    case 'umm':
      return UMM_AL_QURA;
    case 'mwl':
      return MWL;
    case 'isna':
      return ISNA;
    case 'karachi':
      return KARACHI;
    default:
      return methodFor(tz);
  }
}

/** The convention each place is normally calculated with, chosen from its time zone. */
export function methodFor(tz: string): Method {
  if (tz.startsWith('Asia/Riyadh') || tz === 'Asia/Aden') return UMM_AL_QURA;
  if (tz === 'Africa/Cairo' || tz === 'Africa/Khartoum' || tz === 'Africa/Tripoli' || tz === 'Asia/Gaza') return EGYPTIAN;
  if (tz.startsWith('Asia/Karachi') || tz.startsWith('Asia/Kolkata') || tz === 'Asia/Dhaka' || tz === 'Asia/Kabul') return KARACHI;
  if (tz.startsWith('America/') || tz === 'Asia/Tokyo') return ISNA;
  return MWL;
}

const DEG = Math.PI / 180;

const fixAngle = (a: number) => ((a % 360) + 360) % 360;
const fixHour = (h: number) => ((h % 24) + 24) % 24;

function julian(date: Date): number {
  let y = date.getUTCFullYear();
  let m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
}

/** Sun declination and equation of time for a Julian day. */
function sunPosition(jd: number) {
  const d = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * d);
  const q = fixAngle(280.459 + 0.98564736 * d);
  const l = fixAngle(q + 1.915 * Math.sin(g * DEG) + 0.02 * Math.sin(2 * g * DEG));
  const e = 23.439 - 0.00000036 * d;
  const ra = (Math.atan2(Math.cos(e * DEG) * Math.sin(l * DEG), Math.cos(l * DEG)) / DEG) / 15;
  const eqt = q / 15 - fixHour(ra);
  const decl = Math.asin(Math.sin(e * DEG) * Math.sin(l * DEG)) / DEG;
  return { decl, eqt };
}

/** Hours between the sun reaching `angle` below the horizon and noon. */
function hourAngle(angle: number, lat: number, decl: number): number {
  const cosH =
    (-Math.sin(angle * DEG) - Math.sin(decl * DEG) * Math.sin(lat * DEG)) /
    (Math.cos(decl * DEG) * Math.cos(lat * DEG));
  if (cosH > 1 || cosH < -1) return NaN;
  return Math.acos(cosH) / DEG / 15;
}

function asrAngle(factor: number, lat: number, decl: number): number {
  const angle = -Math.atan(1 / (factor + Math.tan(Math.abs(lat - decl) * DEG))) / DEG;
  return hourAngle(angle, lat, decl);
}

export type Times = { fajr: number; sunrise: number; dhuhr: number; asr: number; maghrib: number; isha: number };

/**
 * Minutes after local midnight for one day at one place. An Isha that falls after
 * the next midnight is 1440 or more, so the six values are always in order.
 * `offsetHours` is the place's UTC offset on that date (Egypt is +2, +3 in summer).
 */
export function prayerTimes(date: Date, lat: number, lon: number, offsetHours: number, method: Method = EGYPTIAN): Times {
  const jd = julian(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12)));
  const { decl, eqt } = sunPosition(jd);
  const noon = 12 + offsetHours - lon / 15 - eqt;

  const sunriseH = hourAngle(0.833, lat, decl);
  const fajrH = hourAngle(method.fajr, lat, decl);
  const ishaH = method.isha > 0 ? hourAngle(method.isha, lat, decl) : NaN;
  const asrH = asrAngle(method.asrFactor, lat, decl);

  // high latitude, Aladhan's "angle based" rule: Fajr is never further than
  // angle/60 of the night before sunrise (Isha likewise after sunset), and takes
  // exactly that when the sun never reaches the angle
  const safe = (h: number, fallback: number) => (isNaN(h) ? fallback : h);
  const halfDay = safe(sunriseH, 6);
  const night = 24 - 2 * halfDay;
  const capped = (h: number, angle: number) => {
    const limit = halfDay + (angle / 60) * night;
    return isNaN(h) || h > limit ? limit : h;
  };
  const fajr = capped(fajrH, method.fajr);
  const isha = method.isha > 0 ? capped(ishaH, method.isha) : NaN;

  const ramadan = method.ramadanMinutes !== undefined
    && hijri(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12)), 'UTC').monthNum === 9;
  const afterMaghrib = ramadan ? method.ramadanMinutes! : method.maghribMinutes;

  const toMin = (h: number) => Math.round(h * 60);
  const sunsetH = noon + halfDay;
  return {
    fajr: toMin(noon - fajr),
    sunrise: toMin(noon - halfDay),
    dhuhr: toMin(noon + 1 / 60),
    asr: toMin(noon + safe(asrH, 3)),
    maghrib: toMin(sunsetH),
    isha: method.isha > 0 ? toMin(noon + isha) : toMin(sunsetH + afterMaghrib / 60),
  };
}

/** The place's UTC offset in hours on the given day, read from its time zone. */
export function offsetHoursFor(timeZone: string, date: Date): number {
  try {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone, hour12: false,
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    const parts = dtf.formatToParts(date).reduce<Record<string, string>>((acc, p) => {
      acc[p.type] = p.value;
      return acc;
    }, {});
    const asUTC = Date.UTC(
      Number(parts.year), Number(parts.month) - 1, Number(parts.day),
      Number(parts.hour) % 24, Number(parts.minute), Number(parts.second)
    );
    return (asUTC - Math.floor(date.getTime() / 1000) * 1000) / 3600000;
  } catch {
    return 2;
  }
}

const HIJRI_MONTHS = [
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
];

/** Hijri date from the Umm al-Qura calendar built into the browser, not from a server. */
export function hijri(date: Date, timeZone: string) {
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      timeZone, day: 'numeric', month: 'numeric', year: 'numeric',
    });
    const parts = fmt.formatToParts(date).reduce<Record<string, string>>((acc, p) => {
      acc[p.type] = p.value;
      return acc;
    }, {});
    const monthNum = Number(parts.month);
    return {
      day: parts.day ?? '',
      month: HIJRI_MONTHS[monthNum - 1] ?? '',
      monthNum,
      year: (parts.year ?? '').replace(/[^\d]/g, ''),
    };
  } catch {
    return { day: '', month: '', monthNum: 0, year: '' };
  }
}
