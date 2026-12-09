#!/usr/bin/env node
// After `npm run build`: every internal link and image in dist/ points at a
// file that exists. Catches a renamed slug or a missing portrait.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/data.mjs';

const DIST = join(ROOT, 'dist');
const BASE = '/commonplace/';
const pages = [];
const walk = (d) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : f.endsWith('.html') && pages.push(join(d, f))));
walk(DIST);
const bad = new Set();
for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  for (const [, url] of html.matchAll(/(?:href|src)="([^"#?]+)[^"]*"/g)) {
    if (!url.startsWith(BASE)) continue;
    const rel = url.slice(BASE.length);
    const target = join(DIST, rel);
    const ok = rel === '' || (existsSync(target) && (statSync(target).isFile() || existsSync(join(target, 'index.html'))));
    if (!ok && !(rel === '' && existsSync(join(DIST, 'index.html')))) bad.add(`${url} (in ${page.slice(DIST.length)})`);
  }
}
if (bad.size) {
  console.error([...bad].join('\n'));
  process.exit(1);
}
console.log(`ok: ${pages.length} pages, internal links resolve`);
