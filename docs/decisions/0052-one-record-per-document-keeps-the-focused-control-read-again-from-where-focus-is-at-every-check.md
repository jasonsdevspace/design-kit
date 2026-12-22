# 52. One record per document keeps the focused control, read again from where focus is at every check

**Status:** accepted

## Context

Up to 0.9.17, each watch `keepFocus` starts held the control it kept, its line to the page, where a
landing from it would walk and its own observer, and copied them to another watch as the control
moved between them. An outer watch let its control go to an inner one whose part an event's path
showed, an attach took the control from every watch around its part, and a look counted turns to
leave alone a landing another watch had put on its way. The bugs [#1285], [#1332], [#1336] and
[#1337] each sat at one of those hand-overs, and each fix found the next, so the owner chose on
2026-12-15 to take the copying away, under [#1348].

The model test of [#1349] runs random orders of focus changes in jsdom against a small model of
where focus truly is, and it found five more on main. Across a closed shadow root two watches each
kept a control, the inner one the control and the outer one the root's host, since the outer part's
listener sees only the host. So an outer part that lost the host never landed on its own homes, a
control beside the inner part, removed, left the outer watch keeping the host, so a later removal of
the outer part landed, and an inner part watched again handed the outer watch a control inside the
root that `closest` could not see made inert from outside it. A `focusout` let the control go only
where it matched the event's path, so a move inside a closed root that reaches no listener outside
it, as jsdom delivers it, left the outer watch keeping the host too. Stopping the watch whose
landing put a stand-in down left that stand-in a second ahead. In Chromium a control a script
blurred while the window was away and the page then hid still landed, which stays a written limit
there.

Each watch's state was written from the events it heard. Chromium fires no focus event for a
script's move while the window is away, and Firefox and WebKit fire none as a focused control is
removed, so that state goes stale where a loss comes.

## Options

**A. A record and an observer in each watch, handed on as the control moves.** What 0.9.17 had.
Rejected, since it is the state the hand-overs copy, and fixing each hand-over where it sat found
the next.

**B. One record per document, written from what the last event left.** Rejected. Events go missing
while the window is away and as a control is removed, so the record would go stale as the watches'
own state did.

**C. One `focusin` listener on the document.** Rejected. A focus move inside a closed shadow root
reaches no listener outside the root, so only a watch whose part sits in it hears the move.

**D. One record per document, read again from where focus is at every check, with each watch's own
listeners.** Chosen. React Aria, Radix's focus scope since [radix-ui/primitives#4327] and
focus-trap each read where focus is as they decide, rather than trusting the last event.

Within option D, these were turned down:

- **Dropping the record with the watch that wrote it.** A watch around the control still keeps it.
- **The last `focusin` kept in a field of the record,** so an outer listener on the same event
  returns. The field held the event, and with it a subtree the page may have removed, and a
  `focusin` dispatched inside another, from a page's handler between two parts, would replace it,
  so the outer listener on the first event would write the first control back.
- **The check on a landing on its way, by a count of turns.** One connected observer delivers each
  change once, so no second look is left to tell from the first.
- **One observer the record makes for itself.** Record 22's tests read one observer per watch and
  find the outer of two nested parts observing nothing, so each watch still makes its own, and the
  record connects only the innermost one.

## Decision

Option D, in `src/kept.ts`.

- **One landing rule, read only from page state,** on the owner's call of 2026-12-16. The code
  follows it whatever path hears the change first, the observer, a `focusout`, a teardown or a
  hook letting go.
    1. Whose loss: the innermost watched part around the control whose watch ran before the task of
       the change. A stop in that task, or before focus lands, moves nothing, even where a part
       around it whose watch still runs sees its own node lost, so focus stays on the body, on the
       owner's call of 2026-12-17. A hook whose own component's unmount takes the control is the
       change, not a stop.
    2. The places, in order: that part's target, then its fallbacks, then the target and fallbacks
       of each watched part around it outward, counting those still running as focus lands and an
       outer hook that let go in the same commit, once its part has left the page or is no longer
       drawn, then the homes in that part's root and in the root of each part around it that sees
       its own node lost, the innermost root first.
    3. The place: the first of those, read as the page names it when focus lands, that is on the
       page and can take focus. Where none can, focus stays on the body.
    4. Whether it lands: one check, for a hook's landing and a part's own alike. It lands where
       focus is on the blank body, or, while the part is still on the page, on the place the kit's
       last landing still stands in on, on the place the kit handed focus back to since the loss, or
       where a closing dialog put focus back.
    5. Two losses before one lands: the loss of the control that had focus last decides.
- **No worse than main,** on the owner's call of 2026-12-17. The model test plays main's code under
  the same model on each run and notes each rule main breaks. Besides a landing main owes and the
  kit misses, a run fails only where the kit breaks a rule main kept in the same step, or lands
  where main moved nothing. Such a landing passes only where the model's order takes it, the first
  place that takes focus for a loss the model recorded, even one a later step disturbed, or where a
  limit record 48 writes, or the first or second step of the landing rule, names every loss it
  answered. A rule main broke excuses the kit only while every step so far, the current one
  included, began with focus where main's did, and once the two runs split the kit is held to the
  model alone. Where the kit's `kept.ts` is main's word for word, as on main once this merges, a
  rule main broke excuses nothing, since the same code broke it, so the daily run on main can still
  fail. A rule main breaks too is a limit in record 48.
- **One record for each document,** kept in a `WeakMap` by document and made as the first part in it
  is read. Every read takes the part's document as it is then, so a part watched in a template's
  content or a parsed document and then put on the page moves to the page's record. It holds the
  control focus is on inside a watched part, the context a landing from it walks, the nodes
  observed, the one observer connected and the window listener that reads focus again as the window
  comes back. A watch keeps only its part, what reads its newest target and options, and its
  observer. Two fields name the part that keeps the control, the observer connected and the chain's
  first link, and nothing else does, so no owner is written or copied.
- **One read decides who keeps what.** Given where focus is, it walks from that node out to its
  document through open and closed hosts, collects the running watched parts on the way, the
  innermost first, each with the node it sees focused, which is the host of each closed root it is
  outside, and keeps the control where one is around it, and else nothing. Focus in a document
  around the record's own, or in a frame beside it, reads as an element of that outer document, and
  the record keeps nothing there, so a frame's record never takes over the observer of a part in the
  page around it. It connects the innermost part's observer to that line, leaves the observer alone
  where the line and the observer are as they were, and puts the window listener on where it keeps a
  control while the document lacks focus. Every check calls it with focus as that check reads it.
  Before it changes anything, it hands the look the changes the connected observer has queued and
  not yet delivered, so a check in the same task as a loss, such as an attach after a removal, never
  throws that loss away by disconnecting or replacing the observer. The look's own check finds
  nothing left queued. A `focusin` gives the event's first path node. The microtask after a
  `focusout` and the window's `focus` give where focus is now, read from the kept control while it
  is on the page. An attach gives where focus is as its part sees it, with the host of each closed
  root the part is outside, and reads the context afresh, so a watch started around a part that
  holds focus joins the chain though the line is the same. The look gives focus as it read it, where
  nothing was lost. A keeper's teardown gives the kept control a microtask after the stop, kept only
  where it is on the page, can hold focus and has it. `letGo` gives nothing, where the record's
  chain holds the hook's part, which it does for a control in a closed root inside the part too,
  though the hook reads focus there as the root's host.
- **The look reads focus before any style,** so no engine has yet moved focus off a control made
  hidden, inert or disabled, as Firefox and WebKit do at the next frame. Before it looks for the
  loss, it drops from the chain each watch stopped since the record was read, so no loss is read in
  a stopped watch's part, which names no homes and keeps no running part outside it that sees the
  same node from naming its root's homes. Then it finds the innermost part in the chain whose node
  can no longer hold focus. Where none is, or the delivery holds child changes alone with the
  control still on the page, it reads again where focus is, which follows a `moveBefore` out of the
  part. Where that node is off the line of where focus is now, with focus on another element, focus
  had left it before the change, so nothing moves for it and the record follows focus. The look then
  reads the same changes once more against the control the record follows, so a move the kit had
  not yet heard, as a script's move inside a closed root from a watched part there to a control
  beside it, still lands where the change took that control away too. That is read from the page
  alone, so a script that moves focus to a control no part watches and takes the kept one
  away in the same task starts no landing. A control taken away leaves focus on the body in every
  engine, so focus on another element after a removal shows the control had lost it first, as after
  a script's move nobody heard while the window was away. With focus on the body the record is
  trusted, also where the host of a closed root the kit never held is still on the page, since a
  removal inside that root fires nothing a watch hears. Otherwise the record lets go, and a landing
  starts from that part outward, with the homes of each root whose part sees its own node lost. The
  chain is read again from the innermost running part where it is still on the page, and the part
  that lost focus is found in it by its watch, so where that watch is no longer on it, nothing
  moves. A removed control cannot be asked where focus was, so with focus on the body the record is
  trusted, which is why every other check keeps it current.
- **Each `focusin` is read once,** by the first watch to hear it, which is the innermost. The event
  is kept in a `WeakSet`, which holds no subtree the page removes, and the outer listeners on the
  same event return.
- **One window is left by event order.** A page's `focusin` handler on an element between the inner
  and the outer part runs after the inner watch has read the event and before the outer one hears
  it. Where that handler moves focus on, the record holds the first control until the microtask
  after the `focusout` the move gives, and the outer listener reads nothing on the first event, so
  it cannot write the first control back. A page that removes the first control in that same task
  reaches the observer with the record still on it, and the landing that starts finds focus on the
  control the handler focused, which is not free for it, so nothing moves.
- **Closed shadow roots are read where a watched part sits or has sat,** on the owner's call of
  2026-12-15. As a part is watched, each shadow root out from it is kept by its host. Every check
  follows the node it is given into the root the kit holds where that node is the host, and on into
  each held root inside that one, whatever asked it, a `focusin`, the microtask after a `focusout`,
  an attach, a teardown, the window's return or the look. So an attach outside a closed root with
  focus inside it keeps the control. A move inside a closed root where no watched part runs reaches
  no listener, the limit record 48 writes for such a root. The read goes into the roots the kit
  holds and no further, so a closed root the kit never held still reads as its host, which stands
  for the control.
- **The kit never forgets a closed root's host.** The roots are kept in a `WeakMap` by host that is
  never emptied, so a root the kit once read through stays read after the part in it stops or goes,
  and nothing is held past the host itself.
- **The page has one landing slot,** shared by every document in it, as before, since one control
  has focus. A landing put there stops the one before, in the page or in a frame.
- **`letGo`'s adoption is the one hand-over, kept on purpose.** A hook letting its part go with
  focus on a control reads the chain from that control. With focus on the blank body and the landing
  on its way started inside the part, it takes that landing's chain and moment as its own, so a
  later stop of an inner part's watch, which ends only what its own loss asked, leaves the hook's
  landing running, even where the page took that part away already. Nowhere else does anything pass
  from one watch to another.
- **A keeper's teardown reads the record again.** The teardown disconnects the watch's observer at
  once, stops the landing and ends the stand-in its own part's loss asked, and where the watch kept
  the control, takes the window listener off and a microtask later reads the record from the kept
  control. The watch around it keeps the control where it is still on the page, can hold focus and
  has it, so a later loss lands on that part's places, and else the record keeps nothing. So a stop
  and a removal or an attribute in one task move nothing, whether the watch was stopped by its
  function or by its signal. Ending a stand-in, however it ends, sets its time to zero where the
  place it took and the time it wrote are still the ones the kit handed focus with, so a later
  landing no longer takes the place a visitor's key moved focus to, and a dialog, a toast or a panel
  that handed focus back to the same place since keeps its own hand-back.
- **Detection sits behind the read and the look,** so the `focusreset` event proposed in
  [whatwg/html#13050] can call the read later with the record left as it is.

## Consequences

- A page sees these changes in 0.9.18. A watched part in a closed shadow root inside another part
  lands as one in an open root does, and an outer part that loses the host of that root lands on its
  own root's homes, the page's main content among them. A control in a closed root beside the part
  in it, removed, lets the watch go with nothing moved, so a later removal of the outer part moves
  nothing. A closed root's host made inert with focus beside the part in it lands on the outer
  part's places, whether or not that part was watched again. A plain part in a closed root inside a
  hook's part, with focus inside as the hook's part unmounts, moves focus once, and a route change
  that replaces the main content around a closed root and a watched part outside it lands on the new
  main content. A stopped inner watch's control passes to the watch around it, in open roots as in
  closed ones. A watch attached while the window is away, or given its control by `moveBefore` then,
  reads focus again as the window comes back. A stopped watch's stand-in ends.
- Every landing follows the one rule. A hook's landing for a part React hides now lands where focus
  is on the place the kit's last landing still stands in on, as a part's own landing does, and one
  whose part has gone lands only on the blank body, as a part's own does once its part has gone. A
  plain part around a hook's part whose watch the page stops before focus lands is skipped, as a
  part's own landing skipped it. A control in a closed root the kit never held, removed with the
  root's host hidden in the same task, lands in every engine, where 0.9.17 moved nothing in
  Chromium, since the look no longer reads a `focusout` heard or the document's focus to judge that
  the control had left first. A control a script focused in the task that removed the one before,
  then lost in a part whose watch the page stops before focus lands, moves nothing, where 0.9.17
  landed on the places of the part around it in Chromium and WebKit.
- In Chromium, a control a script blurred while the window is away and that the page then removes,
  hides, disables or makes inert lands. Chromium blurs a control as one of the three attributes is
  set, and fires `focusout` for it only while the window has focus, so with the window away the
  record cannot tell that control from a focused one the page changed. The kit trusts the record
  while the window is away with focus on the body, so a focused control taken away then still lands,
  while focus a script put on another element lets it go with nothing moved. Record 48 writes this
  beside its other limits.
- A page holds one connected observer at most, the innermost keeper's, however many parts are nested
  around the control. So a check that connects another or none first hands the look what the old one
  has queued, and a stopped watch's observer, disconnected at once, drops its own.
- A closed root the kit has read through is read at every check for the life of its host, so a
  control in it is read there after its part has gone, where a page that never watched a part in it
  sees the host.
- The random runs find only the orders they draw. `test:run` makes 300 runs a profile on one fixed
  seed, and a daily job that blocks nothing makes 2,000 on a fresh one, so a case that needs a rare
  order of several steps can pass both. The model also leaves out the hook and `letGo`,
  `moveBefore`, a page's own focus handlers, classes and styles, frames and a closed root nested in
  another, which the browser tests hold. Each case a run finds is kept as a plain replay and a
  browser test, so it does not rest on a seed reaching it again.
- The record and the window-away fixes take `keepFocus` alone past 3.75 KiB and `useKeptFocus` alone
  past 4 KiB, so their limits rose to 4 KiB and 4.25 KiB on the owner's calls of 2026-12-15 and
  2026-12-16, with record 13 giving the figures. The two fixes the daily job's first run called for,
  the main content of a stopped watch's root left out and a landing ended once focus moves onto a
  control it may not take, take `useKeptFocus` alone from 4,331 bytes to 4,380, past 4.25 KiB, so
  its limit rose to 4.5 KiB on the owner's call of 2026-12-17, with 228 bytes to spare.

## How it is tested

The paths are in `packages/design-kit`.

- `src/kept-model.test.ts` drives random runs of focus changes in jsdom under four engine profiles
  and checks every invariant after each step. Its list of known causes is empty, and each run is
  played first against `kept.ts` as `origin/main` has it, or the ref `KEPT_MODEL_MAIN` names, under
  the same model, which notes each rule main breaks. A rule the kit breaks fails the run unless main
  broke it in the same step while every step so far began with focus where main's did, and a step
  where main broke a rule is held to the model alone. Where the kit's `kept.ts` reads as main's,
  word for word, nothing is excused. Where main moved nothing and the kit lands,
  the run fails unless the model's order takes the landing, or a limit record 48 writes, or the
  first or second step of this record's landing rule, names every loss it answered. Where main lands
  and the kit does not, the run fails, unless one of those limits names the loss main answered. So
  where main still lands after a stop before focus lands, the run passes, as the first step says it
  moves nothing, and so does a landing of main's that skips a part watched again before focus lands,
  which the second step counts. A plain test holds each, with one for a control the kit kept while
  the window was away in Chromium, then removed with the outer watch stopped in the same task, which
  may land, one where the second of two losses before one lands decides, and one where a hand-back
  to the place a stand-in holds stays free for a request asked before it once the stand-in ends.
  Each case it found on main is a plain test: under the Firefox and WebKit profile and the one heard
  while away with a `focusout` on a removal, where the window's absence changes nothing the kit
  hears, an outer part that loses its closed root's host lands on the page's main content, a control
  in that root removed and then the outer part moves nothing, the host made inert after the part in
  the root was watched again lands on the outer part's place, and a visitor's key on the place a
  stopped watch's stand-in held keeps focus there. Under the Chromium profile, a control a script
  blurred while the window was away, removed once the window is back and a blank area clicked, moves
  nothing, and so does one a watch was attached around while the window was away. Under the Firefox
  and WebKit profile, a part in a closed root inside another, in either order of attach, has one
  observer connected and lands once the outer part goes. While the window is away, a control a
  script blurred and the page then removed or hid lands in Chromium, the same steps move nothing
  under the Firefox and WebKit profile, where that blur is heard, and a script's focus on a control
  outside before the removal moves nothing in Chromium. In the profiles silent while away, a narrow
  rule lets a loss with nothing truly focused after it land, only on the places of the parts that
  kept the control or the main content. With the outer watch stopped and focus on a control in a
  closed root inside the part, that root's host made inert moves nothing under the Chromium profile
  and the Firefox and WebKit one. From the daily job's first run, under those two profiles, the
  keeper's watch stopped in the task of the change moves nothing though an outer part still running
  sees its own node lost, the outer watch stopped in the task its closed root's host goes leaves
  focus on the body, and a first loss moves nothing once focus moved onto a control in a closed root
  no part watches and that control is removed. Record 48's limit for a script's move while the
  window is away, over two removals, lands on the middle part's place under the Chromium profile,
  and lets the first loss land for an outer part that lost its closed root's host or was handed the
  first control by a stopped inner watch. The comparison has tests of its own: a landing of the
  kit's alone fails unless the order takes it or a limit names it, a step where main broke a rule is
  held to the model alone, and the 0.9.17 release played against itself fails where it breaks the
  order rule. The tests that need a kit known to break a rule play that pinned release rather than
  main, so they still hold once main runs this record's code.
  For the loss of a control a script focused while the window was away under the Chromium
  profile, which the kit never heard, the order takes the first place of the control the kit last
  heard focus on as well as that control's own, since record 48 writes that such a move is not owed
  and the kit may land for the control it heard, only where the change takes that control away. A
  kit that lands on the place of the part around that control while it stays on the page fails.
  A plain test holds it where the page made a part
  around both controls inert and let it go again, and another holds that control's own order where
  the script focused it in the task that removed the one before, which the kit read as that task's
  check ran.
- `src/kept-model.test.ts` writes record 48's closed-root limit as a rule of its own, held by a
  guard: after focus moved inside the root with the watch of the part in it stopped and the control
  it left was taken away, the root's host removed lands on the outer part's place, as it does with
  that part watched. With focus on a control in the root, a watch attached to a part beside the root
  or around it, or around it and then stopped, leaves that control's removal landing on the place of
  the part in the root, as that part's own watch attached the same way does. A loss the kit sees
  while the window is away, with focus a script put on another element, moves nothing under every
  profile, and the page's later removal of that element, `hidden` set on it or a script's blur moves
  nothing either. Record 48's limit for an engine silent while away that keeps focus until the next
  frame is a rule of its own too: a control a script focused, kept once `inert` around both it and
  the kept control stopped it holding focus, lands on the outer part's place when the page then
  disables it, and the window's return before that moves nothing.
  So are record 48's limits for a keeper stopped by its signal after an `inert` outside its closed
  root, which may land on the outer part's place, and for an outer watch stopped in the task of the
  change and watched again before focus lands, which may be skipped. Each is held to the model
  alone, with guards, played on the pinned release, that a landing where the keeper's stop came
  first or by its function, and a skip of a part stopped by its signal after the change, still
  fail. A plain test holds that a
  script's move inside a closed root off the watched part there, with the part around the root
  hidden in the same task, lands on the page's main content.
- `e2e/kept-focus.spec.tsx`, in its new blocks: a watched part in a closed root inside another lands
  on the page's main content as the outer part goes, a control beside it in the root removed and
  then the outer part moves nothing, the root's host made inert with focus beside the part lands on
  the outer part's target, also after that part was watched again, and a visitor's key on the place
  a stopped watch's landing stood in on keeps focus there, beside a loss under a second after the
  landing that moves focus on. A closed root's host taken away with focus inside its watched part
  and the outer watch stopped in the same task leaves focus on the body, and a removal followed,
  before focus lands, by focus moved onto a control in a closed root no part watches and that
  control's removal moves nothing. A script's move off the watched part in a closed root to a button
  beside it, with the outer part hidden in the same task, lands on the page's main content, and
  failed in Chromium before the look read the change again from the control focus moved to. A
  route change that replaces the main content lands on the new
  one, around a watched part and around a closed root holding one with a watched part outside it. A
  control removed, hidden, made inert or disabled, with another part watched in the same task, lands
  on its own part's target. A page's `focusin` handler between two parts that moves focus on, with
  the first control removed in the same task, moves nothing, beside a handler that moves nothing,
  where the removal lands on the inner part's target. With focus on a control in a closed root and
  the part in the root watched, a watch attached around the root, or attached and then stopped,
  leaves the control's removal landing on that part's place. A hook part's landing on its way still
  lands where a script moves focus off a kept control in a plain part beside it to a control outside
  every part, hides the kept control in the same task and then takes away the control it focused.
  Under Chromium's real window blur, a watch attached around a focused control while the window is
  away, or given it by `moveBefore` then, lands on its target once the window is back and the
  control removed, and moves nothing where a script moved focus, the window came back and a blank
  area was clicked first. There too a control hidden while the window is away lands on its target
  whether it had focus or a script blurred it first, and so does one a script blurred and the page
  removed then, each case of a script's blur titled as the limit, while one removed after a script
  focused a control outside moves nothing. An inner watch stopped by its function or by its signal,
  with focus inside and the outer part's watch running, passes the control on: a control removed or
  hidden a task after the stop lands on the outer part's target, and one removed or hidden in the
  same task as the stop moves nothing.
- `e2e/kept-focus.spec.tsx` holds the one landing rule. A hook's landing whose part React hides with
  `Activity`, with focus on the place a plain part's landing put down, lands on the hook part's
  fallback. A plain part around a hook's part, whose watch the page stops in the task that unmounts
  the hook's part, is skipped, so with no other place focus stays on the body. A control in a closed
  root no part watches, removed with the root's host hidden in one task, lands on the part's target.
  A control a script focused in the task that removed the inner part's control, then removed, with
  the middle part's watch stopped before focus lands, moves nothing. An outer part whose watch the
  page stopped and started again after a loss and before focus lands takes the landing on its
  target. A hook's part whose ref the page takes off it, still drawn, after a loss in a plain part
  inside it and before focus lands, is skipped, and a control removed just before the inner watch is
  stopped in the same task moves nothing. Each fails without the landing rule, and
  `src/kept-model.test.ts` replays the closed root's removal, the script's focus and the outer part
  watched again under the model.
- Every test of kept focus before 0.9.18 in `e2e/kept-focus.spec.tsx`, `e2e/leaks.spec.tsx` and
  `src/teardown.test.ts` holds the record unchanged.

## Amendments

- 0.9.18: accepted for [#1350], amending records 48 and 22, with closed shadow roots read where a
  watched part sits or has sat, a stopped inner watch's control passed to the watch around it and
  one landing rule for every landing, the owner's calls of 2026-12-15 and 2026-12-16.

[#1285]: https://github.com/jasonsdevspace/design-kit/issues/1285
[#1332]: https://github.com/jasonsdevspace/design-kit/issues/1332
[#1336]: https://github.com/jasonsdevspace/design-kit/issues/1336
[#1337]: https://github.com/jasonsdevspace/design-kit/issues/1337
[#1348]: https://github.com/jasonsdevspace/design-kit/issues/1348
[#1349]: https://github.com/jasonsdevspace/design-kit/issues/1349
[#1350]: https://github.com/jasonsdevspace/design-kit/issues/1350
[radix-ui/primitives#4327]: https://github.com/radix-ui/primitives/pull/4327
[whatwg/html#13050]: https://github.com/whatwg/html/pull/13050
