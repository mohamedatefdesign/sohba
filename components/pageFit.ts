// the phone mushaf page, sized from the free space between the top bar and the
// controls. free of React and the DOM so it can be tested

/** the frame band, as a share of the sheet width (the traced asset's own) */
export const BAND = 0.1352;
export const LINES = 15;
/** a line box of the page fonts, in em */
export const PITCH = 1.644;
/** the printed page's height over its width: spacing may open up to this, no further */
export const PAGE_RATIO = 1.45;
/** below this the page scrolls instead of shrinking to fit the height */
export const READ_FS = 17.5;

export type PageFit = { width: number; band: number; fs: number; pitch: number; height: number };

/**
 * @param w  free width for the sheet
 * @param h  free height between the top bar and the controls
 * @param em the page's column width in em
 */
export function fitPage(w: number, h: number, em: number): PageFit | null {
  if (w <= 0 || h <= 0 || em <= 0) return null;
  const perEm = (width: number) => (width * (1 - 2 * BAND)) / em;
  const byW = perEm(w);
  // sheet height at natural spacing, as a multiple of the type size
  const unit = LINES * PITCH + (2 * BAND * em) / (1 - 2 * BAND);
  const byH = h / unit;
  const fs = Math.min(byW, Math.max(byH, READ_FS));
  const width = (fs * em) / (1 - 2 * BAND);
  const band = width * BAND;
  const natural = LINES * PITCH * fs + 2 * band;
  const height = Math.max(natural, Math.min(h, width * PAGE_RATIO));
  const pitch = (height - 2 * band) / (LINES * fs);
  return { width, band, fs, pitch, height };
}
