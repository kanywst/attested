#!/usr/bin/env node
// public/og.png: the share image for pages without their own portrait, a
// 1200x630 wall of every portrait toned to the site's steel blue.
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
  const grey = await sharp(join(dir, f)).resize(size, size).grayscale().linear(0.85, 10).toBuffer();
  // Tint: multiply the grey photo with the plate colour.
  const tinted = await sharp({ create: { width: size, height: size, channels: 3, background: '#7f9fb0' } })
    .composite([{ input: grey, blend: 'multiply' }])
    .png()
    .toBuffer();
  tiles.push({ input: tinted, left: (i % cols) * size, top: Math.floor(i / cols) * size - 30 });
}
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#e9ece6' } })
  .composite(tiles.filter((t) => t.top > -size && t.top < 630))
  .png()
  .toFile(join(ROOT, 'public', 'og.png'));
console.log('wrote public/og.png');
