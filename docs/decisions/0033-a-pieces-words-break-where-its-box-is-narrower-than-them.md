# 33. A piece's words break where its box is narrower than them

**Status:** accepted, amended in 0.9.19

## Context

A word with no place to break, such as a column name from a spreadsheet, pushed a choice past its
field and a callout past its column on a 320px phone, and the page scrolled sideways. The base
sheet sets `overflow-wrap: break-word` on the body, which breaks such a word only where the line
holds nothing else, and never lowers the least width a piece asks of what holds it. A choice's
words are a flex or grid item whose least width by default is that of their longest word, and so
is the column of a callout's grid, so the word stood whole and reached past the screen.

Where a word may break sets two things against each other. A piece in a frame that content sizes,
such as a table's column, a float or an inline block, takes its least width from its longest word,
and keeps an ordinary word such as Unavailable whole there only while that least width stands. A
piece on a phone must give that least width up for a word wider than the screen. Record 34 settles
this for a field, which reports its longest word to a frame that sizes by content and holds to its
column everywhere else, and leaves the choice's own words and the callout to this record.

## Research

- **CSS Text 3, `overflow-wrap`.** The breaks `anywhere` allows count toward a box's least width, so
  a box of such words asks for the width of one letter. The breaks `break-word` allows do not, so a
  box keeps its longest word as its least width.
- **CSS Flexbox 1, §4.5.** A flex item's automatic least width is its content's least width, and an
  item given `min-width: 0` asks none, so it shrinks with the row while its neighbors keep theirs.
- **CSS Grid 2, §6.6 and §12.5.** A grid item's least width sets the least width of an `auto` track
  it sits in, except while content sizes the grid, when the track takes the item's min-content
  width. So an item given `min-width: 0` lets its track narrow to what is left beside the others,
  and still reports its longest word to a frame that sizes by content. A percentage of the grid
  counts as a fixed largest width once the grid has a width, and as `auto` while content sizes the
  grid, so `minmax(auto, 100%)` keeps the longest word as the track's least width where content
  sizes the grid and holds it to the grid's width everywhere else.

## Options

**A. A cap on each piece.** Hold the choice to its field with a largest width, give the words beside
a marked choice's control a column of `minmax(auto, calc(100% - 1rem - gap))`, and give a button, a
pill, a tab and a dock's main action the same kind of cap, with buttons, pills and tabs of words
alone standing them in a column through `:has()`. Rejected, for four reasons measured while it was
built:

- A `ChoiceField` or a `CheckboxField` labeled Unavailable, drawn alone in a table that scrolls, an
  inline block, a float, a popover near the screen's edge, a track sized to its content, an auto
  track in a narrow grid or a row beside a wide picture, broke the word in each of the seven and in
  Chromium, Firefox and WebKit, where the sheets before kept it whole in every one.
- The words' column worked out from the root size came out short of the words at some text sizes.
  Root sizes from 12px to 24px wrapped labels that fit on one line 98 times in Firefox and 64 times
  in Chromium and in WebKit, and only a quarter of a pixel added by hand stopped it.
- The control's width of 1rem was written again in the column's sum by hand, so a change to the
  control's size would leave the column wrong with nothing to say so.
- The column for words alone rested on `:has()`, which Firefox 120, the kit's floor then, lacked,
  and a button holding an icon or a count kept its row, so a long word still ran past it.

**B. A label element in the markup.** Wrap a button's, a pill's or a tab's words in an element of
their own that takes the piece's width as a grid's or a flex row's item. Rejected for this change,
since it changes the markup every page writes for those pieces, which this change leaves as they
are.

**C. Everything a choice holds but its control breaks anywhere.** Give each of them
`overflow-wrap: anywhere` and `min-width: 0`. Rejected. Its breaks count toward the words' least
width, so a choice in a frame that sizes by content broke a short word such as Unavailable, and a
count or an icon a page set after the words shrank with them.

**D. The choice's words alone give way, and a marked choice's words span its box's column.** The
words, the span straight after the control, take `min-width: 0` and `overflow-wrap: break-word`.
In a marked choice the words instead keep their longest word as their least width, in a column of
`minmax(auto, 100%)` that they share with the box, so the track's fixed largest width clamps that
least width to the choice. A callout's column keeps its longest word the same way. Chosen.

## Decision

Option D. A choice's words, `.dk-choice > input + span`, set `min-width: 0` and
`overflow-wrap: break-word`, so they narrow to the choice's width, in a row of choices or a column,
and in a browser without `:has()`. A flex item's least width counts toward its row's min-content
whatever its own `min-width`, so a choice that does not mark its words still reports its longest
word to a frame that sizes by content. A grid item with `min-width: 0` in an `auto` track adds
nothing to the grid's min-content, in Chromium, Firefox and WebKit alike, as record 34 found, so
a marked choice is drawn differently:

```css
:where(.dk-choice:has(> .dk-choice-words)) {
    grid-template-columns: minmax(auto, 100%);
    isolation: isolate;
}
:where(.dk-choice:has(> .dk-choice-words + :not(HIDDEN):not([type='hidden']))) {
    grid-template-columns: none;
}
:where(.dk-choice:has(> .dk-choice-words) > input) {
    justify-self: start;
    z-index: 1;
}
:where(.dk-choice:has(> .dk-choice-words) > .dk-choice-words) {
    grid-column: 1;
    grid-row: 1 / span 2;
    min-width: auto;
    padding-inline-start: calc(1rem + var(--dk-space-2));
}
:where(.dk-choice:has(> .dk-choice-words + :not(HIDDEN):not([type='hidden'])) > .dk-choice-words) {
    min-width: 0;
}
```

`HIDDEN` stands for the list of pieces out of sight the sheet spells the same way everywhere,
`.dk-visually-hidden`, `[hidden]` but for `until-found`, an empty callout and a dialog.

The words span the box's column in a grid of one column, starting at the box with room for it, and
the box sits over them so a press on it still reaches it. The choice isolates its own stacking, so
the box sits over the words alone and never over a table's pinned column or a sticky header the
choice scrolls under. The room repeats the box's size by hand, `calc(1rem + var(--dk-space-2))`, the
same sum the hint below a checkbox already writes, so the box's width, the words' room and the
hint's change together. Unlike option A's column, the sum is the words' own padding, not a share of
the choice's width, so the words' column still takes its width from the words and nothing rounds
short of them. The words keep their longest word as their least width, so a frame that sizes by
content takes it, and the column's `100%` clamps it to the choice, so a word wider than the choice
breaks inside it. The words' drawn text stands where it did. A choice with anything in sight after
its words, such as a count or an icon, gives its words up their least width instead, so what follows
keeps its size, which is the limit record 34 states. A piece out of sight there, words for a screen
reader alone or a hidden input, counts as nothing after the words. A mark a page draws as the
choice's own `::after` is one the sheet cannot see, so the words keep their least width beside it,
and a word too long for the choice runs past it by the mark's width. The reference says so, and has
a page whose words may hold such a word write the mark as an element.

A callout and its message are grids of one column, `minmax(auto, 100%)`, and the title and the
message set `overflow-wrap: break-word`, so a callout on a page without the base sheet breaks a
long word too. Buttons, pills, tabs and a dock's main action are left as they are.

A figure at a row's end is the exception, since 0.9.19 ([#1483]). On a screen narrower than 18 times
the visitor's text size it sets `overflow-wrap: normal`, so it breaks only at a space. An amount
broken inside its digits reads as two, which is why a `dk-numeral` never breaks either. It gets its
room from the layout instead. The row is a grid there, the words and the sign on one line and the
figure on a full line under them, where until then the sign stood after the figure and took its room
from it. The sign has a track of its own, so the signs line up down a list, a row with no figure
included. Dropping the sign to make room was turned down, since it is the cue that a row leads
somewhere, at the size where a phone needs it. A tile there sets `min-width: 0`, so a figure too
wide for its line never widens the tile past the panel or the page that holds it. A row with a
picture stays a flex row that wraps, since its picture stands beside the words or above them by the
room there is, and sets its sign and its figure on the same lines. So does a row with a picture and
no figure in a list that has one.

What crosses both of the grid's tracks adds nothing to the grid's least width where one of them is a
share of the row, since a grid item that spans a flexible track has no automatic least width. A
table's column would then narrow under the figure, and under whatever is written after it, which
would run over the next column. So in a table neither track is a share. Both start from their
content by `minmax(min-content, 100%) minmax(min-content, 0)`, and the column grows to hold what
ends the row, the figure with the sign's room beside it as before. The caps decide which track takes
the room a wide end needs. With `auto` and `min-content` the browser split it between the two, and a
title wrapped beside a gap.

A `min-width: min-content` on each thing that ends a row was turned down. Firefox gives what crosses
a share no room even then. The rule undid the no width that hides words out of sight, and held a
dialog written in the row wider than the screen. Naming the pieces it reached left out a form or a
span around a button, a plain link, a select, a stepper and a numeral.

A list written straight in a table's cell differs again, since 0.9.19 ([#1488]). At the usual text
size on a phone the grid gave a long figure its full width and left the title a letter a line. On a
screen 18 to 40 times the text size wide, a row there with a figure is a flex row that wraps, as a
tile in columns is. The figure stands beside the title where the words keep twelve characters and on
a line under them where they would not. Each row chooses for itself, since a cell's width comes from
every column, and a container to query would draw the column nothing wide. Under 18 the rule above
stands alone, and from 40 the grid does, where a tablet at the usual size has room for both. The
lines end by `safe flex-end`, since plain `flex-end` ran an amount wider than its cell off the
table's start, where no scroll reaches it, and the figure breaks only at a space, a figure with no
sign too, inside a split column whose own words may break anywhere. A sign takes only the room kept
for it at the end of what stands before it, a figure, a pill or a badge. A figure is never drawn
narrower than its longest amount, so its sign goes on a line under an amount its cell cannot hold
beside it, and never over the digits.

Asking the column for the title's longest word was turned down twice. Beside the figure, it took
most of a phone's width in a pinned column and ran some printed tables off the paper. With the
figure under the title, it still widened a table by up to 61 pixels in the lists measured. So a word
of the title breaks where its column is narrower than it. It stays whole where the column has room,
but for a word of about twelve letters or more beside a figure or a picture, since either stands
beside the words wherever they keep twelve characters.

## Consequences

- A long word breaks inside a choice and inside a callout at 320px, at once and twice the text size,
  in both directions, so neither reaches past what holds it and the page never scrolls sideways.
- A choice keeps a short word whole in a frame that sizes its field by content, as record 34 has a
  field do, and so does a callout, in each of the seven frames above. No word breaks and none
  wraps with room to spare at any root size from 12 to 24px.
- A count after a choice's words keeps its size beside a long word.
- A choice with a count, an icon or anything else after its words stays out of the promise to keep
  a short word whole where a frame sizes its field by content, as record 34 states. Its words may
  break a short word there, while its words and its count stay inside the field.
- A word too long for a button, a pill, a tab or a dock's main action still runs past it, unless
  the piece writes its words in a label of their own, as [record
  36](0036-a-pieces-words-that-may-hold-a-long-word-are-a-label-of-their-own.md) settles.
- No sheet works out a piece's width from the root size by hand, so nothing rounds apart from the
  words. The marked choice's words repeat the box's size in their room, as the checkbox's hint
  does, so a change to the box's size changes all three together.
- A mark a page draws in a marked choice's `::after` leaves a word too long for the choice running
  past it by the mark's width.
- An amount wider than its line runs past the line's end. At twice the text size on a 320px phone,
  in a tile in a panel, "$1,240.00" fits its line, and under the wider text spacing WCAG asks a page
  to allow it runs into the tile's padding. "$12,400.00" runs into the padding there at the usual
  spacing and past the tile under the wider one. The page scrolls sideways in none of these.
- A title there has the sign's room less than it had, so a long word in it breaks sooner, as it does
  in a row with a sign and no figure, and in a narrow table's column too.
- In a table's cell on a screen 18 to 40 times the text size wide, a title's word breaks where its
  column is narrower than it. "Games" does in WebKit, at 320 wide in a list of options beside a
  column of notes. Until then the same word took four lines there. A word of about twelve letters or
  more can still break beside a figure or a picture while its column has room, as it could before.
  In the tables measured, the only titles that were whole before and break now are words of about
  twelve letters or more, in a split column under the wider text spacing.
- A `dk-stepper` after a figure in such a cell widens its column to hold it, by up to 51 pixels in
  the lists measured, and a table with a pinned column scrolls up to 42 pixels further in its frame.
  Until then the stepper ran over the next column.
- A list in a table's cell inside a split column can make its own column up to 116 pixels wider in
  the tables measured, since its amounts no longer break. The table keeps its width, so the other
  columns have less.
- In a table with fixed column widths, a sign can stand on a line under an amount its cell cannot
  hold. Until then both ran over the next column.
- A short figure in such a cell can stand under its title where it stood beside it, and one list can
  hold both. A row with a button after its figure can put the button under the figure while the next
  row keeps it beside, and the two figures then end apart.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/long-word.spec.tsx` draws a column of choices, a row of choices, a checkbox field, a choice
  that does not mark its words and a callout, each alone with a long word at 320 wide, at once and
  twice the text size, left to right and right to left, the choices without `:has()` as well and
  every piece on a page that loads the components without the base sheet. It finds the words inside
  the piece and its box, a choice past its field by no more than its highlight's padding, and no
  sideways scroll. It draws a callout with a short word in each of the seven frames, at once and
  twice the text size and in both directions, a choice that does not mark its words in each of the
  five that size it by content, at both sizes and in both directions, and a marked choice with words
  for a screen reader alone or a hidden input after its words in those five, and finds the word
  whole. It keeps a count after a long word its own size at 320 wide, marked, not marked and without
  `:has()`, and keeps a choice with a count inside its field in each frame that sizes it by content.
  It scrolls a marked choice under a table's pinned column and finds the pinned cell, not the box,
  at the box's middle, in both directions. It runs in Chromium, Firefox and WebKit.
- `e2e/field-width.spec.tsx` keeps a short word whole in the kit's own choices in each frame that
  sizes them by content, sweeps the root size from 12 to 24px with no word broken and none wrapped
  with room to spare, and places each choice's box and words where main draws them.
- `e2e/checkbox.spec.tsx` toggles the box by its words, sits it beside the words' first line and
  keeps a mark after the words beside them.
- `e2e/rows.spec.ts` draws a list, a list of options, tiles and tiles in columns, with pictures and
  without, in a panel and on a page at 320 wide and twice the text size, with and without the wider
  text spacing. It finds each row inside what holds it, no sideways scroll, no amount broken and the
  signs on one line down the list, each on its title's line. It finds a table's column wide enough
  for the figure in it and for what follows the figure, and at the usual text size every figure
  beside its title's first line in each holder but a table's cell on a phone. The text size reaches
  a media query only through Chromium's own setting, so the narrow cases run there.
- `e2e/rows-table.spec.ts` writes each thing a page puts after a figure in a table's row, a native
  control and a plain link included, in rows, tiles and tiles in columns, in both directions, with
  signs and without, and with the wider text spacing. It finds each inside its row and out of the
  next column, the signs and the words at the end of their line and no sideways scroll. It runs in
  Chromium and in a Firefox launched at twice the text size.
- The same two specs draw a list in a table's cell, `rows.spec.ts` at 320, 390 and 639 wide at the
  usual text size and `rows-table.spec.ts` at 639 wide at twice it. They find each figure beside its
  title or wholly under the words, every word of the titles drawn whole where the column is wide
  enough for it, no amount broken or cut off at its start, and the figures with a sign on one edge.
  At 640 wide and the usual text size, no figure in a plain list is under its words. `rows.spec.ts`
  also finds an amount with no sign whole in a split column, a sign clear of the digits in a table
  with fixed column widths, and a sign on the line of the pill or badge before it.

## Sources

- W3C, [CSS Text Module Level 3,
  `overflow-wrap`](https://www.w3.org/TR/css-text-3/#overflow-wrap-property), read 2026-12-03.
- W3C, [CSS Flexible Box Layout Module Level 1, automatic minimum size of flex
  items](https://www.w3.org/TR/css-flexbox-1/#min-size-auto), read 2026-12-03.
- W3C, [CSS Grid Layout Module Level 2, automatic minimum size of grid
  items](https://www.w3.org/TR/css-grid-2/#min-size-auto), read 2026-12-03 and 2026-12-22.
- W3C, [CSS Grid Layout Module Level 2, resolving intrinsic track
  sizes](https://drafts.csswg.org/css-grid-2/#algo-content), read 2026-12-03.

## Amendments

- 0.9.9: accepted, for a choice's words and a callout, with a field's column left to record 34.
- 0.9.19: for a figure at a row's end, which breaks only at a space and takes a full line under the
  row's words on a narrow screen, for [#1483], and for a figure in a table's cell, which goes under
  its title where the two do not fit, for [#1488].

[#1483]: https://github.com/jasonsdevspace/design-kit/issues/1483
[#1488]: https://github.com/jasonsdevspace/design-kit/issues/1488
