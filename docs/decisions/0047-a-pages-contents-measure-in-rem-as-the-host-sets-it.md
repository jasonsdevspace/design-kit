# 47. A page's contents measure in rem, as the host sets it

**Status:** accepted

## Context

Record 42's line and gutter are lengths: 64rem for the line, 12rem for the gutter. The kit draws
some lengths on the root in its own twins in em, since Safari draws a rem on the root from 16px, as
record 37 has it for a pinned header. The contents could read those twins or the host page's rem.

## Options

**A. The kit's twins.** Rejected. The twins are for a length worked out on the root itself, and
neither the line nor the gutter is.

**B. rem, as the host page sets it.** Chosen.

## Decision

Option B. The gutter is 12rem and the line is 64rem. A page that sets its root's font size widens or
narrows the gutter with it. The line is a media query, which reads the visitor's text size rather
than the page's root, as every media query in rem does.

## Consequences

- At twice the text size the line is at 2048px and the list stays in the flow on a laptop, and where
  the gutter shows it grows with the text.
- A page that sets a small root font size gets a narrower gutter, as it gets narrower everything
  else.

## How it is tested

`contents.spec.ts` holds the gutter at 1280 wide, where the line in rem has passed.

## Amendments

- 0.9.12: accepted.
