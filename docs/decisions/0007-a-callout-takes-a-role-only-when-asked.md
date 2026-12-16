# 7. A callout takes a role only when a page asks for one

**Status:** accepted, amended in 0.9.14

## Context

A callout sets a message apart from the page, as news, as something that went right or as something
that went wrong. Some of those messages are on the page when it loads, such as a notice that a store
is closed or an error the server drew. Others arrive after something the visitor did, such as a save
that worked. A screen reader reads a message that arrives after the page loads only when it sits in
a live region, `role="status"` to be read when the reader is next idle or `role="alert"` to be read
at once, and only when the text changes after the region is on the page. An alert created with its
text already in it is read by some screen readers, read twice by some and not read by others, and it
interrupts the reading of the page's title.

## Options

**A. A role chosen from the tone.** Danger takes `role="alert"`, and success and info take
`role="status"`. Rejected, since every callout on the page at load would then be a live region
created with its text in it, read unreliably and over the page's title. A tone says what a message
is about, not whether it just arrived.

**B. No role unless the page asks.** A callout of any tone is plain markup, and `live` set to
`status` or `alert` puts that role on it.

## Decision

Option B. `Callout` draws no role in any tone unless the page passes `live`. The role goes on
`.dk-callout-body`, the message, which holds the title too, so the title and the tone's word are
read with it, and the detail and the actions after it are not. A change in the detail is not a
change in the region, the same for `status` and `alert`. The detail is a slot of its own, stacked
under the message, rather than a block in the row of actions, which would change how every callout's
buttons lay out, and every callout takes it, live or not, so it stays one element as `live` is given
or taken away. A live callout is drawn even when it is empty, so a page mounts it first and fills it
after, which is when a screen reader reads it. `Callout` takes that step itself where a page mounts
a live callout with its words on the client, after hydration: it draws the message empty and marked,
and puts the words, the detail and the actions in 100 ms later, the wait the status line keeps. A
callout the server drew keeps its words through hydration, a part of the page streamed in late
included, while one React draws again on the client after a mismatch or an update that reaches its
part of the page before it hydrates waits as one mounted there. A change of `live` on a callout that
shows its words changes only the role, so the callout keeps its element and focus, while `live`
given with words it did not show waits as a mount does. While its message holds nothing, not even a
space, and it has no detail or actions, it leaves the flow, drawn as visually hidden text is, so it
takes no room and opens no gap in a grid or a column, and the page needs no holder of its own to
hide it. The tone is told by a visually hidden "Success:" or "Error:", with the space after it
outside the hidden span, before the title, or before the message when there is no title, rather than
by a role or by color alone. `prefix` gives another word, and an empty string drops it.

## Consequences

- A page decides for each callout whether its message arrives after the page has loaded, and a
  page that forgets `live` on one that does leaves a screen reader saying nothing until the visitor
  reaches it.
- A page writing the markup by hand mounts a live callout before it fills it. A React page need
  not, since `Callout` mounted with its words holds them back, and its words show 100 ms after the
  mount.
- The detail is never read out, so the message carries everything a visitor needs to know or do. The
  detail holds only more of it, reached by reading on from the message. A page draws a live callout
  straight after the control that fills it, so reading on from the control reaches the message and
  then its detail.
- A callout given `live` with words it did not show takes its detail and actions out of the page for
  the wait, so focus in either falls to the page, and a page that gives `live` to a callout someone
  may be reading gives it new words in a later render.
- `detail` raised the "Callout alone" size budget from 1 KiB to 1.25 KiB, since no new prop fit in
  the old one.
- A page never moves focus to a live callout, which is empty and out of sight while it waits, and a
  live region that holds focus as its words change can be read twice.
- A live callout in a part of the page the server streams in late arrives with its words and keeps
  them through hydration, so a `status` there may go unread. A page whose streamed message must be
  heard puts the callout, empty, in the part of the page drawn first and fills it later, or says it
  on the status line.
- A page needs no holder of its own around a live callout that waits, since the empty callout
  leaves the flow by itself. A holder a page added to hide one, as ShelfLens's did, can go.
- A field's error is not live either, for the same reason and one more: a form that fails in
  several fields at once would speak over itself. The page moves focus to the first invalid control
  or to an error summary instead.
- No test reads a callout aloud. The tests hold the markup, and the screen readers' behavior above
  is the reason for it.

## How it is tested

The paths are in `packages/design-kit`.

- `src/react.test.tsx` holds a callout of each tone to no role and no `aria-live` without `live`, to
  `role="status"` or `role="alert"` on `.dk-callout-body` with it, to a live body drawn when it is
  empty, to its actions outside the body, to its detail under the body and before the actions,
  outside a live body, live or not, to a live callout holding only a detail drawn unmarked, to the
  hidden word before the title or the message, to the word a `prefix` gives and to none for an empty
  one, and to a title drawn as the heading `headingLevel` names.
- `e2e/controls.spec.tsx` draws a callout of each tone with a link, a field and a button in it, and
  finds the focus ring on the button in each, the edge drawn in forced colors, and no axe findings
  in either theme. It draws an empty live callout of each tone at a pixel out of the flow, on no
  ground and with no edge, in forced colors too, finds two neighbors of one in a grid one gap apart,
  and finds the callout's ground, padding and cell once it is filled.
- `src/tokens.test.ts` measures text, muted text and the accent at 4.5 to 1, and a control's edge at
  3 to 1, on the highlight and on each callout's ground, in both themes.
- `e2e/callout-detail.spec.tsx` watches a live callout's region, as a status and as an alert, and
  finds nothing in it change as a disclosure in the detail opens, while a watch on the whole callout
  records the disclosure opening. At 320 pixels it finds the open disclosure inside the callout,
  under the message and above the actions, its code scrolling inside itself and the page not
  scrolling sideways, at one and two times text and right to left, and a paragraph before it at no
  more than the message's own step.
- `e2e/hidden.spec.ts` finds a callout written by hand with an empty message beside its actions or a
  detail drawn at its full width.
- `smoke/types.ts` fails to compile a tone outside the three against the packed package.
- `e2e/controls.spec.tsx` finds a live callout marked `data-empty` out of sight and out of the flow
  until it has words, with no `:has()`.
- `e2e/live-callout.spec.tsx` mounts a live callout with its words, as a status and as an alert, and
  finds it committed empty, marked, a pixel high and with no control that takes focus, then its
  words and its actions together at least 100 ms later. It finds the latest words shown once the
  hold ends and nothing after an unmount in it, under `StrictMode`, a remount with the same words
  held again, words given to a live callout mounted empty shown as they are given, and a callout
  without `live` drawn with its words. It finds a callout the server drew keeping its words through
  hydration with no mismatch, one mounted later in the same root held, one React draws again after a
  mismatch held, and a callout without `live` hydrated in one commit. It finds a callout keeping its
  element, and focus on its Try again, as `live` is given or taken away, and one that drew nothing,
  given `live` and words at once, held. It finds a callout given `live` with words it did not show
  held, its actions too, and `live` taken away during a hold ending it. It finds a detail held with
  the words while a live callout waits, kept through hydration, and a new detail given with `live`
  and the message shown starting no hold.

## Amendments

- 0.9.0: for `data-empty`, which marks an empty live callout so it leaves the flow in a browser
  without `:has()`, as `Callout` writes it and a page writing the markup by hand writes it too.
- 0.9.9: for `Callout`, which holds back the words of a live callout mounted on the client with
  them, so a React page may mount one with its words.
- 0.9.12: to quote the tone's word without the space after it, which sits outside the hidden span.
- 0.9.14: for `detail`, a part outside the message's live region.
