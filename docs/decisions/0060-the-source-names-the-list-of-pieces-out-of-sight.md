# 60. The source names the list of pieces out of sight, and the build fills it in

**Status:** accepted

## Context

A rule that steps between neighbors passes over a piece out of sight, by the list [record
32](0032-a-step-between-neighbors-passes-over-one-piece-out-of-sight.md) sets. Each such rule wrote
the whole list out, more than half of them more than once, so most of its text was the list and the
part that differs from the next rule was hard to find. A change to one entry also edited every copy.
A test held the copies alike, so none was wrong.

## Options

**A. A name in the source, filled in as plain text by the build.** Chosen.

**B. The copies left as they were.** Rejected. It is safe, and a rule copied from the source works
in a page as it stands. But each rule stays mostly list, and each change to the list edits every
copy for a reviewer to read.

**C. A script that rewrites each copy in the source from the one list.** Rejected. It saves the
typing and leaves the rules as long, with every change to the list as large to review.

**D. The custom selectors plugin for PostCSS.** Rejected. It writes the list inside an `:is()`, so
the shipped sheets would change, and it adds a package for what a few lines do.

**E. Nesting, or one `:is()` around the rules.** Rejected. The list sits inside a `:not()` at a
different place in each rule, so neither can take it out, and [record
58](0058-the-build-opens-the-sheets-selectors.md) stops the build on a nested rule.

**F. Another form for the name.** Rejected. An unfilled class such as `.out-of-sight` is a valid
selector that matches nothing, so `:not(.out-of-sight)` would match every piece. A plain
`:out-of-sight` could one day be CSS's own, and Stylelint flags it. A template mark such as
`{{out-of-sight}}` is not a selector, so editors and linters stop on it.

## Decision

Option A. A source sheet writes `:--out-of-sight` wherever it means the list, alone in a `:not()` or
an `:is()` or beside other entries. `src/out-of-sight.ts` holds the one copy, which the table's
script reads too. `scripts/source-sheets.mjs` puts its text in place of the name, and the build, the
tests and the benchmark read a source sheet through it. It stops on any other name that starts with
`:--`, and gives its sheet and line.

`:--name` is the spelling of a custom selector in the [CSS Extensions
draft](https://drafts.csswg.org/css-extensions/#custom-selectors). The draft may change and no
browser is known to ship it. design-kit takes the spelling alone, since the tools that read CSS
accept it and CSS keeps names with two leading dashes for authors. The sheets never declare it with
`@custom-selector`.

Two lists in the rule for a hero of words alone stay written out. They leave a link hidden until
focused out whether it has focus or not, so they are another list. The two copies in
`src/fields.test.ts` stay written out too, so that test fails if the one in the module is wrong.

## Consequences

- A rule in the source is short enough to compare with the one beside it.
- The built files do not change by a byte, and neither does what a page or an app reads.
- A change to the list is one line in one module, with the two lists of the hero's rule and the two
  copies in `src/fields.test.ts` changed by hand.
- A rule copied from the source into a page loses each selector that holds the name and keeps the
  rest, with no error, until the list is put in. Each such name sits inside a `:where()`, whose list
  drops a selector a browser does not know. The headers of the two sheets, the README and the
  reference say so.
- A search of the source for one entry, such as `.dk-callout[data-empty]`, no longer finds the rules
  that pass over it.
- A test that reads a source sheet from the disk sees the name and can pass without reading the
  rules a page gets, so each one reads through `scripts/source-sheets.mjs`. Two tests read the disk
  themselves, `smoke/sheets.test.ts` to check that module and `src/scope.test.ts` to find a list
  written out by hand.
- The unit tests in `src` import that module, which is JavaScript, so the root's TypeScript settings
  now take JavaScript. The root's type check reads a JavaScript file imported from `src` by the
  types it can infer, where it used to stop on one with none. The package's build turns the setting
  off, so it still stops on such a file and never ships it. The module imports the list from a
  TypeScript file by its full name, as Node needs, so the settings for `scripts` and `smoke` allow
  that too.

## How it is tested

The paths are in `packages/design-kit`.

- `smoke/sheets.test.ts` finds no name left in a shipped sheet, and finds the build's reader stopped
  by a name it does not know, with the sheet and the line. It holds each shipped sheet to its source
  with the list put in by the test itself, so a mistake in the build's reader is not made on both
  sides.
- `src/scope.test.ts` reads the source as it is written and fails a rule that writes the list out,
  with its sheet and selector. Over the filled sheets it still holds every list of pieces out of
  sight to one spelling, so a list with an entry missing, or a name misspelled without its `:--`,
  fails there.
- `e2e/out-of-sight.spec.ts` holds what the list means, over the shipped sheets.
