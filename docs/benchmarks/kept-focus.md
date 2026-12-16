# Kept focus

Run `npm run bench:kept` to reproduce it. The raw results are in [kept-focus.json](kept-focus.json).

What the kit's own work costs a page per key as a visitor types into a search field and React draws a thousand result rows afresh on each key, or as a visitor presses Tab through fields nested deep in a kept part, measured on the kit's sources at `origin/main` and on the commit each scene names, main and the change running side by side in the same run for each scene.

Chromium runs headless with its processor slowed 4 times, as Lighthouse slows a phone. The page is bundled with the kit's code in a script of its own. Each run presses 200 keys, each waited to its next frame, after 10 keys that are not counted, in a fresh browser context, under a Chromium performance trace of the `devtools.timeline` category. A run's cost per key is the time of every call the trace records from the browser into the kit's script or into the page's counter that calls each observer callback, the kit's listeners and its observer deliveries, with a call inside another counted once, divided by the keys. React calling the kit from its own code is no such call, so React's redraw and the browser's own work after it drop out. The style and layout a kit call forces inside it, as a read of a computed style does, count as the kit's, and are also given apart, since a frame would work them out anyway. The page's counter also gives the deliveries to the kit's observers per key.

Each scene runs 40 pairs, one run of main and one of the change, the build that goes first taking turns from pair to pair, and the scenes run in a shuffled order in each round. A pair's raw difference is the change's cost less main's. A scene's cost is that raw difference less the raw difference of scene C, which holds no kept part, in the same round. For scene C the cost is that drift itself, and the raw columns give the difference before the drift is taken out. Each figure is a median, with its interquartile range and a bootstrap 90 percent interval of the median, from 10,000 resamples of the pairs drawn with seed 1332. The bar is 0.1 ms per key, judged on the cost with the forced style and layout counted and the drift taken out, and met where the whole interval sits under it.

| Recorded   | Commit     | Machine                | Node     |
| ---------- | ---------- | ---------------------- | -------- |
| 2026-12-15 | `f6a84a6b` | Apple M2 Max, 12 cores | v24.22.2 |

Measured in Chromium 159.0.8154.6, against `origin/main` at `1b6d0946`.

| Scene                                                                | Commit     | Deliveries per key, main | Deliveries per key, change | Cost per key | Interquartile range    | 90 percent interval    | Raw difference | Raw 90 percent interval | Without forced style, 90 percent interval |
| -------------------------------------------------------------------- | ---------- | ------------------------ | -------------------------- | ------------ | ---------------------- | ---------------------- | -------------- | ----------------------- | ----------------------------------------- |
| A, the field inside a kept part, the rows outside                    | `f6a84a6b` | 0                        | 0                          | +0.000 ms    | +0.000 ms to +0.000 ms | +0.000 ms to +0.000 ms | +0.000 ms      | +0.000 ms to +0.000 ms  | +0.000 ms to +0.000 ms                    |
| A2, the same, the rows in a wrapper keyed afresh in the main content | `f6a84a6b` | 1                        | 1                          | -0.008 ms    | -0.018 ms to +0.007 ms | -0.013 ms to -0.004 ms | -0.008 ms      | -0.013 ms to -0.004 ms  | -0.013 ms to -0.004 ms                    |
| B, the rows held by a kept part, the field outside                   | `f6a84a6b` | 0                        | 0                          | +0.000 ms    | +0.000 ms to +0.000 ms | +0.000 ms to +0.000 ms | +0.000 ms      | +0.000 ms to +0.000 ms  | +0.000 ms to +0.000 ms                    |
| C, no kept part                                                      | `f6a84a6b` | 0                        | 0                          | +0.000 ms    | +0.000 ms to +0.000 ms | +0.000 ms to +0.000 ms | +0.000 ms      | +0.000 ms to +0.000 ms  | +0.000 ms to +0.000 ms                    |
| D1, the rows in a list beside the field inside the part              | `f6a84a6b` | 0                        | 0                          | +0.000 ms    | +0.000 ms to +0.000 ms | +0.000 ms to +0.000 ms | +0.000 ms      | +0.000 ms to +0.000 ms  | +0.000 ms to +0.000 ms                    |
| D2, the rows as children of the part around the field                | `f6a84a6b` | 1                        | 1                          | +0.004 ms    | -0.022 ms to +0.029 ms | -0.012 ms to +0.016 ms | +0.004 ms      | -0.012 ms to +0.016 ms  | -0.012 ms to +0.016 ms                    |
| Tab, through twenty fields nested deep in a kept part                | `f6a84a6b` | 0                        | 0                          | -0.051 ms    | -0.072 ms to -0.033 ms | -0.060 ms to -0.044 ms | -0.051 ms      | -0.060 ms to -0.044 ms  | -0.060 ms to -0.044 ms                    |

The kit's own time per key, the part of it in style and layout its calls force, and the whole task time per key, at the median of each build's runs:

| Scene                                                                | Kit, main | Kit, change | Forced, main | Forced, change | Tasks, main | Tasks, change |
| -------------------------------------------------------------------- | --------- | ----------- | ------------ | -------------- | ----------- | ------------- |
| A, the field inside a kept part, the rows outside                    | 0.000 ms  | 0.000 ms    | 0.000 ms     | 0.000 ms       | 61.67 ms    | 61.67 ms      |
| A2, the same, the rows in a wrapper keyed afresh in the main content | 0.075 ms  | 0.070 ms    | 0.000 ms     | 0.000 ms       | 52.72 ms    | 52.65 ms      |
| B, the rows held by a kept part, the field outside                   | 0.000 ms  | 0.000 ms    | 0.000 ms     | 0.000 ms       | 61.60 ms    | 61.59 ms      |
| C, no kept part                                                      | 0.000 ms  | 0.000 ms    | 0.000 ms     | 0.000 ms       | 61.35 ms    | 61.41 ms      |
| D1, the rows in a list beside the field inside the part              | 0.000 ms  | 0.000 ms    | 0.000 ms     | 0.000 ms       | 61.81 ms    | 61.80 ms      |
| D2, the rows as children of the part around the field                | 0.260 ms  | 0.254 ms    | 0.000 ms     | 0.000 ms       | 64.26 ms    | 64.27 ms      |
| Tab, through twenty fields nested deep in a kept part                | 0.189 ms  | 0.131 ms    | 0.000 ms     | 0.000 ms       | 0.72 ms     | 0.66 ms       |
