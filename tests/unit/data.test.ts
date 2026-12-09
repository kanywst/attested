import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import { check } from '../../scripts/lib/data.mjs';

const text = readFileSync(new URL('../../data/quotes.yaml', import.meta.url), 'utf8');
const doc = parse(text);

/** The real data with one change applied, as YAML text. */
function mutate(change: (d: typeof doc) => void) {
  const d = structuredClone(doc);
  change(d);
  return stringify(d);
}

describe('data/quotes.yaml', () => {
  it('passes its own checks', () => {
    const { people, quotes } = check(text);
    expect(people.size).toBeGreaterThan(0);
    expect(quotes.length).toBeGreaterThanOrEqual(people.size);
  });

  it('has both languages for every quote and source', () => {
    for (const q of doc.quotes) {
      expect(q.text.en.trim(), q.id).not.toBe('');
      expect(q.text.ja.trim(), q.id).not.toBe('');
      expect(q.source.en.trim(), q.id).not.toBe('');
      expect(q.source.ja.trim(), q.id).not.toBe('');
    }
  });

  it('keeps a portrait for every person', () => {
    const credits = JSON.parse(readFileSync(new URL('../../data/portraits.json', import.meta.url), 'utf8'));
    for (const p of doc.people) expect(credits[p.slug], p.slug).toBeTruthy();
  });
});

describe('check()', () => {
  it('rejects a duplicate quote id', () => {
    expect(() => check(mutate((d) => d.quotes.push({ ...d.quotes[0] })))).toThrow(/duplicate quote/);
  });

  it('rejects a quote by an unknown person', () => {
    expect(() => check(mutate((d) => (d.quotes[0].person = 'nobody')))).toThrow(/unknown person nobody/);
  });

  it('rejects a missing Japanese text', () => {
    expect(() => check(mutate((d) => delete d.quotes[0].text.ja))).toThrow(/missing text\.ja/);
  });

  it('rejects an id that is not kebab-case', () => {
    expect(() => check(mutate((d) => (d.quotes[0].id = 'Not_Kebab')))).toThrow(/kebab-case/);
  });

  it('rejects a person with no quotes', () => {
    expect(() => check(mutate((d) => d.people.push({ ...d.people[0], slug: 'lonely', name: { en: 'Lonely', ja: '孤独' } })))).toThrow(/lonely: has no quotes/);
  });

  it('rejects an unknown field', () => {
    expect(() => check(mutate((d) => (d.people[0].field = 'astrology')))).toThrow(/unknown field astrology/);
  });
});
