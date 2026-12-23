# 57. The theme script lets Tab go on from a press in Chrome

**Status:** accepted

## Context

The reference writes a page's main content as `<main id="main-content" tabindex="-1">`, so the skip
link can move focus to it and a control that leaves the page has somewhere to hand its focus. A
press on plain text focuses the nearest element around it that takes focus, which there is the main
content.

The [HTML
standard](https://html.spec.whatwg.org/multipage/interaction.html#sequential-focus-navigation-starting-point)
starts the next Tab from the place of the press where that place is inside what has focus. Firefox
and Safari do. Chrome starts it from what has focus, as
[`Document::SequentialFocusNavigationStartingPoint`](https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/core/dom/document.cc)
returns the focused element before it reads the place it kept. So Tab after a click on a word
halfway down goes to the main content's first control and scrolls the page back to it. That meets
anyone who uses a mouse and a keyboard together, on every page written as the reference shows it.

## Options

**A. At the Tab key, in Chrome alone, take focus off the main content.** Chosen. Chrome then starts
from the place of the press, and the press itself focuses what it always did.

**B. Take the tabindex off as a press begins, and put it back before the click.** Built first, and
rejected. The press left focus on nothing, in every browser, and other code relies on the main
content holding it. A `moveFocus` asked late took focus from a visitor who had clicked elsewhere, a
panel the page closed after a Control-click took it back to its button, and an element with a
tabindex around the main content took the focus instead and sent Tab further back. Each needed an
exception of its own.

**C. Take the tabindex off and put it back as Tab is pressed.** Rejected, though it needs no check of
the browser today. It works because Chrome takes focus off an element at once as its tabindex goes.
Chromium's
[`AsyncFocusFixup`](https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/platform/runtime_enabled_features.json5)
flag, marked experimental as read on 2026-12-23, leaves that to the next rendering, by when the
tabindex is back and the main content still has focus. The fix would stop working with no error.

**D. The same as A in the controls.** Rejected. A page that loads none of them, such as a demo's
explainer, is where the fault was seen, and it would stay there.

**E. Lend the tabindex only while the main content has focus,** as GOV.UK Frontend does for its skip
link. Rejected. It leaves alone a tabindex the page wrote, so it mends no page that carries one, and
without script the skip link would move no focus. Safari does not tell a screen reader of a
fragment's target that takes no focus, by WebKit bug 335634.

## Decision

Option A. As Tab or Shift and Tab is pressed with focus on a `main` whose tabindex is exactly `-1`,
the theme script calls `blur()` on it. Chrome keeps the place of the press through a blur, and
starts from it once nothing has focus.

- **After a mouse press alone.** `scrollIntoView()` moves the place Chrome keeps too, so on a page
  that follows its skip link and then scrolls a sidebar's link into view, a blur would send Tab on
  from the sidebar. The script notes a press at `mouseup`, a tap's included, and forgets it as focus
  moves from one element to another, as the skip link moves it. The focus a press moves comes at its
  `mousedown`, before the note is made, so a press never undoes its own.
- **Not for a Tab the page cancels,** which moves no focus, nor for one with Control or Command,
  which is the browser's or the system's.
- **In Chrome alone.** In Firefox and Safari a blur sends Tab to the top of the page, and a click
  there needs no mending. The script looks for `Chromium` among the brands in
  `navigator.userAgentData`, which Chrome, Edge and other browsers built on Chromium give. Chrome on
  iOS is built on WebKit and gives none. A browser that gives no brands is left as it is.

This is the one place design-kit reads which browser it is in. A test of behavior is the rule, and
none can tell here. A page cannot read the place Tab starts from, and a Tab a script sends moves no
focus, so only a visitor's own key shows the fault, which is too late to choose.

The theme script was about the theme alone until now. This is the one other thing it does, since it
is the one script the reference has every page load. Nothing else joins it without a record of its
own.

## Consequences

- A press focuses what it did before, in every browser, so the controls and a page's own code read
  focus as they did.
- As Tab is pressed after a press, the main content loses focus before the next control takes it, so
  a page hears its `focusout` with no related target.
- A click, and then the page focusing the main content, sends Tab on from the click where the main
  content held focus already, as in Firefox and Safari.
- A page that calls `scrollIntoView()` after a click, with no move of focus between, moves the place
  Chrome keeps, so Tab goes on from what the page scrolled to and not from the click.
- A page that cancels Tab in a listener on the window added after the script is heard too late, and
  the main content loses focus there.
- Chrome keeps the fault in four places: a page with no script, a page served over plain HTTP, where
  Chrome gives no brands, a press on a disabled control, for which it sends no `mouseup`, and a
  widget with a `main` of its own at `tabindex="-1"` in a shadow root, whose host is what the script
  sees focused.
- The script's hash changes, so a policy that holds the hash by hand takes the new one.
- The script grows from 757 bytes gzipped to 979, in every page's HTML, inside the 1 KB record 13
  holds it to.
- Once Chrome starts Tab from the press by itself, the blur changes nothing a visitor meets, and it
  is let go when every Chrome at design-kit's floor does. If it proves to break code that relies on
  focus, it leaves design-kit, and the fault is left to Chrome.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/press.spec.ts`, in Chromium, WebKit and Firefox, on a page from a secure origin, presses
  plain text halfway down and finds Tab on the next control and Shift and Tab on the one before,
  with the main content focused by the press and the page where it was. It does so after a click, a
  tap, a right press, a click once the skip link has given the main content focus, one inside an
  element with a tabindex, one on words the page then removes and one after which the page focuses
  the main content. A right press in Firefox and the removed words in WebKit are left out, since
  each engine has a rule of its own there, and so is a tap in Firefox, where no phone is emulated.
  The Firefox and WebKit runs fail where the check of the browser is taken out.
- The same file follows the skip link to the main content's first control with the script and
  without it, and with a link elsewhere scrolled into view after a click. It finds focus kept for a
  Tab the page cancels and for one with Control or Command, a late `moveFocus` and a closing panel
  leaving a visitor where they pressed, an id found in a widget after a press on its button, and Tab
  left to Chrome, with no error, where the page is given no brands. A page answers the skip link
  itself with its address and history unchanged.
- `e2e/explainer.spec.tsx` follows an explainer's skip link with the script and without it.
- `src/vite.test.ts` holds the script's hash to the committed file, as record 4 has it.
