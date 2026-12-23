# 57. The theme script lets Tab go on from a press on the main content

**Status:** accepted

## Context

The reference writes a page's main content as `<main id="main-content" tabindex="-1">`, so the skip
link can move focus to it and a control that leaves the page has somewhere to hand its focus. A
browser picks what a press focuses once `mousedown` has been handled, as the nearest element out
from the press that takes focus, so a press on plain text gives focus to the main content.

The [HTML
standard](https://html.spec.whatwg.org/multipage/interaction.html#sequential-focus-navigation-starting-point)
starts the next Tab from the place of the press where that place is inside what has focus. Firefox
and WebKit do. Chrome starts it from what has focus, so Tab after a click on a word halfway down
goes to the main content's first control and scrolls the page back to it. That meets anyone who
uses a mouse and a keyboard together, on every page written as the reference shows it.

## Options

**A. The theme script takes the tabindex off for the press alone.** Chosen. The reference has every
page load the script, so a page written as the last release's reference shows gets the fix with no
change to its markup.

**B. The same in the controls.** Rejected. A page that loads none of them, such as a demo's
explainer, is where the fault was seen, and it would stay there.

**C. Lend the tabindex only while the main content has focus,** as GOV.UK Frontend does for its skip
link. Rejected. It leaves alone a tabindex the page wrote, so it mends no page that carries one, and
without script the skip link would move no focus. Safari does not tell a screen reader of a
fragment's target that takes no focus, by WebKit bug 335634.

**D. Take the tabindex off for good as the page loads.** Rejected. The skip link and every piece
that falls back to the main content would have to give it back before they moved focus there, and so
would a page's own code.

## Decision

Option A. The theme script listens for `mousedown` on the window and passes over a press the page
canceled. It takes `tabindex="-1"` off the page's `main` around the press, so the browser finds
nothing there to focus. It puts it back at `mouseup` or in the next task, whichever comes first,
unless the page has set one by then.

- **The next task** covers a press that is held and a drag that ends outside the window.
- **`mouseup`** covers a tap, whose events a browser can send in one task, so a click that hands
  focus to the main content finds it ready.
- **Whichever comes first ends the other,** so a tabindex the page takes away in its click handler
  stays away.

Only a `main` whose tabindex is exactly `-1` is touched. An app's body with `tabindex="0"`, which a
keyboard scrolls, takes focus from a press as before, and so does a panel or a section.

A `main` with an element around it that has a tabindex, as a router's wrapper has, is left alone.
With the main content passed over, the browser would focus that element, and Chrome would send Tab
to its first control, further back than the main content's. So is a press of any button but the main
one, since a menu opens there rather than a place to go on from, and a panel closed by the page's
code reads the focus it moved as the visitor having left.

A `main` inside a shadow root is left alone. Safari gives a pressed button no focus, so a widget's
own `main` at `-1` takes it, and `focusOnArrival` and `moveFocus` look an id up from where focus is.
With that tabindex taken off too, a button in the widget that called either by an id sent focus to
the page's heading of the same id. The script reads the press by its target, which at
the window is the widget's host, so a widget inside the page's `main`, and words the page hands it
through a slot, still take the page's tabindex off.

The theme script was about the theme alone until now. This is the one other thing it does, since it
is the one script the reference has every page load. Nothing else joins it without a record of its
own.

## Consequences

- A main content with a tabindex of -1 takes no focus from a press on its plain text, in any
  browser. The press leaves focus on nothing, as it does on a page whose main content has no
  tabindex. A page that wants the focus writes `tabindex="0"`, or focuses the main content from its
  own click handler.
- In Safari, which focuses no pressed button without a tabindex, a press on such a button in the
  main content leaves focus on nothing too, where the main content took it.
- A `moveFocus` the page asks late, with the control pressed as its `from`, lands where the visitor
  has clicked plain text in the main content since, as it does where the main content has no
  tabindex. Focus on nothing counts as free, and it cannot be told from focus a removed or disabled
  control left there, so the request's rule stays as it is.
- With no script, Chrome keeps the fault, and so it does where an element around the main content
  has a tabindex. So does a press whose `mousedown` the page stops before it reaches the window, and
  a press on a disabled control, for which a browser sends `pointerdown` and no `mousedown`.
  Listening for `pointerdown` would hear it, but a touch sends that well before its mouse events, so
  the tabindex could not be put back in the same way.
- Chrome keeps the fault inside a widget that has a `main` of its own at `tabindex="-1"` in a shadow
  root. Looking an id up from the pressed element would let the script cover it, but it changes how
  every control finds an id, so it is left for a decision of its own.
- A page that starts React's hydration inside the press itself can log React's warning of a
  mismatched attribute in its development build, as the main content is read without its tabindex.
  The production build says nothing, and the tabindex is back either way. A press while hydration
  that began before it is still running logs nothing.
- The script's hash changes, so a policy that holds the hash by hand takes the new one.
- The script grows from 757 bytes gzipped to 950, in every page's HTML, inside the 1 KB record 13
  holds it to.
- It is let go when every Chrome at design-kit's floor starts Tab from the place of the press.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/press.spec.ts`, in Chromium, WebKit and Firefox, clicks on plain text halfway down a page
  written as the reference shows it, with the theme script alone, and finds the next Tab on the next
  control with the page where it was, and Shift and Tab on the one before the click. It finds the
  same after the skip link has given the main content focus. It reads the tabindex back by the click
  after a press and, in Chromium and WebKit, a tap, while a press is held and after a drag past the
  window's edge. It finds a press the page cancels, a tabindex of 0, a section and a value the page
  sets during the press left alone, a main content inside an element with a tabindex left alone, a
  handler's own change kept, and a widget's own main content left alone while the page's around it
  is not. With the script on the page, a pressed button in a widget that calls `focusOnArrival` or
  `moveFocus` by an id lands on the widget's own heading. A panel the page closes after a right
  press outside it leaves focus where the press put it. The skip link leads to the main content and
  then its first control with the script and without it, and a page answers the link itself with its
  address and history unchanged.
- `e2e/explainer.spec.tsx` follows an explainer's skip link with the script and without it.
- `src/vite.test.ts` holds the script's hash to the committed file, as record 4 has it.
