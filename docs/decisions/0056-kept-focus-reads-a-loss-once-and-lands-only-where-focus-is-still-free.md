# 56. Kept focus reads a loss once and lands only where focus is still free

**Status:** accepted

## Context

`keepFocus` and `useKeptFocus` land focus on a part's nearest place when a page takes the focused
control away, as [record
48](0048-focus-a-part-loses-goes-to-the-pages-nearest-place-and-stands-in-until-the-visitors-next-press.md)
has it. Until now design-kit promised every loss its observer could see, and tracked focus through
every event to know whether the place it was about to land on was still free. Events go missing in
ways design-kit cannot see: Firefox and WebKit fire nothing as a focused control is removed,
Chromium fires nothing for a script's move while the window is in the background, and a listener
outside a closed shadow root hears its host. Each gap left design-kit's state stale, and each fix
added more. The randomized model test that judges the landing grew a special case for each, and a
draft that followed every one, with a record 52 of its own, was never accepted.

A review on 2026-12-21 compared design-kit's kept focus with React Aria, Radix, focus-trap, Headless
UI, the WAI-ARIA patterns and the proposed `focusreset` event, and found that design-kit promised
more than any of them and more than a visitor meets.

## Options

**A. One read of the page, once, as `focusreset` reads it.** Focus fell to the body from a watched
control and has not moved since. Chosen. It decides from where focus is when it lands, not from the
history of events, so a missing event leaves nothing stale, and design-kit can listen for the native
event where an engine ships it.

**B. Finish the draft's full promise,** with every corner a fix or a written limit, and a model test
that replays main's code to excuse what main broke too. Rejected. No library makes that promise,
and no visitor meets its corners.

**C. Track focus with one `focusin` listener on the document.** Rejected, as the draft rejected it.
It still misses what no event tells of, and it runs on every focus on every page that keeps focus.

## Decision

Option A, in `src/kept.ts`.

- **The promise.** When the focused control in a watched part is removed, hidden, made inert or
  disabled, or a fieldset around it is disabled, or its part or an element around it goes, or a
  hook's part unmounts or React hides it with focus inside, in the page's own root, an open shadow
  root or a closed one that holds the part, with nested parts counted innermost first, focus lands
  on the nearest named place. These are the losses a visitor meets: a deleted list item, a hidden or
  redrawn panel, a control disabled after a submit. A loss inside a closed root is seen only by a
  watched part inside that root, since a part outside it hears focus there as the root's host.
- **The trigger.** One record per document keeps the control, its line out to the document and the
  one observer of the innermost watched part around it, as the draft had it. The observer watches
  each node on that line for its children, except the control's own, and for the `hidden`, `inert`
  and `disabled` attributes, and a delivery after which the control can no longer hold focus is the
  loss. A hook's part that unmounts or is hidden with focus inside is a loss too. Each `focusin` is
  read once, by the innermost part that hears it, changes the observer has queued are taken before
  it is swapped, and focus in a closed root the innermost part sits outside is kept as that root's
  host, however it was read.
- **The read, once,** a task after the second frame, so a page's own request and a view's arrival
  for the same change land first. It lands only where focus is on the body, or on the place
  design-kit's last landing still stands in on, with no `focusin`, `pointerdown` or
  `visibilitychange` in the document since the loss, and the page in sight. So a Tab or a click
  during the wait keeps the visitor's place, and a `moveFocus` for the change wins.
- **A loss while the window lacks focus** is read a task after the window's `focus`, and read again
  there in case the window went away once more. The record also reads focus again as the window
  comes back, so focus a script moved while the window was away lets the control go.
- **Focus that moves to another element** is read where it went as it leaves, so a control the page
  takes away later in the same task had already lost focus and moves nothing.
- **The pick.** Out from the lost control along the line read while it was on the page, each
  watched part gives its target and fallbacks, innermost first, each id looked up from that part's
  root outward. A watch stopped since the loss is passed over, even one watched again, unless its
  hook let it go with the change. Then the homes in the innermost part's root, the app frame's body
  and the main content, read again where that part is still on the page, and down to the root's
  main content where it is not. The first that takes focus wins.
- **What carries over from record 48.** The stand-in, which lasts a second or until the next key or
  pointer press and ends as its watch stops, the hook's landing as its part unmounts, which outlives
  the watch, the ten-second stop, which ends a read whose frames never come, as in a hidden page,
  and the walks with screen readers.
- **What is not watched.** Focus inside a closed shadow root outside every watched part in that
  root, a move of focus inside an open shadow root between two controls outside every watched part
  in that root, a part or frame moved to another document, a change inside a host's shadow tree the
  part is slotted through, a control hidden by a class or a style, an `inert` set outside the
  shadow root the control is in, and a move that takes the control out and puts it back are not
  watched, and focus stays where the browser leaves it. A loss while the window lacks focus moves
  focus as the window comes back.
- **It supersedes record 52's landing rule,** which only the draft held and which was never
  accepted.

## Consequences

- What a visitor meets changes from 0.9.17 in four ways. A loss while the visitor is in another
  window lands as the window comes back, where 0.9.17 landed while they were away. A click on a
  blank area during the wait leaves focus on the body, where 0.9.17 still landed. A loss after an
  inner watch stopped lands on the outer part's places, where 0.9.17 moved nothing. A key on the
  place a stopped watch's stand-in held keeps focus there, where 0.9.17 could move it on.
- A script that focuses the place design-kit landed on, as a page that hands focus back does, keeps
  it there, since a focus event came since the loss.
- An `inert` set outside the shadow root the control is in does not reach the control's own root,
  so the control still holds focus as design-kit reads it and nothing moves, as before.
- A part outside a closed root hears focus inside it as the host. A loss inside the root, such as a
  control there removed, is not seen by that part, and where Chromium's `focusout` for the removal
  lets the host go, the part's own later loss moves nothing in Chromium and lands in Firefox and
  WebKit, which fire none.
- A move of focus between two controls inside an open root stays inside it, as the platform has it.
  Where neither control is in a watched part inside the root, a part outside it still holds the
  first, and where the second alone then goes, focus stays on the body, as it did in 0.9.17.
- A part in a closed root whose own places and the root's main content are gone leaves focus on the
  body, since the homes come from the innermost part's root alone.
- design-kit relies on engine facts that a probe holds in all three engines: focus is on the body by
  the second frame after each change, the observer delivers before the microtask a `focusout`
  queues, only Chromium fires `focusout` for a removal, and `composedPath()[0]` is the control in an
  open root and the host outside a closed one. In Chromium the observer does not deliver before the
  `focusout` itself, which fires as the attribute is set or the node removed, so design-kit reads
  focus a microtask after it.
- Sizes stay within their limits. In 0.9.18 `keepFocus` alone is 3,625 bytes of 4,096,
  `useKeptFocus` alone 4,012 of 4,352 and every function of the controls 23,024 of 23,040.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/kept-focus.spec.tsx`, in Chromium, WebKit and Firefox, holds one landing for each change, a
  removal of the control or its part, or `hidden`, `inert` or `disabled` on the control or a
  fieldset around it, in the page's root, an open root and a closed one, where the target takes
  focus, where only a fallback does and where only a home does. Nested, the outer target wins where
  the inner places are gone or the inner watch stopped. React's unmount, `Activity` and Suspense
  land once in each root. Beside them, a Tab or a click during the wait keeps the visitor's place, a
  `moveFocus` and an arrival land first, a part in a frame of the page's own origin lands there, a
  script that moved focus out before the change moves nothing, and closed roots around and inside a
  part hold the cases the model test found. Under a real window blur in Chromium, a part removed
  while away lands as the window comes back, and still does more than ten seconds later. Every
  landing over the change, the root and the places fails on a build that never lands and on one that
  always lands on the main content.
- The same file's engine probe, on a bare page in Chromium, Firefox and WebKit, fails where an
  engine fact above is untrue, and where `focusreset` fires.
- `src/kept-model.test.ts` plays random changes in jsdom under four profiles of engine behavior and
  checks only rules that are always true: one move for a change, none while the window is away,
  none off an element a person or a script focused, none onto a stopped watch's place, only onto a
  running watch's place or a home, nothing left after the last stop, and the order of the places as
  a floor. Its owed check holds each promised loss to its landing, and checks that this record
  states the sentence of what is not watched. Its own tests fail a build that never moves, one that
  lands on the main content, one that lands late and one that moves focus off a person's control.
  The nightly job runs it on random seeds and fails on any failure.
- `src/kept.test.ts` and `src/teardown.test.ts` hold the record, the observer and the teardown in
  Node.

## Amendments

- Accepted on the owner's call of 2026-12-21, with the read after the window's `focus`, closed roots
  read as 0.9.17's limit, and the replay against main, its known causes, its written limits and its
  expected failures retired in the same change.
- A `focusout` is read by the innermost watched part that hears it alone, and a `focusin` on the
  control the record already keeps is not read again, since the `focusout` before it read that
  control. Where focus lands is unchanged.
- A move of focus inside an open shadow root between two controls outside every watched part in
  that root is named among what is not watched. It was so in 0.9.17 and as this record was
  accepted, and no list said it.
