# 46. A page's contents take no React hook

**Status:** accepted

## Context

Record 20 calls for a hook only where a React page needs one. Record 42's `attachContents` could be
wrapped in one.

## Options

**A. A hook that attaches the contents.** Rejected. No hook wraps `attachTable`, `attachPanel`, the
copy button or the stepper, and `attachContents` returns no handle a component needs.

**B. A ref that attaches it, shown in the reference.** Chosen.

## Decision

Option B. A React page attaches the contents in a callback ref with an `AbortController`, as the
reference shows for a table, and aborts it as the ref is let go.

## Consequences

- The React entry gains nothing, and a React page pays only for the controls it imports.
- A hook can be added later without breaking a page, while one shipped now could not be taken out.

## How it is tested

`smoke/types.ts` holds `attachContents` taking a signal and returning its takedown.

## Amendments

- 0.9.12: accepted.
