# 15. A toast's attach function returns what shows a message

**Status:** accepted, amended in 0.9.9

## Context

An app that saves without asking has to say that it saved and offer a way back, so the kit gained a
toast: a short message over the page with one action, such as Undo. Unlike the theme switch and the
copy button, a toast is not a control a page shows once and leaves in place. A page shows a message
in it each time something happens, and the toast draws nothing between messages. Record 13 has
every attach function show its control and return a function that takes it away again, which does
not fit a piece that is shown only by a message.

A message also has to be heard. A live region added to the page at the moment it speaks may go
unheard, the same words said twice may be heard once, and a visitor who cannot see the toast has
to learn that it holds a way back.

## Options

**A. An attach function that returns what takes the toast away, as record 13 has it, and a second
export that shows a message.** Rejected, since a page would hold two functions for one toast, and
the one it calls on every message would have to be told which toast to show it in.

**B. A function that builds the toast, its region and its buttons, for each message.** Rejected,
since it is markup made by script, which record 13 turned down, and a region built at the moment it
speaks is the one a screen reader may miss.

**C. An attach function that returns what shows a message.** `attachToast` finds the toast's parts
by their classes and returns a function that takes a message and one action or none, and returns
what dismisses that message.

## Decision

Option C. `Toast` draws a place for the message and a status line, both empty, and the action's
button and a close button, hidden. Showing a message sets their text and adds no element. The status
line is out of sight and on the page from the start, says the message with the action's name, as in
"Round 3 saved. Undo is available.", and keeps it until the toast leaves, as the one copy a screen
reader reads, since the words drawn are hidden from it. It is emptied a moment before each message,
so the same words shown twice are heard twice.

A shown toast carries `data-shown`, and `data-rows`, the rows it was measured at, from one to five,
which the sheet keeps room for on a page with no frame. In an app's frame the attach also writes
that count on the frame, as `data-toast-rows`, empty for a toast it could not measure, while the
toast floats over the frame's body, and the sheet keeps the body's room by it, as record 27 has it.
The mark does not stay while the toast takes its row above the dock, where each measure writes it to
read the room and takes it off again, and it comes off as the toast leaves, off a frame the page
marked for a toast it drew shown too.

A toast with an action stays until its close button, its action, Escape with focus in it or the next
message dismisses it, since a timer would take the way back from anyone slower than it. One with no
action also leaves after five seconds, a wait held while the pointer is over it or focus is in it.
Focus in a toast that leaves goes back to where it was the last time a message arrived while focus
was outside the toast. It goes back only where it is in the toast, or where the page has taken the
toast away with focus in it so that focus has fallen to the body or to nothing, the rule record 23
gives the toast, the dialog and the panels alike, while focus a visitor has put anywhere else
stays. A toast taken from the page forgets it had focus once the visitor moves focus outside it or
presses while it is off the page, so it never hands focus back over the visitor's own move. What
dismisses a message never dismisses a later one.

The toast listens on its own elements, on its document for focus, presses and, while a message with
an action shows, F8, and on its window for its size while a message shows, as records 23 and 29 have
it. A page that takes a toast away while the page stays gives `attachToast` a `signal`, as record 22
has every attach take, and it is taken down once every signal holding it has aborted, as record 23
has it. That dismisses the message as its Close does, so focus in the toast, which would drop to the
page's body as its buttons hide, goes back where a dismiss sends it, and the mark on its frame comes
off with the message. It takes off the toast's listeners, its observer and its timer, takes away a
tabindex the attach added that the page has not changed since and lets its line go, and the function
the attach returned, and what that returned, do nothing after. Its behavior ships behind the
controls entry beside the switch's and the copy button's, as its rules ship in the components sheet,
in a module of its own that a page's bundler sends only where the page imports `attachToast`, as
record 13 has it. The controls' budget rose from 3 KB to 5 KB for it.

## The status line

`attachStatus` returns what says a message on a page's own status line, for a screen that says a
change without moving focus, rather than what takes the line away, for the toast's reason, and
keeps record 13's rule for being called again: a line attached again returns the function it
returned first. Its messages leave after two seconds, where the toast keeps its own until the toast
leaves and a stepper keeps its value on its own line until the next, so each keeps a line of its
own, and a stepper speaking on a page's line leaves it as any message there does. The kit's own
pieces, the copy button, the stepper, the form, a busy button and progress, speak on a page's line
without attaching it, so none of them holds it.

A message is said at once, or once it settles where it asks to wait for its words to stop changing,
and words the same part says in the meantime take its place. A message said politely, as progress
and a busy button's notice are, gives way to firm words said in the same moment or still settling,
so a page's own result said with it is heard in its place, and waits for firm words being said, so
it is said once they leave, however many follow. A polite message given as a function waits for any
words there, and is read as it is put in, so it says nothing once it is no longer true.

A line is let go of as its attach is taken down, a microtask after every `signal` that holds it has
aborted unless it is attached again by then, and as `StatusProvider` unmounts. Letting it go clears
its timers, those that end the moment words were said in among them, drops its words and empties it,
so no piece says anything on it until it is attached again, and a piece's own timers, such as a busy
button's wait, come due saying nothing. A line let go of while still attached, as a toast's own line
is when the toast is taken down, and attached afresh takes its old attach down, so the old attach's
signal holds nothing of it. The function an attach returned says nothing once that attach is taken
down, as record 22 has calls after teardown do, while a piece given the line itself speaks on its
next attach. `StatusProvider` hands each component a function of its own that says through the
line's current attach, so it keeps speaking across React's second run in development, as record 20
has it.

## Two parts on one line

A screen's line is shared. A results page says its count once the sort settles while another part
says in the same answer that the visitor now sees a member's prices, and each part is written
without knowing the other. A line that keeps one message, emptied before each, lets the second
part's words drop the first's, and a count still settling is never heard.

The line therefore takes `role="log"` with `aria-relevant="additions"` and puts each message in as
an element of its own, which leaves after two seconds. React Aria's `LiveAnnouncer` reads messages
the same way, from nodes added to a log. The kit adds a `<span>`, which any line holds, and sets
`aria-atomic="false"` on a `role="status"` line kept from before 0.9.9, rather than changing its
role, since a role changed after load is the least supported path in screen readers and changes what
a page's tests find. Joining or queuing messages on one `role="status"` line was rejected, since a
replaced text loses a message a reader had not reached and every second message would wait up to two
seconds. A line for each part was rejected too, since a line added as it speaks may go unheard.

The function `useStatus` hands a component is a part, as is each attach of a piece that speaks and
the function `attachStatus` returns to the page. A part's words replace only its own earlier words,
so a count still changing is said once as it ends up, and a stepper's presses replace each other.
Two parts speaking in one moment are both put in, in the order said, and words that settle are said
when they settle, after anything another part said meanwhile. Polite words still give way to firm
words of any part, and wait for them, as the section above has it. Words said before the line is
attached are kept for each part. A piece given the page's own `say` speaks as that function's part.

It costs a node for each message, which the line takes out as it leaves and a release clears with
its timers, and bytes in the status hooks for a part for each component. A page's hand-written line
changes its role. Every line the kit draws is a log, the toast's too, since a page may speak on it.

## Consequences

- A page attaches a toast once and calls what it returns for every message, in React from an effect,
  as it attaches any control.
- Record 13 holds for the switch, the copy button and the stepper. The toast's attach function
  returns something other than what takes it away, and the dialog's does the same for the same
  reason: it returns what opens it, since a page calls that each time and the dialog's listeners
  are on its own element. Each is taken down by its `signal`, as record 22 has every attach.
- A page that shows a message with no action over one with an action takes that way back away, so
  a page shows one after another only once the first is done with.
- A page whose bundler sends every function of the controls loads the toast's behavior too, and one
  that imports only other functions does not, since the controls ship in parts.
- `attachStatus` is exported for a page's own status line, the line the copy button and the stepper
  speak on without attaching it, with the rules in the section above.
- A panel a button opens is attached by its button, and `attachPanel` returns both what opens or
  closes it and what lets the button go, since a page calls the first from its own code and a
  button can leave the page while its panel stays. It hears its buttons and Closes through one
  listener on the document, early in the press, rather than on the elements themselves, since a
  panel or its Close drawn again would lose a listener of its own and a page's handler that stops
  the press would keep a Close from closing it. The listener comes off once every button is let
  go.
- A toast's Close and its action take `tabindex="0"` where the page set none, so Safari, which
  focuses a pressed button only where it has a tabindex, leaves focus in the toast on a press or a
  tap and focus goes back as it leaves, as record 19 has the kit do for a panel's buttons.

## How it is tested

The paths are in `packages/design-kit`, and that of the budget in the repository's `scripts`.

- `src/controls.test.ts` imports the module in plain Node and finds no export but its functions,
  and `scripts/controls.test.ts` holds what a page's bundler sends of it to its budget.
- `e2e/toast.spec.tsx` serves the toast's markup and the module from an origin of its own, in
  Chromium, WebKit and Firefox, and finds a message drawn and said with its action's name without
  focus moving and with no element added outside its line, the same words said again, a toast with
  an action staying and one without leaving on a stand-in clock, that wait held while hovered or
  focused, focus returned where it was, each dismiss kept to its own message, its place above an
  app's dock and at the foot of a page, and no audit findings in either theme.
- `e2e/attach.spec.tsx` serves a screen's own status line and finds each message said on it on an
  element of its own, taken out once the message has been held its time, the same words said twice
  reaching it twice, and another part's message added beside one already on the line, which is not
  heard again.
- `e2e/status.spec.tsx` and `e2e/shared-line.spec.tsx` say words on a line at once, once they
  settle and politely, and share one line between a busy button, a stepper and progress with
  nothing a visitor must hear lost.
- `e2e/status.spec.tsx` says words from two parts on one line, a count that settles and a notice
  said at once, two firm messages in one moment, a part's words said twice within the moment, words
  held before the provider's line is attached and words an effect says again on React's second run,
  and finds each part's last words heard once, in the order said, and two messages on the line read
  as two lines of text. A copy button and the page's own function speaking in one task are both
  heard.
- `src/controls.test.ts` also finds a line let go of and attached afresh take its old attach down,
  leaving nothing on that attach's signal, and a toast missing a part refused whatever its signal.
- `e2e/teardown.spec.tsx`, in Chromium, WebKit and Firefox, attaches a status line and a toast with
  a signal already aborted and finds nothing said or shown, aborts a signal and finds the line
  emptied and silent for the page's function, a stepper and progress, a line those spoke on first
  let go of by the page's signal, a toast taken down with focus on its Close sending focus back
  where it came from and a later message unshown, the tabindex it added taken away and one the page
  set since kept, and a line and a toast kept speaking and showing while a later signal holds them
  and silent once that one aborts. It finds the window's size listened to once for two messages
  shown, and `e2e/leaks.spec.tsx` finds the timers, observers and listeners a line and a toast set
  going all gone after an abort, a line with a part's words still settling and another part's words
  on it among them.

## Amendments

- 0.8.0: for the status line's attach, `attachStatus`.
- 0.8.4: for the panel's attach, `attachPanel`.
- 0.8.5: for the tabindex on a toast's buttons.
- 0.9.0: for words that settle and polite words.
- 0.9.2: for a line let go of as `StatusProvider` unmounts.
- 0.9.3: for a `signal` on `attachStatus` and `attachToast`, and by record 23, under which the line
  and the toast are taken down once every signal that holds them has aborted.
- 0.9.4: by record 27, for the mark a shown toast writes on its app's frame, by record 13, under
  which the toast's behavior is a part of its own behind the controls entry, and by record 29, for
  the listener for F8 a toast keeps on its document while a message with an action shows.
- 0.9.9: for two parts on one line.
