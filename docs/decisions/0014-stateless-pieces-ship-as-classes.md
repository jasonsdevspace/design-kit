# 14. A piece with no state of its own ships as classes alone

**Status:** accepted, amended in 0.9.16

## Context

Three sites drew tabs by hand, for a category among categories, a block of markup beside its React
and a lane among lanes, and two drew rows of pills and caps labels over headings. Each is a
look with no state the kit keeps: a tab's role and the keys that move among tabs belong to the page
that owns the panels, a pill names something or links somewhere, and an eyebrow is text. The kit
had to give the sites one look for each without taking over what the page already does.

## Options

**A. A component for each.** `Tabs`, `Pills` and `Eyebrow` in `./react`, drawing the markup and,
for tabs, running the keys. Rejected, since the keys and the chosen tab are the page's own state,
which a kit component would have to take in and hand back, and a page without React would still
write the markup by hand, as it does for every other piece.

**B. Classes alone.** `.dk-tabs` and `.dk-tab`, `.dk-pills` and `.dk-pill`, and `.dk-eyebrow`,
drawn by `components.css` from the markup the reference shows, with the page writing the roles,
the keys and the attribute that marks the chosen one.

## Decision

Option B. The sheet draws the row, and a piece's state is the attribute a screen reader already
reads for it, as record 6 has it for a control: `aria-selected="true"` on a tab, `aria-current` on a
link among pages, or `aria-pressed="true"` on a toggle, each drawn alike. A page that writes a row
with `role="tablist"` runs the tabs pattern's keys itself, as the site does. Since 0.9.0
`attachRoving` from `./controls`, or `useRoving` in React, runs those keys in the page's place, as
this record's 0.9.0 amendment and record 20 set out, and the chosen tab stays the page's. The reference
shows the markup for each, generated from the examples module as every other block is, so the
reference and the browser tests cannot drift from each other.

## Consequences

- A page owns the chosen tab, so a page's own state never has to pass through the kit, and a page
  without React writes the same markup as one with it.
- A new look with no state of its own joins the sheet the same way, as classes, with its block in
  the reference generated from an example, and a component only where the kit holds something a
  page would otherwise write twice.
- The site's own tabs, caps labels and preview switch move to the kit's classes when it pins the
  version that carries them.
- A row of page numbers is classes on markup the page writes, `dk-page-numbers` and `dk-page-gap`.
  Which numbers it shows is the kit's, `pageWindow(current, total)` from `./controls`, a pure
  function a page calls where it writes its HTML, at build time, in a server render or in the
  browser, so the row needs no script and no component. The words a gap says and the name of the
  row's `nav` are the page's, in its own language, as a tab's label is. The row holds three lines
  on a phone at twice the text size up to 9,999 pages. Past that is a support limit, since a number
  of five digits beside a gap and another number is wider than the column in a face as wide as
  DejaVu Sans.

## How it is tested

The paths are in `packages/design-kit`.

- `examples/readme.test.ts` holds the reference's blocks for tabs, pills and the eyebrow to the
  examples they are generated from.
- `e2e/pieces.spec.ts` draws those examples with the kit's sheets in Chromium and finds the chosen
  tab in the page's text over an accent line, and in the system's selection colors in forced
  colors, whether it is a tab, a link or a toggle, every tab in place as the choice moves, a chip
  that never reads as a control, the current pill marked by weight, the eyebrow in caps at the
  caption size in the muted text, and no word cut off under the wider text spacing a visitor may
  set.
- `src/page-window.test.ts` holds `pageWindow` to a plain reading of its rule at every page of
  every total up to twelve, and to the same five numbers for a total past any loop over every page.
  `e2e/page-numbers.spec.ts` draws the reference's row and rows written from it, within three lines
  on a phone at twice the text size up to 9,999 pages, with each gap read by its own words.
- `e2e/roving.spec.tsx` moves along a row of tabs and a grid by the arrow keys, Home and End, as
  one stop for Tab, and finds the chosen tab the page's to set. It also presses a cell of the grid,
  leaves by Tab and finds Shift+Tab coming back to that cell, where the press focuses it and where
  the page cancels the press's default, so it does not.

## Amendments

- 0.9.0: for `attachRoving`, which runs a tab row's keys and a grid's in place of the page while the
  page still chooses the tab, so Option A stays turned down for the chosen tab alone, and by record
  20, for hooks that may run a piece's keys or move its focus while the state a page owns stays the
  page's.
- 0.9.16: for `pageWindow`, which gives the numbers a row of page numbers shows while the row stays
  classes on markup the page writes.
