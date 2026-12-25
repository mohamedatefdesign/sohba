import HomeClient from '@/components/HomeClient';
import { CATEGORIES } from '@/lib/adhkarData';

// dhikr from Hisn al-Muslim, verbatim, the short ones so the ticker stays even.
// picked here so the home page does not carry the whole file
const DHIKR = (CATEGORIES.find((c) => c.name.includes('الصباح'))?.items ?? [])
  .map((it, i) => ({ id: `d${i}`, text: it.text.trim(), source: 'حصن المسلم · أذكار الصباح', quote: false }))
  .filter((d) => d.text.length <= 170)
  .slice(0, 6);

export default function Page() {
  return <HomeClient dhikr={DHIKR} />;
}
