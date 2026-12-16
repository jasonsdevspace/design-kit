# 41. The room around a picture is the page's

**Status:** accepted

## Context

A content page in a picture starts its words at its own `--dk-band-left`, measured on its own width,
since `--dk-column-inset` reads `100%`. A page that frames the picture with padding of its own adds
that room too, so the words start that much further in than on a real page. A sheet rises from a
screen's bottom edge, and its picture stands on the frame's padding rather than on its floor.

The kit's site worked around both: `.site-copy > :is(.dk-page, .site-explained)` pulled a pictured
page out over its copy's padding, and `.site-other:has(> .dk-dialog-sheet)` dropped the padding
under a pictured sheet. The reference already gave the page the edge, the corners and the room
around a picture.

## Options

**A. A token, `--dk-picture-inset`, with rules that undo the room of what holds a picture.**
Rejected. It costs 123 bytes gzipped on the sheet and 76 on the tokens, and it adds a public
property whose only job is to undo padding the page chose. Once shipped, a property cannot be taken
back without breaking the pages that set it.

**B. The page sizes its own frame.** Chosen.

## Decision

Option B. A picture of a page, a band or a sheet gets no room from what holds it on the sides it
runs to, and the reference says so under App frame. The site sets its copy's own padding property,
`--site-copy-inline`, to nothing on a copy that holds a page, as it already did for pictured chrome
on a phone, and keeps its rule for a sheet's floor on its own copy. Both are rules on the site's
frame, not over a kit piece.

## Consequences

- A pictured page's words start at the page's own inset in a frame that keeps no room on its sides.
- A page that frames a picture sets its frame's padding, as it sets the frame's edge and corners.
- Neither the sheet nor the tokens change.

## How it is tested

`packages/site/e2e/site.spec.ts` finds each pictured content page on the layouts page in a copy
whose padding property is `0px`, its heading at the page's own inset from the copy's edge, on a
phone and on a wide screen.

## Amendments

- 0.9.12: accepted.
