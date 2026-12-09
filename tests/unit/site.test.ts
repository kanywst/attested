import { describe, expect, it } from 'vitest';
import { counterpart, href, people, quotes, render, wikipedia, wikiquoteUrl } from '../../src/lib/site';

describe('href / counterpart', () => {
  it('prefixes Japanese pages with ja/', () => {
    expect(href('en', 'people/')).toMatch(/\/people\/$/);
    expect(href('ja', 'people/')).toMatch(/\/ja\/people\/$/);
  });

  it('maps a page to the same page in the other language', () => {
    expect(counterpart('en', 'q/x/')).toBe(href('ja', 'q/x/'));
    expect(counterpart('ja', 'q/x/')).toBe(href('en', 'q/x/'));
  });
});

describe('render', () => {
  it('shows the English original line only for non-English originals', () => {
    for (const q of quotes) {
      const { original } = render(q, 'en');
      if (!q.original || q.original.lang === 'en') expect(original, q.id).toBeNull();
      else expect(original?.lang, q.id).toBe(q.original.lang);
    }
  });

  it('never shows a Japanese original under Japanese text', () => {
    for (const q of quotes) {
      const r = render(q, 'ja');
      if (q.original?.lang === 'ja') expect(r.original, q.id).toBeNull();
      else expect(r.original, q.id).not.toBeNull();
    }
  });
});

describe('links', () => {
  it('points every quote at an en.wikiquote.org page', () => {
    for (const q of quotes) expect(wikiquoteUrl(q)).toMatch(/^https:\/\/en\.wikiquote\.org\/wiki\/[^/]+$/);
  });

  it('falls back to English Wikipedia', () => {
    for (const p of people.values()) {
      expect(wikipedia(p, 'en')).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
      expect(wikipedia(p, 'ja')).toMatch(/^https:\/\/(ja|en)\.wikipedia\.org\/wiki\//);
    }
  });
});
