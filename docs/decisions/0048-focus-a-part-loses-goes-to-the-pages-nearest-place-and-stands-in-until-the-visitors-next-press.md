# 48. Focus a part loses goes to the page's nearest place and stands in until the visitor's next press

**Status:** accepted, amended in 0.9.18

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

- **Observers that watch for the part's own removal,** [#1293], first on the composed roots with a
  root read at attach and later as one explicit state table. Every round found a bug from reading a
  tree that no longer held the part: a root read at attach that a move made stale, homes read after
  removal, nested roots, paths and presses. The observer [#1332] added is not that design. It reads
  its line and the context only while the part is on the page with focus inside, again at each look,
  and once the part has gone it reads connections alone, and a landing started then is fixed at that
  moment. Each bug found in that work has a test of its own.
- **A landing at the watch's teardown for every abort,** the first design of [#1302]. A watch can
  have several holders, and a plain page can let go well before the part goes, as at the start of a
  close animation.
- **A public `moveFocusOut` helper,** the last design of [#1302]. A second request beside the watch
  moved focus twice, needed a second home rule, and dropped inner requests behind outer ones.
- **Writing the hook's target during render,** [#1302]. A render React throws away would leave a
  target the page never committed.
- **The innermost part's places alone for nested parts.** Turned down by the owner on 2026-12-13,
  since the outer parts name places that outlive the inner one.
- **A `focusout` path.** Only Chromium fires it as a control is removed.
- **Leaving it to each page,** as ShelfLens did by hand. A hook whose job is keeping focus would
  keep dropping it as its own component unmounts.
- **A landing per part, handed on past the teardown and called off or handed back at the next
  attach,** the first build of [#1334]. Its state could be combined in more ways than its tests
  held: `had` cleared for a part that stayed, homes read after the part left, a handed-on landing
  with no end in a hidden tab, and an inner plain part's landing running beside the hook's.
- **Acting only where the hook is the watch's last holder.** It needs the teardown helper to show
  its holders to the watch, still needs a call-off for `StrictMode`, and drops the landing where a
  page holds the same element.
- **Deciding by whether the watch's teardown ran.** It drops the same landing, and it rests on the
  order of two microtasks.
- **Deciding by whether the part is drawn alone.** A part whose own display is `contents` reads as
  not drawn, so `StrictMode` and a ref made afresh would clear its kept control, and a render hiding
  an ancestor would start a landing through a ref made afresh but not through a stable one.

For a part a page takes away with focus inside, added in 0.9.15 for [#1332], these were turned
down:

- **An observer on the document and each shadow root out to the control, with their subtrees.**
  Every change on the page was delivered to it, so each key that drew a thousand rows outside the
  part ran the kit's callback.
- **The control's line to the page with the part's subtree added.** It takes a record for every
  change a page draws inside the part, and the homes it read at the last look went stale where a
  main content was drawn afresh off the line while focus stayed inside.
- **Reading the context on `focusin` alone.** It goes stale while focus stays, under `moveBefore`, a
  watch started around the part and a main content drawn afresh.
- **Filtering the chain by the watches still running for a hook's landing.** In one React commit an
  outer hook part's teardown runs before the hook's landing, so its places would drop out of a
  nested unmount, where they must count. A landing a part's own observer asked does walk only the
  watches still running as it lands, so an outer watch the page stopped after the chain was read
  sends nothing to its places.
- **A landing started once the part has gone that switches its gate as it lands.** It would mix a
  chain read before the removal with homes and a gate read after the page put the part somewhere.
- **Keeping the inner part as the one that asked where a hook takes a landing over.** A stop of the
  inner watch would then drop the hook's own due move.
- **A second observer beside the part's own,** or one built anew on each `focusin`. One observer per
  watch, the innermost keeper's alone connected and only while a control is kept, covers both and
  runs nothing while focus is outside.
- **Reading a record's removed nodes** to tell what went. It is a read of a tree that has left the
  page, and whether the part is on the page answers the same question.

For a window that loses focus while a part keeps its control, added in 0.9.15 for [#1336], these
were turned down:

- **Letting go where `focusout` has no related target and the document lacks focus.** It reads the
  event and whether some frame of the page has focus, rather than where focus is, and a click on a
  blank area and a blur by script give no related target either.
- **A `blur` listener on the window.** Its order against the `focusout` microtask is the browser's,
  it is one more listener per watch for the teardown to remove and the leak tests to count, and the
  question it answers is where focus is, which `isFocused` reads already.
- **Letting go where the control can hold focus and focus is not on it.** It keeps a control hidden
  by a class, which cannot hold focus, so the observer would land on a later change anywhere on the
  line.
- **A compare with `document.activeElement`.** A control in an open shadow root nested in the part
  reads as its host there, so it would be let go on every window blur.
- **Letting go on the blur and keeping again as the window comes back.** The gap is the time the
  window is away, which is when the removal comes.
- **Keeping the control with nothing read as the window comes back.** In Chromium a script that
  moves focus off the control while the window is away fires no `focusout`, and the window's return
  fires `focus` on the window and `focusin` only on where focus went, which the part does not hear
  where that is outside it, as a probe under the real window blur showed. The control stayed kept,
  so a click on a blank area and a removal later landed focus long after the visitor left.
- **A flag set at the blur and read at the next look.** It lets the control go where the document
  has focus again with no `focusin` on the control, so it rests on every engine firing `focusin` on
  a control that kept focus as the window comes back, which tests can check only in Chromium.

The window's `focus` read was chosen by the owner on 2026-12-15, over the flag.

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
  asked from the effect of a transition's render among them. It lands only where focus is still
  free, so a visitor who moved on keeps their place. Since 0.9.18 every landing, a hook's and a
  part's own alike, makes the one check record 52 writes, on the owner's call of 2026-12-16: focus
  on the blank body, or, while the part is still on the page, on the place the kit's last landing
  still stands in on, on the place the kit handed focus back to since the loss, or where a closing
  dialog put focus back. So once the part has gone, a stand-in or a dialog's handback is not free
  for it.
- **It goes to the nearest place first.** The target, then each fallback, then the target and
  fallbacks of each watched part around it, outward, counting those whose watch still runs as focus
  lands and an outer hook that let go in the same commit, once its part has left the page or is no
  longer drawn, then the homes `moveFocus` would try, the app frame's body and the main content, but
  only those in the part's own root and in the root of each watched part around it that sees its own
  node lost, as an outer part does when the host of a closed root inside it goes, so a widget never
  sends focus out to its host page for a loss the page did not see. Where none takes focus, focus
  stays on the body. An id is found from the part outward. The reference tells a page to name the
  nearest container or control that outlives the change and fall back to the page's heading, since a
  sighted keyboard visitor's next Tab from the body continues near where the control was.
- **The focus it lands stands in for a short time.** Until the visitor's next `keydown` or
  `pointerdown`, or for one second, whichever comes first, a kit request still takes the place it
  landed on, so an arrival whose effect came later still reaches its heading. It is written to the
  shared record of focus the kit handed back, with a time one second ahead, and capture listeners on
  the part's document set that time back to zero at the next press, where the kit has handed focus
  nowhere since, and come off, as a timer takes them off too. This changes how every kit request
  judges free focus, which is why it has a record of its own.
- **The innermost watched part keeps the control.** Since 0.9.18 one record per document keeps it,
  as record 52 has it, read again from where focus is at every check, and the innermost running
  watched part on the control's line to the page is the one that keeps it. Each `focusin` is read
  once, by the first watch to hear it, which is the innermost, and the outer ones return.
- **A control focused before the watch counts.** A part watched while a control inside it already
  has focus, by autofocus, a script or React focusing a child before the part's ref attaches, keeps
  that control, where the part is the innermost watched one around it. The attach reads the record
  afresh, so one watch holds it.
- **A stopped inner watch's control passes to the watch around it,** on the owner's call of
  2026-12-15, in open and closed roots alike. A microtask after the stop the record is read again,
  and the watched part around the control keeps it where it is still on the page, can hold focus
  and has it, so a later loss lands on that part's places.
- **It asks in the part's own document,** so a part inside a frame of the page's own origin finds
  focus free on that frame's body, and where the part has left the page, it lands only on a blank
  body, from places read while the part was on the page. A landing started as a hook's part goes
  reads its chain at the ref cleanup, and its homes as they are when it lands where the part is
  still on the page, as an `Activity` keeps it, and else as the ref cleanup read them, with the
  main content of each root the landing names read as it lands.
- **A control focus left while it stayed on the page counts for nothing.** A microtask after
  `focusout` the record reads where focus is, from the kept control while it is on the page, through
  each closed root around it, and follows it, so a control hidden by a class or a style lets the
  watch go too, and so does a move inside a shadow root that a watched part in it hears but no
  listener outside it does. A window losing focus fires `focusout` but leaves the document's focused
  element on the control, so the record keeps it and its observer, and a part taken away while the
  visitor is in another window still lands. An attribute change delivers to the observer before the
  microtask any `focusout` it causes queues, in all three engines, and the observer reads focus
  before any style, so a control made hidden, inert or disabled still lands. Where the node a part
  saw focused is off the line of where focus is now, it had lost focus before the change and nothing
  moves for it, but this is read only where focus is on another element, from the page alone. The
  record follows focus to that element and reads the same change against it, so where the change
  took away the control focus moved to, as a page that moves focus inside a closed root off the
  watched part there and hides the part around the root in the same task, that loss lands. So a script
  that moves focus to a control no part watches and takes the kept one away in the same task starts
  no landing. A removal leaves focus on the body in every engine, so focus on another element after
  one shows the control had lost it first. With focus on the body the record is trusted, also where
  the host of a closed root the kit never held is still on the page and the control inside it was
  taken away. So Chromium's blur of a control as one of the attributes is set is a loss whether the
  window has focus and fires `focusout` or is away and fires none, on the owner's call of
  2026-12-15.
- **Focus is read again as the window comes back.** Wherever a check keeps a control while the
  document lacks focus, after the `focusout` a window blur gives, at an attach or as `moveBefore`
  brings a focused control into a part, the record adds its one listener for the window's next
  `focus`, which lets the control go where focus is no longer on it. So a script that moved focus
  off the control while the window was away, which fires no `focusout` in Chromium, leaves nothing
  kept once the window is back. It reads focus once per return of the window and nothing per key or
  per Tab, and the next check that keeps nothing, or a keeper's teardown, takes the listener off.
- **Four rules keep it from deciding anything from a tree that has left the page.** The context,
  which is the chain and a list of the homes, is read only while the part is on the page: as the
  watch keeps a control, on `focusin`, at an attach, at each look of the observer that finds the
  control still focused inside the part, and at the look that finds it lost while the part is still
  on the page. The observer's callback reads live focus first, then the kept control, the node each
  part in the chain sees focused and whether it can hold focus, and whether the innermost part is on
  the page, and never a record's nodes, a path or the part's position. A part moved with focus
  inside moves nothing: a move that drops focus lets the control go, and one that keeps it, as
  `moveBefore` does, keeps the control and the next look reads the part where it is now. A watch the
  page stops moves nothing, whether the part was still on the page or gone, while a landing a hook
  starts or takes over as its part goes outlives the watch's teardown. Since 0.9.18 a watch stopped
  before focus lands is skipped in every landing, a hook's too, on the owner's call of 2026-12-16.
- **The watch's one observer runs only while focus is inside, on the kept control's line to the
  page.** It observes the control for the `hidden`, `inert` and `disabled` attributes, and each node
  from it out to its document, through open and closed hosts, for its children and the same
  attributes, with no subtree. Every loss the part's own subtree observer saw is a child taken from
  one of those nodes or one of the attributes set on one, so it sees the part's removal and an
  element around it removed, hidden or made inert, and a page that draws rows off that line delivers
  nothing to it. It replaces the part's own subtree observer. Each watch makes one, and the record
  connects only the innermost keeper's, as it keeps a control, and disconnects it as it lets one go
  or the keeper changes, so a page has one connected at most. A delivery of child changes alone,
  with the control still on the page, leaves the control held without the read of its style, which
  would work out the page's new style a frame early, 2.5 ms per key in Chromium slowed four times as
  React drew a thousand rows, as the kept focus benchmark records, on every change of a child near
  the control.
- **A home off the line is read as the landing runs.** A landing from a part that has gone walks
  the homes read at the last look, then the main content of each root the landing names, read from
  that root as it lands. So where a route change replaces the main content around a closed root
  holding the part, and a watched part outside the root goes with it, focus lands on the new main
  content. Every other home is on the line or a child of a node on it, so a change to one brings a
  look that reads the list again.
- **One look starts one landing.** Only the innermost keeper's observer is connected, so a change is
  delivered once, and the look starts a landing from the innermost part whose node it sees lost,
  outward. So a watched part in a closed shadow root inside another moves focus once, and a later
  loss in the outer part still lands on the outer part's places. Before 0.9.18 each watch looked,
  and a count of turns told a landing on its way that already held the part.
- **The hook's options are read as the control goes,** the same object the page gave, so
  fallbacks and `preventScroll` a later render changes apply.
- **It is taken down as every attach is.** By `signal`, as record 22 has it, or by the function it
  returns. The part is kept by its element, so a part watched again joins its watch and runs on the
  newest holder's target and options, as record 23 has it. Teardown disconnects the observer,
  removes the listeners, and stops the landing and ends the stand-in its own part's loss asked, so a
  later request no longer finds the place it stood in on free, and where the watch kept the control,
  reads the record again a microtask later, as record 22 has it. A hook's ref cleanup reads where
  the landing would walk and writes nothing, and a microtask later starts a landing only where the
  hook has not attached the element again and the part is off the page or no longer drawn. So
  `StrictMode`, a ref made afresh, a merged inline ref and a hook let go while the element stays
  start nothing, and a page holding the same element does not keep the hook's landing from starting.
- **The hook reads its latest committed target and options as focus lands,** through a ref, so a
  function written inline on every render is never attached again. Record 20 says so beside the
  other hooks.
- **The page holds one landing at a time,** and a new one stops the one before, so two watches that
  see one change move focus once. Where a hook's part unmounts with focus inside, the argument that
  one landing holds rests on `useLiveRef`'s `down` in `hook-ref.tsx` aborting its controller before
  it runs the undo, so record 23's teardown and the hook's decision are queued back to back and the
  observer's delivery comes before both or after both.
- **A landing ends within ten seconds** whether or not frames come, the limit `live` already sets,
  so a page out of sight holds nothing of a part past then.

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
which holds either way. The late case on iOS and Android stays a hand check below, settled by the
walks on the kit's own page, whose target differs from where focus starts and whose focus log shows
whether a double tap gave the filter focus. NVDA has not been walked. Each of these walks is kept,
with what it did not record, in [the piece's file](../hand-checks/a-part-that-keeps-focus.md).

## Consequences

- A page names where focus goes when a later change takes the focused control away, in plain script
  or in React, and the app's own hook and its unwritten reliance on effect order go.
- One observer per watched part, of which only the innermost keeper's is connected, and only while a
  control inside it has focus, watching the control and each node out from it to its document, with
  no subtree, and two capture listeners on the document only while a stand-in stands. A page that
  keeps no focus adds nothing but the bytes of every function of the controls.
- A control, or an element around the part, hidden by a class or a style is not seen, since only
  three attributes are watched. Chromium, Firefox and WebKit each drop focus to the body and fire
  `focusout` as a class hides the control or an element around it, so the watch lets the control go
  and nothing moves, then or on a later change. An `inert` set outside the shadow root the control
  is in lets the control go without moving focus. A change inside a host's shadow tree the part is
  slotted through is not seen, nor a `slot` attribute set on the control or an element around it,
  nor a shadow root attached to an element around it.
- A keyed reorder, or any move that takes the focused control or its part out and puts it back,
  drops focus to the body in every engine, but the control is still on the page and can hold focus,
  so nothing moves, then or when the page later removes it.
- A control a click leaves unfocused, as Safari and Firefox on macOS leave a button, was never kept,
  so nothing moves for it, and a pointer visitor never sees the page scroll to a heading they did
  not ask for.
- Closed shadow roots are supported where a watched part sits or has sat, on the owner's call of
  2026-12-15. Before 0.9.18 two watches each kept a control across a closed root, the inner one the
  control and the outer one the root's host, and record 52's one record per document ends that.
  Every read of the record, whatever asks it, reads focus on into such a root, and the kit keeps
  reading it there for the life of its host, so a watch attached outside the root while focus is
  inside it keeps the control. A closed root the kit never held still reads as its host, which
  stands for the control, so where focus is inside a closed root nested in the part where no watched
  part sits or has sat, a removal inside it, or one of the three attributes set inside it, is not
  seen. An open one is on the control's line, so it is watched.
- One case in such a root is a support limit, on the owner's call of 2026-12-15. A focus move inside
  the root reaches no listener outside it, so where no running watch's part sits in the root the
  record keeps the control focus left, and a removal of the control focus moved to moves nothing, so
  the page sees focus drop to the body. Once the page takes the kept control away, the record reads
  focus again, on the control focus moved to, which the part around the root sees as the root's
  host, so a later removal of the host lands on the places around it.
- A focused part moved into a shadow root by `moveBefore` is untested. Chromium 159 and Chrome 158
  crash the page on that move, with or without the kit on it, which looks like a browser bug, so
  the kit leaves the case untested until Chromium fixes it.
- A child added or taken away on the control's line with the control still on the page leaves the
  control held, without a read of its style, which would work out the page's new style a frame
  early on every such change. So a child change that stops the control being drawn without taking
  it away, as a slot's assigned nodes changing or a new first summary turning the control's summary
  into a closed `details` element's content, goes unseen until the next focus move.
- Once the page stops the watch, by its function or its signal, nothing moves for the part, even
  where the page took it away just before. So a page whose lifecycle stops the watch as the part
  goes, a custom element's `disconnectedCallback`, a framework's unmount or a React effect's
  cleanup, moves nothing, and the reference shows such a page asking `moveFocus` first. The same
  holds for an inner watch stopped as its part goes, or as the page hides it, in the same task,
  whether the watched part around it stays or goes with it. An inner watch stopped while its part
  stays with focus inside passes the control to the watch around it, so a later loss lands on that
  part's places.
- Changes made in one task are seen together, so a part moved and removed at once lands from where
  it was before the move, and a part put back before its landing lands from what was read before
  the removal, wherever the page put it.
- A part inside a frame is watched in the frame's document alone, so nothing moves where the page
  removes the frame.
- A class or a style that hides the control while the window lacks focus is let go where the
  engine fires `focusout` for it, as on a focused window. Where an engine fires none, the control
  stays kept, and the next change on its line lands on the target, where a focused window moves
  nothing. No test hides the control under a real window blur, and tests cannot blur a window in
  WebKit and Firefox, so this was not probed.
- A script that moves focus off the control while the window lacks focus fires no `focusout` in
  Chromium, as a probe under the real window blur showed, so the control stays kept while the window
  is away and is let go as it comes back. A removal while it is away reads where focus is, so with
  focus the script put on another element nothing moves and the record follows focus to that
  element. Where it sits outside every watched part, the control is let go, so a later blur or
  removal of it moves nothing. The same holds over two losses, on the owner's call of 2026-12-17.
  Where the page removes the focused control, and before focus lands a script focuses another
  control while the window is away and the page removes that one too, the kit lands for the first
  loss, on the places of the part that kept the first control, since it never heard focus reach the
  second, where record 52 has the loss of the control that had focus last decide.
- In Chromium, a control a script blurred while the window lacks focus and that the page then hides,
  disables or makes inert is taken for one changed with focus, and lands, as such a control removed
  then does. Chromium blurs a control as one of the three attributes is set, firing `focusout` only
  while the window has focus, so with the window away the kit cannot tell a control a script blurred
  first from a focused one, and it trusts the record while focus is on the body then, so that a
  focused control hidden while the visitor is in another window still lands. Where a script put
  focus on another element first, the control is let go and nothing moves. Firefox and WebKit fire
  `focusout` for the script's blur, so there nothing moves, which the model test holds, since tests
  cannot blur a window in those engines.
- In an engine that fires no focus event while the window lacks focus and keeps focus on a control
  made hidden, inert or disabled until the next frame, one case is a limit, on the owner's call of
  2026-12-16. A script focuses a control while the window is away, and the page then sets one of the
  three attributes on an element around both that control and the one the record keeps. The kit
  reads focus still on the script's control and keeps it, and the browser then moves focus to the
  body with no event the kit hears. A later change that takes that control away or stops it holding
  focus, with the window still away and focus still on the body, lands on the places of the parts
  around it. Chromium blurs a control as one of the three attributes is set, and Firefox and WebKit
  fire focus events while the window is away, so none of the three behaves this way, and the model
  test holds the case.
- Where the page stops the watch of the innermost part around the focused control in the task that
  takes the control away, nothing moves and focus stays on the body, as on main, even where a part
  around it whose watch still runs sees its own node lost, on the owner's call of 2026-12-17.
  Landing on that part's places is left to the hand-over of a stopped inner watch's move ([#1337]).
- Where focus is on a control in a watched part inside a closed shadow root, and the page makes the
  root's host or an element around it inert inside a watched part, then stops the inner part's watch
  by its signal in the same task, the outer part lands on its places, though record 52's first step
  says a stop in that task moves nothing. A signal stops the watch a microtask after the abort,
  after the observer has delivered the change, and an `inert` outside the root the control is in
  leaves the control able to hold focus as the inner part reads it, so the landing starts from the
  outer part, which sees the root's host lost, and the inner part's stop does not end it. Main lands
  there too, and so it does where the stop comes first or is made by the function, which since
  0.9.18 move nothing. Moving nothing there is left to [#1485].
- An outer watched part whose watch the page stops in the task that takes the control away, by its
  function, or by its signal before the change, and watches again before focus lands, is skipped, so
  focus lands on the next place out, or stays on the body where none is left, though record 52's
  second step counts each part still running as focus lands. The look reads the chain after the stop
  has run and drops the stopped watch, so the new watch is not on the chain the landing walks. Main
  skips it too. A stop by the signal after the change runs a microtask after the observer delivers
  the change, so that part's new watch is counted. Counting it is left to [#1486].
- Inside a view transition held for fonts or images, a hook on a ref made afresh on each render is
  decided by whether its part is drawn alone, as record 23 has it, so a render that hides an element
  around the part by a class or a style with focus inside lands focus from the blank body, where a
  stable ref leaves it there.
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
  moving nothing, a signal aborted before the landing moving nothing, and `useKeptFocus` reading its
  latest target with no new attach and its latest fallbacks. A control focused before the part is
  watched, by a script, by autofocus or by React before the part's ref attaches, in production and
  under `StrictMode`, is kept, and a part inside a frame of the page's own origin lands there. In
  WebKit, a click that gives the button no focus moves nothing.
- `e2e/kept-focus.spec.tsx`, for a part the page takes away, in all three engines: the whole part
  removed, or an element around it, or an element around it made hidden or inert, or a fieldset
  around it disabled, lands on its fallback outside with one move, and so does a part the page takes
  away the frame after its control. A part removed in an open or a closed shadow root lands on the
  root's own heading, nested parts removed together land once on the outer part's fallback, a part
  moved into a shadow root with no focus inside lands there, a part slotted into a host's shadow
  root and removed from the host lands, and a part put back before its landing lands from what was
  read before the removal. A watch started around the part with focus inside counts the outer part's
  places, and a part outside the main content whose page draws a new main content off the control's
  line lands there. A control removed in an open shadow root nested in the part lands, and a
  control, or an element around it, hidden by a class moves nothing on a later change. An inner part
  whose outer watch stopped before the page removed an element around it passes over the outer
  part's target. A watched part in a closed shadow root inside another lands once on the inner
  part's places, in either order of attach. Since 0.9.18, an outer part that goes with a watched
  part in a closed root inside it lands on the page's main content, and on the new one where a route
  change replaces the main content around both, the root's host made inert with focus beside that
  part lands on the outer part's target, also after the part was watched again, and a visitor's key
  on the place a stopped watch's landing stood in on keeps focus there. With focus on a control in a
  closed root whose part is watched, a watch attached around the root, or attached and then stopped,
  leaves the control's removal landing on that part's place. An inner watch stopped by its function
  or by its signal with focus inside passes the control to the outer part's watch, so a control
  removed or hidden a task after the stop lands on the outer part's target, and one removed or
  hidden in the same task moves nothing. Guards hold that a control beside the part in the closed
  root, removed, and then the outer part removed move nothing, that a page's `focusin` handler
  between two parts that moves focus on, with the first control removed in the same task, moves
  nothing, and that a move that drops focus, a keyed reorder, a stopped watch in each order, a
  page's own `moveFocus`, focus moved off the part, focus moved out of a nested open root and a
  custom element that stops its inner watch move nothing more, that an `inert` set outside the
  shadow root the control is in, and a frame the page removes with focus in a part inside it, move
  nothing, that a part in a shadow root with no main content of its own never lands on the page's,
  that a child change that stops drawing the control without taking it away moves nothing, that a
  control focused after another inside the part lands on the target, and that a control lost in the
  outer part after an inner landing was asked lands on the outer part's target. In Chromium, where
  `moveBefore` is, a part moved with focus kept lands from where it went, a control moved within the
  part lands on the target, a control moved out of the part moves nothing, and one moved into
  another watched part lands on that part's target.
- `e2e/kept-focus.spec.tsx`, for a window that loses focus, in all three engines: after the
  `focusout` a window blur gives, dispatched on the focused control with focus left on it, the part
  removed lands on its fallback with one move, the control removed lands on the target, and a
  control in an open shadow root nested in the part removed there lands on the target. Each test
  first finds the control still focused after the dispatch. Guards hold that a dispatched window
  blur followed by focus moved to a control outside and the part removed, and a dispatched window
  blur followed by a script blur of the control and a later removal, move nothing, since the real
  `focusout` from the move or the blur lets the control go. Playwright keeps a page's window focused
  in WebKit, Firefox and Chromium's headless shell, so those tests dispatch the event. In Chromium's
  own build, run headless the new way, focus emulation turned off and a second page brought to front
  blur the window for real, and a part removed then lands on its fallback before the window comes
  back and keeps it after. There, a script that moves focus to a control outside, or blurs the
  control, while the window is away leaves the part's removal after the window comes back and a
  click on a blank area moving nothing. There too, a guard holds that a control a script focuses
  inside the part while the window is away, removed after the window comes back, lands on the
  target. Since 0.9.18, a watch attached there around a focused control while the window is away, or
  given it by `moveBefore` then, lands on the target once the window is back and the control is
  removed, and moves nothing where a script moved focus, the window came back and a blank area was
  clicked first. A control hidden while the window is away lands on the target whether it had focus
  or a script blurred it first, and so does one a script blurred and the page removed then, each
  case of a script's blur titled as the limit, while one removed after a script focused a control
  outside moves nothing. A guard holds that a part in a frame of the page's own origin moves nothing
  where focus moves to a field in the host page and the part is removed later.
- `e2e/kept-focus.spec.tsx` with React: a part a hook holds lands on its fallback as its component
  unmounts with focus inside, in production and under `StrictMode`, and as an ancestor unmounts, and
  leaves focus on the body where no place outside is named. Nested parts that unmount together land
  once on the outer part's fallback, or on an inner fallback that outlives both before the outer
  target. An inner part with an autofocused control lands once on its own fallback as it unmounts or
  as the control goes, and a control removed inside nested parts that stay tries the outer part's
  target before the homes. A part in an open shadow root lands on the root's own element, and on the
  page's element found outward once the root's goes with the part. A target changed in the commit
  that unmounts the part is the one focused, and one from a render thrown into an error boundary
  never is. A page's `moveFocus` and a dialog's handback in the same commit win with one move, a
  view's arrival after the landing still takes focus, a control removed before the part unmounts
  still lands, and focus outside the part stays. A part hidden by `Activity` or by a Suspense
  boundary lands on its fallback outside in all three engines. A hook part around a plain part lands
  on the plain part's fallback, and under `StrictMode` the plain part keeps its control. A ref made
  afresh on every render keeps the control through a render and lands where one commit removes the
  control and attaches it again, and focus an effect's second run under `StrictMode` puts on the
  body stays there. A part that goes with the host of its open shadow root finds the page's element
  by its id, a later `keepFocus` of an element a hook holds runs on its own target, an outer part
  asks once the hook lets go of a part the page still watches, and a plain part finds a main content
  drawn afresh during the wait. A hook let go while its element stays leaves a page's watch of the
  element keeping the control, on a plain part and on one whose own display is `contents`, which
  also keeps its autofocused control through `StrictMode`. A part with no place outside that goes
  before its landing lands on the app frame's body, a hook part a page also watches lands on the
  newest holder's target as it unmounts or an `Activity` hides it, a plain part inside a hook part
  that loses its control as an `Activity` hides both moves focus once. A merged ref made afresh
  attaches the part again, so the hook starts nothing where a render hides a wrapper around the part
  by a class, and a wrapper made `hidden` or `inert` with focus inside lands once through the
  watch's observer, as with a plain part. A count of the listeners a watch adds holds that a target
  changed since attaches nothing again. A plain part inside a hook's part lands on the plain part's
  fallback as the hook's part unmounts with focus inside, and from a closed root inside the hook's
  part lands once on the hook part's fallback. A hook part a script takes away lands, and lands once
  where React unmounts it before the landing, and a hook part unmounting with the observer's
  delivery before or after the hook's microtasks, each order recorded, lands once. A hook part's
  landing on its way still lands where a script moves focus off a kept control in a plain part
  beside it to a control outside every part, hides the kept control in the same task and then takes
  away the control it focused.
- `e2e/teardown.spec.tsx` and `e2e/leaks.spec.tsx` hold the watch to records 22 and 23 with every
  other attach, and `e2e/leaks-page.tsx` uses the hook, whose part unmounted with focus inside
  lands and holds nothing past the stand-in's second. A plain part removed with focus inside lands
  and holds no observer, listener or timer past the stand-in's second, and nothing after its
  teardown.
- `src/teardown.test.ts` holds in Node that a signal already aborted attaches nothing, that two
  signals hold one watch until both abort, that teardown cancels a waiting frame and timer, and that
  the watch's one observer observes nothing while no control in the part has focus, the control and
  each node out from it to its document after `focusin`, in that order, with no subtree, and nothing
  after `focusout` from a control still on the page that leaves focus on the body or after the
  teardown, but still the control's line after one that leaves focus on the control, as a window
  blur does, until the window's `focus` finds focus gone from it, that the window's listener is
  added only where the control is kept and goes with the teardown, that a delivery of child changes
  alone that leaves the line as it was observes nothing again, and that the outer of two nested
  parts observes nothing while the inner keeps the control.
- [The kept focus benchmark](../benchmarks/kept-focus.md), run by `npm run bench:kept`, records the
  time per key of the kit's own calls, read from a performance trace with the style and layout they
  force counted, less the drift of a page with no kept part, and the deliveries to the kit's
  observers per key, on main and on the change in one run, as a visitor types in a field inside a
  kept part with the rows React draws again outside it, with a wrapper keyed afresh in the main
  content, in a list beside the field and as children of the part, in a field outside a kept part
  that holds the rows, and as a visitor presses Tab through fields nested deep in a kept part.
- `src/kept-model.test.ts` holds the watch in jsdom to a model of where focus truly is, under random
  runs of focus changes in four engine profiles, with every case it found kept as a plain test, as
  record 52 lists them.
- `src/kept.test.ts` holds in Node that a landing whose frames never come, with its part let go by
  its hook and taken from the page, ends within ten seconds and leaves no frame or timer.
- size-limit holds "keepFocus alone", "useKeptFocus alone" and the hooks an app's results page
  sends, with `useKeptFocus` among them.

Under [Steps to check by hand](../hand-checks/README.md#a-part-that-keeps-focus), each with what the
walks above heard and what follows:

- **The late move heard where the visitor waits,** with every reader walked each release. Its press
  step's focus log shows whether a press gives the filter focus. Both phones said "Filters" once the
  link went, which is where the drawer puts focus as it opens and the kit's target there, so the
  walks settled neither that nor whether the kit moved focus at all. Where a double tap gives no
  focus, the kit counts a control pressed but never focused, as an arrival counts a press, and lands
  with `preventScroll` forced on, so a sighted tap never scrolls the page. VoiceOver on macOS said
  the results heading as focus landed and the status line after it, and the phones did not record
  whether a status was heard. Walked on December 15, 2026, before 0.9.15, on a pack of the release's
  code, with VoiceOver in Safari on macOS and on an iPhone and TalkBack in Chrome on a Pixel, the
  press's line came last before the heading's, and each reader said the results heading as focus
  landed and the status line once after it. On the kit's page the target is the results heading,
  not where focus starts, so the phones' walks tell a move from none. Where the status is dropped,
  the target's name already carries what changed, and a target a reader cannot hear is the page's
  naming to fix, so nothing in the kit follows either.
- **The reader not pulled back where the visitor read on,** on macOS with focus not following the
  VoiceOver cursor, on both phones and in NVDA's browse mode. VoiceOver on macOS was not pulled
  back. On the phones the readers stayed where they were swiped to, which holds whether or not the
  kit moved. Walked on December 15, 2026, before 0.9.15, on a pack of the release's code, with
  VoiceOver on macOS and on an iPhone and TalkBack on a Pixel, each reader said Ceramic and then
  Under $20, and the press's focus line was not recorded. Where a reader is pulled back, the late
  case is weighed again, as the review above weighed it.
- **The kit leaves focus alone once it moved on,** on macOS with focus following the VoiceOver
  cursor, where VoiceOver went on where it was moved. Walked on December 15, 2026, before 0.9.15, on
  a pack of the release's code, with VoiceOver on macOS, the focus log showed no heading line after
  Ceramic's, so the kit left focus where VoiceOver moved it.
- **A filter taken away while the visitor is in another window,** in Chrome, Firefox and Safari on
  macOS, with an answer pending and with none, which blurs a real window where the browser tests
  dispatch the blur's `focusout` in WebKit and Firefox. Walked on December 15, 2026, before 0.9.15,
  in Chrome and Safari. Firefox was not walked for 0.9.15, on the owner's call of December 15, 2026,
  so there only the browser tests hold it, and they dispatch the blur's `focusout` rather than blur
  a real window. Its walk is a criterion of [#1351]. With an answer pending, the results heading
  read `Results, 14 found` and had focus when the window came back, and Shift-Tab went to Under $20.
  With none, focus stayed on Ceramic, and pressing Enter landed it on the heading.
- NVDA has not been walked, so whether a slow answer pulls its browse mode cursor back is untested.

## Amendments

- 0.9.12: accepted, for `keepFocus` and `useKeptFocus`.
- 0.9.14: its late landing kept on 2026-12-13 on a walk of the live ShelfLens store in VoiceOver on
  macOS 26.6.2 with Safari 27.0, with the late move untested in VoiceOver on iOS, in TalkBack and in
  NVDA, and changed when a part a hook holds lands focus as its component unmounts or React hides it
  with focus inside, nested parts walk out through each other's places, and one watch keeps a
  control focused before an inner part is watched.
- 0.9.15: changed again for [#1332], when a part a page takes away, hides or makes inert with focus
  inside, or an element around it, lands from places read while it was on the page, and for [#1336],
  when a window losing focus keeps the control and its observer, and focus is read again as the
  window comes back, the owner's call of 2026-12-15.
- 0.9.18: by record 52, for [#1350], when one record per document keeps the control, read again from
  where focus is at every check, closed shadow roots are read where a watched part sits or has sat,
  a stopped inner watch's control passes to the watch around it, a watch attached while the window
  is away reads focus again as it comes back, and every landing follows record 52's one landing
  rule, the owner's calls of 2026-12-15, 2026-12-16 and 2026-12-17.

[#1293]: https://github.com/jasonsdevspace/design-kit/pull/1293
[#1302]: https://github.com/jasonsdevspace/design-kit/pull/1302
[#1334]: https://github.com/jasonsdevspace/design-kit/pull/1334
[#1332]: https://github.com/jasonsdevspace/design-kit/issues/1332
[#1336]: https://github.com/jasonsdevspace/design-kit/issues/1336
[#1337]: https://github.com/jasonsdevspace/design-kit/issues/1337
[#1350]: https://github.com/jasonsdevspace/design-kit/issues/1350
[#1351]: https://github.com/jasonsdevspace/design-kit/issues/1351
[#1485]: https://github.com/jasonsdevspace/design-kit/issues/1485
[#1486]: https://github.com/jasonsdevspace/design-kit/issues/1486
