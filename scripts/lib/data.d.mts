export const ROOT: string;
export type Locale = 'en' | 'ja';
export type Text = Record<Locale, string>;
export interface Person {
  slug: string;
  name: Text;
  field: string;
  life: string;
  wikipedia: string;
  wikiquote: string;
  wikiquote_ja?: string;
  image?: string;
  credit?: string;
  focus?: { x: number; y: number; zoom?: number };
}
export interface Quote {
  id: string;
  person: string;
  wikiquote?: string;
  text: Text;
  original?: { lang: string; text: string };
  source: Text;
  note?: Text;
  check?: string;
  topics: string[];
}
export function load(): { fields: Record<string, Text>; people: Map<string, Person>; quotes: Quote[] };
export function check(text: string): ReturnType<typeof load>;
