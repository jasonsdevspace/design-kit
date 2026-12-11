# 48. Focus a part loses goes to the page's nearest place and stands in until the visitor's next press

**Status:** accepted, for `keepFocus` and `useKeptFocus`, amended in 0.9.13 for a part removed with
focus inside it, which sends focus to the first place named that outlives it, as record 22's
amendment in 0.9.13 allows, and for a watch kept in one explicit state, which sees only the changes
on the kept control's path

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
- **It goes to the nearest place first.** The control itself where it was only moved inside the part
  and can still hold focus, then the target, then each fallback, then the places each watched part
  around it in its own root names, the nearest first, then the homes `moveFocus` would try, the app
  frame's body and the main content, but only those in the part's own root, so a widget never sends
  focus out to its host page. The homes are read as the landing runs, from the part where it is on
  the page, else from the nearest node of its path still there, so a `main` a route change put in
  place of the one around a part taken away takes focus. Where none takes focus, focus stays on the
  body. A place removed with the part takes no focus, so the walk goes on to the first place outside
  it, and an inner part's places often leave with the outer part that held them. The reference tells
  a page to name the nearest container or control that outlives the change and fall back to the
  page's heading, since a sighted keyboard visitor's next Tab from the body continues near where the
  control was, to make each target a heading with `tabindex="-1"` and a visible focus ring, and to
  treat a `main` as the last resort, given its own `tabindex="-1"`, since a `main` with none is
  passed over.
- **A watch is in one state at a time, and one function changes it.** Idle keeps no control and
  hears nothing, so the page's other changes cost nothing. Holding keeps a focused control. Pending
  waits to land for a loss it saw. Stopped is taken down. The callbacks, `focusin`, `focusout`, the
  two observers, the landing's bound and the teardown, only ask that function for a change, and it
  sets the observers, the context and the landing for the state it goes to, as the table has it.

    | Change                                                                                                                                                                                                                            | Observers                                                                                                                                                  | Context (root, path, outer watches)                                                                                           | Landing                                                               |
    | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
    | Start or `focusin`, focus outside the part or in a watched part inside it, to Idle                                                                                                                                                | none                                                                                                                                                       | none                                                                                                                          | canceled                                                              |
    | Start, or `focusin` in the innermost part from Idle or Pending, to Holding                                                                                                                                                        | the part and each open shadow root between the control and the part, and the children and `hidden` and `inert` of each node around the part up to its root | read from the live tree                                                                                                       | canceled                                                              |
    | Holding, `focusin` on a control of the innermost part with no change heard                                                                                                                                                        | each open shadow root newly between the control and the part added                                                                                         | the path below the part read again, the rest as it was                                                                        | none                                                                  |
    | Holding, a change off the path                                                                                                                                                                                                    | as they were                                                                                                                                               | as it was                                                                                                                     | none                                                                  |
    | Holding, a change on the path with the control still focused, as `moveBefore` or a moved ancestor makes, stays Holding                                                                                                            | observed again                                                                                                                                             | read again                                                                                                                    | none                                                                  |
    | Holding, focus left the control with no change on the path and, where the control can no longer hold focus, none in the part, as the visitor moving on, a class or a style hiding it, or its root leaving the page makes, to Idle | none                                                                                                                                                       | dropped                                                                                                                       | none                                                                  |
    | Holding, a change on the path that leaves focus off the control, to Pending                                                                                                                                                       | the part alone                                                                                                                                             | read again where the part is on the page, else kept, with the outer watches still live                                        | asked                                                                 |
    | Pending, another change on the path                                                                                                                                                                                               | the part alone                                                                                                                                             | read again where the part is on the page                                                                                      | canceled, then asked                                                  |
    | Pending, `focusin` elsewhere                                                                                                                                                                                                      | as they were                                                                                                                                               | as it was                                                                                                                     | waits, and the free focus check drops it                              |
    | Pending, ten seconds with no frame, as in a tab out of sight, to Idle                                                                                                                                                             | none                                                                                                                                                       | dropped                                                                                                                       | canceled                                                              |
    | Pending, the landing runs, to Idle                                                                                                                                                                                                | none                                                                                                                                                       | read from the live tree where the part is back on the page, and the homes from the nearest node of its path still on the page | the stand-in starts                                                   |
    | A watch inside it starts or stops while it is Idle or Holding                                                                                                                                                                     | as the look at focus finds                                                                                                                                 | read again                                                                                                                    | as the look finds                                                     |
    | The part watched again                                                                                                                                                                                                            | as they were                                                                                                                                               | as it was                                                                                                                     | lands on the newest holder's target                                   |
    | The function `keepFocus` returns, from any state, to Stopped                                                                                                                                                                      | none                                                                                                                                                       | dropped                                                                                                                       | canceled, one handed on included                                      |
    | Teardown                                                                                                                                                                                                                          | records not yet heard run through the same check first                                                                                                     | kept only where Pending with the part off the page                                                                            | Pending with the part off the page hands on, anything else is Stopped |

    A focused control is held only by the innermost watched part around it, so a watch that starts
    inside another asks the outer one to look at focus again, which lets the control go, and one
    that stops asks again, so the outer part takes the control back.

- **One function gives the root.** It is the part's live root while the part is on the page, and the
  root kept as the watch saw it go while it is away. Every lookup is handed it: the part's own
  places, the places of the watched parts around it and the hook's target, so the function form of
  `FocusTarget` takes that root, `(root?: Document | ShadowRoot) => Element | null`, which a
  function written with no argument still satisfies, and the hook keeps no root of its own. An id is
  found from that root outward. A part moved into a shadow root after the watch, put back on the
  page while its landing waits, or taken away from a widget, finds its places as one drawn in that
  root from the start would, and the app frame's body or main content around where it was.
- **It lands only for a change it saw.** While Holding, the path is every node from the control up
  through each parent, and through the host of each open shadow root inside the part, to the part's
  root. A batch of records is a loss where it removes a node on that path, or sets `hidden`, `inert`
  or, inside the part, `disabled` on one, while that root is still on the page, and focus has left
  the control. Focus has left where the control can no longer hold it, or where focus is elsewhere
  as the page reads it now, since Firefox and WebKit fire nothing as a focused control is removed,
  and a control made hidden, inert or disabled reads as unable to hold focus before the frame that
  moves focus off it. Chromium fires `focusout` as a focused control is removed, before the
  removal's record is queued, so the `focusout` handler waits a microtask and reads the records not
  yet heard first. A watch entering Pending keeps the outer watches still live then, so one let go
  by the same removal still names its places, and one taken down before names none.
- **One landing owns its frames and its timer.** It waits two frames and then a task, and is
  canceled through that one place by the function `keepFocus` returns, by a new landing and by a
  teardown that does not hand it on. No press calls it off, since a screen reader user's Control
  key, pressed alone to stop speech, Shift and a touch that scrolls move nothing, and the free focus
  check at landing time already keeps focus a press moved, in the part's document or in the page
  around its frame. Frames never come in a tab out of sight, so a landing whose frames have not come
  within the ten seconds a request lives is let go, and a landing handed on holds nothing of a part
  taken away past then.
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
- **A control that left while it could still hold focus counts for nothing.** A visitor's move
  leaves no change on the path, so the watch goes to Idle and lets the control go.
- **The hook's options are read as the control goes,** the same object the page gave, so
  fallbacks and `preventScroll` a later render changes apply.
- **It is taken down as every attach is.** By `signal`, as record 22 has it, or by the function it
  returns. The part is kept by its element, so a part watched again joins its watch and runs on the
  newest holder's target and options, as record 23 has it. Teardown disconnects the observers,
  removes the listeners, cancels a frame and a timer still waiting and ends a stand-in's listeners.
  Since 0.9.13 a signal that aborts once the part was seen going with focus inside, as
  `useKeptFocus` lets go in the task its component unmounts, leaves the landing to run as one
  request, as a `moveFocus` asked as a component unmounts is, while a signal that aborts with the
  part still on the page calls it off, and the function `keepFocus` returns always calls it off, a
  landing the teardown handed on included. A part whose removal went unseen, as a widget whose host
  the page removed, moves nothing, whether its signal aborts later or an answer draws inside it,
  since a path whose root left the page sees nothing more.
- **The hook reads its latest target and options as the control goes,** through a ref, so a function
  written inline on every render is never attached again. Record 20 says so beside the other hooks.

## Consequences

- A page names where focus goes when a later change takes the focused control away, in plain script
  or in React, and the app's own hook and its unwritten reliance on effect order go.
- Two observers per watched part, which watch only while a control in the part has focus, the first
  the part and the open shadow roots inside it on the control's path, the second the children and
  `hidden` and `inert` of each node around the part up to its root, and two capture listeners on the
  document only while a stand-in stands, so an Idle watch hears nothing and only a change on that
  chain wakes a Holding one. A page that keeps no focus adds nothing but the bytes of every function
  of the controls.
- A control hidden by a class or a style is seen only where a change inside the part comes in the
  same batch, as a row beside it going, since only three attributes are watched. Above the part,
  `hidden` and `inert` on a node around it are seen, as a drawer hidden with focus in a part inside
  it, while `disabled` there is not, so a fieldset around the part disabled with focus inside moves
  nothing.
- A control slotted into a watched part inside a shadow root is not kept, since the walk from the
  control to the part follows parents and the hosts of shadow roots, never a slot, a support limit
  the reference names beside closed roots.
- A keyed reorder that moves the focused control, and a part moved with `appendChild` with focus
  inside, drop focus to the body in every engine. Since 0.9.13 that is a loss the watch sees, and
  the landing gives the control focus back first where it can still hold it and is still inside the
  part, under the same check of free focus. A control the page moved into a list outside the part is
  left, and focus goes to the target. `moveBefore()` keeps focus, so the watch reads the path again
  and stays Holding. Before 0.9.13 nothing moved for a keyed reorder.
- A control a click leaves unfocused, as Safari and Firefox on macOS leave a button, was never kept,
  so nothing moves for it, and a pointer visitor never sees the page scroll to a heading they did
  not ask for.
- Focus inside an open shadow root nested in the part is kept as the control inside it, and that
  root is watched while it holds the control. Focus inside a closed one reads as its host, so a
  removal inside it is not seen, a gap the reference names.
- Where the whole part is removed with focus inside it, the walk goes on from the first place
  outside it, since a removal driven by a media query has no handler that could ask. Changed in
  0.9.13, where before nothing moved. A part inside a shadow root is seen going only where it leaves
  that root, so a widget whose host the page removes moves nothing.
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
  moves nothing. Since the watch keeps one state, it also holds that an Idle watch, and one whose
  control the visitor moved on from, hears no change, a part taken away, changed and put back keeps
  a control focused after, the function `keepFocus` returns calls off a landing its abort handed on
  while the same abort alone lands, an inner and an outer part moved into a shadow root find the
  outer part's fallback there and never the host page's that shares its id, a part put into a shadow
  root while its landing waits finds its place there, a control removed inside an open shadow root
  in the part lands once and not again for a later change, a new loss while a landing waits lands
  once, a part `moveBefore()` moved in Chromium and Firefox keeps its watch, a part appended into a
  shadow root and a control a keyed reorder moved take focus back with the target never focused, a
  Control key pressed alone during the wait still lands while a Tab to another control keeps focus
  there, a change off the path leaves the control kept, a control a class hid moves nothing where a
  change outside the part comes first, while one a class hides as a row beside it goes lands, focus
  coming to a control inside the part drops the waiting landing, an outer part takes the control
  back once the inner part's watch is called off, and a part watched again while its landing waits
  lands on the newest target. An outer part watched after focus came into an inner one still names
  its fallback when it goes, and a part in a drawer hidden around it goes on to its fallback.
  Through `useKeptFocus`, a part moved into a shadow root and then taken from it finds its target
  there, never the host page's that shares its id, and an outer part that unmounts with focus in an
  inner one goes on to the outer part's fallback. A page with a form named `host` still lands, a
  watch that starts inside a part whose group was hidden in the same task leaves that part to land,
  a watch that starts outside a part wakes nothing in it, and focus moving between controls of a
  part observes nothing again. A control the page moved out of the part is passed over for the
  target, a `main` put in place of the one around a part taken away takes focus, and a landing
  handed on whose frames never come cancels its frame after ten seconds.
- `e2e/teardown.spec.tsx` and `e2e/leaks.spec.tsx` hold the watch to records 22 and 23 with every
  other attach, and `e2e/leaks-page.tsx` uses the hook. The leak spec also takes a kept part away
  with focus inside before its landing, and finds nothing left running past its stand-in's second.
- `src/teardown.test.ts` holds in Node that a signal already aborted attaches nothing, that two
  signals hold one watch, its two observers, until both abort, that teardown cancels a waiting frame
  and timer, that a signal aborting once the part is gone leaves the frame waiting, that the
  function `keepFocus` returns cancels it all the same, and that the second observer watches the
  children of each node around the part, once, however often focus comes in. Each removal there
  comes with the record that shows it, since a removal no record shows lands nothing.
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
- **A slow answer leaves the browse mode cursor where it is,** with NVDA in Firefox and in Chrome on
  Windows, as the reader reads on past the filters while the answer lands. Where the landing pulls
  the cursor back, that goes to an issue of its own on the kit, since a page cannot tell a reader in
  browse mode from a keyboard visitor.
