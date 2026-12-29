# Site pages

Run `npm run bench:pages` to reproduce it. It runs the audit `npm run lighthouse` runs, and writes the record only when every page passes. The raw results are in [site-pages.json](site-pages.json).

Each page of design-kit.dev, built and served locally, on a first visit as Lighthouse makes one: a phone on a slow network, its processor slowed, with nothing cached. CI holds every page to accessibility of a hundred, performance of at least ninety, a largest paint within 2,500 ms and layout shift within 0.1. Where a page misses a performance gate on its first trace, it is measured twice more and judged on the middle of the three. The local server gzips each file, as GitHub Pages does, so what a page downloads is close to what a visitor's browser receives.

| Recorded   | Commit    | Machine            | Node     |
| ---------- | --------- | ------------------ | -------- |
| 2026-12-28 | `635b643` | Apple M4, 10 cores | v24.24.0 |

Measured with Lighthouse 13.8.0 in Chrome 159, the site drawing from version 0.9.25 of the kit. Since the record on 2026-12-28 at `3a1a0937`, when the site drew from version 0.9.24 of the kit, the pages download 680.2 KB together where they downloaded 678.7 KB.

| Page               | Accessibility | Performance | Largest paint | Layout shift | Downloads | Requests |
| ------------------ | ------------- | ----------- | ------------- | ------------ | --------- | -------- |
| /                  | 100           | 100         | 903 ms        | 0.000        | 40.3 KB   | 4        |
| /tokens/           | 100           | 100         | 902 ms        | 0.000        | 43.3 KB   | 4        |
| /controls/         | 100           | 100         | 902 ms        | 0.000        | 74.2 KB   | 7        |
| /app-pieces/       | 100           | 100         | 903 ms        | 0.000        | 47.0 KB   | 4        |
| /layouts/          | 100           | 100         | 902 ms        | 0.000        | 52.2 KB   | 6        |
| /page-chrome/      | 100           | 100         | 903 ms        | 0.000        | 43.5 KB   | 4        |
| /explainer-pieces/ | 100           | 100         | 903 ms        | 0.000        | 41.4 KB   | 4        |
| /behavior/         | 100           | 100         | 903 ms        | 0.000        | 50.6 KB   | 5        |
| /together/         | 100           | 100         | 903 ms        | 0.000        | 47.5 KB   | 5        |
| /own-palette/      | 100           | 100         | 903 ms        | 0.000        | 43.4 KB   | 5        |
| /how-it-works/     | 100           | 100         | 903 ms        | 0.000        | 41.1 KB   | 4        |
| /privacy/          | 100           | 100         | 903 ms        | 0.000        | 39.2 KB   | 4        |
| /releases/         | 100           | 100         | 902 ms        | 0.000        | 38.7 KB   | 4        |
| /404.html          | 100           | 100         | 903 ms        | 0.000        | 39.6 KB   | 4        |
| /releases/8/       | 100           | 100         | 902 ms        | 0.000        | 38.3 KB   | 4        |
