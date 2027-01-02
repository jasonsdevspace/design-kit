# 13. design-kit's controls ship their behavior as a module a page attaches to their markup

**Status:** accepted, amended in 0.10.0

## Context

Until now the kit ran one script in a visitor's browser, the theme script, and its components drew
markup alone, as record 5 has them. The theme switch and the copy buttons lived in the site's own
script, as record 12 has it, and the portfolio drew a theme toggle and a copy button of its own in
React, so the same contract, the theme saved under the portfolio's key, was kept in three places
with nothing holding them together. Both sites, and any demo, need the same two controls. The site
renders statically with no React in the browser, as record 11 has it, while the portfolio hydrates,
and both pages run under a policy that allows no inline style and scripts only from their own
origin or by the theme script's hash.

At 0.9.8 `StatusProvider` and `useStatus` alone sent 2,896 bytes gzipped, and `useFocusAfterDraw`
with `moveFocus` 2,970, which put a store page's size budgets over. Most of it was not the status line or the request but the
listeners for presses, their frames and their shadow roots, which only focus on arrival reads. They
came two ways: the status hook imported its attach through the entry, which imported the shared
state as a side effect, and every attach's teardown heard the frame its piece sat in, a status
line's among them, through that state. React Aria keeps its announcer apart from its focus and
interaction code for the same reason, so a page that only announces never loads focus management.

## Options

**A. A React component with its own state, and a script for pages without React.** Rejected, since
it is two copies of the behavior, each tried by one of the two sites, which is the drift this record
removes.

**B. A script that builds each control with the DOM, as the site's does.** Rejected, since there is
no markup to print in the reference or to draw on the server, and a React page would have to give
it an element React never touches.

**C. Markup from a component, and a function a page attaches to it.** The components draw markup
alone, as every component does, and a new entry, `@jasonsdevspace/design-kit/controls`, exports a
function for each control that finds its parts by their classes and makes it work.

## Decision

Option C. `ThemeSwitch`, `CopyButton` and `CopyStatus` draw the markup, and `attachThemeSwitch` and
`attachCopyButton` make it work, each returning a function that takes it away again, and
`chooseTheme` saves and draws a choice from anywhere on the page. The markup is hidden until it is
attached, so a visitor without script meets no control that does nothing. Since 0.9.4 the controls
ship in parts: `dist/controls.js`, the file `./controls` resolves to, gathers an internal module for
each piece, and the state two pieces share, the focus the kit hands back, the page going out of
sight and the checked forms, sits in `dist/state.js`, so every part on a page reads one copy. The
focus handback, the focus requests, the lookups and the marks are modules the parts share, and no
piece's module imports another piece's, so a site that loads a piece on one page sends its module to
that page alone, which a single module kept whole in the chunk every page shares could not.

In 0.9.9 nothing runs when the entry is imported, which only gathers the parts, as React Aria's and
Radix's entries do. The state adds one listener as it loads, for the page going out of sight or
coming back, which drops a focus request made while the page is out of sight or before it goes. The
listeners for keys, clicks and submits, which note whether the visitor's last input was a press for
`focusOnArrival`, on the page's document, with one on its window for focus entering a frame, as
record 19 has it, and on a frame's document only while a piece is attached there, sit in
`dist/presses.js`, which only `dist/arrival.js`, the module of `focusOnArrival`, the module of
`useArrivalFocus` and, in 0.9.11, `dist/arrival-presses.js` import. A piece's teardown and the
focus module write the frames and shadow roots their pieces hold to `dist/frames-held.js`, a
registry with no listener, which the presses read as they load and are handed after, so a status
line or a focus request never loads them, and a frame held before them is still heard. Until then
the registry keeps a count for each frame's document and the shadow roots, each held weakly, and
nothing of a piece on the page itself, whose document the presses hear as they load, so a page that
drops a piece without a takedown keeps none of it, as the pieces' own registry, keyed weakly by
element, keeps none. Each React hook imports the modules it uses rather than the entry, so a page
that keeps only a status line sends the line, its teardown and the provider. The package marks
`dist/state.js`, `dist/presses.js` and `dist/arrival-presses.js` as having side effects in its
`sideEffects`, so a bundler keeps their listeners wherever a page imports a module that imports
them, and the listeners wait for a document, so the modules load in Node. Making frame and shadow
root support a page's choice, as React Aria's `enableShadowDOM` is, was turned down, since it would
break pages already drawn in roots and frames without a word. A press made before the presses load
is not heard, so a page whose arrival views load in a later chunk imports the `./arrival-presses`
entry in its first, a module that only imports the presses and exports nothing. In 0.9.11 that
entry replaced the advice to import `focusOnArrival` or `useArrivalFocus` there, since a production
build shakes an unused import of either out with the presses, which it reaches through `./controls`
or `./react`, entries with no side effects. The functions set no style. The choices a switch saves,
`system` and the two themes, are `THEME_CHOICES` in `./theme`, beside the key the theme script
reads, and the theme script itself does not change, so its hash holds.

Since 0.4.0 the switch's markup is its name, a button for the collapsed form, and a div around the
radios that carries the group's role and is named and described by the name and the note, and the
note, and `attachThemeSwitch` wires the button it finds. In a demo's strip on a screen narrower than
20rem, a media query in rem that follows the browser's text size, the sheet shows the button, which
names the choice shown and opens the group under itself, over the page, with the choices one to a
row at a thumb's target. The group is not in the top layer, since the popover attribute that puts it
there was above Firefox 120, the kit's floor when this was written, so it is positioned under the
button with a stacking order of its own. Firefox 126, the floor in 0.9.9, reads the attribute.
Elsewhere the button stays hidden and the group is the row of choices.

Every attach function follows one rule for being called again: it attaches the element once and
returns what it returned the first time. Where it takes options, options given replace the last,
under record 23's rule for which holder's options apply, so a page that means to change them can,
and a call with none leaves them as they were, so another part of a page that attaches the same
element does not undo what the first set. Each call's `signal` holds the piece, which is taken down
a microtask after every signal holding it has aborted, and the piece runs on the options of its
newest holder, as record 23 has it, and a call given a signal already aborted takes nothing and
returns a function that does nothing, as record 22 has it. A dialog attached to stay therefore
still stays when attached again with no options, and a copy button attached again with a new source
copies from it. A part a control cannot work without, such as a stepper's buttons, a toast's status
line, its action and its close button, since any message may carry an action, or a table's frame,
throws an error that names it, so a page that left one out learns of it where it first attached,
under a signal already aborted too, while a control already attached is handed back as it is, as
record 22 has it. A part it can do without, such as a stepper's status line, is skipped. A theme
switch with no choices yet is the one exception: it is left hidden and returns a function that does
nothing, so a page that attaches it before its choices are drawn can attach it again once they are.

What an attach returns is what a page calls next. The switch, the copy button, the stepper, a
table's frame, a group the arrow keys move through, a busy button and progress return their detach.
The toast, the dialog and the status line return what shows, opens or says, as record 15 has it, a
form what refuses it, and a panel's button both what opens or closes the panel and its detach. Each
is also taken down by its `signal`, which record 22 has every attach take, so a page takes down any
piece the same way whatever its attach returns.

In 0.9.12 an inert picture draws a control as it is once attached, by the sheet alone, since no
script attaches a picture. The rule for hidden leaves out a theme switch, a copy button and a
stepper's buttons inside an `inert` `dk-picture`, so each takes its own display, and a later
important rule hides there what an attach would hide, a read-only stepper's buttons and the
switch's line for a visitor without script. A copy button marked `data-waits` shows in a picture
rather than keeping an empty room. The rules are keyed on `inert`, so a picture a page forgot to
make inert keeps its controls hidden rather than drawing controls that look live and do nothing,
and the rule for hidden holds no `:has()`, as its comment promises. The switch's markup checks
System for the same reason, as record 39 has it, so a picture shows the choice a first visit's
switch does. A later important rule giving each control a display of its own was turned down, since
three displays would have to keep in step with each piece's own and a copy button in a row of
commands would take the wrong one. So was `display: revert-layer !important`, whose fallback
through the important layers is hard to read and to test. Record 39 says why a choice drawn by the
sheet was turned down. A live control is untouched, and a picture a page attaches by mistake draws
the same, since its takedown hides what the picture shows again.

In 0.9.22 a theme switch can be marked `data-waits` as a copy button is ([#1656]). A demo's footer
may hold the switch, and where that footer stands at the foot of a page shorter than the screen, the
row the switch takes as it shows would move the footer up. Marked, it keeps its room out of sight
until it is attached, on a screen where script runs, and in an inert picture it shows as a marked
copy button does. `attachThemeSwitch` clears the mark as it shows the switch, so one taken down
leaves no gap. A room copy beside the switch, as a site's header writes, was turned down, since in a
footer the switch's own markup is already its final size and the copy would be a second switch in
the page. So was keeping the room of every hidden switch in
a footer, since one taken down or hidden on purpose would leave a gap. In a site's header the room
copy stays, and the switch there goes unmarked.

## Consequences

- The kit runs a second script in the browser, on a page that attaches a control, and its weight is
  held to a budget.
- What a page shows of the theme is kept in the module, once for the page, so every switch on it,
  and a page's own call to `chooseTheme`, show one choice. A choice the browser will not save is
  held there until the page is left, and drawn again after the theme script draws from storage on a
  change of the system's scheme or a page restored by Back.
- A page attaches a control after it is in the page, which the markup's hidden state makes safe to
  do late. A React page attaches a form, a busy button, progress and a group of cells, draws the
  status line with `StatusProvider`, which `useStatus` finds, and moves focus through a kit hook, as
  record 20 has it, and attaches the other controls in an effect of its own.
- The site and the portfolio take the controls from the kit once a version carries them, and their
  own copies go.
- A page that writes the switch by hand writes the button and the div around the radios as the
  reference shows, since the attach function finds both by class, and a page that finds the group
  by its role finds the div. A page that stacks something over the strip at its own order can cover
  the open choices, which a top layer would have put above.
- A press on the button or on a choice cancels its default as it begins, so it moves no focus,
  since a browser that gives a pressed button no focus would blur the open choices first, and the
  choices close where they are only when focus leaves the switch or on a tap outside it. The page's
  lifted pointers are heard only while the choices are open, before any handler of the page's can
  stop them, so a swipe beside the choices, which the browser cancels as a scroll, leaves them open
  for a touch to scroll to. A switch with no choices yet is left hidden and unattached.

## The size audit of 0.6.0

For 0.6.0 the package was measured part by part, and the package record now shows the figures: each
piece by what the three sheets save without its rules, and each function by what it costs a page
alone and added to every other. The types and the README are measured apart from what reaches a
browser, in the record's last table.

What the audit found larger than it needed to be went: the plain height a browser without the
dynamic one read before each `dvh`, which no browser at the kit's floor needs, two blocks for one
short screen in the app's frame and two rules for one selector there, now one each, and the list of
listeners the theme switch and the stepper each took away one by one, now one signal each. What it
found and kept, with why:

- The room kept for a toast, written once for each count of rows, since a page's script sets no
  style the kit could read and gzip already sends the repeats for little. Since record 27 the room
  in an app's frame is told by `data-toast-rows` on the frame, a mark `attachToast` writes there as
  a page's markup writes `data-empty` on a live callout, in place of a `:has()` on the frame, and
  each count of rows is still a rule of its own.
- The theme switch's collapsed form, since a phone reaches it whenever its reader sets a large text
  size, not only on a screen under 320px.
- The strip's rules, whose likeness to others gzip already sends for nothing.
- The tokens no sheet reads, since the theme contract of record 4 promises them to a page.
- The `dk-toast-shown` class set beside `data-shown`, which the reference promises a page.

The app's pieces stay in the components sheet and the controls module. A sheet of their own would
spare a page with no app a little over 2 KB, sent once and then cached, and cost an app's page a
second sheet that holds back its first paint, and a module of their own would spare a page nothing,
since a bundler already sends only the functions a page imports.

## The budgets

The budgets are set from the audit by one rule: what the sheets, and the controls as a bundler sends
every function, weigh, with room for one more piece or function of the usual size, the median of
the costs the package record tables, rounded up to the next quarter of a kilobyte. The audit kept
the sheets at 9 KB and set the controls at 6.25 KB, from the 7 KB that counted the theme script,
which a bundler drops from the controls and a page puts inline in its head, and which is held to
1 KB of its own.

A budget is set again by the same rule once something takes the sheets or the controls past it, and
since 0.9.0 also once a release measured whole, as the audit was, or a change within one leaves less
room under it than a piece or function of the usual size, so the next one of the usual size fits.
Before then a budget stayed until something outgrew it, so the sheets at 0.8.4, 10,916 bytes with a
median piece of 165, and the controls at 0.8.5, 7,661 bytes with a median function of 657, each left
less room than that and kept their budgets of 10.75 KB and 7.5 KB. For 0.8.0 and 0.9.0 the sheets
were measured with a prototype of every piece planned for the release, its rules formatted as the
sheets are, so the budget was raised once for pieces that land one at a time, and a piece that lands
heavier than its prototype and outgrows that says so with its figures.

Each row below sets a budget, the audit's first and each raise after it. It names what took the
budget past it, or left less room under it than one more of the usual size where it says too little
room was left, and gives what the whole weighed then, gzipped as the budget's test measures it, the
median piece or function, and the budget set. The figures of 0.6.0 and 0.7.0, which the record did
not give when those budgets were set, are measured from those releases' commits by the budget tests'
own functions, with the medians the package record gave at each.

| Release | What set it                                                                     | Sheets together | Median piece | Budget set |
| ------- | ------------------------------------------------------------------------------- | --------------- | ------------ | ---------- |
| 0.6.0   | The size audit                                                                  | 8,947 bytes     | 186 bytes    | 9 KB       |
| 0.7.0   | A toast's group of buttons and a table frame's shade                            | 9,235 bytes     | 210 bytes    | 9.25 KB    |
| 0.8.0   | A prototype of the release's planned pieces, from 9,432 bytes                   | 10,220 bytes    | 177 bytes    | 10.25 KB   |
| 0.8.2   | A tile's inset in a panel, a corner Close and a picture at its content's height | 10,695 bytes    | 193 bytes    | 10.75 KB   |
| 0.8.6   | A grid of buttons dropping to a column count that divides its cells             | 11,394 bytes    | 169 bytes    | 11.5 KB    |
| 0.9.0   | A prototype of the release's planned pieces, from 11,398 bytes                  | 12,112 bytes    | 169 bytes    | 12 KB      |
| 0.9.0   | Those pieces landed, 113 bytes over the prototype, with too little room left    | 12,225 bytes    | 144 bytes    | 12.25 KB   |
| 0.9.4   | A busy button's dots                                                            | 12,555 bytes    | 156 bytes    | 12.5 KB    |
| 0.9.4   | A field held to the measure, with too little room left                          | 12,661 bytes    | 155 bytes    | 12.75 KB   |
| 0.9.4   | The root's room written in em, with too little room left                        | 12,909 bytes    | 181 bytes    | 13 KB      |
| 0.9.4   | A read-only value of words sized to its value, with too little room left        | 13,149 bytes    | 183 bytes    | 13.25 KB   |

| Release | What set it                                                                              | Every function | Median function | Budget set |
| ------- | ---------------------------------------------------------------------------------------- | -------------- | --------------- | ---------- |
| 0.6.0   | The size audit                                                                           | 5,777 bytes    | 600 bytes       | 6.25 KB    |
| 0.8.4   | `attachPanel`, and the fixes for an off button and a button attached later               | 6,898 bytes    | 668 bytes       | 7.5 KB     |
| 0.9.0   | A stepper's range in words, its limits said, and a page's words and line                 | 8,112 bytes    | 655 bytes       | 8.75 KB    |
| 0.9.0   | `moveFocus`, and `attachRoving` for a group's cells                                      | 10,372 bytes   | 650 bytes       | 11 KB      |
| 0.9.0   | `attachForm`, which refuses a form, and `attachBusy`                                     | 11,524 bytes   | 672 bytes       | 12 KB      |
| 0.9.0   | `attachProgress` and its polite words                                                    | 12,340 bytes   | 622 bytes       | 12.75 KB   |
| 0.9.0   | `attachForm` checking the browser's constraints, as record 21 has it                     | 15,034 bytes   | 620 bytes       | 15.5 KB    |
| 0.9.0   | `focusOnArrival`, which tells a press from a key that moves                              | 16,730 bytes   | 608 bytes       | 17 KB      |
| 0.9.0   | The release measured whole, with too little room left                                    | 16,985 bytes   | 622 bytes       | 17.25 KB   |
| 0.9.3   | Record 22's helper under the theme switch and the copy button, with too little room left | 17,532 bytes   | 586 bytes       | 17.75 KB   |
| 0.9.3   | The other attaches moved onto the helper                                                 | 18,269 bytes   | 606 bytes       | 18.5 KB    |
| 0.9.3   | Record 23's holders, with too little room left                                           | 18,553 bytes   | 635 bytes       | 18.75 KB   |
| 0.9.3   | One rule for handing focus back, with too little room left                               | 18,638 bytes   | 641 bytes       | 19 KB      |
| 0.9.3   | A handback that takes an SVG element as well as an HTML one, with too little room left   | 18,975 bytes   | 636 bytes       | 19.25 KB   |
| 0.9.3   | Focus falling to the body and followed into a frame, with too little room left           | 19,222 bytes   | 624 bytes       | 19.5 KB    |
| 0.9.3   | A control kept clear inside a frame of the page's own origin, with too little room left  | 19,609 bytes   | 633 bytes       | 20 KB      |
| 0.9.4   | A dated field's limit in words a visitor reads                                           | 20,708 bytes   | 649 bytes       | 21 KB      |
| 0.9.4   | A toast's mark on its frame, with too little room left                                   | 21,112 bytes   | 653 bytes       | 21.25 KB   |
| 0.9.4   | A stepper quiet as its form refuses it, with too little room left                        | 21,224 bytes   | 644 bytes       | 21.5 KB    |
| 0.9.4   | A focus request dropped as the page leaves sight, with too little room left              | 21,506 bytes   | 643 bytes       | 21.75 KB   |
| 0.9.4   | Letters shown as a stepper is left and its field named, with too little room left        | 21,677 bytes   | 654 bytes       | 22 KB      |
| 0.9.4   | A stepper's error held back while a press outside it is down, with too little room left  | 22,087 bytes   | 645 bytes       | 22.25 KB   |
| 0.9.4   | Limit and step words as the field reads them, with too little room left                  | 22,260 bytes   | 649 bytes       | 22.5 KB    |
| 0.9.4   | F8 reaching a toast's action, as record 29 has it, with too little room left             | 22,519 bytes   | 741 bytes       | 22.75 KB   |
| 0.9.4   | Focus read through frames by one view, with too little room left                         | 23,184 bytes   | 672 bytes       | 23.5 KB    |
| 0.9.4   | The pieces and the hooks reading focus inside a frame, with too little room left         | 23,426 bytes   | 678 bytes       | 23.75 KB   |
| 0.9.4   | A frame heard as focus enters and its next page, with too little room left               | 23,956 bytes   | 668 bytes       | 24.25 KB   |
| 0.9.5   | A panel found from its button's root and heard on a closed shadow root                   | 24,863 bytes   | 675 bytes       | 25 KB      |
| 0.9.5   | What follows a panel walked in the order the page draws it, with too little room left    | 25,728 bytes   | 653 bytes       | 26 KB      |
| 0.9.5   | The release measured whole, with too little room left                                    | 26,537 bytes   | 664 bytes       | 26.75 KB   |
| 0.9.6   | The controls measured minified, as a site's production build sends them                  | 18,088 bytes   | 474 bytes       | 18.25 KB   |

Every 0.9.4 and 0.9.5 row of these tables is measured at the commit on main that set its budget, the
rows for the release measured whole at the commit that settled it, the controls from the package
laid out as npm ships it, each with one median, the upper of the middle two costs
where their count is even. Measured so, a busy button's dots took the sheets past 12.25 KB and a
dated field's limit in words took the controls past 20 KB, rather than only leaving too little room,
and a toast's mark on its frame, with room for a function of the usual size, came to 21,765 bytes,
five past the 21.25 KB it set, so the rule asked 21.5 KB there, which the next row set.

Between the last raises of 0.9.3, a cleanup of the status line brought the controls from 18,269
bytes to 18,117, which record 23's holders took to 18,553. Record 22's helper took them from 17,331
bytes. The sheets at 0.8.4 held its bands, its icon sizes and the app frame's named sides, and the
controls at 0.8.5 held a panel's focus on closing, as record 19 has it, and a toast's buttons given
their tabindex. The raise of 0.8.0 also brought three parts into the package record, the site's
header, the content page and the icon. The grid of 0.8.6 works out a column's width at each count
from two to six in the sheet, since no page media query may do it. The prototype of 0.9.0 held a
dock row for a compact action, a busy button, a region that is loading, a mark for a required or
optional field, the stack's steps, a split row, a note, a large numeral, progress, a read-only
field, an empty state and a hero beside its picture, and the package record measures the pieces as
they ship. The controls measured whole for 0.9.0 held a stepper's own `say` and the lookups that
find a piece's parts inside a shadow root. The other attaches moved onto record 22's helper in 0.9.3
were the status line, the toast, the form, the panels and the rest, and the one rule for handing
focus back, shared by the toast, the dialog and the panels, came with a focus request asked before a
handback still landing and a toast that forgets focus a visitor moved while it is off the page.

Since 0.9.4 three entries of the controls carry budgets of their own beside the whole, because a
page pays for the functions it imports and no page imports every one. They are the module imported
bare, which sends the listeners it adds as it loads, and the attaches that send the least and the
most alone, `attachTable` and `attachForm`. Each is measured from the package laid out as npm ships
it, as the package record measures a function alone, so a bundler reads the manifest's
`sideEffects` and keeps the module's listeners on a bare import. From 0.9.4 every budget of the
controls, the whole and each entry, is measured from that layout, with one median. Each budget is
set and set again by the rule above, its size with room for one more function of the usual size,
rounded up to the next quarter of a kilobyte. The median function comes from the same layout. A
function's cost is what every function sends less what every other sends without it, the costs are
sorted, and the median is the middle cost, or the upper of the middle two where the count is even.
Measured so at 0.9.4, every function comes to 21,541 bytes with a median function of 637, which
fits the whole's budget of 21.75 KB, so it stays.

| Release | Entry                    | What set it                                     | Sent         | Median function | Budget set |
| ------- | ------------------------ | ----------------------------------------------- | ------------ | --------------- | ---------- |
| 0.9.4   | The module imported bare | The first budget for an entry                   | 706 bytes    | 637 bytes       | 1.5 KB     |
| 0.9.4   | `attachTable` alone      | The first budget for an entry                   | 2,016 bytes  | 637 bytes       | 2.75 KB    |
| 0.9.4   | `attachForm` alone       | The first budget for an entry                   | 8,632 bytes  | 637 bytes       | 9.25 KB    |
| 0.9.4   | `attachForm` alone       | Limit and step words, with too little room left | 8,879 bytes  | 649 bytes       | 9.5 KB     |
| 0.9.4   | `attachForm` alone       | One view of focus, with too little room left    | 9,204 bytes  | 672 bytes       | 9.75 KB    |
| 0.9.4   | `attachForm` alone       | A form in a frame, with too little room left    | 9,389 bytes  | 678 bytes       | 10 KB      |
| 0.9.4   | The module imported bare | Presses in a frame, with too little room left   | 868 bytes    | 680 bytes       | 1.75 KB    |
| 0.9.4   | `attachTable` alone      | Presses in a frame, with too little room left   | 2,163 bytes  | 680 bytes       | 3 KB       |
| 0.9.4   | The module imported bare | Frames on entry, with too little room left      | 1,433 bytes  | 668 bytes       | 2.25 KB    |
| 0.9.4   | `attachTable` alone      | Frames on entry, with too little room left      | 2,699 bytes  | 668 bytes       | 3.5 KB     |
| 0.9.4   | `attachForm` alone       | Frames on entry, with too little room left      | 9,908 bytes  | 668 bytes       | 10.5 KB    |
| 0.9.5   | `attachForm` alone       | Presses in a closed root, too little room left  | 10,763 bytes | 668 bytes       | 11.25 KB   |
| 0.9.5   | The module imported bare | The release whole, with too little room left    | 1,925 bytes  | 664 bytes       | 2.75 KB    |
| 0.9.5   | `attachTable` alone      | The release whole, with too little room left    | 3,175 bytes  | 664 bytes       | 3.75 KB    |
| 0.9.5   | `attachForm` alone       | The release whole, with too little room left    | 11,075 bytes | 664 bytes       | 11.5 KB    |
| 0.9.6   | `attachTable` alone      | 3 bytes left, then an embed's next page past it | 3,884 bytes  | 638 bytes       | 4.5 KB     |
| 0.9.6   | `attachForm` alone       | 5 bytes left, then a WebKit frame guard past it | 11,780 bytes | 638 bytes       | 12.25 KB   |
| 0.9.6   | Every function           | Measured minified, as a site sends it           | 18,088 bytes | 474 bytes       | 18.25 KB   |
| 0.9.6   | The module imported bare | Measured minified, as a site sends it           | 1,763 bytes  | 474 bytes       | 2.25 KB    |
| 0.9.6   | `attachTable` alone      | Measured minified, as a site sends it           | 2,608 bytes  | 474 bytes       | 3.25 KB    |
| 0.9.6   | `attachForm` alone       | Measured minified, as a site sends it           | 7,985 bytes  | 474 bytes       | 8.5 KB     |

In 0.9.6 every budget of the controls came to be measured on the controls minified as a site's
production build minifies them, where it had taken them with only their comments and blank lines
out. Every site that uses the kit minifies its production bundle, so a local's long name and the
indentation were bytes no visitor downloads, a fix could go over a budget by a few bytes a minifier
would take out, and renaming a local changed what a budget said without changing what a page sends.
The measure builds with Vite's own minifier, Oxc, the default of a production build, and with the
options Vite hands the bundler for a site's pages, which print the code tight and drop every
comment. Vite minifies a library in ES modules without printing the code tight, which is not what a
page sends, so the measure takes the site's options. Until 0.9.19 the package shipped readable
modules with their comments, and since then without them, which a site's bundler minifies along with
its own code. Measured so, the median function came to 474 bytes where it was 638, every function to
18,088 bytes where it was 27,270, the module imported bare to 1,763 where it was 2,647,
`attachTable` alone to 2,608 where it was 3,884 and `attachForm` alone to 7,985 where it was 11,780,
and every budget was set again by the rule from those figures, lower, as the rows for 0.9.6 give,
the whole's in this table and beside it in the table of every function. The rows before them were
measured without comments and stay as measured.

In 0.9.5 the module imported bare grew from 1,433 bytes to 1,925, and `attachTable` alone with it,
since the listeners it adds as it loads now hear submits inside open shadow roots and look for focus
through frames of another origin, both of which must run before any piece loads. The code that
hears a closed shadow root, which only a piece that holds a node calls, sits in the focus module,
so a page that attaches nothing never loads it.

In 0.9.4 the kit's words for a failure moved out of the controls module into an internal one, which
took every function from 21,739 bytes to 21,832 and `attachForm` alone from 8,678 to 8,705, and left
the module imported bare and `attachTable` alone as they were. The words themselves did not grow,
but a bundler puts an imported module's code ahead of the module that imports it, beyond gzip's
window from the form code they share text with, and both budgets keep more room than the median
function, so neither is set again.

In 0.9.4 the controls moved into a module for each piece behind the same entry, with their shared
state in one module, which took every function from 22,519 bytes to 22,435, the module imported bare
from 706 to 729, `attachTable` alone from 2,012 to 2,036 and `attachForm` alone from 8,879 to 8,871,
with a median function of 666 bytes where it was 741, measured after F8 reached a toast's action. No
code changed, but each module a page reaches adds its own imports, and a function a page leaves out
takes the imports of the module it alone reaches with it. Every budget keeps more room than that
median, so none is set again.

From 0.9.6 size-limit holds every budget but the theme script's, and the median rule is retired.
Its library preset bundles what a page imports from the built package with Rolldown, minifies it
with Oxc and gzips it, and CI fails past a limit. The tables above stay as the ledger of what the
median rule set. The controls' limits were set once from that measure, the size and a tenth more
rounded up to the next quarter of a kilobyte, but never above the budget each replaced: every
function at 18,064 bytes under 18.25 KB, the module imported bare at 1,778 under 2 KB,
`attachTable` alone at 2,602 under 3 KB and `attachForm` alone at 7,951 under 8.5 KB.

The sheets' budget changed measure. The three sheets together, without their comments, held to
13.25 KB, are replaced by a limit on each sheet as the package ships it, so a comment counted, until
the build took every comment out in 0.9.17. Each limit is the next quarter of a kilobyte above the
sheet's size, with `components.css` one step higher so an edit has room: `tokens.css` at 7,069 bytes
under 7 KB with 99 to spare, `base.css` at 3,143 under 3.25 KB with 185 and `components.css` at
38,901 under 38.25 KB with 267.

Later in 0.9.6 the controls came to hear a frame of the page's origin only while a piece is attached
in it, and dropped the walk into frames of another origin, which took every function from 18,064
bytes to 17,422, the module imported bare from 1,778 to 1,077, `attachTable` alone from 2,602 to
2,090 and `attachForm` alone from 7,951 to 7,312. The three entries' limits were set again by the
same measure, lower: the module imported bare to 1.25 KB, `attachTable` alone to 2.25 KB and
`attachForm` alone to 8 KB. Every function's stays at 18.25 KB, since the size and a tenth more
would pass it.

In 0.9.7 the table frame and code block, the reference's panel and tab bar fixes, the content
page's subheading, a band set apart, the hero's title and the strip together took `components.css`
from 38,903 bytes to 39,240, past 38.25 KB. Its limit rose one step, to 38.5 KB, with 184 to spare.

In 0.9.8 tiles with a picture beside the words, the strip's room for its switches and a quiet
mark that ends a row, with its ring centered on it, together took `components.css` from 39,240
bytes to 39,600, past 38.5 KB. Its limit rose one step, to 38.75 KB, with 80 to spare. A title kept
whole beside a row's picture then took it to 39,678, and hidden text taking no width brought it
back to 39,652, with 28 to spare.

In 0.9.8 a look working out its own spacing took `tokens.css` from 7,162 bytes to 7,394, past 7 KB.
Its limit rose one step, to 7.25 KB, with 30 to spare.

In 0.9.8 hidden text taking no width, with the comment that says why, took `base.css` from 3,304
bytes to 3,369, past 3.25 KB. Its limit rose one step, to 3.5 KB, with 215 to spare.

In 0.9.9 every step between neighbors passing over a piece out of sight, with a code block, the
titles of a code block and a table and a list of steps carrying no margin of their own, took
`components.css` from 39,652 bytes to 40,404, past 38.75 KB. The next step above it, 39.5 KB,
would leave 44 to spare, under the median piece of 183 bytes the record last gave, so the limit rose
to the step after, 39.75 KB, with 300 to spare.

In 0.9.9 a field came to report its longest word to a frame that sizes it by its content, with a
checkbox field's label in a list of choices, as record 34 has it, which took `components.css` from
40,404 bytes to 40,914, past 39.75 KB. The next step above it, 40 KB, would leave 46 to spare,
under the median piece of 183 bytes, so the limit rose to the step after, 40.25 KB, with 302 to
spare.

A choice's words came next to give way to the choice's width and break a long word, a marked
choice's words spanning its box's column, and a callout to keep its longest word inside it, as
record 33 has it, which took `components.css` from 40,914 bytes to 41,243, past 40.25 KB. The next
step above it, 40.5 KB, leaves 229 to spare, over the median piece of 183 bytes, so the limit rose
to it. The box then keeping its stacking inside the choice, and a piece out of sight after the words
counting as nothing, took it to 41,336, with 136 to spare.

A dialog that comes in from the side then took `components.css` from 41,370 bytes to 41,945, past
40.5 KB. Its limit rose to 41.5 KB, with 551 to spare, one limit set for the side panel, a link
hidden until it is focused and a button that marks the current page together, so each of the three
lands under it whichever comes first.

In 0.9.9 the presses moved out of the state into a module that only focus on arrival loads, and
the entry came to only gather the parts. Every function went from 17,491 bytes to 17,729,
`attachTable` alone from 2,180 to 1,202 and `attachForm` alone from 7,321 to 6,629, and their limits
stay as they were. The module imported bare sends nothing now, so its entry is replaced by
`focusOnArrival` alone, and entries for what a React page pays join it, each with React left out.
Each new limit is set by the rule above, the size and a tenth more rounded up to the next quarter of
a kilobyte.

| Entry                                                                    | Before      | Sent        | Limit   |
| ------------------------------------------------------------------------ | ----------- | ----------- | ------- |
| `StatusProvider` and `useStatus` alone                                   | 2,896 bytes | 1,902 bytes | 2.25 KB |
| `useFocusAfterDraw` and `moveFocus`                                      | 2,970 bytes | 2,251 bytes | 2.5 KB  |
| `useArrivalFocus` alone                                                  | 3,549 bytes | 3,721 bytes | 4 KB    |
| `focusOnArrival` alone                                                   | 3,073 bytes | 3,337 bytes | 3.75 KB |
| The status hooks, `useFocusAfterDraw` and `moveFocus`                    | 4,341 bytes | 3,611 bytes | 4 KB    |
| The status hooks, `useFocusAfterDraw`, `moveFocus` and `useArrivalFocus` | 5,080 bytes | 5,362 bytes | 6 KB    |

The status hooks with the focus pair send 3,611 bytes together against 4,153 for the two apart,
since what they share, the teardown and the registry of held frames, is counted once. The set a
store page uses with focus on arrival as well sends 5,362 bytes, 282 more than before, which the
registry and the imports and exports of the modules split apart cost, since it still sends the
presses.

In 0.9.9 a button grid came to count only the keys in sight when it picks its columns, which took
`tokens.css` from 7,394 bytes to 7,598, past 7.25 KB. Each count names the list of what is out of
sight, twice in each rule, once for the key at that place and once for none past it. The shorter
form, a single `:has()` matching the key at that place that is also the last in sight, would name
the list once less, but the sheet already says Safari does not count again as a last key comes and
goes. The next step above it, 7.5 KB, would leave 82 to spare, under the median piece of 183 bytes,
so the limit rose to the step after, 7.75 KB, with 338 to spare.

In 0.9.9 a view that loads after a press came to compare focus with where it was at the press, as
record 19 has it, with the control a press activates kept rather than what it landed on, a press
letting go of what it was made on at the next input, Back and Forward heard through the Navigation
API, and a Back control on the page keeping its own press, which took `useArrivalFocus` alone from
3,771 bytes to 4,171, past 4 KB. The size and a tenth more, 4,589 bytes, rounded up to the next
quarter of a kilobyte gives 4.5 KB, with 437 to spare.

In 0.9.9 a button marked current came to be drawn as a place, with its forms, its busy dots and
its place among the chosen in forced colors, as record 6 has it, which took `components.css` from
41,370 bytes to 41,609, past 40.5 KB, with a comment over an app's places cut to its reason in one
line, which saved 41. The next step above it, 40.75 KB, would leave 119 to spare, under the median
piece of 183 bytes, and a link hidden until it is focused and a dialog that comes in from the side
add to the same sheet beside it, so the limit rose once for the three, to 41.5 KB, with 887 to
spare.

In 0.9.9 every callout came to be drawn through a client component and a hook of its own, which
hold back the words a live callout mounts with. That took `Callout` alone from 643 bytes to 924.
`./react` had held its markup to no limit, so an entry for `Callout` alone joins the others, with
React left out. The size and a tenth more, 1,017 bytes, rounded up to the next quarter of a kilobyte
gives 1 KB, with 100 to spare. The callout then came to tell words it showed from new ones as it is
given `live`, which took it to 1,003, with 21 to spare.

Together, the button marked current, the dialog that comes in from the side and a link hidden until
it is focused took `components.css` to 42,318 bytes, under 41.5 KB with 178 to spare, and the
comments rewritten for the new floor took it back to 42,248. A row and an empty state kept inside a
table's frame in its outer cells then took it to 42,391, still within 41.5 KB but with 105 to spare,
under the median piece of 183 bytes, with more of the batch's table rules to come. The batch's
design sized the sheet for them once, so the limit rose in that pull request, one step, to 41.75 KB,
with 361 to spare. A link hidden until it is focused passed over as a piece out of sight, and a
theme switch and a focused tile's ring kept inside a table's frame in its outer cells, then took it
to 42,632.

In 0.9.9 a table's outer cells, its pinned column and its frame's room for that column came to be
found by the table's `dir`, as record 35 has it, which took `components.css` from 42,632 bytes to
42,843, past 41.75 KB. The next step above it, 42 KB, would leave 165 to spare, under the median
piece of 183 bytes, so the limit rose to the step after, 42.25 KB, with 421 to spare, its size and
limit at 0.9.9. Size-limit gzips at the highest level, so the package record, which gzips at Node's
default, shows each sheet a little larger.

At 0.9.9 each entry size-limit holds sends the following, measured from the package as npm ships
it, against 0.9.8 with the same entries.

| Entry                                                                    | 0.9.8        | 0.9.9        | Limit    |
| ------------------------------------------------------------------------ | ------------ | ------------ | -------- |
| Every function                                                           | 17,422 bytes | 18,621 bytes | 18.25 KB |
| `attachTable` alone                                                      | 2,090 bytes  | 1,263 bytes  | 2.25 KB  |
| `attachForm` alone                                                       | 7,312 bytes  | 6,896 bytes  | 8 KB     |
| `StatusProvider` and `useStatus` alone                                   | 2,896 bytes  | 2,185 bytes  | 2.25 KB  |
| `useFocusAfterDraw` and `moveFocus`                                      | 2,970 bytes  | 2,352 bytes  | 2.5 KB   |
| `useArrivalFocus` alone                                                  | 3,549 bytes  | 4,171 bytes  | 4.5 KB   |
| `focusOnArrival` alone                                                   | 3,073 bytes  | 3,791 bytes  | 3.75 KB  |
| The status hooks, `useFocusAfterDraw` and `moveFocus`                    | 4,341 bytes  | 3,974 bytes  | 4 KB     |
| The status hooks, `useFocusAfterDraw`, `moveFocus` and `useArrivalFocus` | 5,080 bytes  | 6,106 bytes  | 6 KB     |
| `Callout` alone                                                          | 643 bytes    | 1,003 bytes  | 1 KB     |
| `tokens.css`                                                             | 7,394 bytes  | 7,628 bytes  | 7.75 KB  |
| `base.css`                                                               | 3,369 bytes  | 3,470 bytes  | 3.5 KB   |
| `components.css`                                                         | 39,652 bytes | 42,843 bytes | 42.25 KB |

A limit rises in a pull request that fails it, which gives the size before and after, or once in a
batch, in the pull request where the batch's design sets the size, which gives the size it is set
for.

In 0.9.11 a batch of three button changes, the arrow on a button for the current page, a small
text button with every text button at its words' width, and a button that fills its container,
came to more than 42.25 KB once its design was amended. Its rules were merged and shortened where
they did the same thing, and the batch's design then set the limit once, one step to 42.5 KB, in the
pull request for the small text button. That took `components.css` from 42,850 bytes to 43,108 on
its own, and to 43,352 after the current button's arrow, with 168 to spare under 42.5 KB, less than
the median piece of 183 bytes, before the button that fills its container.

In 0.9.11 the presses came to ship as an entry of their own, `./arrival-presses`, which a page
whose arrival views load in a later chunk imports bare in its first. No code a page already sends
changed, so no limit moves, and an entry for the presses imported bare joins the others. Its limit
is set by the rule above, the size and a tenth more, 1,958 bytes, rounded up to the next quarter of
a kilobyte, which gives 2 KB with 268 to spare. The advice it replaced meant to send `focusOnArrival`
alone, 3,791 bytes.

| Entry                                           | Before | Sent        | Limit |
| ----------------------------------------------- | ------ | ----------- | ----- |
| The presses for focus on arrival, imported bare | none   | 1,780 bytes | 2 KB  |

In 0.9.11 the second batch of pieces came to more than 42.5 KB in its design, from the 43,436 bytes
of 0.9.11-rc.0. Its sheet rules are room copy that keeps a part's place outside the strip ([#1116]),
a muted line at the body size ([#1117]), an eyebrow that keeps its case ([#1120]), a footer held at
the foot of a short page ([#1123]), the room a content page keeps at its end ([#1124]), a styled
description list ([#1126]), figures of one width ([#1128]), a picture shown in one theme only
([#1129]), and a field that takes its measure without a wrapper ([#1149]). Applied together they add
1,015 bytes, more than the 928 they add one by one, since the compressor finds less to share between
them, and the picture in one theme adds 438 of those, 298 of it for its entries in every list of
pieces out of sight. With every sheet change of the batch applied, `components.css` comes to 44,451
bytes. The first step that holds it, 43.5 KB, would leave 93 to spare, under the median piece of 183
bytes, so the limit rose to the step after, 43.75 KB, with 349 to spare, as it did at 39.75, 40.25
and 42.25 KB. A summary kept at the target size ([#1148]) sits in `base.css`, and takes it from
3,470 bytes to 3,547. Its limit of 3.5 KB would leave 37 to spare, under the median piece, so its
limit rose by the same rule to 3.75 KB, with 293 to spare. The batch's design set both limits once,
in a pull request of its own ahead of the batch, so each piece's pull request is measured against
the same limits.

The batch's build and review then grew the sheet past the limit with no new scope. The fixes to the
footer held at the foot of a short page ([#1123]), for a shown toast's room and for a plain page,
added 384 bytes, and the room a content page keeps at its end ([#1124]), amended so a link hidden
until focus still moves nothing, about 220. With every pull request of the batch merged together,
`components.css` comes to 44,946 bytes, 146 over 43.75 KB. The first step that holds it, 44 KB,
would leave 110 to spare, under the median piece of 183 bytes, so by the same rule the limit rose to
the step after, 44.25 KB, with 366 to spare. The theme entries of a picture shown in one theme only
([#1129]), 63 bytes, and a field's measures ([#1149]) take `tokens.css` to about 7,823 bytes, which
leaves 113 to spare under 7.75 KB, under the median piece, so by the same rule its limit rose one
step, to 8 KB, with about 369 to spare. As released in 0.9.11-rc.1, after the batch's last pull
requests, `components.css` is 44,977 bytes with 335 to spare and `tokens.css` 7,886 with 306.

In 0.9.11 the third batch of pieces, a card that is not a link ([#1118]), a tile with actions that
is not a link ([#1144]), a one-line command block with its copy button ([#1132]), a band's heading
with its action at the end of the row ([#1142]), tools in the site header ([#1162]), a link hidden
until focus kept to its width on a tab bar page ([#1167]), and a detail line under a table's header
cell with a muted cell ([#1127]), together take `components.css` from 44,977 bytes to 45,826 with
every sheet change of the batch applied at once, 2 over 44.75 KB. The first step that holds it, 45
KB, leaves 254 to spare, over the median piece of 183 bytes, so by the same rule the limit rose to
45 KB. It rose in a pull request of its own ahead of the batch, so no pull request of the batch
fails on size whatever order they merge in.

Review then grew two of those pieces past their designs. The tools in the site header came to hang
their open list from the button and take a row of their own on a phone, and the tile with actions
came to hold a copy button's room only when its markup asks with `data-waits`. With every piece but
the command block merged at once, `components.css` measured 46,105 bytes, 25 over 45 KB, and the
command block's design adds 289 more, about 46,394. The next step, 45.25 KB, would not hold it, and
45.5 KB leaves about 198 to spare, over the median piece of 183 bytes, so the limit rose once for
the rest of the batch to 45.5 KB, again in a pull request of its own.

In 0.9.11 the fixes to a polite part's settle behind firm words ([#1181]) and to held words a newer
message gives way to ([#1189]) take every function of the controls from 18,683 bytes to 18,706, 18
over 18.25 KB, and the status hooks with the focus pair and `useArrivalFocus` from 6,135 to 6,167,
23 over 6 KB. The size and a tenth more, 20,577 bytes and 6,784, rounded up to the next quarter of a
kilobyte gives 20.25 KB with 2,030 to spare and 6.75 KB with 745.

As released in 0.9.11-rc.2, `components.css` is 46,378 bytes with 214 to spare, every function of
the controls 18,717 with 2,019, and the status hooks with the focus pair and `useArrivalFocus` 6,167
with 745. A picture or a video that fits its column ([#1185]) takes `base.css` from 3,610 bytes to
3,810, with 30 to spare under 3.75 KB, under the median piece, so a rule added to the base will
need its limit raised.

In 0.9.11 the fourth batch of pieces, a label inside a button, a pill or a tab so a long word breaks
inside it ([#1031]), a removable filter chip ([#1113]), a tab row that meets its container's edges,
draws compact on a phone and sits on a padded foot's rule ([#1112]), and a collapsed theme switch
that keeps one size whatever the choice ([#1202], [#1203]), together take `components.css` from
46,378 bytes to 47,037 with every sheet change of the batch applied at once, 445 over 45.5 KB. The
first step that holds it, 46 KB, would leave 67 to spare, under the median piece of 183 bytes, so by
the same rule the limit rose to the step after, 46.25 KB, with 323 to spare. It rose in a pull
request of its own ahead of the batch, so no pull request of the batch fails on size whatever order
they merge in.

As released in 0.9.11-rc.3, `components.css` is 47,229 bytes with 131 to spare, under the median
piece, so a sheet rule the next batch adds will need its limit raised. Every function of the
controls is 18,763 bytes with 1,973 to spare, and the other figures are as 0.9.11-rc.2 released them.

In 0.9.11 the fifth batch of pieces, a list of options whose rows each go somewhere or open something when chosen
([#1141]), choices drawn as cards with a figure ([#1150]) and a file field with a drop zone
([#1114]), together take `components.css` from 47,229 bytes to 48,569 with every sheet change of
the batch applied at once, 1,209 over 46.25 KB. The first step that holds it, 47.5 KB, would leave
71 to spare, under the median piece of 183 bytes, so by the same rule the limit rose to the step
after, 47.75 KB, with 327 to spare. It rose in a pull request of its own ahead of the batch, so no
pull request of the batch fails on size whatever order they merge in.

As released in 0.9.11-rc.4, `components.css` is 48,824 bytes with 72 to spare, under the median
piece, so a sheet rule the next batch adds will need its limit raised. The other figures are as
0.9.11-rc.3 released them.

In 0.9.11 the sixth batch of pieces, a height a page sets for a picture across a tile's top
([#1135]), a card covered by one link ([#1119]), tabs in a code block's head ([#1134]), a third part
in a hero ([#1133]), a display face, weight and title sizes a page sets ([#1121]), a face for pills
([#1122]), a quiet resting look for the theme switch's collapsed button ([#1218]) and a site's pages
behind a button on a phone at a large text size ([#1219]), together take `components.css` from
48,824 bytes to 50,256 with every sheet change of the batch applied at once, 1,360 over 47.75 KB.
The first step that holds it, 49.25 KB, would leave 176 to spare, under the median piece of 183
bytes, so by the same rule the limit rose to the step after, 49.5 KB, with 432 to spare. It rose in
a pull request of its own ahead of the batch, so no pull request of the batch fails on size whatever
order they merge in.

As released in 0.9.11-rc.5, `components.css` is 50,492 bytes with 196 to spare, room for one more
piece of the median size, so a batch that adds more than that will need its limit raised. Every
function of the controls is 19,055 bytes with 1,681 to spare, and the other figures are as
0.9.11-rc.4 released them.

As released in 0.9.11-rc.6, `components.css` is 50,551 bytes with 137 to spare, under the median
piece of 183, so the next batch that adds a piece will need its limit raised. `tokens.css` is 8,003
bytes with 189 to spare, up from 7,886 for the registered `--dk-covered-radius`, and the other
figures are as 0.9.11-rc.5 released them.

As released in 0.9.11, which holds the code of 0.9.11-rc.6, every figure is as 0.9.11-rc.6 released
it. `components.css` is 50,551 bytes with 137 to spare, `tokens.css` 8,003 with 189, `base.css`
3,810 with 30, every function of the controls 19,055 with 1,681, the status hooks with the focus
pair and `useArrivalFocus` 6,167 with 745, and the presses imported bare from the `./arrival-presses`
entry 1,780 with 268 under 2 KB.

In 0.9.12 the limit of `components.css` rose to 50 KiB, sized once for the batch from its design
notes. A band heading's size, an eyebrow's face and color, an explainer's end room and a card's mark
take it to about 51,035 bytes. Jason gave the call before the batch, and the pull request for a
card's mark ([#1261]), the first to fail the old limit, raised it.

A pinned site header ([#1264]) took `components.css` from 51,004 bytes to 51,297, past 50 KiB, and
`tokens.css` from 8,003 to 8,441, past 8 KiB, so their limits rose to 53 KiB and 8.5 KiB, the sizes
Jason set for the rest of the 0.9.12 batch from its design notes, and `attachSiteHeader` joined the
attach functions with every function of the controls from 19,061 bytes to 19,364 under 20.25 KiB.

`keepFocus` ([#1137]) joined the attach functions with every function of the controls from 20,193
bytes to 20,734, 2 under 20.25 KiB, and `useKeptFocus` joined the set a store page uses, the status
hooks with the focus pair and `useArrivalFocus`, taking it from 6,167 bytes to 6,815 under 6.75 KiB.
Each has an entry of its own, with the limit its design set by the rule above from its first
measure: `keepFocus` alone at 2,582 bytes under 2.75 KiB, and `useKeptFocus` alone at 2,827 under 3
KiB. Every function now has less room than the median piece, so the next attach added to the
controls will need its limit raised.

As released in 0.9.12-rc.0, after the batch's last pull requests, `components.css` is 54,207 bytes
with 65 to spare and `tokens.css` 8,703 with 1, so the next piece that adds to either will need its
limit raised. Every function of the controls is 20,734 bytes with 2 to spare, the status hooks with
the focus pair, `useArrivalFocus` and `useKeptFocus` 6,815 with 97, `keepFocus` alone 2,582 with
234, and `useKeptFocus` alone 2,827 with 245. `attachTable` alone is 1,312 bytes, `attachForm` alone
6,951 and `Callout` alone 1,018, each a little up within its limit, and the other figures are as
0.9.11 released them.

Hiding a link back to a page's contents without a `:has()` on the page ([#1280]), with a comment
that says why, took `components.css` from 54,207 bytes to 54,281, past 53 KiB, so on Jason's call
its limit rose to 53.25 KiB, 54,528 bytes, leaving 247 to spare.

As released in 0.9.12-rc.1, `components.css` is 54,281 bytes with 247 to spare, over the median
piece of 183, and the other figures are as 0.9.12-rc.0 released them.

As released in 0.9.12, which holds the code of 0.9.12-rc.1, every figure is as 0.9.12-rc.1 released
it. `components.css` is 54,281 bytes with 247 to spare, `tokens.css` 8,703 with 1, `base.css` 3,810
with 30, every function of the controls 20,734 with 2, the status hooks with the focus pair,
`useArrivalFocus` and `useKeptFocus` 6,815 with 97, `keepFocus` alone 2,582 with 234, `useKeptFocus`
alone 2,827 with 245, and the presses imported bare from the `./arrival-presses` entry 1,780 with
268 under 2 KiB.

In 0.9.13, on Jason's call before the batch, the limits rose once for it, sized from the design
notes of [#1285] to [#1289] measured together on one build. Those notes projected every function of
the controls at 20,886 bytes, up from 20,734, the status hooks with the focus pair at 4,165, up from
4,042, the status hooks with the focus pair, `useArrivalFocus` and `useKeptFocus` at 6,990, up from
6,815, and `tokens.css` at 8,749, up from 8,703. The size and a tenth more, 22,975 bytes, 4,582 and
7,689, rounded up to the next quarter of a kilobyte gives 22.5 KiB, 4.5 KiB and 7.75 KiB. For
`tokens.css` the first step that holds it, 8.75 KiB, leaves 211 to spare, over the median piece of
183 bytes, so its limit rose to that step. The notes projected `components.css` at 54,448 bytes, up
from 54,281. The first step that holds it, 53.25 KiB, would leave 80, under the median piece, so by
the same rule its limit rose to the step after, 53.5 KiB. The limits rose in a pull request of their
own ahead of the batch, so no pull request of the batch fails on size whatever order they merge in.
The paragraph that opens "As released in 0.9.13-rc.0" gives each figure as that release measures it.

The limits of `keepFocus` alone and `useKeptFocus` alone rose on Jason's call, by the rule above, to
3.25 KiB and 3.5 KiB, in a pull request of their own ahead of [#1286]. They were sized for moving
focus when a watched part is taken away ([#1285]), which grew in review past its design note to hold
a part moved into another root, parts inside other parts and a watch called off before the removal.
With it and about 118 bytes more for [#1286], `keepFocus` alone was projected at about 2,912 bytes
and `useKeptFocus` alone at about 3,163. [#1285] then moved to the next batch, and on Jason's call
the two limits stay where they are, so they hold room for it. As 0.9.13-rc.0 releases them, without
[#1285], `keepFocus` alone is 2,932 bytes with 396 to spare and `useKeptFocus` alone 3,178 with 406.

Finding what is drawn without `checkVisibility` ([#1286]) grew in review past its design note, to
read an element off the page, content hidden until found and slotted content as a browser does, and
with it the walks out from a node now read what they climb by through the DOM's own getters, so no
walk up the page hangs on a form whose controls are named for them ([#1304]). Measured on 2026-12-12
on its pull request, after a slot or a host read only from a node that has one ([#1301]), that took
`useFocusAfterDraw` with `moveFocus` from 2,352 bytes in 0.9.12 to 2,657, past 2.5 KiB, and
`focusOnArrival` alone from 3,791 to 3,898, past 3.75 KiB. On Jason's call, by the rule above, the
size and a tenth more, 2,923 bytes and 4,288, rounded up to the next quarter of a kilobyte, their
limits rose to 3 KiB and 4.25 KiB in the pull request for [#1286] and [#1304].

As released in 0.9.13-rc.0, measured by size-limit over its build and over a build at the
`design-kit-v0.9.12` tag, finding what is drawn without `checkVisibility` ([#1286]), the walks up
the page read through the DOM's own getters ([#1304]), the controls watching sizes only where
`ResizeObserver` exists ([#1289]), a slot or a host read only from a node that has one ([#1301]) and
a document's window and the next element read through the DOM's own getters ([#1306]) take every
function of the controls from 20,734 bytes to 21,065, with 1,975 to spare, the status hooks with the
focus pair from 4,042 to 4,402, with 206, the status hooks with the focus pair, `useArrivalFocus`
and `useKeptFocus` from 6,815 to 7,150, with 786, `useFocusAfterDraw` with `moveFocus` from 2,352 to
2,717, with 355, `focusOnArrival` alone from 3,791 to 3,922, with 430, `useArrivalFocus` alone from
4,171 to 4,301, with 307, and `attachForm` alone from 6,951 to 7,286, with 906. `keepFocus` alone
and `useKeptFocus` alone are as the paragraph on their limits gives. A document's window read
through its getter ([#1306]) takes the presses imported bare from the `./arrival-presses` entry from
1,780 bytes to 1,861, with 187 under 2 KiB. A breadcrumb's step above a title row ([#1287]), a
widget's button lengths written as tokens ([#1288]) and a small text button's least height ([#1306])
take `components.css` from 54,281 bytes to 54,595, with 189 to spare, just over the median piece of
183, and the two tokens ([#1288]) take `tokens.css` from 8,703 to 8,749, with 211. `attachTable`
alone is 1,312 bytes with 992 to spare, the status hooks alone 2,249 with 55, `Callout` alone 1,018
with 6 and `base.css` 3,810 with 30, as 0.9.12 released them.

As released in 0.9.13, which holds the code of 0.9.13-rc.0, every figure is as 0.9.13-rc.0 released
it. Every function of the controls is 21,065 bytes with 1,975 to spare, the status hooks with the
focus pair 4,402 with 206, the status hooks with the focus pair, `useArrivalFocus` and `useKeptFocus`
7,150 with 786, `useFocusAfterDraw` with `moveFocus` 2,717 with 355, `focusOnArrival` alone 3,922
with 430, `useArrivalFocus` alone 4,301 with 307, `attachForm` alone 7,286 with 906, `keepFocus`
alone 2,932 with 396, `useKeptFocus` alone 3,178 with 406, the presses imported bare from the
`./arrival-presses` entry 1,861 with 187 under 2 KiB, `components.css` 54,595 with 189, `tokens.css`
8,749 with 211, `attachTable` alone 1,312 with 992, the status hooks alone 2,249 with 55, `Callout`
alone 1,018 with 6 and `base.css` 3,810 with 30.

In 0.9.14 two limits rose on Jason's call to the first step that holds each, one quarter of a
kilobyte, each in the pull request that failed it, which gives the size before and after. Moving focus as a part `useKeptFocus` holds unmounts with focus
inside ([#1285]) took `useKeptFocus` alone from 3,224 bytes before it to 3,739, past 3.5 KiB, so its
limit rose to 3.75 KiB, and took `keepFocus` alone from 2,971 to 3,241, within the 3.25 KiB that
0.9.13 kept for it. A live callout's detail ([#1298]) took `Callout` alone from 1,018 bytes to
1,046, past 1 KiB, so its limit rose to 1.25 KiB, as record 7 gives. A page's own removal of a
watched part with focus inside ([#1332]) moved to the next batch.

As released in 0.9.14-rc.0, measured by size-limit over its build and over a build at the
`design-kit-v0.9.13` tag, a part `useKeptFocus` holds moving focus as it unmounts ([#1285]), the
drawn check's fallback for `display: contents` and a document with no window ([#1309]), the guarded
reads through the DOM's own getters ([#1308]), a stepper press its page puts back ([#1316]) or
refuses ([#1321]) and the contents list attached with no observers ([#1315]) take every function of
the controls from 21,065 bytes to 21,588, with 1,452 to spare, the status hooks with the focus pair
from 4,402 to 4,451, with 157, the status hooks with the focus pair, `useArrivalFocus` and
`useKeptFocus` from 7,150 to 7,711, with 225, `useFocusAfterDraw` with `moveFocus` from 2,717 to
2,769, with 303, `focusOnArrival` alone from 3,922 to 3,959, with 393, `useArrivalFocus` alone from
4,301 to 4,334, with 274, `attachForm` alone from 7,286 to 7,330, with 862, `keepFocus` alone from
2,932 to 3,241, with 87, and `useKeptFocus` alone from 3,178 to 3,739, with 101. The guarded reads
([#1308]) take the presses imported bare from the `./arrival-presses` entry from 1,861 bytes to
1,892, with 156 under 2 KiB. A live callout's detail ([#1298]) takes `Callout` alone from 1,018
bytes to 1,046, with 234 to spare. The footer's links spaced on a phone ([#1310]) and the callout's
detail ([#1298]) take `components.css` from 54,595 bytes to 54,774, with 10 to spare, under the
median piece of 183, so the next piece that adds to it will need its limit raised. `attachTable`
alone is 1,312 bytes with 992 to spare, the status hooks alone 2,249 with 55, `tokens.css` 8,749
with 211 and `base.css` 3,810 with 30, as 0.9.13 released them.

As released in 0.9.14, which holds the code of 0.9.14-rc.0, every figure is as 0.9.14-rc.0 released
it. Every function of the controls is 21,588 bytes with 1,452 to spare, the status hooks with the
focus pair 4,451 with 157, the status hooks with the focus pair, `useArrivalFocus` and
`useKeptFocus` 7,711 with 225, `useFocusAfterDraw` with `moveFocus` 2,769 with 303, `focusOnArrival`
alone 3,959 with 393, `useArrivalFocus` alone 4,334 with 274, `attachForm` alone 7,330 with 862,
`keepFocus` alone 3,241 with 87, `useKeptFocus` alone 3,739 with 101, the presses imported bare from
the `./arrival-presses` entry 1,892 with 156 under 2 KiB, `Callout` alone 1,046 with 234,
`components.css` 54,774 with 10, `attachTable` alone 1,312 with 992, the status hooks alone 2,249
with 55, `tokens.css` 8,749 with 211 and `base.css` 3,810 with 30.

In 0.9.15 three limits rose on Jason's call to the first step that holds each, one quarter of a
kilobyte, in the pull request for a page's own removal of a watched part with focus inside, which
closes [#1332] and gives the size before and after. It took `keepFocus` alone from 3,241 bytes to
3,544, past 3.25 KiB, so its limit rose to 3.5 KiB, and `useKeptFocus` alone from 3,739 to 4,011,
past 3.75 KiB, so its limit rose to 4 KiB, its second step since 0.9.13. It took the status hooks
with the focus pair, `useArrivalFocus` and `useKeptFocus` from 7,711 to 7,987, past 7.75 KiB, so
that limit rose to 8 KiB.

On 2026-12-15 the limit of `components.css` rose on Jason's call to the first step that holds it,
one quarter of a kilobyte, in the pull request that failed it, which closes [#1355]. Standing the
first piece in sight after a section on a content page or a band a section's step from it took
`components.css` from 54,774 bytes to 54,930, past 53.5 KiB, so its limit rose to 53.75 KiB, with
110 to spare.

As released in 0.9.15, measured by size-limit over its build and over a build at the
`design-kit-v0.9.14` tag, a page's own removal of a watched part with focus inside ([#1332]) and a
control kept through a window losing focus ([#1336]) take every function of the controls from
21,588 bytes to 21,884, with 1,156 to spare, `keepFocus` alone from 3,241 to 3,570, with 14,
`useKeptFocus` alone from 3,739 to 4,038, with 58, and the status hooks with the focus pair,
`useArrivalFocus` and `useKeptFocus` from 7,711 to 8,010, with 182. Standing the first piece in
sight after a section a section's step from it ([#1355]) takes `components.css` from 54,774 bytes
to 54,930, with 110 to spare. The status hooks with the focus pair are 4,451 bytes with 157 to
spare, `useFocusAfterDraw` with `moveFocus` 2,769 with 303, `focusOnArrival` alone 3,959 with 393,
`useArrivalFocus` alone 4,334 with 274, `attachForm` alone 7,330 with 862, the presses imported
bare from the `./arrival-presses` entry 1,892 with 156 under 2 KiB, `Callout` alone 1,046 with
234, `attachTable` alone 1,312 with 992, the status hooks alone 2,249 with 55, `tokens.css` 8,749
with 211 and `base.css` 3,810 with 30, as 0.9.14 released them.

In 0.9.16, on Jason's call before the batch, the limit of `components.css` rose once for it, sized
from the design notes of its three sheet changes measured together on one build of their
prototypes. A popover passed over as a piece out of sight and placed by the browser ([#1359]), a
class that hides a piece on paper with the section step and a page's end passing over it there
([#1378]) and a row of page numbers that holds three lines on a phone at twice the text size
([#1381]) take `components.css` from 54,930 bytes to 55,716. The first step that holds it, 54.5
KiB, would leave 92 to spare, under the median piece of 183 bytes, so by the same rule its limit
rose to the step after, 54.75 KiB, with 348 to spare. It rose in a pull request of its own ahead of
the batch, so no pull request of the batch fails on size whatever order they merge in, and each
gives its own size before and after.

In 0.9.16 `pageWindow` ([#1381]) joined the controls, a pure function that gives the numbers a row
of page numbers shows and attaches nothing. A page that writes its row at build time sends none of
it, and one that writes the row in the browser may import it alone, so on Jason's call an entry for
`pageWindow` alone joins the others. Its limit is set by the rule above, the size and a
tenth more, 252 bytes, rounded up to the next quarter of a kilobyte, which gives 0.25 KiB with 27 to
spare. It takes every function of the controls from 21,888 bytes to 22,028, with 1,012 to spare.

| Entry              | Before | Sent      | Limit    |
| ------------------ | ------ | --------- | -------- |
| `pageWindow` alone | none   | 229 bytes | 0.25 KiB |

In 0.9.16, on Jason's calls of 2026-12-15 and 2026-12-16, three limits rose to the first step that
holds each, ahead of one kept-focus record per document ([#1350]), which is held for the next batch
and is not in 0.9.16. Measured on its build against main's, that change would take `keepFocus` alone
from 3,570 bytes to 3,858, past 3.75 KiB with the fix for a crash the long model runs found, so its
limit rose to 4 KiB, with 238 to spare, `useKeptFocus` alone from 4,038 to 4,277, past 4 KiB, so its
limit rose to 4.25 KiB, with 75 to spare, and the status hooks with the focus pair,
`useArrivalFocus` and `useKeptFocus` from 8,010 to 8,232, past 8 KiB, so that limit rose to 8.25
KiB, with 216 to spare. The three limits rose in a pull request of their own ahead of the change, so
each pull request gives its own size before and after, and 0.9.16 ships them with the sizes 0.9.15
gives, as the paragraph below has it.

As released in 0.9.16, measured by size-limit over its build and over a build at the
`design-kit-v0.9.15` tag, a popover passed over as a piece out of sight ([#1359]) and `pageWindow`
([#1381]) take every function of the controls from 21,884 bytes to 22,028, with 1,012 to spare, and
the popover takes `attachTable` alone from 1,312 to 1,319, with 985. `pageWindow` alone is 229
bytes, with 27. The popover, the class that hides a piece on paper ([#1378]) and the row of page
numbers take `components.css` from 54,930 bytes to 55,904, with 160 to spare, and the popover takes
`tokens.css` from 8,749 to 8,768, with 192. One kept-focus record per document ([#1350]) is held for
the next batch and is not in 0.9.16, so `keepFocus` alone stays at 3,570 bytes, with 526 to spare,
`useKeptFocus` alone at 4,038, with 314, and the status hooks with the focus pair, `useArrivalFocus`
and `useKeptFocus` at 8,010, with 438. On Jason's call the three limits raised for it stay where
they are until the size audit after this release ([#1380]), rather than falling back for one
release. The status hooks with the focus pair are 4,451 bytes with 157 to spare, `useFocusAfterDraw`
with `moveFocus` 2,769 with 303, `focusOnArrival` alone 3,959 with 393, `useArrivalFocus` alone
4,334 with 274, `attachForm` alone 7,330 with 862, the presses imported bare from the
`./arrival-presses` entry 1,892 with 156 under 2 KiB, `Callout` alone 1,046 with 234, the status
hooks alone 2,249 with 55 and `base.css` 3,810 with 30, as 0.9.15 released them.

In 0.9.17 the build takes the comments out of the three sheets as it writes them into the package
and changes nothing else, so a sheet is measured as it ships, without its comments ([#1406]). Until
then a page that linked the sheets downloaded every comment, which no browser reads, and a comment
that explains a fix could take a sheet past its limit. Measured by size-limit over a build at the
`design-kit-v0.9.16` tag and over this change, `components.css` falls from 55,904 bytes to 17,535,
`tokens.css` from 8,768 to 2,919 and `base.css` from 3,810 to 1,284. The limits are set again by the
rule of 0.9.6, the next quarter of a kilobyte above each size with `components.css` one step higher:
`components.css` from 54.75 KiB to 17.5 KiB with 385 to spare, `tokens.css` from 8.75 KiB to 3 KiB
with 153, and `base.css` from 3.75 KiB to 1.5 KiB with 252.

In 0.9.17, on Jason's call of 2026-12-19, the limit of `components.css` rose to 17.75 KiB ahead of a
panel that opens under its button ([#1432]). Measured by size-limit on a trial of its design against
main's build, the panel would take the sheet from 17,685 bytes to 17,921, one past 17.5 KiB. The
first step that holds it would leave 255 to spare, over the median piece of 183 bytes, with room for
the smaller fixes of the same release. It rose in a pull request of its own ahead of the panel, so
neither the panel nor a fix fails on size whatever order they merge in, and each gives its own size
before and after.

`attachPopover` alone, which the panel brings ([#1432]), has an entry of its own by the rule above
for a new one, 1,138 bytes under 1.25 KiB, with 142 to spare. Every function of the controls goes
from 22,419 bytes to 22,576 with it, with 464 to spare.

As released in 0.9.17, measured by size-limit over its build, `components.css` is 17,982 bytes with
194 to spare, `tokens.css` 3,045 with 27 and `base.css` 1,503 with 33. A build at the
`design-kit-v0.9.16` tag gives 55,904, 8,768 and 3,810, and the comments the build now takes out are
why each falls. What the release adds is counted from the sizes 0.9.16 has without them, 17,535,
2,919 and 1,284. In `components.css`, a picture that runs to its tile's edges ([#1434]) and a gap a
page sets between tiles ([#1435]) add 64 bytes, a badge ([#1436]) 86, a pressed link in a page's
contents ([#1418]) 10, the panel 276, the gap round a strip's switches ([#1448]) 6, a dark part
([#1447]) 41 and the shape of a picture beside the words ([#1451]) 15, while the fits for a narrow
phone and the room a hidden button keeps ([#1415], [#1416], [#1417]) take 51 away, since two rules
moved to `base.css`. They add 104 there, and a placeholder in the page's quiet text ([#1440]) adds
21 and the dark part 94. `tokens.css` takes 5 for the gap, 14 for the badge, 14 for the panel, 87
for the dark part and 6 for the picture's shape. Every function of the controls is 22,576 bytes, up
from 22,028, 391 of it the pressed link and 157 the panel. Every other entry of 0.9.16's keeps the
figure and the room the 0.9.16 paragraph gives.

In 0.9.18, on Jason's call of 2026-12-21, the limit of `components.css` rose to 18 KiB ahead of a
row's figure moving under its words where the row is narrow ([#1441]) and a page title that keeps a
long word whole on a narrow phone ([#1480]). Measured by size-limit over main's build after a
picture beside its facts ([#1454]), the sheet is 18,139 bytes. The figure's rows alone take it to
18,191, past 17.75 KiB, the page title alone to 18,170, and the two merged together to 18,221. The
first step that holds both leaves 211 to spare, over the median piece of 183 bytes, for the smaller
fixes of the same release. It rose in a pull request of its own ahead of them, so neither
fails on size whatever order they merge in, and each gives its own size before and after.

In 0.9.18, on Jason's call of 2026-12-22, the limit of `components.css` rose again, to 19 KiB,
19,456 bytes ([#1499]). Measured by size-limit over main's build, the sheet stood at 18,389 bytes
with 43 to spare, and so little room had ruled out the better rule more than once in the release's
fixes, as where a route through the tokens had 19 bytes to work with ([#1474]). The width that holds
the room of a subject's picture while its file loads ([#1501]) takes the sheet to 18,457, past 18
KiB, and the limit rose in the same pull request, which leaves 999 to spare. It is a whole step of
1 KiB and not the first quarter step that holds the fix, since other fixes to the sheet's pieces
were open and needed the room. Holding at 18 KiB and shipping the sheets minified first ([#1498])
was the option the call turned down. No other limit moved.

As released in 0.9.18-rc.0, measured by size-limit over its build and over a build at the
`design-kit-v0.9.17` tag, `components.css` goes from 17,982 bytes to 18,470, with 986 to spare. A
picture beside its facts ([#1454]) adds 162 bytes to it and the room held while that picture loads
([#1501]) 68, a row's figure under its words ([#1441]) 121, a short field's button ([#1474]) 84, a
title that keeps a long word whole ([#1480]) 31, the ring's room round a control scrolled to an edge
([#1476]) 13, a field for code ([#1477]) 8 and an accent button's change at once ([#1475]) 6, while
a long word broken inside a step ([#1465]) takes 5 away. `tokens.css` takes 8 for the picture's
width, to 3,053 with 19 to spare, and `base.css` 2 for a heading in a summary ([#1473]), to 1,505
with 31. Every function of the controls goes from 22,576 bytes to 23,024, with 16 to spare. Of the
448 it adds, 322 is a loss read once ([#1489]), 19 a control read once for each move of focus
([#1503]) and 107 a refused field scrolled into view ([#1476]). `keepFocus` alone goes from 3,570
bytes to 3,625, with 471 to spare, `useKeptFocus` alone from 4,038 to 4,012, with 340, the status
hooks with the focus pair, `useArrivalFocus` and `useKeptFocus` from 8,010 to 8,204, with 244, and
`attachForm` alone from 7,330 to 7,350, with 842. Every other entry keeps the figure 0.9.17
released.

As released in 0.9.18, which holds the code of 0.9.18-rc.0, every figure is as 0.9.18-rc.0 released
it. `components.css` is 18,470 bytes with 986 to spare, `tokens.css` 3,053 with 19, `base.css` 1,505
with 31 and every function of the controls 23,024 with 16.

In 0.9.19 the build also takes the indentation and blank lines out of the three sheets, joins a
selector or a value written over several lines, and takes out the spaces just inside a selector's
parentheses, so a sheet is measured compact, as it ships ([#1498]). Measured by size-limit over
0.9.18's build and over this change, `components.css` falls from 18,470 bytes to 15,265,
`tokens.css` from 3,053 to 2,713 and `base.css` from 1,505 to 1,386. On Jason's call of 2026-12-22
the limit of `components.css` falls from 19 KiB to 16 KiB, with 1,119 to spare, and the other two
stay, `tokens.css` at 3 KiB with 359 and `base.css` at 1.5 KiB with 150. By the rule of 0.9.6
`components.css` would be held to 15.25 KiB, with 351, and 16 KiB keeps about the room the last
raise gave. `tokens.css` would be held to 2.75 KiB, with 103, under the median piece of 183 bytes.

Only a page with no build step, or a shadow root that takes a sheet as raw text, downloads less,
since Lightning CSS gives the same output from a sheet before and after. A minifier was considered
in place of the compact form. Lightning CSS takes about 400 bytes more off the three together, but
it rewrites rules, and given no browser floor it drops the `-webkit-fill-available` that stretches a
row's button where a browser knows only the prefixed name. The compact form changes no value
or order, and until [record 58](0058-the-build-opens-the-sheets-selectors.md) it changed no
selector. It keeps each block's last semicolon and the space after each colon, which code that
reads a sheet as text relies on, the site's tokens page among it, and a line for each rule, which
keeps a search and a line number useful to a person. A second, readable copy in the package was
turned down, since the commented source is in the repository at each release's tag.

In 0.9.19 the build also opens the selectors of `base.css` and `components.css`, so a browser passes
over more of the rules a page does not use, as record 58 has it ([#1463]). Measured by size-limit
over main's build and over this change, `components.css` goes from 15,694 bytes to 16,038, with 346
to spare, and `base.css` from 1,386 to 1,438, with 98. `tokens.css` keeps its selectors and its
size. No limit moves.

In 0.9.19 the modules ship without their comments too, where until then they shipped with them
([#1498]). No bundler reads any comment they hold, and every entry size-limit holds measures the
same byte for byte. A page that loads `controls.js` with no bundler downloads 48,215 bytes gzipped
where it downloaded 113,162, and the package packed about 127 KB with this change, where 0.9.18
packed 202.0 KB, the compact sheets counted in both. Names stay as they are written, so an error's
stack names the function it came from, and the types keep their docs, which an editor shows.

Minifying each module was turned down on Jason's call of 2026-12-22. It would save a page with no
bundler 11 to 12 KB more, and an error's stack would name a module's own functions by one letter and
place every one on its first line. A source map beside each module does not mend that everywhere.
Tried on Vite 8.3.8, a production build does not follow a package's map, so a site's own map would
lead to minified code, and Node reads no map unless it is told to. The maps would also take the
package past the size 0.9.18 packed. One bundled and minified file of every control, for a page with
no bundler, waits until a page needs it.

In 0.9.19 `controls.ts` exports its modules in groups that do the same kind of work, by name in each
group, where it exported them all by name ([#1523]). A bundle holds each module after those it
imports, and otherwise in the order the entry exports them. Gzip finds repeated text only in the 32
KiB before it, while every control minified comes to 63 KiB, so two modules that repeat each other
save bytes only where they land near each other. Measured by size-limit, every function of the
controls falls from 23,024 bytes to 22,873, with 167 to spare under the same 22.5 KiB. `attachForm`
alone falls from 7,350 to 7,348, and every other entry keeps its figure. Under Brotli, whose window
holds the whole bundle, the saving is 59 bytes, and a page with no bundler downloads 4 more, 48,219.
It is room under the limit more than a gain for a visitor, and a later change to any control can
take some of it back.

The smallest order a search found, with no grouping, is 22,831 bytes, 42 fewer. It was turned down,
since no one could say where a new piece goes in it. The modules that add listeners as they load,
the state and the presses, still run in the order they did, ahead of every piece.

As released in 0.9.19-rc.0, measured by size-limit over a build at the `design-kit-v0.9.18` tag and
over a build after each change since, `components.css` goes from 18,470 bytes to 16,069, with 315 to
spare. The compact form ([#1498]) takes 3,205 bytes away. The opened selectors ([#1463]) add 344, a
field's button in a row of fields ([#1495]) 182, a row's long figure on a narrow screen ([#1483])
150, a header that folds ([#1547]) 67, a live callout with no message ([#1558]) 31 and a drawing in
a hero ([#1546]) 30, while a figure's row in a table ([#1539]) leaves it as it was. `base.css` goes
from 1,505 to 1,438, with 98 to spare: the opened selectors add 52 and the compact form takes 119
away. `tokens.css` goes from 3,053 to 2,713, with 359, by the compact form alone. `Callout` alone
goes from 1,046 to 1,106, with 174, for the room a live callout's words keep while they wait
([#1472]). Every function of the controls goes from 23,024 to 22,931, with 109. The order of the
exports ([#1523]) takes 151 away, a stepper's press that settles as its events end ([#1557]) adds
72, and an error held while a press is down ([#1563]) takes 14 away. `attachForm` alone goes from
7,350 to 7,348, with 844, by the order of the exports. Every other entry keeps the figure 0.9.18
released. A page that loads `controls.js` with no bundler downloads 48,312 bytes gzipped, where
0.9.18 sent 113,162. The package packs to 131,474 bytes, where 0.9.18 packed 206,851.

As released in 0.9.19, which holds the code of 0.9.19-rc.0, every figure size-limit gives is as
0.9.19-rc.0 released it. `components.css` is 16,069 bytes with 315 to spare, `tokens.css` 2,713 with
359, `base.css` 1,438 with 98 and every function of the controls 22,931 with 109.

In 0.9.20 a page's headings over the body's size give way to a narrow phone's width, as [record
59](0059-a-heading-gives-way-to-the-screen-each-level-a-little-sooner.md) has it ([#1571]). Measured
by size-limit over 0.9.19's build and over this change, `base.css` goes from 1,438 bytes to 1,505,
with 31 to spare, `components.css` from 16,069 to 16,100, with 284, and `tokens.css` from 2,713 to
2,716, with 356. No limit moves.

As released in 0.9.20-rc.0, measured by size-limit over its build and over a build at the
`design-kit-v0.9.19` tag, `base.css` is 1,505 bytes, `components.css` 16,100 and `tokens.css` 2,716,
as measured for the change above, and nothing else in the release moves a sheet ([#1571]). Every
other entry keeps the figure 0.9.19 released, every function of the controls at 22,931 bytes with
109 to spare. The package packs to 131,540 bytes, where 0.9.19 packs to 131,451 by the same command.

As released in 0.9.20, which holds the code of 0.9.20-rc.0, every figure size-limit gives is as
0.9.20-rc.0 released it. `base.css` is 1,505 bytes with 31 to spare, `components.css` 16,100 with
284, `tokens.css` 2,716 with 356 and every function of the controls 22,931 with 109.

In 0.9.21 the five largest functions of the controls that had no limit of their own take one, and
`attachTable` alone takes a lower one ([#1641]). `attachTable` had kept the 2.25 KiB set in 0.9.6
after 0.9.9 cut it by almost half, so it could grow by three quarters with nothing failing. Only
the limit on every function together held the others, and it cannot say which of them grew. Each
limit is set by the rule of 0.9.6, the size and a tenth more, rounded up to the next quarter of a
kilobyte. The limits that nearly repeat another stay, and so does the one on every function.

| Entry           | Sent        | Limit    | To spare |
| --------------- | ----------- | -------- | -------- |
| `attachTable`   | 1,319 bytes | 1.5 KiB  | 217      |
| `attachDialog`  | 2,888 bytes | 3.25 KiB | 440      |
| `attachRoving`  | 3,004 bytes | 3.25 KiB | 324      |
| `attachPanel`   | 4,034 bytes | 4.5 KiB  | 574      |
| `attachToast`   | 4,357 bytes | 4.75 KiB | 507      |
| `attachStepper` | 4,957 bytes | 5.5 KiB  | 675      |

As released in 0.9.21-rc.0, measured by size-limit over its build and over a build at the
`design-kit-v0.9.20` tag, `components.css` goes from 16,100 bytes to 15,904, with 480 to spare. The
spaces the build takes out ([#1640]) save 289, a parent named again in a last part ([#1639]) adds
66, the new names of three properties ([#1629]) add 23 and a list of steps held to the measure
([#1580]) adds 4. `base.css` goes from 1,505 to 1,482, with 54, by the spaces alone. `tokens.css`
stays at 2,716, with 356, since the 9 bytes the new names add ([#1629]) go again with a shorter
entry in the list of pieces out of sight ([#1639]). Every function of the controls goes from 22,931
to 22,968, with 72 to spare, for a copy button that speaks through a page's own function ([#1632]),
a form's `onInvalid` ([#1629]) and that shorter entry. `attachForm` alone goes from 7,348 to 7,364,
with 828, for `onInvalid`, and `attachTable` alone from 1,319 to 1,314, with 222, for the entry. The
status hooks alone go from 2,249 to 2,239, with 65, for the one record `StatusProvider` keeps of its
line ([#1640]), which takes the two larger sets that hold them from 4,451 to 4,438 and from 8,204 to
8,185. Every other entry keeps the figure 0.9.20 released. The package packs to 120,773 bytes, where
0.9.20 packs to 131,517 by the same command.

As released in 0.9.21, which holds the code of 0.9.21-rc.0, every figure size-limit gives is as
0.9.21-rc.0 released it. `base.css` is 1,482 bytes with 54 to spare, `components.css` 15,904 with
480, `tokens.css` 2,716 with 356 and every function of the controls 22,968 with 72.

As released in 0.9.22-rc.0, measured by size-limit over its build and over a build at the
`design-kit-v0.9.21` tag, `base.css` goes from 1,482 bytes to 1,495, with 41 to spare, for the room
a theme switch marked `data-waits` keeps ([#1656]), and every function of the controls from 22,968
to 22,971, with 69, for clearing the mark. `components.css` goes from 15,904 to 15,909, with 475,
for the room each choice of the switch keeps for its focus ring ([#1657]). `tokens.css` stays at
2,716, with 356, every other entry keeps the figure 0.9.21 released, and no limit moves. The
package packs to 120,960 bytes, where 0.9.21 packs to 120,762 by the same command.

As released in 0.9.22, which holds the code of 0.9.22-rc.0, every figure size-limit gives is as
0.9.22-rc.0 released it. `base.css` is 1,495 bytes with 41 to spare, `components.css` 15,909 with
475, `tokens.css` 2,716 with 356 and every function of the controls 22,971 with 69.

As released in 0.9.23-rc.0, measured by size-limit over its build and over a build at the
`design-kit-v0.9.22` tag, every function of the controls goes from 22,971 bytes to 23,077, 37 over
22.5 KiB, and `attachForm` alone from 7,364 to 7,474, with 718 to spare, for a refused form that
takes the fields that belong to it, one tied to it from outside among them and one inside it tied to
another form left out ([#1668]). On Jason's call the limit on every function rose to the first step
that holds it, 22.75 KiB, 23,296 bytes, leaving 219 to spare. `components.css` goes from 15,909 to
16,052, with 332, for a hero's drawing held to the screen ([#1662]) and to the system's setting in a
contrast theme ([#1661]), an app bar's action on a row of its own ([#1671]) and the room above a
side panel's actions ([#1672]). `base.css` stays at 1,495 with 41 to spare and `tokens.css` at 2,716
with 356 to spare. Every other entry keeps the figure 0.9.22 released, and no other limit moves. The
package packs to 121,364 bytes, where 0.9.22 packs to 120,948 by the same command.

As released in 0.9.23, which holds the code of 0.9.23-rc.0, every figure size-limit gives is as
0.9.23-rc.0 released it. `base.css` is 1,495 bytes with 41 to spare, `components.css` 16,052 with
332, `tokens.css` 2,716 with 356 and every function of the controls 23,077 with 219.

As released in 0.9.24-rc.0, measured by size-limit over its build and over a build at the
`design-kit-v0.9.23` tag, every function of the controls goes from 23,077 bytes to 23,514, 218 over
22.75 KiB, and `attachForm` alone from 7,474 to 7,962, with 230 to spare, for the error summary of a
refused form ([#1690]). On Jason's call the limit on every function rose to the first step that
holds it, 23 KiB, 23,552 bytes, leaving 38 to spare. `attachStepper` alone goes from 4,957 to 4,971,
with 661, since it reads a field's name by the same rule, which now leaves out the words of a
control inside the label. `components.css` goes from 16,052 to 16,236, with 148, for the closing of
a side panel and a sheet ([#1689]), the focus ring in an app bar under 16rem wide ([#1691]), the
whole words of a tab bar's labels ([#1699]), and the sides of a select's arrow ([#1695]), the skip
link and a toast's message ([#1701]) on a page read right to left. The error summary adds nothing
there, since it is drawn by classes the sheet has. `base.css` stays at 1,495 with 41 to spare and
`tokens.css` at 2,716 with 356 to spare. Every other entry keeps the figure 0.9.23 released, and no
other limit moves. The package packs to 123,655 bytes, where 0.9.23 packs to 121,352 by the same
command.

As released in 0.9.24, which holds the code of 0.9.24-rc.0, every figure size-limit gives is as
0.9.24-rc.0 released it. `base.css` is 1,495 bytes with 41 to spare, `components.css` 16,236 with
148, `tokens.css` 2,716 with 356 and every function of the controls 23,514 with 38.

As released in 0.9.25-rc.0, measured by size-limit over its build and over a build at the
`design-kit-v0.9.24` tag, `components.css` goes from 16,236 bytes to 16,397, 13 over 16 KiB, for a
kept room whose stand-ins share one place ([#1712], [#1713]). On Jason's call the limit rose to the
first step that holds it, 16.25 KiB, 16,640 bytes, leaving 243 to spare. `base.css` stays at 1,495
with 41 to spare, `tokens.css` at 2,716 with 356 and every function of the controls at 23,514 with
38 to spare. Every other entry keeps the figure 0.9.24 released, and no other limit moves. The
package packs to 123,826 bytes, where 0.9.24 packs to 123,646 by the same command.

As released in 0.9.25, which holds the code of 0.9.25-rc.0, every figure size-limit gives is as
0.9.25-rc.0 released it. `base.css` is 1,495 bytes with 41 to spare, `components.css` 16,397 with
243, `tokens.css` 2,716 with 356 and every function of the controls 23,514 with 38.

As released in 0.9.26-rc.0, a toast's read of what a frame scaled by zoom shows ([#1761]) and the
wait a script reads with `waitOf()` ([#1726]) grow the controls. Measured by size-limit with
Rolldown 1.5.1, the bundler it has used since #1764, over this release's build and over a build at
the `design-kit-v0.9.25` tag, every function of the controls goes from 23,441 bytes to 23,522 and
`attachToast` alone from 4,353 to 4,393, with 471 to spare, and no other function moves. At these
figures every function of the controls fits the 23 KiB limit 0.9.25 released, with 30 to spare, and
the drop from the 23,571 that #1763 measured comes from the bundler, since the built files are
byte-identical to #1763's. 0.9.25 released every function of the controls at 23,514 and
`attachToast` alone at 4,357, measured by Rolldown 1.2.19, which gives most other functions a few
bytes more than 1.5.1 and `Callout` alone 4 fewer. Under 1.2.19 the change measured 23,571, 19 over
23 KiB, so on Jason's call the limit on every function rose to the first step that held it, 23.25
KiB, 23,808 bytes, which leaves 286 to spare. `components.css` goes from 16,397 to 16,543, with 97
to spare, for an off link row and an off choice ([#1720]), a room that keeps its copy ([#1724]), a
group of sections in an app's body ([#1725]), an empty state's long word ([#1728]) and a button
after a section ([#1744]). `tokens.css` goes from 2,716 to 2,727, with 345, for the gray of a bar
([#1727]), and `base.css` stays at 1,495 with 41. No other limit moves. The package packs to 125,037
bytes, where 0.9.25 packs to 123,815 by the same command.

As released in 0.9.26, which holds the code of 0.9.26-rc.0, every figure size-limit gives is as
0.9.26-rc.0 released it. `base.css` is 1,495 bytes with 41 to spare, `components.css` 16,543 with
97, `tokens.css` 2,727 with 345, every function of the controls 23,522 with 286 and `attachToast`
alone 4,393 with 471.

After 0.9.26 `waitOf()` moves to a module of its own, which the busy button imports ([#1775]), since
a bundler that keeps modules whole put the busy button in the entry of a page that read the wait
there and attached the button only in a later chunk. A page may import `waitOf()` alone, so an
entry for it joins the others. Its limit is set by the rule above, the size and a tenth more, 160
bytes, rounded up to the next quarter of a kilobyte, which gives 0.25 KiB with 111 to spare.
Measured by size-limit over a build of the change and over one at a54f879, no other entry moves and
no limit moves, since size-limit already shook `waitOf()` apart from the busy button inside one
module.

| Entry          | Before    | Sent      | Limit    |
| -------------- | --------- | --------- | -------- |
| `waitOf` alone | 145 bytes | 145 bytes | 0.25 KiB |

In 0.10.0, on Jason's call before the batch, the limits of `components.css` and of every function
of the controls rose once for it ([#1782]), sized from a prototype of the remote screen and an
estimate for each other piece. Measured by size-limit with Rolldown 1.5.1 over a build of main at
86e32bb, `components.css` is 16,543 bytes of 16,640, with 97 to spare, and every function of the
controls 23,522 of 23,808, with 286. Built together, the prototype of the remote screen's picture
([#1732]), its keyboard and pointer ([#1733]) and the pointer sent in the picture's own pixels
([#1781]) takes `components.css` to 16,706, 66 over 16.25 KiB, and every function of the controls
to 24,981, 1,173 over 23.25 KiB, with `attachRemoteScreen` alone at 3,418.

The other pieces of the batch have no prototype, so each carries an estimate. The room a message of
one row takes ([#1748]) adds 0 to 20 bytes to `components.css` and 40 to 60 to `tokens.css`, a
toolbar that folds into one button on a phone ([#1734]) 350 to 550 to the sheet and up to 400 to the
controls, a button grid's cell that spans columns ([#1736]) 120 to 200 and up to 100, a slider
([#1735]) 250 to 400 and 300 to 500, and a meter ([#1766]) 150 to 300 to the sheet. What Try again
puts back and says ([#1778], [#1779]) adds nothing to either. With the prototype these come to
17,576 to 18,176 bytes for `components.css` and 25,281 to 25,981 for the controls.

Each limit is set at the first quarter step that holds the upper estimate with room to spare. For
`components.css` that is 18 KiB, 18,432 bytes, with 256 over the upper estimate, since 17.75 KiB,
18,176 bytes, would hold it with none. For every function of the controls it is 25.5 KiB, 26,112
bytes, with 131 over it, since 25.25 KiB, 25,856 bytes, would not hold it. `tokens.css` keeps 3 KiB,
which holds the 60 bytes with 285 to spare, and `base.css` keeps 1.5 KiB. The limits rose in a pull
request of their own ahead of the batch, so no piece fails on size whatever order they merge in.
Each piece's pull request gives its size measured before and after, beside its estimate here. A
piece that would take any entry past its limit stops and reports its measured figures to Jason, and
no limit is raised inside a piece's own pull request. `attachRemoteScreen` alone takes an entry of
its own with [#1733] at 3.75 KiB, the prototype's 3,418 and a tenth more, 3,760 bytes, rounded up to
the next quarter of a kilobyte, so the pointer of [#1781] lands under it too.

| Entry                          | Main at 86e32bb | The prototype | The batch, estimated | Limit before | Limit set | Over the upper estimate |
| ------------------------------ | --------------- | ------------- | -------------------- | ------------ | --------- | ----------------------- |
| `components.css`               | 16,543 bytes    | 16,706 bytes  | 17,576–18,176 bytes  | 16.25 KiB    | 18 KiB    | 256 bytes               |
| Every function of the controls | 23,522 bytes    | 24,981 bytes  | 25,281–25,981 bytes  | 23.25 KiB    | 25.5 KiB  | 131 bytes               |

With [#1733] the attach lands, and `attachRemoteScreen` alone takes its entry at 3.75 KiB, as set
above, with 835 bytes to spare. Measured by size-limit over a build of the change and over one of
main at b634c3c, the attach alone is 3,005 bytes beside the prototype's 3,418, and every function of
the controls goes from 23,522 to 24,571 bytes beside the prototype's 24,981, which held the pointer
of [#1781] as well. No other entry moves and no limit moves.

| Entry                          | Main at b634c3c | The prototype | Sent         | Limit    |
| ------------------------------ | --------------- | ------------- | ------------ | -------- |
| `attachRemoteScreen` alone     | none            | 3,418 bytes   | 3,005 bytes  | 3.75 KiB |
| Every function of the controls | 23,522 bytes    | 24,981 bytes  | 24,571 bytes | 25.5 KiB |

With [#1781] the attach sends the pointer too. Measured by size-limit over a build of the change and
over one of main at f649784, the attach alone goes from 3,005 to 3,695 bytes, 690 more, beside the
prototype's 3,418, which held a pointer too, with 145 bytes to spare. Every function of the
controls goes from 24,571 to 25,222 bytes, 651 more, beside the prototype's 24,981, with 890 to
spare. `components.css` goes from 16,762 to 16,775 bytes, 13 more, for a screen in control that
selects nothing and opens no callout, with 1,657 to spare. No other entry moves and no limit moves.

| Entry                          | Main at f649784 | Sent         | Limit    | Room left   |
| ------------------------------ | --------------- | ------------ | -------- | ----------- |
| `attachRemoteScreen` alone     | 3,005 bytes     | 3,695 bytes  | 3.75 KiB | 145 bytes   |
| Every function of the controls | 24,571 bytes    | 25,222 bytes | 25.5 KiB | 890 bytes   |
| `components.css`               | 16,762 bytes    | 16,775 bytes | 18 KiB   | 1,657 bytes |

With [#1790] the toast's attach holds an app frame's dock, or its tab bar where it has no dock, in
the window as a message comes and goes on a screen too short for the frame. It was not among the
batch's estimates above, so its bytes come out of the room the raise left for the pieces that were.
Measured by size-limit over a build of the change and over one of main at ec1b172, `attachToast`
alone goes from 4,393 to 4,791 bytes, 398 more, with 73 to spare under its 4.75 KiB, and every
function of the controls from 25,222 to 25,632 bytes, 410 more, with 1,248 to spare under its limit,
now 26.25 KiB. Over main at a9303de, before the pointer of [#1781], the prototype in the change's
design measured 374 and 398, and the fixes after its review added 24 and 18 more. Only a comment
changes in `components.css`, which the build strips, so no sheet moves, and no limit moves.

| Entry                          | Main at ec1b172 | Sent         | Limit     | Room left   |
| ------------------------------ | --------------- | ------------ | --------- | ----------- |
| `attachToast` alone            | 4,393 bytes     | 4,791 bytes  | 4.75 KiB  | 73 bytes    |
| Every function of the controls | 25,222 bytes    | 25,632 bytes | 26.25 KiB | 1,248 bytes |

The limits on the three sheets hold design-kit's part of every page of design-kit.dev. The site
bundles the sheets into one file with its own rules and holds only its own part to a budget of its
own, the file with design-kit's sheets cut out, gzipped on its own, as record 12 has it. The cut
holds because every rule of design-kit's sits in one of its layers, as record 2 has it and
`scope.test.ts` holds it, so the site's minifier never merges a rule of the site's into them. A
change to a sheet inside its limit here passes the site's audit with no change to the site's
budget, so what a sheet adds to every page is weighed once, here, in the pull request that adds
it, and not again at the pin move. At 0.9.26 the three sheets came to 19,865 bytes in the site's
file, minified again and joined, against 20,961 gzipped one by one as the limits here measure them
([#1762]).

As released in 0.10.0-rc.0, measured by size-limit with Rolldown 1.5.1 over this release's build and
over a build at the `design-kit-v0.9.26` tag, every function of the controls goes from 23,522 bytes
to 24,571, with 1,541 to spare, for the remote screen's attach ([#1733]), which alone is 3,005
with 835. `waitOf` alone stays at 145 with 111, and no other function moves. `components.css` goes
from 16,543 to 16,762, with 1,670 to spare, for the remote screen ([#1732]), which took it to
16,774, and the room for a toast ([#1748]), which took 12 back where 0 to 20 more were estimated.
`tokens.css` goes from 2,727 to 2,762, with 310 to spare, for the room for a toast, 35 bytes where
40 to 60 were estimated. `base.css` goes from 1,495 to 1,522, with 14 to spare, for the selection of
the remote screen's button in control ([#1732]), which no estimate above named. After the batch's
raise the only limit set is that of `attachRemoteScreen` alone, and no limit moves. The package
packs to 127,690 bytes, where 0.9.26 packs to 125,033 by the same command.

On Jason's call, recorded on the batch's issue ([#1731]), the limit of every function of the
controls rose once more for the rest of the batch, to 26.25 KiB, 26,880 bytes. Measured by
size-limit with Rolldown 1.5.1 over a build of main at ec1b172, every function of the controls is
25,222 bytes of 26,112, with 890 to spare. Two things were larger than the batch's estimates. The
pointer sent in the picture's own pixels ([#1781]) landed 241 bytes over the prototype's 24,981,
which had held it, and the attach alone 277 over the prototype's 3,418. The dock of an app frame
kept in the window as a toast shows on a short screen ([#1790]) was never in the estimates. Its pull
request ([#1793]) measures it at about 400 bytes, 392 over main at ec1b172, which takes every
function of the controls to 25,614. The pieces left keep their estimates: up to 400 bytes for the
toolbar that folds into one button on a phone ([#1734]), up to 100 for the button grid's cell that
spans columns ([#1736]), 300 to 500 for the slider ([#1735]) and none for the meter ([#1766]), which
adds only to the sheet. With the dock at 400 these come to 25,922 to 26,622 bytes, 510 over 25.5 KiB
at the upper estimate.

The step follows the rule of the 0.9.11 batches, the first quarter step that holds the upper
estimate with room of at least the median piece, 183 bytes. 25.75 KiB, 26,368 bytes, would not
hold it, and 26 KiB, 26,624 bytes, would hold it with 2 to spare, under the median piece, so the
limit rose to the step after, 26.25 KiB, with 258 over the upper estimate. It rose in a pull
request of its own, so no piece fails on size whatever order they merge in. Building on and asking
Jason once a piece would pass the limit was the option it beat, since the same raise would then
land inside whichever piece merged last. No other limit moves.

| Entry                          | Main at ec1b172 | The dock        | The batch, estimated | Limit before | Limit set | Over the upper estimate |
| ------------------------------ | --------------- | --------------- | -------------------- | ------------ | --------- | ----------------------- |
| Every function of the controls | 25,222 bytes    | About 400 bytes | 25,922–26,622 bytes  | 25.5 KiB     | 26.25 KiB | 258 bytes               |

With [#1734] a toolbar folds into one button that opens its tools as a sheet on a phone, as record
66 has it. Measured by size-limit with Rolldown 1.5.1 over a build of the change and over one of
main at c919fe7, `components.css` goes from 16,775 to 17,060 bytes, 285 more where 350 to 550 were
estimated, with 1,372 to spare. Every function of the controls goes from 25,632 to 25,733 bytes, 101
more where up to 400 were estimated, with 1,147 to spare, for the focus `attachPopover` hands back
from a panel whose button sits in the open sheet. `attachPopover` alone, which no estimate named,
goes from 1,138 to 1,240, with 40 to spare under its 1.25 KiB. No other entry moves and no limit
moves.

| Entry                          | Main at c919fe7 | Sent         | Limit     | Room left   |
| ------------------------------ | --------------- | ------------ | --------- | ----------- |
| `components.css`               | 16,775 bytes    | 17,060 bytes | 18 KiB    | 1,372 bytes |
| Every function of the controls | 25,632 bytes    | 25,733 bytes | 26.25 KiB | 1,147 bytes |
| `attachPopover` alone          | 1,138 bytes     | 1,240 bytes  | 1.25 KiB  | 40 bytes    |

With [#1736] a button grid can keep a fixed count of columns, with a cell across two or more of
them. Measured by size-limit with Rolldown 1.5.1 over a build of the change and over one of main at
19d5e87, `components.css` goes from 17,060 to 17,136 bytes, 76 more where 120 to 200 were
estimated, with 1,296 to spare. Every function of the controls goes from 25,733 to 25,735 bytes, 2
more where up to 100 were estimated, with 1,145 to spare, for the tie `attachRoving` now gives to
the cell first in reading order. `tokens.css` goes from 2,762 to 2,767 bytes, with 305 to spare, for
the new property's reset on a widget, and `attachRoving` alone from 3,004 to 3,006, with 322 to
spare. No other entry moves and no limit moves.

| Entry                          | Main at 19d5e87 | Sent         | Limit     | Room left   |
| ------------------------------ | --------------- | ------------ | --------- | ----------- |
| `components.css`               | 17,060 bytes    | 17,136 bytes | 18 KiB    | 1,296 bytes |
| `tokens.css`                   | 2,762 bytes     | 2,767 bytes  | 3 KiB     | 305 bytes   |
| Every function of the controls | 25,733 bytes    | 25,735 bytes | 26.25 KiB | 1,145 bytes |
| `attachRoving` alone           | 3,004 bytes     | 3,006 bytes  | 3.25 KiB  | 322 bytes   |

With [#1735] a slider is drawn on the native range input, with its value in words straight above
its track and the filled side of its track painted by its thumb, as record 67 has it. Measured by
size-limit with Rolldown 1.5.1 over a build of the change and over one of main at 4e6d1a4,
`components.css` goes from 17,136 to 17,456 bytes, 320 more where 250 to 400 were estimated, with
976 to spare. Every function of the controls stays at 25,735 bytes, none where 300 to 500 were
estimated, since the page writes the slider's words and design-kit adds no attach for it. No other
entry moves and no limit moves.

| Entry                          | Main at 4e6d1a4 | Sent         | Limit     | Room left   |
| ------------------------------ | --------------- | ------------ | --------- | ----------- |
| `components.css`               | 17,136 bytes    | 17,456 bytes | 18 KiB    | 976 bytes   |
| Every function of the controls | 25,735 bytes    | 25,735 bytes | 26.25 KiB | 1,145 bytes |

[#1406]: https://github.com/jasonsdevspace/design-kit/issues/1406
[#1415]: https://github.com/jasonsdevspace/design-kit/issues/1415
[#1416]: https://github.com/jasonsdevspace/design-kit/issues/1416
[#1417]: https://github.com/jasonsdevspace/design-kit/issues/1417
[#1418]: https://github.com/jasonsdevspace/design-kit/issues/1418
[#1432]: https://github.com/jasonsdevspace/design-kit/issues/1432
[#1434]: https://github.com/jasonsdevspace/design-kit/issues/1434
[#1435]: https://github.com/jasonsdevspace/design-kit/issues/1435
[#1436]: https://github.com/jasonsdevspace/design-kit/issues/1436
[#1440]: https://github.com/jasonsdevspace/design-kit/issues/1440
[#1441]: https://github.com/jasonsdevspace/design-kit/issues/1441
[#1447]: https://github.com/jasonsdevspace/design-kit/issues/1447
[#1448]: https://github.com/jasonsdevspace/design-kit/issues/1448
[#1451]: https://github.com/jasonsdevspace/design-kit/issues/1451
[#1454]: https://github.com/jasonsdevspace/design-kit/issues/1454
[#1463]: https://github.com/jasonsdevspace/design-kit/issues/1463
[#1465]: https://github.com/jasonsdevspace/design-kit/issues/1465
[#1472]: https://github.com/jasonsdevspace/design-kit/issues/1472
[#1473]: https://github.com/jasonsdevspace/design-kit/issues/1473
[#1474]: https://github.com/jasonsdevspace/design-kit/issues/1474
[#1475]: https://github.com/jasonsdevspace/design-kit/issues/1475
[#1476]: https://github.com/jasonsdevspace/design-kit/issues/1476
[#1477]: https://github.com/jasonsdevspace/design-kit/issues/1477
[#1480]: https://github.com/jasonsdevspace/design-kit/issues/1480
[#1483]: https://github.com/jasonsdevspace/design-kit/issues/1483
[#1489]: https://github.com/jasonsdevspace/design-kit/issues/1489
[#1495]: https://github.com/jasonsdevspace/design-kit/issues/1495
[#1498]: https://github.com/jasonsdevspace/design-kit/issues/1498
[#1499]: https://github.com/jasonsdevspace/design-kit/issues/1499
[#1501]: https://github.com/jasonsdevspace/design-kit/issues/1501
[#1503]: https://github.com/jasonsdevspace/design-kit/issues/1503
[#1523]: https://github.com/jasonsdevspace/design-kit/issues/1523
[#1539]: https://github.com/jasonsdevspace/design-kit/issues/1539
[#1546]: https://github.com/jasonsdevspace/design-kit/issues/1546
[#1547]: https://github.com/jasonsdevspace/design-kit/issues/1547
[#1557]: https://github.com/jasonsdevspace/design-kit/issues/1557
[#1558]: https://github.com/jasonsdevspace/design-kit/issues/1558
[#1563]: https://github.com/jasonsdevspace/design-kit/issues/1563
[#1116]: https://github.com/jasonsdevspace/design-kit/issues/1116
[#1117]: https://github.com/jasonsdevspace/design-kit/issues/1117
[#1120]: https://github.com/jasonsdevspace/design-kit/issues/1120
[#1123]: https://github.com/jasonsdevspace/design-kit/issues/1123
[#1124]: https://github.com/jasonsdevspace/design-kit/issues/1124
[#1126]: https://github.com/jasonsdevspace/design-kit/issues/1126
[#1128]: https://github.com/jasonsdevspace/design-kit/issues/1128
[#1129]: https://github.com/jasonsdevspace/design-kit/issues/1129
[#1149]: https://github.com/jasonsdevspace/design-kit/issues/1149
[#1148]: https://github.com/jasonsdevspace/design-kit/issues/1148
[#1118]: https://github.com/jasonsdevspace/design-kit/issues/1118
[#1144]: https://github.com/jasonsdevspace/design-kit/issues/1144
[#1132]: https://github.com/jasonsdevspace/design-kit/issues/1132
[#1142]: https://github.com/jasonsdevspace/design-kit/issues/1142
[#1162]: https://github.com/jasonsdevspace/design-kit/issues/1162
[#1167]: https://github.com/jasonsdevspace/design-kit/issues/1167
[#1127]: https://github.com/jasonsdevspace/design-kit/issues/1127
[#1181]: https://github.com/jasonsdevspace/design-kit/issues/1181
[#1189]: https://github.com/jasonsdevspace/design-kit/issues/1189
[#1185]: https://github.com/jasonsdevspace/design-kit/issues/1185
[#1031]: https://github.com/jasonsdevspace/design-kit/issues/1031
[#1113]: https://github.com/jasonsdevspace/design-kit/issues/1113
[#1112]: https://github.com/jasonsdevspace/design-kit/issues/1112
[#1202]: https://github.com/jasonsdevspace/design-kit/issues/1202
[#1203]: https://github.com/jasonsdevspace/design-kit/issues/1203
[#1141]: https://github.com/jasonsdevspace/design-kit/issues/1141
[#1150]: https://github.com/jasonsdevspace/design-kit/issues/1150
[#1114]: https://github.com/jasonsdevspace/design-kit/issues/1114
[#1135]: https://github.com/jasonsdevspace/design-kit/issues/1135
[#1119]: https://github.com/jasonsdevspace/design-kit/issues/1119
[#1134]: https://github.com/jasonsdevspace/design-kit/issues/1134
[#1133]: https://github.com/jasonsdevspace/design-kit/issues/1133
[#1121]: https://github.com/jasonsdevspace/design-kit/issues/1121
[#1122]: https://github.com/jasonsdevspace/design-kit/issues/1122
[#1218]: https://github.com/jasonsdevspace/design-kit/issues/1218
[#1219]: https://github.com/jasonsdevspace/design-kit/issues/1219
[#1264]: https://github.com/jasonsdevspace/design-kit/issues/1264
[#1280]: https://github.com/jasonsdevspace/design-kit/issues/1280
[#1285]: https://github.com/jasonsdevspace/design-kit/issues/1285
[#1286]: https://github.com/jasonsdevspace/design-kit/issues/1286
[#1287]: https://github.com/jasonsdevspace/design-kit/issues/1287
[#1288]: https://github.com/jasonsdevspace/design-kit/issues/1288
[#1289]: https://github.com/jasonsdevspace/design-kit/issues/1289
[#1137]: https://github.com/jasonsdevspace/design-kit/issues/1137
[#1261]: https://github.com/jasonsdevspace/design-kit/pull/1261
[#1301]: https://github.com/jasonsdevspace/design-kit/issues/1301
[#1304]: https://github.com/jasonsdevspace/design-kit/issues/1304
[#1306]: https://github.com/jasonsdevspace/design-kit/issues/1306
[#1298]: https://github.com/jasonsdevspace/design-kit/issues/1298
[#1308]: https://github.com/jasonsdevspace/design-kit/issues/1308
[#1309]: https://github.com/jasonsdevspace/design-kit/issues/1309
[#1310]: https://github.com/jasonsdevspace/design-kit/issues/1310
[#1315]: https://github.com/jasonsdevspace/design-kit/issues/1315
[#1316]: https://github.com/jasonsdevspace/design-kit/issues/1316
[#1321]: https://github.com/jasonsdevspace/design-kit/issues/1321
[#1332]: https://github.com/jasonsdevspace/design-kit/issues/1332
[#1336]: https://github.com/jasonsdevspace/design-kit/issues/1336
[#1350]: https://github.com/jasonsdevspace/design-kit/issues/1350
[#1355]: https://github.com/jasonsdevspace/design-kit/issues/1355
[#1359]: https://github.com/jasonsdevspace/design-kit/issues/1359
[#1378]: https://github.com/jasonsdevspace/design-kit/issues/1378
[#1380]: https://github.com/jasonsdevspace/design-kit/issues/1380
[#1381]: https://github.com/jasonsdevspace/design-kit/issues/1381
[#1571]: https://github.com/jasonsdevspace/design-kit/issues/1571
[#1580]: https://github.com/jasonsdevspace/design-kit/issues/1580
[#1629]: https://github.com/jasonsdevspace/design-kit/issues/1629
[#1632]: https://github.com/jasonsdevspace/design-kit/issues/1632
[#1639]: https://github.com/jasonsdevspace/design-kit/issues/1639
[#1640]: https://github.com/jasonsdevspace/design-kit/issues/1640
[#1641]: https://github.com/jasonsdevspace/design-kit/issues/1641
[#1656]: https://github.com/jasonsdevspace/design-kit/issues/1656
[#1657]: https://github.com/jasonsdevspace/design-kit/issues/1657
[#1661]: https://github.com/jasonsdevspace/design-kit/issues/1661
[#1662]: https://github.com/jasonsdevspace/design-kit/issues/1662
[#1668]: https://github.com/jasonsdevspace/design-kit/issues/1668
[#1671]: https://github.com/jasonsdevspace/design-kit/issues/1671
[#1672]: https://github.com/jasonsdevspace/design-kit/issues/1672
[#1689]: https://github.com/jasonsdevspace/design-kit/issues/1689
[#1690]: https://github.com/jasonsdevspace/design-kit/issues/1690
[#1691]: https://github.com/jasonsdevspace/design-kit/issues/1691
[#1695]: https://github.com/jasonsdevspace/design-kit/issues/1695
[#1699]: https://github.com/jasonsdevspace/design-kit/issues/1699
[#1701]: https://github.com/jasonsdevspace/design-kit/issues/1701
[#1712]: https://github.com/jasonsdevspace/design-kit/issues/1712
[#1713]: https://github.com/jasonsdevspace/design-kit/issues/1713
[#1720]: https://github.com/jasonsdevspace/design-kit/issues/1720
[#1724]: https://github.com/jasonsdevspace/design-kit/issues/1724
[#1725]: https://github.com/jasonsdevspace/design-kit/issues/1725
[#1726]: https://github.com/jasonsdevspace/design-kit/issues/1726
[#1727]: https://github.com/jasonsdevspace/design-kit/issues/1727
[#1728]: https://github.com/jasonsdevspace/design-kit/issues/1728
[#1744]: https://github.com/jasonsdevspace/design-kit/issues/1744
[#1761]: https://github.com/jasonsdevspace/design-kit/issues/1761
[#1775]: https://github.com/jasonsdevspace/design-kit/issues/1775
[#1731]: https://github.com/jasonsdevspace/design-kit/issues/1731
[#1790]: https://github.com/jasonsdevspace/design-kit/issues/1790
[#1793]: https://github.com/jasonsdevspace/design-kit/pull/1793
[#1732]: https://github.com/jasonsdevspace/design-kit/issues/1732
[#1733]: https://github.com/jasonsdevspace/design-kit/issues/1733
[#1734]: https://github.com/jasonsdevspace/design-kit/issues/1734
[#1735]: https://github.com/jasonsdevspace/design-kit/issues/1735
[#1736]: https://github.com/jasonsdevspace/design-kit/issues/1736
[#1748]: https://github.com/jasonsdevspace/design-kit/issues/1748
[#1766]: https://github.com/jasonsdevspace/design-kit/issues/1766
[#1778]: https://github.com/jasonsdevspace/design-kit/issues/1778
[#1779]: https://github.com/jasonsdevspace/design-kit/issues/1779
[#1781]: https://github.com/jasonsdevspace/design-kit/issues/1781
[#1782]: https://github.com/jasonsdevspace/design-kit/issues/1782
[#1762]: https://github.com/jasonsdevspace/design-kit/issues/1762

## The sheets beside other systems

When the sheets' budget was raised to 11.5 KB, other systems' stylesheets were measured beside them
on 2026-11-18, to judge whether the kit's weight still fits what it covers. Each file in the table
was fetched from jsDelivr at the path named, minified by Lightning CSS 1.33.0 and gzipped at level 9
by Node's zlib, with Web Awesome's sheet first bundled with the sheets it imports. The kit's three
sheets were joined in the order a page loads them, as a bundler sends them, and measured the same
way. The budget at the time measured them another way, stripping only comments and blank lines and
gzipping at the default level, so the 9,579 bytes here and the 11,394 bytes of the 0.8.6 row are the
same sheets measured two ways. Sent as three files and each measured alone, the kit's sheets come to
10,201 bytes. The figures are a snapshot of the versions named, kept so the next raise starts from
them, and a row is checked again by fetching its file.

| System and file measured                                                    | What it covers                                     | Sent gzipped |
| --------------------------------------------------------------------------- | -------------------------------------------------- | ------------ |
| Simple.css, `simpledotcss@2.3.7/simple.min.css`                             | Plain HTML only, light and dark                    | 2,763 bytes  |
| Open Props, `open-props@1.7.23/open-props.min.css`                          | Tokens only, no pieces                             | 7,595 bytes  |
| The kit at 0.8.6, its three sheets joined                                   | Tokens, plain HTML and every piece, light and dark | 9,579 bytes  |
| Pico, `@picocss/pico@2.1.1/css/pico.classless.min.css`                      | Plain HTML, forms, light and dark                  | 9,984 bytes  |
| Pico, `@picocss/pico@2.1.1/css/pico.min.css`                                | The classless sheet plus a grid and a few pieces   | 11,293 bytes |
| Web Awesome, `@awesome.me/webawesome@3.15.0/dist-cdn/styles/webawesome.css` | Native elements, utilities and a theme             | 14,160 bytes |
| GOV.UK Frontend, `govuk-frontend@6.6.0/dist/govuk/govuk-frontend.min.css`   | Its pieces                                         | 15,814 bytes |
| Bootstrap, `bootstrap@5.3.9/dist/css/bootstrap.min.css`                     | Its pieces, a grid and utilities                   | 30,357 bytes |
| Bulma, `bulma@1.0.4/css/bulma.min.css`                                      | Its pieces, a grid and helpers                     | 64,651 bytes |

Measured the table's way when the budget was raised to 12 KB, the kit's sheets come to 9,587
bytes at 0.8.7 and 10,126 bytes with the prototype of the usability defaults in place, so with
every piece planned the kit stays between Pico's classless sheet and its full one.

The kit's sheets weigh about what Pico's do, a few hundred bytes either way by how they are sent,
while Pico draws plain pages, forms and a few pieces, and the kit also draws an app's frame, its tab
bar and toast, the dialog, the stepper, the rows and a grid of buttons. The larger systems weigh
more, though the figures compare sheets alone. Script is left out on every side, the kit's controls
included, which were held to 7.5 KB of their own then. Web Awesome keeps its pieces' styles in the
script that draws each one, so its sheet holds little of them, and GOV.UK's tabs and accordion and
Bootstrap's dialog and toast need script to work. The comparison is context for a raise and sets no
ceiling, since the rule above sets the budget.

## How it is tested

The paths are in `packages/design-kit`, and those of the budgets in the repository's `scripts`.

- `src/controls.test.ts` imports the module in plain Node and finds no export but its functions,
  and finds the React modules reaching the controls through the modules they use, never through
  `controls.js` or the build's plugin, each module one file the entry and the hooks both import, so
  a page holds one copy of the state, and only the arrival hook and the barrels reaching
  `presses.js` or `arrival.js`.
- `src/frames.test.ts` attaches a piece in a frame before the presses load, finds no listener added
  to the frame, then loads them and finds a press in the frame noted. It attaches a piece on the
  page and one in a frame with the presses not loaded, lets go of both and the frame's document
  without a takedown, and finds each collected after the collector runs.
- `scripts/chunks.test.ts` builds pages together over the package laid out as npm ships it and finds
  each page's chunks without another's piece: the form beside the table, the busy button beside the
  toast and a focus request beside the dialog. It finds nothing sent on a bare import, nothing sent
  for any internal module imported bare but the state and the presses, the entry importing neither,
  the presses held once, in a chunk two pages that ask for arrival focus share, and the modules
  importing in one direction, from the parts to the modules they share, with no
  cycle. With the package installed under a page's `node_modules`, it builds a page whose entry is
  the line the reference gives for a later chunk, read from the reference, and finds the presses in
  that entry's chunk and in no other, a page whose entry imports `focusOnArrival` unused and finds
  them only in the chunk of the view it loads later, and a page whose entry reads `waitOf` and
  finds the busy button only in the chunk of the view that attaches one.
- `scripts/react-entry.test.ts` finds no presses, by their selector `input[type="image"]`, and no
  listener for the page going out of sight in a page that keeps only `StatusProvider` and
  `useStatus`, no presses in one that keeps `useFocusAfterDraw` and `moveFocus`, and the presses in
  one that keeps `useArrivalFocus` or `focusOnArrival`.
- `.size-limit.json` at the repository's root holds every function, `attachTable` alone,
  `attachStepper`, `attachPanel`, `attachToast`, `attachRoving` and `attachDialog` each alone,
  `attachForm` alone, `focusOnArrival` alone, `keepFocus` alone, the presses imported bare, the
  status hooks alone, `useFocusAfterDraw` with `moveFocus`, `useArrivalFocus` alone, `useKeptFocus`
  alone, the status hooks with the focus pair, the same with `useArrivalFocus` and `useKeptFocus`,
  `attachPopover` alone, `pageWindow` alone, `waitOf` alone, `Callout` alone and each sheet to their
  budgets, on the built package. `smoke/sheets.test.ts` finds each sheet the build writes with every
  character of its source but its comments, its space and the selectors the build opens, holds those
  to the source's by what they match and weigh, finds that Lightning CSS gives the same rules from
  both once the source's selectors are put back, with the browser floor and without, and reads the
  same tokens and values from both as text.
  `smoke/modules.test.ts` finds no comment in a module the build writes, and the docs of every
  function of the controls in the types.
  `scripts/controls.test.ts` holds the theme script to its own and finds nothing of the theme script
  in a bundle of the theme names the controls import. `src/theme.test.ts` finds each theme word
  written in quotes as JSON writes it.
- `e2e/attach.spec.tsx` serves the components' markup and the module from an origin of its own under
  a policy that allows scripts only from it or by the theme script's hash and styles only from it.
  It finds both controls hidden with no script, the switch's line for a visitor without script in
  the markup and none of it drawn with script on, the saved choice shown once attached, a new one
  saved and drawn with nothing refused, a switch attached again saving once, a switch attached
  through the element that holds it, one choice shown on every switch, a switch hidden again once
  taken away, the choice saved meanwhile or held by the page shown and drawn on a switch attached
  after every switch was taken away, one element attached as a switch and then as a copy button, a
  choice from another tab followed, a choice the browser will not save held through a page restored
  by Back, and a copy saying Copied on the button and the status line, or Selected with the text
  selected where the clipboard is refused, and a copy button put back to Copy when it is taken away.
  It finds the switch read by its name and described by its note, and a copy made on Enter as on a
  click, and on Space where the clipboard is refused, with focus held on the button so the keys the
  status line names still reach the page. In a strip on a screen narrower than 20rem it finds the
  switch collapsed to one button naming the choice shown, the choices opened under it one to a row
  at the target with nothing below the strip moved, a pick by pointer closing them with focus on
  the button, the arrow keys moving the choice without closing them, Escape and a tap outside
  closing them, a swipe beside them leaving them open, and the row of choices back at 20rem. It
  finds the mark of a switch that keeps its room cleared as it is attached, with no gap once it is
  taken down, and kept under a signal already aborted or while its
  choices are not drawn yet. `e2e/chrome.spec.tsx` finds nothing moved as
  such a switch shows in a demo's footer, and no room kept without script or on paper.
- `e2e/arrival-presses.spec.tsx` serves a page whose first chunk imports `./arrival-presses` alone
  from the kit and loads a view by `import()` on a press, and finds the view's heading focused by
  `focusOnArrival` and by `useArrivalFocus`, with the ring after Enter and without it after a click,
  in every engine, and after a tap in Chromium.
- `e2e/panel.spec.ts` attaches a panel by its button and finds it started as the button says, opened
  and closed by the button and by its corner Close by pointer and keyboard with focus back on the
  button, every button that names it in step, a panel drawn again closed past a handler that stops
  the press, focus moved out of a panel the page's code closes, to what follows it or the main
  content, a Close in later content that reuses its id ignored, a button with no `aria-controls`
  refused, the same returned for a button attached twice, a stale detach leaving a button attached
  again alone, focus back on the button whose `set` opened the panel, the listener taken off only
  once every button is let go, a button the page points at another panel followed, an off button's
  press ignored and focus kept off it, a button attached later or drawn again following the panel as
  it is, and no accessibility violation with the panel open or closed, and in WebKit as well, a Done
  of the page's own pressed as Safari presses it, one that waits, one drawn away and one that moves
  focus first, an outer and an inner panel closed by one press, and a WebKit pointer press leaving
  the button unfocused, a link in the panel that closes it keeping the focus it moves or handing
  focus back where it moves none, and the Close tapped on a touch screen in WebKit.
- `e2e/pieces.spec.ts` holds how the switch, the pill and the copy button's words are drawn, that
  none cuts a word off under the wider text spacing a visitor may set, on a phone, and that the
  switch collapses to its name and one button in a demo's strip on a screen narrower than 20rem
  and keeps its row everywhere else.

## Amendments

- 0.5.0: by record 15, for the toast and the dialog, whose attach functions return what shows or
  opens them.
- 0.7.0: its budgets set again, as its tables give.
- 0.8.0: its budgets set again, as its tables give.
- 0.8.2: its budgets set again, as its tables give.
- 0.8.4: its budgets set again, as its tables give.
- 0.8.6: its budgets set again, as its tables give.
- 0.9.0: its budgets set again, as its tables give, for the listener the module adds to the document
  as it loads, and by record 20, for React pages, which attach some controls through a kit hook.
- 0.9.3: its budgets set again, as its tables give, by record 22, under which every attach takes a
  signal that takes its piece down, and by record 23, under which each signal that attaches an
  element holds its control.
- 0.9.4: its budgets set again, as its tables give, for the budgets of three entries of the
  controls, every budget of the controls measured, from the package as npm ships it, with one
  median, and a rule that lowers a budget, for the listener the module adds for the page going out
  of sight or coming back, for markup missing a part, which throws at the first attach even under a
  signal already aborted, for the controls shipped in parts a page's bundler can split, by record
  27, under which the room an app's frame keeps under a toast is told by a mark the toast's attach
  function writes on the frame, and by record 19, under which the module's listeners for presses and
  keys sit on the document of each frame of the page's own origin it reaches too.
- 0.9.5: its budgets set again, as its tables give.
- 0.9.6: its budgets set again, as its tables give, for every budget of the controls measured
  minified, as a site's production build sends them, for every budget held by size-limit and set
  with a fixed margin, and by record 19, under which the module's listeners for presses sit on a
  frame's document only while a piece is attached in it.
- 0.9.7: for the limit of `components.css`.
- 0.9.8: for the limits of `tokens.css`, `base.css` and `components.css`.
- 0.9.9: for the presses heard only once a page loads what asks for focus on arrival, the entry that
  only gathers the parts, the hooks that import the modules they use, the size entries of the status
  line, the focus hooks, the set a store page uses and `Callout` alone, the limits of `tokens.css`,
  `useArrivalFocus` alone and `components.css`, and a limit a batch's design sets once.
- 0.9.11: for the presses started alone by the `./arrival-presses` entry, with a size entry of its
  own, for the limits of `components.css`, `base.css` and `tokens.css`, and for the limits of every
  function of the controls and of the status hooks with the focus pair and `useArrivalFocus`.
- 0.9.12: for a control an inert picture draws as attached, by the sheet alone, with the switch's
  markup checking System by record 39, for the limits of `components.css` and `tokens.css`, and for
  the size entries of `keepFocus` alone and `useKeptFocus` alone, with `useKeptFocus` joining the
  set a store page uses.
- 0.9.13: for the limits of every function of the controls, of the status hooks with the focus pair,
  with and without `useArrivalFocus` and `useKeptFocus`, of `tokens.css` and of `components.css`,
  for the size entries of `keepFocus` alone and `useKeptFocus` alone, and for those of
  `useFocusAfterDraw` with `moveFocus` and of `focusOnArrival` alone.
- 0.9.14: for the limits of `useKeptFocus` alone and `Callout` alone, and by record 51, under which
  a stepper's press asks its page before the value changes, by an event of the kit's own name.
- 0.9.15: for the limits of `keepFocus` alone, of `useKeptFocus` alone, of `components.css` and of
  the status hooks with the focus pair, `useArrivalFocus` and `useKeptFocus`.
- 0.9.16: for the limits of `components.css`, of `keepFocus` alone, of `useKeptFocus` alone and of
  the status hooks with the focus pair, `useArrivalFocus` and `useKeptFocus`, the last three raised
  for a change held for the next batch and kept until the size audit after 0.9.16, and the size
  entry of `pageWindow` alone, with the figures as 0.9.16 released them.
- 0.9.17: for the limits of `tokens.css`, `base.css` and `components.css`, with a sheet measured as
  it ships, without its comments, for [#1406], for the limit of `components.css` raised for a panel
  under its button ([#1432]), and for the size entry of `attachPopover` alone, with the figures as
  0.9.17 released them.
- 0.9.18: for the limit of `components.css`, raised ahead of a row's figure moving under its words
  ([#1441]) and a page title that keeps a long word whole ([#1480]), and raised again to 19 KiB with
  the width that holds the room of a subject's picture while its file loads ([#1499], [#1501]),
  with the figures as 0.9.18-rc.0 and 0.9.18 released them.
- 0.9.19: for a sheet shipped and measured compact, with the limit of `components.css` lowered to 16
  KiB, and for the modules shipped without their comments, for [#1498], for the controls exported in
  groups, so the whole has room under its limit ([#1523]), and for the selectors the build opens
  ([#1463]), with the figures as 0.9.19-rc.0 and 0.9.19 released them.
- 0.9.20: for a page's headings, which give way to a narrow phone's width, each level a little
  sooner ([#1571]), with no limit moved and the figures as 0.9.20-rc.0 and 0.9.20 released them.
- 0.9.21: for a limit of its own on each of the five largest functions of the controls that had
  none, and a lower one on `attachTable` alone ([#1641]), with no limit raised and the figures as
  0.9.21-rc.0 and 0.9.21 released them.
- 0.9.22: for a theme switch marked `data-waits`, which keeps its room until it is attached
  ([#1656]), with no limit moved and the figures as 0.9.22-rc.0 and 0.9.22 released them.
- 0.9.23: for the limit of every function of the controls, raised to 22.75 KiB for a refused form
  that takes the fields that belong to it ([#1668]), with no other limit moved and the figures as
  0.9.23-rc.0 and 0.9.23 released them.
- 0.9.24: for the limit of every function of the controls, raised to 23 KiB for a refused form's
  error summary ([#1690]), with no other limit moved and the figures as 0.9.24-rc.0 and
  0.9.24 released them.
- 0.9.25: for the limit of `components.css`, raised to 16.25 KiB for a kept room whose stand-ins
  share one place ([#1712], [#1713]), with no other limit moved and the figures as 0.9.25-rc.0
  and 0.9.25 released them.
- 0.9.26: for the limit of every function of the controls, raised to 23.25 KiB for a toast's reading
  of what a frame scaled by zoom shows in newer WebKit ([#1761]), with no other limit moved and the
  figures as 0.9.26-rc.0 and 0.9.26 released them.
- 0.10.0: for the size entry of `waitOf` alone, in a module of its own ([#1775]), with no limit
  moved, and for the limits of `components.css` and of every function of the controls, raised to 18
  KiB and 25.5 KiB once for the batch from a prototype of the remote screen and an estimate for each
  other piece ([#1782]), with no other limit moved, for the size entry of `attachRemoteScreen` alone
  at 3.75 KiB ([#1733]), and for its sheet limits holding design-kit's part of every page of the
  site, whose own styles the site holds to a budget apart ([#1762]), with the figures as 0.10.0-rc.0
  released them, and for the limit of every function of the controls, raised once more to 26.25 KiB
  for the rest of the batch ([#1731]), with no other limit moved.
