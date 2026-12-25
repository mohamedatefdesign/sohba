// draws the share pictures on a canvas on this device: nothing is sent anywhere
import { APP } from '@/lib/config';
import { SHARE, paginate, palette, wrapText, type Page } from '@/lib/shareImage';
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

const textFont = (look: Look) => `400 ${SHARE.textSize}px ${look.family}`;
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
export async function drawShare(text: string, source: string, look: Look): Promise<Blob[] | null> {
  // drawn before its face has arrived, the text would come out in another one
  await Promise.all([
    document.fonts.load(textFont(look), text),
    document.fonts.load(noteFont(look), `${source} ${APP.name} ٠١٢٣٤٥٦٧٨٩`),
  ]);
  const width = SHARE.width - SHARE.pad * 2;
  const probe = canvasOf(1).ctx;
  probe.direction = 'rtl';
  probe.font = textFont(look);
  const lines = wrapText(text, width, (s) => probe.measureText(s).width);
  probe.font = noteFont(look);
  const note = wrapText(source, width, (s) => probe.measureText(s).width);
  // the source, then the app's name with the image's number beside it
  const pages = paginate(lines.length, note.length + 1);
  if (!pages) return null;

  const draw = (page: Page, i: number) => {
    const { canvas, ctx } = canvasOf(page.height);
    ctx.fillStyle = look.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = look.ink;
    ctx.direction = 'rtl';
    ctx.textBaseline = 'middle';

    const foot = (note.length + 1) * SHARE.noteLine;
    const textHeight = (page.to - page.from) * SHARE.textLine;
    // a short text sits in the middle of the room above the source
    const room = page.height - SHARE.pad * 2 - foot - SHARE.gap;
    let y = SHARE.pad + Math.max(0, (room - textHeight) / 2) + SHARE.textLine / 2;
    ctx.font = textFont(look);
    ctx.textAlign = 'right';
    for (const line of lines.slice(page.from, page.to)) {
      ctx.fillText(line, SHARE.width - SHARE.pad, y);
      y += SHARE.textLine;
    }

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
