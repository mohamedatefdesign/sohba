'use client';

// counts are written with the counted noun in Arabic: «ذكر واحد»، «ذكران»،
// «٣ أذكار»، «٢٤ ذكراً» — a bare numeral in a column reads as zero at small sizes
const AR = '٠١٢٣٤٥٦٧٨٩';
export const arNum = (n: number) => String(n).replace(/\d/g, (d) => AR[Number(d)]);

export type CountForms = { one: string; two: string; few: string; many: string };

export const FORMS = {
  dhikr: { one: 'ذكر واحد', two: 'ذكران', few: 'أذكار', many: 'ذكرًا' },
  hadith: { one: 'حديث واحد', two: 'حديثان', few: 'أحاديث', many: 'حديثًا' },
  ayah: { one: 'آية واحدة', two: 'آيتان', few: 'آيات', many: 'آية' },
  bab: { one: 'باب واحد', two: 'بابان', few: 'أبواب', many: 'بابًا' },
  surah: { one: 'سورة واحدة', two: 'سورتان', few: 'سور', many: 'سورة' },
  day: { one: 'يوم واحد', two: 'يومان', few: 'أيام', many: 'يومًا' },
} satisfies Record<string, CountForms>;

export function Count({ n, forms }: { n: number; forms: CountForms }) {
  if (n === 1) return <>{forms.one}</>;
  if (n === 2) return <>{forms.two}</>;
  // the numeral comes first and the counted noun after it; wrapping the pair in an
  // RTL isolate keeps that order even where the container runs LTR (the surah search bar)
  return (
    <bdi dir="rtl">
      <bdi className="mock-num">{arNum(n)}</bdi> {n >= 3 && n <= 10 ? forms.few : forms.many}
    </bdi>
  );
}

/** the unit alone, for a place that already prints the numeral in big type */
export const dayUnit = (n: number) => (n === 1 ? 'يوم' : n === 2 ? 'يومان' : n >= 3 && n <= 10 ? 'أيام' : 'يومًا');
/** a whole day count as one phrase: «يوم واحد»، «يومان»، «٥ أيام»، «٥١ يومًا» */
export const dayPhrase = (n: number) => (n === 2 ? 'يومان' : `${arNum(n)} ${dayUnit(n)}`);
