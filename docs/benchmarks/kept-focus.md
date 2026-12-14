# Kept focus

Run `npm run bench:kept` to reproduce it. The raw results are in [kept-focus.json](kept-focus.json).

What a part `useKeptFocus` holds costs a page as a visitor types into a search field and React draws a thousand result rows afresh on each key, measured on the kit's sources at `origin/main` and on the commit below in one run. Chromium runs headless with its processor slowed 4 times, as Lighthouse slows a phone. Each run types 200 keys, each waited to its next frame, after 10 keys that are not counted, and takes the time the page spent in script, in style and in all its tasks from the browser's own counters, divided by the keys. Each build and scene runs 7 times, the builds taking turns, and the tables give the median, with the lowest and highest task time per key.

| Recorded   | Commit     | Machine                | Node     |
| ---------- | ---------- | ---------------------- | -------- |
| 2026-12-14 | `770be0cc` | Apple M2 Max, 12 cores | v24.22.2 |

Measured in Chromium 159.0.8154.6, against `origin/main` at `0073a18e`.

| Scene                                                 | Build  | Script   | Style   | Tasks    | Tasks, lowest to highest |
| ----------------------------------------------------- | ------ | -------- | ------- | -------- | ------------------------ |
| A, the field inside a kept part                       | main   | 15.85 ms | 6.17 ms | 77.13 ms | 76.97 ms to 77.46 ms     |
| A, the field inside a kept part                       | change | 17.00 ms | 6.13 ms | 78.93 ms | 78.15 ms to 79.41 ms     |
| B, the results held by a kept part, the field outside | main   | 16.86 ms | 6.11 ms | 78.77 ms | 78.22 ms to 79.02 ms     |
| B, the results held by a kept part, the field outside | change | 15.86 ms | 6.16 ms | 77.13 ms | 76.92 ms to 78.09 ms     |
| C, no kept part                                       | main   | 15.86 ms | 6.12 ms | 77.25 ms | 76.81 ms to 77.81 ms     |
| C, no kept part                                       | change | 15.90 ms | 6.14 ms | 77.17 ms | 76.68 ms to 77.62 ms     |

What the change adds per key, at the median:

| Scene                                                 | Script   | Style    | Tasks    |
| ----------------------------------------------------- | -------- | -------- | -------- |
| A, the field inside a kept part                       | +1.15 ms | -0.04 ms | +1.80 ms |
| B, the results held by a kept part, the field outside | -1.00 ms | +0.05 ms | -1.65 ms |
| C, no kept part                                       | +0.04 ms | +0.02 ms | -0.07 ms |
