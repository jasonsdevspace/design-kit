# 61. A side panel and a sheet move by one transition

**Status:** accepted

## Context

A side panel slid in from its edge and a sheet rose from the foot of the screen, each by a keyframe
animation, and both went at once as they closed. Most design systems move a panel as it leaves too,
so a visitor sees where it went. A native `dialog` can do that in CSS only where the browser can
hold it over the page while it leaves, by a transition of `display` and `overlay`. Chrome and Edge
can. Safari 27 [turned the first off](https://bugs.webkit.org/show_bug.cgi?id=311648) for a dialog,
and Firefox has [neither](https://bugzilla.mozilla.org/show_bug.cgi?id=1834877).

## Options

**A. One transition of `translate`, both ways.** Chosen.

**B. The keyframe opening kept, with a transition for the close.** Rejected. A transition does not
start from where an animation has got to, so a panel closed partway through opening jumped to its
edge and left its scrim over the page for the length of the motion. One opened again partway through
closing jumped too. It was also the larger of the two.

**C. A script that holds the close back until the motion ends.** Rejected. It would reach every
browser, and the page behind would stay out of reach until the motion ended, so a quick tap or key
would be lost. It would also change what a page is told and when, as each close waits.

**D. No motion until every browser draws it.** Rejected. Neither Safari nor Firefox has a date, and
closing at once there costs a visitor nothing.

## Decision

Option A. Each form keeps its closed place as its own `translate`, and an open one has none.
`@starting-style` gives an opening the closed place to start from, in every browser at the floor but
Firefox 126 to 128, which open a panel and a sheet at once. Since both ways change the one property,
each picks up where the other stands.

The closing rule names no list of what to hold. It transitions `all` with `step-end` and
`allow-discrete`, so the dialog keeps its place above the page, its height and its display until the
motion ends. It sits in `@supports (overlay: auto)`, so a browser that could keep a dialog drawn but
not over the page closes it at once, and in a query for motion, since one cut to a hundredth of a
millisecond is still drawn for a frame.

The browser makes the leaving dialog inert, as the working group [resolved for any element on its
way to `display: none`](https://github.com/w3c/csswg-drafts/issues/8389), so focus, clicks and a
screen reader have the page from the start.

**What takes it out.** If the closing motion needs a second fix after it is released, its rule is
removed rather than fixed again. A panel and a sheet then close at once, as they did, and no script
changes. The opening stays as it is.

## Consequences

- In Chrome and Edge a panel or a sheet closed and opened again at once, or a moment later, stays in
  place or turns back from where it stands. 0.9.10 had it move into place again in every browser,
  which it still does in Safari and Firefox. A page that shows something new in it changes its title
  and moves focus there.
- A page that empties a panel as it closes waits for its motion, or the panel slides out blank. The
  reference shows how.
- A page's own `animation` on a panel or a sheet no longer takes the place of the opening, and
  `animationend` no longer fires for it. A page's own `transition` takes the place of both ways.
- Where a scrollbar takes room, it comes back in the frame the dialog closes, as it did, and a panel
  at that edge steps in by its width before it slides.
- A panel closed as a dialog beside it opens drops its scrim at once, so two never dim the page. Two
  dialogs with different parents still overlap for the length of the motion.
- A panel opened with `show()` leaves with the motion too, and can widen the page while it does. The
  reference offers these forms as modals alone.
- `components.css` grows by 121 bytes, to 16,173 measured by size-limit, and no script changes.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/dialog.spec.ts`, in Chromium, finds each form leaving by its own edge with its scrim, no
  slower than it came, turning back from where it stands when closed or opened partway, and never
  dimming the page by two scrims. It finds focus on the opener, a click and a Tab on the page, and
  no dialog in the browser's accessibility tree while one leaves. In WebKit and Firefox it finds
  each gone at once, so an engine that gains the motion fails there.
- The same spec, in all three engines, reads the opening's transition, its time and where it starts
  from, and finds a panel and a sheet gone at once for less motion.
- `e2e/dialog-react.spec.tsx` finds nothing left over the page where React takes a panel away as it
  closes.
- `e2e/picture.spec.tsx` finds a pictured sheet and side panel in a new theme as soon as the page.
