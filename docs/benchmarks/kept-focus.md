# Kept focus

Run `npm run bench:kept` to reproduce it. The raw results are in [kept-focus.json](kept-focus.json).

What a part `useKeptFocus` holds costs a page as a visitor types into a search field and React draws a thousand result rows afresh on each key, or as a visitor presses Tab through fields nested deep in a kept part, measured on the kit's sources at `origin/main` and on the commit below in one run. Chromium runs headless with its processor slowed 4 times, as Lighthouse slows a phone. Each run presses 200 keys, each waited to its next frame, after 10 keys that are not counted, in a fresh browser context, and takes the time the page spent in all its tasks from the browser's own counters, divided by the keys, and the deliveries to the kit's observers per key.

Each scene runs 15 pairs, one run of main and one of the change, the build that goes first taking turns from pair to pair, and the scenes run in a shuffled order in each round. A pair's difference is the change's task time less main's. A scene's cost is that difference less the difference of scene C, which holds no kept part, in the same round, so the drift between two runs of the same code is taken out. For scene C the table gives that drift itself. The table gives the median cost, its interquartile range and a bootstrap 90 percent interval of the median, from 10,000 resamples of the pairs drawn with seed 1332. The bar is 0.1 ms per key, met where the whole interval sits under it.

| Recorded   | Commit     | Machine                | Node     |
| ---------- | ---------- | ---------------------- | -------- |
| 2026-12-14 | `aa87ca74` | Apple M2 Max, 12 cores | v24.22.2 |

Measured in Chromium 159.0.8154.6, against `origin/main` at `2cdd798f`.

| Scene                                                                | Deliveries per key, main | Deliveries per key, change | Cost per key, median | Interquartile range    | 90 percent interval    |
| -------------------------------------------------------------------- | ------------------------ | -------------------------- | -------------------- | ---------------------- | ---------------------- |
| A, the field inside a kept part, the rows outside                    | 0                        | 0                          | -0.397 ms            | -0.621 ms to -0.052 ms | -0.522 ms to -0.171 ms |
| A2, the same, the rows in a wrapper keyed afresh in the main content | 0                        | 1                          | -0.032 ms            | -1.203 ms to +0.445 ms | -0.718 ms to +0.434 ms |
| B, the rows held by a kept part, the field outside                   | 1                        | 0                          | -1.951 ms            | -2.885 ms to -1.322 ms | -2.833 ms to -1.404 ms |
| C, no kept part                                                      | 0                        | 0                          | +0.436 ms            | +0.042 ms to +1.194 ms | +0.055 ms to +1.154 ms |
| D1, the rows in a list beside the field inside the part              | 1                        | 0                          | -2.466 ms            | -3.162 ms to -1.357 ms | -3.077 ms to -1.387 ms |
| D2, the rows as children of the part around the field                | 1                        | 1                          | -0.752 ms            | -1.615 ms to +0.885 ms | -1.329 ms to +0.828 ms |
| Tab, through twenty fields nested deep in a kept part                | 0                        | 0                          | -0.292 ms            | -1.069 ms to +0.063 ms | -0.994 ms to +0.056 ms |

Task time per key at the median of each build's runs:

| Scene                                                                | Main     | Change   |
| -------------------------------------------------------------------- | -------- | -------- |
| A, the field inside a kept part, the rows outside                    | 64.44 ms | 64.74 ms |
| A2, the same, the rows in a wrapper keyed afresh in the main content | 55.18 ms | 55.20 ms |
| B, the rows held by a kept part, the field outside                   | 66.18 ms | 64.60 ms |
| C, no kept part                                                      | 64.07 ms | 64.44 ms |
| D1, the rows in a list beside the field inside the part              | 66.11 ms | 64.33 ms |
| D2, the rows as children of the part around the field                | 68.07 ms | 68.14 ms |
| Tab, through twenty fields nested deep in a kept part                | 0.45 ms  | 0.55 ms  |
