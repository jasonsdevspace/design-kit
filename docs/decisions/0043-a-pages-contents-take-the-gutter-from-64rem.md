# 43. A page's contents take the gutter from 64rem

**Status:** accepted

## Context

Record 42's list moves from the page's flow to a gutter beside the column at one width, the
contents' line. The gutter takes the band's inset, 12rem and `--dk-space-6` from the column, and
below some width what is left is too narrow for the prose's measure or for a table or code block
beside it.

## Options

**A. 48rem, the kit's phone line.** Rejected. It leaves a 32rem column, under the 34rem measure, and
a table or a code block in it scrolls sooner.

**B. 50rem, the first width where the measure fits.** Rejected. It leaves wide pieces only the
measure, with no room past it.

**C. 64rem.** Chosen.

## Decision

Option C. At 64rem the column is 48rem, the width a phone tops out at, and from 72rem it holds at
56rem. It is the line the kit's site used, so no page that copied it moves. It is the only rule of
the kit at 64rem, named in the reference as the contents' line.

## Consequences

- At twice the text size 64rem is 2048px, so a laptop keeps the list in the flow, as a phone at 400%
  zoom does, which is what a reader at that size needs.
- A tablet held on its side, at 1024px and the usual text size, shows the gutter.
- A page in an app's frame or a tab bar page keeps the list in the flow at every width, since its
  column is narrower than the screen, so the column beside the gutter is never under 48rem.

## How it is tested

`contents.spec.ts` holds the list in the flow at 375 wide and in the gutter at 1280.

## Amendments

- 0.9.12: accepted.
