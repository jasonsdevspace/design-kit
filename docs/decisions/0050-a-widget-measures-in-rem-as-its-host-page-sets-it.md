# 50. A widget measures in rem, as its host page sets it

**Status:** accepted

## Context

Record 49 sets the tokens on a shadow root's host and on a widget's container, so a widget takes the
kit's values on any page. The steps, the type, the targets and the widths are tokens in rem, and a
rem inside a shadow root is the host page's root size, as it is everywhere on that page. A host page
that sets its root's font size to 10px, as some do to make rem arithmetic easy, draws a widget's
steps and text at ten sixteenths of the kit's.

## Options

**A. rem, as the host page sets it.** Chosen. The widget follows the page it sits in, as the rest of
that page does.

**B. Every token in rem written again in em on `dk-widget`.** Rejected. It means each length token
twice, past what the tokens' budget holds, and a step in em changes how a piece spaces itself inside
smaller text, which no piece is tested for. It would also keep a widget from following a host page
that sets its root larger for its readers.

## Decision

Option A. A length in rem inside a widget follows the host page's root size. It is a support limit
written in the reference. A widget that must keep its size whatever the host sets writes the steps it
reads again in em on its own container, as the app whose widget led to record 49 does today.

## Consequences

- A widget grows and shrinks with its host page's root, and with the visitor's own text size where
  the host page follows it.
- On a host page that sets a small root size, a widget's targets fall under the kit's least target
  unless the widget sets its own in em, except a small text button's width, which the kit holds at
  24 pixels.
- The kit keeps one set of length tokens.
- A button's padding above and below its words and a small text button's least width are tokens,
  `--dk-button-block` and `--dk-target-small`, added in 0.9.13, so every length a button's own rules
  write is one a widget can write again in em.
- A Close in the corner of a panel or a dialog places itself by an inset and margins worked out from
  a 1.5rem written in its rules, so inside a widget under a small host root its place follows the
  host's root. It is a support limit, as it was before those tokens.

## How it is tested

No test holds it, since a rem inside a shadow root is the browser's own, read from the page's root
as it is everywhere else. The reference names it among a widget's support limits.

## Amendments

- 0.9.12: accepted.
