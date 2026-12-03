# 33. A piece's words break where its box is narrower than them

**Status:** accepted

## Context

A word with no place to break, such as a column name from a spreadsheet, pushed a choice past its
field and a callout past its column on a 320px phone, and the page scrolled sideways. The base
sheet sets `overflow-wrap: break-word` on the body, which breaks such a word only where the line
holds nothing else, and never lowers the least width a piece asks of what holds it. A choice is a
flex or grid item whose least width by default is that of its longest word, and so is the column of
a callout's grid, so the word stood whole and reached past the screen.

Where a word may break sets two things against each other. A piece in a frame that content sizes,
such as a table's column, a float or an inline block, takes its least width from its longest word,
and keeps an ordinary word such as Unavailable whole there only while that least width stands. A
piece on a phone must give that least width up for a word wider than the screen.

## Research

- **CSS Text 3, `overflow-wrap`.** The breaks `anywhere` allows count toward a box's least width, so
  a box of such words asks for the width of one letter. The breaks `break-word` allows do not, so a
  box keeps its longest word as its least width.
- **CSS Flexbox 1, §4.5.** A flex item's automatic least width is its content's least width,
  clamped by a definite largest width, so a cap on the item clamps it.
- **CSS Grid 2, §6.6.** A grid item's automatic least width is clamped by its tracks' largest width
  where each track it spans has a fixed one. A percentage of the grid counts as a fixed largest
  width once the grid has a width, and as `auto` while content sizes the grid, so
  `minmax(auto, 100%)` keeps the longest word as the track's least width where content sizes the
  grid and holds it to the grid's width everywhere else.

## Options

**A. A cap on each piece.** Hold the choice to its field with a largest width, give the words beside
a marked choice's control a column of `minmax(auto, calc(100% - 1rem - gap))`, and give a button, a
pill, a tab and a dock's main action the same kind of cap, with buttons, pills and tabs of words
alone standing them in a column through `:has()`. Rejected, for four reasons measured while it was
built:

- A `ChoiceField` or a `CheckboxField` labeled Unavailable, drawn alone in a table that scrolls, an
  inline block, a float, a popover near the screen's edge, a track sized to its content, an auto
  track in a narrow grid or a row beside a wide picture, broke the word in each of the seven and in
  Chromium, Firefox and WebKit, where the sheets before kept it whole in every one. The tests that
  had drawn every piece together in one wrapper missed it, since the wrapper's width came from the
  piece that kept its word.
- The words' column worked out from the root size came out short of the words at some text sizes.
  Root sizes from 12px to 24px wrapped labels that fit on one line 98 times in Firefox and 64 times
  in Chromium and in WebKit, and only a quarter of a pixel added by hand stopped it.
- The control's width of 1rem was written again in the column's sum by hand, so a change to the
  control's size would leave the column wrong with nothing to say so.
- The column for words alone rested on `:has()`, which Firefox 120 at the kit's floor lacks, and a
  button holding an icon or a count kept its row, so a long word still ran past it.

**B. A label element in the markup.** Wrap a button's, a pill's or a tab's words in an element of
their own that takes the piece's width as a grid's or a flex row's item. Rejected for this change,
since it changes the markup every page writes for those pieces, which this change leaves as they
are.

**C. Each piece breaks by what holds its words.** A column a piece owns keeps its longest word as
its least width through `minmax(auto, 100%)`, and words inside a field break by `anywhere`, since a
field asks no least width of what it holds. Chosen.

## Decision

Option C. A callout and its message are grids of one column, `minmax(auto, 100%)`, and the title and
the message set `overflow-wrap: break-word`, so a callout on a page without the base sheet breaks a
long word too. A choice's words, and anything else it holds but its control, set `overflow-wrap:
anywhere` and `min-width: 0`, so they take the choice's width, in a row of choices or a column,
marked or not, and in a browser without `:has()`. A marked choice keeps its tracks as they were,
since its words ask no least width of their own. Buttons, pills, tabs and a dock's main action are
left as they are.

## Consequences

- A long word breaks inside a choice and inside a callout at 320px, at once and twice the text size,
  in both directions, so neither reaches past what holds it and the page never scrolls sideways.
- A callout that content sizes, in each of the seven frames above, keeps an ordinary word whole.
- A choice in a frame that content sizes breaks its words at the width that frame gives it, so
  Unavailable in a float or a table's column may break inside the word. The field's column is
  `minmax(0, 1fr)`, so it asks no least width of what it holds, and a page that wants the word whole
  gives the frame a width.
- A word too long for a button, a pill, a tab or a dock's main action still runs past it.
- No sheet works out a piece's width from the root size by hand, so nothing rounds apart from the
  words.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/long-word.spec.tsx` draws a column of choices, a row of choices, a checkbox field, a choice
  that does not mark its words and a callout, each with a long word at 320 wide, at once and twice
  the text size, left to right and right to left, the choices without `:has()` as well and every
  piece on a page that loads the components without the base sheet. It finds the words inside the
  piece and its box, a choice past its field by no more than its highlight's padding, and no
  sideways scroll. It draws a callout with a short word in each of the seven frames and finds the
  word whole. It runs in Chromium, Firefox and WebKit.

## Sources

- W3C, [CSS Text Module Level 3,
  `overflow-wrap`](https://www.w3.org/TR/css-text-3/#overflow-wrap-property), read 2026-12-03.
- W3C, [CSS Flexible Box Layout Module Level 1, automatic minimum size of flex
  items](https://www.w3.org/TR/css-flexbox-1/#min-size-auto), read 2026-12-03.
- W3C, [CSS Grid Layout Module Level 2, automatic minimum size of grid
  items](https://www.w3.org/TR/css-grid-2/#min-size-auto), read 2026-12-03.
