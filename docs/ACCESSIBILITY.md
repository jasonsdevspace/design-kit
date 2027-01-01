# Accessibility

design-kit and its site at [design-kit.dev](https://design-kit.dev/) are built to meet the Web
Content Accessibility Guidelines, WCAG 2.2, at level AA, in the light theme and the dark one alike,
and are tested to that level. EN 301 549, the European standard the European Accessibility Act
relies on for services such as e-commerce, holds web content to the WCAG success criteria in its
clause 9: V4.1.1, published in September 2026, to WCAG 2.2, and V3.2.1, the version cited in the
EU's Official Journal when this was written, to WCAG 2.1. A page built with design-kit answers for
its own conformance. This statement was last checked on December 31, 2026, against design-kit at
0.9.26.

## How it is checked

Each of these runs in CI on every pull request, and a finding fails the pull request.

- **Automated audits.** axe audits every page of the site in both themes, on a phone and a wide
  screen. In the package's browser tests it audits the page chrome, every state of the controls, an
  explainer page and a site's header in both themes on a phone and a wide screen, and a list of
  tiles on grounds a page sets, a raised panel, a quiet Close and an icon in both themes.
- **Contrast.** Every pairing of colors design-kit is meant for is measured in both themes: text at
  4.5 to 1 against every ground it sits on, and the edge of a control at 3 to 1. The focus ring is
  drawn in the accent, so it meets the ratio a link does. A control keeps it whatever its tabindex,
  a native one or an element with a tabindex and a widget role such as tab, option, menu item, grid
  cell, row, slider or text box, so a tab the arrow keys move focus to is ringed as a link is. A
  field for a date or a time draws it whenever it holds focus, since Safari hands focus to a part
  inside the field and never counts the field itself as focused by the keyboard, so there a press
  draws it too, as it does on any field a visitor types in. A field's placeholder is measured as
  drawn at 4.5 to 1 on the field's ground. A tile's title and detail are measured at 4.5 to 1 and
  its sign at 3 to 1, as drawn, on the grounds a page sets, on design-kit's own surface and on the
  grounds a tile steps to in a panel, and its ring, drawn outside it, at 3 to 1 on what the list
  sits on.
- **Links.** A link in running text keeps its underline, in a color that shows, in every place it
  sits from the strip to the footer, a dialog, a table and a toast among them, in both themes and in
  forced colors, since the accent stands too close to the text to mark a link by color alone. In the
  footer a link takes the footer's muted color, so there the underline is the only cue. A piece that
  is a link, such as a button, a pill, a tab, a row, a tab bar's link or a site's brand, draws none.
- **Targets.** The buttons and fields in design-kit are 36 pixels tall on a wide screen, and 44 on a
  phone and at every width in an app, and tab bar links 56, as are an app's buttons, grid cells,
  rows and steppers where a page asks for the tall size. A stepper's buttons are 44 wide whether it
  stands 36 tall or 44, and 56 wide where it is tall. A quiet Close is as wide as it is tall, 36
  pixels on a wide screen and 44 on a phone, and a site header's brand and each of its pages are 44
  tall at every width.
- **Reflow and spacing.** No page of the site scrolls sideways at 320, 390, 768 or 1280 pixels wide,
  at the browser's text size or at twice it, and no text is cut off under the wider spacing WCAG
  asks a page to allow. A site header, a content page and its lead, rows with a picture and tiles in
  columns scroll nothing sideways and cut nothing off at 320 pixels wide, at twice the text size and
  under that spacing. A field with a button scrolls nothing sideways at 320, 390 or 1280 pixels wide
  at either text size, its button moving under the control where both do not fit.
- **A phone's edges.** On a page that reaches under a phone's notch and rounded corners, the strip
  and an app's bar start what they hold below what the phone keeps at its top, the strip, the
  footer, an explainer and its header and a site's header keep their content clear of what it keeps
  at its sides, and the footer, a tab bar and an app's dock end above what it keeps at its foot. A
  page's own full-width band does the same at its sides when it pads them by `--dk-band-left` and
  `--dk-band-right`.
- **A dark part of a page.** On the ground design-kit gives it and on the reference's own, its text,
  muted text and links hold 4.5 to 1 and a field's edge and focus ring 3 to 1, on a light page and a
  dark one. A dialog, a panel or a list that opens from it draws in the page's colors.
- **Forced colors.** A pressed, current or unavailable button, an invalid field, the edge of a
  callout, a panel, a tile or a focused skip link, the chrome's and a site header's link to the
  current page, a tab row's rule, a quiet Close's ring and the site's chosen theme and tab keep what
  sets them apart when the system draws its own colors. A chosen thing stands on the system's
  selection, a toggle that is on, a button whose panel is open, a pressed cell in a grid of buttons,
  the theme switch's chosen word, the current pill, the chosen tab, the current place in a tab bar
  and a current button alike, and a test reads from the drawn pixels that its words show over the
  backplate a browser paints behind them. An icon takes the system's text or link color, and a
  raised panel and a tile cast no shadow.
- **Lighthouse.** Every page of the site scores a hundred for accessibility.

## Checked by hand

The browser tests run no screen reader, real phone or Windows contrast theme, and the VoiceOver
tests workflow below hears two pages on each push to main and never blocks, so these are walked by
hand to [the checklist](hand-checks/README.md#the-checklist). A walk is kept as a block in its
piece's file, with the versions, the reader's settings and what the reader said, so it is compared
with the one before it, and one that could not be set up is kept as untestable rather than read as a
pass.

How a hand walk is written, and the steps each piece is walked by, are in [the hand-check
guide](hand-checks/README.md). A change to colors or edges is looked at in [a Windows contrast
theme](hand-checks/README.md#a-windows-contrast-theme) too.

- [A part named by its loading line](hand-checks/a-part-named-by-its-loading-line.md)
- [A part that keeps focus](hand-checks/a-part-that-keeps-focus.md)
- [Headings on a zoomed phone](hand-checks/headings-on-a-zoomed-phone.md)
- [Every piece](hand-checks/every-piece.md), the walks of the whole site, those made before the
  steps in the guide among them

A piece's file is made with its first walk kept, so a piece in the guide that links to no file has
no walk kept. [A panel under its button](hand-checks/README.md#a-panel-under-its-button) is one: it
was walked with VoiceOver on an iPhone and TalkBack on a Pixel before 0.9.17, and with VoiceOver in
Safari on a Mac, with no log kept.

The walks kept for a part named by its loading line read its name in the browser's tree, with no
reader. Chrome, Firefox and Safari each pass the Web Platform Tests for a name taken from a hidden
element `aria-labelledby` points to, in their stable runs of December 2 and 3, 2026. Those tests
read the name the browser works out too, not what a screen reader says.

Before 0.9.18, the pages of [an answer to a press](hand-checks/README.md#an-answer-to-a-press), [a
refused form](hand-checks/README.md#a-refused-form) and [a part that keeps
focus](hand-checks/README.md#a-part-that-keeps-focus) were checked on 0.9.18-rc.0. The readers were
TalkBack in Chrome on a Pixel 10, used with its on-screen keyboard, VoiceOver in Chrome on an iPad
Pro with a keyboard attached, VoiceOver in Chrome and in Safari on a Mac, and NVDA in Chrome. The
refused form was checked again with VoiceOver on the iPad, in Chrome and in Safari, with the
on-screen keyboard. The iPad stood in for the iPhone the guide named. Nothing was found wrong, and
no log was kept.

Before 0.9.19, [a live callout that arrives with its
words](hand-checks/README.md#a-live-callout-that-arrives-with-its-words) and [a stepper after a
wrong value](hand-checks/README.md#a-stepper-after-a-wrong-value) were checked on 0.9.19-rc.0 with
TalkBack in Chrome on a Pixel 10 Pro, VoiceOver in Safari on an iPad Pro and VoiceOver in Chrome on
a Mac. The iPad stood in for the iPhone the guide named, and Chrome for Safari on the Mac. The
callout was checked with NVDA in Firefox and in Chrome too. A field for code, which 0.9.18 added,
was checked with VoiceOver on an iPhone. The Menu button that folds a site header's pages on a
narrow screen was checked on design-kit.dev, running 0.9.19-rc.0, with TalkBack in Chrome on the
Pixel and with VoiceOver in Safari and in Chrome on the iPad, in a window narrowed until the button
showed. Nothing was found wrong, and no log was kept.

On 0.9.19, two walks of [a part that keeps focus](hand-checks/a-part-that-keeps-focus.md), the late
move heard and the reader not pulled back, were made with TalkBack in Chrome on a Pixel 10 Pro,
VoiceOver on an iPad Pro, NVDA in Chrome on Windows and VoiceOver in Safari on a Mac. Each reader
said the results heading as the late answer landed, and none was pulled back from where the visitor
read on. The walk of a filter taken away while the visitor is in another window was made with an
answer pending, in NVDA in Chrome, in VoiceOver in Safari and, for the first time, in Firefox on a
Mac, and focus was on the results heading as the window came back. The iPad stood in for the iPhone
the guide named. The focus logs and the versions of the readers and browsers were not recorded.

Before 0.9.20, [headings on a zoomed phone](hand-checks/headings-on-a-zoomed-phone.md) were checked
on 0.9.20-rc.0, on the guide's page and on design-kit.dev, in Chrome on a Pixel and in Safari on an
iPad in a narrow window. The walks ask for no reader, for Chrome's zoom up to 300 percent and for
Page Zoom up to its largest. Nothing was found wrong. The zoom shown at each step, the screenshots
and the versions of the browsers were not recorded.

On 0.9.20, the guide's walks of [a dialog and a sheet](hand-checks/README.md#a-dialog-and-a-sheet),
[a toast with Undo](hand-checks/README.md#a-toast-with-undo) and [a row of
tabs](hand-checks/README.md#a-row-of-tabs) were made for the first time, reported on December 25,
2026, with VoiceOver in Safari on an iPad and on a Mac, TalkBack in Chrome on a Pixel and NVDA in
Chrome on Windows. The sheet was walked with motion on alone. The look at [a Windows contrast
theme](hand-checks/README.md#a-windows-contrast-theme) was made in Chrome on Windows, in Night sky
and in Desert, with no reader. Nothing was found wrong, and no log was kept.

Before 0.9.21, the guide's walks of [a dialog and a
sheet](hand-checks/README.md#a-dialog-and-a-sheet), [a side panel with its
Clear](hand-checks/README.md#a-side-panel-with-its-clear), [a toast with
Undo](hand-checks/README.md#a-toast-with-undo), [a copy button on a provider's
line](hand-checks/README.md#a-copy-button-on-a-providers-line) and [a row of
tabs](hand-checks/README.md#a-row-of-tabs) were made on 0.9.21-rc.0, reported on December 26, 2026,
with TalkBack in Chrome on a Pixel 10 Pro, VoiceOver in Safari and in Chrome on an iPad Pro and
VoiceOver in Safari on a Mac. The side panel and the copy button, both walked by the guide's steps
for the first time, were walked with NVDA in Chrome on Windows too. The toast's Undo was also
clicked with a pointer in Safari on the Mac, with no reader. Nothing was found wrong. No log was
kept, and the versions of the readers and browsers and the motion setting were not recorded.

Before 0.9.22, the guide's walks of [a theme switch in a
footer](hand-checks/README.md#a-theme-switch-in-a-footer) were made for the first time, on
0.9.22-rc.0, reported on December 26, 2026, with TalkBack in Chrome on a Pixel 10, VoiceOver in
Safari on an iPad and on a Mac, and NVDA in Chrome on Windows. The look at [a Windows contrast
theme](hand-checks/README.md#a-windows-contrast-theme) was made on Windows too. Nothing was found
wrong. No log was kept, and the versions of the readers and browsers were not recorded.

Before 0.9.23, two of the guide's walks were made on 0.9.23-rc.0, reported on December 27, 2026: the
refusal heard once, of [a refused form](hand-checks/README.md#a-refused-form), and the panel opened,
and Show results, of [a side panel with its
Clear](hand-checks/README.md#a-side-panel-with-its-clear). A refused form with a field tied to it
from outside was walked beside them, to hear that the field takes focus and is counted. Each was
walked with TalkBack in Chrome on a Pixel 10 Pro Fold, VoiceOver in Safari and in Chrome on an iPad
Pro and VoiceOver in Safari on a Mac. An app bar at twice the text size was looked at with no
reader. Nothing was found wrong. No log was kept, and the versions of the readers and browsers were
not recorded. NVDA was not walked, and no look was made at a contrast theme, where browser tests
hold what the release changes.

Before 0.9.24, a test page of its own was walked on 0.9.24-rc.0, reported on December 27, 2026, by
steps written for that page and not by the guide's. It held a form refused with several mistakes and
its error summary, a form refused with one mistake, a side panel at the left and one at the right
and a sheet, each closed every way it can be, a page in Arabic, read right to left, and the theme
switch. It also held a tab bar of four links and one of five, each tried at the usual text size and
at the largest, and an app bar with a Back button, tried at the largest. The readers were TalkBack
in Chrome on an Android phone, VoiceOver in Safari and in Chrome on an iPad and VoiceOver in Safari
on a Mac. No fault was named. One question came up, on whether the test page's phone number field
should format what is typed, which is a page's own choice. No log was kept, and the versions of the
readers and browsers were not recorded. NVDA was not walked, and no look was made at a contrast
theme.

Before 0.9.25, the guide's walks of [a waiting line in a kept
room](hand-checks/README.md#a-waiting-line-in-a-kept-room) were made for the first time, on
0.9.25-rc.0, reported on December 28, 2026. Each sitting walked [a waiting line drawn with the
first HTML](hand-checks/README.md#a-waiting-line-drawn-with-the-first-html) too, as the baseline
the room is judged against. The readers were TalkBack in Chrome on a Pixel 10 Pro, VoiceOver in
Safari and in Chrome on an iPad Pro, which stood in for the iPhone the guide names, VoiceOver in
Safari on a Mac and NVDA in Chrome on Windows. Each sitting walked the page with script off too.
Nothing was found wrong. No log was kept, and the versions of the readers and browsers were not
recorded. NVDA in Firefox and JAWS in Chrome were not walked, so a line said twice or not at all
with NVDA in Firefox, the pairing the guide names as most at risk, is not ruled out.

Before 0.9.26, the guide's walks of [a room that keeps its
copy](hand-checks/README.md#a-room-that-keeps-its-copy), [a busy button's
wait](hand-checks/README.md#a-busy-buttons-wait) and [a row, a checkbox and a radio that are
off](hand-checks/README.md#a-row-a-checkbox-and-a-radio-that-are-off) were made for the first time,
on 0.9.26-rc.0, reported on December 31, 2026. The busy buttons and the off pieces were heard with
NVDA in Firefox and in Chrome and JAWS in Firefox on Windows, TalkBack in Chrome on a Pixel 10,
VoiceOver in Safari and in Chrome on an iPad Pro and VoiceOver in Safari on a Mac. JAWS was walked
in Firefox where the guide names Chrome, and the iPad stood in for the iPhone the guide names. The
off pieces were looked at in a contrast theme too, and the busy buttons walked with reduced motion
on and off. The room's walk asks for no reader, and was made in Safari on the Mac and the iPad and
in Chrome on the Pixel. Nothing was found wrong. No log was kept, and the versions of the readers
and browsers were not recorded.

The VoiceOver tests workflow hears the focus page of [A part that keeps
focus](hand-checks/README.md#a-part-that-keeps-focus) and the status page of [Two parts on one
status line](hand-checks/README.md#two-parts-on-one-status-line) in VoiceOver in WebKit on a Mac
runner through Guidepup, on each push to main. A failure turns its run red and blocks nothing. On
the focus page it asserts that VoiceOver's cursor stays where the reader moved it before a late
answer landed, and on the status page that the count is said once. A count said twice back to back
is logged once, since Guidepup keeps a phrase only when it differs from the last, so a repeat is
caught by the browser tests that record what the page says. No test here hears the results heading
said as focus lands on it, since on the runner focus at times left the heading with no call from the
page, or VoiceOver said something else in its place, as [record
48](decisions/0048-focus-a-part-loses-goes-to-the-pages-nearest-place-and-stands-in-until-the-visitors-next-press.md#heard-in-screen-readers)
has it. That is walked by hand on each release that changes the piece, as [the hand-check
guide](hand-checks/README.md#which-readers-walk) says. Where focus lands is held by the browser
tests in Chromium, Firefox and WebKit.

## Where it works

Baseline widely available, read on 2026-12-04, sets the floor: Chrome and Edge 125, Firefox 126 and
Safari 17.5. It covers the `light-dark()` the colors are written with. A page built with Vite keeps
each color as written when it takes its build target from design-kit's `browserFloor()`, and its
Lightning CSS targets from `lightningcssFloor()` where that is its CSS transformer, as the package
README shows.

## Known limitations

- In Firefox before 139 and Safari before 26.2, every browser on iOS and iPadOS before 26.2 among
  them, `hidden="until-found"` is read as `hidden`, so finding in the page cannot open what it
  hides. A design-kit piece that sets its own display, such as a panel, a callout, a list of rows or
  a button, is drawn there in full, as if the attribute were absent. An element that design-kit
  gives no display, such as a paragraph, is hidden, and design-kit still counts it in sight, so the
  piece after it takes the step it would take after a drawn piece. A page that hides words this way
  also gives a control that shows them.
- Before Firefox 128, which reads no empty alternative for generated content, the name of a radio
  or a checkbox in a choice that marks its words, as design-kit's components do, starts with the
  space of no width the choice draws to hold its box beside the words' first line.
- Firefox before 129 does not read `@starting-style`, so a side panel and a sheet open there with no
  motion.
- In Chromium, which draws a picker's icon at the end of a dated field and cuts the field's words
  short at it, a 320 pixel screen at twice the text size leaves a dated field less room than its
  words take. A date fits there in the system typeface, empty or typed. A long month's name, a
  chosen week and a date with a time do not, so December shows with its year cut short. In a panel
  on that screen the empty date pattern is cut short too and a typed date reaches the icon, and a
  wider typeface cuts more. The words and the icon are the browser's own parts, drawn at the text
  size the visitor set, and no padding the field could give up makes room for a month or a date with
  a time, so the field stays padded as every other field is. A page that must show a whole month on
  that screen asks for it with a select or a text field.
- A read-only text field is one line, which cannot wrap, so at 320 pixels wide with twice the text
  size and the wider spacing even a short phrase can run past its edge and be cut off, by an amount
  that depends on the typeface. A value of words is a `ValueField`, a read-only textarea that
  design-kit sizes to its value, so it wraps and shows whole. A screen reader may call it a text
  area or a field of many lines where it calls a read-only text field a text field.
- In Firefox before 152 and Safari before 26.2, which cannot size a field to its content, a
  `ValueField` and a read-only select are one field tall, and a long value scrolls inside it, and
  on a desktop browser it can be dragged taller by its handle.
- On a page that scrolls whole, the room kept for a tab bar holds two rows of tabs, with the labels
  of one row on two lines. Where a page sets its own root to about twice the usual size, five long
  labels can take three rows on a phone, and the bar can then leave what the keyboard reaches partly
  or wholly under it. CSS cannot read the bar's height, so the reference asks such a page for fewer
  links or shorter words. On a screen 18rem wide or less by the browser's own text size the bar
  scrolls with the page and covers nothing. An app's frame keeps clear of its tab bar at any size,
  since the bar has a row of its own. Where a page sets its own root that large, that row can end
  below a short screen, and the page scrolls to it.
- The room kept for a toast is measured as it shows and while it stays, up to five rows, so a toast
  whose message runs past five rows can leave what the keyboard reaches partly under it. The
  reference asks for a short sentence.
- F8 moves focus from anywhere on the page to a shown toast's action and back, but design-kit tells
  a visitor of the key only through the action's `aria-keyshortcuts`, which NVDA and JAWS in
  Chromium and Firefox are documented to announce once focus is on the action. Nothing elsewhere on
  the page says the key exists, and a sighted keyboard or magnifier user gets no hint of it from
  design-kit, so a page that wants the key known says so itself.
- With TalkBack 17.1 and Chrome 158 on a Pixel running Android 17, opening a dialog reads
  everything in it three times, its title, fields and buttons, before it says what has focus. It
  does so for a modal or modeless `<dialog>` and a `<div role="dialog" aria-modal="true">`, with or
  without design-kit, wherever focus lands, however late it moves and even with the dialog's
  animation removed. A `<dialog>` with no description does so whether its title names it or it has
  no name, while the same text without the dialog role is read once. design-kit keeps the role,
  which tells a screen reader a dialog has opened, so the repeat is a limit of that pairing a page
  cannot work around.
- A dialog the page opens inside a frame of its own origin makes only that frame inert, so Tab past
  its last control and a screen reader's reading keys reach the page around it. A page that needs
  the whole view held opens the dialog on the page.
- A press on the page stays standing as focus enters a frame inside a closed shadow root from a
  heard frame, or a frame the page is writing with `open()`, so a view that arrives then can take
  focus from a field the visitor moved to inside that frame. A press inside a frame of another
  origin, or inside a frame in a closed shadow root, brings no focus to the view it opens, so the
  visitor stays where they were. The reference's Focus on arrival gives the frames design-kit hears
  and those it cannot.
- design-kit hears the presses inside a closed shadow root only once it has read focus there, so the
  first press in a widget whose closed root it has not read brings no focus to the view it opens,
  and the next press does. A form a script submits inside an open shadow root that focus has not
  entered, that no key or click has passed through and that holds no node that design-kit reads
  focus through counts as no press either, and so does one inside an open shadow root within a
  closed root that design-kit has not read focus in, so the view it brings takes no focus.
- Back and Forward bring focus to a view only in browsers with the Navigation API, which are Chrome
  and Edge 102 and later, Firefox 147 and later, and Safari 26.2 and later on macOS, iOS and iPadOS.
  Every browser on iOS and iPadOS uses the system's Safari engine, so on a phone kept on iOS 18 none
  of them brings focus on Back. There focus stays where the browser leaves it, which after a router
  swaps the view is usually the page's body, and a screen reader says nothing of the change. A page
  that serves those browsers can say the new view on its status line.
- A Back control on the page that goes back more than a tenth of a second after its press, as after
  a save or an animation, brings no focus to a view drawn for the first time, since design-kit
  cannot tell that Back from the browser's own. There focus stays where the browser leaves it, so a
  page whose control goes back late moves focus itself, with `moveFocus` once the view is drawn.
- A screen reader follows `aria-controls` within one root only, so a panel the page keeps in a root
  around its button's, rather than in the same root, still opens, but a screen reader hears only the
  button's expanded state, and an accessibility check reports the id as missing while it is open.
  The reference asks for each panel in its button's root.
- A toast on the page hands focus back to a closed shadow root's host, which takes none, so a
  visitor whose focus was inside a widget's closed root as the toast took it goes on to the main
  content.
- Safari keeps no scroll position by what is on screen, so in an app's frame on a screen too short
  for it, a phone on its side at a large text size, showing or hiding a toast moves the dock by the
  toast's height there.
- In Chrome, a click on plain text gives focus to a main content with a tabindex of -1, as the skip
  link's markup has, and the next Tab goes to its first control and scrolls the page there. Firefox
  and Safari go on from the click. A page cannot read where Chrome will start the next Tab, and each
  script tried for it left focus on nothing or outside the main content on some pages, so design-kit
  leaves this to Chrome.
- Without script, Chromium and Safari leave a link or a button in a table's frame where it is when
  the keyboard reaches it partly in view. The frame's room at its end brings in one with no more
  than a target's width showing, and `attachTable` brings in the rest.
- Safari focuses a pressed button only where it has a tabindex, so design-kit gives an attached
  panel's button and its corner Close `tabindex="0"` where the page set none, and the panel
  `tabindex="-1"`, so a press anywhere in it leaves focus in it. In Safari's default settings those
  buttons are then stops for Tab where the page's other buttons are not, as with the libraries that
  give their buttons a tabindex. TalkBack and VoiceOver on iOS are walked on a device before a
  release that changes a panel, since a panel that takes focus may be read as one stop.
- In Safari's default settings Tab passes over links and buttons and stops on an element with a
  tabindex, so an [off link row](../packages/design-kit/REFERENCE.md#a-row-that-is-off), which has
  no `href` and takes `tabindex="0"`, is a stop for Tab where the live rows beside it are not.
  Option+Tab, or Tab with Safari's setting to reach each item, reaches every row, and so does a
  screen reader.
- In Safari 26, and probably earlier, Escape in a [panel under its
  button](../packages/design-kit/REFERENCE.md#a-panel-under-its-button) inside a dialog closes the
  dialog too, where the other browsers close the panel alone. WebKit 26.0 and 26.5 were tried and
  fail, and 27.2 is right. design-kit adds no script for an engine already corrected, so the
  reference asks a page to put no panel in a dialog where closing it would lose what a visitor
  typed.
- Safari 17 does not let the keyboard reach a link with no width, so Option+Tab, or Tab with
  Safari's setting to reach each item, passes a `dk-hidden-until-focus` link while it is hidden. A
  screen reader still reads it in its place and follows it, and Safari 18 and later reach it by the
  keyboard. That leaves Macs kept on macOS 12, whose last Safari is 17.6, and iPads kept on
  iPadOS 17. The class is for a link that repeats a way the page already shows, so nothing on the
  page goes out of reach.
- Chrome and Edge 125 to 132, Firefox before 155 and Safari before 27.3 read no number from an
  attribute, so there a [subject's](../packages/design-kit/REFERENCE.md#a-picture-beside-its-facts)
  picture over its facts takes an automatic width and keeps too little room while its file loads, or
  none, and the facts move down once the file arrives. A `picture` element and a video with a poster
  do so in all of them, and an image in Chrome and Edge alone. A `picture` element whose `source`
  carries a `width` of its own does so in every browser. Beside its facts the picture holds its room
  in each of them.
- On a page whose root sets `scroll-behavior: smooth`, Chrome drops the place Back or Forward leads
  to when either is pressed before a scroll to a section has ended. The address changes, and the
  page goes on to where the scroll was going. design-kit adds no script for it, so the reference
  asks a page that links to its own sections to leave smooth scrolling off.
- A part that keeps focus does not see its focused control hidden by a class or a style, or lost
  inside a closed shadow root the part sits outside, so focus stays where the browser leaves it. The
  reference lists each change that is not watched.
- Chrome 125 to 133 lets a page refuse a dialog's close only once, so a dialog attached to stay
  closes on a second Escape or Back there. Chrome 134 and later keep it open by its `closedby`
  attribute.
- The browser tests run in Chromium, and the specs listed in
  [`playwright.config.ts`](../playwright.config.ts) run in WebKit and the current Firefox as well,
  and the file gives the reason each runs there. What Firefox 126 lacks at the floor is known from
  its documented support rather than from a test here.
- No blocking test runs a screen reader. What one would announce is checked through the names, roles
  and states the browser gives it, and a status line through each message added to it, the same
  words said twice put in twice. The VoiceOver tests workflow hears two pages on a Mac on each push
  to main, where a failure turns its run red and blocks nothing, and the screen readers
  themselves are walked by hand, as [Checked by hand](#checked-by-hand) records.
- NVDA is untested with a [pinned site
  header](../packages/design-kit/REFERENCE.md#a-pinned-site-header) and with [a page's
  contents](../packages/design-kit/REFERENCE.md#a-pages-contents).
- The criteria a tool cannot judge, such as whether a heading describes its section or a link's
  words say where it leads, are held by no test here.
- A page that sets its own palette, or the ground of a dark part, answers for the contrast of its
  own pairings.

## Reporting a barrier

If something in design-kit or its site is hard or impossible to use, open an issue with the [bug
template](https://github.com/jasonsdevspace/design-kit/issues/new?template=3-bug.md). Say what you
were trying to do, on which page or with which component, and the browser and any assistive
technology you use. The acceptance criteria and the Effort field are for whoever fixes it, and can
be left empty. It is handled as a bug. A barrier that is also a security issue goes to the [security
policy](../.github/SECURITY.md) instead.
