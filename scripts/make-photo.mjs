// makes the two files a photo theme ships, from originals that are never committed
//   node scripts/make-photo.mjs <folder of originals> [id...]
// writes app/photos/<id>.webp and app/photos/<id>-thumb.webp, without metadata
// (sharp drops EXIF and converts to sRGB unless told otherwise). sharp comes
// with next; the app itself does not use it.
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// text has to be read over the photo, so the photo itself gives way, not the
// glass: a night photo eases its highlights toward a ceiling, a day photo lifts
// its deepest shadows toward a floor. midtones past the knee are left alone.
const NIGHT = { knee: 62, limit: 132 };
const DAY = { knee: 178, limit: 104 };
// for night pictures with large bright areas (lamps, pale vaults, a sunset):
// without it their scrim would have to be so dark that little is left
const DIM = { knee: 46, limit: 104 };

// id = the original's place in the folder, sorted by file name
const PHOTOS = {
  '01': ['wide', DIM], '02': ['phone', NIGHT], '03': ['phone', NIGHT], '04': ['phone', NIGHT],
  '05': ['phone', NIGHT], '06': ['phone', NIGHT], '07': ['wide', NIGHT], '08': ['wide', NIGHT],
  10: ['wide', NIGHT], 11: ['phone', NIGHT], 12: ['phone', DIM], 14: ['phone', DIM],
  15: ['wide', DIM], 16: ['phone', DIM], 17: ['phone', DAY], 18: ['wide', NIGHT],
  19: ['phone', DIM], 20: ['wide', DIM], 21: ['wide', DIM], 22: ['phone', DAY],
  23: ['wide', DAY], 24: ['wide', DIM],
};

const PLAN = {
  phone: { image: [1080, 160], thumb: [{ width: 200, height: 300 }, 12] },
  wide: { image: [1920, 320], thumb: [{ width: 300, height: 200 }, 12] },
};

// one smooth curve over the whole picture: no clipping, and slope 1 at the knee
function curve({ knee, limit }) {
  const room = Math.abs(limit - knee);
  const ease = (d) => room * (1 - Math.exp(-d / room));
  return limit > knee ? (y) => (y <= knee ? y : knee + ease(y - knee)) : (y) => (y >= knee ? y : knee - ease(knee - y));
}

// moves each pixel's lightness along the curve and keeps its hue: darkening
// scales the colour, lifting blends it toward white
async function toned(pipeline, tone) {
  const { data, info } = await pipeline.removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const at = curve(tone);
  for (let i = 0; i < data.length; i += info.channels) {
    const y = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    const to = at(y);
    if (to === y) continue;
    for (let c = 0; c < 3; c++) {
      const v = data[i + c];
      data[i + c] = Math.round(to < y ? v * (to / y) : v + (255 - v) * ((to - y) / (255 - y)));
    }
  }
  return () => sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } });
}

// the best quality that fits the budget. a very busy picture that would need
// heavy compression is softened a touch first: that shows less than blocks do
async function fit(pipeline, kb, what) {
  for (const [soften, floor] of [[0, 50], [0.5, 50], [0.7, 46], [0.9, 30]]) {
    for (let quality = 82; quality >= floor; quality -= 4) {
      const picture = soften ? pipeline().blur(soften) : pipeline();
      const { data, info } = await picture.webp({ quality, effort: 6, smartSubsample: true }).toBuffer({ resolveWithObject: true });
      if (data.length <= kb * 1024) return { data, info, quality, soften };
    }
  }
  throw new Error(`${what}: does not fit in ${kb} KB`);
}

const [from, ...ids] = process.argv.slice(2);
if (!from || ids.some((id) => !PHOTOS[id])) {
  console.error('usage: node scripts/make-photo.mjs <folder of originals> [id...]');
  process.exit(1);
}
const originals = readdirSync(from).sort();
const out = fileURLToPath(new URL('../app/photos/', import.meta.url));

for (const id of ids.length ? ids : Object.keys(PHOTOS).sort()) {
  const [set, tone] = PHOTOS[id];
  const src = join(from, originals[Number(id) - 1]);
  const plan = PLAN[set];
  for (const [name, size, kb] of [
    [`${id}.webp`, { width: plan.image[0], withoutEnlargement: true }, plan.image[1]],
    [`${id}-thumb.webp`, { ...plan.thumb[0], fit: 'cover' }, plan.thumb[1]],
  ]) {
    const pipeline = await toned(sharp(src).rotate().resize(size), tone);
    const { data, info, quality, soften } = await fit(pipeline, kb, name);
    writeFileSync(out + name, data);
    console.log(`${name}: ${info.width}x${info.height}, q${quality}${soften ? `, soften ${soften}` : ''}, ${(data.length / 1024).toFixed(1)} KB  <- ${originals[Number(id) - 1]}`);
  }
}
