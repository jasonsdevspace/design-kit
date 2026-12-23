# 57. A site chooses whether its header folds on a phone

**Status:** accepted

## Context

A site header lays its pages out as pills, which on a phone wrap onto as many lines as they need.
The reference's header with its tools and design-kit.dev's 6 pages is 221 pixels tall at 320, 360
and 390 wide, about a quarter of a phone's screen before any of the page. Since [#1219] design-kit
puts the pages behind a button under 20rem, a phone with the text set larger, and kept them in view
at the usual size, since a header with 3 short pages fits them on one line at most phone widths.

Hiding pages has a cost. In Nielsen Norman Group's study, people on phones used a hidden menu in 57%
of cases, against 86% where some links stayed in view. So a header should fold only where the pages
in view cost a visitor more than the press that opens them, and that depends on how many pages a
site has and how long their names are.

## Options

**A. A class the site adds.** Chosen.

**B. A new width for every header.** Rejected. It hides 3 pages that fit on one line, to save little
or nothing, on every site that takes the release.

**C. A count of the links, by `:has()`.** Rejected. A count is not a width, so it folds 5 short
words that fit and misses 3 long ones.

**D. A width measured in script.** Rejected. It changes the header's height after the page is first
drawn, and a page with no script never folds.

**E. A line of links that scrolls sideways.** Rejected. It hides the last 2 of the 6 pages at 390,
shows no sign of them at 320 and is almost twice as tall as the button's row at 390.

A media query cannot read a class, so the rules for the button and its list are written at 20rem for
every header and at 40rem for the class. A container style query, reading a property the class sets,
would write them once, but needs browsers newer than design-kit supports.

## Decision

Option A. `dk-site-header-fold`, beside `dk-site-header`, puts the pages behind their button on a
screen under 40rem, where the header's tools already change. The markup, the button, the list and
`attachSitePages` are those the header has under 20rem, so the class asks nothing new of a page that
follows the reference. While it folds, the header's gap across is `--dk-space-3` rather than
`--dk-space-5`, which is what fits design-kit.dev's brand, the switch and a button worded Menu on
one row at 360 and 375 wide.

The rule that draws the list in the header from 20rem leaves the class out, or an open list would
draw inside the header between the 2 widths. The open list's own rule has no width. With no script a
phone turned with the list open hides the button and leaves the list open, so the list keeps its
ground, its column and its place inside the screen until it closes, and only then draws in the
header. The rules that draw it in place leave an open list out for the same reason.

The class folds the header on a screen alone. Letter with an inch on each side is 624 pixels wide,
under 40rem, and a site that shows its header's pages on paper, with a print rule of its own, would
otherwise print the button and no pages.

The theme switch stays out of the list, since it is a setting and not a page and opens a list of its
own.

## Consequences

- A header without the class draws as it did, but for a list left open with no script as a phone
  turns past 20rem, which drew see-through over the page and now keeps its ground.
- With no script a list left open through a turn lies at the top of the screen, over the header,
  since its button is gone. Escape or a tap outside closes it.
- The reference's header with its tools and 6 pages is 117 pixels tall at 320 and 360 and 61 at 390
  and 430, where it was 221, 221, 221 and 169. With design-kit.dev's shorter brand and a button
  worded Menu it is 61 at 360 too.
- A visitor on a phone presses once more to reach another page, and the current page is marked only
  in the open list. The reference asks each page of a site that adds the class to name itself in its
  main heading.
- In a browser without anchor positioning the list opens at the top of the screen, over the brand,
  at the usual text size too. Every page stays in reach.
- A site that adds the class to a header whose list is a popover with no button puts its pages out
  of reach under 40rem, as that markup does under 20rem without the class, and the reference says
  what the class needs.
- `components.css` grows by 67 bytes, to 15,482 measured by size-limit, and no script changes.

## How it is tested

`site-header-fold.spec.tsx`, in Chromium, WebKit and Firefox, holds the button and the pages at each
side of 40rem, a header without the class folding only under 20rem, the open list inside the screen
with each page a thumb tall, the current one marked and the list scrolling in itself on a short
screen, right to left, the wider spacing and the audit in both themes. It holds Escape, a tap
outside and a second press closing the list with script off, and one list open at a time of the
theme switch's and the pages'. In Chromium it holds the list at twice the text size. With script off
it also holds a list left open as a phone turns, with the class and without, in a dark part too.

The checks a header has under 20rem run again with the class at widths where it alone folds the
header, as cases of the same tests, in `chrome.spec.tsx`, `attach.spec.tsx`, `print.spec.tsx`,
`dark-part.spec.tsx` and `shadow.spec.ts`, a turn that `attachSitePages` closes the list on among
them. `print.spec.tsx` also holds the pages of a header that folds printing as they do without the
class, at 624 wide, where the site shows its nav on paper. `site-header-pinned.spec.ts` holds a
pinned header that folds, with its button on the brand's row and on a row under it.

[#1219]: https://github.com/jasonsdevspace/design-kit/issues/1219
