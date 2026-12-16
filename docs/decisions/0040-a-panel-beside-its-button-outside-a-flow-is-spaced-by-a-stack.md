# 40. A panel beside its button outside a flow is spaced by a stack

**Status:** accepted

## Context

A button names its panel in `aria-controls`, and the panel follows it, open in its markup where it
starts open. Inside a container that spaces what it holds, the flow stands the panel a step under
its button. Outside one, nothing does, and the two touch. The kit's site pictures a piece inside a
copy frame of its own, which is no kit container, so it wrote `.site-copy > .dk-button + .dk-panel`
to put a step between them. Drawing a button's panel open in a picture asked whether the kit should
put that step there itself.

## Options

**A. A step on `.dk-button[aria-controls] + .dk-panel` everywhere.** Rejected. It changes pages that
draw today. Another site's own container is often a flex or grid column with a `gap`, where the
panel would stand the step on top of the gap. A panel set beside its button in a row would drop the
step below the button's top, and a panel a page places as a dropdown would move the step down.

**B. The same step inside a picture alone.** Rejected. A picture would then space the pair apart
from its live copy, drawn from the same markup.

**C. No kit rule, with `dk-stack` around the pair where it stands outside a flow.** Chosen.

## Decision

Option C. Spacing two pieces outside a flow is what `dk-stack` is for, and a stack gives what it
holds the step of what holds it. The examples write the pair inside a `dk-stack`, the reference's
App frame section says to, and the site drops its own rule.

## Consequences

- A button and its panel in a stack stand one step apart, the same in a live copy and in its
  picture, drawn from one tree.
- On the site the step is the one its page gives, `--dk-space-4`, a step more than its own rule's.
- A pair written bare outside a container that spaces what it holds still touches, as before.
- The sheet does not change.

## How it is tested

`packages/site/e2e/site.spec.ts` finds each button on the controls page whose panel starts open in a
stack, in its live copy and in its picture, with the panel the stack's step under the button.

## Amendments

- 0.9.12: accepted.
