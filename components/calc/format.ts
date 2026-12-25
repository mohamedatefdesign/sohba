import { noonUtc } from '@/lib/calc/hijriDate';
import { hijri } from '@/lib/solar';

const fmt = (o: Intl.DateTimeFormatOptions) => {
  let f: Intl.DateTimeFormat | null = null;
  // the same digits as the prayer times and Hijri dates beside them
  return (dayNo: number) => (f ??= new Intl.DateTimeFormat('ar-EG-u-nu-latn', { ...o, timeZone: 'UTC' })).format(noonUtc(dayNo));
};

export const longDate = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const shortDate = fmt({ weekday: 'long', day: 'numeric', month: 'long' });

/** The Hijri month's Arabic name on that day, the app's own spelling. */
export const hijriMonthOn = (dayNo: number) => hijri(noonUtc(dayNo), 'UTC').month;
