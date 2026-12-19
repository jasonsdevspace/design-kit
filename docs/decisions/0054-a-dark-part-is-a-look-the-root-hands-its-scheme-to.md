# 54. A dark part is a look, and the root hands it the page's scheme

**Status:** accepted

## Context

A page is often light with one dark part, such as a header band. `color-scheme: dark` on that part
gives every design-kit color in it its dark value at once, since each is a `light-dark()`, as record
3 has it. The scheme is inherited, so a dialog or a panel written inside the part opens dark too,
though it lies over the light page. CSS has no way to ask for the page's scheme from inside a part
that changed it.

## Options

**A. A class beside `dk-look`, with the root's scheme kept in a private property.** Chosen.

**B. The root taking its own scheme from that property.** Rejected. It states each scheme once, but
a build aimed below the browser floor, which Vite's default is, rewrites each `light-dark()` into
switches it sets where it finds a plain `color-scheme`. With none on the root, the whole page lost
its colors in a build that was tried.

**C. The rules for `data-theme` written again for what opens.** Rejected. It is larger, and adds a
second set of rules to keep in step with the root's.

**D. The class alone, with what opens left to the page.** Rejected. Each page would need to know
every piece that opens over it.

**E. A class of its own, such as `dk-dark`.** Rejected. A dark part needs its ground and its text
set again and its values worked out again, all of which a look does.

**F. Only what is open matched, by `:popover-open` and `dialog[open]`.** Rejected. Both stop
matching as a dialog or a popover starts to close, so one with a closing transition turned dark as
it left.

## Decision

Option A. `dk-look-dark` beside `dk-look` sets the dark scheme on the part. Each rule that sets the
root's `color-scheme` keeps the same value in `--_dk-scheme` beside it. The part hands that on as
`--_dk-opens`, a name only a dark part sets, and a `dialog` or a `popover` inside the part takes its
scheme from it, open or shut.

The part takes its own scheme from a name too, `--_dk-dark`. With a plain `color-scheme: dark` on
it, a build aimed below the floor set its switches to dark on the part, so a ground the page wrote
there with `light-dark()` turned dark under text whose colors the root had already settled as light.

A site header's pages and the choices of a collapsed theme switch are not matched that way, since
the pages sit in the header on a wide screen and the choices are no popover. The rules that draw
each one open set its scheme, from `--_dk-opens` too, and its text. On a page with no dark part that
name is unset, so both keep the scheme around them.

A page sets the part's ground with `--dk-ground`, the name design-kit's own containers set theirs
by, and only a dark part draws it. The page answers for the contrast on it. A pinned site header, a
tab bar, an app's bar and the place its toast floats cover what scrolls under them with the page's
ground, so in a dark part, or as one, each reads the ground around it or its own by `--_dk-cover`.
On paper and in forced colors neither the scheme nor the ground applies.

## Consequences

- `tokens.css` grows by 87 bytes gzipped, `base.css` by 94 and `components.css` by 41, within the
  limits record 13 sets.
- A page that names no dark part draws as it did.
- A page fixed to one theme says so with `data-theme` on its root. With only a `color-scheme` of its
  own, what opens from a dark part follows the system, since the property cannot read the root's
  computed scheme.
- A list that is neither a `dialog` nor a `popover` stays dark, and so does a select's own list. A
  page's own popover drawn in place turns to the page's colors there unless the page sets
  `color-scheme: inherit` on it.
- `dk-only-light` and `dk-only-dark` follow the page's theme and not the part's.
- A widget's shadow root matches no `:root`, so what opens from a dark part there takes the host
  page's scheme only where the host loads design-kit. The reference says not to use it in a widget.
- A build aimed below the floor leaves the part in the page's colors, as it does any part set to
  another scheme, and a ground the page sets with `light-dark()` follows them. Where a page builds
  only its own sheet that way and loads design-kit's as they ship, that ground is lost, and nothing
  in design-kit's sheets can reach it. The reference asks a page with a dark part to take its build
  target from `browserFloor()`.
- A palette that gives a role one color has no dark value for the part, so the page gives it one.
- The class is public once released, so taking it out is a breaking change.

## How it is tested

`dark-part.spec.tsx`, in Chromium, WebKit and Firefox, holds the part's ground to its dark color,
and its text, links, field, edge and focus ring to their contrast on it, on design-kit's ground and
the reference's. It holds each piece that covers what scrolls under it to the part's ground, and to
the page's where there is no dark part. It opens a panel, a dialog, a side panel, a page's own
popover and pills, a site header's pages and the theme switch's choices, and holds each to the
colors of its twin on a page with no dark part, in each theme, by the system and as either changes
while it is open. It holds each dialog and popover as it closes with a transition, the pages as a
phone is turned with them open, a dark part inside a dialog that opened from one, paper, forced
colors and the reference's example in plain HTML and in React, each read from the reference.
`vite.test.ts` builds `tokens.css` and `base.css` at the floor with each CSS transformer and finds
every `light-dark()` kept. Below it, it finds the root's plain scheme turned into switches, and none
of them on a dark part beside the reference's ground.

## Amendments

- 0.9.17: accepted.
