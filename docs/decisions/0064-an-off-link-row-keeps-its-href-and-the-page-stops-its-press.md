# 64. An off link row keeps its href, and the page stops its press

**Status:** accepted

## Context

A link row that a visitor cannot use for now, such as a filter that would find nothing once another
is chosen, is off. It keeps focus with `aria-disabled="true"`, as [record
6](0006-a-control-state-is-an-attribute.md) has it for a button. A button does nothing by default,
so a handler that stops its press is enough. A link goes to its `href` by default, and it opens from
its menu, a long press on a phone and a drag to the tab bar too, which no script stops.

The 0.9.26 reference took an off row's `href` away and gave it `role="link"` and `tabindex="0"`, so
it stayed a link to a screen reader and a stop for the keyboard. In Safari's default settings, Tab
stops on an element only when it is a field, or when it has a tabindex and is not a link, and Safari
counts an element as a link by its `href`. So Tab stopped on the off row and passed over the live
rows beside it, and a keyboard visitor in Safari reached the one row they could not use and none of
the ones they could ([#1773]).

No tabindex makes an element act as a link does there. In WebKit, an `href` with `tabindex="0"` is
still a stop for Tab, and `tabindex="-1"`, or no tabindex on an element with no `href`, takes the
row out of every engine's order. Only an element that has an `href` and no tabindex is passed by
Safari's Tab and reached by Option+Tab, as a live row is. React Aria's `Link` takes a disabled link
out of the order that way, which record 6 rejects for a control a visitor should reach to learn why
it is off.

## Options

**A. The 0.9.26 markup, with Safari's stop listed in the accessibility statement.** Rejected, since
a keyboard visitor in Safari meets it on a normal page.

**B. A tabindex that follows the live rows'.** Rejected, since no such value exists, as above.

**C. A handler that design-kit ships.** Rejected. It would have one caller, take most of the room
the controls have left under [record 13](0013-controls-attach-to-markup.md)'s budget, and still do
nothing on a page with no script. Reading Safari's setting to choose the markup would be close to
sniffing the browser.

**D. The row keeps its `href`, and the page stops its press with one listener on the document.**
Ariakit's `accessibleWhenDisabled` keeps a disabled element focusable and cancels its press in the
capture phase, as this listener does. Chosen.

## Decision

Option D. An off link row keeps its `href` and takes `aria-disabled="true"` alone, with no `role`
and no `tabindex`. The page turns it off or on by setting or removing `aria-disabled`, and focus has
nothing to lose, since the row never stops being a link. The reference prints one listener on the
document for `click` and `auxclick` that calls `preventDefault()` when the press lands in an off
row, so a row the page draws or turns off after the script runs is covered too. It listens in the
capture phase, `document.addEventListener(type, handler, true)`, since a listener in the bubble
phase runs after every listener below it. SvelteKit listens for `click` on the `html` element and
React on its root, below the document, and each routes a press unless it is already stopped, so an
off row went to its `href` on such a page. In the capture phase the listener runs before any of
them, and no handler below the document can keep the press from it. A React page, which writes the
row itself, may call `preventDefault()` in the row's `onClick` and `onAuxClick` while it is off in
place of the listener. The row's `href` leads to a page that works, such as results that say there
are none. No sheet changes, since the off rules match `.dk-row[aria-disabled='true']` whatever else
the element has.

## Consequences

- The link's menu, a long press on a phone, a drag to the tab bar and a press before the page's
  script has run still open the `href`, so it must lead to a page that works. This was accepted over
  keeping the 0.9.26 markup and its stop in Safari.
- A page that moves to the new markup and leaves out the listener gets a row that looks off and
  still goes to its `href`, with nothing to say so, as record 6 has it for a button whose page
  forgets its handler.
- A page on the 0.9.26 markup keeps working as before, Safari's stop for Tab included, until it
  moves.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/rows-off.spec.ts` reads the list and the listener from the reference's own fences, and serves
  them between two fields, with a live row and a button after the list. In WebKit on macOS, Tab from
  the first field passes every row and the button, and Option+Tab stops on each. In Chromium and
  Firefox, Tab stops on each. Focus stays on a row as `aria-disabled` is removed, set and removed.
  In all three engines, a click, a Shift click, a Cmd or Ctrl click, a middle click, Enter,
  Shift+Enter, Cmd or Ctrl+Enter and a script's `click()` on the off row, a click on an off row
  drawn after the listener ran, and a click under a stand-in router that listens on the `html`
  element in the bubble phase, each leave the address as it was, ask for no off row's `href` and
  open no other page, where a click on a live row goes to it. With no listener, every press goes
  through in every engine. With the listener in the bubble phase, the router went to the off row's
  `href`. With a handler on each row in place of the listener, the row drawn later went to its
  `href`, which is why the listener is on the document. The 0.9.26 markup is still drawn off and
  kept a stop, ringed as a live row is.
- `examples/fences.test.ts` type-checks the listener as a page copies it.
- The walk of an off link row in the [hand-check steps](../hand-checks/README.md) presses the
  reference's markup with each screen reader.

## Sources

- Ariakit,
  [`accessibleWhenDisabled`](https://ariakit.com/reference/focusable#accessiblewhendisabled) and
  `disableEvent` in its focusable, which cancels `keypress`, `mousedown`, `click` and `auxclick` in
  the capture phase, read 2026-12-31.
- React Aria, [`Link`](https://react-aria.adobe.com/Link), which renders a disabled link as a `span`
  with `role="link"` and no tabindex, so it leaves the tab order, read 2026-12-31.

[#1773]: https://github.com/jasonsdevspace/design-kit/issues/1773
