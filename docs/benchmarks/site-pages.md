# Site pages

Run `npm run bench:pages` to reproduce it. It runs the audits `npm run lighthouse` runs, but traces every page five times, and writes the record only when every page's medians pass. The raw results are in [site-pages.json](site-pages.json).

Each page of design-kit.dev, built and served locally, on a first visit as Lighthouse makes one: a phone on a slow network, its processor slowed, with nothing cached. CI holds every page to accessibility of a hundred, performance of at least ninety, a largest paint within 2,500 ms and layout shift within 0.1. Each page's accessibility is audited once and its performance traced five times. Its performance, largest paint and layout shift here are the medians of the five, each figure taken on its own, so one slow trace does not decide and a row's figures can come from different traces. CI's audit takes one trace of a page, and two more where the first misses a performance gate, and judges it on the middle of the three. The local server gzips each file, as GitHub Pages does, so what a page downloads is close to what a visitor's browser receives.

| Recorded   | Commit    | Machine            | Node     |
| ---------- | --------- | ------------------ | -------- |
| 2026-12-31 | `3de4d1e` | Apple M4, 10 cores | v24.24.0 |

Measured with Lighthouse 13.9.0 in Chrome 160, the site drawing from version 0.9.26 of design-kit. Since the record on 2026-12-28 at `635b643`, taken with Lighthouse 13.8.0, when the site drew from version 0.9.25 of design-kit, the pages download 683.3 KB together where they downloaded 680.2 KB.

| Page               | Accessibility | Performance | Largest paint | Layout shift | Downloads | Requests |
| ------------------ | ------------- | ----------- | ------------- | ------------ | --------- | -------- |
| /                  | 100           | 100         | 903 ms        | 0.000        | 40.4 KB   | 4        |
| /tokens/           | 100           | 100         | 903 ms        | 0.000        | 43.7 KB   | 4        |
| /controls/         | 100           | 100         | 903 ms        | 0.000        | 74.4 KB   | 7        |
| /app-pieces/       | 100           | 100         | 903 ms        | 0.000        | 47.2 KB   | 4        |
| /layouts/          | 100           | 100         | 903 ms        | 0.000        | 52.3 KB   | 6        |
| /page-chrome/      | 100           | 100         | 903 ms        | 0.000        | 43.6 KB   | 4        |
| /explainer-pieces/ | 100           | 100         | 903 ms        | 0.000        | 41.5 KB   | 4        |
| /behavior/         | 100           | 100         | 903 ms        | 0.000        | 50.8 KB   | 5        |
| /together/         | 100           | 100         | 903 ms        | 0.000        | 47.7 KB   | 5        |
| /own-palette/      | 100           | 100         | 903 ms        | 0.000        | 43.7 KB   | 5        |
| /how-it-works/     | 100           | 100         | 903 ms        | 0.000        | 41.2 KB   | 4        |
| /privacy/          | 100           | 100         | 903 ms        | 0.000        | 39.4 KB   | 4        |
| /releases/         | 100           | 100         | 903 ms        | 0.000        | 38.9 KB   | 4        |
| /404.html          | 100           | 100         | 903 ms        | 0.000        | 39.8 KB   | 4        |
| /releases/8/       | 100           | 100         | 903 ms        | 0.000        | 38.7 KB   | 4        |
