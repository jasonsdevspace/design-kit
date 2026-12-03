# 31. A box out of sight keeps its own writing, pinned at its line's start and pulled a pixel up

**Status:** accepted

## Context

`dk-visually-hidden` keeps words out of sight and still read by a screen reader, as a box of one
pixel clipped to nothing. It was placed at the start of what holds it, so words hidden late in a
wide table never widen the page, and pulled back a pixel on every side with `margin: -1px`, as most
libraries write it. An empty live callout was drawn the same way in two rules of its own, with the
same pull and no inset.

A page reading left to right with a section reading right to left scrolled sideways by a pixel. A
box's inline start follows its own direction and writing mode, not its holder's, so in that section
the start is the side the page scrolls toward, and the pull put the box a pixel past it. Each fix
for one setup found another: a section written top to bottom, where the inline axis runs down and
the pull lands on the bottom, a frame of the page's own, and the callouts, which sit where the flow
would put them and pull the same way.

A browser test then drew every rule that clips a box to a pixel in every setup a page gives it: the
page and the holder written left to right, right to left and top to bottom, the holder as the main
content, a section padded, the full width or flush with the screen, a table frame's cell, a frame
of the page's own around a narrow box, a full one or written itself, a frame whose column runs from
the bottom, and a dialog, with the box first and last in it. Before this record the hidden text
scrolled a page or a frame in 3 setups in Chromium and Firefox and 23 in WebKit, and each callout
form in 22 in Chromium and WebKit and 31 in Firefox. The skip link scrolled nothing.

## Research

- **Bootstrap, Tailwind's `sr-only` and the A11y Project.** Each leaves the box where the flow puts
  it, with no inset. Bootstrap and Tailwind keep `margin: -1px`, which Bootstrap added against a box
  overflowing the end of a container, and the A11y Project keeps none. None fixes the box's writing
  mode, so each pulls along the line in a section written another way.
- **CSS Logical Properties.** `inset-inline-start` and the logical margins resolve against the
  box's own writing mode and direction.
- **MDN's browser data.** `:where()` reads its list forgivingly from Chrome 88, Firefox 82 and
  Safari 14, so a browser without `:has()`, such as Firefox 120 at the kit's floor, would drop that
  part of the list alone. The kit's own test of a browser without `:has()` drops each rule that
  names it whole, the stricter reading, which a merged rule fails.

## Options

**A. Fix each rule where it stands.** Change the hidden text's margin and the callouts' as each
setup is found. Rejected, since that was the cycle this record ends: each change was right for the
setups in view and wrong for the next, and the callouts drifted from the rule their comment says
they follow.

**B. One rule in the components, the callout drawn by the class.** Move the hidden text to the
components and have the callout's markup carry the class. Rejected, since `dk-visually-hidden` is
part of the base, which a page may load without the components, and a callout's `data-empty` mark is
set and removed by the controls, so a class on it would be one more thing a page keeps in step.

**C. One source in the base, copied where it has to be, held by a test.** The base's rule is the
source. Each of the callout's two forms carries exactly the source's declarations and no background.
They stay two rules, so a browser that drops the `:has()` rule whole still hides a callout marked
empty. A unit test finds every rule that clips a box to a pixel, holds them to a fixed list, and
holds each copy to the source.

## Decision

Option C, with the box's writing fixed. The rule places the box with `position: absolute` and
`inset-inline-start: 0`, sets `writing-mode: horizontal-tb`, keeps the one pixel box, and pulls it
with `margin: -1px 0 0`, a pixel up and never along its line. A box written across has its line
running sideways in any holder, so its start and the pull no longer turn with the holder's writing.
The callouts' two rules carry the same declarations with `background: none`. The skip link is listed
as a reveal placed at the page's top, since it shows itself on focus.

## Consequences

- The grid scrolls nothing in any setup, in Chromium, Firefox and WebKit, and a row's name, an
  error's "Error: " and a callout's status read as before.
- A hidden piece that is a stop of its own for a screen reader, such as a status line, has its ring
  at the start of its holder's line rather than beside the words around it. The reference says so.
- The base grows by the writing mode, and its size limit with it.
- A new rule that clips a box to a pixel fails the unit test until it is listed, as the source, a
  copy or a reveal of its own.
- A screen reader walk is still to do: VoiceOver on a Mac and on an iPhone, NVDA and TalkBack
  reading hidden words in a section written right to left and in one written top to bottom, and a
  callout's status as it fills. The tests read the names a browser gives, not what a screen reader
  says.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/hidden.spec.ts` draws each rule in each setup and finds no scroll on the page or the frame,
  sideways or down, and reads a row's name, an error's description and a callout's status in every
  way of writing, in all three engines.
- `src/scope.test.ts` finds every rule that clips a box to a pixel, holds them to the list, and
  holds the callouts' two rules to the source's declarations.

## Sources

- MDN, [browser compatibility data for
  `:where()`](https://github.com/mdn/browser-compat-data/blob/main/css/selectors/where.json), read
  2026-12-02.
- Bootstrap, [the visually hidden
  mixin](https://github.com/twbs/bootstrap/blob/main/scss/mixins/_visually-hidden.scss), read
  2026-12-02.
- Tailwind CSS, [the `sr-only`
  utility](https://github.com/tailwindlabs/tailwindcss/blob/main/packages/tailwindcss/src/utilities.ts),
  read 2026-12-02.
- The A11y Project, [Hide content](https://www.a11yproject.com/posts/how-to-hide-content/), read
  2026-12-02.
