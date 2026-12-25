// whether the wird page shows a day as complete. read only.
import { ADHKAR_TOTAL, TASBIH_TARGET, quranPortion } from '@/lib/portion';
import type { WirdState } from '@/lib/wird';

export function wirdDone(state: WirdState | null, day: string): boolean {
  const rec = state?.days?.[day];
  // the stored record is not validated by the wird itself: only real numbers are compared
  if (!state || !rec || !Array.isArray(rec.chunks) || typeof rec.adhkar !== 'number' || typeof rec.tasbih !== 'number') return false;
  const index = Math.max(0, Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${state.start}T00:00:00Z`)) / 86400000) || 0);
  return (
    rec.chunks.length >= quranPortion(state.plan, index).chunks.length &&
    rec.adhkar >= ADHKAR_TOTAL &&
    rec.tasbih >= TASBIH_TARGET
  );
}
