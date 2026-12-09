import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Loads data/quotes.yaml and checks its structure; throws on any problem. */
export function load() {
  return check(readFileSync(join(ROOT, 'data', 'quotes.yaml'), 'utf8'));
}

/** Parses the YAML text of data/quotes.yaml and checks its structure. */
export function check(text) {
  const doc = parse(text);
  const problems = [];
  const people = new Map();
  for (const p of doc.people) {
    if (people.has(p.slug)) problems.push(`duplicate person ${p.slug}`);
    if (!doc.fields[p.field]) problems.push(`${p.slug}: unknown field ${p.field}`);
    for (const k of ['en', 'ja']) if (!p.name?.[k]) problems.push(`${p.slug}: missing name.${k}`);
    for (const k of ['life', 'wikipedia', 'wikiquote']) if (!p[k]) problems.push(`${p.slug}: missing ${k}`);
    people.set(p.slug, p);
  }
  const ids = new Set();
  const used = new Set();
  for (const q of doc.quotes) {
    if (ids.has(q.id)) problems.push(`duplicate quote ${q.id}`);
    ids.add(q.id);
    if (!/^[a-z0-9-]+$/.test(q.id)) problems.push(`${q.id}: id must be kebab-case`);
    if (!people.has(q.person)) problems.push(`${q.id}: unknown person ${q.person}`);
    used.add(q.person);
    for (const k of ['en', 'ja']) {
      if (!q.text?.[k]) problems.push(`${q.id}: missing text.${k}`);
      if (!q.source?.[k]) problems.push(`${q.id}: missing source.${k}`);
    }
    if (q.original && !(q.original.lang && q.original.text)) problems.push(`${q.id}: original needs lang and text`);
    if (!Array.isArray(q.topics) || !q.topics.length) problems.push(`${q.id}: needs topics`);
  }
  for (const slug of people.keys()) if (!used.has(slug)) problems.push(`${slug}: has no quotes`);
  if (problems.length) throw new Error(problems.join('\n'));
  return { fields: doc.fields, people, quotes: doc.quotes };
}
