# 34. A field reports its longest word to a frame that sizes by content and gives way to a squeeze

**Status:** accepted

## Context

A field's one column was `minmax(0, 1fr)`, so a word with no place to break, such as an email
address in an error, broke inside the field rather than pushing it past its column. That column also
told every frame that sizes itself by its content that the field could be about a pixel wide, and
the frame took it at its word:

- In a table cell in `.dk-table-scroll`, an inline block, a float, a popover that shrinks to fit and
  a grid track sized to its content, every field form broke a short word such as "Unavailable"
  mid-word in its label, its hint and its error. A choice's words stayed whole only by running out
  of the field.
- A long code with no place to break ran out of a set of choices' legend, which the browser lays out
  outside the field's grid.
- An inline stepper's hint or error holding a long code scrolled the page about 200 pixels sideways
  at 320 wide, since a flex item keeps its longest word as its least width.
- On a page without the base sheet, which sets `overflow-wrap: break-word` on the body, every
  field's label, hint and error let a long code out.

The same give is what keeps a `dk-fields` row inside its page. A field that answered a row's squeeze
with its longest word too would run the row 229 pixels past the page at 320 wide and 715 at twice
the text size, which record 25 rules out.

## Research

- **CSS Grid sizes an `auto` minimum two ways.** Under a min-content or max-content constraint, as
  in a float or a table cell working out its width, a track with an `auto` minimum takes its items'
  min-content contributions, each limited by a fixed maximum such as a percentage of a definite
  width. Otherwise it takes their minimum contributions, which an item's own `min-width` sets. So a
  column of `minmax(auto, 100%)` reports the longest word to a frame that sizes by content and holds
  to the field's width everywhere else, and a grid item with `min-width: 0` in an `auto` track adds
  nothing to the grid's min-content, in Chromium, Firefox and WebKit alike.
- **A form control with a percentage `max-width` reports no min-content width of its own.** CSS
  Sizing calls a select, a textarea and a text input compressible, resolves such a percentage
  against nothing for its min-content contribution, and floors that only by the control's own least
  width. A select given `min-width: 0` and `max-width: 100%`, as the kit's controls are, told a
  frame it could be as narrow as nothing and cut a short option there.
- **GOV.UK Frontend draws each checkbox as an item in a `govuk-checkboxes` list.** Its examples keep
  that list around every checkbox they draw.
- **React Aria's CheckboxField is a flex column** of the box's label, its description and its error,
  with the description and error set in under the words.

## Options

**A. Cap each part of a field at its own `max-width`.** Each part keeps its longest word and is held
to the field's width. Rejected. Rounding left a word a fraction of a pixel too wide for its cap in
some engines, so the caps needed a `+ 0.25px` constant, and short words still broke.

**B. A `fit-content(100%)` column.** Rejected. The column reports the longest word, but it loses the
clamp to the field's width, so a long code at 320 wide ran 301 pixels out of the field.

**C. A `minmax(auto, 100%)` column, with the field giving way to a squeeze.** The column reports the
longest word to a frame that sizes by content, the field itself keeps `min-width: 0`, so a row or a
track that squeezes it still narrows it, and its words break to fit.

For the checkbox field, whose label stood straight in the field as a grid item with `justify-self:
start`, two shapes were weighed:

**D. Lay the checkbox field out as a flex column, with no change to its markup**, as React Aria's
CheckboxField is. Rejected. It would make one flex field among grid fields, and every later rule for
a field would have to be checked against both layouts.

**E. Hold the label in a `.dk-choices` list**, the list a set of choices uses, which is how GOV.UK
Frontend draws a checkbox. Every choice the kit draws then sits in one kind of list under one set of
rules, and the checkbox field stays a grid like every other field.

## Decision

Options C and E. Every rule is an edit to a rule the kit already had, or a rule of its own at no
weight:

```css
:where(.dk-field) {
    grid-template-columns: minmax(auto, 100%);
    min-width: 0;
    overflow-wrap: break-word;
}
:where(.dk-field:not(.dk-stepper-inline):has(> .dk-stepper)) {
    min-width: auto;
}
:where(.dk-stepper-inline) {
    min-width: auto;
}
:where(.dk-stepper-inline > .dk-field-hint, .dk-stepper-inline > .dk-field-error) {
    min-width: 0;
}
:where(.dk-choice-field > legend) {
    max-width: 100%;
}
:where(.dk-field > .dk-select, .dk-field-action > .dk-select) {
    min-width: auto;
}
```

The row that sets a button beside a field's control, `.dk-field-action`, drops its own
`min-width: 0`, so a select in it reports its widest option to the field's column too.

A stepper's field keeps its `minmax(auto, 1fr)` column, and its `min-width: auto` keeps it as wide
as its stepper where every other field gives way, an inline stepper's field too, so a stepper
never runs out of its own field. The field sets `overflow-wrap: break-word` itself,
so a page without the base sheet keeps a long code inside it too. A select in a field takes back its
automatic least width, so it reports its widest option to a frame that sizes by content, and the
column still holds it to the field's width. Beside a button, a select too wide for both moves the
button under it, as the row already wraps.

`CheckboxField` draws its label inside `<div class="dk-choices">`. Every choice in a list takes
`align-self: stretch`, `justify-self: stretch` and `max-width: max-content` in place of
`justify-self: start`, so it hugs its words where there is room and narrows with its list where
there is not. A choice in a row takes `min-width: 0` and `align-self: flex-start`, since its list's
cross axis there is its height, so a one-line choice beside a taller one keeps its own height and
its box stays in the middle of it, as before. The list is a plain `div`, a generic the
accessible tree leaves out, so the box's name, description and role are as they were.

A checkbox field written by hand without the list keeps working through 0.9.x. The rule for a choice
in a list also names a label written straight in a checkbox field, the hint's rule follows either
the label or the list, the row's rule for a checkbox field reads
`:has(> .dk-choice, > .dk-choices)`, and a form's refusal counts a box as a checkbox field of its
own whether its label stands in the list or straight in the field. Dropping the old shape in a patch would break hand-written
markup on pages that upgrade within 0.9.x, so it waits for a later minor.

## Consequences

- A field in a frame that sizes itself by its content is as wide as its longest word, so a page that
  wants it narrower gives the frame a width. Wider than its column, a word still breaks inside the
  field.
- A field still gives way to a squeeze, such as an auto track in a grid narrower than its words or a
  page's own flex row beside a wide picture, and its words break to fit, as before. A stepper's
  field, inline or not, keeps its stepper's least width there, as before, so where the stepper is
  wider than the room the page scrolls by no more than the stepper runs past it, as on main.
- A page that set `min-width: 0` on a field in a row of its own no longer needs to.
- Hand-written checkbox fields without the list still keep a long code inside them and draw every
  box where they did, but a short word in them may break where a frame sizes the field by its
  content. The changelog says to wrap the label in `div.dk-choices`.
- A choice with a count, an icon or anything else after its words is left out of the promise to keep
  a short word whole where a frame sizes the field by its content. Its words may break a short word
  in such a frame while a long code still fits, a limit the reference states, so a page gives that
  frame a width.
- A column of choices, a row of them, a checkbox field and every other field form draw each box
  where they did at 1280 and 320 wide, in both directions, in all three engines.
- Record 25 holds as it is: a row of fields sizes each field by a length, and no field in it takes
  its longest word as its least width.
- `components.css` grew by 510 bytes gzipped, past its limit, which record 13 raises.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/field-width.spec.tsx`, in Chromium, Firefox and WebKit, draws a column of choices, a row of
  them, a checkbox field with a hint, with an error and with a second box, a text field, a select, a
  select with a button beside it, a textarea, a stepper's field with its buttons and an inline stepper with a hint and an error. It
  finds "Unavailable" whole in each one's legend or label, hint, error, choices and options in a
  table that scrolls, an inline block, a float, a popover near the screen's edge and a min-content
  track, at once and twice the text size, in both directions. It keeps a long code inside each at
  320 wide, at both sizes and in both directions, with the base sheet and without it, a choice
  reaching past by its padding alone, with no sideways scroll. In an auto track in a narrow grid and
  a flex row beside a wide picture it finds every field but a stepper's no wider than the room left
  and nothing scrolled sideways, and a stepper at its least width inside its field, starting in the
  room, the page scrolling no more than the stepper runs past the room. It moves a button under a
  select whose option is too long for both, inside the field. It sweeps the root size from 12
  to 24px by quarters and finds no word broken and none wrapped with room to spare, places each
  choice of a column, a row and a checkbox field at its words' width and its own height where the
  field's words start, in both directions, keeps a one-line choice its own height beside a choice
  of two lines in a row, both starting level, at 1280 and 320 wide and at twice the text size,
  finds the list adds nothing to an aria snapshot, and keeps a long code inside a checkbox field
  written without the list, with no sideways scroll.
- `e2e/checkbox.spec.tsx` finds the error a refusal draws right before the list that holds the
  box's label, and measures the words by their text rather than their element's box.
- `e2e/checked.spec.tsx` refuses each checkbox field the kit draws in a page's own section as its
  own field, its error above its list, as it does for the old shape.
- `e2e/fields.spec.tsx` keeps every row of fields inside the page as record 25 has it.
- `src/react.test.tsx` finds `CheckboxField`'s label inside its list, the error before the list and
  the hint after it.
- `src/fields.test.ts` and `src/scope.test.ts` hold the row's rule for a checkbox field and the
  hint's rule to their lists.

## Sources

- W3C, [CSS Grid Layout Module Level 2, resolving intrinsic track
  sizes](https://drafts.csswg.org/css-grid-2/#algo-content), read 2026-12-03.
- W3C, [CSS Box Sizing Module Level 3, compressible replaced
  elements](https://drafts.csswg.org/css-sizing-3/#min-content-zero), read 2026-12-03.
- GOV.UK Design System, [Checkboxes](https://design-system.service.gov.uk/components/checkboxes/),
  read 2026-12-03.
- React Aria, [Checkbox](https://react-aria.adobe.com/Checkbox), read 2026-12-03.

## Amendments

- 0.9.9: accepted, amending the field's column that came with record 24, given no least width by
  `minmax(0, 1fr)`, and leaving record 25 as it is.
