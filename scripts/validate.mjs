#!/usr/bin/env node
// Structural check of data/quotes.yaml plus every portrait and credit being present.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load, ROOT } from './lib/data.mjs';

const { people, quotes } = load();
const credits = JSON.parse(readFileSync(join(ROOT, 'data', 'portraits.json'), 'utf8'));
const problems = [];
for (const slug of people.keys()) {
  if (!existsSync(join(ROOT, 'public', 'portraits', `${slug}.webp`))) problems.push(`${slug}: no portrait (npm run fetch:portraits -- ${slug})`);
  if (!credits[slug]) problems.push(`${slug}: no credit in data/portraits.json`);
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`ok: ${people.size} people, ${quotes.length} quotes`);
