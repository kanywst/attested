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
    site: 'Kotodama',
    sep: ', ',
    tagline: 'Sayings from scientists, artists, athletes and leaders, each traced to where it was said.',
    nav: { quotes: 'Quotes', people: 'People', about: 'About' },
    switchTo: '日本語',
    switchLabel: 'Read this page in Japanese',
    theme: 'Switch light or dark',
    prev: 'Previous',
    next: 'Next',
    shuffle: 'Shuffle',
    copy: 'Copy',
    copied: 'Copied',
    share: 'Share',
    shared: 'Link copied',
    image: 'Save image',
    fav: 'Favorite',
    unfav: 'Remove favorite',
    checked: 'Checked against Wikiquote',
    original: (lang: string) => `Original, ${langName[lang]?.en ?? lang}`,
    search: 'Search',
    searchLabel: 'Search quotes or people',
    all: 'All',
    favorites: 'Favorites',
    empty: 'No quotes match. Clear the search or pick another field.',
    emptyFavs: 'No favorites yet. Use the heart on any quote to keep it here.',
    count: (n: number) => `${n} ${n === 1 ? 'quote' : 'quotes'}`,
    keys: 'Keyboard shortcuts',
    keyList: [
      ['← →', 'Previous or next quote'],
      ['r', 'Shuffle'],
      ['f', 'Favorite'],
      ['c', 'Copy'],
      ['/', 'Search'],
      ['?', 'Show these shortcuts'],
    ],
    close: 'Close',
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
    site: 'Kotodama',
    sep: '、',
    tagline: '科学者、芸術家、アスリート、指導者たちの言葉。どれも、どこで語られたかまで確かめてあります。',
    nav: { quotes: '名言', people: '人物', about: 'このサイトについて' },
    switchTo: 'English',
    switchLabel: 'このページを英語で読む',
    theme: 'ライト／ダークを切り替え',
    prev: '前へ',
    next: '次へ',
    shuffle: 'シャッフル',
    copy: 'コピー',
    copied: 'コピーしました',
    share: '共有',
    shared: 'リンクをコピーしました',
    image: '画像で保存',
    fav: 'お気に入り',
    unfav: 'お気に入りから外す',
    checked: 'Wikiquote で照合済み',
    original: (lang: string) => `原文（${langName[lang]?.ja ?? lang}）`,
    search: '検索',
    searchLabel: '言葉や人物を検索',
    all: 'すべて',
    favorites: 'お気に入り',
    empty: '該当する言葉がありません。検索語を消すか、別の分野を選んでください。',
    emptyFavs: 'お気に入りはまだありません。言葉のハートを押すとここに残ります。',
    count: (n: number) => `${n} 件`,
    keys: 'キーボード操作',
    keyList: [
      ['← →', '前の言葉／次の言葉'],
      ['r', 'シャッフル'],
      ['f', 'お気に入り'],
      ['c', 'コピー'],
      ['/', '検索'],
      ['?', 'この一覧を表示'],
    ],
    close: '閉じる',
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
