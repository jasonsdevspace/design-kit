# 25. A row of fields sizes each field by a length, never by its content

**Status:** accepted, amended in 0.9.19

## Context

A page that set fields side by side, such as a stepper's field beside a player's name, wrote a flex
row of its own, and a row that could not wrap squeezed the text field at a large text size until its
label broke inside a word. The kit adds `dk-fields`, a row that wraps, so the question is how the
row sizes each field. Option A below sizes a stepper's field from its stepper, with
`flex: 0 1 auto`, while each text field starts from 7rem. A field sized by its content has four
faults, each of which needs a rule of its own:

- A long label or a range error shown widens the stepper's field, and pushes the text field beside
  it onto the next line, so a rule has to contain the field's words.
- Without `:has()`, as in Firefox 120, the stepper's field takes a text field's basis, and its raise
  button runs past the field into the one beside it, so a fallback has to give every field in the
  row a least width from its parts.
- That fallback reaches into a field's own parts, which the rules of a field, a stepper and a choice
  field already own, and changes what those rules draw, shrinking a legend to nothing and keeping an
  inline stepper from narrowing its buttons.
- An inline stepper and a set of choices need rules of their own to keep their layout in a row
  their content sizes.

Each of those rules has to be measured in three engines, with and without `:has()`, against every
kind of field, and each one opens a case the next has to mend.

## Research

- **Fields share a line only when they form one answer.** Baymard finds multicolumn forms misread
  and fields skipped, and allows two or three inputs on one line where they form one entity, a date,
  a name or a city, state and ZIP code, with the rest of the form in one column. Nielsen Norman
  Group gives city, state and ZIP code as the fields that may share a row, and asks for fields about
  as wide as the answer expected.
- **Systems size a field by a length set for it.** GOV.UK's date input sets its day and month at a
  width of two characters and its year at four, and its text input offers fixed widths for an answer
  of known length and fluid widths as a share of the column. Carbon's forms pattern allows two or
  three inputs on one line where they belong together, and sizes fields by the expected length of
  the answer on its grid.

## Options

**A. A flex row sized by content, with its rules.** A stepper's field takes its stepper's width, its
words contained, with a fallback for browsers without `:has()` and exceptions for an inline stepper
and choices. Rejected, for the faults above: the rules reach a field's parts, and each one needs the
next.

**B. A grid of equal tracks.** Each field takes a track of `repeat(auto-fit, minmax(7rem, 1fr))`.
Rejected, since a track sets its own least width rather than the field's. At 320 wide two tracks of
7rem ran a stepper 19 pixels past its track, and a track of 10rem, which cannot narrow, ran past the
row at 320 wide and twice the text size.

**C. A container query.** The row stacks its fields below a width it queries. Rejected, since a
container query cannot read a custom property for its threshold, so a page could not move it as
`--dk-stepper-digits` makes a stepper wider.

**D. Fixed widths.** Each field takes a width of its own, as GOV.UK's fixed inputs do. Rejected for
the row, since fields of fixed widths leave its end ragged, where the fields around the row end at
the measure.

**E. No row.** The reference keeps the recipe a page copies. Rejected, since every page would copy
it, and each copy would size a stepper's field by its content and meet the faults above on its own.

**F. Every field starts from one length and shares the rest.** Each field in the row takes
`flex: 1 1 var(--dk-fields-least, 10rem)`, and nothing in a field sets its width.

## Decision

Option F. The row wraps, with a gap of `--dk-space-4` both ways and its fields lined up along their
foot. A row written straight in what holds a column of pieces, a panel, a dialog or a stack among
them, stands its lines that column's step apart, `--dk-flow-step`, so a wrapped field sits as far
below as a field under another there too. Every field starts from `--dk-fields-least`, 10rem until a
page sets it, a stepper's width rounded up, so a field in the row is never narrower than a stepper
of two figures needs, and that length does not rest on `:has()`, though the least width of a field
with a button, below, does. An inline stepper and a choice field take a line of their own by a basis
of the whole line. The row holds to `--dk-field-measure` as a field does, and a field in it narrows
by the same property, so width by the expected answer, a ZIP code's for one, needs no new property.
A rule for what the row holds sets only how a field flexes, from a length, and never reaches a
field's own parts, but for the control and the button of a field that holds both, as below.

A field with a button beside its control has a least width too, 16.5rem or the whole row where that
is less, so it takes a line of its own before its button moves under its control. That had lifted
the control above its neighbors, since the row lines its fields up along their foot. The least width
is a length and never the size of the button's words, so words that change or are translated move no
field beside them. It is a least width rather than a longer length to start from, since a longer
start also shifts how spare room is shared, and took a plain field beside a button from 264 to 196
pixels at 1280 wide.

Inside the field the control starts from 8rem and stands at the foot of its line, and the button
starts from 6rem, never wider than its words, so its words wrap before it drops. A word longer than
the button breaks inside it, in a button written with no label span too, since beside its control
the button is narrower than on a line of its own. With the gap that comes to 14.5rem, 2rem under the
least width. A least width that was the exact sum of its parts dropped the button in Firefox at a
root size of 20.8 pixels, where the parts round to a hair more than the field. Every length is
counted in steps of `--dk-space-8`, so they fit together in a widget that writes its steps again in
em, as [record 50](0050-a-widget-measures-in-rem-as-its-host-page-sets-it.md) has it. A short
field's control is capped at its measure, a select's included. A select that is not short keeps the
width of its widest option, so a long one still moves its button under it.

A date, a month, a week, a time and a date with a time are left out of these rules, and draw as they
did before them. Each browser draws those fields at a width of its own, so no one length holds them
all. Lengths of their own, 10rem of control for a date and 16.5rem for a month or a date with a
time, were turned down, since they moved fields that fit today onto lines of their own. The
reference advises giving one with a button a line of its own.

A field that never wraps, with a container query for when it is too narrow, was turned down as well,
since it cuts a control that cannot push its button down.

## Consequences

- Two fields share a line where the row is at least 21rem wide, two lengths and the gap, which in a
  page's column is a screen from 368 pixels, and a narrower row or a larger text size stacks them. A
  page that wants them side by side on a screen 360 pixels wide sets `--dk-fields-least` to 9.75rem,
  still as wide as a stepper of two figures.
- A stepper's field shares the line equally with a text field, wider than its stepper, rather than
  taking only its stepper's width and leaving the rest to the text field.
- A row of choices takes a line of its own, as a column of them does, rather than sharing one.
- A stepper of more figures, by `--dk-stepper-digits`, asks a page to set `--dk-fields-least` wider,
  10.5rem for three. Left at 10rem, a stepper of three figures keeps its field as wide as itself, so
  the pair stacks on a screen up to 374 pixels wide and stands at unequal widths up to 381. Without
  `:has()`, as in Firefox 120, the floor when this was written, it runs up to 7 pixels past its
  field into the gap on a screen 368 to 381 pixels wide.
- A tall stepper, 191 pixels wide with its buttons at the larger target, asks for 12rem, and a tall
  one of three figures, 209 pixels wide, for 13.25rem, which hold each at its full size. Left at
  10rem, a tall stepper keeps its field as wide as its least, its buttons narrowed toward the target
  but never under it, from a screen 375 pixels wide for two figures and 392 for three. Without
  `:has()` a tall stepper of two figures runs up to 7 pixels past its field into the gap on a screen
  368 to 381 pixels wide, and one of three up to 25 pixels on a screen 368 to 417 pixels wide, over
  the field beside it up to 385. Every browser at the floor in 0.9.9 reads `:has()`.
- A field's own rules, a stepper's least width and a long word breaking inside a field's column
  among them, hold in the row as they do outside it.
- A plain field beside a short one with a button narrows from 400 to 264 pixels at 1280 wide, since
  the 2 fields and the button do not fit otherwise. Beside any other field with a button it keeps
  the 264 it had.
- 2 fields with a button share a line from 34rem, and one with a button and a plain field from
  27.5rem, so 2 with a short label, such as "Search", stand one above the other in a row from 31 to
  34rem wide, where both fit beside their buttons.
- A date, a month, a week or a time can still drop its button in a row and stand above the controls
  beside it, as can a select whose widest option does not fit beside its button.
- A short select cuts an option wider than its measure or than the room its button leaves. With a
  measure of `none`, an option that fits the field alone was whole over its button and can be cut
  beside it.
- 3 fields, one with a button, need 38.5rem, more than the measure, so they take 2 lines.
- A field with a measure of its own under its least width, without the short class, grows to that
  least width where it has a button.
- The control of a field that is not short can be narrower beside its button than over it, 135
  pixels beside "Place an order" at 1280 wide, where it had 264.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/fields.spec.tsx`, in Chromium, WebKit and Firefox, finds a stepper's field and a text field
  at equal widths a step apart with their controls level at 390 and 1280 wide, and each on its own
  line at 320 wide and at twice the text size, every label on one line, every part inside its field
  and no sideways scroll. It finds a stepper no wider than 10rem at either size, the same boxes
  drawn with the sheet's `:has()` rules taken out, neither field moved by a range error or a long
  label, a long address breaking inside its field, an inline stepper and choices each on a line of
  their own, two text fields sharing a line only where twice the length and the gap fit, three at
  1280, both controls level beside a hint, and a row in a plain form a step from the fields around
  it, ending at their edge, with a field in it narrowed by `--dk-field-measure`. It finds a tall
  stepper at 12rem, a tall one of three figures at 13.25rem and one of three at 10.5rem each inside
  its field with its buttons at full size, beside a text field where the row is wide enough, with
  and without `:has()`. In a row left at 10rem it finds a tall stepper of two figures and of three
  inside its field at 375, 392 and 1280 wide, its buttons the target wide or more and as tall as the
  same stepper's drawn alone. With the `:has()` rules taken out it measures how far each wider
  stepper runs past its field at 368, 381, 385 and 417 wide, holds it to the figures above, and
  finds none a pixel past each end they give, at 382 and 418. Under wider text spacing it finds the
  row's labels, values and fields whole at 320 and 390 wide.
- `src/fields.test.ts` searches the sheets for every place a row of fields is named, in a selector,
  a list, a nested rule or an at-rule, and holds the rules found to a list written in the test, each
  whole: the row's own rule, its lines' step in a column, the two rules for what it holds directly,
  the measure, a plain form's step and the rules for a field with a button. A rule that names the
  row and is not on the list fails, with a message that sends its author here first, as does a
  listed rule that changes. The two rules for what the row holds directly are held to how a field
  flexes, from a basis that is a length. The rules for a field with a button set a least width
  alone, written as `min(100%, <length>)` with no content size in it, the length in rem or in steps
  of the space tokens, and the rules that reach inside a field name only its control and its button.
  The least width comes to more than the control's start, the gap and the button's start.
- `e2e/field-measure.spec.tsx`, in Chromium, WebKit and Firefox, finds a button beside every text,
  value and select control in a row at 390 and 1280 wide, each control level with the others, on a
  line of its own at 390, whatever the length of its label, and a select at its option's width with
  its button under it. It finds a plain field and one with "Search" at equal widths, and 2 with
  "Search" on one line, at 1280, a short select held to the measure a page sets with its button
  beside it, and no field moved by a button's words, a hint or an error. It finds the button beside
  its control at a root size of 20.8 pixels, in a widget that writes its steps in em and on a page
  that sets a longer step. It finds a date, a month, a week, a time and a date with a time drawn the
  same with the row's rules for a button taken out of the sheet. It finds a long word inside a
  button written with no label span, at 320, 390 and 1280 wide and at twice the text size. It finds
  every part inside its field, and each target a field's height or more, at 320 and 1280 wide, right
  to left, under wider text spacing and at 320 with twice the text size.

## Amendments

- 0.9.19: for a field with a text, value or select control and a button beside it, which has one
  least width in a row, with room to spare over the lengths its control and its button start from. A
  row gave every field the same length and never counted the button, so the button moved under its
  control and left the controls unlevel. A date and a time are left out, since each browser sets
  their width.

## Sources

- Baymard Institute, [Form Field Usability: Avoid Extensive Multicolumn Layouts](https://baymard.com/research-articles/avoid-multi-column-forms),
  read 2026-11-23.
- Nielsen Norman Group, [Website Forms Usability: Top 10 Recommendations](https://www.nngroup.com/articles/web-form-design/),
  read 2026-11-23.
- GOV.UK Design System, [date input](https://design-system.service.gov.uk/components/date-input/)
  and [text input](https://design-system.service.gov.uk/components/text-input/), read 2026-11-23.
- Carbon Design System, [forms pattern](https://www.carbondesignsystem.com/building-blocks/core/patterns/forms),
  read 2026-11-23.
