import credits from '../../data/portraits.json';
import links from '../../data/links.json';
import yamlText from '../../data/quotes.yaml?raw';
import { check, type Locale, type Person, type Quote } from '../../scripts/lib/data.mjs';

export type { Locale, Person, Quote };

const data = check(yamlText);
export const fields = data.fields;
export const people = data.people;
export const quotes = data.quotes;
export const fieldOrder = Object.keys(fields);

export interface Credit {
  file: string;
  page: string;
  author: string;
  license: string;
  licenseUrl: string | null;
}
export const portraitCredits = credits as Record<string, Credit>;

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');

/** Site-relative URL for a path in a locale; `path` has no leading slash. */
export function href(locale: Locale, path = ''): string {
  return `${BASE}${locale === 'ja' ? 'ja/' : ''}${path}`;
}

/** The same page in the other locale. */
export function counterpart(locale: Locale, path: string): string {
  return href(locale === 'en' ? 'ja' : 'en', path);
}

export const asset = (path: string) => `${BASE}${path}`;
export const portrait = (slug: string) => asset(`portraits/${slug}.webp`);

export const langName: Record<string, { en: string; ja: string }> = {
  en: { en: 'English', ja: '英語' },
  ja: { en: 'Japanese', ja: '日本語' },
  fr: { en: 'French', ja: 'フランス語' },
  de: { en: 'German', ja: 'ドイツ語' },
  la: { en: 'Latin', ja: 'ラテン語' },
  grc: { en: 'Ancient Greek', ja: '古代ギリシャ語' },
  zh: { en: 'Classical Chinese', ja: '漢文' },
  nl: { en: 'Dutch', ja: 'オランダ語' },
};

/**
 * What a quote shows in a locale: the main text, and the original-language
 * line under it when the main text is a translation.
 */
export function render(q: Quote, locale: Locale) {
  const main = q.text[locale];
  let original: { lang: string; text: string } | null = null;
  if (locale === 'en') {
    if (q.original && q.original.lang !== 'en') original = q.original;
  } else if (q.original?.lang !== 'ja') {
    original = q.original ?? { lang: 'en', text: q.text.en };
  }
  return { main, original, isOriginal: !original };
}

/** Wikipedia article in the reader's language, falling back to English. */
export function wikipedia(p: Person, locale: Locale) {
  const ja = (links as Record<string, string>)[p.slug];
  return locale === 'ja' && ja ? `https://ja.wikipedia.org/wiki/${encodeURIComponent(ja)}` : `https://en.wikipedia.org/wiki/${encodeURIComponent(p.wikipedia)}`;
}

export const quotesBy = (slug: string) => quotes.filter((q) => q.person === slug);

export function wikiquoteUrl(q: Quote) {
  return `https://en.wikiquote.org/wiki/${encodeURIComponent(q.wikiquote ?? people.get(q.person)!.wikiquote)}`;
}

export const t = {
  en: {
    site: 'Commonplace',
    sep: ', ',
    tagline: 'Quotes worth keeping, each traced to its source.',
    nav: { quotes: 'Quotes', people: 'People', about: 'About' },
    switchTo: '日本語',
    switchLabel: 'Read this page in Japanese',
    prev: 'Previous',
    next: 'Next',
    today: 'Quote of the day',
    browse: 'Browse quotes',
    link: 'Link',
    fields: 'Fields',
    checked: 'Checked against Wikiquote',
    all: 'All',
    count: (n: number) => `${n} ${n === 1 ? 'quote' : 'quotes'}`,
    morefrom: (name: string) => `More from ${name}`,
    inField: (f: string) => `More in ${f}`,
    allQuotes: 'All quotes',
    peopleTitle: 'People',
    peopleLead: (n: number) => `${n} people, grouped by what they did.`,
    wikipedia: 'Wikipedia',
    wikiquote: 'Wikiquote',
    photo: 'Portrait',
    notFound: 'There is no page here. The quote may have moved.',
    home: 'Go to all quotes',
  },
  ja: {
    site: 'Commonplace',
    sep: '、',
    tagline: '残しておきたい言葉を、出典まで確かめて。',
    nav: { quotes: '名言', people: '人物', about: 'このサイトについて' },
    switchTo: 'English',
    switchLabel: 'このページを英語で読む',
    prev: '前へ',
    next: '次へ',
    today: '今日の言葉',
    browse: '言葉をめくる',
    link: 'リンク',
    fields: '分野',
    checked: 'Wikiquote で照合済み',
    all: 'すべて',
    count: (n: number) => `${n} 件`,
    morefrom: (name: string) => `${name}の言葉`,
    inField: (f: string) => `${f}の言葉`,
    allQuotes: 'すべての言葉',
    peopleTitle: '人物',
    peopleLead: (n: number) => `${n} 人を、分野ごとに。`,
    wikipedia: 'Wikipedia',
    wikiquote: 'Wikiquote',
    photo: '肖像',
    notFound: 'このページはありません。言葉の場所が変わったのかもしれません。',
    home: 'すべての言葉へ',
  },
} as const;

export type Strings = (typeof t)[Locale];
