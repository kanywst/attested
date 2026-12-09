# Attested

Sayings from scientists, philosophers, writers, artists, musicians, film makers, founders, engineers, athletes, leaders, designers and strategists, each shown with a portrait and traced to where it was said. English by default, Japanese at `/ja/`. In scholarship, a saying is attested when it is found in a real source; that is the bar for every quote here.

Site: <https://kanywst.github.io/attested/> ([日本語](https://kanywst.github.io/attested/ja/))

## What makes it different

- Every quote is checked against the speaker's English Wikiquote page by `scripts/verify-quotes.mjs`. A quote that only appears under Disputed or Misattributed, or not at all, fails the check. Japanese originals are also checked against Japanese Wikiquote.
- Quotes first said in another language show the original under the translation (French, German, Latin, Greek, Classical Chinese, Dutch). On the Japanese site, quotes first said in English show the English original.
- On the Japanese site, the quote of the day is set vertically when it is short enough.
- Portraits come only from Wikimedia Commons under a free licence or in the public domain. Fair-use images on Wikipedia are refused by the fetch script. Authors and licences are listed on the About page.
- Favorites stay in the browser (localStorage). No accounts, no tracking, no ads.
- Keyboard: `←` `→` move, `r` shuffle, `f` favorite, `c` copy, `/` search, `?` shortcuts.
- Any quote can be saved as a 1080×1350 image.

## Layout

| Path | What it is |
| --- | --- |
| `data/quotes.yaml` | The only file to edit by hand: fields, people, quotes |
| `data/portraits.json` | Portrait credits, written by `fetch:portraits` |
| `data/links.json` | Japanese Wikipedia titles, written by `scripts/fetch-links.mjs` |
| `public/portraits/` | 320px square portraits, committed |
| `scripts/` | Data checks, fetchers and the share image |
| `src/` | The Astro site |

## Commands

```bash
npm ci
npm run validate          # structure of quotes.yaml, every portrait and credit present
npm run verify:quotes     # every quote against Wikiquote (needs network)
npm run fetch:portraits -- <slug>   # fetch or redo one portrait (needs network)
npm run build             # static site into dist/
npm run check:dist        # every internal link in dist/ resolves
npm run check             # astro check (types)
npm run dev
```

## Adding a quote

1. Find the quote on the speaker's English Wikiquote page, with its source, outside Disputed and Misattributed.
2. Add the person (if new) and the quote to `data/quotes.yaml`. Use the page's wording for `text.en`; when the wording differs between translations, set `check` to a phrase from the page.
3. Run `npm run verify:quotes` and `npm run fetch:portraits -- <slug>`. If the face is cut off, set `focus` and run the fetch again.
4. Run `npm run validate`, `npm run build` and `npm run check:dist`.

## Licence

Site code: MIT. Portraits keep their own licences, listed on the About page. Quotations are short excerpts cited to their sources. Fonts (Bodoni Moda, Schibsted Grotesk, Shippori Mincho B1, Zen Kaku Gothic New) are under the SIL Open Font License.
