# 45. A page's contents mark top-level sections only

**Status:** accepted, amended in 0.9.17

## Context

Record 42's list holds a page's sections and, under each, its groups. The mark could follow either.

## Options

**A. The deepest group in view.** Rejected. The mark changes more often, the list's own scroll moves
more, and it points at a line too fine for an aid read from the corner of the eye.

**B. The top-level section in view.** Chosen.

## Decision

Option B. `attachContents` reads only the list's top-level links, each to an element inside a
`section` of the page, and marks the one whose section is in view, or the one pressed, as record 42
has it. A group's link is never marked, and a press on one marks its section's.

## Consequences

- The mark changes at most once per section, so a screen reader that reaches the list hears "current
  location" on a link that holds still.
- A page whose groups matter more than its sections writes them as sections.

## How it is tested

`contents.spec.ts` holds only the section's link marked as each section crosses the line, and
`contents.test.ts` holds that only top-level links to a section inside the page are watched.

## Amendments

- 0.9.17: for a link pressed, as record 42 has it.
