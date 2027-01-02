# 53. A panel under its button rests on the browser's popover

**Status:** accepted, amended in 0.10.0

## Context

A page often needs a small panel that opens under the button that asked for it, such as one filter's
choices in a store. design-kit had a collapsible panel, which pushes the page down, and a dialog,
which takes the page over, and nothing between them. The site header's Pages list opens under its
button by the browser's popover and anchor positioning, but only as part of that header. Without a
piece, each page writes the hard part again: keeping the panel on the screen, closing it, and
keeping focus where a keyboard user expects it.

Each piece has a job of its own. The collapsible panel is part of the page. This panel is a short
visit beside the page, which stays usable while it is open. The dialog takes over.

## Options

**A. The browser's popover and anchor positioning, with script only for what they leave out.**
Chosen.

**B. A position worked out in script.** Rejected. It costs bytes on every page that has a panel,
lags behind the button on a scroll, and does over what every current engine does.

**C. Fallback places that pick the larger side.** Rejected. A long panel with a little room below
and more above then opens above, but in WebKit a new layout moved the panel's own scroll, which left
the focused Done out of view.

**D. `aria-expanded` written by script.** Rejected. The browser already says whether a button's
popover is open, and a second source can disagree with it.

**E. A tabindex on the button, for Safari.** Rejected. Safari focuses a pressed button that has one,
but Tab then still passes over the panel, where focus given by script as the button is pressed leads
Tab into it.

## Decision

Option A. `dk-panel dk-popover` on an element with `popover`, right after the button that names it
with `popovertarget`, opens under the button from its start edge, or its end edge with
`dk-popover-end`. The button is its anchor, with no name to write. It opens against the button's
other edge near a side of the window and above it near the foot, and where neither side has room for
a field and its action it slides over the button, inside the window. One too wide for either side of
its button takes the window's whole width as its room, under the button or above it. It is held to
the room on its side and scrolls inside, with a foot of Clear and Done that stays in sight in a
window at least 30rem tall.

`attachPopover(button)`, from `./controls`, and `usePopover()` in React add two things. The panel
closes as focus moves from the button or the panel to anything else in the page, a frame included,
and focus that goes nowhere the page can name leaves it open. The button, and a button or a box in
the panel, takes focus as it is pressed, heard on the way down so it holds focus before the page's
own handler draws the panel again. Enter in a form's field reaches the page as a click on the form's
button with no pointer, so focus stays where it is inside that form, and a page's own `click()`
moves none. A screen reader's press carries no pointer either, so its press on the form's button,
made with focus in the form already, leaves focus there too. The press that closes the panel by its
button leaves the closing to the browser, since Safari moves focus off a pressed button first, and a
panel closed by that would open again on the same press. The browser hands focus back as the panel
closes, only where focus was inside it. It does so only from the first popover open in a stack, so
`attachPopover` hands focus to the button itself for a panel whose button sits in an open popover,
as a tool's does in a toolbar's sheet, by record 66. A press outside hands nothing back, since the
browser leaves focus where the press lands.

The Pages list keeps its markup, and shares the rule that draws both and the module that closes both
as focus leaves.

A redraw that replaces the focused control is the page's to answer, with `keepFocus` and the panel
as its target, since `keepFocus` is three times the size of `attachPopover`, and a framework that
keeps the control needs neither.

## Consequences

- `components.css` grows by 276 bytes gzipped, `tokens.css` by 14 and every function of the controls
  by 157, and `attachPopover` alone is 1,138, within the budgets record 13 sets.
- In Safari 26, and probably earlier, Escape in a panel inside a dialog closes the dialog too.
  WebKit 26.0 and 26.5 fail, and 27.2 is right. No script answers the key for an engine already
  corrected, and the reference and the accessibility statement name the limit.
- Firefox to 146, Safari to 18 and Chrome to 128 have no anchor positioning and draw the panel in
  the middle of the window. Firefox 144 was tried, and the panel is usable there. Chrome 129 to 132
  probably draws it at the window's top start, by its support data.
- In WebKit 26.0, on a page that scrolls, a panel whose button is at the window's foot opens below
  it, past the window's edge, and the page has to be scrolled to reach it. WebKit 26.5 is right.
- A long panel with little room below opens below and scrolls, even where there is more room above.
- The classes, the function and the hook are public once released, so taking them out is a breaking
  change.

## How it is tested

`popover.spec.tsx`, in Chromium, WebKit and Firefox, holds focus on the button after a press, Tab
into the panel and out past either end, the panel closed by a second press inside a `main` that
takes focus, Escape, Done and a press outside with focus where each leaves it, one press moving from
one panel to the next, the panel open through a press on its own words, a `blur` event sent to the
window and a redraw, focus kept by `keepFocus` where a redraw replaces the control, focus into a
frame closing it, a pressed box focused and clear of the foot, focus left in a field by Enter and by
a page's own click, a panel too wide for either side of its button inside a 320 pixel window, right
to left and in a shadow root too, Escape in a dialog, and the same in a React page whose counts are
drawn again as a box is pressed. In Chromium it holds the panel's place at each edge, mirrored right
to left, in a pinned bar and on a 320 pixel phone at twice the text size, its height for one field,
one line and a foot, the expanded state and the name a screen reader is given, forced colors, no
movement and the audit. `teardown.spec.tsx` and `leaks.spec.tsx` hold its takedown, `drawn.test.ts`
its attach in jsdom, `scope.test.ts` the place its rule reaches a neighbor, and `chrome.spec.tsx`
the Pages list.

## Amendments

- 0.9.17: accepted.
- 0.10.0: `attachPopover` hands focus to its button from a panel whose button sits in an open
  popover, by record 66. A press outside hands nothing back, since the browser leaves focus where
  the press lands.
