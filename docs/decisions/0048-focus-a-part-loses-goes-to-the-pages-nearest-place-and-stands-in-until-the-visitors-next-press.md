# 48. Focus a part loses goes to the page's nearest place and stands in until the visitor's next press

**Status:** accepted, for `keepFocus` and `useKeptFocus`, and its late landing kept on 2026-12-13 on
a walk of the live ShelfLens store in VoiceOver on macOS 26.6.2 with Safari 27.0, with the late move
untested in VoiceOver on iOS, in TalkBack and in NVDA, and changed in 0.9.14, when a part a hook
holds lands focus as its component unmounts or React hides it with focus inside, nested parts walk
out through each other's places, and one watch keeps a control focused before an inner part is
watched

## Context

`moveFocus` and `useFocusAfterDraw` move focus for a change a page knows it makes, asked in the
handler of the press or key or in an effect once React draws it, and an arrival moves it for a view
a press brings. Nothing watched for a focused control taken away by a change no handler asked for,
such as a filter a search answer removes long after the press that asked for it. Focus then falls
to the page's body, and a keyboard or screen reader visitor starts again from the top. An app kept
a hook of its own for this, which read focus from the document, asked `moveFocus` after every render
of its results, and relied on its effect running after its children's, so an arrival below it asked
first. It missed a control removed by a child's own render, and inside a closed shadow root it would
have seen only the host.

Two engines fire nothing as a focused control is removed. Firefox and WebKit leave focus on the body
with no `blur` or `focusout`, while Chromium fires both. In every engine, focus is on the body by the
next frame after the focused control is removed, made `hidden`, made `inert` or disabled, and a
`MutationObserver` sees each.

## Options

**A. A watch on the part by a `MutationObserver`, landing late and standing in for a short time.**
Listeners for `focusin` and `focusout` on the part keep the control focused there, and the observer
watches the part's children and the `hidden`, `inert` and `disabled` attributes in it. Once the kept
control can no longer hold focus, the watch waits two frames and then a task, and lands only where
focus is still on the body. Chosen.

**B. A hook alone, with an effect after every render, as the app had it.** Rejected. It is React
only, it misses a removal a child's own render makes, and its precedence over an arrival rests on
the order of a parent's and a child's effects, which a page that calls it lower in the tree turns
around. Record 20 also has every hook wrap a function in `./controls`.

**C. Act on `focusout` alone, with `relatedTarget` null and the target gone.** Rejected. Firefox and
WebKit fire nothing as a focused control is removed, so it would work in one engine.

Within option A, these were turned down:

- **Landing in one frame, as `moveFocus` does.** The observer runs before React's passive effects,
  so the watch would land before an arrival asks, and a reader could hear the drawer's title and
  then the heading.
- **A stand-in of ten seconds, the backstop a request lives by.** A reader in browse mode or swiping
  leaves DOM focus on the heading, so a request ten seconds on would pull them back. An arrival
  limits a press to five seconds for the same reason.
- **Reading the visitor's last press, as an arrival does for Safari.** It loads the presses'
  listeners on every page that keeps focus, and a control Safari never focused counts for nothing
  here. The walks on the phones below did not settle whether a double tap gives the control focus,
  since the drawer walked opens with focus on its title, where the kit lands too.

For a part a hook holds that unmounts with focus inside, added in 0.9.14, these were turned down:

- **An observer over a detached part,** [#1293] in its first form and its state-table form. Every
  round found a bug from reading a tree that no longer held the part: a root read at attach that a
  move made stale, homes read after removal, nested roots, paths and presses.
- **Observers on the composed roots with a root read at attach,** from the prior-art research. It is
  the first commit of [#1293] and its second, so the same class.
- **A landing at the watch's teardown for every abort,** the first design of [#1302]. A watch can
  have several holders, and a plain page can let go well before the part goes, as at the start of a
  close animation.
- **A public `moveFocusOut` helper,** the last design of [#1302]. A second request beside the watch
  moved focus twice, needed a second home rule, and dropped inner requests behind outer ones.
- **Writing the hook's target during render,** [#1302]. A render React throws away would leave a
  target the page never committed.
- **Calling a handed-on landing off from the teardown helper or from the options a holder sets.**
  Those options are also set from the microtask that runs as another holder lets go, so the call-off
  lives where `keepFocus` joins an attach of the same element.
- **The innermost part's places alone for nested parts.** Turned down by the owner on 2026-12-13,
  since the outer parts name places that outlive the inner one.
- **A `focusout` path.** Only Chromium fires it as a control is removed.
- **Leaving it to each page,** as ShelfLens did by hand. A hook whose job is keeping focus would
  keep dropping it as its own component unmounts.

## Decision

Option A:

```ts
// @jasonsdevspace/design-kit/controls
export type KeptFocusOptions = AttachOptions &
    Pick<MoveFocusOptions, 'fallbacks' | 'preventScroll'>;
export const keepFocus: (
    part: Element,
    target: FocusTarget,
    options?: KeptFocusOptions
) => () => void;

// @jasonsdevspace/design-kit/react
export const useKeptFocus: <Part extends HTMLElement>(
    target: FocusTarget,
    options?: Omit<KeptFocusOptions, 'signal'>
) => RefCallback<Part>;
```

- **It lands late, and only on a free body.** A task after the second frame, so a page's own
  request, a `useFocusAfterDraw` request and a view's arrival for the same change land first, one
  asked from the effect of a transition's render among them. It lands only where focus is still on
  the body, by the same free-focus check `moveFocus` uses, so a visitor who moved on keeps their
  place. A landing asked as a part a hook holds unmounts, or one handed on, lands only on a blank
  body, so a stand-in or a dialog's handback is not free for it.
- **It goes to the nearest place first.** The target, then each fallback, then the target and
  fallbacks of each watched part around it, outward, then the homes `moveFocus` would try, the app
  frame's body and the main content, but only those in the part's own root, so a widget never sends
  focus out to its host page. Where none takes focus, focus stays on the body. An
  id is found from the part outward. The reference tells a page to name the nearest container or
  control that outlives the change and fall back to the page's heading, since a sighted keyboard
  visitor's next Tab from the body continues near where the control was.
- **The focus it lands stands in for a short time.** Until the visitor's next `keydown` or
  `pointerdown`, or for one second, whichever comes first, a kit request still takes the place it
  landed on, so an arrival whose effect came later still reaches its heading. It is written to the
  shared record of focus the kit handed back, with a time one second ahead, and capture listeners on
  the part's document set that time back to zero at the next press and come off, as a timer takes
  them off too. This changes how every kit request judges free focus, which is why it has a record
  of its own.
- **The innermost watched part keeps the control.** An outer part's `focusin` finds another watched
  part on the event's composed path before itself and lets the control go.
- **A control focused before the watch counts.** A part watched while a control inside it already
  has focus, by autofocus, a script or React focusing a child before the part's ref attaches, keeps
  that control, where the part is the innermost watched one around it. The watch then takes the
  control from every watched part around it, so one watch holds it.
- **It asks in the part's own document,** so a part inside a frame of the page's own origin finds
  focus free on that frame's body, and it lands only while the part is still on the page, except a
  landing asked or handed on as a hook's part unmounts.
- **A control that left while it could still hold focus counts for nothing.** `focusout` clears the
  kept control, a microtask later, only where it could still hold focus, since Chromium fires it
  during a removal and every engine fires it once a control is hidden, made inert or disabled.
- **The hook's options are read as the control goes,** the same object the page gave, so
  fallbacks and `preventScroll` a later render changes apply.
- **It is taken down as every attach is.** By `signal`, as record 22 has it, or by the function it
  returns. The part is kept by its element, so a part watched again joins its watch and runs on the
  newest holder's target and options, as record 23 has it. Teardown disconnects the observer,
  removes the listeners, cancels a frame and a timer still waiting and ends a stand-in's listeners,
  except a landing handed on. An attach of the same element in the same task calls off a landing
  asked with focus on a control, and hands one handed on from a blank body back to the watch under
  its own gate, the part on the page and focus free.
- **The hook reads its latest target and options as the control goes,** through a ref, so a function
  written inline on every render is never attached again. Record 20 says so beside the other hooks.
- **A landing asked as a hook lets its part go reads everything but the places' values in the ref
  cleanup,** while the parts are on the page: whether focus is inside, the chain of watched parts
  around the part with each one's root, and the homes in the innermost part's root. It reads nothing
  from the part as it lands. A landing on the plain path reads the homes as it lands, while the part
  is still on the page, so a main content drawn afresh during the wait counts. A hook holds its part
  as one more holder, so a later `keepFocus` of the element runs on its own target and options, and
  once the hook lets go of a part the page still watches, a part around it asks in its place.

## Heard in screen readers

A review of the late case doubted it. WCAG counts a focus move as a change of context, and 3.2.2 On
Input warns of one the visitor did not expect, while a move seconds after the press could pull a
screen reader's reading cursor away from wherever the visitor had gone since. WCAG's Understanding
page for 3.2.2 says activating a link or a button is not a change of setting. In the store walked
below the controls an answer takes away are a category link and Clear all filters, so the move there
is not a 3.2.2 failure, while a page whose answer takes away a checkbox, a radio button or a select
answers for 3.2.2 itself. A page that says the answer on its status line already meets 4.1.3 Status
Messages, whether focus moves or not.

The late case was walked on the live ShelfLens store on December 13, 2026, in VoiceOver in Safari
27.0 on macOS 26.6.2, with keyboard focus following the VoiceOver cursor and without it. A category
link that held focus was taken away by an answer held 3 seconds. In neither setting was the reader
pulled back from where the visitor had read on to during the wait. Where the visitor stayed put,
VoiceOver said the results heading as focus landed, the next Tab went on into the results toolbar,
and the status line was heard after the move. The late case stays on that walk. The store differs
from the page the hand checks below build, with links where that page has buttons and an answer 3
seconds late where it has 2, so that page's own walk stays a hand check.

The walks on the phones, in VoiceOver in Safari on an iPhone and TalkBack in Chrome on a Pixel, did
not test the late move. The store's Filters drawer opens with focus on its title, which is also the
kit's target there, so unless a double tap gives the link focus the kit had nothing to move, and the
walks cannot tell the two apart. Both phones said "Filters" and neither reader was pulled back,
which holds either way. The late case on iOS and Android stays a hand check below, settled by a walk
that reads `document.activeElement` after the double tap or on a page whose target differs from
where its dialog opens. NVDA has not been walked.

## Consequences

- A page names where focus goes when a later change takes the focused control away, in plain script
  or in React, and the app's own hook and its unwritten reliance on effect order go.
- One observer per watched part, and two capture listeners on the document only while a stand-in
  stands. A page that keeps no focus adds nothing but the bytes of every function of the controls.
- A control hidden by a class or a style is not seen, since only three attributes are watched.
- A keyed reorder that moves the focused control drops focus to the body in every engine, but the
  control is still on the page and can hold focus, so nothing moves.
- A control a click leaves unfocused, as Safari and Firefox on macOS leave a button, was never kept,
  so nothing moves for it, and a pointer visitor never sees the page scroll to a heading they did
  not ask for.
- Focus inside a shadow root nested in the part, not itself watched, reads as its host, so a removal
  inside it is not seen.
- Where the whole part is removed, nothing moves, since the page's own change took the part away.
  That holds for a page without React, and for two shapes with one: a plain part inside an
  unmounting hook part whose own landing waits, and a plain outer part that unmounts around a hook
  part while its own landing waits. Each plain part's landing keeps the rule that a part taken away
  moves nothing, and [#1332] takes both up.
- A target given `preventScroll` must already be in view, or the page answers for WCAG 2.4.11
  itself.
- A status said in the same answer reaches a reader about 100ms after it is said, and the move about
  two frames after the removal. VoiceOver on macOS spoke both, while the walks on the phones did not
  record whether a status was heard, so the reference has the target's name carry what changed, as
  "Results, 12 found" does, and a dropped status loses nothing.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/kept-focus.spec.tsx`, in Chromium, Firefox and WebKit, holds a removal landing on the target,
  then a fallback, then a home in the part's own root and never the host page's, a control made
  hidden, inert or disabled each landing, a keyed reorder moving nothing, a visitor's move before
  the change and during the wait kept, a page's `moveFocus` for the same change winning, a
  `useArrivalFocus` view drawn in a `startTransition` still taking focus, a key press and one second
  each ending the stand-in, the innermost of nested parts winning, open and closed shadow roots, a
  modal dialog's part passing over a fallback behind it, a page gone out of sight before the landing
  moving nothing, a signal aborted before the landing and the whole part removed moving nothing, and
  `useKeptFocus` reading its latest target with no new attach and its latest fallbacks. A control
  focused before the part is watched, by a script, by autofocus or by React before the part's ref
  attaches, in production and under `StrictMode`, is kept, a part inside a frame of the page's own
  origin lands there, and a part the page takes away in the frame after the removal moves nothing.
  In WebKit, a click that gives the button no focus moves nothing. With React, a part a hook holds
  lands on its fallback as its component unmounts with focus inside, in production and under
  `StrictMode`, and as an ancestor unmounts, and leaves focus on the body where no place outside is
  named. Nested parts that unmount together land once on the outer part's fallback, or on an inner
  fallback that outlives both before the outer target. An inner part with an autofocused control
  lands once on its own fallback as it unmounts or as the control goes, and a control removed inside
  nested parts that stay tries the outer part's target before the homes. A part in an open shadow
  root lands on the root's own element, and on the page's element found outward once the root's goes
  with the part. A target changed in the commit that unmounts the part is the one focused, and one
  from a render thrown into an error boundary never is. A page's `moveFocus` and a dialog's handback
  in the same commit win with one move, a view's arrival after the landing still takes focus, a
  control removed before the part unmounts still lands, and focus outside the part stays. A part
  hidden by `Activity` or by a Suspense boundary lands on its fallback outside in all three engines.
  A hook part around a plain part lands on the plain part's fallback, and under `StrictMode` the
  plain part keeps its control. A ref made afresh on every render keeps the control through a render
  and lands where one commit removes the control and attaches it again, and focus an effect's second
  run under `StrictMode` puts on the body stays there. A part that goes with the host of its open
  shadow root finds the page's element by its id, a later `keepFocus` of an element a hook holds
  runs on its own target, an outer part asks once the hook lets go of a part the page still watches,
  and a plain part finds a main content drawn afresh during the wait.
- `e2e/teardown.spec.tsx` and `e2e/leaks.spec.tsx` hold the watch to records 22 and 23 with every
  other attach, and `e2e/leaks-page.tsx` uses the hook, whose part unmounted with focus inside
  lands and holds nothing past the stand-in's second.
- `src/teardown.test.ts` holds in Node that a signal already aborted attaches nothing, that two
  signals hold one watch until both abort, and that teardown cancels a waiting frame and timer.
- size-limit holds "keepFocus alone", "useKeptFocus alone" and the hooks an app's results page
  sends, with `useKeptFocus` among them.

Under [Steps to check by hand](../ACCESSIBILITY.md#a-part-that-keeps-focus), each with what the
walks above heard and what follows:

- **A double tap gives the filter focus,** with TalkBack in Chrome on a Pixel and VoiceOver in
  Safari on an iPhone. Both phones said "Filters" once the link went, which is where the drawer puts
  focus as it opens and the kit's target there, so the walks settled neither this nor whether the
  kit moved focus at all. A walk that reads `document.activeElement` after the double tap settles
  both. Where a double tap gives no focus, the kit counts a control pressed but never focused, as an
  arrival counts a press, and lands with `preventScroll` forced on, so a sighted tap never scrolls
  the page.
- **The status and the move both heard,** on both phones. The status line was heard after the move
  on macOS, and the walks on the phones did not record whether a status was heard. Where the status
  is dropped, the target's name already carries what changed, so nothing further follows.
- **The heading said as focus lands,** on both phones. Both said "Filters", the drawer's title,
  after the link went, which shows the title is heard but not that the kit moved to it, and
  VoiceOver on macOS said the results heading. A target a reader cannot hear is the page's naming to
  fix, so nothing in the kit follows.
- NVDA has not been walked. Whether a slow answer pulls its browse mode cursor back is untested.

[#1293]: https://github.com/jasonsdevspace/design-kit/pull/1293
[#1302]: https://github.com/jasonsdevspace/design-kit/pull/1302
[#1332]: https://github.com/jasonsdevspace/design-kit/issues/1332
