// The home reader: previous / next, and the arrow keys.
const stage = document.querySelector<HTMLElement>('[data-stage]');
const here = document.querySelector<HTMLAnchorElement>('[data-here]');

const all = () => [...(stage?.querySelectorAll<HTMLElement>(':scope > .reading') ?? [])];
const current = () => all().find((a) => !a.hidden) ?? all()[0];

/** Quote ids in the order the list shows them, with the field filter applied. */
function visibleIds(): string[] {
  const rows = [...document.querySelectorAll<HTMLElement>('[data-rows] > .row')].filter((r) => !r.hidden);
  return rows.length ? rows.map((r) => r.dataset.id!) : all().map((a) => a.dataset.id!);
}

export function show(id: string) {
  const target = all().find((a) => a.dataset.id === id);
  if (!target) return;
  for (const a of all()) a.hidden = a !== target;
  const img = target.querySelector('img');
  if (img) img.loading = 'eager';
  if (here) here.href = target.dataset.permalink!;
}

function step(by: number) {
  const ids = visibleIds();
  const i = ids.indexOf(current().dataset.id!);
  show(ids[(i + by + ids.length) % ids.length] ?? ids[0]);
}

if (stage) {
  show(current().dataset.id!);
  document.querySelector('.step')?.addEventListener('click', (e) => {
    const by = (e.target as HTMLElement).closest<HTMLElement>('[data-step]')?.dataset.step;
    if (by) step(Number(by));
  });
  document.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement;
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === 'j') step(1);
    else if (e.key === 'ArrowLeft' || e.key === 'k') step(-1);
    else return;
    e.preventDefault();
  });
}
