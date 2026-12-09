#!/usr/bin/env node
// Japanese Wikipedia title for each person, from English Wikipedia's language
// links, written to data/links.json. People without a ja article are left out.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { load, ROOT } from './lib/data.mjs';

const UA = 'commonplace-links/0.1 (https://github.com/kanywst/commonplace)';
const { people } = load();
const out = {};
const list = [...people.values()];
for (let i = 0; i < list.length; i += 40) {
  const batch = list.slice(i, i + 40);
  const u = new URL('https://en.wikipedia.org/w/api.php');
  const params = {
    action: 'query',
    prop: 'langlinks',
    lllang: 'ja',
    lllimit: 'max',
    redirects: 1,
    format: 'json',
    formatversion: 2,
    titles: batch.map((p) => p.wikipedia.replace(/_/g, ' ')).join('|'),
  };
  Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
  const res = await (await fetch(u, { headers: { 'User-Agent': UA } })).json();
  const resolve = new Map();
  for (const r of [...(res.query.normalized ?? []), ...(res.query.redirects ?? [])]) resolve.set(r.from, r.to);
  const byTitle = new Map(res.query.pages.map((pg) => [pg.title, pg.langlinks?.[0]?.title]));
  for (const p of batch) {
    let t = p.wikipedia.replace(/_/g, ' ');
    while (resolve.has(t)) t = resolve.get(t);
    const ja = byTitle.get(t);
    if (ja) out[p.slug] = ja;
    else console.error(`no ja article: ${p.slug}`);
  }
}
writeFileSync(join(ROOT, 'data', 'links.json'), `${JSON.stringify(Object.fromEntries(Object.entries(out).sort()), null, 2)}\n`);
console.log(`wrote ${Object.keys(out).length} links`);
