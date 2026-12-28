# 62. A kept room's stand-ins share one place, the latest in sight

**Status:** accepted

## Context

A part a script draws after the page keeps its room with a copy of itself in a `dk-room-copy`, so
nothing below it moves when it comes. While it waits, something stands in for it: a busy part's
`.dk-loading` line, or the waiting statuses a page draws with its first HTML, as [record
38](0038-a-waiting-line-drawn-with-the-first-html-is-kept-never-drawn-again.md) has them. The
reference wrote the line and the copy side by side in flow, so the part was as tall as both, and
what followed moved up by the line's height when the part came ([#1712]). A waiting status waits by
`visibility`, which keeps its box in flow, so each later status held its room before its wait, and
the statuses together were as tall as every line they held ([#1713]). Under WCAG text spacing at
320 pixels and twice the text size, the control after such a room moved 160 pixels under a busy
part's line and 464 under the reference's three statuses.

The stand-ins need one place that is as tall as the tallest of them and the copy, with only the
latest to show in sight, in a holder sized by what it holds as in a wide column, and in every
writing mode.

## Options

**A. A holder of its own, `dk-room`, around the copy, the stand-ins and then the part.** While a
copy or a status is in it, each child takes a column as wide as the room, in one row, and only the
last column is in sight. Chosen.

**B. The rule on the busy part.** Rejected. The reference's busy part holds its heading, which a
rule over every child would draw in the line's place. Pages already write busy parts with no copy,
and the rule would lay each of them out again. It would not reach a waiting status either, which
never sits inside a busy part.

**C. A one-cell stack, every child in `grid-area: 1 / 1`, as a site header's tools use.**
Rejected. A later status shown over an earlier one draws both lines' words on top of each other.
In a holder sized by what it holds, the stack is as wide as its widest stand-in, so it narrows when
the part comes. Probed in a table cell, a stack was 290 pixels wide while its line waited and 123
once the part came.

## Decision

Option A:

```css
:where(.dk-room) {
    display: flow-root;
}

:where(.dk-room:has(> .dk-room-copy, > .dk-waiting)) {
    position: relative;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 100%;
    justify-content: end;
    overflow: clip;
}

:where(.dk-room > .dk-room-copy) {
    display: block !important;
    order: -1;
}

:where(.dk-room > :is(.dk-loading, .dk-waiting)) {
    inline-size: 0;
    min-inline-size: 100%;
    margin-inline: 0 !important;
}

:where(.dk-room > .dk-waiting) {
    animation: dk-out 0s var(--dk-wait) backwards;
}

@keyframes dk-out {
    from {
        position: absolute;
        inset-inline: 0;
        pointer-events: none;
    }
}
```

The copy draws as one box ahead of the rest, so the line, or the latest status to show, is the last
column, and the columns before it overflow toward the start, which no scroll reaches, under a clip
on both axes, since the inline axis runs down the page in a vertical writing mode. A status is out
of flow until its wait passes, by an animation of no length on the status itself, delayed by the
same `--dk-wait` its line reads, whose keyframe holds through the delay by backwards fill, so it
takes no room and no column until its line shows. The room is its containing block, so the waiting
box stays inside the room and under its clip. It takes no press until then either, since its box
lies over the line in sight. A line or a status asks for no width of its own, so a holder sized by
what it holds is as wide as the copy, and a line wraps at that width. Its own inline margins go too,
since in a vertical writing mode a visitor's paragraph spacing lies on the inline axis and would add
to the room's length beside the copy's. The grid holds only while a copy or a status is in the room,
so a part of several pieces flows as it would anywhere and can reach past the room, and the room is
its own formatting context at every stage, so the part's margins stay inside it. A loading line
alone does not turn the grid on, since a line with no copy has no room to keep, and a busy part with
no copy draws as the last release drew it.

The copy, and the room once neither a copy nor a status is in it, join the containers of the flow,
as a stack does, so the pieces of the part stand the steps they would outside the room, and the
copy's pieces stand the same steps, so the copy is as tall as the part.

The rule this record holds a page to is that it keeps the `dk-room` once the part comes, and puts
the part in it in place of the copy and the stand-ins, in one change.

## Consequences

- Where the copy is the tallest of what the room holds, nothing after a kept room moves as a line
  shows or when the part comes, in a wide column, at 320 pixels with twice the text size, under
  WCAG text spacing and with a word longer than the column. A line that wraps past the copy's
  lines in a holder sized by what it holds, or a later waiting line taller than the copy, makes the
  room taller while it waits, so a page keeps its lines no longer than the copy.
- A page opts in by writing the holder, so a busy part or a status written as the last release's
  reference showed draws as it did.
- `!important` on the copy's `display` wins over the copy's own `display: contents !important`,
  and the `(scripting: none)` rule after it, at the same weight, still takes the copy away.
- `!important` on a line's inline margins wins over text spacing set with `!important` outside any
  layer, as a bookmarklet sets it, since an important declaration in a layer outranks one outside
  every layer.
- Unlike a site header's tools, which keep their copy beside the switch, a `dk-room` is left with
  no copy once the part comes.
- An earlier waiting line leaves sight but not the tab order, so a waiting line holds words alone.
- A status in a room still waits by `--dk-wait` alone, set on the status. A page rule that sets
  `animation` on it wins and draws it in flow from the start, as record 16 has a page change a
  piece only through the properties it names.
- Holding every line in flow from the start was turned down for the same reason the issue was
  filed: it would grow the room on every load, where a later line grows it only on a load slow
  enough to show that line.
- `components.css` grows by 161 bytes, to 16,397 measured by size-limit, 13 over 16 KiB, so the
  limit rose to 16.25 KiB on Jason's call, as record 13 gives. No script changes.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/room.spec.tsx` holds each wait still and reads it at the start, just after the first line
  shows, at 10,001 and 20,001ms, past the later waits, and once the part is drawn in one change. In
  all three engines, under a loading line and under two statuses, with the copy taller than every
  line, it finds the control after the room where it was at 1280 pixels and under text spacing at
  320 pixels, and in Chromium at twice the text size, with a value longer than the column too. In
  every writing mode under text spacing at 320 pixels, it finds the control after a room under a
  loading line where it was as the line shows and once the part comes. In every writing mode either
  way it finds only the latest line overlapping the room and reached at its center, with nothing
  scrolled. In Chromium it finds the scroll height of a box that scrolls and of a popover the same
  at the start, as the first line shows and once the part comes. There, under a later status taller
  than the room while it waits, it finds the room as tall as the taller of the copy and that status
  past the later waits, and the holder's scroll height grown by the room's growth alone. In Chromium
  it also finds a word longer than the column wrapped with nothing moved. In all three engines it
  finds the room the copy's width in a table cell, an inline block, a flex item, a popover and a
  `min-content` box at every stage, a piece of the drawn part placed past the room reached, a part
  of several pieces, loose or in one box, whole inside the room, and a paragraph and a list in the
  room standing the steps they stand in the same section outside it.
- `e2e/waiting.spec.tsx` reads the waits, reduced motion and script off for the statuses in a room
  after a copy as for them alone. With script off it finds neither the copy nor a status in sight
  or in the tree, and the `<noscript>` line after the room drawn and reached at its center. It
  finds the control after the statuses where it was across their waits, written alone and in a
  room, and in a room once the part comes. `e2e/loading.spec.tsx` finds a busy part's line outside
  a room keeping an inline block as wide as its words. `e2e/hidden.spec.ts` draws a room in every
  holder and way of writing of [record
  31](0031-a-box-out-of-sight-has-no-width-so-it-scrolls-nothing.md).
- Whether each line is said once as it shows in a room is walked by hand, under [Steps to check by
  hand](../hand-checks/README.md#a-waiting-line-in-a-kept-room).

## Sources

- MUI, [the Skeleton](https://mui.com/material-ui/react-skeleton/), which takes the content as its
  children, hidden, and is drawn at their size, read 2026-12-28.
- Chakra UI, [the Skeleton](https://chakra-ui.com/docs/components/skeleton), which does the same,
  read 2026-12-28.

[#1712]: https://github.com/jasonsdevspace/design-kit/issues/1712
[#1713]: https://github.com/jasonsdevspace/design-kit/issues/1713
