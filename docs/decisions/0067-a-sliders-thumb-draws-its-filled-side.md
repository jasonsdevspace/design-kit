# 67. A slider's thumb draws its filled side

**Status:** accepted

## Context

A slider is drawn on the native range input, so the keys, a press on the track and a screen reader's
own steps come from the browser ([#1735]). Its track is drawn with the part up to the thumb in the
accent and the rest in `--dk-control`. Firefox draws the part up to the thumb in a part of its own,
`::-moz-range-progress`. Chromium and Safari have no such part, and no selector reads the input's
value, so the sheet cannot place the edge between the two colors there by itself.

## Options

**A. The thumb paints the filled side.** A `border-image` on the thumb, a band as tall as the track
reaching `100vw` out from the thumb's middle, which the input clips at its left and right edges
alone with `overflow-x: clip`. Chosen.

**B. `accent-color` on the browser's own slider.** Rejected. It colors the filled side and the thumb
in Chromium and Safari, but it leaves the empty side, the thumb's size and the input's height to
each browser, so the track is not in the control gray, `--dk-control`, which stands 3 to 1 on the
page's ground, a card's, a raised panel's and the highlight, and the thumb is not held to the least
target size.

**C. A property the page's script sets.** The page writes the value as a fraction into a property on
the input, and the track draws a gradient from it. Rejected. It needs script on every page, a page
that forgets it or whose script has not loaded draws a wrong fill, and it adds to the controls or to
each page the code a value change already runs in the browser.

## Decision

Option A. The thumb's band is clipped at the input's own edge, so the track's ends are square. That
is its cost. The clip is at the left and right edges alone, so the thumb stays whole where the input
is shorter than it. A page read right to left fills from the right end, by a `:dir(rtl)` rule that
turns the band's reach around, as record 35 takes a side from `dir`.

## Consequences

- The sheet draws the slider with no script of design-kit's, and its controls take no bytes for it,
  as record 13 measures.
- The track's ends are square in every engine, Firefox's included, so the slider looks alike in
  each.
- The band reaches `100vw` from the thumb's middle inside the input's clip, which paints nothing
  outside the input.
- A slider drawn in a vertical writing mode is not supported, since the clip, `overflow-x`, and the
  band's reach, a left or right outset, are physical and do not turn with the writing mode.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/slider.spec.tsx` samples the drawn pixels of the part up to the thumb and the rest of the
  track in Chromium, Firefox and WebKit, left to right and right to left, in both themes, and in
  forced colors in Chromium and Firefox. The right-to-left cases fail with the `:dir(rtl)` rule
  taken out.
- `src/scope.test.ts` lets the slider's parts follow `.dk-slider` and its states alone.

[#1735]: https://github.com/jasonsdevspace/design-kit/issues/1735
