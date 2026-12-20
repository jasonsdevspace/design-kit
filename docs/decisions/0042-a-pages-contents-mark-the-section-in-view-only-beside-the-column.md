# 42. A page's contents mark the section in view only beside the column

**Status:** accepted, amended in 0.9.17 and 0.9.18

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
flow, the links muted and the target tall. From the contents' line, as record 43 sets it, a
`dk-page` with the list as a child pads its start by the band's inset, the gutter and
`--dk-space-6`, the `nav` stands absolutely in that gutter from the page's top to its end, and
`dk-contents-list` sticks `--dk-space-4` under `--dk-sticky-top`, the room record 37's pinned header
keeps, scrolling within itself on a short window with room for a focused link's ring. These rules
sit after the flow's, since the flow's step would otherwise land on the placed `nav`. A page in a
picture, in an app's frame or in a tab bar page keeps the list in its flow at every width, since
each is drawn narrower than the screen, and the gutter is drawn on a screen alone, so paper prints
the list in the flow however wide it is.

Record 44's link back is found from the list, as a later sibling of the `nav` or inside one, never
by a `:has()` on the page. A `:has()` on the page sits on an ancestor of every node in it, so each
node added anywhere on a kit page cost a restyle of the whole page in Chromium, which timed out the
site's tests on 0.9.12-rc.0 (#1280). A link back therefore follows the list, as the reference says.

`attachContents(element)`, from `./controls`, marks the top-level link of the last section, in the
page's order, whose top has passed a one-pixel line a third of the way down what the window shows
under the root's `scroll-padding-block-start`, by an `IntersectionObserver` built again on a resize
and whenever that padding changes, as a pinned header attached later, growing or letting go changes
it. It marks the last link once the first element after the page with a box in the flow, looked for
past what holds the page too, is wholly in sight. It marks only while `dk-contents-list` is sticky,
read from its computed style at each mark, so the breakpoint lives in the sheet alone, and a
`ResizeObserver` on the `nav` marks again as the layout turns. It brings the marked link into the
list's own scroll by `scrollTop`, never by moving the window. A link counts only where its hash
decodes and names an element inside a `section` of the page, and only the first link to a section. A
mark the page set itself is left alone. It follows record 22, so attaching twice attaches once, a
signal already aborted attaches nothing, and its teardown disconnects the observers and takes off
the mark it set.

A link pressed is marked at once and stays marked until the visitor next scrolls, whatever the line
and the page's end say, and then they decide again. A section shorter than a third of the window
loses to the one after it by the line, and a section near the page's end by the footer, so without
this a visitor who pressed one link found another marked. The section is the one the link's own hash
names, marked by the first link to it, so a press on a second link to it marks the first, and a
press on a link in a section's group marks that section's link. A press held with a key that opens
the link elsewhere marks nothing.

The scroll the press causes is over once the page has been still for a tenth of a second, a smooth
scroll included, and the pressed section's place is read then. Where what the link names is out of
sight by then, something else took the page over on the way, a drag of the scrollbar, Back or
another link, and the mark goes. A wheel, a touch or a key that scrolls, before then, means the
visitor has taken the page over, so the next scroll counts, while Tab or a screen reader's own key
leaves the mark. A scroll after that takes the mark off where it moves the section from its place,
so a scrollbar, a screen reader and Back all count. Only a scroll of the page or of something that
holds the section is heard, in the list's own shadow root too, so the list's own scroll and a
ticker's leave the mark, as does a browser holding the section in place as something above it loads.
A page whose script holds the browser for longer than a tenth of a second in the middle of a smooth
scroll can end the press there, and the line marks from then on. A page opened on a hash has had no
press, so the line and the page's end mark it.

Back or Forward during a smooth scroll is left to the browser. In Chrome 159 the address changes
while the page goes on to where the scroll was going, with the list or with no script at all, and it
does so only where the page sets smooth scrolling. In Firefox and WebKit, Back during a link's
scroll returns the visitor to where they were. Corrections were tried in `attachContents` or on a
plain page, and each was turned down:

- Reading the scroll position as the hash changes sets Chromium right, it seems only if it comes
  before the scroll's next frame, and two in a hundred runs of Back and Forward still ended in the
  wrong place.
  A read on `popstate`, or on the Navigation API's `currententrychange` or `navigatesuccess`, missed
  every run in Chromium, and stopping the scroll on `popstate` or `navigate` missed about half of
  them or more.
- Taking the scroll over through the Navigation API's `intercept` sent Forward, and Back to a place
  partway down the page, to the top in Chromium.
- Noting where each history entry was left, and putting the page there in the next frame, set Back
  and Forward right in Chromium, to a place partway down the page too. After a reload nothing is
  noted, and Back while the visitor's own wheel still scrolled the page went to a section's heading
  in Firefox and WebKit, which by themselves return to where the visitor was reading. Chromium did
  not show it.
- Noting only the places the page stood still at holds the reload, but leaves to the browser an
  entry left before its first scroll had ended. With either way of noting, Back, Forward and Back in
  quick succession end in the wrong place in Chromium, and in the right one with no correction.

So the reference says to leave smooth scrolling off on a page that links to its own sections, since
without it there is no scroll for Back to land in. Chrome correcting it would close the question,
and a page that needs the glide would open it again.

The list in the gutter takes `overflow-anchor: none`. It spans the page from its top to its end, so
a browser that keeps the reader's place by what is in sight would keep it by the list, which moves
nowhere, and what the visitor reads would jump as a picture above it loads.

## Consequences

- `components.css` grows by about 1,140 bytes gzipped, the link back of record 44 among them, and
  the controls by about 800, and by 391 more for a link pressed, within the budgets record 13 sets.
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
line below that scroll padding, the line following a pinned header attached after the list as it
grows, the page's end found at the footer past a script and a fixed region and past a `main` that
holds the page, the last section marked at the end with a footer taller than the window, the list in
the flow in an app's frame, the list in the flow on wide paper with the links back gone on paper at
both widths, a link back written in the page itself after the list out of sight until focus, adding
nodes to a long page with a list costing no more than a few times what the same markup costs outside
a content page, a link pressed marked for a section shorter than the line and for the one before the
last with the footer in sight, at once and by a smooth scroll, until a wheel, a key or a scroll
alone moves the page, or Back does on a page with no smooth scrolling, the mark kept through Tab, a
key that scrolls nothing and a press on plain words in the middle of a smooth scroll and gone where
the scrollbar or another link takes that scroll over, kept as the list scrolls within itself, as a
ticker scrolls and as a picture arrives above the section, gone as a scroller inside a shadow root
moves the page, a second link to a section and a press in a group marking its section, a press that
opens elsewhere marking nothing, the reader's place held beside the list as something above it
loads, and the audit at both widths. `contents.test.ts` holds the refusal without a `nav`, a signal
already aborted, one takedown for two attaches, the marks following the page's order and a section's
first link in a list written in another order, the mark cleared on abort with the page's own marks
left alone, and a link whose hash does not decode or that names a section outside the page passed
over. `scope.test.ts` holds the new rules to the sheet's rules.

## Amendments

- 0.9.12: accepted, and amended to find record 44's link back from the list rather than by a
  `:has()` on the page.
- 0.9.17: for a link pressed, which stays marked until the visitor next scrolls, and for the
  reader's place held beside the list as something above it loads.
- 0.9.18: for Back and Forward during a smooth scroll, which are left to the browser, and for the
  browser test of Back there, taken out since it waited on Chrome's fault.
