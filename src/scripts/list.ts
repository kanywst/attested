// The quote list: field filter, search, favorites.
import { show } from './reader';
import { favorites, toggleFavorite, typing } from './store';

const rows = [...document.querySelectorAll<HTMLElement>('[data-rows] > .row')];
const search = document.querySelector<HTMLInputElement>('#search')!;
const buttons = [...document.querySelectorAll<HTMLButtonElement>('button[data-field]')];
const count = document.querySelector<HTMLElement>('[data-count]')!;
const empty = document.querySelector<HTMLElement>('[data-empty]')!;
const emptyFav = document.querySelector<HTMLElement>('[data-empty-fav]')!;
const favCount = document.querySelector<HTMLElement>('[data-fav-count]')!;

const params = new URLSearchParams(location.search);
let field = params.get('field') ?? '';
if (!buttons.some((b) => b.dataset.field === field)) field = '';

function apply() {
  const favs = favorites();
  const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let n = 0;
  for (const r of rows) {
    const inField = field === '__fav' ? favs.has(r.dataset.id!) : !field || r.dataset.field === field;
    const hit = words.every((w) => r.dataset.search!.includes(w));
    r.hidden = !(inField && hit);
    if (!r.hidden) n += 1;
    const on = favs.has(r.dataset.id!);
    r.querySelector('.fav')!.setAttribute('aria-pressed', String(on));
  }
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.field === field));
  count.textContent = count.dataset.template!.replace('999', String(n));
  favCount.textContent = String(favs.size);
  emptyFav.hidden = !(n === 0 && field === '__fav' && !words.length);
  empty.hidden = n !== 0 || !emptyFav.hidden;
  // Keep the address shareable: ?field=… reopens the same filter.
  const url = new URL(location.href);
  if (field && field !== '__fav') url.searchParams.set('field', field);
  else url.searchParams.delete('field');
  history.replaceState(null, '', url);
}

for (const b of buttons) {
  b.addEventListener('click', () => {
    field = b.dataset.field!;
    apply();
    // Bring the reader in line with the filter, so ← → stay inside it.
    const first = rows.find((r) => !r.hidden);
    if (first) show(first.dataset.id!);
  });
}
search.addEventListener('input', apply);
search.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    search.value = '';
    apply();
    search.blur();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !typing(e)) {
    e.preventDefault();
    search.focus();
  }
});
for (const r of rows) {
  r.querySelector('.fav')!.addEventListener('click', () => toggleFavorite(r.dataset.id!));
}
document.addEventListener('attested:favs', apply);
apply();
