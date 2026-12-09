// Site-wide: theme toggle and remembering the chosen language.
const root = document.documentElement;

document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try {
    localStorage.setItem('attested:theme', root.dataset.theme);
  } catch {}
});

// Following the language link is an explicit choice; remember it so the home
// page opens in that language next time. Nothing is guessed from the browser.
document.querySelector<HTMLAnchorElement>('a[data-lang]')?.addEventListener('click', (e) => {
  try {
    localStorage.setItem('attested:lang', (e.currentTarget as HTMLElement).dataset.lang!);
  } catch {}
});
