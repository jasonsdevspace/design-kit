# 51. A stepper asks its page before a press, by an event of the kit's own name

**Status:** accepted, amended in 0.9.19

## Context

Under record 13 a stepper's press steps the field, fires `input` and `change`, and says the new
value. A page could refuse a press only by putting the value back afterward, which every listener
on `input` and `change` hears as a change. A React page refuses through its controlled value, which
the stepper now leaves unsaid, but a page without React, or one whose refusal depends on the value
the press would reach, as a bid that may not make the bids total the tricks, needs to refuse before
the value moves.

The browser offers no event for this. React DOM 19 builds `onBeforeInput` from `compositionend`,
`keypress`, `textInput` and `paste` alone, so a `beforeinput` the kit dispatches reaches no React
prop. Input Events has no `inputType` for a step, and the engines send their own for a step by the
field's keys: Chromium `insertText` with the whole new value, cancelable, Firefox
`insertReplacementText`, not cancelable, and WebKit an empty `inputType` with no data, cancelable.

## Options

**A. A synthetic `beforeinput` on the field, as Web Awesome fires from its own host.** Rejected.
Web Awesome's host keeps its input in a shadow root, while the kit's field is a native input in the
page, so the event would land on a real field. React never hears it, so a React page needs a ref
either way. The kit would pick one engine's `inputType` and `data` and be wrong in the others. Every
listener a page has for typed text, an input mask or a digit filter reading `data` as the characters
typed, would hear a press as typing.

**B. A function option on `attachStepper`, as `words` is.** Rejected. A page that listens on its
markup, or on a form full of steppers, would need each attach in hand, and an option reaches no
listener but the one that attached the stepper.

**C. An event of the kit's own name.** Chosen. It reaches only the listeners that asked for it, and
its `detail` says the value and the direction plainly.

## Decision

Option C. Before a press changes the value, the field, the `.dk-stepper-value` input, fires
`dk-step`, bubbling and not composed, as the press's own `input` and `change` are, and cancelable,
with a `detail` of `{ value, raise }`: the value the press would step to as the event fires, read
from a copy of the field so the field never holds a value the page has not taken, and `true` for the
raise button. A page that cancels it refuses the press, which then changes nothing, fires nothing
more and says nothing, while the words of a press taken before it that still wait are said, unless
the page says words of its own through the same `say`, which take their place, as newer words on a
`say` always do. A listener that takes the stepper down, disables the field, sets a value of its own
or changes the step or the limits so the press would land elsewhere than the value the event named
stops the press too. Only the buttons fire it, since the field's own keys are the browser's stepping
of a native field, and taking them would take the field's native behavior from it. The name is `dk-`
and a verb, as the kit's classes and custom properties carry `dk-` and as Web Awesome names its
`wa-` events. `StepperStep` types the detail, and `HTMLElementEventMap` names the event, so a
listener on a field is typed with no cast.

In 0.9.19 a press settles as its `input` and `change` events end. React has put a refused value back
by then where the page refuses in its change handler or in a layout effect. The stepper compares the
number the field holds with the number before the press, so "9" is the same as "09", -0 the same as
0 and letters the same as a blank. A new number is a press the page took: the stepper clears any
words still waiting, says the value once and shows its error if the value is wrong. The same number
is a press the page put back: the stepper sets its buttons right and says nothing, so the words of
an earlier press the page took are still said. An error that showed before the press stays only
while the value kept is still wrong, and one that clears takes its waiting words with it. An error a
change was waiting to draw until the press ended counts as one that showed, and is said, as record
21 has it.

Before that a press waited 100 milliseconds for the page's answer and compared the field's text. The
wait was there so a refused press would not lose the words before it, which the stepper's own
`input` listener hushed. That listener and the `change` one now leave a press to answer for itself,
so nothing hushes those words and the wait has no other use. The `input` listener still clears an
error the new value makes right, before the page's listeners run, so a mark a page writes on the
field there stays. A timer of the same length stays for the buttons alone, so they follow a value
the page sets just after the press.

A press is judged once, so a page that puts the value back later, in `useEffect` or after a save
fails, says so itself. A longer wait was turned down, since it only moves the time at which words
are lost, and so was saying the old value after a refusal, which would sound like a press that
worked.

## Consequences

- It is the kit's first event of its own, so it sets the convention for any after it.
- The name cannot change without breaking every page that listens for it.
- It is the kit's first global type. A listener on `document` reads `DocumentEventMap`, which does
  not name it.
- A page that refuses a typed value or a key step as well still writes a `beforeinput` listener or
  puts the value back, as it did before.
- A React page listens through a ref, since no prop of `StepperField` hears the event.
- A press's buttons change their `aria-disabled` after the page's own `input` and `change`
  listeners, where a typed value changes it before them.
- The event costs bytes in every function of the controls, inside the limit record 13 sets.

## How it is tested

`stepper-veto.spec.tsx` presses a stepper on a plain page and on a React page that cancel `dk-step`,
and finds the value kept, no `input` or `change`, nothing said, the buttons marked for the value
that stands, and the words of a press taken before it still said once. It finds no `dk-step` for the
field's own ArrowUp, none from an off button or a step of `any`, the event reaching a form bubbling,
cancelable and not composed, and its `detail.value` equal to the value the field then takes. A
listener that takes the stepper down, disables the field, sets a value of its own or gives the field
a step that lands the press elsewhere stops the press, and a field drawn past its limit keeps its
error as drawn. The smoke types read the detail on a field's listener with no cast and refuse an
assignment to it.

`stepper-refuse.spec.tsx` puts presses back on a plain page and on a React page, in a change
handler, a layout effect and a transition, and finds nothing said for the same number written
another way, a reason heard from past the limit, the words of a press the page took still said where
the page's `say` puts them in late or a listener stops `input`, and a mark the page writes on the
field kept. It pins a value put back in `useEffect` as one the stepper has said. `stepper.spec.tsx`
finds letters reported once a press dragged off a button or one on the hint ends.

## Amendments

- 0.9.14: accepted, amending record 13.
- 0.9.19: a press settles as its events end, on the number the field holds, in place of a wait for
  the page's answer, and an error a change was waiting to draw counts as one that showed.
