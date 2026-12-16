# 44. A page's contents ship a link back

**Status:** accepted

## Context

On a phone record 42's list is in the flow at the page's top, a long way back up a long page. The
kit's site gave each section a link back to the list, written twice, one for a narrow screen and one
for a wide one, in wrappers of its own.

## Options

**A. No link back from the kit.** Rejected. A page that wants one keeps doubled markup and rules of
its own, a kit gap by the drop-in rule.

**B. `dk-contents-back` on the paragraph of one link back.** Chosen.

## Decision

Option B. On a narrow screen the link is in sight, as tall as a link in the list and the target on a
phone. From 64rem on a screen, on a page whose list stays in sight beside the column, it waits out
of sight until it has focus, with no width, as record 31 has a link hidden until focus. On paper it
is gone, in the kit's print block. It targets the `nav`, whose `id` and `tabindex="-1"` take focus,
so the keyboard goes on from the list.

## Consequences

- `components.css` grows by about 250 bytes of record 42's 1,140.
- One link in each section's markup replaces the site's two.

## How it is tested

`contents.spec.ts` holds the link in sight and the target tall at 375, out of sight at 1280 until it
has focus, and gone in print emulation.

## Amendments

- 0.9.12: accepted.
