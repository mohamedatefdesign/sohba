/* Which number to print beside a hadith.

   The bundled files carry the upstream running number. data/hadith-refs.json records
   where that (or a mapped reference) was compared with sunnah.com pages:
   `integers` = the collection's whole numbers matched in every sample,
   `refs` = the single entries whose reference was matched against the page text.
   Everything else is printed as the edition's own number and says so. */
import table from '@/data/hadith-refs.json';

const REFS = table as Record<string, { integers: boolean; refs: Record<string, string> }>;
const ar = (s: string) => s.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

export function hadithNumber(slug: string, n: number): { label: string; sunnah: boolean } {
  // own keys only: a stored slug like «constructor» is not a collection
  const c = Object.hasOwn(REFS, slug) ? REFS[slug] : undefined;
  const ref = c?.refs[String(n)] ?? (c?.integers && Number.isInteger(n) ? String(n) : null);
  if (ref === null) return { label: `ترقيم النسخة ${ar(String(n))}`, sunnah: false };
  // a lettered reference stays in Latin so it can be typed into sunnah.com as is
  return { label: /[a-z]/.test(ref) ? ref : ar(ref), sunnah: true };
}

/** The line under the source credit; `null` is the collection list and search. */
export function numberingNote(slug: string | null): string {
  const c = slug && Object.hasOwn(REFS, slug) ? REFS[slug] : null;
  if (!c) return 'الرقم المكتوب قبله «ترقيم النسخة» مش رقم sunnah.com.';
  if (c.integers) return 'الأرقام هي أرقام sunnah.com (راجعنا عيّنات منها)، إلا المكتوب قبله «ترقيم النسخة».';
  if (!Object.keys(c.refs).length) return 'الأرقام هنا ترقيم النسخة اللي في التطبيق، ومش مطابقة لأرقام sunnah.com.';
  return 'الرقم لوحده هو رقم sunnah.com بعد ما راجعنا نصّه، والمكتوب قبله «ترقيم النسخة» ما اتأكدناش منه.';
}
