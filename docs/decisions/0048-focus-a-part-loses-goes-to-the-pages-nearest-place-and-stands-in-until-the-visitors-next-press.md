# 48. Focus a part loses goes to the page's nearest place and stands in until the visitor's next press

**Status:** accepted, for `keepFocus` and `useKeptFocus`, amended in 0.9.13 for a part whose watch
is let go with focus inside it, as its removal follows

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
  here. The hand check on the phones below decides whether that holds.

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
  place.
- **It goes to the nearest place first.** The target, then each fallback, then the homes `moveFocus`
  would try, the app frame's body and the main content, but only those in the part's own root, so a
  widget never sends focus out to its host page. Where none takes focus, focus stays on the body. An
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
  that control, where the part is the innermost watched one around it.
- **It asks in the part's own document,** so a part inside a frame of the page's own origin finds
  focus free on that frame's body, and it lands only while the part is still on the page.
- **A control that left while it could still hold focus counts for nothing.** `focusout` clears the
  kept control, a microtask later, only where it could still hold focus, since Chromium fires it
  during a removal and every engine fires it once a control is hidden, made inert or disabled.
- **The hook's options are read as the control goes,** the same object the page gave, so
  fallbacks and `preventScroll` a later render changes apply.
- **It is taken down as every attach is.** By `signal`, as record 22 has it, or by the function it
  returns. The part is kept by its element, so a part watched again joins its watch and runs on the
  newest holder's target and options, as record 23 has it. Teardown disconnects the observer,
  removes the listeners, cancels a frame and a timer still waiting and ends a stand-in's listeners.
  Since 0.9.13 a part let go with focus inside it then lands as the amendment below says.
- **The hook reads its latest target and options as the control goes,** through a ref, so a function
  written inline on every render is never attached again. Record 20 says so beside the other hooks.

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
- Where the whole part is removed while its watch runs, nothing moves, since the observer watches
  only the part's own subtree. Since 0.9.13 the page lets the watch go first, as the amendment below
  says.
- A target given `preventScroll` must already be in view, or the page answers for WCAG 2.4.11
  itself.
- A status said in the same answer reaches a reader about 100ms after it is said, and the move about
  two frames after the removal. Whether a phone's reader speaks both rests on the hand checks below,
  so the reference has the target's name carry what changed, as "Results, 12 found" does, and a
  dropped status loses nothing.

## Amended on 2026-12-11, for 0.9.13

A part is often taken away whole with focus inside it, as a side drawer drawn only below a width
unmounts as the window widens, and focus then fell to the page's body with no handler to ask for it
([#1285](https://github.com/jasonsdevspace/design-kit/issues/1285)). Such a removal always has an
owner who knows of it while the part is still on the page: React lets a ref go before it removes
the nodes, and a plain page stops its watch before it removes the part. So the kit acts at the
watch's own teardown rather than by watching for the part's removal.

- **It reads focus once, as the first holder lets the watch go.** As the first holder's signal
  aborts, or the function `keepFocus` returns is called, whichever comes first, the watch reads, at
  once and only while the part is on the page, the control that has focus where it is inside the
  part and the part is the innermost watched one around it, and if so the part's root and its homes
  there. A later abort or call reads nothing, and a holder that joins later lets it read afresh. A
  part let go this way still counts as watched for an outer part let go before it lands, so
  `stopInner(); stopOuter()` tries the inner part's places alone. Its listener goes on each
  holder's signal as the watch is attached, so it reads before a listener the page adds to that
  signal later.
- **It lands only once the watch is down and that control can no longer hold focus.** A microtask
  after the teardown, where the control read is removed, hidden, inert or disabled, as when the
  page removes the part or hides it in the same task, it lands on the target, then each fallback,
  then those homes, with ids looked for in that root, by the same landing and stand-in as a control
  taken away, two frames and a task on and only on a free body. So a page's own request or a view's
  arrival for the same change, one asked from the effect of a transition's render among them, lands
  first. A part that stays on the page with focus inside, or one a `StrictMode` remount or a second
  holder takes back, moves nothing. The place it lands on is read through that root, so a request
  from inside a closed shadow root still takes it within the stand-in.
- **Once the watch is down the function the attach returns does nothing,** as record 22 has it, so a
  page that aborts its signal and then calls the function still lands.
- **The hook needs nothing new,** since its ref cleanup aborts the signal. It reads its part's root
  again in that cleanup, while the part is on the page, and looks its target up from there once the
  part has left, so a part React takes away from a widget's shadow root finds the widget's own
  place.

What it leaves:

- A part removed with no teardown moves nothing, as on 0.9.12, and the reference says to let the
  watch go before removing the part.
- Watched parts that go together try only the innermost part's places, so a part names a fallback
  outside itself, and an inner part the outer part's fallback too.
- A listener the page added to the holder's signal before attaching the watch, or one on a source
  signal an `AbortSignal.any` holder follows, runs before the watch reads. A page that removes the
  part there has taken focus away first, and the reference says to remove the part after the abort.
- A landing a control taken away inside the part already waits on when the watch is let go is
  canceled, as on 0.9.12, so a late answer that removes the focused control just before the part
  unmounts leaves focus on the body. Carrying it across the teardown would judge it against a part
  already off the page.

Turned down:

- **Finishing the observer design for parts already off the page,** pull request
  [#1293](https://github.com/jasonsdevspace/design-kit/pull/1293). A second observer on the root,
  one state per watch and the roots a part was in kept for a landing held what a removed part,
  nested parts and parts moved between roots need, but every review of it from its second round on
  found bugs that came from reasoning about a part already off the page, its roots, its nesting and
  the visitor's presses read from a tree that no longer had them. No established library repairs
  focus by watching for removals outside an active focus trap.
- **Narrowing that design to a part removed while focus is inside,** which still reasons about a
  part already off the page, where those bugs were found.
- **Asking `moveFocus` from nowhere at the teardown,** as a page does by hand in a ref cleanup. It
  lands in the next frame, before a view's arrival or an effect's request asked in a transition for
  the same change, which then finds focus taken and loses.
- **Keeping the last control that had focus from `focusin` and `focusout` for the teardown,** so the
  order of the signal's listeners would not matter. Firefox and WebKit fire no `focusout` as a
  focused control is removed, so a control kept that way cannot tell a host taken away long before
  the abort from one the abort's own removal takes, and the watch would land long after the visitor
  moved on.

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
  In WebKit, a click that gives the button no focus moves nothing. Since 0.9.13, a part whose watch
  is let go by its signal or its function and then removed, alone or with an element around it,
  goes to its fallback, one in a widget's shadow root to the widget's own place and never the host
  page's that shares its id, while focus elsewhere stays, a widget's host gone long before its watch
  is let go moves nothing, the function called after an abort took the watch down still lands, a
  landing a removed control started is called off as the part goes with its watch in the next frame,
  nested watches let go inner first try the inner part's places alone, a part hidden in the task its
  watch is let go lands, and a closed root's landed place stands in for the widget's next request.
  With React, a part that unmounts with focus inside goes to its fallback, in production and under
  `StrictMode`, a part React takes away from a widget's shadow root finds the widget's own target,
  a view drawn on arrival after the landing or in the same transition as the unmount takes focus,
  and a `StrictMode` remount with focus inside moves nothing.
- `e2e/teardown.spec.tsx` and `e2e/leaks.spec.tsx` hold the watch to records 22 and 23 with every
  other attach, and `e2e/leaks-page.tsx` uses the hook, whose part unmounting with focus inside
  lands and leaves nothing running once its stand-in ends, in production and under `StrictMode`.
- `src/teardown.test.ts` holds in Node that a signal already aborted attaches nothing, that two
  signals hold one watch until both abort, and that teardown cancels a waiting frame and timer.
- size-limit holds "keepFocus alone", "useKeptFocus alone" and the hooks an app's results page
  sends, with `useKeptFocus` among them.

Under [Steps to check by hand](../ACCESSIBILITY.md#a-part-that-keeps-focus), each with what follows
if it fails:

- **A double tap gives the filter focus,** with TalkBack in Chrome on a Pixel and VoiceOver in
  Safari on an iPhone. Where it does not, the kit counts a control pressed but never focused, as an
  arrival counts a press, and lands with `preventScroll` forced on, so a sighted tap never scrolls
  the page.
- **The status and the move both heard,** on both phones. Where the status is dropped, the target's
  name already carries what changed, so nothing further follows.
- **The heading said as focus lands,** on both phones. A target a reader cannot hear is the page's
  naming to fix, so nothing in the kit follows.
- NVDA has not been walked. Whether a slow answer pulls its browse mode cursor back is untested.
