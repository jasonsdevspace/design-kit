# 32. A step between neighbors passes over one piece out of sight

**Status:** accepted, amended in 0.9.26

## Context

The flow spaces the pieces a container holds. Most of its steps are written between two neighbors,
with `+` or `~`: the short step under a title, a section heading's step, the step under a field's
intro, the smallest step under an eyebrow, the step for a group or a section under a heading, and
the line between rows. A few rules draw a first or a last piece its own way, with `:first-child`,
`:last-child` or `:nth-child()`: the footer's text, a table's edge cells and pinned column, a dock's
pair and the room kept for a toast.

A piece out of sight still counts as a neighbor to a selector. A page hides a heading with
`dk-visually-hidden` to name a band, hides a code block's head while a tab names it, keeps an empty
live callout waiting for its words, or writes a dialog closed until it opens. The browser draws none
of them in the flow, but `h2 + .dk-sections` still sees the hidden heading. So a group stood a step
under nothing, and a code block stood the short step under a head that was not there.

The main flow already passed over three of them, by stepping only from a piece that is not out of
sight. The steps that differ did not, and each rule spelled the list its own way. A dialog was in
none of the lists, though the browser always draws one out of the flow, closed or open.

## Research

No library surveyed passes over a piece out of sight in a step between two neighbors.

- Every Layout's Stack writes `.stack > * + *`. It says nothing of hidden pieces.
- Tailwind CSS v3 wrote `space-y-*` as `:not([hidden]) ~ :not([hidden])`. That skips the hidden
  attribute in the main flow, as the kit's flow does, but has no steps that differ. Tailwind v4
  moved to `:not(:last-child)` with the margin at the end, for speed on large pages.
- Bootstrap spaces a stack by `gap`, which a box out of the flow never takes. It has no step
  between two named neighbors.
- GOV.UK Frontend puts a margin on each piece and gives override classes. It has no sibling steps.
- Open Props ships tokens only, with no pieces to space.

## Options

- **A guarded anchor and one branch over one piece between.** A step is taken from a piece that is
  not out of sight, and a second branch takes it over one piece out of sight between the two. The
  list of what is out of sight is spelled one way everywhere. Chosen.
- **A guard with `~` alone for a step that differs.** The main flow takes its step this way, but
  `h2:not([hidden]) ~ .dk-sections` reaches past anything between, a heading in sight with a
  paragraph between too. A guard on what lies between needs the first piece to be the nearest, and
  goes wrong as soon as that piece repeats, such as a second `h3` in a section. Turned down.
- **`:has()` to look back.** `:has()` looks only forward, to a later sibling or a descendant. It
  cannot ask what stands before a piece. Turned down.
- **`:nth-child(of)`.** It counts a piece's place among those in sight. It cannot tie two pieces
  together as a pair. Turned down.
- **The step at the end of the first piece.** Moving every step to the margin under a piece, as
  Tailwind v4 does, would pass over pieces out of sight below it. It rewrites every rule of the flow
  and moves the space between pieces on every page that sets a margin above one, a change to how
  the flow spaces every page that no patch release should make. Turned down.

## Decision

Every step between neighbors is taken from a piece in sight. Each rule that differs has two
branches: the piece right after, and the piece after one piece out of sight. Every rule that names
the pieces out of sight names all eight, `.dk-visually-hidden, .dk-hidden-until-focus:not(:focus),
[hidden]:not([hidden='until-found' i]), .dk-callout[data-empty], :root[data-theme='dark']
.dk-only-light, :root[data-theme='light'] .dk-only-dark, dialog:not(.dk-picture[inert] *),
[popover]`, in that order. A picture for one theme is out of sight in the other, and its entry names
the theme on the root, since a list cannot read the system's scheme from a media query. The kit's
theme script always sets a theme on the root, so the hidden picture is the one listed. A link hidden
until focused is out of sight only while it has no focus, so once focused it takes its own line and
its step. The list asks for `:focus` on the link itself, where the rules that show and hide the link
ask for `:focus-within`. The two match alike on a link that carries the class, as the reference
writes it. Every element around what has focus answers to `:focus-within`, so with that in the list
WebKit tried each rule that reads it again over the whole page at every move of focus. A piece
hidden until found is in sight, since the browser draws it as a box, as the kit's own rule for
hidden leaves it. No step lands on a dialog or a popover, since a margin there would replace the
`auto` the browser centers a modal or a popover by, or move a popover off the place its anchor gives
it. A popover anywhere inside a container that spaces what it holds is held to the screen's height,
so one taller than the screen starts at its top and scrolls inside, where the browser's centering
would start it above the top. The hold is `100dvh`, not `100%`, which an anchored popover reads
against the cell its area gives it, so one near the screen's edge would be clamped there rather than
take the place a fallback such as `flip-block` offers. A popover takes no room in the page open or
closed, so its entry is the bare attribute, whatever its value, with no exception for a picture,
since the kit has no picture that draws a popover in place. A first or last piece is the first or
last in sight, by `:nth-child(1 of :not(...))` or `:nth-last-child(1 of :not(...))`. The table's
script finds the pinned cell by the same list, from the module that holds its one spelling.

On paper the section step and a page's end read a second list, the eight and `dk-hidden-in-print`,
which a page sets to leave a piece off paper. The class is in sight on screen, so it cannot join the
list every rule reads. The print block writes the two rules again with the paper list: a section
with no piece after it that prints keeps no step under it, and the last piece that prints on a
content page, an explainer that is `main` or last in it, and a footer page takes the end room, a
band in a content page keeping its own as on screen. The other rules that read the list do not take
the paper list, since a copy of each for a piece rarely hidden on paper would cost about as many
copies of the list again.

A code block, its title, a table's title and a list of steps set their margins to nothing, as the
eyebrow, the tabs and the rows do, so the step above each comes only from the flow or the title
over it. That moves those pieces on a page that writes one outside a container that spaces what it
holds. Unlike the option turned down above, it changes no space between pieces in the flow. It
holds four of the kit's own pieces to the rule its other pieces keep, that a piece carries no
margin of its own and takes its room from what holds it. The changelog names the four and says to
write them in a `dk-stack` or another container that spaces what it holds to keep a step.

## Consequences

- A step passes over one piece out of sight between two pieces. After two in a row, a piece takes
  the step it would take after any other piece. The reference says so.
- Passing over one piece costs the sheet's branches about 70 bytes gzipped, measured by size-limit,
  and passing over a second would cost about as much again.
- A page that hides a heading, a title, a code block's head or a row adds no step and moves none.
- The class for a link hidden until focused goes on the link. On a wrapper, the link inside still
  shows on focus, but the wrapper counts as out of sight all the while, in the space beside it, a
  button grid's columns and a table's pinned cell. No release's reference shows it on a wrapper. A
  breadcrumb passes over an item hidden until focused, as the reference says, so its two rules for a
  slash take an item with the class as in sight while the link in it has focus.
- A dialog, open or closed, adds no step and no room for a toast under it, and takes none, so a
  modal opens in the middle of the screen wherever it is written.
- On paper the last section that prints keeps the page's end room, and no step stands under it for
  a piece marked `dk-hidden-in-print`. The steps that differ under a title, a heading, an eyebrow
  or a field's intro still count the marked piece on paper, so the piece after one written right
  after those takes the flow's step there. The reference writes this as a support limit, which the
  marked piece written after the first piece of its container, or inside an element of its own,
  avoids.
- A popover, open or closed, adds no step and takes none, nor a content page's or a band's end room,
  so the page does not move as one opens, and an open one stands in the middle of the screen or
  where its anchor places it. A popover beside another piece out of sight is two in a row, as a pair
  of pictures is. A popover a page draws in place with a rule of its own inside a container that
  spaces what it holds still counts as out of sight, a support limit the reference writes, which
  the popover written inside an element of its own avoids.
- A piece hidden until found takes its step as any piece in sight does.
- With no theme on the root, under either scheme, the hidden picture still counts as a neighbor,
  so the shown one stands a step low when the hidden one is written before it, first in a container
  that spaces what it holds. That needs a page without the theme script, or with script off.
- The entries read the screen's theme, not paper's, so in the dark theme a pair first in what holds
  it, the dark picture written first, prints the light picture a step low.
- A pair beside another piece out of sight, such as a visually hidden heading, is two in a row, and
  a step passes over one alone.
- The reference writes these as support limits, and a pair written inside an element of its own
  avoids each of them.
- A rule added with `+`, `~` or a first or last piece fails the scope test until it is listed, with
  the guard or a reason.
- In 0.9.12 an inert picture draws a theme switch, a copy button and a stepper's buttons as
  attached and a dialog open in its place, as record 13 has it. The flow still counts a waiting
  control out of sight by its `hidden`, since taking a picture out of the rule for hidden in every
  list would repeat in every flow selector. A waiting control written as the bare child of a
  container that spaces what it holds takes no step, and the piece after it stands the step from
  the piece before it. The reference writes this as a support limit, which the control written
  inside an element of its own avoids, as a pair of theme pictures does. A dialog in an inert
  picture is drawn in the flow, so the list's entry for a dialog leaves it out,
  `dialog:not(.dk-picture[inert] *)`. It stands its step by a rule of its own, since no step of the
  flow lands on a dialog, and it is a piece in sight to every other rule, the room kept for a
  shown toast under it where it is last in a pictured frame's body.
- From 0.9.26 a `dk-button` right after a content page's or a band's section or group, or an app
  body's group, is drawn as a block as wide as its words, and so is a link hidden until focused
  while it has focus. A block's start margin folds into the room under the section, where an inline
  box's adds to it, so the button stands the section's step below it, as a paragraph does. The rule
  passes over one piece out of sight, as the steps that differ do, but takes no guard on the
  section and no copy on paper. It sets a display rather than a step, and a fold reads the boxes
  the browser draws, so a section or a group hidden by `hidden`, a page's own `display: none` or
  `dk-hidden-in-print` on paper leaves the piece after it the step it would take anyway. A full
  button keeps its width. Two bare buttons, or a button and words, right after a section no
  longer share a line, and the reference writes a row of buttons in a `dk-actions`.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/out-of-sight.spec.ts` draws every rule that steps from a neighbor or draws a first or last
  piece. It puts each piece out of sight before, between and after the pieces, and sets it on each
  piece in turn. Every piece in sight must stand where it stands with that piece left out. With
  nothing out of sight, each rule's pieces stand the step the reference gives them, so a rule that
  stops matching fails. It runs in Chromium, Firefox and WebKit.
- The same spec stands a group and a section under a hidden heading at the room they have with no
  heading, and reads a code block, its title, a table's title and a list of steps at no margin
  outside a container. It steps a piece hidden until found as one in sight in every rule, and
  opens a modal written after each piece a step is taken from, and after one piece out of sight
  that follows it, in the middle of the screen, and a popover written in the same places, an
  anchored one touching its button, one anchored near the screen's bottom flipping above its button
  whole, and one taller than a phone's screen at twice the text size,
  written in the page or inside an element of its own in a section, starting at the screen's top
  and scrolling inside. A closed popover beside a dialog or a hidden
  piece under a title is two in a row, and the piece after them takes the flow's step. A picture
  for one theme is drawn out of sight by the other theme on the root.
- `e2e/hidden.spec.ts` writes a pair of pictures first in a band, in each theme, with no step above
  the one shown and the next piece stepped from it.
- `e2e/table.spec.ts` brings a link out from under the pinned column of a row whose first cell is
  hidden.
- `src/scope.test.ts` finds every place a sheet reaches a neighbor or a first or last piece and
  holds them to a list, each with the guard or a reason. It holds every list of pieces out of sight
  to one spelling, fails a step added without its guard, and fails a step that could land on a
  dialog or a popover.
- `e2e/bands.spec.ts` ends a content page and a band on the room they have with nothing after the
  last section, with a popover after it closed and open. It prints a content page, a band in one, an
  explainer, one ending in a band, and a footer page with a piece marked `dk-hidden-in-print` at the
  end or between two sections, each with the room it prints with the piece left out, and the piece
  in sight on screen.
- `src/scope.test.ts` holds the print copies to their screen rules with the paper list in place of
  the list, and the class to `display: none !important` on paper alone.
- `e2e/app.spec.ts` stands a button, a link button and a focused link hidden until focus after a
  group in a page, a band and an app's body at the section's step, and the piece after a section or
  a group hidden by `hidden`, a page's own rule or `dk-hidden-in-print` on paper at the step it
  takes with the section left out. `e2e/out-of-sight.spec.ts` draws a button after a content page's
  group with each piece out of sight in turn. `src/scope.test.ts` holds the rule's list of sections
  and groups to the one that keeps the room under them.

## Sources

- Every Layout, [The Stack](https://every-layout.dev/layouts/stack/), read 2026-12-03.
- Tailwind CSS, [the upgrade guide's space-between
  selector](https://tailwindcss.com/docs/upgrade-guide), read 2026-12-03.
- Bootstrap, [Stacks](https://getbootstrap.com/docs/5.3/helpers/stacks/), read 2026-12-03.
- GOV.UK Design System, [Spacing](https://design-system.service.gov.uk/styles/spacing/), read
  2026-12-03.
- Open Props, [the project's site](https://open-props.style/), read 2026-12-03.
- MDN, [`:has()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:has) and
  [`:nth-child()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:nth-child), read 2026-12-03.

## Amendments

- 0.9.11: for a picture shown in one theme alone, which is out of sight in the other.
- 0.9.12: for a waiting control an inert picture draws, which the flow still counts out of sight,
  and a dialog drawn there, which it counts in sight.
- 0.9.16: for a popover, which the browser draws out of the flow as it does a dialog, and for a list
  on paper that adds a piece the page marks hidden in print.
- 0.9.21: for how a rule names the eight. The source sheets write `:--out-of-sight` for the list,
  and the build puts the eight in its place, so every shipped rule still names them all, as [record
  60](0060-the-source-names-the-list-of-pieces-out-of-sight.md) has it. The two lists of a hero of
  words alone stay written out. Also for the entry of a link hidden until focused, which asks for
  `:focus` on the link in place of `:focus-within`, for [#1639].
- 0.9.26: for a button right after a section or a group of sections, drawn as a block, for [#1744].

[#1639]: https://github.com/jasonsdevspace/design-kit/issues/1639
[#1744]: https://github.com/jasonsdevspace/design-kit/issues/1744
