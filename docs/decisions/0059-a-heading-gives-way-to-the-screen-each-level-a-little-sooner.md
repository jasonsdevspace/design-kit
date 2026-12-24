# 59. A heading gives way to the screen, each level a little sooner

**Status:** accepted

## Context

On a phone 320 pixels wide, a visitor who doubles the text size leaves a page's column room for few
letters, so a long word in a heading breaks inside itself. The rule for that changed in [#1416] and
[#1480], and by 0.9.18 some headings gave way to the screen's width and others did not.

Two things went wrong at 320 to 390 pixels wide ([#1571]). The order flipped: at 320 pixels and
twice the text size a page's title drew at 37.9 pixels and a section's `h2` at 32, while a
`dk-panel-title` stayed at 40 and an `h2` no rule sized at 48. And a title set large got smaller as
the text grew, since the limit took the page's side steps from the screen and those grew with the
text. One set at 48 pixels drew at 42.7 at the usual text size and at 37.9 at twice it.

## Options

**A. A limit on a page's headings, each level a little sooner than the one above.** Chosen.

**B. No limit, each heading at its own size.** Rejected. Fixed sizes keep their order by arithmetic,
and the design systems looked at set no limit by the screen's width. But long words then break
inside themselves. In Arial, at twice the text size and with the sides at 16 pixels, "reservations"
breaks at 320 to 360 pixels wide in a title at design-kit's own size. In a title set at 3rem
"ShelfLens" and both halves of "inventory-reservations" break at every width measured, from 320 to
430 pixels.

**C. The limits on the text tokens.** Rejected. A token that gave way would shrink a stepper's
value, a button's sign and any words of a page's own that use it.

## Decision

Option A. A heading draws at its own size, or the size a page sets, up to
`max(var(--dk-text-body), (100vw - 2 * var(--dk-space-4-held)) / N)`, where N is a width in em:

| Heading                                                                       | N    |
| ----------------------------------------------------------------------------- | ---- |
| A page's, an explainer's, a band's and a hero's title, and an `h1` in a stack | 6.75 |
| A band's `h2`, and an `h2` no rule sizes                                      | 7    |
| A section's `h2` and a heading in `dk-sections`                               | 7.25 |
| A `dk-panel-title`                                                            | 7.5  |
| An `h3` no rule sizes                                                         | 7.6  |

- **The page's side steps stop at 16 pixels,** as an app's frame, a panel and a dialog on a phone
  already did. The limit then stays where it is as the text grows, and a line has 288 pixels in
  place of 256 at 320 wide and twice the text size.
- **No limit goes under the size of body text,** the page's own `--dk-text-body`, so a page or a
  look that sets it larger keeps its headings over it. A phone's browser enlarges by zooming the
  page, up to 300% in Chrome on Android, and without that floor every limited heading would draw
  smaller than the paragraph under it there.
- **A bare `h1` is left out** and keeps the browser's size. It is already over every other level,
  and a rule for it could enlarge one inside a `section` in a browser that draws it smaller there.
  `dk-app-title` and `dk-dialog-title` are left out too, since each tops a frame of its own.
- **A panel's title gives way a little sooner than a section's,** since a panel is narrower than the
  page's column. At 320 pixels it leaves its title 254, and at 7.25 a heavy word of twelve letters
  could need about 258. At 7.5 "Weatherproof" takes 249 there at twice the text size, and the title
  still stands over a bare `h3`.

Three pairs stay out of order, at every text size, as they were. A `dk-panel-title` under a
section's `h3` is larger than it, since that `h3` draws at the body's size. An `h3` with no class
inside an explainer's panel whose title is an `h2` is larger than that title, since an explainer
draws a panel's title at the body's size, for a panel under a section's heading. An `h2` with no
class in an app's body is larger than the `dk-app-title` over it, since the bar's title is sized for
the frame.

**What reopens it.** A visitor, or a check on a device, that shows readers are better served by a
larger title with a split word.

## Consequences

- At 320 pixels wide and twice the text size a title draws at 42.7 pixels, a band's heading and a
  bare `h2` at 41.1, a section's heading at 39.7, a panel's title at 38.4 and a bare `h3` at 37.4,
  over body text at 32. At the usual text size every heading at design-kit's own sizes, and the
  page's sides, draw as they did.
- A title grows less than the text does on a narrow phone. Under a phone's page zoom the 16 pixel
  sides grow too, so a title set at 48 pixels draws about a tenth smaller at 200% than at 100% on a
  screen 320 or 360 pixels wide.
- WCAG passes with the limits and without them. The order and the size are held because a visitor
  who asks for larger text should not get a smaller title.
- A page that pads its own column by `--dk-space-4` starts it further in than the header at a large
  text size, until it takes `--dk-space-4-held`. A page whose `--dk-space-4` is over 16 pixels has
  its sides narrowed to 16.
- A page whose own layer comes before `dk` and sizes an `h2` or an `h3` there, by its tag, a class
  or a reset, takes design-kit's size.
- The list of a page's contents holds its offset from the column and its links' side padding at 12
  pixels, so a link's ground and focus ring stay on the screen beside the narrower side.
- No size limit is raised, as [record 13](0013-controls-attach-to-markup.md) measures it.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/bands.spec.ts` draws a content page, an explainer, a band and a hero with every kind of
  heading, at 320 to 390 pixels wide and one to two times the text size, and again with a larger
  scale set on the root and on a look. It finds each heading no larger than the one over it, none
  under the body's size, none smaller as the text grows, and nothing cut off or sideways under wider
  text spacing. It holds the order again in the window a zoomed phone leaves, the long words whole
  in Arial, a panel's among them, every heading at its own size at the usual text size, and the
  page's parts on one line.
- `e2e/contents.spec.ts` finds a focused link's whole ring on the screen beside the page at one and
  a half and two times the text size.
- `src/tokens.test.ts` holds the sides of a band to the held step, on the root and on a look.

[#1416]: https://github.com/jasonsdevspace/design-kit/issues/1416
[#1480]: https://github.com/jasonsdevspace/design-kit/issues/1480
[#1571]: https://github.com/jasonsdevspace/design-kit/issues/1571
