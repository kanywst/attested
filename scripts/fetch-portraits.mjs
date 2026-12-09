#!/usr/bin/env node
/**
 * data/quotes.yaml -> public/portraits/<slug>.webp + data/portraits.json
 *
 * Takes each person's lead image from English Wikipedia (or the `image`
 * override), refuses anything that is not a freely licensed Wikimedia Commons
 * file (en.wikipedia's local fair-use images are skipped), and stores a 320px
 * square crop centred on the most salient region. Author and licence go to
 * data/portraits.json, which the site shows on the credits page.
 *
 * Images are never hot-linked. Originals are cached in .cache/portraits/.
 * Existing outputs are skipped; pass --force or name slugs to redo them.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { load, ROOT } from './lib/data.mjs';

const OUT = join(ROOT, 'public', 'portraits');
const CACHE = join(ROOT, '.cache', 'portraits');
const CREDITS = join(ROOT, 'data', 'portraits.json');
const UA = 'commonplace-portraits/0.1 (https://github.com/kanywst/commonplace)';
const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const ONLY = new Set(args.filter((a) => !a.startsWith('--')));
mkdirSync(OUT, { recursive: true });
mkdirSync(CACHE, { recursive: true });

const credits = existsSync(CREDITS) ? JSON.parse(readFileSync(CREDITS, 'utf8')) : {};

async function json(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

/** Lead image file name of an English Wikipedia article. */
async function leadImage(title) {
  const u = new URL('https://en.wikipedia.org/w/api.php');
  Object.entries({
    action: 'query',
    prop: 'pageimages',
    piprop: 'name',
    titles: title.replace(/_/g, ' '),
    redirects: 1,
    format: 'json',
    formatversion: 2,
  }).forEach(([k, v]) => u.searchParams.set(k, v));
  const page = (await json(u)).query.pages[0];
  if (!page?.pageimage) throw new Error(`no lead image on ${title}`);
  return page.pageimage;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
/** Commons metadata is HTML; reduce it to one clean line of text. */
function strip(html = '') {
  let t = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#\d+|\w+);/g, (m, e) => (e[0] === '#' ? String.fromCodePoint(Number(e.slice(1))) : (ENTITIES[e] ?? m)))
    .replace(/\[\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Templates render "Unknown author" twice (visible text plus a hidden label).
  const half = t.length / 2;
  if (Number.isInteger(half) && t.slice(0, half) === t.slice(half)) t = t.slice(0, half);
  t = t.replace(/^(.+?)\s*\1$/, '$1');
  return /^(missing name|unknown)$/i.test(t) ? '' : t;
}

/** Commons file info: a 640px rendition and its licence metadata. */
async function commons(file) {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  Object.entries({
    action: 'query',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiurlwidth: 640,
    titles: `File:${file}`,
    format: 'json',
    formatversion: 2,
  }).forEach(([k, v]) => u.searchParams.set(k, v));
  const page = (await json(u)).query.pages[0];
  const info = page?.imageinfo?.[0];
  // A file missing from Commons is a local en.wikipedia upload, i.e. fair use.
  if (page?.missing || !info) throw new Error(`${file} is not on Commons (likely non-free)`);
  const m = info.extmetadata ?? {};
  const license = strip(m.LicenseShortName?.value);
  if (!license || /fair use|non-free/i.test(license)) throw new Error(`${file}: licence "${license}" is not free`);
  return {
    url: info.thumburl ?? info.url,
    file,
    page: info.descriptionurl,
    author: strip(m.Artist?.value) || 'Unknown author',
    license,
    licenseUrl: m.LicenseUrl?.value ?? null,
  };
}

const { people } = load();
let failed = 0;
for (const p of people.values()) {
  const target = join(OUT, `${p.slug}.webp`);
  if (ONLY.size ? !ONLY.has(p.slug) : existsSync(target) && credits[p.slug] && !FORCE) continue;
  try {
    const file = p.image ?? (await leadImage(p.wikipedia));
    const meta = await commons(file);
    const cached = join(CACHE, `${p.slug}-${encodeURIComponent(file)}`);
    let body;
    if (existsSync(cached)) body = readFileSync(cached);
    else {
      const res = await fetch(meta.url, { headers: { 'User-Agent': UA } });
      if (!res.ok) throw new Error(`${res.status} ${meta.url}`);
      body = Buffer.from(await res.arrayBuffer());
      writeFileSync(cached, body);
      await new Promise((r) => setTimeout(r, 400));
    }
    const image = sharp(body, { autoOrient: true });
    // `focus` {x, y, zoom}: the face's centre as a fraction of the original
    // and how many times smaller than the short side the square is.
    if (p.focus) {
      const m = await image.metadata();
      const { width, height } = m.autoOrient ?? m;
      const size = Math.round(Math.min(width, height) / (p.focus.zoom ?? 1));
      const clamp = (v, max) => Math.max(0, Math.min(Math.round(v), max));
      image.extract({
        left: clamp(p.focus.x * width - size / 2, width - size),
        top: clamp(p.focus.y * height - size / 2, height - size),
        width: size,
        height: size,
      });
    }
    await image.resize(320, 320, { fit: 'cover', position: sharp.strategy.attention }).webp({ quality: 74 }).toFile(target);
    delete meta.url;
    if (p.credit) meta.author = p.credit;
    credits[p.slug] = meta;
    console.log(`wrote: ${p.slug}  (${meta.license})`);
  } catch (err) {
    failed += 1;
    console.error(`failed: ${p.slug}: ${err.message}`);
  }
}
const sorted = Object.fromEntries(
  Object.entries(credits)
    .filter(([k]) => people.has(k))
    .sort(([a], [b]) => a.localeCompare(b)),
);
writeFileSync(CREDITS, `${JSON.stringify(sorted, null, 2)}\n`);
process.exit(failed ? 1 : 0);
