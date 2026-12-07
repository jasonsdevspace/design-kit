# Site pages

Run `npm run bench:pages` to reproduce it. It runs the audit `npm run lighthouse` runs, and writes the record only when every page passes. The raw results are in [site-pages.json](site-pages.json).

Each page of jasonsdevspace.com/design-kit/, built and served locally, on a first visit as Lighthouse makes one: a phone on a slow network, its processor slowed, with nothing cached. CI holds every page to accessibility of a hundred, performance of at least ninety, a largest paint within 2,500 ms and layout shift within 0.1. Where a page misses a performance gate on its first trace, it is measured twice more and judged on the middle of the three. The local server gzips each file, as GitHub Pages does, so what a page downloads is close to what a visitor's browser receives.

| Recorded   | Commit     | Machine                | Node     |
| ---------- | ---------- | ---------------------- | -------- |
| 2026-12-05 | `a5b039d3` | Apple M2 Max, 12 cores | v24.22.2 |

Measured with Lighthouse 13.6.0 in Chrome 159, the site drawing from version 0.9.9 of the kit. Since the record on 2026-12-03 at `01177a8c`, when the site drew from version 0.9.8 of the kit, the pages download 457.8 KB together where they downloaded 447.1 KB.

This record was taken at jasonsdevspace.com/design-kit/, with the portfolio's strip on every page, before the site moved to design-kit.dev.

| Page                          | Accessibility | Performance | Largest paint | Layout shift | Downloads | Requests |
| ----------------------------- | ------------- | ----------- | ------------- | ------------ | --------- | -------- |
| /design-kit/                  | 100           | 100         | 903 ms        | 0.000        | 37.6 KB   | 4        |
| /design-kit/tokens/           | 100           | 100         | 903 ms        | 0.000        | 40.8 KB   | 4        |
| /design-kit/controls/         | 100           | 100         | 904 ms        | 0.000        | 55.7 KB   | 4        |
| /design-kit/app-pieces/       | 100           | 100         | 903 ms        | 0.000        | 43.3 KB   | 4        |
| /design-kit/layouts/          | 100           | 100         | 903 ms        | 0.000        | 39.6 KB   | 5        |
| /design-kit/page-chrome/      | 100           | 100         | 903 ms        | 0.000        | 39.7 KB   | 4        |
| /design-kit/explainer-pieces/ | 100           | 100         | 903 ms        | 0.000        | 38.7 KB   | 4        |
| /design-kit/behavior/         | 100           | 100         | 903 ms        | 0.000        | 47.3 KB   | 5        |
| /design-kit/together/         | 100           | 100         | 903 ms        | 0.000        | 36.9 KB   | 4        |
| /design-kit/own-palette/      | 100           | 100         | 904 ms        | 0.000        | 40.2 KB   | 5        |
| /design-kit/how-it-works/     | 100           | 100         | 903 ms        | 0.000        | 37.9 KB   | 4        |
