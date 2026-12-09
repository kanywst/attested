// Favorites and preferences live in localStorage; nothing leaves the browser.
const FAVS = 'attested:favs';

export function favorites(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(FAVS) ?? '[]'));
  } catch {
    return new Set();
  }
}

export function toggleFavorite(id: string): boolean {
  const favs = favorites();
  const on = !favs.has(id);
  if (on) favs.add(id);
  else favs.delete(id);
  try {
    localStorage.setItem(FAVS, JSON.stringify([...favs]));
  } catch {}
  document.dispatchEvent(new CustomEvent('attested:favs', { detail: { id, on } }));
  return on;
}

export const locale = () => (document.documentElement.lang === 'ja' ? 'ja' : 'en');

/** True when a key press belongs to a text field or carries a modifier. */
export function typing(e: KeyboardEvent) {
  const el = e.target as HTMLElement;
  return e.metaKey || e.ctrlKey || e.altKey || el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
}
