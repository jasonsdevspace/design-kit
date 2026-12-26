# 2. The kit's rules sit in dk layers, with a prefix and no weight

**Status:** accepted, amended in 0.9.22

## Context

The kit loads beside styles a demo already has. Those styles came first and use plain names, such
as `--bg` and `--accent` in both ShelfLens and inventory-reservations, and the portfolio's own
styles sit in layers of their own, `@layer base` and `@layer utilities`. The kit must take none of
a page's names, and a page's own rule must win over the kit's without the page having to outweigh
it.

## Options

**A. Unprefixed names.** The tokens as `--bg` and `--accent`, and the base as plain element
selectors. Rejected, since the names are the ones the demos already use, so loading the kit would
change what a demo's own rules draw, and a plain selector of the kit's ties with a page's and wins
whenever its sheet loads later.

**B. A prefix and `:where()` alone.** Every name prefixed, and every selector inside `:where()`, so
each rule weighs nothing, with no layer. Rejected, since a rule outside any layer wins over every
layered rule whatever its weight, so the portfolio's `@layer base` would lose to the kit's
unlayered rules.

**C. A prefix, dk layers, and `:where()` inside them.** Every name prefixed, every rule in a layer
of the kit's, and every selector but the kit's own classes one `:where()`, followed at most by a
focus pseudo-class, by a pseudo-element in the base, or in the components by a number field's spin
buttons or a dialog's `::backdrop` or a progress bar's track and fill, or a mark a component draws
in its `::after` or `::before`.

## Decision

Option C. The tokens open with `@layer dk.tokens, dk.base, dk.components;`, which fixes the order of
the kit's layers inside one `dk` layer, and each sheet fills only the layer it is named for. Every
custom property starts with `--dk-`, or with `--_dk-` where it is a value the kit works out for
itself and no page reads, and every class with `.dk-`. Inside the layers, every selector in a
sheet's source is one of the kit's own classes or one `:where()`, followed at most by a focus
pseudo-class. The build opens that `:where()` in the sheets it ships, one for each part of the
selector, with the same matches and the same weight, as [record
58](0058-the-build-opens-the-sheets-selectors.md) has it. A rule in the base that has to reach every
part of a page follows its `:where()` with each pseudo-element it means instead, such as
`:where(*)::before` beside `:where(*)`, since a pseudo-element inside a `:where()` matches nothing.
A component may follow its `:where()` with `::-webkit-inner-spin-button` or
`::-webkit-outer-spin-button`, a number field's own spin buttons, which the stepper takes away, with
`::backdrop`, the scrim behind a dialog, or with a progress bar's track and fill, which each engine
names apart. Each is a part of a browser's own element that only a pseudo-element reaches.

Every pseudo-element allowed until 0.9.4 is such a part. The one exception is a mark a component
draws of its own state, which bends that rule. A component may draw such a mark in its own `::after`
or `::before` only where three things hold:

- The mark holds no words, with `content: ''`, so no name changes.
- It takes no place in the row, being absolutely placed, so the piece keeps its size.
- No element of the kit's markup could carry it without a page writing one more by hand.

Such marks are a busy button's dots of work, the focus ring of a quiet Close that ends a row and the
press area of a link that covers a card, each in its `::after`, and the slash between two items of
a breadcrumb in its `::before`. Two more hold a character with an empty alternative, so no name
changes either: the strut of a choice that marks its words, a space of no width in its `::before`,
and the ellipsis of a gap in a row of page numbers, in its `::before`. A choice's grid also places
its `::after`, for a mark a page draws after its words. Each selector that draws one is named in the
scope test, and no other pseudo-element follows a component's `:where()`. So only the kit's
classes, the focus rules and those pseudo-elements carry any weight, and that weight counts for
nothing against a page's own rule outside a layer.

## Consequences

- A page's own rule outside a layer wins over the kit's however little it weighs and wherever its
  sheet loads, so a plain `body` or `h2` of a demo's needs nothing added.
- A page with layers of its own has a load order to get right. A layer takes its place in the order
  where its name first appears, so a page whose layers load before the kit's sheets, without naming
  `dk`, has put them first, and the kit's rules then win over its own. `@layer dk, page;` puts the
  page's layer over the kit's when it is written before any rule of the page's layer, and the
  README says so.
- The cut to motion for a visitor who asks for less is held with `!important`, since it is the
  visitor's choice. Important declarations run the layer order in reverse, so the kit's wins over a
  page's important rule in a sheet, outside a layer and in a layer after `dk`. An important
  declaration in a `style` attribute still wins over it, as does an important rule in a layer the
  page orders before `dk`.
- A kit element a page marks `hidden`, and anything marked `hidden` inside one, is hidden with
  `!important` too, last in the components layer, since the browser's own rule for `hidden` loses
  to any display rule, the kit's or the page's. Hidden is a state that is on or off, so a page
  shows the element by taking the attribute away, not by outweighing the rule. A kit element is one
  with a class that starts with `dk-`, and `hidden="until-found"` is left to the browser. As with
  the cut to motion, an important rule in a `style` attribute or in a layer the page orders before
  `dk` still wins.
- Two hidden buttons keep their room out of sight, a copy button marked `data-waits` while it waits
  for its script, and a stepper's while the other is shown. Their rules are held with `!important`
  in the base layer. Of two important rules the one in the earlier layer wins, so they win over the
  rule for `hidden` in the components layer, and over a reset's in a layer the page orders after
  `dk`. In 0.9.22 a theme switch marked `data-waits` keeps its room the same way, by a rule beside
  the copy button's.
- On paper two classes hide their piece with `!important`, `dk-only-dark`, since paper is light,
  and `dk-hidden-in-print`, which a page sets to leave a piece off paper. Each has one job, to hide,
  and a page often gives the same piece a display of its own for its layout, such as a grid or a
  flex, which as a normal declaration outside a layer would win over the kit's and bring the piece
  back on paper. An important declaration in a layer wins over a page's normal one and over its
  important one outside a layer, so the piece stays off paper. `dk-hidden-in-print` does nothing
  on screen.
- The focus rules follow their `:where()` with `:focus-visible` or `:focus`, so they carry a
  pseudo-class's weight, as the scope test allows. They still lose to a page's rule outside a
  layer.
- The visually hidden class carries a class's weight, since a page names it on purpose. It still
  loses to a page's rule outside a layer.
- A busy button's dots are drawn in its own `::after`, so a page that writes a busy button's markup
  by hand needs no extra element. That `::after` is the kit's, so a page draws nothing of its own
  there while the button is busy. A page's own rule for a button's `::after` outside a layer wins
  over the dots, and picks up the properties the dots set that it does not set itself, which the
  reference names.
- A busy button is placed relative, as the dots are placed against it, so an element a page places
  absolutely inside it sits against the button while it is busy.
- The border box reaches a page's `::before` and `::after` too, so one that sets a width or height
  beside padding or a border draws that size including them, as every element does.
- A page with a reset in a layer of its own, as a framework's base is, has it win over the kit's
  components wherever its layer comes after `dk`. Such a page imports the components sheet into a
  layer after the reset's, which keeps the sheet's rules in the kit's layer nested there, and the
  reference shows the order.

## How it is tested

The paths are in `packages/design-kit`.

- `src/scope.test.ts` reads each sheet's source and holds the layer order to the first statement of
  the tokens and nowhere else, every block to the layer its sheet is named for, every selector to
  the kit's own class or one `:where()` followed at most by a focus pseudo-class, or in the base by
  a pseudo-element, or in the components by a number field's spin buttons or a dialog's `::backdrop`
  or a progress bar's track and fill, or a mark named below, with no pseudo-element inside a
  `:where()`, and custom properties to the tokens. It finds each mark named as drawn in a
  component's `::after` or `::before` in the components sheet, holding `content: ''` and
  `position: absolute` wherever it is drawn, and setting only its colors and its wait in forced
  colors. It holds the strut's rule and the gap's rule whole, and the choice's placed `::after` to
  its one selector.
- `e2e/busy.spec.tsx` finds a busy button's dots in Chromium, WebKit and Firefox, with the button's
  name unchanged and neither its box nor its neighbor's changed by them.
- `src/tokens.test.ts` holds every custom property to the `--dk-` prefix, or `--_dk-` for the kit's
  own working values.
- `e2e/sheets.spec.ts` loads the kit in Chromium beside a page's own rules, before and after its
  sheets, and finds a plain rule and a weightless one of the page's winning, a page's layer winning
  when the kit loads first or when the page names `dk` first, the kit winning when the page names
  `dk` last or not at all, and a page's important transition cut short for a visitor who asks for
  less motion, outside a layer and in a layer after the kit's. It finds a page's `::before` and
  `::after` drawn in the border box, their motion and a dialog's `::backdrop` cut short from a plain
  rule and from an important one in either place, and a view transition's group cut short too. It
  serves the sheets to a page whose reset sits in a layer after the kit's and finds a button's edge
  cleared, then drawn again once the components sheet is imported into a layer after the reset's. In
  that order it finds both buttons' room kept beside a reset's important rule for `hidden`, and a
  marked theme switch's. It hides a button, a callout, a field, a row, a theme switch, a copy
  button, a stepper's and a toast's buttons, a tab's item and a tab bar's link marked `hidden`,
  under the page's own display rules outside a layer, and leaves one marked `hidden="until-found"`
  drawn, and a page's own class that only holds `dk-` to the page.
- `e2e/bands.spec.ts` prints a piece marked `dk-hidden-in-print` that a page's own rule outside a
  layer sets to `display: grid`, and finds it gone on paper and shown on screen.

## Amendments

- 0.6.0: to hide a kit element a page marks `hidden` with `!important`, and to let a component
  follow its `:where()` with a number field's spin buttons or a dialog's `::backdrop`.
- 0.8.7: to let a value the kit works out for itself start with `--_dk-`, as record 16 has it.
- 0.9.0: to let a component reach a progress bar's track and fill, `::-webkit-progress-bar`,
  `::-webkit-progress-value` and `::-moz-progress-bar`, which each engine names apart.
- 0.9.4: to let a busy button draw the dots that show it at work in its `::after`.
- 0.9.16: to name the two classes hidden on paper with `!important`.
- 0.9.17: to hold the room two hidden buttons keep in the base layer, with `!important`.
- 0.9.19: to hold the form of a selector in the source, since the build ships it opened, as record
  58 has it.
- 0.9.22: to hold the room a theme switch marked `data-waits` keeps in the base layer too, with
  `!important`.
