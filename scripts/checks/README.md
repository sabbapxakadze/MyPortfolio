# Site checks

Scripts that open the built site in a real headless Chrome or Edge and check it. Run them after any change to the look of the site.

```
npm run check        # quick suite, about 2 minutes
npm run check:full   # adds the real-pixel contrast of the whole page in both themes, several more minutes
```

If nothing is running at `http://127.0.0.1:4173/MyPortfolio/`, the runner builds the site, starts `vite preview` and stops it at the end.
To test another address (for example the live site): `npm run check -- https://sabbapxakadze.github.io/MyPortfolio/`.
A single check: `node scripts/checks/fit.mjs` (add a URL as the last argument if needed).

Needs Node 22 or newer (uses the built-in `WebSocket` and `fetch`) and Chrome or Edge installed. If the browser is not found, set `BROWSER` to its full path.
Exit code is 0 when everything passes, 1 when a check fails, 2 when the site could not be reached.

| File | What it checks |
| --- | --- |
| `structure.mjs` | One h1, no skipped heading levels, the "Under the hood" band is a labelled section with an h2 and named lists |
| `fit.mjs` | No sideways scroll at 360, 390, 768 and 1440 px, in both themes |
| `motion.mjs` | Nothing is still moving 6.5 s after load, and nothing runs forever (WCAG 2.2.2) |
| `lap.mjs` | Screenshot tour does one lap (Board, Issues, Analytics) and stops; hover stops it; reduced motion never starts it |
| `fullsize.mjs` | The FlowDesc screenshot links to its full-size file, opens in a new tab, loads, shows the "Open full size" label on phones only |
| `band.mjs` | The band looks the same in both themes, its text contrast on real pixels, and a proof that the contrast check can fail |
| `contrast.mjs` | (full only) Contrast of every text on the page, 6 cases. `--proof` shows it can fail. `--cases dark:390:844` runs chosen cases |
| `lib.mjs` | Shared helpers: starts the browser, reports, measures contrast |

## What these do not cover

- Only Chromium (Chrome or Edge). Not Firefox or Safari.
- Phone checks use emulation, not a real phone.
- Contrast is measured on pixels behind the text; text inside images (the screenshots) is not measured.
- Text that is not on screen while scrolling at a given step is only measured if it appears in one of the steps.

## Trust the checks only if they can fail

Each check was seen failing on purpose before it was trusted (for example, setting the pulse animation to `infinite` makes `motion.mjs` fail). When you change a check, break the thing it guards once and make sure it goes red.
