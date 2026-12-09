# Commonplace

[![CI](https://github.com/kanywst/commonplace/actions/workflows/ci.yml/badge.svg)](https://github.com/kanywst/commonplace/actions/workflows/ci.yml)

Quotes worth keeping, each traced to its source.

<https://kanywst.github.io/commonplace/>

Every quote has to appear on the speaker's English Wikiquote page, with a source, and not under Disputed or Misattributed. `npm run verify:quotes` checks all of them against the live pages, and a weekly workflow runs it again.

## Adding a quote

1. Find it on the speaker's English Wikiquote page, with its source.
2. Add it (and the person, if new) to `data/quotes.yaml`.
3. Run `npm run verify:quotes` and `npm run fetch:portraits -- <slug>`.

## Development

```bash
npm ci
npm run dev
npm run lint        # ESLint, Stylelint, Prettier, markdownlint
npm test            # Vitest
npm run build
npm run test:e2e    # Playwright and axe, against the build
```

## Licence

Code: MIT. Portraits are from Wikimedia Commons and keep their own licences, listed on the About page.
