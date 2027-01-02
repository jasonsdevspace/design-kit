# 66. A toolbar folds into its own list, drawn as a sheet

**Status:** accepted

## Context

An app screen with several tools for one thing, such as the keys, the drive and the power of a
computer shown on a remote screen, had no piece for a row of them. The app bar holds a title and
one button, and the button grid draws equal cells by its columns. A toolbar's tools are as wide as
their words, move by the arrow keys, sit beside a few words of state, and on a phone have to fold
behind one button. The button opens the same tools in the same order at the foot of the window,
where a thumb reaches them ([#1734]).

React Aria's Toolbar and Radix's Toolbar give roving focus and an orientation, and handle no
overflow. React Spectrum's ActionGroup, with `overflowMode="collapse"`, folds the tools that do not
fit into a menu button whose overlay is a tray on a phone. design-kit's site header already folds
its pages this way, as record 57 has it: one list, drawn in place or opened over the page.

## Options

**A. The tools are one list marked `popover`, drawn in the row or opened as a sheet.** Chosen.

**B. A sheet dialog, `dk-dialog-sheet`, that holds the tools on a phone.** Rejected. A closed
`dialog` cannot be drawn in the row, and ARIA in HTML lets a `dialog` take no role but
`alertdialog`, so it cannot be the toolbar. The tools would be written twice, once in the row and
once in the dialog, with two sets of ids and two sets of panels, or a script would move them
between the two, which a React page does not survive. A modal dialog would also make the page
inert, so the status messages of the remote screen under it would go unheard while it is open.

**C. The tools that do not fit fold into a menu, as React Spectrum's do.** Rejected. It measures the
row in script after the first draw, a `menu` holds menu items rather than the buttons and panels a
tool opens, and a page with no script would never fold.

## Decision

Option A. A toolbar is `dk-toolbar`, a query container. Its tools are `dk-toolbar-tools`, marked
`popover` and `role="toolbar"`, with a name. Where the toolbar's content box is 40rem wide or more,
the list is drawn in the row, each tool as wide as its words, and `dk-toolbar-state` at the row's
end holds words for the state. Under 40rem the list is hidden behind `dk-toolbar-fold`, a button
whose `popovertarget` names it, and the open list is drawn as a sheet at the window's foot over a
scrim. 40rem is the site header's line, so the state's words wrap under the tools between 640 and
about 720 pixels of content, and no tool is hidden on an upright iPad or in a narrow window. The
line is a literal in `@container`, which reads no property, as record 25 has it, and it scales with
the text size, since a container query measures in the root's rem.

The sheet rises from the window's foot as it opens, by one `translate` transition from
`@starting-style`, and closes at once, as the site header's open list does and as Safari and Firefox
close a popover they cannot hold over the page. A leave by the way it rose, as `dk-dialog-sheet` has
by record 61, is a rule on the closed list, which also matches the list in the row as the toolbar
narrows past 40rem, and slid the row's tools off as they folded away. Keeping it for the sheet alone
would take script. Under reduced motion the base sheet cuts its transition, as it does the sheet
dialog's, so the sheet opens in place. In the row, the list keeps a dark part's scheme with
`color-scheme: inherit`, since the base sheet gives whatever opens over a dark part the page's
scheme, and the row's words otherwise drew at 1.07 to 1 on the part's ground. The fold button's
pressed look is written as the site header's, from the toolbar down, so it reaches no neighbor.

No attach function is new. `attachRoving(list)` moves by where the tools are drawn, left and right
in the row and up and down in the sheet's column, and the page writes `role="toolbar"`, which the
attach keeps. `attachPopover()` on the fold button closes the sheet as focus leaves, and on each
tool opens the tool's panel right after it, a popover nested in the sheet, so the sheet stays open
while a panel is. The browsers hand focus back only from the first popover open in a stack, so with
no script focus falls to the page's body as a nested panel closes, in Chromium, WebKit and Firefox.
At the panel's `toggle` event it is still in the panel, except in Firefox after a press on the
panel's own button, where it is on the body already. So `attachPopover` hands focus to the button as
its panel closes with focus in it, only where the button still sits in an open popover as the panel
closes, and where focus is then still in the panel or on the body, read from the document where
focus is outside the button's shadow root. A lone panel is left to the browser. No browser hands
focus back as a press outside closes a popover, and focus goes where the press lands, so a press
outside needs no rule of its own. Record 53 takes a sentence for it, and record 19 a line.

The toolbar takes dk-subject's holder lines, as record 55 has them, so it fills a flex row beside an
aside and a centered grid, and answers `min(20rem, 100vw - 4rem)` in a float, where a query
container otherwise draws 0 wide. `flex-grow` grows the block axis in a flex column, where it drew
an empty band under the tools, so the toolbar also takes `max-block-size: max-content`, and in
design-kit's own columns, `dk-tabbar-page` and `dk-footer-page`, no grow at all.

## Consequences

- The sheet is not modal, so a screen reader's swipe past its last tool leaves it for the page under
  the scrim, as the site header's open list does. The remote screen's status messages stay heard
  while it is open.
- Firefox reads no `max-content` in a maximum height ([Bugzilla 1672559]), so in a flex column a
  page writes itself it still grows the toolbar into the column's spare height. The reference says
  so. dk-subject has the same holder lines and the same growth, and the reference shows it in no
  flex column.
- The roving stop is placed a frame after the sheet opens, by the roving attach's watch on size, so
  a Tab pressed within one frame of opening passes it.
- A page whose tool acts at once closes the sheet with `hidePopover()` itself, since the sheet stays
  open while a tool's panel is open.
- A remote screen in full screen holds its toolbar, as the wrapper's first child, and its status
  line. iPhone Safari cannot put a part of the page in full screen, so the reference's Full screen
  tool shows only where the browser can, and WebKit drops focus on the page as full screen closes
  an open sheet unless the page closes the sheet first, which the reference's script does.
- Measured by size-limit with Rolldown 1.5.1 over a build of the change and of main at c919fe7,
  `components.css` goes from 16,775 to 17,060 bytes, 285 more where record 13 estimated 350 to 550,
  every function of the controls from 25,632 to 25,733, 101 more where it estimated up to 400, and
  `attachPopover` alone from 1,138 to 1,240, with 40 to spare under its 1.25 KiB. No other entry
  moves.
- The classes are public once released, so taking them out is a breaking change.

## How it is tested

`toolbar.spec.ts`, in Chromium, WebKit and Firefox, draws the reference's toolbar over its remote
screen and holds the row at 1024 pixels, each tool as wide as its words and the state at the end,
the arrow keys in it, the fold at 320, 360 and 390 with the sheet at the window's foot listing the
row's tools in order over a scrim, Tab and the arrows in the sheet, a tool's panel open over it,
Escape, Done and Close handing focus back, focus leaving and a tap on the scrim closing it, a tap on
words outside a panel on a touch screen leaving focus where it lands, a tap on a second tool in the
sheet opening its panel with focus kept on that tool, the sheet closing at once, a tool and the fold
button pressed in control, a phone turned with the sheet open, reflow at 320, 768, 1280 and 1600
with and without text spacing, the holders, the audit in both themes and right to left. Its column
holders are `dk-tabbar-page` and `dk-footer-page` in every engine and a page's own flex column
outside Firefox. In Chromium it holds twice the text size, the row's tools still as the toolbar
narrows past 40rem, the tree a screen reader is given, expanded state included, and forced colors,
by a picture. `dark-part.spec.tsx` holds the row in the part's scheme and the opened sheet in the
page's, `remote-screen.spec.ts` the remote screen in full screen in Chromium and WebKit, with focus
on the fold button after Full screen is pressed from the sheet, and `shadow.spec.ts` a page's own
move of focus kept as it closes a panel in a shadow root, focus on the body read from the document
there for a panel whose button sits in an open popover, and, on a touch screen in every engine,
focus left off a lone panel's button as a tap on the page's words outside the shadow root closes it.

[#1734]: https://github.com/jasonsdevspace/design-kit/issues/1734
[Bugzilla 1672559]: https://bugzilla.mozilla.org/show_bug.cgi?id=1672559
