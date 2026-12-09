// The index: one field at a time, kept in the address as ?field=….
import { show } from './reader';

const rows = [...document.querySelectorAll<HTMLElement>('[data-rows] > .row')];
const buttons = [...document.querySelectorAll<HTMLButtonElement>('button[data-field]')];

let field = new URLSearchParams(location.search).get('field') ?? '';
if (!buttons.some((b) => b.dataset.field === field)) field = '';

function apply() {
  for (const r of rows) r.hidden = !!field && r.dataset.field !== field;
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.field === field));
  const url = new URL(location.href);
  if (field) url.searchParams.set('field', field);
  else url.searchParams.delete('field');
  history.replaceState(null, '', url);
}

for (const b of buttons) {
  b.addEventListener('click', () => {
    field = b.dataset.field!;
    apply();
    // Keep the reader inside the chosen field, so previous / next stay in it.
    const first = rows.find((r) => !r.hidden);
    if (first) show(first.dataset.id!);
  });
}
apply();
