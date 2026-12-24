// the photo themes. this registry is the single source: the stylesheet, the boot
// script and the picker are all made from it. adding a photo is one entry here
// plus its two files (scripts/make-photo.mjs).
//
// a photo is a layer on the day or the night skin. it never touches the glass:
// contrast comes from the scrim over the photo and from the ink colours.
//
// no hooks here: the root layout reads this on the server.
import marble from '@/app/photos/22.webp';
import marbleThumb from '@/app/photos/22-thumb.webp';
import blueSky from '@/app/photos/02.webp';
import blueSkyThumb from '@/app/photos/02-thumb.webp';
import courtyard from '@/app/photos/23.webp';
import courtyardThumb from '@/app/photos/23-thumb.webp';
import arcade from '@/app/photos/18.webp';
import arcadeThumb from '@/app/photos/18-thumb.webp';

export type PhotoSet = 'phone' | 'wide';
export type PhotoMode = 'day' | 'night';

/** `r, g, b` */
type Rgb = string;

export type Photo = {
  id: string;
  name: string;
  set: PhotoSet;
  mode: PhotoMode;
  image: string;
  thumb: string;
  /** background-position: what stays in view when the screen crops the photo */
  focal: string;
  /** laid over the photo, under everything else */
  scrim: string;
  /** shown until the photo arrives */
  page: string;
  /** the browser's own bars */
  bar: string;
  /** the text colour of this photo */
  ink: Rgb;
  /** day only: the softer ink of small print */
  quiet?: Rgb;
  accent: Rgb;
  button: { top: string; bottom: string; ink: string; line: string };
  /** the solid surface under long reading */
  reading: string;
  by: string;
  unsplash: string;
};

// next gives an image import as { src }, the test runner as a string
const url = (m: unknown): string => (typeof m === 'string' ? m : (m as { src: string }).src);

export const PHOTOS: readonly Photo[] = [
  {
    id: '22', name: 'رخام', set: 'phone', mode: 'day',
    image: url(marble), thumb: url(marbleThumb),
    // portrait screens crop only the sides; on a phone turned sideways this keeps the whole line of calligraphy
    focal: 'center 20%',
    scrim: 'linear-gradient(180deg, rgba(234, 237, 238, 0.65) 0%, rgba(234, 237, 238, 0.49) 30%, rgba(230, 233, 234, 0.56) 70%, rgba(228, 232, 233, 0.67) 100%)',
    page: '#dde1e1', bar: '#dde1e1',
    ink: '12, 18, 23', quiet: '14, 21, 27', accent: '17, 66, 84',
    button: { top: '#a9cbd6', bottom: '#7faebd', ink: '#0d2630', line: '#2f6b80' },
    reading: '#fbfcfb',
    by: 'Wendy Prisila', unsplash: '-j9LDcGZq5U',
  },
  {
    id: '02', name: 'سماء زرقاء', set: 'phone', mode: 'night',
    image: url(blueSky), thumb: url(blueSkyThumb),
    focal: 'center 65%',
    scrim: 'linear-gradient(180deg, rgba(2, 14, 34, 0.39) 0%, rgba(2, 14, 34, 0.40) 38%, rgba(2, 12, 30, 0.69) 72%, rgba(2, 10, 24, 0.82) 100%)',
    page: '#04162f', bar: '#04162f',
    ink: '236, 245, 255', accent: '158, 212, 250',
    button: { top: '#cbe8ff', bottom: '#8cc8f5', ink: '#04162f', line: '#8cc8f5' },
    reading: '#081d3a',
    by: 'Alim', unsplash: '83XXV7-sAfQ',
  },
  {
    id: '23', name: 'صحن النهار', set: 'wide', mode: 'day',
    image: url(courtyard), thumb: url(courtyardThumb),
    focal: 'center 35%',
    scrim: 'linear-gradient(180deg, rgba(240, 234, 234, 0.79) 0%, rgba(240, 234, 234, 0.63) 36%, rgba(236, 229, 227, 0.62) 72%, rgba(232, 224, 220, 0.70) 100%)',
    page: '#d8d0d2', bar: '#d8d0d2',
    ink: '22, 14, 17', quiet: '26, 17, 20', accent: '104, 42, 30',
    button: { top: '#e9c3ae', bottom: '#d29a81', ink: '#33140c', line: '#8f4633' },
    reading: '#fcf8f6',
    by: 'Yasmine Arfaoui', unsplash: 'qbvAboqHkBg',
  },
  {
    id: '18', name: 'رواق المغرب', set: 'wide', mode: 'night',
    image: url(arcade), thumb: url(arcadeThumb),
    focal: 'center 45%',
    scrim: 'linear-gradient(180deg, rgba(6, 18, 24, 0.64) 0%, rgba(6, 18, 24, 0.75) 34%, rgba(7, 17, 22, 0.75) 72%, rgba(8, 15, 18, 0.83) 100%)',
    page: '#10242a', bar: '#10242a',
    ink: '250, 243, 232', accent: '244, 196, 126',
    button: { top: '#ffdca6', bottom: '#e9ae63', ink: '#211304', line: '#e9ae63' },
    reading: '#13262c',
    by: 'Saksham Vikram', unsplash: 'IQC7zTkJPJw',
  },
];

export const PHOTOS_KEY = 'sohba.photos';

/** what the person keeps: one day and one night photo per set. none = the original look */
export type PhotoChoice = Record<PhotoSet, Partial<Record<PhotoMode, string>>>;

export const NO_PHOTOS: PhotoChoice = { phone: {}, wide: {} };

export const photoById = (id: string | undefined) => PHOTOS.find((p) => p.id === id);

/** the stored value, whatever it holds: only ids that exist and fit their place survive */
export function parsePhotoChoice(raw: string | null): PhotoChoice {
  const out: PhotoChoice = { phone: {}, wide: {} };
  let v: unknown;
  try {
    v = JSON.parse(raw ?? '');
  } catch {
    return out;
  }
  for (const set of ['phone', 'wide'] as const) {
    for (const mode of ['day', 'night'] as const) {
      const id = (v as Partial<Record<PhotoSet, Partial<Record<PhotoMode, unknown>>>> | null)?.[set]?.[mode];
      const p = typeof id === 'string' ? photoById(id) : undefined;
      if (p && p.set === set && p.mode === mode) out[set][mode] = p.id;
    }
  }
  return out;
}

const rgb = (c: Rgb) => `rgb(${c})`;
const rgba = (c: Rgb, a: number) => `rgba(${c}, ${a})`;

/** toward white, for the lighter steps of a night accent */
const lift = (c: Rgb, t: number) => c.split(',').map((n) => Math.round(Number(n) + (255 - Number(n)) * t)).join(', ');

// the selection ring of a glass control keeps the skin's own accent, so the
// glass of a photo theme stays the skin's glass to the last value
const RING: Record<PhotoMode, string> = { day: '#6f5410', night: '#f0cf9a' };

function tokens(p: Photo): Record<string, string> {
  const shared = {
    '--th-page': p.page,
    '--th-ink': rgb(p.ink),
    '--th-accent': rgb(p.accent),
    '--ring': RING[p.mode],
    '--focus': rgb(p.accent),
    '--accent-btn-top': p.button.top,
    '--accent-btn-bottom': p.button.bottom,
    '--accent-btn-ink': p.button.ink,
    '--accent-btn-line': p.button.line,
    // the app's gold fills (selected chips, the avatar) take the photo's accent
    '--fill-top': p.button.top,
    '--fill-bottom': p.button.bottom,
  };
  if (p.mode === 'day') {
    return {
      ...shared,
      '--th-ink-2': rgba(p.ink, 0.8),
      '--day-rgb': p.ink,
      '--quiet-rgb': p.quiet ?? p.ink,
      '--deep-accent': rgb(p.accent),
      '--field-ink': rgb(p.ink),
    };
  }
  const soft = lift(p.accent, 0.25);
  const bright = lift(p.accent, 0.5);
  const onFill = p.button.ink.replace(/^#(..)(..)(..)$/, (_, r, g, b) => [r, g, b].map((h) => parseInt(h, 16)).join(', '));
  return {
    ...shared,
    // small grey text over a photo needs nearly the full ink: each place keeps
    // one alpha, a touch under solid, instead of its own faded one
    '--flat': '0.94',
    '--t-inverse': onFill,
    '--t-on-gold': onFill,
    '--th-ink-2': rgba(p.ink, 0.76),
    '--ink': rgb(p.ink),
    '--ink-2': rgba(p.ink, 0.84),
    '--t-ink': p.ink,
    '--t-read': p.ink,
    '--t-title': p.ink,
    '--t-sky': p.ink,
    '--t-accent': p.accent,
    '--t-gold': p.accent,
    '--t-num': p.accent,
    '--t-soft': soft,
    '--t-turn': soft,
    '--t-bright': bright,
    '--t-hover': bright,
    '--t-lit': bright,
  };
}

const MEDIA: Record<PhotoSet, string> = { phone: '(max-width: 1024px)', wide: 'not all and (max-width: 1024px)' };

/** one block per photo, behind its breakpoint. a browser fetches the image of the rule that matches and no other */
export function photoCss(photos: readonly Photo[] = PHOTOS): string {
  return photos
    .map((p) => {
      const on = `body[data-theme="${p.mode}"][data-photo-${p.set}="${p.id}"]`;
      const vars = Object.entries(tokens(p)).map(([k, v]) => `${k}:${v}`).join(';');
      return [
        `@media ${MEDIA[p.set]}{`,
        `${on}{${vars};background:${p.page}}`,
        `${on}[data-route="/quran"]{background:${p.page}}`,
        `${on} .app-atmo{background-color:${p.page};background-image:${p.scrim},url("${p.image}");background-size:cover,cover;background-position:center,${p.focal};background-repeat:no-repeat,no-repeat}`,
        // glass is for cards: long reading sits on a solid surface
        `${on}[data-route="/adhkar"] .adhkar-card{background:${p.reading};-webkit-backdrop-filter:none;backdrop-filter:none}`,
        // the day card's sun arc runs behind the small prayer times: lighter over a photo
        p.mode === 'day' ? `${on} .hero-sky .sky-arc path{stroke-opacity:.5}` : '',
        `}`,
      ].join('');
    })
    .join('\n');
}
