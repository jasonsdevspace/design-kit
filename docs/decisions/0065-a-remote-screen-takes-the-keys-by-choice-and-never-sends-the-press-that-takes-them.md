# 65. A remote screen takes the keys by choice, and never sends the press that takes them

**Status:** accepted

## Context

A remote screen shows another computer's picture, as a remote desktop or a KVM in a browser does,
and once a visitor has control every key and press on it belongs to that computer. So there is a
handoff between the page and the screen: a moment the keys stop being the page's and start being the
other computer's, and a moment they come back. Done by hand, it traps the keyboard, since Tab and
Escape are the other computer's keys too. It leaves a key or a button held down on the other
computer when focus leaves mid-press, since the lift goes to the page. Or it never says which side
has the keys. design-kit had no attach for it, so every page wrote its own, and the first to need
one is Faceplate's console ([#1733]).

The handoff has to answer four things. What takes control, and whether the press that takes it is
sent. What gives it back, by keyboard and with none. What happens to a key still down when control
ends by any route. And whose words say each change, in a piece that serves pages in any language.

## Options

**A. Focus is control, and the press that gives focus is sent on.** Rejected. A click meant only to
reach the screen also presses whatever is under it on the other computer, such as the shut-down
button of a dialog on a KVM, and a screen reader's activation sends a click with no place the
visitor chose. Tab onto the screen would keep the keyboard there, so a keyboard visitor passing
through the page is trapped by landing on it, which WCAG 3.2.1 rules out as a change of context on
focus.

**B. Control by choice, with the press that takes it sent on,** so a click lands where it was aimed,
as a window brought forward by a click often takes that click. Rejected for the same press, which
still reaches the other computer when the visitor meant only to take control. An Enter sent on
would also confirm whatever the other computer had waiting.

**C. Control by choice and the taking press stopped, with the chord read on its third key's
press.** Rejected. A shortcut of Control, Alt, Shift and a letter would give control back on the way
to the letter, and the letter would reach the page. Apache Guacamole's menu takes the same three
keys, held together, which is where the chord comes from.

**D. Control by choice, the taking press stopped, the chord read on its release, and the strip's
button as a second way in and out.** Chosen.

## Decision

Option D, in `attachRemoteScreen(remote, options)` from `./controls`.

- **Control is entered by choice, not by focus.** Enter on the screen, a click on it, a screen
  reader's activation or the strip's button takes control, and focus alone takes nothing, so Tab
  passes the screen at rest. A click takes it, not a press, since a reader's activation sends a
  click with no press before it. The state is set before focus moves, so the focus that follows
  finds control taken. A page that wants focus to take control passes `takeOnFocus: true`, and owns
  the trap that makes.
- **The press that takes control is never sent.** The Enter is stopped with `preventDefault()` and
  `stopPropagation()`, and its lift finds no key sent down, so it is not sent either. The press and
  lift before a taking click came at rest, so neither was sent, and the click itself is stopped.
- **Two ways out.** Control, Alt and Shift pressed and let go with no other key between give control
  back on the last lift, in any order, with focus left on the screen. A page may name another
  chord. The strip's button gives control back too, for touch, a phone's screen reader
  and a switch, which have no chord to press. The button acts on what it showed as it was pressed,
  read on `pointerdown`, since WebKit moves focus off the screen as the button is pressed, and a
  click from a key or a reader acts on the state now. Focus leaving the screen for the button keeps
  control, so its click can give control back, and a press on the button let go away from it ends
  control, since no click comes and the keys would otherwise reach the page. Focus leaving for
  anywhere else in the page ends it.
- **The keys are read on the window as it captures,** so no listener the page added hears one in
  control, those that capture on the document or a part around the screen included, as React's
  do, but for one on the window in the capture phase added before the attach.
- **Every held key is let go on every end.** Each key sent down is kept by its `code` and sent up
  once, as control ends by the chord, the button, focus moving elsewhere or a takedown, as focus
  leaves for the button or another window, and as the page is hidden. A key down before control
  started, seen only as a repeat or a lift, is never sent. On macOS and iOS, where no lift comes for
  a key pressed while Command is down, that key is lifted at once, but never a modifier.
- **The page's words, from its markup.** What the screen's name and the strip say in each state,
  and the button's label, are written in the page's HTML in a `dk-remote-rest` and a
  `dk-remote-held` element each, and the sheet shows only the state in force. What is said on the
  status line comes from the wrapper's `data-taken`, `data-given`, `data-connected`, `data-lost`
  and `data-back`, with English that names the computer where one is missing, read from the
  element the screen's `aria-labelledby` names first. The attach only switches `data-control` and
  never writes a word into the page. Each change is said once, through `speakOn`, and the changes
  of one task are joined into one message in the order they came, so control given back as the
  picture is lost is said whole through the status line and through a `say` that keeps only its
  latest words, as `useStatus` does.

Keyboard Lock is asked for only in control and in full screen, where browsers allow it, and let go
as either ends. A refusal is caught, so no rejection reaches the page.

## Consequences

- Taking control costs a visitor one press more than a screen where focus is control, and a visitor
  who clicks a button on the other computer's picture at rest takes control and presses nothing
  there, so they click again. This was accepted over a press that reaches the other computer
  unasked.
- A modifier held as control is taken, such as Shift held through the Enter, is not sent until it is
  pressed again, so the other computer never sees a lift for a press it did not get.
- In control no key reaches a listener the page added, Tab and Escape included, and a toast's F8 of
  [record 29](0029-f8-moves-focus-to-a-shown-toasts-action-and-back.md) among them, so a visitor
  gives control back to reach a toast's action. The browser acts on none but the shortcuts it keeps
  for itself, which Keyboard Lock hands over in full screen. The strip says how before and while
  control is held, which WCAG 2.1.2 asks of a way out other than Tab.
- The chord itself never reaches the other computer. A page whose other computer needs Control,
  Alt and Shift alone names another chord. VoiceOver's own keys are Control and Option, so whether
  the chord gives control back under VoiceOver is walked by hand.
- A key held on the other computer is lifted the moment the visitor switches windows, though control
  is kept. On a Mac a key held with Command, such as Command and Z held to undo again and again, is
  sent once.
- Outside full screen, and in Firefox and Safari, which have no Keyboard Lock, the browser and the
  system keep their own shortcuts, so Command and W closes the tab rather than reaching the other
  computer.
- A page writes every word of both states in its markup, and a page in another language that gives
  no `data-` words gets English spoken. A page that writes `data-control` in its markup starts at
  rest, since the attach takes it off.
- The attach alone is 3,005 bytes gzipped, under a limit of its own of 3.75 KiB, set by [record
  13](0013-controls-attach-to-markup.md)'s rule for a new entry. Every function of the controls
  grows from 23,522 to 24,571 bytes, under the 25.5 KiB that [#1782] set ahead of it. No sheet
  changes.
- It takes a `signal` and later holders' options, as [record
  22](0022-every-attach-takes-a-signal-that-takes-its-piece-down.md) and [record
  23](0023-a-control-outlives-a-takedown-and-an-attach-in-one-task.md) have every attach, and taken
  down it gives control back with nothing said, lets every key go and takes its own words off the
  line.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/remote-screen.spec.ts` attaches the reference's screen in Chromium, Firefox and WebKit. It
  finds Tab passing the screen at rest with nothing sent, control taken by Enter with neither the
  Enter nor its lift sent or heard, by `click()` as a reader's activation sends it, and by a press
  that moves before its lift with its click not heard. In control it finds every key sent and the
  page's keydown and click listeners hearing none. It finds control given back by Control, Alt and
  Shift let go in each order with focus on the screen, and kept, with every key sent, where another
  key comes between. It takes control and gives it back by the strip's button, said once each with
  focus on the button, finds a key's click on the button acting on the state now after a press on
  it dragged off, and finds control ended as a press on the button is let go away from it, with no
  key sent after, and as focus moves from the button elsewhere. It finds a held
  key let go and the end said as focus moves elsewhere, neither the repeat nor the lift of a Shift
  held as Enter takes control sent, and each of the five messages said once, in the page's words
  where it gives them. It finds F8 with a toast's action shown sent to the other computer, with
  focus kept on the screen.
- `src/remote.test.ts` finds in jsdom a page's own chord giving control back alone, a key let go
  with control kept as the window loses focus, a key let go as the page is hidden, and with the
  platform stubbed, a key pressed under Command lifted at once on macOS and on its own lift
  elsewhere. It finds Keyboard Lock asked for in control in full screen and let go as either ends,
  none asked outside full screen, a refused lock reaching the page as no error, the keys of a screen
  attached again sent to the newest holder, each change said once in English and in the wrapper's
  words, a change of control and of the picture in one task said as one message in order, on the
  line and through a `say` that keeps only its latest words, a first picture after a lost one said
  as connected, a change made after the abort never said, and the takedown letting every key go,
  saying nothing and leaving the words as the markup drew them. It finds a page's listeners that
  capture on the document and around the screen hearing no key, control taken as focus arrives where
  a page passes `takeOnFocus`, markup drawn with `data-control` starting at rest, a reader's
  activation of the strip's button giving control back with focus left on it, and an Enter that
  repeats onto the screen at rest taking nothing. `src/controls.test.ts` finds the error that names
  a missing screen or strip button, under a signal already aborted too.
- Each change of state is walked by hand with NVDA, JAWS, VoiceOver on a Mac and an iPhone, and
  TalkBack on a Pixel on the release candidate, as [#1731] lists, with the chord under VoiceOver and
  the strip's button with a phone's reader on.

## Sources

- noVNC, [`keyboard.js`](https://github.com/novnc/noVNC/blob/master/core/input/keyboard.js) and
  [`rfb.js`](https://github.com/novnc/noVNC/blob/master/core/rfb.js), which key by `code`, keep a
  list of the keys down and lift them all on the window's `blur`, and send a key pressed under
  Command down and up at once on macOS, read 2027-01-01.
- Apache Guacamole, [the user guide's "Using
  Guacamole"](https://guacamole.apache.org/doc/1.6.0/gug/using-guacamole.html), manual 1.6.0, whose
  menu shows on Control, Alt and Shift and hides on the same again, read 2027-01-01.
- W3C, [Keyboard Lock](https://wicg.github.io/keyboard-lock/), section 4.2, whose key processing
  applies only in a full screen a script asked for, read 2027-01-01.
- W3C, [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/#application), whose `application` role
  requires a name, read 2027-01-01.
- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/), 2.1.2 No Keyboard Trap and 3.2.1 On Focus, read
  2027-01-01.

[#1731]: https://github.com/jasonsdevspace/design-kit/issues/1731
[#1733]: https://github.com/jasonsdevspace/design-kit/issues/1733
[#1782]: https://github.com/jasonsdevspace/design-kit/issues/1782
