# 58. The sheets ship whole, and the build opens their selectors

**Status:** accepted, amended in 0.9.21

## Context

A page that links design-kit's sheets pays for every rule in them as it draws, whether or not it has
the piece a rule is for. A browser passes over most rules without trying them, by the last part of a
rule's selector and by the classes around the element. The form [record
2](0002-rules-sit-in-dk-layers.md) asks for, each selector inside one `:where()`, hides both from
it. Chromium and WebKit try a list, `:where(.a, .b)`, on every element, and Chromium finds no
`.hero` around an element to check first in `:where(.hero > *)`.

On ShelfLens's page for a visitor's own products, in Chromium with the processor slowed 4 times as
Lighthouse slows a phone, the time from the search box showing to the results drawn was 98.8 ms at
the median, and 63.1 ms of it went on styles. That cost grows with each piece design-kit adds. The
bar for a change, set before it was tried, was 10 ms off that time ([#1463]).

## Options

**A. The build opens each selector.** Chosen.

**B. A sheet for each piece, or for each group of pieces.** Rejected. More than a quarter of the
rules in `components.css` name pieces from two groups or more, so a split would save little, make
the order a page imports the sheets in a promise, and leave a piece unstyled with no warning where a
sheet is forgotten.

**C. A step in an app's build that cuts the sheets to the classes it uses.** Rejected. It does
nothing for a page with no build, and it can drop a class that arrives at run time.

**D. The source written in the opened form.** Rejected. One `:where()` round a whole selector is
easy to read and to check, and a rule in the opened form repeats `:where()` for each of its parts.

**E. The lists split and the chains left whole.** Rejected. It was tried first and gained little.

## Decision

Option A. The three sheets ship whole, and `scripts/sheets.mjs` rewrites the selectors of `base.css`
and `components.css` as it writes them into the package:

- A list inside one `:where()` becomes a list of selectors, so `:where(.a, .b)` ships as
  `:where(.a), :where(.b)`.
- Each part of a chain takes a `:where()` of its own, so `:where(.a > .b)` ships as
  `:where(.a) > :where(.b)`. Where the first part is an `:is()` that holds one chain, with more
  after it such as a `:not()`, that chain is opened the same way.
- What follows the `:where()`, a focus pseudo-class or a pseudo-element, stays on the end of each.
- A `*` stays bare, so `:where(*)::selection` ships as `*::selection`. In the first form Chromium
  styled nearly every element twice.

The build also takes out the spaces beside a comma and a combinator in a selector, beside a comma in
a value, and just inside the parentheses of both, which the forms above keep to be read. A space
between an element and what is inside it stays, and so do those around a plus or a minus in a sum.

Each part still weighs nothing, and one a browser does not know still matches nothing and takes no
other selector with it. A list that is one part of a chain stays in one `:where()`, with any chain
inside it. In the last part it is still tried on every element, and splitting those lists as well
would take `components.css` past its limit.

After a change, a browser finds the elements to style again by the last part of each selector. A
last part that only counts its neighbors, or looks ahead to one, could be any element, so the
browser tries the whole page against it, and WebKit counts each element's neighbors before it checks
the parent. So the source names the parent again in such a part, as in
`.dk-app-body > :where(.dk-app-body > *):nth-last-child(1 of ...)`, and the build ships it as it is
written. It has to be the source that writes it, since a form the build keeps closed would be an
exception of its own, which is a reason below to take all this out. Where the parent is a list with
a count in it, a shorter one that holds every such parent does, as in
`:where(:is(.dk-page, .dk-explainer) > *)`. A count on a class or element, such as a table's cell,
needs nothing more. Repeating the parent in these few rules takes on a small part of what option D
was turned down for.

`tokens.css` keeps its selectors and its spaces. Apps and tests read it as text, and it has almost
nothing to gain.

A browser reads the parent of a nested rule as one `:is()`, so opening a chain there would change
what it matches. The sheets hold no rule inside another and no `&`, and the build stops on either.

**What takes it out again.** The benchmark showing under 10 ms saved in Chromium slowed 4 times with
no gain left in WebKit, or a new form of selector that needs an exception of its own.

## Consequences

- The results on that page draw 39.5 ms sooner at the median in Chromium slowed 4 times, 59.3 ms
  against 98.8. In WebKit they take 29 ms against 37, not slowed, and Firefox shows no difference to
  measure. The gain comes once, as a page of many elements is styled, and not on each press or key.
  A slow first visit to the store's front page is no faster and no slower. A page changes nothing to
  have it.
- Naming the parent again in a last part that counts, with the list's new entry in [record
  32](0032-a-step-between-neighbors-passes-over-one-piece-out-of-sight.md), takes an arrow key in a
  row of tabs from 204 ms to 23 in WebKit on a page of about 2,000 elements, and from 9 to 4 on one
  of about 260. In Chromium it takes 8.5 ms against 9.9 on the longer page and the same on the
  shorter. `components.css` grows by 66 bytes for it.
- Measured by size-limit, `components.css` grows by 344 bytes, to 16,038 with 346 to spare, and
  `base.css` by 52, to 1,438 with 98. No limit moves.
- A site whose build minifies its CSS sends the growth too. design-kit.dev's sheets grew by 407
  bytes a page, gzipped, which would have taken it over its own two budgets for them. It dropped
  rules that changed nothing when it pinned 0.9.19-rc.0, and stays within both.
- A selector copied from a browser's tools reads differently from the source, so a search for it in
  the source finds nothing. The README and the reference say so, and a class name still finds the
  rule in both.
- Code that looks for a whole selector in the text of a shipped `base.css` or `components.css` has
  to look for its new form, or read the sheet with a CSS parser, as the reference already advises.
- A selector that is wrong only as it ships is a mistake the source cannot show, so the browser
  tests draw the sheets as they ship.

## How it is tested

The paths are in `packages/design-kit`.

- `smoke/sheets.test.ts` puts the source's selectors back into each shipped sheet by their place and
  finds every other character as the source has it, and the same output from Lightning CSS, but for
  a space after a comma, with the browser floor and without. It then holds each shipped selector to
  its source's, as shipped and minified both ways: each reduced to the plain chains it stands for
  beside what gives it weight, by Lightning CSS's parser and not the build's own. It finds the build
  stopped by a nested rule and by an `&`, no spare space left in either opened sheet, and every
  space in a string kept. It also reads the last part of each shipped selector, and fails one that
  counts neighbors, or looks ahead to one, and names no class or element outside its `:nth-child()`,
  `:has()` and `:not()`. The source once named the container of a corner Close in such a part and
  the build took the name out, which no test saw.
- `smoke/open-selectors.test.ts` makes selectors and small trees at random from one seed, and finds
  each selector matching the same elements once opened, at the same weight.
- `e2e/shipped.spec.ts` draws every example of the reference with the source's sheets and then the
  shipped ones, and finds every computed property the same, `::before` and `::after` included, at
  rest, in forced colors and with each control hovered and focused, in Chromium, WebKit and Firefox.
- Every other browser test draws the sheets as the build writes them, through `e2e/page.ts`.
- `npm run bench:sheets` times a restyle of every example with each form, and [its
  record](../benchmarks/sheets.md) holds the figures. No check in CI holds a time.

## Amendments

- 0.9.19: accepted.
- 0.9.21: for the spaces the build takes out of the selectors and values of `base.css` and
  `components.css`, and for a last part that counts neighbors or looks ahead to one, which names its
  parent again in the source, for [#1639].

[#1639]: https://github.com/jasonsdevspace/design-kit/issues/1639
[#1463]: https://github.com/jasonsdevspace/design-kit/issues/1463
