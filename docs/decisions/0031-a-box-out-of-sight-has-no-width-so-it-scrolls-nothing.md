# 31. A box out of sight has no width, so it scrolls nothing

**Status:** accepted, amended in 0.9.25

## Context

`dk-visually-hidden` keeps words out of sight and still read by a screen reader. It was a box of one
pixel, clipped to nothing, pinned at the inline start of what holds it so words hidden late in a
wide table never widen the page, and pulled back a pixel on every side with `margin: -1px`, as most
libraries write it. An empty live callout was drawn the same way in two rules of its own, with the
same pull and no pin.

A page reading left to right with a section reading right to left scrolled sideways by a pixel. A
box's inline start follows its own direction and writing mode, not its holder's, so in that section
the start is the side the page scrolls toward, and the pull put the box a pixel past it. Each fix
for one setup found another: a section written top to bottom, where the inline axis runs down and
the pull lands on the bottom, a frame of the page's own, the callouts, and a positioned span with no
width at the end of a line that fills its frame, where a box of one pixel reaches a pixel past the
line whatever its pull.

A browser test then drew every rule that clips a box away in every setup a page gives it. The page
reads left to right or right to left. Only the holder takes the five ways of writing: left to
right, right to left, top to bottom with its lines running right to left or left to right, and top
to bottom reading right to left. The holder is the main content, a section padded, the full width
or flush with the screen, a table frame's cell, a frame of the page's own around a narrow box, a
full one or written itself, a frame whose column runs from the bottom, a dialog, and a positioned
span with no width at an end of a line that fills its frame, with the box first and last in it. The
test counts a failure entry for each setup and each way, sideways or down, that the page or the
frame scrolled. Before this change, in Chromium, Firefox and WebKit, hidden words gave 68, 79 and 68
entries, a hidden block the same, and each callout form 22, 31 and 22. The skip link gave none.

## Research

- **Bootstrap, Tailwind's `sr-only` and React Aria.** Each leaves a box of one pixel where the flow
  puts it, with no pin and `margin: -1px`, which Bootstrap added against a box overflowing the end
  of a container. On the grid, in Chromium, Firefox and WebKit, that form gives hidden words 22, 15
  and 22 entries and a hidden block 22, 31 and 22.
- **GOV.UK Frontend.** Its helper keeps the box of one pixel with `margin: 0`, since a negative
  margin can make VoiceOver on a Mac announce the text out of order. On the grid it gives hidden
  words 28, 52 and 24 entries and a hidden block 18, 26 and 18.
- **TPGi, The anatomy of visually hidden.** Leaving the box where it is, absolutely placed with no
  inset, avoids the problems of moving it away: a sideways scroll bar on a page read right to left,
  software that scrolls content into view, and a screen reader's visual tracking. A 2023 retest
  found every current browser and screen reader keeps content of no size in the accessibility
  tree. A note added that July, from Manuel Matuzović's test, found Safari does not let Tab reach a
  link with no width or height. WebKit dropped that check in March 2024, so Safari 18 reaches such
  a link and Safari 17, inside the kit's floor of 17.5, does not. A button or a form field takes
  focus at any size in both.
- **WebAIM, Invisible content just for screen reader users.** It warns against sizing content to
  zero pixels where a screen reader should read it. The box keeps a pixel of height, so it is never
  of no size at all.
- **The engines' scrollable overflow.** Chromium, Firefox and WebKit add no scrollable overflow for
  a box with no area, so a box of no width adds nothing a page or a frame can scroll to. CSS
  Overflow does not state this, which is why the grid is the guard.
- **MDN's browser data.** `:where()` reads its list forgivingly from Chrome 88, Firefox 82 and
  Safari 14, so Firefox 120, the kit's floor then, which lacked `:has()`, would keep the rest of a
  merged list. Two rules keep the rule for a callout marked empty clear of `:has()` without resting
  on that.

## Options

**A. The pin, with the box written across.** Keep `inset-inline-start: 0`, set
`writing-mode: horizontal-tb` and pull the box a pixel up only. Rejected, since a box of one pixel
pinned in a positioned span with no width still reaches a pixel past a line that fills its frame,
which gave hidden words 8, 8 and 4 entries in Chromium, Firefox and WebKit.

**B. Pinned on both axes.** Place the box at the block start and inline start of what holds it.
Rejected, since it moves the box away from its words, to the top of the holder, where a screen
reader's visual cursor jumps, and on the grid it still gave hidden words 10, 10 and 12 entries.

**C. A pull back along the line.** Keep the box of one pixel and pull it back toward the inside of
its line. Rejected, since which way is inside turns with every holder's writing, so a pull right
in one holder puts the box a pixel past the edge in another.

**D. No width.** Leave the box where its words would be, with no width, a pixel of height, no
margin and the clip. Chosen.

## Decision

Option D. The rule is `position: absolute`, `width: 0`, `height: 1px`, `margin: 0`, `padding: 0`,
`overflow: hidden`, `clip-path: inset(50%)`, `white-space: nowrap` and `border: 0`, with no inset.
`.dk-visually-hidden` in the base is the single source. Each of the empty callout's two forms
carries exactly its declarations and `background: none`. They stay two rules. The rule for a callout
marked empty names no `:has()`, so it hid the callout in a browser that lacked it, Firefox 120 at
the floor when this was written. Every browser at the floor in 0.9.9 reads `:has()`, and the mark
still takes out of sight a callout whose message holds a space, which the rule for an empty message
passes over. A unit test finds every rule that clips a box away, holds them to a fixed list, and
holds each copy to the source. The skip link keeps a rule of its own, placed at the page's top and
shown on focus, with a pixel of width, since Safari 17 does not let Tab reach a link with no width.

In 0.9.9 `dk-hidden-until-focus` came for a link shown in its own place once it is focused. It is
hidden by the source's rule, named in the same selector list as `.dk-visually-hidden`, and loses it
on focus. Drawn instead with the skip link's pixel of width where it stands, the grid gave it 28, 52
and 24 entries in Chromium, Firefox and WebKit, the figures GOV.UK's form gave hidden words, each
with the link last in a frame of the page's own or in a positioned span. A pull back by a pixel
moved the entries to other setups, and a fixed box scrolled nothing but stayed where the page's top
had put it, far from its words once the page scrolled. So it takes no width, and Safari 17 does not
let Tab reach it while hidden. The keyboard then misses it only in Safari 17, on Macs kept on macOS
12 and iPads kept on iPadOS 17, and the link repeats a way the page already shows.

## Consequences

- No rule scrolls a page or a frame in any setup the browser test draws, in Chromium, Firefox and
  WebKit, and a row's name, an error's hidden "Error:" and a callout's status read as before.
- The box sits where its words are, so a screen reader reads it in order and shows it in its place.
- Nothing a keyboard reaches wears `dk-visually-hidden` or goes inside it, since the clip hides the
  ring of anything focused there. A skip link is `dk-skip`, and a link shown in its own place once
  focused is `dk-hidden-until-focus`.
- Live announcements come from changes to the accessibility tree, not from the box's size. A status
  that fills inside the box holds its words, as a live region, in Chromium's tree.
- A new rule that clips a box away fails the unit test until it is listed, as the source, a copy or
  a reveal of its own.
- The tests read the names and descriptions a browser gives hidden words and a callout's status,
  the accessibility tree a screen reader reads from, not what a screen reader says.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/hidden.spec.ts` draws each rule in each setup and finds no scroll on the page or the frame,
  sideways or down, draws a callout marked empty whose message holds a space in each setup, which
  only the rule for the mark takes out of sight, and reads a row's name, an error's description and
  a callout's status in every way of writing, in all three engines. It also reads the box of a link
  hidden until focused at no width and a pixel of height in each setup. It draws a [kept
  room](0062-a-kept-rooms-stand-ins-share-one-place-the-latest-in-sight.md) under a loading line
  and under waiting statuses in each setup too, its earlier stand-ins clipped and a later status
  held out of flow inside it, and finds no scroll.
  `e2e/hidden-until-focus.spec.ts` shows that link in its place on focus, by the keyboard and by a
  script, clear of its neighbors and at its target, in all three engines.
- `e2e/table.spec.ts` draws hidden words in rows on a page and in a section read either way, in a
  frame's caption and cells written the other way from the frame, and last in a page's own
  scrolling frame, and finds no scroll. `e2e/sheets.spec.ts` and `e2e/controls.spec.tsx` measure
  the hidden box at no width and a pixel of height.
- `src/scope.test.ts` finds every rule whose `clip-path` or `clip` takes the whole box away, however
  it is written, holds them to the list, and holds the callouts' two rules to the source's
  declarations.

## Sources

- GOV.UK Frontend, [the visually hidden
  helper](https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/helpers/_visually-hidden.scss),
  read 2026-12-02.
- James Edwards, TPGi, [The anatomy of
  visually-hidden](https://vispero.com/resources/the-anatomy-of-visually-hidden/), read 2026-12-02.
- WebAIM, [Invisible Content Just for Screen Reader
  Users](https://webaim.org/techniques/css/invisiblecontent/), read 2026-12-02.
- Bootstrap, [the visually hidden
  mixin](https://github.com/twbs/bootstrap/blob/main/scss/mixins/_visually-hidden.scss), read
  2026-12-02.
- Tailwind CSS, [the `sr-only`
  utility](https://github.com/tailwindlabs/tailwindcss/blob/main/packages/tailwindcss/src/utilities.ts),
  read 2026-12-02.
- React Aria, [the `VisuallyHidden`
  styles](https://github.com/adobe/react-spectrum/blob/main/packages/react-aria/src/visually-hidden/VisuallyHidden.tsx),
  read 2026-12-02.
- WebKit, [bug 270713: Fix edge cases of keyboard navigations around `anchor`
  elements](https://bugs.webkit.org/show_bug.cgi?id=270713), read 2026-12-02.
- WebKit, `HTMLAnchorElement::isKeyboardFocusable` on [the Safari 17
  branch](https://github.com/WebKit/WebKit/blob/safari-7618-branch/Source/WebCore/html/HTMLAnchorElement.cpp),
  which asks for a box that is not empty, and on [the Safari 18
  branch](https://github.com/WebKit/WebKit/blob/safari-7619-branch/Source/WebCore/html/HTMLAnchorElement.cpp),
  which does not, read 2026-12-02.
- Adrian Roselli, [Live Region Support](http://adrianroselli.com/2026/01/live-region-support.html),
  January 2026, which finds a live region fails only when hidden, `aria-hidden` or not displayed,
  and says nothing of its size, read 2026-12-02.
- MDN, [browser compatibility data for
  `:where()`](https://github.com/mdn/browser-compat-data/blob/main/css/selectors/where.json), read
  2026-12-02.

## Amendments

- 0.9.12: to quote an error's hidden "Error:" without the space after it, which sits outside the
  hidden span.
- 0.9.25: for a kept room's cases in `e2e/hidden.spec.ts`, by record 62.
