# 41. A page's contents mark the section in view only beside the column

**Status:** accepted in 0.9.12

## Context

The kit's site gave each long page a list of its sections inside the main content after the lead, in
the page's flow on a phone and from 64rem in a sticky gutter at the content's start that marked the
section in view. It drew this with rules and a script of its own, with physical `left` rules that
mirror wrongly right to left. The reference said the kit draws no table of contents, since an
explainer is short enough to move through by its headings. Every app workaround for a kit gap is now
tracked, so the kit decides whether to offer it, and another documentation site would write the same
rules and observer again.

## Options

**A. A contents piece on the content page, `dk-contents` and `attachContents`.** Classes draw both
forms, the page takes the gutter by `:has(> .dk-contents)`, and a function marks.

**B. The list as plain markup the kit already styles, a `nav` holding a `dk-stack` of links, with
the gutter and the marking left to the page.** Rejected. It costs nothing, but the sticky gutter,
the ring's room and the observer stay with each page that wants a list, which the kit's drop-in rule
counts as a kit gap.

**C. A grid on `dk-page` with a named start column for the list.** Rejected. A content page spaces
its children by margins, and a grid changes how every child of every page sizes and how its margins
fold, a change no page asked for, as record 17's option A was turned down for reaching pages that
did not ask.

## Decision

Option A. A `nav` with `dk-contents` after a content page's lead holds `dk-contents-list`, the one
wrapper, with an eyebrow that names the list and the list of links. On a phone it stands in the
flow, the links muted and the target tall. From the contents' line, as record 42 sets it, a
`dk-page` with the list as a child pads its start by the band's inset, the gutter and
`--dk-space-6`, the `nav` stands absolutely in that gutter from the page's top to its end, and
`dk-contents-list` sticks `--dk-space-4` under `--dk-sticky-top`, the room record 37's pinned header
keeps, scrolling within itself on a short window with room for a focused link's ring. These rules
sit after the flow's, since the flow's step would otherwise land on the placed `nav`. A page in a
picture keeps the list in its flow at every width.

`attachContents(element)`, from `./controls`, marks the top-level link of the section that crosses a
one-pixel line a third of the way down what the window shows under the root's
`scroll-padding-block-start`, by an `IntersectionObserver` built again on a resize, and marks the
last link once the first element after the page with a box in the flow is wholly in sight. It marks
only while `dk-contents-list` is sticky, read from its computed style at each mark, so the
breakpoint lives in the sheet alone, and a `ResizeObserver` on the `nav` marks again as the layout
turns. It brings the marked link into the list's own scroll by `scrollTop`, never by moving the
window. A link counts only where its hash decodes and names an element inside a `section` of the
page. It follows record 22, so attaching twice attaches once, a signal already aborted attaches
nothing, and its teardown disconnects the observers and takes off every mark it set.

## Consequences

- `components.css` grows by about 1,050 bytes gzipped, the link back of record 43 among them, and
  the controls by about 630, within the budgets record 13 sets.
- The site can drop its contents rules, its page class and its marking script once its pin moves.
- Nothing is marked on a phone, where the list has scrolled away and a mark would mean nothing, as
  on the site before.
- An ancestor that clips with `hidden` or `auto` stops the list sticking while it still marks, a
  page that draws its sections again attaches again, and a fragment inside a shadow root does not
  scroll, each a limit the reference writes.
- The classes and the function are public once released, so taking them out is a breaking change.

## How it is tested

`contents.spec.ts`, in Chromium, holds the list in the flow after the lead at 375 wide with links
the target tall, in the gutter at 1280 with the eyebrow level with the title, at `--dk-space-4` from
the top after a scroll, the last link reached by Tab wholly inside the list with its ring at 1280 by
400, the mark following a scroll through each section and to the end, nothing marked above the first
section, at 375 or once taken down, the list drawn with nothing marked with scripts off, the gutter
mirrored right to left, the list sticking under an 80px `--dk-sticky-top` and the mark following the
line below that scroll padding, the page's end found at the footer past a script and a fixed region,
the links back gone on paper and the audit at both widths. `contents.test.ts` holds the refusal
without a `nav`, a signal already aborted, one takedown for two attaches, the marks cleared on abort
with a page's own left alone, and a link whose hash does not decode or that names a section outside
the page passed over. `scope.test.ts` holds the new rules to the sheet's rules.
