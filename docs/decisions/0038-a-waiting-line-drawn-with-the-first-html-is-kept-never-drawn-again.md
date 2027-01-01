# 38. A waiting line drawn with the first HTML is kept, never drawn again

**Status:** accepted, amended in 0.10.0

## Context

A page whose script draws its content says nothing before the script loads, so a visitor on a slow
connection, or a first visit that sets a store up in the browser, meets a blank screen that a screen
reader says nothing of. The kit's status line speaks only what a script adds, and a `.dk-loading`
line shows only inside a part marked busy, which keeps it out of the tree. An app kept a status of
its own for this, shown after a moment by an animation with no length and hidden with script off,
and another that its script drew again over the first screen, empty until its timers ran.

A waiting line written in the first HTML has to show only once the wait is long, be heard once as it
shows, go with script off, and give way to the page's own status line once the script runs, with
nothing said twice. A live region speaks what is added to it and stays quiet as something is taken
out, so the handover is safe only while the element the first HTML drew is the one the visitor
keeps.

## Options

**A. A class for each status, the wait in CSS, and the element kept.** `dk-waiting` on a
`role="status"` that holds one `.dk-loading` line, a later status waiting longer by a class of the
page's that sets `--dk-wait`, the last saying to reload. The page keeps the element until its
content draws and takes it out in the same change. Chosen.

**B. A function that attaches the waiting line and hands it over**, taking the role off once the
line has shown, or saying its words on the status line when it would have shown. Rejected. It helps
only a page that keeps the same element, which option A serves with no script. A page that draws a
new element cannot tell from it whether the old one was shown, so the function would guess from the
clock, and it would add to the status hooks, which have little room left.

**C. The theme script marks the root once `--dk-wait` has passed, so a line drawn again shows at
once.** Rejected. It ties the waiting line to a script a page may leave out, changes that script's
hash in every page's policy, and a line drawn again with its words is still a new live region, heard
or not as the reader chooses.

One container with `aria-atomic="false"` around every line was turned down for a status per line,
since WebKit with VoiceOver has read a whole region again on a change, and a line that is its
status's whole content cannot repeat an earlier one. `role="log"` was turned down, since a log means
a running history.

## Decision

Option A:

```css
:where([aria-busy='true'] .dk-loading, .dk-waiting .dk-loading) {
    animation: dk-wait 0s var(--dk-wait) backwards;
}

@media (scripting: none) {
    :where(.dk-strip-room, .dk-room-copy, .dk-waiting) {
        display: none !important;
    }
}
```

Each line is out of sight and out of the tree until its wait has passed, then shows and joins its
status, which is on the page from the start. With script off every status goes, and a `<noscript>`
line after them says what to do. The rule this record holds a page to is that the waiting element
is kept from the first HTML until the content draws, and taken out in that same change. A page that
draws over its first screen hydrates it. Its script says what it has to say on the screen's status
line and never says the waiting words again.

## Consequences

- A page draws its waiting lines with no script, and an app's own status, timers and rules for it
  go.
- Breaking the rule fails only out loud. A hydration mismatch, or a page that draws its first screen
  again, makes a new line that waits again from the start, blinks out and back, and may be heard a
  second time, which a page learns of from a screen reader user. The rule is written here, outside
  the reference, so a page can find it.
- A widget's waiting line in the element its script attaches a shadow root to leaves sight and the
  tree as the root attaches, so the widget needs nothing more.
- A page sets only `--dk-wait` on a status. A page rule that sets `animation` on a line wins and
  shows it early, as record 16 has a page change a piece only through the properties it names.
- The statuses need the kit's `components.css` in the tree they sit in. A host page that loads no
  kit sheet draws the lines at once and keeps them with script off.
- A script blocker that leaves `(scripting: none)` false shows the statuses and the `<noscript>`
  line together, and the reload line gives a way forward.
- A status inside a part marked busy is out of the tree and never heard.
- In a kept room, as [record 62](0062-a-kept-rooms-stand-ins-share-one-place-the-latest-in-sight.md)
  has it, a status takes no room until its wait, held out of flow by an animation of no length on
  the status, delayed by the same `--dk-wait` its line reads, whose keyframe holds through the
  delay by backwards fill. So it still reads only that property, set on the status rather than its
  line. Once its line shows, the status comes into flow and the earlier one leaves sight but stays
  in the tree.
- The line is heard because it joins a live region's tree as its wait ends, with no change to the
  DOM. Whether a reader speaks such a line has been checked in no browser's tree but Chromium's, so
  it rests on the hand checks below. NVDA and JAWS have not been walked on it.
- The rule is for the handover of one wait. A failure takes the first HTML's statuses out, so Try
  again draws them again as a new wait the visitor asked for, and each line waiting again from the
  start and heard again is what a new wait should do. The script says only the retry's result on
  the screen's status line, after every retry, and a retry that hangs still reaches the reload line.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/waiting.spec.tsx` holds each line's wait still at moments before and after each of 400ms,
  five seconds and twenty, in Chromium, Firefox and WebKit, and reads every status with no words
  before its wait and with its own line after it, from the aria snapshot and, in Chromium, from the
  browser's own tree over CDP. It keeps the wait under reduced motion, finds no status in sight or
  in the tree with script off, says only the page's own words on the screen's status line once a
  page that kept the element draws its content, and takes the statuses out of sight and the tree as
  their element takes an open or a closed shadow root. It reads the waits, reduced motion and
  script off for the statuses in a kept room after a copy as well, and with script off finds
  neither the copy nor a status in sight or in the tree, and the `<noscript>` line drawn and
  reached at its center, for the statuses alone and in a room.
- `e2e/waiting-try-again.spec.tsx` hydrates the reference's basket over its first HTML in Chromium
  and keeps the statuses the first HTML drew. It takes them out in the change that fills the alert
  at the first failure, which moves no focus, draws them again as new elements with each wait at
  its start on Try again, with focus sent to the heading once, and reads each line showing only
  after its own wait, with focus left on the heading. A retry that fails before or after the first
  line shows takes them out as the alert fills a moment after it empties, with Try again one Tab
  from the heading. The result is said once on the status line after a retry that works before any
  line shows and after one that works past the last, and nothing is said of the first load's.
- Whether the `<noscript>` line is read is a hand check.

Under [Steps to check by hand](../hand-checks/README.md#a-waiting-line-drawn-with-the-first-html),
each with what follows if it fails:

- **Each line heard once as it shows**, with TalkBack in Chrome on a Pixel, VoiceOver in Safari on
  an iPhone and VoiceOver on macOS. Where a pairing stays silent, the line is read in place there,
  and the reference says so for that pairing. No form drawn before any script can do more. Its
  assertion that the first line is not said again as the second shows needs
  nothing further where it fails, since a status per line is already the answer to a region read
  whole.
- **Heard or read once while the page loads,** behind a slow script. Where a pairing does both, the
  reference narrows its promise to the pairings that pass.

Under [Try again after a first load
fails](../hand-checks/README.md#try-again-after-a-first-load-fails), the basket hydrated over its
first HTML and its first load failed, with VoiceOver in Safari on macOS and on an iPad and TalkBack
in Chrome on a Pixel:

- **A retry that waits, a quick retry and a retry that fails.** Where a pairing says the result more
  than once or cut short, says a waiting line after the result or on a quick retry, or reads the
  failure more than once or cut short, the reference says so for that pairing.

Under [A waiting line in a kept room](../hand-checks/README.md#a-waiting-line-in-a-kept-room), the
statuses in a room after a copy, each pairing walked beside the same page without a room:

- **Each line heard once as it shows,** with NVDA in Firefox and in Chrome, JAWS in Chrome,
  VoiceOver in Safari on macOS and on an iPhone, and TalkBack in Chrome on a Pixel. NVDA with
  Firefox is the most at risk, since a frame rebuilt as a status comes into flow may make a reader
  say a line twice or not at all. A line said twice, an earlier line said again or a line not said
  at all, where the same pairing says each line once on the page without a room, narrows the
  reference's promise for statuses in a room to the pairings that pass.
- **A line under the reader's place as the next one shows,** with VoiceOver on an iPhone and
  TalkBack on a Pixel. Where a reader resting on a line cannot reach the line in sight after it, or
  says the earlier line again, the reference says so for that pairing.
- **The `<noscript>` line read with script off,** in each browser. Where a reader does not reach
  it after the room, the reference says so for that browser.

## Amendments

- 0.9.12: accepted, for a status a page writes with `dk-waiting` in its first HTML.
- 0.9.25: by record 62, for a status in a kept room, which takes no room until its wait and still
  reads only `--dk-wait`, and for its hand checks.
- 0.10.0: for Try again after a failed first load, which draws the statuses again as a new wait,
  and for its tests and hand checks.
