// the ayah the reader last marked, as the mushaf stores it
import { SURAHS } from './surahs';

export const QURAN_POS_KEY = 'sohba.quran.pos';

/** the stored value, whatever it holds: a real ayah or nothing */
export function parsePos(raw: string | null) {
  try {
    const p = JSON.parse(raw ?? 'null') as { surah?: unknown; ayah?: unknown } | null;
    const s = SURAHS.find((x) => x.n === p?.surah);
    const a = p?.ayah;
    return s && typeof a === 'number' && Number.isInteger(a) && a >= 1 && a <= s.verses ? { surah: s.n, name: s.name, ayah: a } : null;
  } catch {
    return null;
  }
}
