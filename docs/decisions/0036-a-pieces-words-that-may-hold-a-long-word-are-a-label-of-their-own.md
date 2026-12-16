# 36. A piece's words that may hold a long word are a label of their own

**Status:** accepted

## Context

A word with no place to break, such as a spreadsheet column's name in a filter chip, widened the
page on a 320px phone when it stood in a button, a pill or a tab. The words of these pieces were
bare text in an `inline-flex` box, so they formed an anonymous flex item whose automatic least width
was the whole word, and no rule could reach it. Measured on the kit before this change, a button
scrolled the page sideways by 105px, a link button by 252, a button with an icon and a label by 274,
a pill by 213, a link pill by 333, a tab by 131, a tab link by 301 and a dock's main action by 287,
in either direction of writing, and by 338 to 939 at twice the text size. Record 33 left these
pieces as they were and named the cost. It turned down a label in the markup for changing what every
page writes, and a page that puts data in these pieces now needs one.

Short words written by hand never met it. A page that puts data in one of these pieces does, and a
filter chip holding a column's name is one.

## Research

- **CSS Text 3, `overflow-wrap`.** The breaks `anywhere` allows count toward a box's least width, so
  a box of such words asks for the width of one letter. The breaks `break-word` allows do not, so a
  box keeps its longest word as its least width.
- **CSS Flexbox 1, §4.5.** A flex item's automatic least width is its content's least width, clamped
  by its largest width where it has one. An anonymous flex item around bare text takes no rule of a
  page's, since no selector names it.
- **CSS Sizing 3, percentages in intrinsic sizes.** A `max-width` in a percentage counts as none
  while content sizes the box, so a frame that sizes a piece by its content still reads the piece's
  longest word.

## Options

**A. A cap on each piece, with a column for a piece of words alone.** Give each piece a largest
width, and stand a piece holding only words in a column through `:has()`. Rejected. Record 33 turned
it down when a button holding an icon kept its row and a long word still ran past it, and probed
again it broke a short word such as Remove in a page's own `minmax(0, 1fr)` grid in a table's cell.

**B. A label with `overflow-wrap: anywhere`.** Wrap the words in an element of their own with
`min-width: 0` and `overflow-wrap: anywhere`, as the issue first settled. Rejected. The breaks
`anywhere` allows count in the label's least width, so Remove broke in a table's cell, a float, an
inline block and a `min-content` track, at once and twice the text size. Record 33 turned the same
value down for a choice's words for the same reason.

**C. A label with `overflow-wrap: break-word`, and a cap on a piece that holds one.** Wrap the words
in `dk-button-label`, `dk-pill-label` or `dk-tab-label`, a flex item a rule can reach, with
`min-width: 0` and `overflow-wrap: break-word`, and hold a piece that holds its label to the width
of what holds it. Chosen.

## Decision

Option C:

```css
:where(.dk-button-label, .dk-pill-label, .dk-tab-label) {
    min-width: 0;
    overflow-wrap: break-word;
    white-space: normal;
}

:where(
    .dk-button:has(> .dk-button-label),
    .dk-pill:has(> .dk-pill-label),
    .dk-tab:has(> .dk-tab-label),
    .dk-tabs > li:has(> .dk-tab > .dk-tab-label)
) {
    max-width: 100%;
}
```

The label keeps its longest word as its least width, so a frame that sizes the piece by its content,
a table's cell, a float, an inline block, a popover at the screen's edge or a `min-content` track,
reads it and keeps a short word whole. Everywhere else the cap holds the piece to what holds it, and
the label, which asks no least width of the piece, breaks a word wider than that inside it. A tab
link's item and a link pill's item are flex items of their rows whose least width is the piece's
word, so they take the cap too. `white-space: normal` lets a labeled chip or link pill wrap from
48rem up, where a pill keeps its words on one line, so a pill with a long word in a narrow column
stands several lines tall inside it.

Two rules change beside it. A pill's corners are `min(var(--dk-radius-pill), var(--dk-target) / 2)`,
so a pill of one line, shorter than the target at any text size, stays fully round, and a pill that
wraps onto several lines, with a label or without, takes corners the target's half, where round ends
would reach into its words. A page's smaller `--dk-radius-pill` still wins. The dock's main action
beside a compact one takes `min-width: auto` in place of `min-content` where it holds a label, so
its least width, its content's, is clamped by its cap and a word wider than the dock breaks inside
it. A main action without a label keeps `min-content`, so one whose overflow is not visible never
narrows to nothing.

The React `Button` writes the label around its children when they are words alone, numbers and
strings that are not all empty, and it is not an icon button. A button with an element among its
children, an icon, words out of sight, a fragment or a component that returns words, is drawn as the
page wrote it, and the page writes the label around its words itself. An empty string draws no
label. Its props do not change. The pill and the tab have no component, so the reference writes
their labels in the markup.

Markup without the label draws as before, but for the corners of a pill that wraps. The cap reaches
only a piece that holds its label, by `:has()`, so a piece written without it keeps its text growing
the piece.

## Consequences

- A long word breaks inside a button, a link button, a button with an icon and a label, a pill, a
  link pill, a tab, a tab link and a dock's main action at 320px, at once and twice the text size, in
  both directions, and the page never scrolls sideways.
- A short word in a label draws the same as without it, and stays whole in every frame that sizes
  the piece by its content and in a page's `minmax(0, 1fr)` column.
- A track a page made narrower than a short word, an `auto` track in a narrow grid, a
  `minmax(0, 1fr)` track beside others or in a table's cell, or a row beside a wide picture, squeezes
  the piece, and the word breaks inside it, where markup without the label runs past its track. The
  reference states this under Buttons, as record 34 counts a squeeze.
- A labeled chip or link pill wraps on a wide screen where it is wider than its column, and a pill
  of one line draws as before.
- A piece written without the label keeps a long word whole and wider than its place, as before. A
  pill without it that wraps, as words of several lines do on a phone, takes corners the target's
  half.
- A `dk-button-full` as the dock's main action has a width of its own, so its automatic least width
  is the dock's, and without a label a word wider than the dock runs past the button rather than
  scrolling the page. The reference keeps a full button for a panel or a body.
- A browser without `:has()`, below the kit's floor, drops the cap, and a long word in a label
  scrolls the page as before.
- A test that reads a React button's inner markup, or a page rule on a button's first child or on
  `.dk-button > *`, now finds the label.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/long-word.spec.tsx` draws a button, a link button, a button with an icon and a label, a pill,
  a link pill, a tab, a tab link and a dock's main action, each with a long word in its label at 320
  wide, at once and twice the text size, left to right and right to left, in Chromium, Firefox and
  WebKit, and finds the words inside the piece and no sideways scroll. It draws the focus ring of a
  long-word button in a panel and a tab in its row whole on every side, a labeled chip and a labeled
  link pill with a long word in a 200px column on a wide screen inside the column with their corners
  the target's half, and Remove whole in a button's, a pill's and a tab's label in each frame that
  sizes it by content and in a page's `minmax(0, 1fr)` column.
- `e2e/dock.spec.ts` holds Scores and Save the round on one row at once and twice the text size,
  takes two rows where they cannot share one and keeps every word whole under wider spacing, with
  the labels and without.
- `src/react.test.tsx` has `Button` write the label around words alone and a number, and none
  around an icon with words, a fragment, an icon button's face, the quiet Close or an empty string.

## Sources

- W3C, [CSS Text Module Level 3,
  `overflow-wrap`](https://www.w3.org/TR/css-text-3/#overflow-wrap-property), read 2026-12-08.
- W3C, [CSS Flexible Box Layout Module Level 1, automatic minimum size of flex
  items](https://www.w3.org/TR/css-flexbox-1/#min-size-auto), read 2026-12-08.
- W3C, [CSS Box Sizing Module Level 3, percentage contributions to intrinsic
  sizes](https://www.w3.org/TR/css-sizing-3/#percentage-sizing), read 2026-12-08.

## Amendments

- 0.9.11: accepted, for a button, a link drawn as a button, a pill, a tab and a dock's main action,
  taking over from record 33 what a word too long for them costs.
