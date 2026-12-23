# 37. A pinned site header is measured, with the sheets' estimate first

**Status:** accepted, amended in 0.9.19

## Context

A long page of sections keeps its site header in reach by pinning it to the top of the screen. A
pinned header covers whatever scrolls under it, so what the keyboard or a link in the page scrolls
into view has to stop below it, or focus lands under the header, which WCAG 2.4.11 forbids. The
portfolio pinned its header with a rule of its own, wrote the header's height to the root from a
script and set `scroll-padding-top` from it, and stopped pinning under 22.5em. The kit was to do
this for any site, with no rule or script of the page's own.

CSS cannot read how tall a box is drawn, so the room kept under the header is either an estimate in
the sheet or a measurement by script. The header's height depends on what the site writes in it. In
Chromium, under the text spacing WCAG 1.4.12 asks a page to survive, the reference's own header of
three pages drew 225 pixels at 320 and 360 wide against 125 the sheet could keep for two rows. Six
pages drew 169 at 390 wide against 125, and a 37-character brand 173. With six pages, Shift+Tab up a
390 by 844 page left focus wholly under the header 7 times in 36 stops. Four short pages in German
were short by 48 pixels up to 390 wide, so a limit on how many pages a pinned header holds is not
one a site that translates its labels can keep.

## Options

**A. A class with an estimate in the sheet alone.** The header sticks and the root keeps the
reference header's room, two rows on a phone and one from 48rem. Rejected, since every case above
leaves focus or a jump's heading under the header, and the written limit it would need cannot be
kept.

**B. The class, the sheet's estimate for the first paint and a page with no script, and
`attachSiteHeader` that measures.** The function writes the header's drawn height to the root each
time it changes, lets the header scroll with the page where it would cover more than a third of the
screen, and scrolls a part the address names clear once, where the estimate left it under the
header.

**C. Pinned only once a script has measured.** Rejected, since a page opened at a link to one of its
parts jumps before the script runs, and the header then pins over the heading it landed on.

The kit declares custom properties only in `tokens.css`, so where the room is written was weighed
too. `--dk-sticky-top` and the root's `scroll-padding-block-start` sit in one rule there, on a
`:has()` of the root that draws the root itself, as record 27 allows. Writing them in
`components.css` was rejected, since it would break that rule for one piece.

## Decision

Option B. `dk-site-header-pinned` on a `dk-site-header` makes it sticky at `--dk-safe-top`, on the
page's ground at `--dk-stack-bar`, under the skip link. On the root, `--dk-sticky-top` is the
header's height and the safe area, and what scrolls into view stops short of it and the focus ring.
`--dk-sticky-top` is registered as a length, so the root works it out in px once, and a part in
smaller words that sticks under the header reads the header's height rather than an em at its own
size. Until the function runs, the reference's header stands in, written in the root's twins in em,
since Safari draws a rem on the root itself from 16px.

`attachSiteHeader(header)`, from `./controls`, observes the header's size and the window's, and
writes the drawn height to a working property on the root, which the estimate falls back from. It
marks the header `data-unpinned` where its height passes a third of the screen's height with the
browser's bars put away, which the tokens hand it as a registered length of `100lvh`, and the sheet
then lets it scroll and keeps no room. A phone's address bar that shows and hides as the page
scrolls changes the window's height but not that one, so the header does not flip between pinned and
not, and pinning or letting go does not change the header's height either. It measures at once as
well as when the observer first reports, so a jump the browser makes after the script runs already
keeps the drawn room. On that first measure, a part the address names that lies where the browser's
jump left it, at the estimate's room and under the header, is scrolled clear, and a part a restored
scroll or the visitor moved elsewhere is left where it is. The newest header attached owns the
root's height, so an older one, or one taken out of the page, neither writes over it nor takes it
away. It follows record 22, so attaching twice attaches once, a signal already aborted attaches
nothing, and its teardown takes off the observer, the listener, the mark and the working property,
leaving the estimate.

Without the script the header lets go under 20rem, a phone with the text set larger, and on a screen
under 24rem tall, as a tab bar does. A header in a picture does not stick and is not counted on the
root. On paper it prints where it is written, since a scrolled sticky box prints in its place
differently in each engine.

A header's pages sit behind their button under 20rem, and under 40rem where the site adds
`dk-site-header-fold`, as [record 57](0057-a-site-chooses-whether-its-header-folds-on-a-phone.md)
has it. The class moves neither line. It only makes a header shorter, so the header still lets go
under 20rem, and the reference's two rows still cover a folded one, which is one row or two on a
phone.

## Consequences

- `components.css` grows by about 300 bytes, `tokens.css` by about 440 and the controls by about
  300, as record 13 records.
- A pinned header is safe for focus at any shape only with the function attached. A page that never
  calls it keeps the reference's room, which a longer header passes, and the reference says so.
- The function writes one property on the root through the CSSOM. A strict policy that refuses
  style attributes does not refuse that, so the controls still need no style allowed.
- A page's own unlayered `scroll-padding-top` or `position` wins over the kit's, so a site that
  pinned its header itself drops those rules when it takes the class.
- The function is public and stays through 0.9.x, a one-way door taken now rather than after a site
  reports the gap.
- Screen readers that move by swiping place items by their own rules and may leave one under the
  header, which no padding changes.

## How it is tested

`site-header-pinned.spec.ts`, in Chromium, WebKit and Firefox, holds the header at the top as a long
page scrolls and a header without the class scrolling away, an in-page link and a page opened at
one landing the part clear of a header with a long brand, Tab and Shift+Tab with six pages at 390 by
844 leaving focus under the header no times, the room following the header under text spacing at
320 and 360 or the header letting go, the header scrolling with the page at twice the text size on
a phone and under 20rem or 24rem tall, the skip link drawn over it, `--dk-sticky-top` read the same
in smaller words, a header in a picture left alone, the estimate back after the teardown, right to
left, forced colors and the audit. The Shift+Tab test fails with the estimate alone. The teardown
table in `teardown-pieces.tsx` holds the function to record 22's contract, `detach.spec.tsx` holds a
late detach leaving a newer attach in place, `print.spec.tsx` holds the header on paper, and
`scope.test.ts` holds the root rule to record 27 and the property to the reference's list. With
`dk-site-header-fold` and six pages, at 320 by 568 and 390 by 844, with the script and without, the
open list stays under its button as the page scrolls, and Tab and Shift+Tab leave focus under the
header no times.

## Amendments

- 0.9.19: for a header whose pages sit behind their button on any phone, by `dk-site-header-fold`,
  for [#1547].

[#1547]: https://github.com/jasonsdevspace/design-kit/issues/1547
