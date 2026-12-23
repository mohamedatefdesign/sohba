import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../../public/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', root), 'utf8'));
// width and height sit in the IHDR chunk
const size = (file) => {
  const b = readFileSync(new URL(file, root));
  expect(b.subarray(1, 4).toString()).toBe('PNG');
  return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
};

describe('install icons', () => {
  it('every PNG in the manifest exists at the size it claims', () => {
    const png = manifest.icons.filter((i) => i.type === 'image/png');
    expect(png.map((i) => `${i.sizes} ${i.purpose}`)).toEqual(['192x192 any', '512x512 any', '512x512 maskable']);
    for (const i of png) expect(size(i.src.replace('/sohba/', ''))).toBe(i.sizes);
  });

  it('has the apple touch icon', () => {
    expect(size('icons/apple-touch-icon.png')).toBe('180x180');
  });
});
