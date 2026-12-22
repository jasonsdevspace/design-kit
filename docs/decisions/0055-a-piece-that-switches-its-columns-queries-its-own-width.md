# 55. A piece that switches its columns queries its own width

**Status:** accepted

## Context

`dk-subject` sets a picture beside its facts in two halves where it is wider than 48rem, and the
picture over the facts where it is not. Over the facts the picture is held to a width and to half
the screen's height, so a visitor at a large text size still meets the name on the first screen,
and beside them it takes half the row with no cap. The line has to be the piece's own width rather
than the screen's, since in an app's frame or a narrow column on a wide screen two columns of 12rem
would break a short title over several lines.

The first build switched with calc alone. Each part's basis was a large length below the line and
nothing above it, and the picture's cap was lifted by the same sum turned around. That build met
three faults:

- The basis and the cap met 1px apart, so a subject 768.5 pixels wide, as a zoom or a column in
  fractions of a pixel gives it, stood its picture uncapped over the facts.
- The 1px did not grow with the text. At twice the text size a 1600 by 900 screen gives a content
  page's subject exactly 48rem, and the basis came to so little that the capped picture stood beside
  facts twice its width.
- A cap on the height keeps the picture's shape only where its width is automatic, and it has to be
  lifted beside the facts. A percentage in `max-height` measures a height nobody sets, so it reads
  as none, and no sum of the subject's width can lift it there.

## Research

- **A piece that changes its layout by its own width is its own container in the design systems
  that do it.** Primer's Banner sets `container: banner / inline-size` on itself and moves its
  actions under its words below a width it queries. Carbon's fluid button set sets
  `container-type: inline-size` on the set and stacks its buttons below a least width for each.
- **Polaris puts the container on a wrapper the page writes.** Its query container makes what it
  wraps a containment context, and the pieces inside take values written as `@container` conditions.
  Its documentation asks a page not to wrap every element, since each container costs the browser
  work.
- design-kit's row mark already sets `container-type: inline-size` on itself and sizes its figure
  in `cqi`.

## Options

**A. A calc whose lines match, with no cap on the height.** Each part's basis and the picture's cap
switch by sums of the subject's width scaled so they meet at the same width. Rejected. A pair can be
made to meet at every text size, but the height cap cannot be lifted by any sum of the width, so a
tall photo on a phone held on its side pushes the name below the first screen, and a width cap alone
shrinks every wide photo with it.

**B. A cap keyed to the screen.** The line and the caps follow a media query on the screen's width.
Rejected. In an app's frame or a narrow column on a wide screen the subject stands two columns of
12rem, which is what the line on its own width was chosen to prevent.

**C. A wrapper the page supplies, as Polaris does.** A page writes a container around the subject
and the subject's rules query it. Rejected. Every page would have to write the wrapper, a subject
without one would match no query, and design-kit's pieces are drop-ins written as the reference
writes them.

**D. The piece is its own query container.** Chosen.

## Decision

Option D. `dk-subject` sets `container-type: inline-size`, and `@container (width > 48rem)` switches
each part's basis, the picture's width and both of its caps together. A container query measures in
the root's rem, so the line moves with the visitor's text size, and its one comparison holds at a
width in fractions of a pixel. Over the facts the picture is no wider than `--dk-subject-picture`
and no taller than half the screen's height, at an automatic width, which a browser scales a capped
height back into, or at one worked out from its attributes to stay under that cap, so a picture in
the shape its attributes name is never cropped, stretched or boxed. Beside them it takes half the
row with neither cap.

Record 25 turned a container query down for a row of fields, for a narrower reason: a container
query cannot read a custom property for its threshold, and a page moves that row's line by
`--dk-stepper-digits`. The subject's line is fixed at 48rem, and a page moves only the picture's
width, which a property inside the query reads as well as outside it.

## Consequences

- A query container takes no width from what it holds, so a subject alone in something that asks
  its content for a width drew 0 pixels wide: a centered grid, a flex row beside an aside, a flex
  column centered on its line, a float and an `auto` track beside a `1fr` one. The subject sets
  `flex-grow: 1` and `place-self: stretch`, so it fills a grid's track or a flex line, a centered
  one too, with its own margins kept inside what holds it, where `inline-size: 100%` would push
  them past it. It sets `min-width: 0`, so in a flex row it narrows with the line as a block does.
- Where what holds it still asks its content for a width, in a float or an `auto` track, the subject
  answers `contain-intrinsic-inline-size: min(20rem, 100vw - 4rem)` and draws one column at that
  width. The value sets both its least and its widest content width, so it stays under the
  one-column cap of 28rem and, at 192 pixels on a 320 pixel phone at twice the text size, inside the
  page's column there.
- A picture still loading has no size of its own for a browser to scale, so over the facts a browser
  drew it at none or at a size of its own until its file arrived, and the facts moved: an image in
  Chromium, a `picture` element's image in every engine and a video with a poster in Firefox. Over
  the facts the picture's width is therefore also worked out from its `width` and `height`
  attributes, with `attr()`: the smaller of the width they name and the width their shape gives half
  the screen's height. A width of 100% or the attribute's own width held the room but stretched a
  picture whose height was capped, since a browser scales a capped height back only into an
  automatic width. A picture draws no wider than its `width` attribute there, and one without the
  two attributes, a drawing with a `viewBox` alone among them, keeps the automatic width, as it does
  in a browser that reads no number from an attribute, which Chrome does from 133, Firefox from 155
  and Safari from 27.3. A `picture` element whose `source` carries a `width` of its own keeps the
  automatic width as well, since the file it draws may not have the shape its `img` names, and a
  width worked out from the `img` stretched it.
- An unnamed `@container` rule inside the facts measures the subject rather than a container a page
  set further out. The reference says so, and a page that means its own container names it.
- `components.css` grows by 230 bytes gzipped for the subject, 68 of them the width worked out from
  the attributes and its exception for a `picture` element, within the limits record 13 sets.
- A browser without size container queries draws one column at every width. Every engine at the
  floor reads them.

## How it is tested

The paths are in `packages/design-kit`. `e2e/subject.spec.ts`, in Chromium and WebKit, draws the
reference's examples. It finds the picture beside its facts in equal halves at 1280 and just past
48rem by half a pixel, and over them at 320 and at exactly 48rem at twice the text size, for an
image, a drawing, a video and a `picture` element. It finds the title on the first screen under a
square and a portrait photo at 1280 by 720 at twice the text size and at 667 by 375, a portrait
photo no taller than half the screen in its own shape, and a landscape one at its height cap and
wider than that. It holds back the file of an image, a video's poster and a `picture` element's
image at 360 by 640 and at 1280 by 800, and finds the title and the picture's box where they started
once it arrives. It draws a `picture` element whose source for a phone has a size and a shape of its
own, and finds the file drawn in its own shape at 360 by 640. It draws the subject in a centered
grid, a flex row beside an aside and a centered flex column, each as wide as its line, and in a
float and an `auto` track, one column at the fallback width, with nothing sideways at 1280 or at 320
at twice the text size.

## Sources

- Primer, [Banner](https://github.com/primer/react/blob/main/packages/react/src/Banner/Banner.module.css),
  read 2026-12-21.
- Carbon Design System, [button styles](https://github.com/carbon-design-system/carbon/blob/main/packages/styles/scss/components/button/_button.scss),
  the fluid button set, read 2026-12-21.
- Shopify Polaris, [query container](https://shopify.dev/docs/api/app-home/polaris-web-components/layout-and-structure/query-container),
  read 2026-12-21.

## Amendments

- 0.9.18: accepted, and amended to work the picture's width over its facts out from its `width` and
  `height` attributes, so its room is held while its file loads.
