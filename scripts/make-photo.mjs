// makes the two files a photo theme ships, from an original that is never committed
//   node scripts/make-photo.mjs <original.jpg> <id> <phone|wide>
// writes app/photos/<id>.webp and app/photos/<id>-thumb.webp, without metadata
// (sharp drops EXIF and converts to sRGB unless told otherwise). sharp comes
// with next; the app itself does not use it.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const [src, id, set] = process.argv.slice(2);
if (!src || !id || (set !== 'phone' && set !== 'wide')) {
  console.error('usage: node scripts/make-photo.mjs <original> <id> <phone|wide>');
  process.exit(1);
}

const PLAN = {
  phone: { image: [1080, 160], thumb: [{ width: 200, height: 300 }, 12] },
  wide: { image: [1920, 320], thumb: [{ width: 300, height: 200 }, 12] },
}[set];

// the best quality that fits the budget
async function fit(pipeline, kb) {
  for (let quality = 82; quality >= 30; quality -= 4) {
    const { data, info } = await pipeline().webp({ quality, effort: 6, smartSubsample: true }).toBuffer({ resolveWithObject: true });
    if (data.length <= kb * 1024) return { data, info, quality };
  }
  throw new Error(`${src}: does not fit in ${kb} KB`);
}

const out = fileURLToPath(new URL('../app/photos/', import.meta.url));
for (const [name, pipeline, kb] of [
  [`${id}.webp`, () => sharp(src).rotate().resize({ width: PLAN.image[0], withoutEnlargement: true }), PLAN.image[1]],
  [`${id}-thumb.webp`, () => sharp(src).rotate().resize({ ...PLAN.thumb[0], fit: 'cover' }), PLAN.thumb[1]],
]) {
  const { data, info, quality } = await fit(pipeline, kb);
  writeFileSync(out + name, data);
  console.log(`${name}: ${info.width}x${info.height}, q${quality}, ${(data.length / 1024).toFixed(1)} KB`);
}
