# 35. A side a logical property cannot follow comes from `dir`

**Status:** accepted, amended in 0.9.24

## Context

Some pieces put something on one side and not the other. A frame shades the edge it scrolls toward,
a side dialog opens from one edge, and a framed table's first and last cells in sight keep no room
on the frame's side, so their padding, a row's reach, a theme switch's reach and the room a list of
tiles keeps for its rings all fall on one side of the cell. A pinned column sticks to one side of
its frame and draws its rule on the other. Its frame keeps the column's room on that side and a
target's room on the other, so what the keyboard reaches stops beside the column, and `attachTable`
measures from the same side. Which side is which follows the way the table or the page reads.

In a table it follows the table, not the cell. HTML lays a row's cells out in the table's direction,
so a cell that reads the other way, by its own `dir`, by `dir="auto"` and its words, or by its row's
or its body's `dir`, is still drawn where the table puts it. A logical property such as
`padding-inline-start` resolves in the cell's own direction, so a rule written with one follows the
cell. A turned first cell dropped its padding on its inner side and kept it on the frame's side, so
its words stood 8px off its header's and a row in it reached into the next cell, and a turned pinned
cell stuck by its far side, scrolled away with the rest and drew its rule against the frame. The
frame's room for the column was logical as well, `scroll-padding-inline-start`, which resolves in
the frame's direction, and `attachTable` measured from the side the frame's `direction` gave. In a
table that reads the other way from its frame, both kept the room on the side away from the column,
so a link the keyboard reached could stop under it.

A rule asks the table's direction with `:dir()` on the table. It reads the direction the document
gives, the `dir` attribute on the element or the nearest one above it, or the words of a
`dir="auto"` element, and never the CSS `direction` property. So a rule keyed on `:dir()` cannot
follow a table or a page turned by CSS `direction` alone. The frame's shade is a pair of backgrounds
placed by physical sides that trade places by `:dir()`, so it can never follow CSS `direction`
whatever the other pieces do.

## Research

- **Selectors 4 and MDN, `:dir()`.** The pseudo-class matches the directionality the document
  language gives, which in HTML comes from `dir`, inherited or worked out from the words of
  `dir="auto"`, and does not take styling such as the `direction` property into account.
- **CSS Writing Modes 3, `direction`.** It recommends that HTML authors use the `dir` attribute and
  `<bdo>`, and says authors should not use `direction` in HTML documents.

## Options

**A. Logical rules for cells that read the table's way, physical ones for turned cells.** `:dir()`
on both the table and the cell keeps `padding-inline-start` and its kin where they agree, and
physical sides where they differ. Rejected. It costs about three times the bytes of the chosen shape
for the outer cells' padding alone, the pinned column's rules would double the same way, and every
rule for an outer cell after them would grow with it. It keeps a table turned by CSS `direction`
alone right only in those rules, while the shade still cannot follow it, so such a table would be
followed by some pieces and not others.

**B. Take the table out of the outer cells' rules.** Rejected. The outer cells' dropped padding is
what lines the table's text up with the prose around it, and a row, a switch and a list of tiles in
those cells keep inside the frame by the same rules.

**C. Force the table's direction on its cells.** Rejected. A cell's `direction` also sets which way
its words run, how they align and how mixed words order, so it would undo the `dir` a page set on a
cell for its words. CSS also cannot hand the table's direction down without asking it of `:dir()`.

**D. Find each side by the table's `dir`, with physical properties.** Chosen.

## Decision

Option D. A side that a logical property cannot follow, because it comes from the table rather than
the cell or the frame, or is drawn by a background or an animation, is found by `dir`, through
`:dir()` on the piece that decides, and drawn with physical properties:

- the frame's shade, by the frame's `dir`,
- the side dialog's edge and its Close, by the dialog's `dir`,
- the rows' reach in a framed table's first and last cells in sight, by the table's `dir`,
- the outer cells' padding, dropped on the table's outer side by the table's `dir`,
- the pinned column, which sticks to the side of the frame the table starts from and draws its rule
  on its inner side, by the table's `dir`,
- the frame's room for the pinned column at the table's start and a target's room at its end, and
  the side `attachTable` measures from, by the table's `dir`,
- the theme switch and the list of tiles in those outer cells, by the table's `dir`.

A cell, a row or a body that reads the other way keeps its words reading its own way and is drawn
where the table puts it, its padding and its pinning following the table. A new side of that kind is
found the same way. A side that follows the piece's own direction keeps a logical property, which
follows `dir` and CSS `direction` alike. Since 2026-12-06 a cell, a row or a body that reads the
other way is a limit rather than a case the kit supports, as the narrowing below says.

## Consequences

- A table's cells keep their words on their headers' lines and their rows inside them whichever way
  a cell, its row or its body reads, and a turned pinned cell stays pinned with its rule on its
  inner side. A table that reads the other way from its frame pins its column at the frame's end,
  with the frame's room for it there and a target's room at the frame's start, so what the keyboard
  reaches comes out from under the column and in from the table's end. Since the narrowing of
  2026-12-06 below, this is how such a table still draws, not a case the kit supports.
- A table turned by CSS `direction` alone, with no `dir` on it or above it, keeps its outer cells'
  padding on the frame's side and drops it on their inner side, so its text stands a cell's padding
  in from the prose around it, and its pinned column is not pinned, with its rule on the frame's
  side. Its frame keeps the column's room on the side the `dir` gives, where nothing covers it, so a
  link the keyboard reaches toward that side stops that far from the edge. Its rows, its switch and
  its tiles stay inside the frame, held there by that padding. This reaches every table whose
  direction comes from CSS, a whole page turned by CSS included. The reference asks for `dir`.
- Under 17.5rem wide, where the column scrolls with the rest, the frame keeps only its own target's
  room at its end, as a frame whose table pins no column does, so a table that reads the other way
  from its frame has that room at the frame's end rather than at its own. The narrowing of
  2026-12-06 below makes such a table a limit.
- A table that reads the other way, nested in a framed table's cell, has its outer cells' padding
  dropped on both sides, since the outer table's rules reach its cells as well as its own, and
  inside a pinned table its first cells take a pin and a rule on both sides. The narrowing of
  2026-12-06 below makes such a table a limit.
- The shade, the side dialog, the rows, the outer cells, the pinned column and its frame's room,
  `attachTable`, the switch and the tiles agree on one source of direction, so a page that turns a
  table by `dir` turns all of them.

## Narrowed on 2026-12-06

The record's scope narrows to tables that read the same way as their frame. A page sets `dir` on the
frame or above it, and a `dir` on the table, its head or body, a row or a cell that differs from the
frame's is a limit the reference names, not a case the kit supports. Words that read the other way
inside a cell go in a `<bdi>` or a `<span>` with its own `dir`, as HTML advises, so the cell, its
row and the table keep reading the frame's way.

A table turned against its frame adds a case of its own to nearly every side in the decision, the
frame's shade, the edge the frame opens at and its room for the column among them, and real pages
rarely set one. Those cases kept producing bugs. A turned cell dropped its padding on the wrong side
([#1066](https://github.com/jasonsdevspace/design-kit/issues/1066)), a pinned table read the other
way hid the shade at the frame's end
([#1075](https://github.com/jasonsdevspace/design-kit/issues/1075)), and an unpinned one opened its
frame on its last columns ([#1085](https://github.com/jasonsdevspace/design-kit/issues/1085)). The
last two are left as limits rather than fixed.

The rules already shipped for a turned table stay in place for now, with their tests, and are not
extended to a new side. A later change may drop them for logical properties, which follow the
frame, when the size budgets of record 13 need their bytes.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/table.spec.ts`, in Chromium, Firefox and WebKit:
    - "drops a table's outer cell padding on the table's outer side whichever way the cell reads, so
      its box keeps its header's and a row stays inside it, pinned or not" turns a first cell, a
      last cell, a cell by `dir="auto"`, a row and a body, framed and frameless, pinned or not, in
      either direction.
    - "keeps a pinned first cell that reads the other way from its table pinned at the frame's
      start, its rule on its inner side, as the header beside it" scrolls the frame in either
      direction.
    - "brings a link out from under a pinned column, and in from the end, in a table that reads the
      other way from its frame", "keeps the frame's room for a pinned column at the table's start
      and a target's room at its end, by the table's dir, so the browser brings a link into view
      clear of the column without script", "brings a link out from under a pinned cell or row that
      reads the other way from its table" and "keeps no room for a pinned column under 17.5rem wide,
      and a target's room at the frame's end, whichever way the table reads" hold the frame's room
      and the side `attachTable` measures from, and "brings a link cut by the frame's start or end
      into view in a table with no column pinned, without the class, under 17.5rem wide or turned by
      CSS direction alone" holds a table turned by CSS `direction` alone.
    - "keeps a row and an empty state in a table's outer cells inside its frame, ring and all",
      "keeps a row and an empty state in a table's outer cells inside its frame when the cell, the
      list or the row reads the other way from the table", "starts a row's words and a theme
      switch's name on its column's header line in a framed inner and last cell and every cell of a
      frameless table, and in by the ring's room in a framed first cell" and "keeps an empty state
      spanning the table, a row in a pinned first cell and the cell after it, and a row in a header
      cell first in its row inside the frame" hold the rows' reach.
    - "keeps a theme switch in a table's outer cells inside its frame, every choice's ring and all"
      holds the switch, in each padded container, either way, with the switch, its cell or the table
      reading the other way.
    - "draws a focused tile's whole ring inside a table's frame", run once for each place and
      direction, cell by cell, and "starts a tile's edge on its column's header line in a framed inner
      cell, and in by its ring's room in a framed first cell" hold the tiles.
    - "shades the edges a frame scrolls toward, and neither end once it is in view" holds the shade
      in either direction.
- `e2e/rows.spec.ts`, "starts a row's words on the column's line in what pads, and keeps it inside a
  bare page", keeps a row inside a table's cell.
- `e2e/pinned.spec.ts`, "keeps the column naming each row in view while the rest scrolls sideways"
  and "draws each row's rule under a pinned cell as it travels, and a rule where the column stops",
  hold the pinned column's side and its rule in a table read left to right, and the table.spec tests
  above hold them either way.
- `e2e/dialog.spec.ts`, "sits flush right, slides in from the right and draws its edge on its inline
  end, read right to left", holds the side dialog.

## Sources

- W3C, [Selectors Level 4, the directionality pseudo-class
  `:dir()`](https://www.w3.org/TR/selectors-4/#the-dir-pseudo), read 2026-12-05.
- MDN, [`:dir()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:dir), read 2026-12-05.
- W3C, [CSS Writing Modes Level 3, the `direction`
  property](https://www.w3.org/TR/css-writing-modes-3/#direction), read 2026-12-05.

## Amendments

- 0.9.9: accepted, for every side a logical property cannot follow, those a table's cells and its
  frame take from the table and those drawn by a background or an animation, taking over from record
  17 what a table turned by CSS `direction` alone costs.
- 0.9.10: narrowed on 2026-12-06 to tables that read the same way as their frame.
- 0.9.24: for the skip link, whose side follows its own direction but whose inset is
  `--dk-band-left` or `--dk-band-right`, since what a phone keeps can differ from side to side. No
  logical property can choose between the two, so the link's `dir` does, and a page turned by CSS
  `direction` alone keeps the link at the left.
