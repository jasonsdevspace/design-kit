# 48. Focus a part loses goes to the page's nearest place and stands in until the visitor's next press

**Status:** accepted, for `keepFocus` and `useKeptFocus`, amended in 0.9.13 by `moveFocusOut` for a
part the page takes away with focus inside it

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
- Where the whole part is removed, nothing moves, since the page's own change took the part away.
  Since 0.9.13 the page calls `moveFocusOut` first, as the amendment below says.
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
the nodes, and a plain page knows when it closes a drawer. Every library that restores focus
outside a focus trap, React Aria, Headless UI, Angular CDK and Ariakit among them, does so at such
an explicit point, and ShelfLens's `Drawer` already lands by a check of its own in its cleanup. So
the kit ships that check as it is.

- **`moveFocusOut(part, target, { fallbacks, preventScroll })`,** exported beside `moveFocus`. Where
  focus is inside the part as it is called, through open shadow roots, it reads the part's root and
  its homes, in `homeOf`'s order from the part outward, while the part is on the page, and asks
  `moveFocus` for the target and fallbacks, looked up in that root as the request lands, returning
  what calls the request off. Elsewhere it asks nothing and returns a function that does nothing. It
  keeps nothing past its own request. The request is asked at the call, so a page gone out of sight
  since, or a wait past the stale limit, drops it, and it lands only once the part has gone or focus
  has left it, so a close the page calls off moves nothing. Where a part inside another leaves with
  it, through slots and shadow roots, the request made for the inner part gives way to the outer
  part's, read at the call while both are on the page, and an inner part that leaves alone lands as
  usual.
- **It waits as a kept part's landing does and hands back what it lands on.** `moveFocus` from the
  call lands in the next frame, before a view's arrival asked from an effect of the same render,
  which then finds focus taken. So it asks a task after the second frame, the wait a kept part's
  landing takes so an effect React runs after the frame asks first, and that request lands first and
  leaves focus taken. The place it lands on is kept as handed back, as a closing panel's is, so a
  view asked later for the same press still finds focus free and takes it.
- **`useKeptFocus` calls it in its ref cleanup,** where React lets the part go while it is still on
  the page, with its latest target and fallbacks, and calls that element's request off as the same
  element is attached again, as `StrictMode` lets a part go and takes it back at once, while a part
  drawn afresh under a new key leaves the old one's request to land.
- **`keepFocus`'s watch is as on 0.9.12.** It reads nothing at its teardown and carries nothing past
  it.

What it leaves:

- A part a plain page takes away without calling `moveFocusOut` moves nothing, as on 0.9.12, and
  the reference shows the call.
- A closed shadow root reads as its host, as everywhere in the kit, so focus inside one in the part
  counts as inside the part.
- A `keepFocus` landing still waiting when the hook's part unmounts is canceled, as on 0.9.12.

Turned down:

- **Finishing the observer design for parts already off the page,** pull request
  [#1293](https://github.com/jasonsdevspace/design-kit/pull/1293). A second observer on the root,
  one state per watch and the roots a part was in kept for a landing held what a removed part,
  nested parts and parts moved between roots need, but every review of it from its second round on
  found bugs that came from reasoning about a part already off the page, its roots, its nesting and
  the visitor's presses read from a tree that no longer had them.
- **Landing at the watch's own teardown,** the first rounds of pull request
  [#1302](https://github.com/jasonsdevspace/design-kit/pull/1302). The watch read focus as a holder
  let it go and landed once the part had gone. A watch can have several holders, whose reads went
  stale or were overwritten, nested watches let go together needed the read to remember the inner
  one, and a page can let the watch go well before it takes the part away, as at the start of a
  close animation. Each review found more such bugs in the read.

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
  In WebKit, a click that gives the button no focus moves nothing. Since 0.9.13, `moveFocusOut`
  called with focus inside a part the page then removes lands on the target, then a fallback, then
  the main content, called with focus elsewhere moves nothing, called an await or a frame before the
  removal still lands, follows focus into an open shadow root inside the part, finds a widget's own
  place and never the host page's that shares its id, leaves the place it landed on to a page's
  request asked before it lands, is called off by the function it returns, drops a request where the
  page went out of sight after the call, lands on a target drawn afresh under the same id and on
  what a function target gives once the change draws it, lands on the app frame's body around a
  widget's shadow root with no main, moves nothing where the page calls the close off with focus
  still inside, and gives the outer part's place where nested parts, or a part slotted into another,
  leave together, while an inner part leaving alone lands. With React, a part that unmounts with
  focus inside goes to its fallback, in production and under `StrictMode`, one React takes away from
  a widget's shadow root finds the widget's own target, a view drawn on arrival after the landing or
  in the same transition as the unmount takes focus, a `StrictMode` remount with focus inside moves
  nothing, with one part or two on one ref, a part drawn afresh under a key its own button changes
  lands, and a render that changes the target as it takes the part away lands on the new target.
- `e2e/teardown.spec.tsx` and `e2e/leaks.spec.tsx` hold the watch to records 22 and 23 with every
  other attach, and `e2e/leaks-page.tsx` uses the hook, whose part unmounting with focus inside
  lands and leaves nothing running, in production and under `StrictMode`.
- `src/teardown.test.ts` holds in Node that a signal already aborted attaches nothing, that two
  signals hold one watch until both abort, and that teardown cancels a waiting frame and timer.
- size-limit holds "keepFocus alone", "useKeptFocus alone", "moveFocusOut alone" and the hooks an
  app's results page sends, with `useKeptFocus` among them.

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
