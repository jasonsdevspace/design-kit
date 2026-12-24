# Sheets

Run `npm run bench:sheets` to reproduce it, with nothing else running. The raw results are in [sheets.json](sheets.json).

What a page saves by the form design-kit's sheets ship in. The build opens the selectors of `base.css` and `components.css`, as [record 58](../decisions/0058-the-build-opens-the-sheets-selectors.md) sets out, so a browser passes over more of the rules that cannot match an element. The benchmark draws every example the reference shows on one page of 1,029 elements, takes the body out and puts it back, and reads the time Chromium spends working out the styles of every element from new. The processor is slowed 4 times, as Lighthouse slows a phone, and no sheet is read again, so the time to read one is not in it. A page saves this once, as its elements are first styled, and not on each press or key.

Each round times every form, the form that goes first taking turns, and 180 rounds count after 6 that do not. A form's saving is the source's time less its own in the same round, given as the median and the middle half of the rounds. The control is the source's own sheets on a page of their own, so its saving is what chance gives. Record 58 takes the opened selectors out again where they save under 10 ms here and nothing in WebKit.

| Recorded   | Commit     | Machine                | Node     |
| ---------- | ---------- | ---------------------- | -------- |
| 2026-12-23 | `86b518e6` | Apple M2 Max, 12 cores | v24.22.2 |

Measured in Chromium 159.0.8154.6 at `86b518e6` in [#1554](https://github.com/jasonsdevspace/design-kit/pull/1554).

| Sheets                         | Time on styles | Saved   | Middle half        |
| ------------------------------ | -------------- | ------- | ------------------ |
| As the source writes them      | 65.5 ms        |         |                    |
| The source again, as a control | 65.4 ms        | 0.0 ms  | -1.6 ms to 1.3 ms  |
| As they ship                   | 24.7 ms        | 40.8 ms | 39.7 ms to 42.3 ms |
