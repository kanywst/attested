#!/usr/bin/env node
// public/og.png: the share image for pages without their own portrait, a
// 1200x630 wall of every portrait in the site's two inks.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { ROOT } from './lib/data.mjs';

const dir = join(ROOT, 'public', 'portraits');
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.webp'))
  .sort();
const cols = 10;
const size = 120;
const rows = Math.ceil(630 / size) + 1;
const tiles = [];
for (let i = 0; i < cols * rows; i += 1) {
  const f = files[(i * 7) % files.length];
  // Duotone, as on the site: grey level mapped from ink to paper.
  const tinted = await sharp(join(dir, f))
    .resize(size, size)
    .grayscale()
    .linear(0.78, 20)
    .toColourspace('srgb')
    .recomb([
      [0.86 - 0.078, 0, 0],
      [0, 0.88 - 0.106, 0],
      [0, 0, 0.86 - 0.141],
    ])
    .linear([1, 1, 1], [0.078 * 255, 0.106 * 255, 0.141 * 255])
    .png()
    .toBuffer();
  tiles.push({ input: tinted, left: (i % cols) * size, top: Math.floor(i / cols) * size - 30 });
}
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#eef0ec' } })
  .composite(tiles.filter((t) => t.top > -size && t.top < 630))
  .png()
  .toFile(join(ROOT, 'public', 'og.png'));
console.log('wrote public/og.png');
