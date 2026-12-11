# 48. Focus a part loses goes to the page's nearest place and stands in until the visitor's next press

**Status:** accepted, for `keepFocus` and `useKeptFocus`, amended in 0.9.13 for a part removed with
focus inside it, which sends focus to the first place named that outlives it, as record 22's
amendment in 0.9.13 allows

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
  id is found from the root the part sits in outward. What a landing needs from around the part, its
  root, the nodes around it up to that root and the homes in that root, is read while the part is on
  the page and kept once it goes, so a part moved into a shadow root after the watch finds the
  widget's own place, and a part taken away still finds its root's places first, the watched parts
  that held it and the app frame's body or main content around where it was. Since 0.9.13 a place
  removed with the part takes no focus, so the walk goes on to the first place outside it, and where
  none of the part's own places is left, the places each watched part around it in its own root
  names come next, the nearest first, then the homes, since an inner part's places often leave with
  the outer part that held them. A watch taken down names none, unless its part went in the same
  removal, and once the landing that removal handed on has run, it names none either. The reference
  tells a page to name the nearest container or control that outlives the change and fall back to
  the page's heading, since a sighted keyboard visitor's next Tab from the body continues near where
  the control was.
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
  focus free on that frame's body.
- **A control that left while it could still hold focus counts for nothing.** `focusout` clears the
  kept control, a microtask later, only where it could still hold focus, since Chromium fires it
  during a removal and every engine fires it once a control is hidden, made inert or disabled.
- **The hook's options are read as the control goes,** the same object the page gave, so
  fallbacks and `preventScroll` a later render changes apply.
- **It is taken down as every attach is.** By `signal`, as record 22 has it, or by the function it
  returns. The part is kept by its element, so a part watched again joins its watch and runs on the
  newest holder's target and options, as record 23 has it. Teardown disconnects the observers,
  removes the listeners, cancels a frame and a timer still waiting and ends a stand-in's listeners.
  Since 0.9.13 a signal that aborts once a removal of the part, or of a node around it, was seen
  with focus inside, as `useKeptFocus` lets go in the task its component unmounts, or while its
  landing waits, leaves the landing to run as one request, as a `moveFocus` asked as a component
  unmounts is, while the function `keepFocus` returns always calls it off. A part whose removal went
  unseen, as a widget whose host the page removed, moves nothing, whether its signal aborts later or
  an answer draws inside it, since a part taken away hears nothing more of its own.
- **The hook reads its latest target and options as the control goes,** through a ref, so a function
  written inline on every render is never attached again. Record 20 says so beside the other hooks.

## Consequences

- A page names where focus goes when a later change takes the focused control away, in plain script
  or in React, and the app's own hook and its unwritten reliance on effect order go.
- One observer per watched part, a second that watches the children of each node around the part up
  to its root only while a control in the part has focus, and two capture listeners on the document
  only while a stand-in stands, so only a change on that chain wakes the second, and the page's
  other changes cost nothing. A page that keeps no focus adds nothing but the bytes of every
  function of the controls.
- A control hidden by a class or a style is not seen, since only three attributes are watched.
- A keyed reorder that moves the focused control drops focus to the body in every engine, but the
  control is still on the page and can hold focus, so nothing moves.
- A control a click leaves unfocused, as Safari and Firefox on macOS leave a button, was never kept,
  so nothing moves for it, and a pointer visitor never sees the page scroll to a heading they did
  not ask for.
- Focus inside a shadow root nested in the part, not itself watched, reads as its host, so a removal
  inside it is not seen.
- Where the whole part is removed with focus inside it, the walk goes on from the first place
  outside it, since a removal driven by a media query has no handler that could ask. Changed in
  0.9.13, where before nothing moved. A part inside a shadow root is seen going only where it leaves
  that root, or where `useKeptFocus` holds it, so through `keepFocus` a widget whose host the page
  removes moves nothing.
- A target given `preventScroll` must already be in view, or the page answers for WCAG 2.4.11
  itself.
- A status said in the same answer reaches a reader about 100ms after it is said, and the move about
  two frames after the removal. Whether a phone's reader speaks both rests on the hand checks below,
  so the reference has the target's name carry what changed, as "Results, 12 found" does, and a
  dropped status loses nothing.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/kept-focus.spec.tsx`, in Chromium, Firefox and WebKit, holds a removal landing on the target,
  then a fallback, then a home in the part's own root and never the host page's, a control made
  hidden, inert or disabled each landing, a keyed reorder moving nothing, a visitor's move before
  the change and during the wait kept, a page's `moveFocus` for the same change winning, a
  `useArrivalFocus` view drawn in a `startTransition` still taking focus, a key press and one second
  each ending the stand-in, the innermost of nested parts winning, open and closed shadow roots, a
  modal dialog's part passing over a fallback behind it, a page gone out of sight before the landing
  and a signal aborted before it moving nothing, and `useKeptFocus` reading its latest target with
  no new attach and its latest fallbacks. A control focused before the part is watched, by a script,
  by autofocus or by React before the part's ref attaches, in production and under `StrictMode`, is
  kept, and a part inside a frame of the page's own origin lands there. A part removed whole with
  focus inside it, alone, with an element around it, in the frame after a control in it went, or
  from an open shadow root whose own heading shares an id with the page's, lands on the first
  fallback outside it in its own root. Before 0.9.13 these held that nothing moved where the part
  went whole. Focus elsewhere as the part goes stays, a page's `moveFocus` asked as it removes the
  part wins, and the function `keepFocus` returns called once the part is gone moves nothing. A
  `useKeptFocus` part that unmounts with focus inside lands on its fallback, in production and under
  `StrictMode`, and a view drawn on arrival in the transition that took it away takes focus after.
  An outer part removed with focus in an inner watched part goes on to the outer part's fallback, a
  part moved into an open shadow root after the watch finds the root's own heading, through
  `keepFocus` and through `useKeptFocus`, and a control removed after the page aborts the watch
  starts nothing again. An outer watch the page called off before the removal names no place, while
  one let go by the same removal still does, a widget's part is never sent to a place a watched part
  of the host page names, and a widget whose host went with focus inside moves nothing when its
  watch is let go later, when an answer draws inside its part or when its part is emptied and then
  let go. An inner part removed by itself goes on to the outer part's fallback, a part removed from
  an app frame's body or a widget's main content lands there, and an outer watch let go while its
  part was away and then put back names no place. In WebKit, a click that gives the button no focus
  moves nothing.
- `e2e/teardown.spec.tsx` and `e2e/leaks.spec.tsx` hold the watch to records 22 and 23 with every
  other attach, and `e2e/leaks-page.tsx` uses the hook. The leak spec also takes a kept part away
  with focus inside before its landing, and finds nothing left running past its stand-in's second.
- `src/teardown.test.ts` holds in Node that a signal already aborted attaches nothing, that two
  signals hold one watch, its two observers, until both abort, that teardown cancels a waiting frame
  and timer, that a signal aborting once the part is gone leaves the frame waiting, that the
  function `keepFocus` returns cancels it all the same, and that the second observer watches the
  children of each node around the part, once, however often focus comes in.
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
