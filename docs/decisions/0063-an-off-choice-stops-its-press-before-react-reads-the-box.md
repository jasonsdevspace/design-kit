# 63. An off choice stops its press before React reads the box

**Status:** accepted

## Context

A choice that a visitor cannot make for now, such as a filter that would find nothing once another
is chosen, is off. It keeps focus with `aria-disabled="true"`, as [record
6](0006-a-control-state-is-an-attribute.md) has it, and its press is stopped, which on plain markup
a `click` handler that calls `preventDefault()` does, since a click on the box or its words, Space
and an arrow key onto a radio each send the control a `click`. The browser then puts the box back,
and checks again the radio that was checked before.

In React that handler is not enough. react-dom builds a checkbox's or a radio's `onChange` from the
native `click` in the bubble phase, while the box still shows the press and before the browser puts
it back. A page that guards only `onClick` gets an `onChange` with the new state, and its state
flips while the box stays. React's value tracker also notes the new value as it builds that
`onChange`. A controlled box is set back by React after the event, which sets the tracker back with
it. An uncontrolled one, written with `defaultChecked`, keeps a tracker that disagrees with the box,
and the next real press, which brings the box to the value the tracker holds, runs no `onChange` at
all. The reference's React example guarded both handlers on a controlled choice, which held, and the
same guards on an uncontrolled one lost the next press in Chromium, Firefox and WebKit ([#1741]).

`Button` already takes `off`, and a `ChoiceField` choice and a `CheckboxField` take one now.

## Options

**A. `preventDefault()` in `onClick`, and an `onChange` that sets `checked` back and stops the
event.** Setting `checked` goes through React's own setter, which sets the tracker back with the
box. Rejected. It writes `checked` during the click's dispatch, and jsdom, where many React pages
run their tests, flips a canceled checkbox again where the HTML standard and every engine set it
back, so an off checkbox in a jsdom test ended checked and lost its next press.

**B. A state of design-kit's own, with every choice controlled, as React Stately's `useToggleState`
holds one for React Aria.** Rejected. React would still set the box back through the same setter,
so it rests on React no less, and it costs a state and an effect in every field and turns a page's
`defaultChecked` into one design-kit keeps.

**C. `preventDefault()` in `onClick` alone, as `Button`'s `off` does.** Rejected. React still runs
`onChange` with the new state, and an uncontrolled choice loses the next press once it is on, with
nothing to say so.

**D. `preventDefault()` and `stopPropagation()` in `onClickCapture`, writing nothing to
`checked`.** React dispatches its capture handlers from the root's capture listener, so stopping the
event there keeps it from the target and from the root's bubble listener, where react-dom reads the
box. React builds no `onChange` and never moves its tracker, and the canceled click puts the box
back. Ariakit's `accessibleWhenDisabled` stops a press the same way. Chosen.

## Decision

Option D. Where a choice or a checkbox field is marked `off`, design-kit puts its own props over
the page's on the control: `aria-disabled="true"`, never `disabled`, and an `onClickCapture` that
calls `preventDefault()` and `stopPropagation()`. The page's `onClick` and `onChange` stay on the
control and never run while it is off. The next press once it is on runs `onChange` once, for a
controlled choice and an uncontrolled one alike. The types take `off` or `disabled`, never both, as
a union of `{ off?: boolean, disabled?: false }` and `{ off?: false, disabled?: boolean }` in place
of the input's own `disabled`. The reference's plain markup keeps its `click` handler, which is all
a page without React needs.

## Consequences

- A press on an off choice sends its control a `click` that stops before React reads it. The React
  `onClick` and `onChange` of the choice, a set, a form and any element around them never run for
  it, and nor does a native `click` listener in the bubble phase on the control, an element around
  it or the document, as none runs for a disabled control. Only a React `onClickCapture` on an
  element around the choice, and a listener that captures on the element React renders into or
  above it, still hear it. A click on the words first sends their label a `click` of its own,
  which bubbles to the set, the form and the document as it does for a disabled choice. The
  choice's own handlers for keys or a pointer still run, as `Button`'s do, so they check `off`
  themselves.
- A choice is never off and disabled at once. A wrapper that hands on two booleans for them no
  longer compiles, and `Choice` is a union, so a page's `interface X extends Choice` no longer
  compiles either, and `Omit<Choice, K>`, which does not distribute over the union, merges the two
  forms into one a choice no longer takes. A type alias that intersects it still does, and so does
  a prop that takes `readonly Choice[]`, as the reference's `ColorFilter` does, and an omit that
  distributes over the union. `ButtonProps` is a union for the same kind of reason.
- An arrow key onto an off radio moves focus to it and leaves the radio that was checked checked,
  in every engine, and an arrow from it checks the next radio as from any other.
- The behavior rests on react-dom building `onChange` in the bubble phase alone, which a later
  react-dom could change. The browser and jsdom tests below would fail if it did.

## How it is tested

The paths are in `packages/design-kit`.

- `src/choice-off.test.tsx` presses an off checkbox and radio choice, controlled and uncontrolled,
  and an off checkbox field, on the box and on its words in jsdom. It finds each marked
  `aria-disabled="true"` and not `disabled`, its box and the others as they were, no `onChange`
  while it is off and one for the next press once it is on. A press on an off box is heard only by
  its own pointer handler, a form's `onClickCapture` and a listener that captures on the document,
  a press on its words sends the label a `click` that bubbles to the form and the document, and a
  press on a live one is heard by every listener around it.
- `e2e/choice-off.spec.tsx` presses the same choices by a click on the box, on the words, Space
  and an arrow key onto a radio, in Chromium, Firefox and WebKit, beside the page's own guards and
  the reference's example as written. It finds the box kept, focus kept after Space, the radio that
  was checked still checked, and the next press once on running `onChange` once. It arrows from an
  off radio to the next and back, and onto an off radio at a group's end, and finds each off choice
  announced as unavailable with its reason, in its name for a choice and its description for the
  checkbox field, and a checked one announced as checked too.
- `smoke/types.ts` fails to compile `off` with `disabled` on a choice and on a checkbox field,
  two booleans handed on for both, and `off` on a read-only checkbox field.

## Sources

- Ariakit, [`accessibleWhenDisabled`](https://ariakit.org/reference/focusable#accessiblewhendisabled)
  and `disableEvent` in its focusable, which stops a press in the capture phase, read 2026-12-30.
- React Aria, `useToggle`, `useCheckbox` and `useRadio`, whose `isDisabled` writes the native
  `disabled` and whose `isReadOnly` keeps a controlled state that ignores a change, read
  2026-12-30.

[#1741]: https://github.com/jasonsdevspace/design-kit/issues/1741
