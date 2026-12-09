// The quote reader: browse, favorite, copy, share, save as image, keys.
import { saveCard } from './card';
import { favorites, locale, toggleFavorite, typing } from './store';

const stage = document.querySelector<HTMLElement>('[data-stage]');
const bar = document.querySelector<HTMLElement>('.actions');
const toast = bar?.querySelector<HTMLElement>('.toast');
const ja = locale() === 'ja';
const say = {
  copied: ja ? 'コピーしました' : 'Copied',
  linked: ja ? 'リンクをコピーしました' : 'Link copied',
  saved: ja ? '画像を保存しました' : 'Image saved',
  failed: ja ? 'コピーできませんでした。テキストを選択してコピーしてください。' : 'Could not copy. Select the text and copy it instead.',
  fav: ja ? 'お気に入り' : 'Favorite',
  unfav: ja ? 'お気に入りから外す' : 'Remove favorite',
};

const all = () => [...document.querySelectorAll<HTMLElement>('.reading')];
const current = () => all().find((a) => !a.hidden) ?? all()[0];

let timer = 0;
function notify(msg: string) {
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('on');
  clearTimeout(timer);
  timer = window.setTimeout(() => toast.classList.remove('on'), 2200);
}

function syncFav() {
  const btn = bar?.querySelector<HTMLButtonElement>('[data-act="fav"]');
  const a = current();
  if (!btn || !a) return;
  const on = favorites().has(a.dataset.id!);
  btn.setAttribute('aria-pressed', String(on));
  btn.querySelector('.vh')!.textContent = on ? say.unfav : say.fav;
}

/** Quote ids in the order the list currently shows them (filters applied). */
function visibleIds(): string[] {
  const rows = [...document.querySelectorAll<HTMLElement>('[data-rows] > .row')].filter((r) => !r.hidden);
  return rows.length ? rows.map((r) => r.dataset.id!) : all().map((a) => a.dataset.id!);
}

export function show(id: string) {
  const target = all().find((a) => a.dataset.id === id);
  if (!target || !stage) return;
  for (const a of all()) a.hidden = a !== target;
  const img = target.querySelector('img');
  if (img) img.loading = 'eager';
  syncFav();
}

function step(by: number) {
  const ids = visibleIds();
  const i = ids.indexOf(current().dataset.id!);
  show(ids[(i + by + ids.length) % ids.length] ?? ids[0]);
}

function shuffle() {
  const ids = visibleIds().filter((id) => id !== current().dataset.id);
  if (ids.length) show(ids[Math.floor(Math.random() * ids.length)]);
}

function plain(a: HTMLElement) {
  const text = a.querySelector('blockquote')!.textContent!.trim();
  return { text, name: a.dataset.name!, source: a.dataset.source!, url: new URL(a.dataset.permalink!, location.href).href };
}

async function copy() {
  const { text, name, source, url } = plain(current());
  const body = ja ? `「${text}」\n— ${name}（${source}）\n${url}` : `“${text}”\n— ${name}, ${source}\n${url}`;
  try {
    await navigator.clipboard.writeText(body);
    notify(say.copied);
  } catch {
    notify(say.failed);
  }
}

async function share() {
  const { text, name, url } = plain(current());
  if (navigator.share) {
    try {
      await navigator.share({ title: name, text: ja ? `「${text}」— ${name}` : `“${text}” — ${name}`, url });
    } catch {}
    return;
  }
  try {
    await navigator.clipboard.writeText(url);
    notify(say.linked);
  } catch {
    notify(say.failed);
  }
}

async function image() {
  const a = current();
  const p = plain(a);
  await saveCard({ ...p, portrait: a.dataset.portrait!, id: a.dataset.id!, ja });
  notify(say.saved);
}

function fav() {
  toggleFavorite(current().dataset.id!);
}

if (bar) {
  bar.addEventListener('click', (e) => {
    const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'prev') step(-1);
    else if (act === 'next') step(1);
    else if (act === 'shuffle') shuffle();
    else if (act === 'fav') fav();
    else if (act === 'copy') copy();
    else if (act === 'share') share();
    else if (act === 'image') image();
  });
  document.addEventListener('kotodama:favs', syncFav);
  syncFav();

  const today = document.querySelector('[data-today]');
  if (today) today.textContent = new Intl.DateTimeFormat(ja ? 'ja-JP' : 'en-US', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date());

  const keys = document.querySelector<HTMLDialogElement>('[data-keys]');
  document.addEventListener('keydown', (e) => {
    if (typing(e) || document.querySelector('dialog[open]')) return;
    const browse = !!bar.querySelector('[data-act="next"]');
    if (browse && (e.key === 'ArrowRight' || e.key === 'j')) step(1);
    else if (browse && (e.key === 'ArrowLeft' || e.key === 'k')) step(-1);
    else if (browse && e.key === 'r') shuffle();
    else if (e.key === 'f') fav();
    else if (e.key === 'c') copy();
    else if (e.key === '?' && keys) keys.showModal();
    else return;
    e.preventDefault();
  });
}
