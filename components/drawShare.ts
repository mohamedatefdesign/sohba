// draws the share pictures on a canvas on this device: nothing is sent anywhere
import { APP } from '@/lib/config';
import { SHARE, fitText, palette, repeatLine, wrapText, type Page } from '@/lib/shareImage';
import { arNum } from './Count';

export type Look = { family: string; noteFamily: string; bg: string; ink: string };

/** the colours and faces the card on screen is using right now */
export function lookOf(card: Element | null): Look {
  const text = card?.querySelector('.adhkar-body, .rd-text') ?? document.body;
  const style = getComputedStyle(text);
  const body = getComputedStyle(document.body);
  return {
    family: style.fontFamily || "'Amiri', serif",
    noteFamily: `${body.getPropertyValue('--ui-font').trim() || "'IBM Plex Sans Arabic'"}, sans-serif`,
    ...palette(style.getPropertyValue('--read-surface'), style.color),
  };
}

const textFont = (look: Look, size: number = SHARE.textSize) => `400 ${size}px ${look.family}`;
const noteFont = (look: Look) => `400 ${SHARE.noteSize}px ${look.noteFamily}`;

function canvasOf(height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = SHARE.width;
  canvas.height = height;
  // the Arabic language and direction, for the shaping of the face
  canvas.lang = 'ar';
  canvas.dir = 'rtl';
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  return { canvas, ctx };
}

/** null: more than SHARE.maxPages images would be needed */
export async function drawShare(text: string, source: string, look: Look, count?: number | null): Promise<Blob[] | null> {
  const repeat = repeatLine(count);
  // drawn before its face has arrived, the text would come out in another one
  await Promise.all([
    document.fonts.load(textFont(look), text),
    document.fonts.load(noteFont(look), `${source} ${repeat ?? ''} ${APP.name} ٠١٢٣٤٥٦٧٨٩`),
  ]);
  const width = SHARE.width - SHARE.pad * 2;
  const probe = canvasOf(1).ctx;
  probe.direction = 'rtl';
  probe.font = noteFont(look);
  // the repeat count, then the source
  const note = [...(repeat ? [repeat] : []), ...wrapText(source, width, (s) => probe.measureText(s).width)];
  // and last the app's name with the image's number beside it
  const fit = fitText((size) => {
    probe.font = textFont(look, size);
    return wrapText(text, width, (s) => probe.measureText(s).width);
  }, note.length + 1);
  if (!fit) return null;
  const { lines, pages, lineHeight } = fit;
  // the user's own words may be in a left to right language, as the page shows them
  const ltr = /^[^\p{L}]*\p{Script=Latin}/u.test(text);

  const draw = (page: Page, i: number) => {
    const { canvas, ctx } = canvasOf(page.height);
    ctx.fillStyle = look.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = look.ink;
    ctx.direction = 'rtl';
    ctx.textBaseline = 'middle';

    const foot = (note.length + 1) * SHARE.noteLine;
    const textHeight = (page.to - page.from) * lineHeight;
    // a short text sits in the middle of the room above the source
    const room = page.height - SHARE.pad * 2 - foot - SHARE.gap;
    let y = SHARE.pad + Math.max(0, (room - textHeight) / 2) + lineHeight / 2;
    ctx.font = textFont(look, fit.size);
    ctx.direction = ltr ? 'ltr' : 'rtl';
    ctx.textAlign = ltr ? 'left' : 'right';
    for (const line of lines.slice(page.from, page.to)) {
      // the width is given so that nothing can run off the picture: it is narrowed instead
      ctx.fillText(line, ltr ? SHARE.pad : SHARE.width - SHARE.pad, y, width);
      y += lineHeight;
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    const top = page.height - SHARE.pad - foot;
    ctx.fillRect(SHARE.width - SHARE.pad - 120, top - SHARE.gap / 2, 120, 2);
    ctx.font = noteFont(look);
    y = top + SHARE.noteLine / 2;
    for (const line of note) {
      ctx.fillText(line, SHARE.width - SHARE.pad, y);
      y += SHARE.noteLine;
    }
    ctx.fillText(pages.length > 1 ? `${APP.name} · ${arNum(i + 1)} من ${arNum(pages.length)}` : APP.name, SHARE.width - SHARE.pad, y);
    return canvas;
  };

  const out: Blob[] = [];
  // one at a time, and let go at once: a phone holds only so much canvas
  for (let i = 0; i < pages.length; i++) {
    const canvas = draw(pages[i], i);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
    canvas.width = canvas.height = 0;
    if (!blob) throw new Error('no image');
    out.push(blob);
  }
  return out;
}
