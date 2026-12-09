#!/usr/bin/env node
/**
 * Checks every quote in data/quotes.yaml against the speaker's English
 * Wikiquote page: the quote (or its `check` phrase) must appear on the page,
 * and not under a Disputed / Misattributed heading.
 *
 * Pages are cached in .cache/wikiquote/; pass --refresh to refetch.
 * Exit code 1 when any quote fails.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { load, ROOT } from './lib/data.mjs';

const CACHE = join(ROOT, '.cache', 'wikiquote');
const UA = 'commonplace-verify/0.1 (https://github.com/kanywst/commonplace)';
const REFRESH = process.argv.includes('--refresh');
const VERBOSE = process.argv.includes('--verbose');
mkdirSync(CACHE, { recursive: true });

async function raw(title, depth = 0, host = 'en') {
  const file = join(CACHE, host === 'en' ? '' : host, `${encodeURIComponent(title)}.wiki`);
  mkdirSync(join(CACHE, host === 'en' ? '' : host), { recursive: true });
  let text;
  if (existsSync(file) && !REFRESH) {
    text = readFileSync(file, 'utf8');
  } else {
    const url = `https://${host}.wikiquote.org/w/index.php?title=${encodeURIComponent(title)}&action=raw`;
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) throw new Error(`${res.status} ${title}`);
    text = await res.text();
    writeFileSync(file, text);
  }
  const redirect = text.match(/^#REDIRECT\s*\[\[([^\]#]+)/i);
  if (redirect && depth < 3) return raw(redirect[1].trim().replace(/ /g, '_'), depth + 1, host);
  return text;
}

export function normalize(s) {
  return s
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/'{2,}/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[‘’`´]/g, "'")
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9']+/g, ' ')
    .replace(/'/g, '')
    .trim();
}

/** Japanese text with spacing and punctuation removed, for substring checks. */
const normalizeJa = (s) => s.normalize('NFKC').replace(/[\s、。,.「」『』・:：*'[\]]/g, '');

const BAD = /disputed|misattribut|attributed to others|about|sayings of others|apocryphal/i;

const { people, quotes } = load();
let failed = 0;
for (const q of quotes) {
  const p = people.get(q.person);
  let page;
  try {
    page = await raw(q.wikiquote ?? p.wikiquote);
  } catch (err) {
    failed += 1;
    console.log(`MISS  ${q.id}: ${err.message}`);
    continue;
  }
  const needle = normalize(q.check ?? q.text.en);
  // Walk the page heading by heading so we know which section a hit is in.
  // Heading path, e.g. "Quotes about X > 1990s", so a hit nested under a
  // Disputed or "about" heading is caught at any depth.
  const stack = [];
  let section = '(lead)';
  let hit = null;
  let cite = '';
  const lines = page.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const h = line.match(/^(={2,})\s*(.*?)\s*={2,}\s*(<!--.*-->)?\s*$/);
    if (h) {
      stack.length = h[1].length - 2;
      stack[h[1].length - 2] = normalize(h[2]);
      section = stack.filter(Boolean).join(' > ');
      continue;
    }
    // Image captions repeat a quote without its citation; skip them.
    if (/^\[\[(File|Image):/i.test(line)) continue;
    if (normalize(line).includes(needle)) {
      hit = section;
      // The citation is the first "**" line under the quote.
      cite = lines.slice(i + 1, i + 4).find((l) => /^\*\*|^::/.test(l)) ?? '';
      if (!BAD.test(section)) break;
    }
  }
  // A Japanese original must appear on the Japanese page (or, failing that,
  // on the English one, which often quotes the original too).
  let ja = '';
  if (q.original?.lang === 'ja') {
    const jaPage = p.wikiquote_ja ? await raw(p.wikiquote_ja, 0, 'ja') : page;
    if (!normalizeJa(jaPage).includes(normalizeJa(q.original.text))) {
      failed += 1;
      console.log(`MISS  ${q.id}: Japanese original not found on ${p.wikiquote_ja ?? p.wikiquote}`);
      continue;
    }
    ja = ' +ja';
  }
  if (!hit) {
    failed += 1;
    console.log(`MISS  ${q.id} (${p.wikiquote}): "${q.check ?? q.text.en}"`);
  } else if (BAD.test(hit)) {
    failed += 1;
    console.log(`BAD   ${q.id}: found only under "${hit}"`);
  } else {
    console.log(`ok    ${q.id}  [${hit}]${ja}`);
    if (VERBOSE) console.log(`        ours: ${q.source.en}\n        page: ${cite.slice(0, 200)}`);
  }
}
console.log(`\n${quotes.length - failed}/${quotes.length} verified`);
process.exit(failed ? 1 : 0);
