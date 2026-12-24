# Site pages

Run `npm run bench:pages` to reproduce it. It runs the audit `npm run lighthouse` runs, and writes the record only when every page passes. The raw results are in [site-pages.json](site-pages.json).

Each page of design-kit.dev, built and served locally, on a first visit as Lighthouse makes one: a phone on a slow network, its processor slowed, with nothing cached. CI holds every page to accessibility of a hundred, performance of at least ninety, a largest paint within 2,500 ms and layout shift within 0.1. Where a page misses a performance gate on its first trace, it is measured twice more and judged on the middle of the three. The local server gzips each file, as GitHub Pages does, so what a page downloads is close to what a visitor's browser receives.

| Recorded   | Commit     | Machine                | Node     |
| ---------- | ---------- | ---------------------- | -------- |
| 2026-12-24 | `e07adac9` | Apple M2 Max, 12 cores | v24.22.2 |

Measured with Lighthouse 13.6.0 in Chrome 159, the site drawing from version 0.9.19 of the kit. Since the record on 2026-12-23 at `53acba19`, when the site drew from version 0.9.18 of the kit, the pages download 671.4 KB together where they downloaded 623.3 KB.

| Page               | Accessibility | Performance | Largest paint | Layout shift | Downloads | Requests |
| ------------------ | ------------- | ----------- | ------------- | ------------ | --------- | -------- |
| /                  | 100           | 100         | 903 ms        | 0.000        | 39.8 KB   | 4        |
| /tokens/           | 100           | 100         | 903 ms        | 0.000        | 42.8 KB   | 4        |
| /controls/         | 100           | 100         | 902 ms        | 0.000        | 72.7 KB   | 7        |
| /app-pieces/       | 100           | 100         | 903 ms        | 0.000        | 46.4 KB   | 4        |
| /layouts/          | 100           | 100         | 903 ms        | 0.000        | 51.6 KB   | 6        |
| /page-chrome/      | 100           | 100         | 903 ms        | 0.000        | 43.0 KB   | 4        |
| /explainer-pieces/ | 100           | 100         | 903 ms        | 0.000        | 40.8 KB   | 4        |
| /behavior/         | 100           | 100         | 903 ms        | 0.000        | 49.5 KB   | 5        |
| /together/         | 100           | 100         | 903 ms        | 0.000        | 47.0 KB   | 5        |
| /own-palette/      | 100           | 100         | 903 ms        | 0.000        | 42.9 KB   | 5        |
| /how-it-works/     | 100           | 100         | 903 ms        | 0.000        | 40.6 KB   | 4        |
| /privacy/          | 100           | 100         | 902 ms        | 0.000        | 38.7 KB   | 4        |
| /releases/         | 100           | 100         | 903 ms        | 0.000        | 38.4 KB   | 4        |
| /404.html          | 100           | 100         | 922 ms        | 0.000        | 39.1 KB   | 4        |
| /releases/6/       | 100           | 100         | 903 ms        | 0.000        | 38.4 KB   | 4        |
