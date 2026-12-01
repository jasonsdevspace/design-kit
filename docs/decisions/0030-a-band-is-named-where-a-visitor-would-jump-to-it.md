# 30. A band is named where a visitor would jump to it

**Status:** accepted

## Context

A `<section>` with a name, from `aria-labelledby` or `aria-label`, becomes a region landmark, and one
without a name is no landmark at all. A screen reader lists a page's landmarks and moves between
them, so each one is a stop a visitor can jump to. Record 9 keeps an explainer's sections unnamed, so
a reader moves between them by their headings and the landmarks stay the strip's navigation, the
header, the main content, the footer and the frames that scroll.

The reference's landing page in bands named every band and every section inside a group of
sections. A page following it put the hero, which opens the main content, in the list of landmarks
as a stop of its own, and gave each section of a group a region nested inside its band's, so the
list filled with regions inside regions. A page following both the reference and record 9 could not
tell which held.

## Research

- **The ARIA Authoring Practices' landmark regions.** A region is a part of the page important
  enough that a visitor would navigate to it, and it must have a label. A `section` is a region only
  where it has a name. Each page has one `main` landmark.

## Options

**A. Every band and every section named.** As the reference wrote it. Rejected, since the hero then
repeats the main content's stop, and a group's sections, which a reader moves between by their
headings, each appear twice, once among the headings and once among the landmarks, nested inside the
band's own.

**B. No band or section named.** As record 9 has it for an explainer. Rejected for a landing page,
whose bands can be long and far apart, so a visitor who knows the page, such as one coming back to
install it, has no stop to jump to between the main content and the footer.

**C. A band named where a visitor would jump to it, and a section inside a group never.** A band
that is a destination of its own, such as Install it, takes `aria-labelledby` naming its heading.
The hero takes no name, since it opens the main content the skip link lands on, and a section in a
group takes none, since its band is already the stop and its heading reaches it.

## Decision

Option C. A band a visitor would jump to is named by its heading with `aria-labelledby`, so it is a
region landmark named as its heading is. A band that opens the main content, such as a hero, or
that only carries the page from one part to the next, takes no name. A section inside a
`dk-sections` group is a plain `<section>` with no name, as an explainer's sections are, and a
section of a content page stays unnamed too, as record 17 writes it. The reference's band example
and the examples the site draws from follow the rule.

## Consequences

- A screen reader's list of landmarks on a landing page holds the main content and the bands a
  visitor would jump to, with no region inside another.
- Which bands are named is the page's call, so the kit draws a band alike whether it is named or not.
- A reader moves between a group's sections by their headings, so a section's heading keeps the
  level under its band's.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/bands.spec.ts` draws the reference's band example and the site's bands and group of sections,
  and finds the only regions are the bands named Install it, with no region inside a group of
  sections.

## Sources

- W3C, [ARIA Authoring Practices: Landmark
  Regions](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/), read 2026-12-01.
