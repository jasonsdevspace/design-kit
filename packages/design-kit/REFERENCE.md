# @jasonsdevspace/design-kit reference

The markup, the rules and the React props for every piece. The package README links it at each
release's tag, so it matches the version a page installs. [The package README](README.md) says what
design-kit is and how to set it up, and [the site](https://design-kit.dev/) shows each piece live in
both themes.

## Contents

- [The sheets](#the-sheets)
    - [A look of its own](#a-look-of-its-own)
        - [A dark part of a page](#a-dark-part-of-a-page)
    - [Properties a page sets](#properties-a-page-sets)
    - [A widget in a shadow root](#a-widget-in-a-shadow-root)
- [Layers and palettes](#layers-and-palettes)
- [Page chrome](#page-chrome)
    - [Edge cases of the page chrome](#edge-cases-of-the-page-chrome)
    - [A footer at the foot of a short page](#a-footer-at-the-foot-of-a-short-page)
    - [Site header](#site-header)
        - [A site header that folds](#a-site-header-that-folds)
        - [A pinned site header](#a-pinned-site-header)
    - [Keeping a part's room](#keeping-a-parts-room)
- [Controls](#controls)
    - [Buttons](#buttons)
        - [A button for the current page](#a-button-for-the-current-page)
        - [A row of page numbers](#a-row-of-page-numbers)
        - [A busy button](#a-busy-button)
        - [Edge cases of a button](#edge-cases-of-a-button)
    - [Fields](#fields)
        - [A field's width](#a-fields-width)
        - [A field's height](#a-fields-height)
        - [A plain form](#a-plain-form)
        - [A required or an optional field](#a-required-or-an-optional-field)
        - [Read only, off, busy and disabled](#read-only-off-busy-and-disabled)
        - [A value of words](#a-value-of-words)
        - [A field with a button](#a-field-with-a-button)
            - [A field with a button in a row](#a-field-with-a-button-in-a-row)
        - [A field for code](#a-field-for-code)
        - [A file field](#a-file-field)
        - [A drop zone](#a-drop-zone)
        - [Fields side by side](#fields-side-by-side)
        - [A refused form](#a-refused-form)
        - [An error summary](#an-error-summary)
        - [Edge cases of a refused form](#edge-cases-of-a-refused-form)
    - [Choice fields](#choice-fields)
        - [A choice that is off](#a-choice-that-is-off)
        - [Choices as cards](#choices-as-cards)
        - [Edge cases of a choice field](#edge-cases-of-a-choice-field)
    - [A checkbox field](#a-checkbox-field)
    - [A list of options](#a-list-of-options)
    - [Stepper](#stepper)
        - [A stepper in a row](#a-stepper-in-a-row)
        - [Edge cases of a stepper](#edge-cases-of-a-stepper)
    - [Slider](#slider)
        - [How a slider is drawn](#how-a-slider-is-drawn)
    - [Dialog](#dialog)
        - [A panel from the side](#a-panel-from-the-side)
        - [A Close in the corner](#a-close-in-the-corner)
        - [Edge cases of a dialog](#edge-cases-of-a-dialog)
    - [A panel under its button](#a-panel-under-its-button)
    - [Callouts](#callouts)
        - [An answer to a press](#an-answer-to-a-press)
        - [A failure with Try again](#a-failure-with-try-again)
        - [Edge cases of a callout](#edge-cases-of-a-callout)
    - [Toast](#toast)
        - [Edge cases of a toast](#edge-cases-of-a-toast)
    - [Disclosures](#disclosures)
    - [Pills](#pills)
    - [Badges](#badges)
    - [Tabs](#tabs)
        - [A tab row on its column's edges](#a-tab-row-on-its-columns-edges)
        - [A tab row on its container's rule](#a-tab-row-on-its-containers-rule)
    - [Icons](#icons)
    - [Eyebrows](#eyebrows)
    - [Breadcrumb](#breadcrumb)
- [Theme switch and copy button](#theme-switch-and-copy-button)
    - [Theme switch](#theme-switch)
        - [A picture for each theme](#a-picture-for-each-theme)
    - [Copy button](#copy-button)
        - [A copy button for a code block](#a-copy-button-for-a-code-block)
            - [A code block with tabs](#a-code-block-with-tabs)
        - [A copy button beside a command](#a-copy-button-beside-a-command)
- [Status, focus, waits and progress](#status-focus-waits-and-progress)
    - [Status line](#status-line)
    - [Moving focus after a change](#moving-focus-after-a-change)
        - [Moving focus in React](#moving-focus-in-react)
        - [Focus without scrolling](#focus-without-scrolling)
        - [Focus on arrival](#focus-on-arrival)
        - [When a later change takes the control away](#when-a-later-change-takes-the-control-away)
        - [When a request lands](#when-a-request-lands)
        - [Edge cases of moving focus](#edge-cases-of-moving-focus)
            - [An id inside a shadow root](#an-id-inside-a-shadow-root)
            - [A request as its component unmounts](#a-request-as-its-component-unmounts)
    - [Where focus can be](#where-focus-can-be)
    - [A part of the page that is loading](#a-part-of-the-page-that-is-loading)
        - [A waiting line drawn with the first HTML](#a-waiting-line-drawn-with-the-first-html)
            - [Try again after a first load fails](#try-again-after-a-first-load-fails)
    - [Progress](#progress)
- [Content pages](#content-pages)
    - [A heading on a narrow phone](#a-heading-on-a-narrow-phone)
    - [A page's contents](#a-pages-contents)
    - [Bands and groups of sections](#bands-and-groups-of-sections)
        - [A hero](#a-hero)
        - [A band's heading with its action](#a-bands-heading-with-its-action)
    - [Stacks](#stacks)
    - [Split rows, notes and numerals](#split-rows-notes-and-numerals)
    - [Description lists](#description-lists)
    - [A picture beside its facts](#a-picture-beside-its-facts)
- [Explainer pages](#explainer-pages)
    - [Page layout](#page-layout)
    - [Steps](#steps)
    - [Panels](#panels)
        - [A raised panel](#a-raised-panel)
    - [Tables](#tables)
        - [A pinned first column](#a-pinned-first-column)
    - [Code blocks](#code-blocks)
- [App pieces](#app-pieces)
    - [App frame](#app-frame)
        - [A screen that leaves room for a toast](#a-screen-that-leaves-room-for-a-toast)
        - [A compact action beside the main one](#a-compact-action-beside-the-main-one)
    - [Tab bar](#tab-bar)
    - [Button grid](#button-grid)
    - [Rows](#rows)
        - [A row that is off](#a-row-that-is-off)
        - [An empty state](#an-empty-state)
        - [A row with several buttons](#a-row-with-several-buttons)
        - [A row with a picture](#a-row-with-a-picture)
        - [Tiles](#tiles)
            - [Tiles in columns](#tiles-in-columns)
            - [A picture beside the words that is not square](#a-picture-beside-the-words-that-is-not-square)
            - [Cards that lead nowhere](#cards-that-lead-nowhere)
            - [A tile with actions](#a-tile-with-actions)
            - [A card covered by one link](#a-card-covered-by-one-link)
    - [Toolbar](#toolbar)
    - [A remote screen](#a-remote-screen)
        - [A remote screen in full screen](#a-remote-screen-in-full-screen)
- [React components](#react-components)
- [Taking a control down](#taking-a-control-down)
    - [A signal already aborted](#a-signal-already-aborted)
    - [Signals that hold a control](#signals-that-hold-a-control)
    - [Handing focus back](#handing-focus-back)
    - [Whose options apply](#whose-options-apply)
    - [A page that draws its own screens](#a-page-that-draws-its-own-screens)
- [What the package exports](#what-the-package-exports)
    - [`@jasonsdevspace/design-kit/tokens.css`](#jasonsdevspacedesign-kittokenscss)
    - [`@jasonsdevspace/design-kit/tokens.resolver.json`](#jasonsdevspacedesign-kittokensresolverjson)
    - [`@jasonsdevspace/design-kit/base.css`](#jasonsdevspacedesign-kitbasecss)
    - [`@jasonsdevspace/design-kit/components.css`](#jasonsdevspacedesign-kitcomponentscss)
    - [`@jasonsdevspace/design-kit/theme`](#jasonsdevspacedesign-kittheme)
    - [`@jasonsdevspace/design-kit/controls`](#jasonsdevspacedesign-kitcontrols)
    - [`@jasonsdevspace/design-kit/react`](#jasonsdevspacedesign-kitreact)
    - [`@jasonsdevspace/design-kit/vite`](#jasonsdevspacedesign-kitvite)
    - [`@jasonsdevspace/design-kit/arrival-presses`](#jasonsdevspacedesign-kitarrival-presses)
- [The theme contract](#the-theme-contract)

## The sheets

`base.css` and `components.css` load after `tokens.css`, since the tokens' first statement declares
the order of the `dk` layers. `base.css` draws selected text on the accent rather than on the
browser's blue, since a page keeps one accent, and in the text the accent carries. It sizes an `h2`
and an `h3` with no class as browsers do, up to a limit [on a narrow
phone](#a-heading-on-a-narrow-phone). It sets inline code a step smaller than the text around it and
lets a long name break anywhere rather than push a narrow column wider. Inside a `pre` code takes
the block's size, and inside a link it keeps the link's underline. A link in running text keeps the
browser's underline, in a paragraph, a list, a callout, a panel, a dialog, a table, a toast, the
strip or the footer, since the accent stands too close to the text around it to mark a link by its
color alone, and a footer's link takes the footer's own muted color. A piece that is a link, such as
a button, a pill, a tab, a row or a tab bar's link, takes the underline off in its own class, since
its edge, its sign or its place in a row of links marks it instead, and the site header's brand
stands at the header's start, where a link home is looked for. A text button puts the underline
back, having no edge. The base also puts a pointer cursor on a `<summary>`, and on a checkbox or
radio and the label around it. A field's `placeholder` is drawn in `--dk-muted`, so it follows a
page's own palette, and in forced colors it keeps the browser's own color. Leave it off a field that
is disabled or read-only, where it can be taken for a value.

An `img` or a `video` in a page's flow is never wider than its column, and keeps its shape as it
shrinks, while one narrower than its column keeps its own size. The ratio its `width` and `height`
attributes give holds its room until the file arrives, so a file of that shape moves nothing when
it does. From then on it takes the file's own shape, so a page that wants a box of another shape,
such as a square avatar of a 4:3 photo with `object-fit: cover`, sets its height in CSS. A `height`
given alone is kept, and so is one beside a `width` in percent, which gives no ratio. A picture
with a height alone that is wider than its column narrows out of shape, so it takes a `width` as
well. An `img` or a `video` inside a flex item or a table cell sized by its content shrinks with it
rather than running past it, and a page that wants it held at its size gives it a `min-width`. An
inline `svg` and a `canvas` are not capped, and keep the size the page gives them.

`dk-visually-hidden` keeps words out of sight and still read by a screen reader. The box stays
where its words are, with no width and a pixel of height, so it widens and scrolls nothing in a page
or a frame, whichever way the page and each part of it are written. An empty live callout is drawn
the same way. Nothing a keyboard reaches goes inside it or wears it, since the clip hides the ring
of whatever is focused there. A skip link is `dk-skip`, which shows at the top of the page once it
is focused. While hidden it keeps a pixel of width, since Safari 17 does not let the keyboard reach
a link with no width. A link that should show where it stands once it is focused is
`dk-hidden-until-focus`.

`dk-hidden-until-focus` keeps a link out of sight until it takes focus, from the keyboard or from a
script, and then shows it where it stands, on a line of its own with the focus ring, at a field's
height, and at a thumb's target on a phone and in an app. Showing it moves what follows down by that
line, and hiding it again moves it back. Use it only for a link that repeats a way the page already
shows, such as a link back to the contents at the end of a section, since a visitor with a mouse or
a touch screen never sees it. Write it between blocks, as one of its container's own pieces, not in
running text and not as an item of a list, so it has a line of its own. A block that holds only the
link, such as `<p><a class="dk-hidden-until-focus" href="#contents">Back to contents</a></p>`, is a
piece in sight while the link is hidden, so the piece after it can stand a step lower, and a panel,
a dialog, a band, a hero or a group of sections that it ends grows by a step. Where a page needs a
wrapper of its own around the link, such as one it hides at some widths, write that wrapper last in
a section written straight in a content page or an explainer, not in a group's section or a band,
with another section after it or, last on the page, a `dk-footer` after the page. Its step then
folds into the room above the next section or the footer. An explainer that keeps no end room of its
own, such as one drawn inside another piece, can end a step lower with no footer after it, while one
that ends on a band's room folds the step into that room. A section that starts a formatting context
of its own, such as one with `container-type: inline-size`, `display: flow-root` or an overflow
other than visible, keeps the step at its end instead, since margins do not collapse through it, so
the next section or the footer starts a step lower. Do not make it the first thing the keyboard
reaches in a dialog, since a dialog moves focus there as it opens and would show it to every
visitor. While hidden it takes no width, as `dk-visually-hidden` does, so it scrolls nothing and a
screen reader reads it in its place. Safari 17 does not let the keyboard reach it while it is
hidden, and Safari 18 and later do.

`dk-hidden-in-print` leaves a piece off paper, such as a Print button or an invitation that means
nothing printed, and does nothing on screen. On paper the room a content page keeps under its last
section and the room it, an explainer or a footer page ends on pass over it, as they pass over a
piece out of sight on screen, so the page prints with the room it has without that piece. The class
hides by `display: none !important`, so a display the page gives the piece, in its own rules or a
style attribute, does not bring it back on paper. The steps that differ under a title, a heading, an
eyebrow or a field's intro do not pass over it, so on paper the piece after one written right after
those takes the flow's step rather than the shorter one. Nor does the rule that draws a button right
after a section or a group of sections as a block, so on paper a button written after the marked
piece there stands the flow's step further down than the section's step, where a block's step folds
into it. Write it after the first piece of its container, or inside an element of its own.
`components.css` already leaves off paper the theme switch, the copy button, the skip link, a tab
bar, a toast and a site header's pages and tools, so none of those needs the class. A page that
keeps its own print rule, such as Tailwind's `print:hidden`, spaces as it did, with the end room on
the hidden piece.

Every token's value, each color in both themes, and the contrast of each color pairing are on [the
tokens page](https://design-kit.dev/tokens/).

The tokens `tokens.css` declares on the root are also in the Design Tokens Community Group's format,
2025.10, in `tokens.resolver.json`, which the package exports for a tool that reads that format. It
is one resolver document: its base set holds every token the two themes share, and its theme
modifier splits each color's and shadow's `light-dark()` into a light and a dark context, light by
default. A token the format cannot write is in `tokens.css` alone: a length in `em`, the keyword
`auto`, and a value the browser works out as it draws, from the visitor's text size, the page's
width or what a phone keeps at its edges, as the paddings held by `min()`, the safe area, the
column's inset and where a band's content starts are. A token set on a piece rather than the root,
such as `--dk-flow-step`, is left out too. A token renamed in the file breaks a tool that reads it,
just as a custom property renamed in the sheet breaks a page.

<details>
<summary>Every token, with its value or role</summary>

| Tokens                                                                                            | Value or role                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--dk-bg`, `--dk-surface`, `--dk-raised`                                                          | the page, a card, and what floats over both                                                                                                                                                                                                                                                                                                                                                        |
| `--dk-fg`, `--dk-muted`                                                                           | text, and text that steps back                                                                                                                                                                                                                                                                                                                                                                     |
| `--dk-line`, `--dk-control`                                                                       | a rule, and a control's edge                                                                                                                                                                                                                                                                                                                                                                       |
| `--dk-bar`                                                                                        | the fill of a bar with its amount written across it, on `--dk-bg` or `--dk-surface`, never `--dk-line`, with the amount in `--dk-fg`                                                                                                                                                                                                                                                               |
| `--dk-accent`, `--dk-on-accent`                                                                   | links, the lead action, and text on it                                                                                                                                                                                                                                                                                                                                                             |
| `--dk-highlight`                                                                                  | what is chosen or pointed at                                                                                                                                                                                                                                                                                                                                                                       |
| `--dk-success`, `--dk-success-bg`                                                                 | what went right, and its ground                                                                                                                                                                                                                                                                                                                                                                    |
| `--dk-danger`, `--dk-danger-bg`                                                                   | what went wrong, and its ground                                                                                                                                                                                                                                                                                                                                                                    |
| `--dk-warning`, `--dk-warning-bg`                                                                 | what needs care before it goes wrong, and its ground                                                                                                                                                                                                                                                                                                                                               |
| `--dk-scrim`                                                                                      | what dims the page behind a dialog                                                                                                                                                                                                                                                                                                                                                                 |
| `--dk-space-1` to `--dk-space-8`                                                                  | 0.25, 0.5, 0.75, 1, 1.5, 2, 3 and 4rem                                                                                                                                                                                                                                                                                                                                                             |
| `--dk-text-caption`, `--dk-text-small`, `--dk-text-body`                                          | 0.85, 0.9 and 1rem                                                                                                                                                                                                                                                                                                                                                                                 |
| `--dk-text-lead`, `--dk-text-title`                                                               | 1.1 and 1.25rem                                                                                                                                                                                                                                                                                                                                                                                    |
| `--dk-text-heading`, `--dk-text-display`                                                          | 1.5 and 1.75rem                                                                                                                                                                                                                                                                                                                                                                                    |
| `--dk-text-hero`                                                                                  | 2.25rem, a hero's title from 48rem                                                                                                                                                                                                                                                                                                                                                                 |
| `--dk-text-numeral`                                                                               | 3.5rem, a figure read from across a table                                                                                                                                                                                                                                                                                                                                                          |
| `--dk-text-code`                                                                                  | 0.9em, a step under the text around it                                                                                                                                                                                                                                                                                                                                                             |
| `--dk-leading-tight`, `--dk-leading-body`                                                         | 1.2 and 1.5                                                                                                                                                                                                                                                                                                                                                                                        |
| `--dk-weight-normal`, `--dk-weight-medium`, `--dk-weight-strong`                                  | 400, 500 and 600                                                                                                                                                                                                                                                                                                                                                                                   |
| `--dk-tracking-caps`                                                                              | 0.06em, the tracking of a label in caps                                                                                                                                                                                                                                                                                                                                                            |
| `--dk-font-sans`, `--dk-font-mono`                                                                | the system's sans and mono stacks                                                                                                                                                                                                                                                                                                                                                                  |
| `--dk-radius-small`, `--dk-radius`, `--dk-radius-large`                                           | 0.25, 0.375 and 0.5rem                                                                                                                                                                                                                                                                                                                                                                             |
| `--dk-radius-pill`                                                                                | 999px, round ends on a tab or a tag                                                                                                                                                                                                                                                                                                                                                                |
| `--dk-ring-width`, `--dk-ring-offset`                                                             | 2px and 2px                                                                                                                                                                                                                                                                                                                                                                                        |
| `--dk-indicator-width`                                                                            | 2px, the line under a chosen tab and over a tab bar's current place                                                                                                                                                                                                                                                                                                                                |
| `--dk-field-height`, `--dk-field-inline`                                                          | a field's height, 2.25rem, and its inline padding, 0.75rem                                                                                                                                                                                                                                                                                                                                         |
| `--dk-button-block`                                                                               | 0.375rem, a button's padding above and below its words, which a busy button's dots follow, so a page that sets it smaller makes the dots smaller too                                                                                                                                                                                                                                               |
| `--dk-target-small`                                                                               | 1.5rem, a small text button's least width, which is never under 24 pixels                                                                                                                                                                                                                                                                                                                          |
| `--dk-target`                                                                                     | 2.75rem, the touch target on a phone and in an app                                                                                                                                                                                                                                                                                                                                                 |
| `--dk-target-large`                                                                               | 3.5rem, a target pressed at arm's length                                                                                                                                                                                                                                                                                                                                                           |
| `--dk-strip`, `--dk-strip-tools`                                                                  | 2.5rem, and `auto`, the room kept for switches                                                                                                                                                                                                                                                                                                                                                     |
| `--dk-measure`, `--dk-column`                                                                     | 34rem and 72rem                                                                                                                                                                                                                                                                                                                                                                                    |
| `--dk-app-column`, `--dk-app-bar`                                                                 | 28rem, the widest an app's frame grows, and 4rem, the least height of its bar                                                                                                                                                                                                                                                                                                                      |
| `--dk-app-body`                                                                                   | 8rem, the least height of an app's body, a few lines it can scroll, and none in a picture                                                                                                                                                                                                                                                                                                          |
| `--dk-dialog-width`                                                                               | 32rem, the widest a dialog grows in the middle of a screen                                                                                                                                                                                                                                                                                                                                         |
| `--dk-space-4-held`                                                                               | `--dk-space-4` stopping at 16px: a panel's and a tile's inset on a phone and in an app, through `--dk-card-inset`, a dialog's on a phone and in an app, an app frame's sides through `--dk-app-side`, a page's sides through `--dk-band-left` and `--dk-band-right`, and a dialog's gap from the screen's edges                                                                                    |
| `--dk-space-5-held`                                                                               | `--dk-space-5` stopping at 24px, a dialog's padding on a wide screen                                                                                                                                                                                                                                                                                                                               |
| `--dk-field-inline-held`                                                                          | `--dk-field-inline` stopping at 12px, a stepper's inline padding                                                                                                                                                                                                                                                                                                                                   |
| `--dk-stack-pinned`, `--dk-stack-raised`, `--dk-stack-bar`, `--dk-stack-toast`, `--dk-stack-skip` | the order things sit over one another, lowest first: a pinned cell, a list that opens, a bar at an edge, a toast, the skip link                                                                                                                                                                                                                                                                    |
| `--dk-shadow-raised`                                                                              | `0 6px 24px light-dark(rgb(0 0 0 / 0.18), rgb(0 0 0 / 0.5))`                                                                                                                                                                                                                                                                                                                                       |
| `--dk-shadow-resting`                                                                             | `0 1px 3px light-dark(rgb(0 0 0 / 0.12), rgb(0 0 0 / 0.4))`, the lift of a raised panel                                                                                                                                                                                                                                                                                                            |
| `--dk-duration-short`, `--dk-duration-medium`                                                     | 150ms and 250ms, a change of state and a surface arriving                                                                                                                                                                                                                                                                                                                                          |
| `--dk-wait`                                                                                       | 400ms, how long a wait goes unremarked before a loading line shows. It takes one time in `s` or `ms`. Any other value gives no wait, and a `calc()`, which the sheets resolve, gives none to a script or to a busy button's words                                                                                                                                                                  |
| `--dk-safe-top`, `--dk-safe-right`, `--dk-safe-bottom`, `--dk-safe-left`                          | what a phone keeps at each edge, zero unless the viewport meta says `viewport-fit=cover`                                                                                                                                                                                                                                                                                                           |
| `--dk-sticky-top`                                                                                 | 0px, and on a page whose site header is pinned the header's height in px, how far a part that sticks stops below it                                                                                                                                                                                                                                                                                |
| `--dk-column-inset`                                                                               | how far the column stands in from each side of a band the width of the page, `max(0px, (100% - var(--dk-column)) / 2)`                                                                                                                                                                                                                                                                             |
| `--dk-app-inset`                                                                                  | how far an app's column stands in from each side of the screen, `max(0px, (100vw - var(--dk-app-column)) / 2)`                                                                                                                                                                                                                                                                                     |
| `--dk-app-side`                                                                                   | `--dk-space-4-held`, how far an app frame's words stand in from its sides, which a toast's sides and a band's on an app's page match                                                                                                                                                                                                                                                               |
| `--dk-app-toast-room`                                                                             | `--dk-target`, two `--dk-space-1`, 3px for the toast's two edges and the rule above it, and two `--dk-space-2`, 71px at the usual text size, the room a toast of one row takes at the foot of an app's body while it floats there, which a screen that fills the body stands short of. Each row more adds one `--dk-target`. A page reads it and never sets it, since the frame works it out again |
| `--dk-icon-size`                                                                                  | 1.25rem on an icon-only button's icon and 1.5rem on a tab bar's, set by design-kit on those icons, which a stroke of two in twenty four of it follows                                                                                                                                                                                                                                              |
| `--dk-band-left`, `--dk-band-right`                                                               | where content starts on each side of a band the width of the page: the column's inset, or what a phone keeps at that side where that is more, then `--dk-space-4-held`, or `--dk-app-side` on an app's page                                                                                                                                                                                        |
| `--dk-flow-step`                                                                                  | the step between the pieces a column holds, `--dk-space-4` in an explainer, a content page, a band, their sections, a section in a group and an app's body, and `--dk-space-3` in a panel and a dialog, set on what each holds, and in a stack the step of what holds it, or `--dk-space-2` in a pair's stack and `--dk-space-3` in a heading's, and how tall a title beside a corner Close stands |
| `--dk-ground`, `--dk-ground-step`                                                                 | the ground of what holds a piece, and the one a code block or a tile steps to on it: the page's and the card's on a page and in a look, a panel's and the page's, a dialog's or a raised panel's and the card's. A page sets `--dk-ground` on [a dark part](#a-dark-part-of-a-page) alone                                                                                                          |
| `--dk-card-inset`                                                                                 | how far a panel's and a tile's words stand in, `--dk-space-5`, and `--dk-space-4-held` at 48rem or less and in an app's frame, a tab bar's page and a dialog in or beside either                                                                                                                                                                                                                   |
| `--dk-dialog-inset`                                                                               | how far a dialog's content stands in, which its corner Close is placed from, `--dk-space-5-held`, and `--dk-space-4-held` at 48rem or less, in an app's frame or a tab bar's page and beside either                                                                                                                                                                                                |

</details>

### A look of its own

The base draws the page's ground and text on `body`, from `--dk-bg`, `--dk-fg`, `--dk-font-sans`,
`--dk-text-body` and `--dk-leading-body`, and what the body holds inherits the values worked out
there. Tokens set on a plain container reach the pieces inside it that read them, but not its own
text, a link or a field that inherits its text, a ground behind them, or a value design-kit works
out from them, such as a band's sides. A container that wears `dk-look` takes the body's rule, so
its ground and the text it holds follow the tokens set on it as the page's follow the page's, and
works those values out again. A container that only changes a piece, such as a callout's accent,
needs only the tokens. The page sets them on the container by a class of its own, each color in both
themes in one `light-dark()`, and writes no rule over the base.

A look is a page of its own. It paints its ground from `--dk-bg` as an opaque block, inside a panel
or a dialog too, so a look sets `--dk-bg` and `--dk-surface` together, even one that only changes
its type. [A dark part](#a-dark-part-of-a-page) is the exception, and sets its ground with
`--dk-ground`. A piece set apart in it, such as a code block or a tile, steps from its ground to its
`--dk-surface`, so a look that leaves the surface unset draws the page's card on its own ground. A
look also starts its text again at `--dk-font-sans`, `--dk-text-body` and `--dk-leading-body`, as
the page does, so a look inside smaller text, such as a caption, draws at the body size unless it
sets them too. A look keeps the page's other roles, such as `--dk-muted`, `--dk-line` and
`--dk-accent`, unless it sets them, and answers for their contrast on its ground, as [a page with
its own palette](#layers-and-palettes) does. A field's `placeholder` draws from `--dk-muted`, so a
look that changes its ground and text sets that too.

A look works out again each value design-kit works out from its scale and its columns: the held
steps, `--dk-app-side`, `--dk-column-inset`, `--dk-app-inset`, `--dk-band-left`, `--dk-band-right`,
`--dk-card-inset` and `--dk-dialog-inset`. A look that sets `--dk-space-4` under 16 pixels moves the
sides of a band it holds, or its own where the page pads it by them, and a wider one leaves them at
16 pixels. A panel's inset follows the look's steps on a wide page, on a phone and in an app's
frame, while the page outside keeps its own. A value the page sets itself on its root, such as
`--dk-band-left`, is worked out again inside a look, so the page sets it on the look too.

```html
<section class="dk-look masthead">...</section>
```

```css
.masthead {
    --dk-bg: light-dark(#fdf8f0, #1c1814);
    --dk-surface: light-dark(#f0e6d7, #2d261e);
    --dk-fg: light-dark(#281e14, #f5ecde);
    --dk-font-sans: Georgia, serif;
}
```

#### A dark part of a page

A part that is dark on any page, such as a header band over a light page, wears `dk-look-dark`
beside `dk-look`. Every piece in it draws in its dark colors, its text, fields, lines and focus
ring, and what opens from it, a `dialog` or an element with `popover`, draws in the page's own,
since it lies over the page. A site header's pages and the choices of a collapsed theme switch do
the same where they open. It holds with the theme the visitor chose and with the system's, and as
either changes.

```html
<section class="dk-band dk-look dk-look-dark masthead">
    <div class="dk-field">
        <label class="dk-field-label" for="search">Search the products</label>
        <input class="dk-input" type="search" id="search" name="q" />
    </div>
    <button type="button" class="dk-button" popovertarget="color">Color</button>
    <div
        class="dk-panel dk-popover"
        id="color"
        popover
        role="group"
        aria-label="Filter by color"
        tabindex="-1"
    >
        <fieldset class="dk-field dk-choice-field">
            <legend class="dk-field-label">Color</legend>
            <div class="dk-choices">
                <label class="dk-choice">
                    <input type="checkbox" name="color" value="rust" />
                    <span class="dk-choice-words">Rust</span>
                </label>
                <label class="dk-choice">
                    <input type="checkbox" name="color" value="blue" />
                    <span class="dk-choice-words">Blue</span>
                </label>
            </div>
        </fieldset>
    </div>
</section>
```

```css
.masthead {
    --dk-ground: light-dark(var(--dk-bg), #171812);
}
```

```js
import { attachPopover } from '@jasonsdevspace/design-kit/controls';

attachPopover(document.querySelector('[popovertarget="color"]'));
```

In React:

```tsx
import { Button, ChoiceField, InputField, usePopover } from '@jasonsdevspace/design-kit/react';

const COLORS = [
    { value: 'rust', label: 'Rust' },
    { value: 'blue', label: 'Blue' },
];

export const Masthead = () => {
    const button = usePopover();
    return (
        <section className="dk-band dk-look dk-look-dark masthead">
            <InputField label="Search the products" type="search" name="q" />
            <Button ref={button} popoverTarget="color">
                Color
            </Button>
            <div
                className="dk-panel dk-popover"
                id="color"
                popover=""
                role="group"
                aria-label="Filter by color"
                tabIndex={-1}
            >
                <ChoiceField type="checkbox" label="Color" name="color" choices={COLORS} />
            </div>
        </section>
    );
};
```

A `dialog` written inside the part, such as [design-kit's](#dialog), draws in the page's colors the
same way, with no rule of the page's. One written outside the part is in them already.

The part's ground is the dark theme's page ground until the page sets `--dk-ground` on it, by a
class of its own. Only a dark part draws that property, so a plain look keeps to `--dk-bg`. A pinned
site header, a tab bar and an app's bar draw on it too, inside the part or as the part itself. The
page chooses a ground that holds 4.5 to 1 under the text, the muted text and the links it carries,
and 3 to 1 under a control's edge and the focus ring, in their dark colors. Keep it darker than the
dark value of `--dk-surface`, the ground a code block and a tile draw on, or they fade into the
part. Write it with `light-dark()`, as above, since a popover of the page's own inherits the
property and reads the value for the page's theme there. Set `--dk-bg` to one dark color instead and
a field in a light dialog that opens from the part draws dark text on a dark ground.

On paper the part draws in the light colors on the page's ground, and forced colors draw it as any
other part.

Its limits:

- A page fixed to one theme says so with `data-theme="light"` or `data-theme="dark"` on its root.
  With only a `color-scheme` of its own, what opens follows the system.
- What opens means a `dialog` or a `popover`. A list drawn another way, such as a `div` placed over
  the page, stays dark, and so does a select's own list, which belongs to the control.
- A page's own popover that it draws in place on a wide screen, as a site header draws its pages,
  sets `color-scheme: inherit` there, at those widths, to stay dark with the part.
- `dk-only-light` and `dk-only-dark` follow the page and not the part.
- It is not for use inside a widget, whose page may hold no design-kit root to take the scheme from.
- A palette that gives a role one color has no dark value for the part, so the page sets `--dk-fg`,
  `--dk-muted`, `--dk-accent` and `--dk-control` with `light-dark()` before it gives the part a dark
  ground.
- A page with a dark part takes its build target from `browserFloor()`. A build aimed below the
  [browser floor](#jasonsdevspacedesign-kitvite) draws the part in the page's colors, its ground
  included. Where only the page's own sheet is built that way and design-kit's are loaded as they
  ship, the part loses the ground the page set, and its pale text stands on a light page.

### Properties a page sets

These are unset on the root, so each piece draws its default until a page sets one, on its root or
on the piece by a class of its own. They are the one way a page changes how a piece draws, and a
page writes no rule over a `dk-` class for it, as [decision
0016](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0016-a-page-changes-how-a-piece-draws-only-through-the-properties-it-names.md)
sets out. Where a property sets a ground, the page chooses a value that keeps what sits on it to its
contrast, in both themes, which `light-dark()` writes in one value.

A widget's container, `dk-widget`, sets each of these to `initial`, so one a host page sets never
reaches a widget, as [a widget in a shadow root](#a-widget-in-a-shadow-root) sets out.

A property whose name starts with `--_dk-` is design-kit's own working value, such as a width a grid
of buttons works its columns out with. It is not one of these, a page never reads or sets it, and it
may change in any release.

Where a row gives a property's older name, that name is read only while the new one is unset. A new
name on the root wins over an older one set nearer a piece, so a page renames every use together.

| Property                    | Default                                                                               | What it sets, and what it must hold                                                                                                                                                                                                                                                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--dk-focus`                | the accent                                                                            | The focus ring and a control's edge under a pointer, at 3 to 1 against every ground it rings                                                                                                                                                                                                                                                    |
| `--dk-button-shadow`        | none                                                                                  | A shadow under a button at rest. The button's edge still marks it, so the shadow holds no ratio of its own                                                                                                                                                                                                                                      |
| `--dk-button-press`         | none, so a held button does not move                                                  | How a held button moves, and where a toggle that is on or a button whose panel is open rests, as a whole `translate`, such as `0 2px`                                                                                                                                                                                                           |
| `--dk-panel-shadow`         | the resting shadow                                                                    | A shadow under a raised panel                                                                                                                                                                                                                                                                                                                   |
| `--dk-tile-ground`          | `--dk-ground-step`, the card's on a page and in a look and the page's in a panel      | A tile's ground. A tile's title and detail hold 4.5 to 1 on it, and its sign 3 to 1                                                                                                                                                                                                                                                             |
| `--dk-tile-gap`             | `--dk-space-3`                                                                        | The gap between tiles, the same between rows and between columns. Keep it at `calc(var(--dk-ring-width) + var(--dk-ring-offset))` or more, since with less the next covered tile can draw over part of a focus ring                                                                                                                             |
| `--dk-tile-shadow`          | none                                                                                  | A shadow under a tile                                                                                                                                                                                                                                                                                                                           |
| `--dk-row-picture-size`     | the target                                                                            | The width of a picture at a row's start, and its height where no ratio is set, at most a quarter of the screen, above the text in a narrow row. A tile in columns takes it with `dk-rows-pictures-beside`                                                                                                                                       |
| `--dk-row-picture-ratio`    | 1, a square                                                                           | The shape of that picture, its width over its height, such as `2 / 1`. A picture over a tile's words does not read it                                                                                                                                                                                                                           |
| `--dk-tile-least`           | 15rem                                                                                 | The least width of a tile in a list of tiles in columns, so a name of a few words fits                                                                                                                                                                                                                                                          |
| `--dk-tile-picture-height`  | the picture's own shape                                                               | The height of a picture across a tile's top in tiles in columns, which an `img` or a `video` fills cropped. A picture written in markup, with no shape of its own, needs one                                                                                                                                                                    |
| `--dk-covered-radius`       | 0, square corners                                                                     | One length for the corners of a covered card that is not a tile, and of the area a press on it follows, such as `var(--dk-radius-large)`                                                                                                                                                                                                        |
| `--dk-button-grid-columns`  | 3                                                                                     | The columns a grid of buttons asks for                                                                                                                                                                                                                                                                                                          |
| `--dk-button-grid-least`    | the target, and the larger target in a tall grid                                      | The least width of a grid's cell, which a fixed grid does not read. A tall grid sets its own, so a page sets this on the grid itself to change it there                                                                                                                                                                                         |
| `--dk-button-grid-span`     | 2                                                                                     | The columns a cell marked `dk-button-grid-span` draws across in a grid marked `dk-button-grid-fixed`, never more than the grid has. A page sets it on the cell                                                                                                                                                                                  |
| `--dk-table-ground`         | the nearest container's, `--dk-ground`                                                | The ground under a pinned column. The cells' text holds 4.5 to 1 on it                                                                                                                                                                                                                                                                          |
| `--dk-table-pinned-size`    | 8rem, with no room kept under 17.5rem wide                                            | The width of a pinned column                                                                                                                                                                                                                                                                                                                    |
| `--dk-field-measure`        | `--dk-measure`                                                                        | The widest a field, a row of fields or a callout beside them grows inside a page, a band or a stack, a panel there included. `none` for its column's width. A short field with a button outside a row of fields grows to `--dk-measure`, its control held to the short measure                                                                  |
| `--dk-fields-least`         | 10rem                                                                                 | The width each field in a row of fields starts from, so two share a line only where both fit. At least a stepper's width where the row holds one                                                                                                                                                                                                |
| `--dk-stepper-digits`       | 2                                                                                     | The figures a stepper's field keeps room for                                                                                                                                                                                                                                                                                                    |
| `--dk-band-room`            | `--dk-space-7`                                                                        | The room above and below a band, inside its ground                                                                                                                                                                                                                                                                                              |
| `--dk-sections-least`       | 20rem                                                                                 | The least width of a section in a group of sections, so a group of short sections can stand more to a row                                                                                                                                                                                                                                       |
| `--dk-hero-picture-size`    | 28rem, never past 45% of the row                                                      | The width of a hero's picture beside its words from 48rem wide, and the tallest it stands over them on a narrower screen, unless it is a drawing or in a figure. Its older name, `--dk-band-hero-picture`, still works                                                                                                                          |
| `--dk-subject-picture-size` | 28rem, never past half the screen's height                                            | The widest a subject's picture stands over its facts in one column. Its older name, `--dk-subject-picture`, still works                                                                                                                                                                                                                         |
| `--dk-tabs-rule-inset`      | `0px`                                                                                 | The padding a container keeps at its foot under a row on its rule                                                                                                                                                                                                                                                                               |
| `--dk-pill-font`            | the face around it, the sans face                                                     | The face of a pill, a chip, a link or a removable chip, such as `var(--dk-font-mono)` set on `:root, .dk-look` as Pills shows. A list that ends in a generic family                                                                                                                                                                             |
| `--dk-badge-ground`         | `--dk-fg`, the page's text color                                                      | The ground of a badge. A page that sets it sets `--dk-badge-color` too                                                                                                                                                                                                                                                                          |
| `--dk-badge-color`          | `--dk-bg`, the page's ground                                                          | The color of a badge's text, at 4.5 to 1 on its ground in both themes. Its older name, `--dk-badge-text`, still works                                                                                                                                                                                                                           |
| `--dk-display-font`         | the face around it, the sans face                                                     | The face of a page's, an explainer's and a band's title, an `h1` in a stack, a hero's title and a band's heading, such as a display face set on `:root, .dk-look` as A hero shows. A list that ends in a generic family                                                                                                                         |
| `--dk-display-weight`       | `--dk-weight-strong`                                                                  | The weight of those lines, one the face ships, so the browser makes none up                                                                                                                                                                                                                                                                     |
| `--dk-page-title-size`      | `--dk-text-display`                                                                   | The size of a page's, an explainer's and a band's title and an `h1` in a stack, and a hero's on a phone. A length, or a `clamp()`, `min()` or `max()` of lengths, since a keyword such as `xx-large` leaves the title at the body size. It gives way to the width of a narrow phone, so at 320 pixels wide a title draws at 42.7 pixels at most |
| `--dk-hero-title-size`      | a page title's on a phone, the larger of `--dk-text-hero` and a page title from 48rem | The size of a hero's title at every width once set, so a size that fits a phone, such as a `clamp()` with a rem term. A length, or a `clamp()`, `min()` or `max()` of lengths                                                                                                                                                                   |
| `--dk-band-heading-size`    | `--dk-text-heading`                                                                   | The size of a band's heading, an `h2` straight in a band or in a split band's stack, such as `var(--dk-page-title-size)` set on `:root, .dk-look`. A length, or a `clamp()`, `min()` or `max()` of lengths, since a keyword leaves the heading at the body size. It gives way to the width of a narrow phone, a little sooner than a title      |
| `--dk-eyebrow-font`         | the face around it, the sans face                                                     | The face of an eyebrow, such as `var(--dk-font-mono)` set on `:root, .dk-look` as Eyebrows shows. A list that ends in a generic family                                                                                                                                                                                                          |
| `--dk-eyebrow-color`        | `--dk-muted`                                                                          | The color of an eyebrow, one of the text roles, such as `var(--dk-accent)` set on `:root, .dk-look` as Eyebrows shows, which holds 4.5 to 1 on design-kit's own grounds in both themes. On a ground or an accent the page sets, holding it is the page's                                                                                        |
| `--dk-breadcrumb-font`      | the face around it, the sans face                                                     | The face of a breadcrumb, such as `var(--dk-font-mono)` set on `:root, .dk-look` to match the eyebrows a trail stands in place of, as Breadcrumb shows. A list that ends in a generic family                                                                                                                                                    |

### A widget in a shadow root

A widget drawn on another site's page, inside a shadow root of its own, loads the three sheets into
that root in the order a page loads them, as one constructed sheet in `adoptedStyleSheets` or as
`<style>` or `<link rel="stylesheet">` elements in the root. Each tree keeps its own order of
layers, so the tokens' first statement comes first there too. The `dk-` classes then match inside
the root, open or closed, and the tokens are set on the root's host as well as on a page's root.

```js
// `host` is the element the widget is drawn in, and `tokens`, `base` and `components` hold the
// text of the three sheets.
const root = host.attachShadow({ mode: 'open' });
const sheet = new CSSStyleSheet();
sheet.replaceSync(tokens + base + components);
root.adoptedStyleSheets = [sheet];
root.innerHTML = '<div class="dk-widget dk-look shelf">...</div>';
```

```css
.shelf {
    --dk-accent: light-dark(#2f5bd3, #7b9cff);
    --dk-focus: var(--dk-accent);
}
```

The widget's container wears `dk-widget`, which sets every token again and sets each [property a
page sets](#properties-a-page-sets) to `initial`, so none of the host page's values reach a piece in
it, whether the host page sets them on its root, on the widget's host element or on anything around
it. It starts again the text the host hands down, its style, weight, caps, spacing, alignment,
indent, case, shadow and white space, as a page's body starts from the browser's. It keeps the
host's direction, so a widget on a page that reads right to left reads that way too, and a widget
that reads one way whatever the page writes `dir` on its container. With `dk-look` beside it, the container takes the ground, the text and the font a page's body
takes, as [a look of its own](#a-look-of-its-own) does, and paints its ground as an opaque block. The
widget sets its own values on its container by a class of its own, as above, in its own rules in the
root, which sit outside the `dk` layers and so win over them there.

A widget whose container leaves out `dk-widget` lets its host page theme it on purpose. The tokens on
the host keep the host page's own values on its root out, while a rule of the host page's on the
host element itself, such as `#shelf { --dk-bg: #fdf8f0; }`, wins over them, and each property a
page sets reaches the widget from the host page.

The color scheme is the host page's. The tokens set it on the root alone, so a widget inherits it
through its host and draws its colors in the host page's theme, and in the light values where the
host page names no scheme. The widget's build leaves `light-dark()` as written, by taking its target
from `browserFloor()` or by loading the sheets as they ship, since a build that turns it into
switches on the root draws no color inside a shadow root.

Some of design-kit stays the page's, with no part inside a widget:

- A length in rem follows the host page's root size, as everything in rem on the host page does. A
  widget that must keep its size whatever the host sets writes its steps again in em on its
  container, as [decision
  0050](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0050-a-widget-measures-in-rem-as-its-host-page-sets-it.md)
  sets out. The lengths a button reads, `--dk-button-block` and `--dk-target-small`, are tokens too,
  so a widget writes them again in em with its steps. A token in em is read at the button, in the
  button's own text size, so a small text button's `0.375em` padding is 5.4 pixels and a plain
  button's 6, as its steps shrink in the same way. A small text button is never under 24 pixels
  wide, whatever the root.
- `--dk-covered-radius` is registered as a length by the page's sheet, and a shadow root's sheet
  registers nothing, so in a widget on a page that loads no design-kit sheet a covered card's radius
  in em is worked out at the corner that reads it rather than on the card.
- A picture for each theme, `dk-only-light` and `dk-only-dark`, is hidden in the other theme by
  rules that read the page's root, which a rule inside a shadow root never sees, so in a widget both
  show. A widget draws one picture that reads in both themes.
- The app frame, the tab bar, a toast's lift and a modal dialog's hold on the page's scroll read the
  page's root, which sees nothing inside a shadow root, so they are pieces of a page and not of a
  widget.
- A shadow root needs script, so a widget draws nothing with script off. A waiting line in the
  element the widget attaches its root to is the one the visitor sees until then, as [a waiting line
  drawn with the first HTML](#a-waiting-line-drawn-with-the-first-html) sets out.

The controls find ids inside the widget's root and hand focus back there, as [an id inside a shadow
root](#an-id-inside-a-shadow-root) sets out. [Decision
0049](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0049-the-tokens-are-set-on-a-shadow-roots-host-and-on-a-widgets-container.md)
records why.

## Layers and palettes

The tokens declare three layers, `dk.tokens`, `dk.base` and `dk.components`, in that order, and each
sheet fills its own. A page's own rule outside a layer, however little it weighs and wherever its
sheet loads, wins over every design-kit rule except the reduced-motion rule and the rule that hides
a `dk-` element marked `hidden`, or anything marked `hidden` inside one, as [decision
0002](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0002-rules-sit-in-dk-layers.md)
explains. A page shows a hidden `dk-` element again by taking the attribute away.

A page with layers of its own names where `dk` goes, before any rule of its own. A layer takes its
place where its name first appears, so a page whose layers come first without naming `dk` puts
design-kit's rules over its own.

Write one of these, never both, since only the first order written counts. To keep the page's layer
over `dk`, before any rule of the page's layer:

```css
@layer dk, page;
```

To put `dk` over the page's layer, before the design-kit sheets load:

```css
@layer page, dk;
```

Each sheet declares the layer it fills, so a sheet a page imports into a layer of its own keeps its
rules in the `dk` layer nested inside that one. A page with a reset in a layer, as a framework's
base is, has the reset win over design-kit's components wherever its layer comes after `dk`, and a
button loses its edge. Such a page puts `dk` first in its own order, then its reset's, then one for
the components, and imports the components sheet into that one:

```css
@layer dk, reset, design-kit;
@import '@jasonsdevspace/design-kit/tokens.css';
@import '@jasonsdevspace/design-kit/base.css';
@import '@jasonsdevspace/design-kit/components.css' layer(design-kit);
```

The tokens and the base stay in `dk`, under the page's own rules, and the components draw over the
reset. In that order a hidden button that keeps its room, such as a copy button waiting for its
script, keeps it beside a reset's important rule for `hidden` too, since the base holds that room. A
reset outside any layer wins over every layer, the components' included, so a page keeps its reset
in one.

For a visitor who asks for less motion, the reduced-motion rule in `base.css` cuts every animation
and transition to a hundredth of a millisecond, plays every animation once, and turns smooth
scrolling into a jump. A delay before either is kept, since a delay moves nothing and a page may use
one as a timer, such as a waiting line shown only once a load has taken a moment. Entrances a page
staggers by delay come in sequence for this visitor, each at once, so a page that wants them
together zeroes its own delays under the same query. The rule is held with `!important`, since it is
the visitor's choice. It wins over every normal rule a page writes, and over an important one in a
sheet, outside a layer or in a layer after `dk`. An important declaration in a `style` attribute
still wins over it, as does an important rule in a layer the page orders before `dk`.

Each color role holds its light and its dark value in one `light-dark()`. A page with its own
palette sets the roles again, with both values at once. Set on `:root`, outside a layer or in one
after `dk`, they win whichever sheet loads first. Set on one container, they restyle the pieces
inside it that read them, and a container that wears `dk-look` takes its ground and its text from
them too, and works out its spacing from them, as [a look of its own](#a-look-of-its-own) sets out.
A role set to one color draws that color in both themes.

```css
:root {
    --dk-accent: light-dark(#2f5bd3, #7b9cff);
}
```

The default palette passes 4.5 to 1 for text and 3 to 1 for a control's edge on every ground it is
meant for, in both themes, as [the accessibility
statement](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.10.0-rc.0/docs/ACCESSIBILITY.md#how-it-is-checked)
lists. A page that sets its own palette answers for its own pairings.

## Page chrome

The page chrome is what a demo draws around its page: a skip link, a strip above the page that says
whose demo it is, and a footer below it. Each is shown live on [the page chrome
page](https://design-kit.dev/page-chrome/). A site's own pages also draw a [site
header](#site-header) under the strip.

**The parts on a page**

They go in this order in the `body`, or in the element a script draws the page into:

1. The skip link, `dk-skip`, so it is the first stop for the keyboard.
2. The strip, `dk-strip`.
3. A [site header](#site-header), where the site has pages of its own.
4. The page's `main`, with the id the skip link names and a `tabindex` of -1.
5. The footer, `dk-footer`.

`components.css` styles the markup below, which a page without React writes by hand and the
components in `@jasonsdevspace/design-kit/react` draw. The components ship no stylesheet, so a page
loads `components.css` itself, after `tokens.css` and `base.css`, as [the sheets](#the-sheets) have
it.

A page with React draws the same markup from the components, and attaches the theme switch once it
is drawn:

```tsx
import { attachThemeSwitch } from '@jasonsdevspace/design-kit/controls';
import {
    DemoFooter,
    PortfolioStrip,
    SkipLink,
    ThemeSwitch,
} from '@jasonsdevspace/design-kit/react';
import { useEffect, useRef } from 'react';

const source = 'https://github.com/jasonsdevspace/example';

export const Page = () => {
    const theme = useRef<HTMLDivElement>(null);
    useEffect(() => (theme.current ? attachThemeSwitch(theme.current) : undefined), []);
    return (
        <>
            <SkipLink />
            <PortfolioStrip
                about="./about/"
                source={source}
                tools={<ThemeSwitch ref={theme} />}
                toolsLabel="Settings"
            />
            <main id="main-content" tabIndex={-1}>
                <h1>Example</h1>
            </main>
            <DemoFooter
                about="./about/"
                source={source}
                privacy="./privacy/"
                notice="The demo counts visits without a cookie."
            />
        </>
    );
};
```

**The skip link**

A skip link takes the keyboard past the top of the page to its main content. It is out of sight
until it takes focus. Following it moves focus to the page's main content, which has a tabindex of
-1 so it can take focus:

<!-- example: skipLink -->

```html
<a class="dk-skip" href="#main-content">Skip to content</a>
<main id="main-content" tabindex="-1">...</main>
```

Each skip link's target needs a `tabindex` of -1, as the main content has, or it cannot take focus.
In React, `SkipLink` draws the link alone, so the page writes the target's id and `tabIndex` itself.
One that leads elsewhere names it, as in `<SkipLink target="results">Skip to results</SkipLink>`.

**`SkipLink` props**

| `SkipLink` | Default             | What it does                      |
| ---------- | ------------------- | --------------------------------- |
| `target`   | `'main-content'`    | The id of the element it leads to |
| `children` | `'Skip to content'` | The link's words                  |

**The strip**

The strip says whose demo the page is. It holds a navigation landmark named Portfolio, with the
author's name linking to the portfolio, then "How it works" and "Source on GitHub". On the demo's
explainer, the page "How it works" leads to, the explainer's link carries `aria-current="page"`. A
demo with switches of its own, such as a theme switch or a button that starts a tour, puts them in a
section after the links, named for them. A demo with none leaves the section out:

<!-- example: strip -->

```html
<div class="dk-strip">
    <nav class="dk-strip-links" aria-label="Portfolio">
        <a href="https://jasonsdevspace.com/">Jason Poteet</a>
        <a href="./about/">How it works</a>
        <a href="https://github.com/jasonsdevspace/example">Source on GitHub</a>
    </nav>
    <section class="dk-strip-tools" aria-label="Settings">
        <div class="dk-theme-switch" hidden="">
            <span class="dk-theme-switch-name" id="theme-name" aria-hidden="true">Theme</span>
            <button
                type="button"
                class="dk-theme-switch-button"
                id="theme-button"
                aria-labelledby="theme-name theme-button"
                aria-expanded="false"
                aria-controls="theme-choices"
            >
                System
            </button>
            <div
                class="dk-theme-switch-choices"
                id="theme-choices"
                role="radiogroup"
                aria-labelledby="theme-name"
                aria-describedby="theme-note"
            >
                <label class="dk-theme-switch-choice">
                    <input type="radio" name="theme" checked="" value="system" />
                    <span>System</span>
                </label>
                <label class="dk-theme-switch-choice">
                    <input type="radio" name="theme" value="light" />
                    <span>Light</span>
                </label>
                <label class="dk-theme-switch-choice">
                    <input type="radio" name="theme" value="dark" />
                    <span>Dark</span>
                </label>
                <span class="dk-visually-hidden" id="theme-note">
                    Your choice is saved for every page of this site.
                </span>
            </div>
        </div>
        <noscript>
            <p class="dk-theme-switch-noscript">With scripts on, a Theme switch sits here.</p>
        </noscript>
    </section>
</div>
```

The theme switch here stays hidden until the page's script attaches it with
`attachThemeSwitch(document.querySelector('.dk-strip'))`, from
`@jasonsdevspace/design-kit/controls`, as [Theme switch](#theme-switch) has it. The page's head
holds [the theme script](README.md#the-theme-script) too, or a saved theme is drawn only once the
switch is attached.

In React, `PortfolioStrip` draws the strip, with the switches in `tools`, as the page above does. It
always writes the name Jason Poteet and the address of his portfolio, so a site of someone else's
writes the markup with its own:

```tsx
import { PortfolioStrip } from '@jasonsdevspace/design-kit/react';

/** The strip on the demo's explainer, with no switches. */
export const ExplainerStrip = () => (
    <PortfolioStrip about="./" source="https://github.com/jasonsdevspace/example" current="about" />
);
```

**`PortfolioStrip` props**

| `PortfolioStrip` | Default                       | What it does                                                                     |
| ---------------- | ----------------------------- | -------------------------------------------------------------------------------- |
| `about`          | required                      | The demo's explainer, relative or absolute                                       |
| `source`         | required                      | The demo's repository                                                            |
| `current`        | none                          | `'about'` marks the explainer's link as the current page                         |
| `tools`          | none                          | The demo's own switches, in a section after the links                            |
| `toolsLabel`     | required with `tools`         | The name of the switches' landmark, such as Settings                             |
| `toolsWaiting`   | `false`                       | Keeps the room of `toolsRoom`, or one row, while `tools` draws nothing           |
| `toolsRoom`      | none                          | With `toolsWaiting`, the switches as they will be drawn, held unseen as the room |
| `toolsNoscript`  | a sentence about the switches | The line a visitor without script reads in place of the room. Empty draws none   |

With `tools` undefined, null, false, an empty string, or a list or a fragment of only those, the
strip draws no section for them, so a demo can pass `hasTour && <Tour />`.

Whenever `tools` is given, `toolsLabel` is too, since the name a screen reader hears has to say what
the section holds. TypeScript refuses the one without the other. A blank name, as plain JavaScript
can pass, names nothing, so the section goes unnamed and is no landmark, as the room is.

**The footer**

The footer opens with a line of links: "How it works", the demo's source as "Source on GitHub", its
license, then any links of the demo's own. A demo with a privacy notice has a second line, a
sentence on what the demo counts of a visit, then a link to that notice, "Privacy". The sentence is
whole, with a period at its end, so a screen reader does not run it into the link. In the markup,
any of the footer's links can be marked as the current page with `aria-current="page"`, as the strip
marks "How it works" on the explainer.

<!-- example: footer -->

```html
<footer class="dk-footer">
    <p class="dk-footer-links">
        <a href="./about/">How it works</a><span aria-hidden="true">&nbsp;· </span
        ><a href="https://github.com/jasonsdevspace/example">Source on GitHub</a
        ><span aria-hidden="true">&nbsp;· </span
        ><a href="https://github.com/jasonsdevspace/example/blob/main/LICENSE">MIT license</a
        ><span aria-hidden="true">&nbsp;· </span><a href="./try/">Try it yourself</a>
    </p>
    <p>The demo counts visits without a cookie. <a href="./privacy/">Privacy</a></p>
    <p class="dk-footer-aside">Built at commit abc1234.</p>
</footer>
```

In React, `DemoFooter` draws the same footer:

```tsx
import { DemoFooter } from '@jasonsdevspace/design-kit/react';

export const VisitsFooter = () => (
    <DemoFooter
        about="./about/"
        source="https://github.com/jasonsdevspace/example"
        links={[{ href: './try/', children: 'Try it yourself' }]}
        privacy="./privacy/"
        notice="The demo counts visits without a cookie."
        aside="Built at commit abc1234."
    />
);
```

**`DemoFooter` props**

| `DemoFooter`  | Default               | What it does                                                                  |
| ------------- | --------------------- | ----------------------------------------------------------------------------- |
| `about`       | required              | As on the strip                                                               |
| `source`      | required              | As on the strip                                                               |
| `current`     | none                  | `'about'`, or `'privacy'` with `privacy`, marks that link as the current page |
| `license`     | `LICENSE` in `source` | The link to the license                                                       |
| `licenseName` | `'MIT license'`       | The license link's words                                                      |
| `links`       | none                  | The demo's own links, after the license                                       |
| `privacy`     | none                  | The demo's privacy notice, which the second line links to                     |
| `notice`      | none                  | What the demo counts of a visit, before the Privacy link                      |
| `aside`       | none                  | A line of the demo's own after the footer's lines                             |
| `tools`       | none                  | The demo's theme switch, drawn last on a row of its own                       |

**`DemoFooterLink` fields**

| `DemoFooterLink` | Default  | What it does                       |
| ---------------- | -------- | ---------------------------------- |
| `href`           | required | Where the link leads               |
| `children`       | required | The link's words                   |
| `current`        | `false`  | Marks the link as the current page |

The default `license` is `LICENSE` on the main branch of `source`, with any trailing slash on
`source` dropped first.

A `notice` needs `privacy`, since the line ends in the link to it. TypeScript refuses a `notice` or
a `current="privacy"` without it. `privacy` alone draws the Privacy link alone on the second line,
and without `privacy` the footer has no second line.

A `notice`, an `aside` or a footer's `tools` that draws nothing, as for the strip's `tools`, adds
nothing, and a link of the demo's own whose `children` draw nothing is left out with its dot. An
`aside` is drawn in a paragraph, so it holds text, links and code, never a block.

The links from design-kit are marked through `current`, and a demo's own through its link's
`current`, and the footer marks every link it is told to, so a page names one at most.

A dot sits between each pair of links, hidden from a screen reader, which hears the links alone. It
is held to the link before it by a space that does not break, written `&nbsp;` in a page written by
hand, so a wrapped line never starts with a dot. The links' paragraph takes `dk-footer-links`, which
sets its wrapped rows at least 24 pixels apart.

A line of the demo's own that is neither links nor a notice, such as the version and commit the page
was built from, is a paragraph after them, `.dk-footer-aside`. On a wide screen it sits beside the
links when no second line follows them, and under the second line otherwise. On a phone, or wherever
the row has no room, it sits under the lines before it.

**A theme switch in the footer**

A demo's theme switch can go in its footer, since a visitor seldom changes it once it is set.
Written after the footer's text, with no element around it, it takes a row of its own under that
text, its name on the line the links start on. The footer is a landmark already, so the switch needs
no section and no label there. On a [page whose footer stands at the screen's
foot](#a-footer-at-the-foot-of-a-short-page), the row a waiting switch takes as it shows would push
the footer up, so the switch is marked `data-waits` and keeps its room, as [Theme
switch](#theme-switch) says:

<!-- example: footerTools -->

```html
<footer class="dk-footer">
    <p class="dk-footer-links">
        <a href="./about/">How it works</a><span aria-hidden="true">&nbsp;· </span
        ><a href="https://github.com/jasonsdevspace/example">Source on GitHub</a
        ><span aria-hidden="true">&nbsp;· </span
        ><a href="https://github.com/jasonsdevspace/example/blob/main/LICENSE">MIT license</a>
    </p>
    <div class="dk-theme-switch" hidden="" data-waits="">
        <span class="dk-theme-switch-name" id="theme-name" aria-hidden="true">Theme</span
        ><button
            type="button"
            class="dk-theme-switch-button"
            id="theme-button"
            aria-labelledby="theme-name theme-button"
            aria-expanded="false"
            aria-controls="theme-choices"
        >
            System
        </button>
        <div
            class="dk-theme-switch-choices"
            id="theme-choices"
            role="radiogroup"
            aria-labelledby="theme-name"
            aria-describedby="theme-note"
        >
            <label class="dk-theme-switch-choice"
                ><input type="radio" name="theme" checked="" value="system" /><span
                    >System</span
                ></label
            ><label class="dk-theme-switch-choice"
                ><input type="radio" name="theme" value="light" /><span>Light</span></label
            ><label class="dk-theme-switch-choice"
                ><input type="radio" name="theme" value="dark" /><span>Dark</span></label
            ><span class="dk-visually-hidden" id="theme-note"
                >Your choice is saved for every page of this site.</span
            >
        </div>
    </div>
    <noscript
        ><p class="dk-theme-switch-noscript">
            With scripts on, a Theme switch sits here.
        </p></noscript
    >
</footer>
```

The page's script attaches it with `attachThemeSwitch(document.querySelector('.dk-footer'))`, from
`@jasonsdevspace/design-kit/controls`. Until that runs, the row stays empty.

With React the switch goes in `tools`, and `waits` writes the mark:

```tsx
import { attachThemeSwitch } from '@jasonsdevspace/design-kit/controls';
import { DemoFooter, ThemeSwitch } from '@jasonsdevspace/design-kit/react';
import { useEffect, useRef } from 'react';

export const Footer = () => {
    const theme = useRef<HTMLDivElement>(null);
    useEffect(() => (theme.current ? attachThemeSwitch(theme.current) : undefined), []);
    return (
        <DemoFooter
            about="./about/"
            source="https://github.com/jasonsdevspace/example"
            tools={<ThemeSwitch ref={theme} waits />}
        />
    );
};
```

`DemoFooter`'s `tools` holds the switch, or another part that takes a row of its own, and several
controls go in one element of the page's. It takes no label, unlike the strip's.

**The addresses in the links**

In React, `PortfolioStrip` and `DemoFooter` put `about`, `source`, `license`, `privacy` and each
link's `href` into their links unchecked. Each must be a URL the demo's author writes, never one
taken from the page's address or a visitor's input, which could send a visitor anywhere.

**The page's column**

The strip and the footer run their rules the width of the page and line their content up with the
page's column, `--dk-column`, 72rem wide by default and centered, inset by 1rem. A page whose column
is another width sets `--dk-column` to it on `:root`, as it sets a color role.

<details>
<summary>How the strip and footer are drawn</summary>

On a wide screen the strip is one 2.5rem row over a 1px rule, in the small text, with its links
1.5rem apart and the switches on the right. At 48rem wide or less the text steps down to the caption
size and the links close to 1rem apart and wrap where they must. The switches stay beside the links
wherever both fit, and take a row of their own below them under 40rem or where the links leave them
no room. At 48rem or less the switches keep a small gap from the strip's edges, `--dk-space-1` above
and below beside the links, and `--dk-space-2` under them on a row of their own under 40rem, so a
select's edge never meets the strip's rule. Their section stands as tall as a control and that gap
from the start, so nothing moves as a switch that waits hidden for its script shows, or as switches
take the room kept for them.

The footer's text holds to the measure, as prose does, while its rule runs the page's width. Every
link in the strip and the footer keeps its underline, and in the footer's text the underline is what
tells a link from the text around it. The link marked current, by `aria-current="page"` or by
`"true"` on a page beneath the one it names, stands in the page's text at the heading's weight, so
it is told from the links around it by more than its color, in forced colors too, and still reads as
a link.

</details>

### Edge cases of the page chrome

Most pages meet none of these. They are for a skip link of a page's own, a router that reads the
fragment, switches a script draws late, and a page that runs to a phone's edges.

**A focused skip link**

Shown, the skip link stands within the strip's first row at the column's inset, where the strip's
links start, its ring clear of the rule, and wraps where its row is too narrow for its words. It
takes its side from the `dir` on the link or on anything above it, not from the CSS `direction`
property, so a page read right to left sets `dir="rtl"`. It has a transparent edge, which forced
colors draw in the link's color, so a page that resets the link's border loses its box there.

In Chrome, a click on plain text in the main content gives it focus too, and the next Tab goes to
its first control, where Firefox and Safari go on from the click.

<details>
<summary>A skip link inside a box of the page's own</summary>

A skip link can also sit inside a box on the page, such as one at the top of a column of filters
that leads past them to the results. It stays hidden and takes no clicks until the keyboard reaches
it. Give the box a position, and the link shows at the top of that box when it takes focus.

</details>

<details>
<summary>A page that answers the skip link itself</summary>

Following the skip link puts `#main-content` in the page's address and adds a step to its history. A
router that keeps the route in the fragment, the part of the address after the `#`, would read that
as a route. A page with one answers the link itself, so its address and history stay as they were:

```js
document.addEventListener('click', (event) => {
    const link = event.target instanceof Element && event.target.closest('.dk-skip');
    const target = link && document.getElementById(link.getAttribute('href').slice(1));
    if (!target) return;
    event.preventDefault();
    target.focus({ preventScroll: true });
    target.scrollIntoView();
});
```

A target with no `tabindex` of -1 leaves focus on the link here, since the handler stops the
browser's own move. The handler listens on the document, so it answers every skip link on the page,
one drawn later included. Its own scroll puts the start of the target at the top of the screen, as
the link does, where focus alone can leave a long one partway down.

</details>

**The strip's switches**

<details>
<summary>Switches that arrive after the page</summary>

A demo whose switches are drawn by a script that has not run yet keeps their room, so nothing below
the strip moves when they come. The section has no name, so it is no landmark, and a screen reader
finds nothing in the room. When the switches come they take the room's place, and the section takes
its name.

<!-- example: stripWaiting -->

```html
<section class="dk-strip-tools"><span class="dk-strip-room"></span></section>
```

In React, `toolsWaiting` keeps the room while `tools` draws nothing:

```tsx
import { PortfolioStrip } from '@jasonsdevspace/design-kit/react';
import type { ReactNode } from 'react';

/** The page passes its switches once their script has loaded, and undefined until then. */
export const WaitingStrip = ({ switches }: { switches: ReactNode }) => (
    <PortfolioStrip
        about="./about/"
        source="https://github.com/jasonsdevspace/example"
        tools={switches}
        toolsLabel="Settings"
        toolsWaiting
    />
);
```

The room is the height of one row of design-kit's buttons or fields, beside the links where they fit
and on a row of its own under 40rem. Switches of another height, or more than fit on one row, as at
a larger text size on a phone, would still move what is below them, so a demo hands the room the
switches as they will be drawn, in `toolsRoom`.

The room holds them unseen and out of reach, `inert` and hidden from a screen reader, in an element
that draws no box of its own, as [Keeping a part's room](#keeping-a-parts-room) describes, so the
browser wraps them as it will wrap the ones that come, at any width and text size. A page that
writes the markup gives that element both classes, `dk-strip-room dk-strip-room-copy`, with
`aria-hidden="true"` and `inert`, in place of the empty `span`. React still mounts them and runs
their effects, so `toolsRoom` is plain markup drawn as the switches are, with no state, effects or
handlers of its own. A theme switch in the room puts the word that draws widest on its button, as
`ThemeSwitch` does with System. An empty room holds one row, so a collapsed theme switch whose
button drops under its name, as at twice the text size with the wider text spacing in a wide font,
moves what is below it unless the room holds a copy of its name and button. The words of the
switches in the room stay in the strip's text, though no screen reader reads them.

Without script the switches never come, so the room is not drawn, whatever it was handed. In the
room's place `PortfolioStrip` draws a line inside `noscript`, "With scripts on, the demo's switches
sit here.", which a page words for itself or turns off with an empty `toolsNoscript`. A page that
writes the markup writes that line itself, as a `<p class="dk-strip-noscript">` inside a `noscript`
after the room. A switch drawn into a template and copied out by the page's script leaves its own
such line behind, so the room's line is the one a visitor reads.

On a wide screen the room has no width of its own, so a demo whose switches would make the strip
wrap names their width in `--dk-strip-tools`, in the strip's own text size, such as
`:root { --dk-strip-tools: 20em; }`. The strip then wraps the same before the switches come as
after. Under 40rem they take a row of their own and the width is left aside.

</details>

**A phone's edges and a band of the page's own**

On a page that says `viewport-fit=cover`, the strip starts its links below what a phone held upright
keeps at its top, and on a phone held on its side the strip, the footer, a [site's
header](#site-header), an explainer and its header, a [content page](#content-pages) and a
[band](#bands-and-groups-of-sections) start their content past what the phone keeps at each side,
where that is more than the column's inset. Unless a tab bar follows the footer, its last line ends
a step above what the phone keeps at its foot, whether a toast, a dialog or a script comes after it
or nothing does. On a page that ends in a [tab bar](#tab-bar), whose column already clears the
phone's sides and whose bar clears its foot, the chrome pads for neither again.

`--dk-band-left` and `--dk-band-right` hold where that content starts, so a page's own band that
runs the width of the page, such as a colored section, lines its content up with the strip by
padding its sides with them. Each takes its percentage from the width of the box that holds the
element it pads, so a band that fills the page reads the page's width. Each reads `--dk-column` from
the root, or from a [look](#a-look-of-its-own) that holds it.

### A footer at the foot of a short page

A page whose content is shorter than the screen ends its footer partway down unless the page is a
column. `dk-footer-page` makes the element that holds the page's parts, its strip, its header, its
`main` and its footer, a column at least as tall as the screen whose `main` grows, so a short
page's footer stands at the screen's foot. It goes on the `body`, or on the element a script draws
the page into, such as `#root`:

<!-- example: footerPage -->

```html
<div class="dk-footer-page">
    <div class="dk-strip">
        <nav class="dk-strip-links" aria-label="Portfolio">
            <a href="https://jasonsdevspace.com/">Jason Poteet</a><a href="./about/">How it works</a
            ><a href="https://github.com/jasonsdevspace/example">Source on GitHub</a>
        </nav>
    </div>
    <header class="dk-site-header">
        <a class="dk-site-brand" href="/"
            ><svg class="dk-site-mark" aria-hidden="true" focusable="false" viewBox="0 0 32 32">
                <rect width="32" height="32" rx="8" fill="currentColor"></rect></svg
            >Scorekeeper</a
        >
        <nav aria-label="Site">
            <button type="button" class="dk-button dk-site-pages-button" popovertarget="site-pages">
                Pages
            </button>
            <ul class="dk-pills" role="list" id="site-pages" popover="">
                <li><a class="dk-pill" href="/" aria-current="page">Home</a></li>
                <li><a class="dk-pill" href="/about/">About</a></li>
                <li><a class="dk-pill" href="/app/">Open the app</a></li>
            </ul>
        </nav>
    </header>
    <main id="main-content" tabindex="-1" class="dk-page">
        <h1>Scorekeeper</h1>
        <p>Keep score for any card game on one phone.</p>
    </main>
    <footer class="dk-footer">
        <p class="dk-footer-links">
            <a href="./about/">How it works</a><span aria-hidden="true">&nbsp;· </span
            ><a href="https://github.com/jasonsdevspace/example">Source on GitHub</a
            ><span aria-hidden="true">&nbsp;· </span
            ><a href="https://github.com/jasonsdevspace/example/blob/main/LICENSE">MIT license</a>
        </p>
    </footer>
</div>
```

<details>
<summary>How the footer page is drawn</summary>

The column is at least `100svh` tall, the screen's height with the browser's bars shown, so the
footer is never under the address bar and stays put as the bars show and hide while the page
scrolls, and an on-screen keyboard leaves it where it was. On a page longer than the screen the
footer follows the content, `--dk-space-6` under it as on any page, with nothing pinned. The last
piece in sight in `main` drops its end margin, so the footer's step alone stands under it, as in
block flow wherever that margin is no larger. A content page or an explainer as `main` keeps the
band's room under its last piece, as [content pages](#content-pages) set out.

The column's direct children are the page's parts, and anything else written straight in it is
stretched to the column's width, apart from a link hidden until focus, which shows at its words'
width. A child that centers itself with `margin-inline: auto` and a `max-width` shrinks to its
content, so such a child sets its width too. In a picture the page is as tall as what it holds, and
on paper it is as long as what it holds.

While a toast shows, the body keeps room at its end for it, and the footer stands clear of the
toast with nothing to scroll. With the class on the `body` that room sits inside the column. With
the class on a script's root, the root is shorter by the room while a toast it holds is shown.

</details>

### Site header

A site header, often called a navbar, holds a site's name and the links to its own pages.

<!-- example: siteHeader -->

```html
<header class="dk-site-header">
    <a class="dk-site-brand" href="/"
        ><svg class="dk-site-mark" aria-hidden="true" focusable="false" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="8" fill="currentColor"></rect></svg
        >Scorekeeper</a
    >
    <nav aria-label="Site">
        <button type="button" class="dk-button dk-site-pages-button" popovertarget="site-pages">
            Pages
        </button>
        <ul class="dk-pills" role="list" id="site-pages" popover="">
            <li><a class="dk-pill" href="/" aria-current="page">Home</a></li>
            <li><a class="dk-pill" href="/about/">About</a></li>
            <li><a class="dk-pill" href="/app/">Open the app</a></li>
        </ul>
    </nav>
</header>
```

A site's own pages, such as a landing page and an about page, open under the strip with a `header
class="dk-site-header"`, the page's one banner. It holds a `dk-site-brand` link home with the site's
mark and its name, and the site's pages as pills in a `nav`, the current page's link marked
`aria-current="page"`. The nav is named Site, never the site's own name, which the brand link
already says, so a screen reader hears the name once, and never Pages, which the pills example uses.
The mark is the site's own drawing in a `dk-site-mark` slot, 1.75em square so it grows with the
text, hidden from a screen reader, and a header with no mark draws the name alone. The skip link
lands on `main`, past the header.

The header starts its brand at the strip's content edge, by the same band insets, and ends on a rule
in the line color. On a wide screen the brand and the pages share a row, the pages at its end, and
on a phone or at a large text size the pages wrap onto a row of their own under the brand, starting
on the same edge, in the order written, so the keyboard still takes the brand and then the pages.
The brand's name is at the body size and the strong weight, `--dk-space-2` from the mark, and the
rows stand `--dk-space-3` apart and `--dk-space-5` across. The brand and each page are at least the
target tall. There is no component for it, since each site renders its links through its own router.

The nav starts with a `button class="dk-button dk-site-pages-button"` worded for the pages, Pages in
design-kit's words, whose `popovertarget` names the pills' list, and the list carries `popover` and
that id. Under 20rem, a phone with the text set larger, or under 40rem in [a header that
folds](#a-site-header-that-folds), the header shows the button in the pills' place, and the list
opens under it over the page with no script, and closes on Escape, a tap outside or a second press.
While the list is open the button takes the pressed look, a button the page wraps in an element of
its own included. The button carries no `aria-expanded`, since the browser says whether its list is
open. A browser without anchor positioning draws the open list at the screen's top start rather than
under the button, with every page still in reach.

`attachSitePages(button)`, from `@jasonsdevspace/design-kit/controls`, closes the list as well when
focus leaves the button and the list for another part of the page or a frame in it, when the button
goes out of sight, as when a phone turns, and when a page is picked, a site whose router opens the
page in place included. A pick with a modifier key, or of a link that opens another window or
downloads, leaves the list open. Focus on a picked page is let go as the list closes rather than
handed back to the button, so the page the link opens, or the router, settles where it goes. The
function returns the function that takes it down. Without it the list works as a bare popover does.
Elsewhere the button is out of sight and the pills draw as before.

On paper the header prints its brand and its rule alone, since a link on paper leads nowhere. The
nav that holds the pages' list, the pills marked `popover`, does not print, at any depth in the
header, the Pages button and an open list with it, nor do the tools. A nav of the page's own in the
header still prints, pills with no `popover` of its own included, and a site that wants its pages on
paper shows the nav again with a print rule of its own. The pages then print in the header, and not
their button, in [a header that folds](#a-site-header-that-folds) too.

```js
import { attachSitePages } from '@jasonsdevspace/design-kit/controls';

attachSitePages(document.querySelector('.dk-site-pages-button'));
```

<!-- example: siteHeaderTools -->

```html
<header class="dk-site-header">
    <a class="dk-site-brand" href="/"
        ><svg class="dk-site-mark" aria-hidden="true" focusable="false" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="8" fill="currentColor"></rect></svg
        >Scorekeeper</a
    >
    <section class="dk-site-header-tools" aria-label="Settings">
        <div class="dk-theme-switch" hidden="">
            <span class="dk-theme-switch-name" id="header-theme-name" aria-hidden="true">Theme</span
            ><button
                type="button"
                class="dk-theme-switch-button"
                id="header-theme-button"
                aria-labelledby="header-theme-name header-theme-button"
                aria-expanded="false"
                aria-controls="header-theme-choices"
            >
                System
            </button>
            <div
                class="dk-theme-switch-choices"
                id="header-theme-choices"
                role="radiogroup"
                aria-labelledby="header-theme-name"
                aria-describedby="header-theme-note"
            >
                <label class="dk-theme-switch-choice"
                    ><input type="radio" name="header-theme" checked="" value="system" /><span
                        >System</span
                    ></label
                ><label class="dk-theme-switch-choice"
                    ><input type="radio" name="header-theme" value="light" /><span
                        >Light</span
                    ></label
                ><label class="dk-theme-switch-choice"
                    ><input type="radio" name="header-theme" value="dark" /><span>Dark</span></label
                ><span class="dk-visually-hidden" id="header-theme-note"
                    >Your choice is saved for every page of this site.</span
                >
            </div>
        </div>
        <div class="dk-room-copy" aria-hidden="true" inert="">
            <div class="dk-theme-switch">
                <span class="dk-theme-switch-name">Theme</span
                ><button type="button" class="dk-theme-switch-button">System</button>
            </div>
        </div>
        <noscript
            ><p class="dk-theme-switch-noscript">
                With scripts on, a Theme switch sits here.
            </p></noscript
        >
    </section>
    <nav aria-label="Site">
        <button type="button" class="dk-button dk-site-pages-button" popovertarget="site-pages">
            Pages
        </button>
        <ul class="dk-pills" role="list" id="site-pages" popover="">
            <li><a class="dk-pill" href="/" aria-current="page">Home</a></li>
            <li><a class="dk-pill" href="/about/">About</a></li>
            <li><a class="dk-pill" href="/app/">Open the app</a></li>
        </ul>
    </nav>
</header>
```

A site's tools, such as the theme switch, go between the brand and the nav in a `section
class="dk-site-header-tools"` named Settings, with the switch first, since
`attachThemeSwitch(section)` attaches the first switch it finds. In a header with tools the brand
keeps the free room after it, so the tools and the pages pack at the row's end, the switch before
the pages, and a header with no tools draws as before. The tools share the brand's row at its end
where they fit and wrap under it where they do not, so the order on screen stays the keyboard's. A
header written with the tools after the nav, or with no nav, keeps the layout it had, the tools on a
row of their own under 40rem. In the section the switch is collapsed at every width, to its name and
one button a target tall that names the current choice and opens the choices under itself, as the
[Theme switch](#theme-switch) section describes. Where the name and the button do not fit side by
side, as at a large text size on a phone, the button drops onto a line of its own under the name, at
its start, and the room copy drops its button too, so the room it keeps is as tall.

Beside the switch the page writes a room copy of it, as [Keeping a part's
room](#keeping-a-parts-room) describes, holding the name and a button with the choice word that
draws widest in the page's font, System in design-kit's words, which is not always the word with the
most letters, and no choices. The copy shares the switch's place and stays once the switch shows, as
a sizer, so the section is one width before the script, after it and whatever word the button names,
and nothing in the header moves. A switch worded by hand puts its own widest word on the copy's
button. Since the copy holds no choices, `attachThemeSwitch` leaves it unattached, so a page that
attaches every switch it finds never wires it. Without script the copy takes no room and the line in
`noscript` shows in its place. The section is named Settings in the markup from the start. Where the
page's script never runs, as when the controls fail to load, the switch stays hidden and the section
keeps the room copy's room out of sight, so the Settings region holds nothing a visitor can use. On
paper the section does not print.

#### A site header that folds

A site whose pages take more than one line of their own on a phone puts them behind the button there
by writing `dk-site-header-fold` beside `dk-site-header`. On a screen under 40rem the header then
shows the button, and from 40rem the pages, and a header without the class keeps its pages in view
down to 20rem. Three short pages fit one line at most phone widths, so a header with those leaves
the class off, since a page behind a button is found less often than one in view.

```html
<header class="dk-site-header dk-site-header-fold">...</header>
```

The class needs the markup above: the button first in the nav, `popover` on the list the button
names, and the tools written before the nav, so the brand, the switch and the button share a row
where they fit. While the header folds, its pieces stand `--dk-space-3` apart across the row rather
than `--dk-space-5`. The button is worded for what it opens, as Pages or Menu, and `attachSitePages`
closes the list as it does under 20rem. A list marked `popover` with no button to open it is out of
reach under 40rem.

The closed header no longer marks the current page, which only the open list does, so each page of
the site names itself in its main heading, its `h1`.

#### A pinned site header

A long page of sections keeps its header in reach by writing `dk-site-header-pinned` beside
`dk-site-header`. The header then stays at the top of the screen as the page scrolls, on the page's
ground with its rule under it, over what scrolls under it and under the skip link, and a header
without the class scrolls away as before.

```html
<header class="dk-site-header dk-site-header-pinned">...</header>
```

```js
import { attachSiteHeader } from '@jasonsdevspace/design-kit/controls';

const header = document.querySelector('.dk-site-header-pinned');
if (header) attachSiteHeader(header);
```

What the keyboard, a link in the page or a refused form scrolls into view, a page opened at a link
to one of its parts included, stops below the header and its focus ring, so the header never covers
where focus lands, with no rule or script of the page's own. `attachSiteHeader(header)`, from
`@jasonsdevspace/design-kit/controls`, writes the header's drawn height to the root each time it
changes, as its pages wrap at a larger text size, under a visitor's text spacing or in a longer
language, and lets the header scroll with the page where it would cover more than a third of the
screen with the browser's bars put away, so it does not flip as a phone's address bar shows and
hides. A page opened at a link to a part the header covers before the function runs has that part
scrolled clear once, where the browser's jump left it rather than where the visitor or a restored
scroll moved it. Until the function runs, and on a page that never calls it, design-kit keeps the
room of the header under [Site header](#site-header), two rows under 48rem and one from there, which
a header with more pages, a longer brand or text spacing can pass, so a page with a pinned header
calls it. The function returns the function that takes it down, after which design-kit's own room
applies again. A React page attaches it once the header is drawn, as it attaches the theme switch.

```tsx
import { type ReactNode, useEffect, useRef } from 'react';

import { attachSiteHeader } from '@jasonsdevspace/design-kit/controls';

export const SiteHeader = ({ children }: { readonly children: ReactNode }) => {
    const header = useRef<HTMLElement>(null);
    useEffect(() => (header.current ? attachSiteHeader(header.current) : undefined), []);
    return (
        <header className="dk-site-header dk-site-header-pinned" ref={header}>
            {children}
        </header>
    );
};
```

Without the function, the header scrolls with the page on a phone at a large text size, under 20rem,
and on a screen under 24rem tall, one that folds included. While a header that folds is pinned, its
open list stays under its button as the page scrolls. A pinned header in a picture stays where it is
drawn and keeps no room, and on paper it prints where it is written. `--dk-sticky-top` holds the
header's height in px on the root, and 0px where no header is pinned, so a part that sticks under it
reads how far down to stop, `--dk-safe-top` included.

The header is a child of the element that holds the whole page, the body or an app's root, with no
ancestor that scrolls or clips, since `overflow: hidden` there stops it sticking in every browser. A
page has one pinned header. A page's own unlayered `scroll-padding-top` or `position` on the header
wins over design-kit's, so a page that pinned its header itself drops those rules. Screen readers
that move by swiping, such as TalkBack and VoiceOver on iOS, place what they read by their own rules
and may leave an item under the header.

### Keeping a part's room

A part a script draws after the page, such as a form that waits on a request, keeps its room while
it is on its way, so nothing below it moves when it comes. The page writes a copy of the part in the
part's place, in a wrapper with the `dk-room-copy` class, `aria-hidden="true"` and `inert`. The
copy draws no box of its own and shows nothing of what it holds, whatever a page's own rules show,
so the browser lays its pieces out as it will lay out the part's, at any width and text size. The
class alone keeps the copy out of the tab order and away from a screen reader, since nothing hidden
takes focus or is read. The two attributes hold that where the page's sheet fails to load. When the
part comes, the page draws it in the copy's place.

The copy is plain markup drawn as the part is drawn, with no state, effects or handlers of its own,
and no media that plays by itself, no frames and no heavy pictures, since a hidden copy still loads
them. It carries no `id`, `name` or `for`, so the page never holds an id twice and a form never
sends the copy's field. A copy inside a form still takes part in it, so its fields carry no
`required`, `pattern`, `minlength` or other constraint, which would stop the form sending with no
field to show why, and each of its buttons is `type="button"`, so none becomes the form's default
button. The copy holds the room for as long as it stands, so a page whose part never comes, after an
error or a refusal, takes the copy away or draws its message in its place. Without script the part
never comes, so the copy takes no room, though a box the page wraps around it still stands, empty,
and in a row of the page's still takes a gap.

A copy draws no flow step of its own, so it goes inside a row or a box of the page's, as the strip's
does. Written as one of the pieces of a page, a band, a stack or a panel, a copy that holds the part
in one box stands one flow step short of the part, since the step lands on the part's box and the
copy has none. As the first piece it stands none short, since the first piece takes no step. One
that holds several pieces stands a step shorter for each piece after the first, so the part is best
written in one box. The strip's `toolsRoom` is one use, in a `.dk-strip-room-copy`, as [Edge cases
of the page chrome](#edge-cases-of-the-page-chrome) describes. In a [site's header](#site-header)
the copy, its button holding the word that draws widest, stays beside the switch it sizes, once the
switch shows, so the tools keep one width whatever word the switch's button names.

A part with something in its place while it comes, a busy part's [loading
line](#a-part-of-the-page-that-is-loading) or the [waiting
lines](#a-waiting-line-drawn-with-the-first-html) of the first HTML, keeps its room in an element
with the `dk-room` class that holds the copy and what stands in for the part, as the examples in
those sections show. In a room the copy draws as one box, where elsewhere it draws none, and holds
the same pieces the part will hold, one or several, laid out and spaced as the part's will be. The
room is as tall as the tallest of what it holds, since all of it is drawn in one place, and only the
line, or the latest waiting line to show, is in sight. A line asks for no width of its own, so a
room in a holder sized by what it holds, such as a table cell, is as wide as the copy, and the line
wraps at that width. The room keeps the part's height only while the copy is the tallest of what it
holds. A line that wraps past the copy's lines, or a later waiting line taller than the copy, makes
the room taller while it waits, and what is below it rises when the content comes. So a line takes
words no longer than the copy, such as "Loading." beside a price.

When the part comes, the page keeps the `dk-room` and puts the part in it, in place of the copy and
what stood in for it, in one change. Unlike a site header's tools, which keep their copy beside the
switch, the room is left with no copy unless it is marked to keep it, as below. It is then a plain
box, so the part flows as it would anywhere, with its pieces spaced as they would be outside the
room and its margins kept inside it.

A part whose height depends on its data, such as a list of a visitor's devices or a value that wraps
at a narrow width, can come shorter than its copy, and what is below it would then rise. Its room
takes the `dk-room-keep-copy` class as well, written in the markup from the start, and keeps its
copy once the part comes. The copy comes first in the room, and the part is one element, a
[stack](#stacks) where it holds several pieces:

<!-- example: keptRoom -->

```html
<section aria-labelledby="device-facts" aria-busy="true">
    <h2 id="device-facts">Device</h2>
    <div class="dk-room dk-room-keep-copy">
        <div class="dk-room-copy" aria-hidden="true" inert="">
            <div class="dk-stack">
                <p>Connected through the backup switch on the second rack.</p>
                <dl class="dk-terms">
                    <div>
                        <dt>Host</dt>
                        <dd>kvm-backup-rack-2.example.net</dd>
                    </div>
                    <div>
                        <dt>Model</dt>
                        <dd>V4 Plus with HDMI capture</dd>
                    </div>
                </dl>
            </div>
        </div>
        <p class="dk-loading">Loading the device.</p>
    </div>
</section>
```

When the part comes, the page puts it in place of the loading line or the waiting lines, in one
change, and leaves the copy where it is:

<!-- example: keptRoomDrawn -->

```html
<section aria-labelledby="device-drawn">
    <h2 id="device-drawn">Device</h2>
    <div class="dk-room dk-room-keep-copy">
        <div class="dk-room-copy" aria-hidden="true" inert="">
            <div class="dk-stack">
                <p>Connected through the backup switch on the second rack.</p>
                <dl class="dk-terms">
                    <div>
                        <dt>Host</dt>
                        <dd>kvm-backup-rack-2.example.net</dd>
                    </div>
                    <div>
                        <dt>Model</dt>
                        <dd>V4 Plus with HDMI capture</dd>
                    </div>
                </dl>
            </div>
        </div>
        <div class="dk-stack" id="device-part">
            <p>Connected to the local network.</p>
            <dl class="dk-terms">
                <div>
                    <dt>Host</dt>
                    <dd>kvm.example.net</dd>
                </div>
                <div>
                    <dt>Model</dt>
                    <dd>V4 Mini</dd>
                </div>
            </dl>
        </div>
    </div>
</section>
```

With no loading line or waiting line left in it, the room draws the copy and the part in one place,
each from the room's top, so the room is as tall as the taller of the two and as wide as the wider,
a table cell around it included. Nothing below the room moves for a part no taller than its copy,
and a taller part moves what is below by its extra height and no more, rather than being cut off.
The part's block margins go, so it starts at the copy's top. The room no longer clips the part, so
a focus ring at the part's edge shows whole, and a wide table in the part still scrolls inside the
room. The copy clips what it holds, so a serial it keeps on one line never widens the page. The
copy stays hidden and inert, so a screen reader, the tab order and a press meet the part alone. A
marked room whose copy the page takes away, for a message in the part's place, is a plain box
again.

The copy sets the height the room keeps, so the page writes it for the data most visitors have at
the narrowest width, such as a long name and the usual number of rows, rather than the most the part
can hold. The space a short part leaves under it reads as the end of the section. The page reaches
the part through one wrapper of its own, such as an id or a ref on the stack, never by a query on
the room, and writes the copy with no `role="status"`, `role="alert"`, `aria-live` or `output`. The
copy comes first in the room, so a query on the room finds the copy's button or status first, where
focus does not land, a press does nothing and words written are never heard. Pieces written side by
side in the room would share its one place and draw over each other, so the part takes the one
wrapper. Bare text as the part, with no element around it, drops below the copy, so a single value
takes a `span`.

A theme switch or a copy button that is in the page already, hidden until it is attached, keeps its
own room when marked `data-waits`, as [Theme switch](#theme-switch) says, and needs no copy outside
a site's header.

<a id="buttons-fields-and-callouts"></a>

## Controls

`components.css` styles each piece below by its markup: the buttons, fields, stepper and dialog a
page asks with, the callouts and toast it answers with, and the pills, tabs, icons, eyebrows and
breadcrumb that sit around them. The base sheet draws the disclosures, from `details` and `summary`
alone. [The controls page](https://design-kit.dev/controls/) shows most of them in every state. A
control's state is drawn from an attribute, never from a `dk-` class. It is the native or ARIA
attribute a screen reader already reads, such as `aria-pressed` or `aria-invalid`, or one of
design-kit's data attributes where no such attribute says it, such as a busy button's `data-busy` or
a toast's `data-shown` and `data-rows`. Every rule for these pieces adds no weight, so a state wins
over the resting look by coming later in the sheet, and a page's own rule outside a layer wins over
both, as [decision
0006](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0006-a-control-state-is-an-attribute.md)
explains.

A piece that needs script, such as a dialog or a toast, is attached: the page hands its element to a
function from `@jasonsdevspace/design-kit/controls`. In React a few pieces, such as a busy button
and progress, have a hook whose ref attaches them, a table and a page's contents are attached in a
ref of the page's own, and the rest are attached in an effect. Attach a piece once its markup is on
the page, from a `<script type="module">`, which runs after the page is read, or in React from a ref
or an effect. Before that, `document.querySelector` finds nothing and the function throws on the
`null` it is handed. Most often that is the browser's own `TypeError`, which Chrome words for a
dialog as "Cannot read properties of null (reading 'getAttribute')".
[Taking a control down](#taking-a-control-down) lists what each function takes and returns.

### Buttons

A button does something when it is pressed, such as saving a rule. It is a `<button>` with
`dk-button`, and a link with that class, which goes to an address, looks the same.

The row here holds the kinds of button and two of the states, a toggle that is on and a button that
is off, with its reason under the row. The panel holds a button as wide as it is:

<!-- example: buttons -->

```html
<div class="dk-actions">
    <button type="button" class="dk-button"><span class="dk-button-label">Filters</span></button>
    <button type="button" class="dk-button dk-button-accent">
        <span class="dk-button-label">Save rule</span>
    </button>
    <button type="button" class="dk-button dk-button-large">
        <span class="dk-button-label">Try it with your own products</span>
    </button>
    <button type="button" class="dk-button dk-button-accent dk-button-large dk-button-tall">
        <span class="dk-button-label">Save the round</span>
    </button>
    <button type="button" class="dk-button dk-button-text">
        <span class="dk-button-label">Show the markup</span>
    </button>
    <button type="button" class="dk-button dk-button-text dk-button-small">
        <span class="dk-button-label">Show more</span>
    </button>
    <button type="button" class="dk-button dk-button-text dk-button-quiet">
        <span aria-hidden="true">×</span>
        <span class="dk-visually-hidden">Close</span>
    </button>
    <button type="button" class="dk-button" aria-pressed="true">
        <span class="dk-button-label">Members only</span>
    </button>
    <button aria-describedby="previous-why" type="button" class="dk-button" aria-disabled="true">
        <span class="dk-button-label">Previous</span>
    </button>
</div>
<p id="previous-why" class="dk-field-hint">This is the first page.</p>
<div class="dk-panel dk-panel-raised">
    <h3 class="dk-panel-title">Flip 7, round 4</h3>
    <button type="button" class="dk-button dk-button-accent dk-button-full">
        <span class="dk-button-label">Continue the game</span>
    </button>
</div>
```

In React, `Button` draws each kind from its props and puts the label around its words:

```tsx
import { Button } from '@jasonsdevspace/design-kit/react';

type RuleActionsProps = {
    readonly members: boolean;
    readonly setMembers: (on: boolean) => void;
    readonly save: () => void;
};

export const RuleActions = ({ members, setMembers, save }: RuleActionsProps) => (
    <>
        <div className="dk-actions">
            <Button accent onClick={save}>
                Save rule
            </Button>
            <Button
                pressed={members}
                onClick={() => {
                    setMembers(!members);
                }}
            >
                Members only
            </Button>
            <Button off aria-describedby="undo-why">
                Undo
            </Button>
        </div>
        <p id="undo-why" className="dk-field-hint">
            Nothing has changed yet.
        </p>
    </>
);
```

`Button` writes `type="button"` unless the page gives it another type, so it never submits a form by
surprise. A page that writes the markup writes the type itself, since a `<button>` without one
submits its form.

**`Button` props**

| `Button`  | Default | What it does                                                                                                                                                        |
| --------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `accent`  | `false` | Adds `dk-button-accent`. TypeScript refuses it with `pressed`, `current` or `text`                                                                                  |
| `large`   | `false` | Adds `dk-button-large`. TypeScript refuses it with `text`                                                                                                           |
| `tall`    | `false` | Adds `dk-button-tall`. TypeScript refuses it with `text`                                                                                                            |
| `icon`    | `false` | Adds `dk-button-icon`, for a face that is an icon alone. TypeScript refuses it with `text`                                                                          |
| `full`    | `false` | Adds `dk-button-full`, as wide as its container. TypeScript refuses it with `text`                                                                                  |
| `text`    | `false` | Adds `dk-button-text`. TypeScript refuses it with `accent`, `pressed`, `large`, `tall`, `icon` or `full`                                                            |
| `small`   | `false` | Adds `dk-button-small`, for an action under a list. TypeScript asks for `text` with it and refuses `quiet`                                                          |
| `quiet`   | `false` | Adds `dk-button-quiet`, and with no children draws a hidden × beside Close out of sight. TypeScript asks for `text` with it and refuses `small`, `current` or `off` |
| `pressed` | none    | Writes `aria-pressed`, even when `false`. Leave it out for an action. TypeScript refuses it with `accent`, `current` or `text`                                      |
| `current` | none    | Writes `aria-current`, true or the kind of place, such as `'page'`, and `'false'` for false. TypeScript refuses it with `accent`, `pressed` or `quiet`              |
| `off`     | `false` | Writes `aria-disabled="true"`, and a click runs no `onClick`                                                                                                        |
| `busy`    | `false` | Writes `aria-disabled="true"` and `data-busy`, its value the words to say where it is a string, and a click runs no `onClick`                                       |

Every other prop goes to the `<button>`, `ref` and `className` included, except `style`, `disabled`,
`aria-disabled`, `aria-pressed` and `aria-current`. Its `type` is `'button'` unless given.

A click on an off button calls `preventDefault()`, so a submit button does not submit. Other
handlers, for keys or a pointer, still run, so they must check `off` themselves.

**Which button to use**

`dk-button-accent` fills the one action a view leads with in the accent, and an accent button is
never a toggle.

`dk-button-large` is a bigger target for the action a page leads with, such as the way into a demo,
with or without the accent. `dk-button-tall` takes the larger target, `--dk-target-large`, for what
a screen is for where it is pressed at arm's length, as on a phone passed around a table. It sets
the height, and the least width with it, so it goes with `dk-button-large` or without.

`dk-button-text` draws a button as a link, for an action that sits beside a block or on a line of
its own, such as showing the markup under a demo. A text button is never the accent button, never a
toggle, never large and never tall.

It is as wide as its words and stands at its column's start, so a grid or a flex column never
stretches it across, while in an app's dock it spans the dock, or grows as its main action, with its
words centered.

`dk-button-small` beside `dk-button-text` sets it at the small text size, for an action under a list
such as Show more, and at least `--dk-target-small` wide, 1.5rem, and never under 24 pixels, so a
short word keeps a 24 pixel target. Its height stays the button's, the target on a phone and in an
app. A quiet Close is never small, and keeps its square.

`dk-button-quiet` beside `dk-button-text` makes it quiet, for a Close at the corner of a panel, a
tour or a dialog, which a `dk-close` sets there as [A Close in the corner](#a-close-in-the-corner)
shows: muted with no underline, so it does not compete with the view's one strong action. It says
one word, Close, written out of sight beside a × hidden from a screen reader, as the toast's close
does, and it is never off, since a Close always closes.

**What each state says**

Pressed, current, off and busy say different things. Pressed is a toggle that is on. Current is the
place the visitor is in, such as the open page, as [a button for the current
page](#a-button-for-the-current-page) has it. Off is a button that can do nothing now, with the
reason beside it. [Busy](#a-busy-button) is a button whose press is still being carried out, until
the page ends the wait.

A toggle that stands alone carries `aria-pressed`, `"true"` or `"false"`, and keeps the same label
in both states, since the attribute already says which it is. An action carries no `aria-pressed` at
all. A button with `aria-expanded="true"`, whose panel is open, is drawn as a pressed one, and a
text button with it keeps its link look, since it has no padding around its words for the pressed
look to fill and the open panel is the sign.

**A button that is off**

Mark an unavailable button `aria-disabled="true"`, never `disabled`. This reference calls such a
button off, as the React prop does. A disabled button drops focus and leaves the tab order, while an
aria-disabled one stays where the keyboard can reach it and find out why.

The attribute does nothing by itself. A page that writes this markup makes its click handler check
`aria-disabled` and return early, calling `preventDefault()` so a submit button does not submit.

Say why a button is off in text beside it, such as a `.dk-field-hint` paragraph the button's
`aria-describedby` names. A form's submit button is better left on while the form is incomplete, so
a press shows the errors rather than doing nothing.

**A row of buttons, and a full one**

A row of buttons, such as a page's actions under its lead, sits in a `dk-actions`, as above. It
spaces the buttons by `--dk-space-2` and wraps them onto rows the same step apart, where spaces
between buttons would leave the rows touching. It sets no margin of its own. A form's buttons go in
a `dk-actions`, a lone submit too, since [a plain form](#a-plain-form) gives a bare button no room.

`dk-button-full` makes a button as wide as its container, for the one action of a panel or a body,
such as continuing a game in a raised panel, as above. It goes with `dk-button-accent`,
`dk-button-large` and `dk-button-tall`. In a row that wraps, such as a dialog's actions, a full
button takes a row of its own, so several full buttons go in a `dk-actions`, which stands each on a
row a step apart.

**A button's words**

A button's words go in a `dk-button-label` span, as above, so a word too long for the screen, such
as a name from a file, breaks inside the button, which is never wider than what holds it. `Button`
writes the label around words alone, and a page writes it around the words of a button that holds an
icon or another element, as [Icons](#icons) shows. A button written without it keeps a long word
whole and wider than its place, but for one beside a text field, a value or a select in [a row of
fields](#a-field-with-a-button-in-a-row), where the word breaks inside.

Every button centers its words on each line they wrap to, as it centers a single line, and a full
one does too. A text button sets words that wrap at its start, where a browser centers the lines of
a `<button>`'s words, since it reads as a link, and it is never full, since it keeps its link's
width.

**A page's own look**

A page with a look of its own for a button sets two custom properties and writes no rule over the
`dk-` class. `--dk-button-shadow` is a shadow drawn under a button at rest, such as a hard edge that
reads as something to press. `--dk-button-press` is how a button moves while it is held, as a whole
`translate`, such as `0 2px`. Held down, the shadow is dropped, so the button lands where its shadow
was.

Neither is set by default, so a button has no shadow and is never moved. Set on a button's class,
such as the accent's, a property gives that button a shadow of its own. The shadow takes no room, so
a page leaves the gap under a row of buttons that it fills.

A toggle that is on, and a button whose panel is open, rests where a held button lands, with its own
inner edge in place of the shadow, and holding it down moves it no further. An off button and a text
button take neither property. In forced colors the browser draws no shadow, so a button is not moved
there.

<details>
<summary>How a button is drawn</summary>

A button is 2.25rem tall, `--dk-field-height`, as tall as a field, and 2.75rem, `--dk-target`, at
48rem wide or less, and at every width in an app's frame, on a page that ends in a tab bar, in a
dialog inside or beside either or marked `dk-dialog-app`, in a toast, in a [button
grid](#button-grid) and as [a Close in the corner](#a-close-in-the-corner). Its least width is its
least height, so a short word or an icon alone leaves it at least square, except in a button grid,
where the column sets it, and for a text button, which has none unless it is small or quiet. It
keeps a band of `--dk-button-block`, 0.375rem, above and below its words, which a button of one line
fits inside its height, so only words that wrap stand it taller. A text button keeps only what the
leading around it leaves short of that band, so a line of it in ordinary text keeps the button's
height. It takes a tap at once, with no wait for a second tap that would zoom the page. It has no
ground of its own, so it takes the ground of whatever it sits on, a callout included. A large button
is 2.75rem tall at every width, with wider inline padding and the body text size. A tall button is
3.5rem tall at every width, and at least as wide except in a button grid and in a
`dk-app-dock-inline` row, where its least width is the target's 2.75rem, and changes nothing else. A
text button has no edge and no inline padding, in the accent and underlined at the size of the text
around it, and keeps the button's height, so its target holds, which is why it sits beside a block
rather than in running text, whose line it would push taller. Pointed at, its underline thickens,
since it has no edge to color. Open, it keeps that thicker underline and nothing else. Off, it keeps
its underline, in the muted text and still with no edge. Where a pointer can hover, the edge turns
to the focus color under it, and the accent button, or a link drawn as one, underlines its words
instead, its one cue under a pointer since its edge is already the accent. Pressed is the highlight
with an edge twice as thick in the accent, and its words in the page's text, an accent button's
included. Current is the highlight with the page's text at the strong weight, its edge in the
control color and an accent line twice as thick at its foot, with its bottom padding a pixel less so
it keeps its height. Off is the muted text on no ground with an edge in the line color, rather than
a fade, so its words keep a ratio the palette measures. An off toggle that is on keeps the thicker
edge, in the line color. In forced colors a pressed button takes the system's `Highlight`, and a
current one the same, with its foot line in `HighlightText`, and an off one takes `GrayText` on the
page's ground, accent or not. An off toggle that is on keeps an edge in `Highlight`. A quiet button
has no edge and no underline, in the muted text at rest and the page's text under a pointer and
while held, open or off alike. It keeps a button's least width, so a × alone is as wide as the
button is tall, and in forced colors its words take `ButtonText`, underlined under a pointer and
while held.

</details>

#### A button for the current page

A button for the place the visitor is in, such as the open page in a row of page numbers, carries
`aria-current`, `"page"` or the kind of place it is.

<!-- example: currentButton -->

```html
<nav class="dk-actions" aria-label="Article pages">
    <a class="dk-button" href="/articles/" aria-label="Page 1">1</a>
    <a class="dk-button" href="/articles/2/" aria-label="Page 2" aria-current="page">2</a>
    <a class="dk-button" href="/articles/3/" aria-label="Page 3">3</a>
</nav>
```

Page numbers that each lead to an address are links drawn as buttons, as above, each number written
in its link with no `dk-button-label`, as this reference's other links drawn as buttons are, and the
open page's number stays a link. A list of more than a few pages writes its numbers as a [row of
page numbers](#a-row-of-page-numbers), so the row stays short on a phone.

`Button` writes the same attribute with `current`, for a row a page's own script pages in place.
`aria-current="false"` or an empty value draws a plain button.

A current button is drawn as a place rather than as a toggle, as a tab marks the chosen one: the
page's text at the strong weight on the highlight, over an accent line at its foot in place of its
edge there, and as tall as any other button. A current text button keeps its link look, in the
page's text at the strong weight, a current accent button is drawn without its fill, as a current
place, and an off one draws its line in the line color. A current button is never a toggle and never
the accent, so a place and a setting never look alike. In forced colors it stands on the system's
`Highlight` with its foot line in `HighlightText`.

#### A row of page numbers

Pagination is a row of page numbers, each a link to its page of a long list.

<!-- example: pageNumbers -->

```html
<nav class="dk-page-numbers" aria-label="Article pages">
    <a class="dk-button" href="/articles/" aria-label="Page 1">1</a>
    <span class="dk-page-gap"><span class="dk-visually-hidden">Pages 2 to 5 skipped</span></span>
    <a class="dk-button" href="/articles/6/" aria-label="Page 6">6</a>
    <a class="dk-button" href="/articles/7/" aria-label="Page 7" aria-current="page">7</a>
    <a class="dk-button" href="/articles/8/" aria-label="Page 8">8</a>
    <span class="dk-page-gap"><span class="dk-visually-hidden">Pages 9 to 19 skipped</span></span>
    <a class="dk-button" href="/articles/20/" aria-label="Page 20">20</a>
</nav>
```

In React, `pageWindow` gives the numbers and the runs left out, and the page draws each:

```tsx
import { pageWindow } from '@jasonsdevspace/design-kit/controls';

const addressOf = (page: number) => (page === 1 ? '/articles/' : `/articles/${page}/`);
const skipped = (from: number, to: number) =>
    from === to ? `Page ${from} skipped` : `Pages ${from} to ${to} skipped`;

export const ArticlePages = ({ current, total }: { current: number; total: number }) => {
    const shown = pageWindow(current, total);
    if (shown.length === 0) return null;
    return (
        <nav className="dk-page-numbers" aria-label="Article pages">
            {shown.map((item) =>
                typeof item === 'number' ? (
                    <a
                        key={item}
                        className="dk-button"
                        href={addressOf(item)}
                        aria-label={`Page ${item}`}
                        aria-current={item === current ? 'page' : undefined}
                    >
                        {item}
                    </a>
                ) : (
                    <span key={item[0]} className="dk-page-gap">
                        <span className="dk-visually-hidden">{skipped(...item)}</span>
                    </span>
                )
            )}
        </nav>
    );
};
```

A list paged at addresses of its own, such as the articles above, writes its numbers in a
`dk-page-numbers` row, which draws as a `dk-actions` row whose numbers stand closer together and
keep one width per digit with the least padding beside them.

`pageWindow(current, total)` from `./controls` gives the numbers to write, in order: up to six pages
every one, and from seven the first, the last, the current page and one either side, with a pair,
the first and the last page of the run, for each run of pages left out between them, a run of one
page included. A list of one page, or none, gives nothing, and draws no row, since a row of one
number leads nowhere. A total that is not a whole number of zero or more, or a current page outside
it, throws a `RangeError` naming both. It reads no page and keeps no state, so it runs where the
page writes its HTML, at build time, in a server render or in the browser, and the row needs no
script to work. It works from the numbers it shows, so a total of a million pages costs what seven
do.

Each run left out is a `span` with `dk-page-gap`, which draws an ellipsis a screen reader passes
over, holding the words for it in a `dk-visually-hidden` span: "Page 2 skipped" for a run of one
page and "Pages 2 to 5 skipped" for more, in the page's own language. The keyboard never stops on a
gap.

Name the `nav` for what it pages, such as "Article pages", without the word "navigation", which a
screen reader already says, and give two rows on one page, such as one above a list and one below
it, two names. Each number keeps the link and the `aria-label` of a button for the current page, so
voice control finds it by the number it shows.

#### A busy button

A button whose press has started something still running, such as a save, is busy. It is marked
`data-busy`, with the words to say as its value, and `aria-disabled="true"`, as `Button` writes them
with `busy`.

<!-- example: busyButton -->

```html
<button
    type="button"
    class="dk-button dk-button-accent"
    aria-disabled="true"
    data-busy="Saving the rule."
>
    <span class="dk-button-label">Save rule</span>
</button>
```

At rest the button has neither attribute. A page that writes the markup attaches the button once
with `attachBusy(button, { status })` from `./controls`, which stops a press while the button is
busy, and sets `data-busy` as the work starts. Only the page ends the wait. When the work ends,
whether it went through or failed, the page takes `data-busy` away, and `aria-disabled` with it
where the page wrote that itself, as here.

In React the page passes `busy` while the work runs and sets it to false when the work ends, as
`saving` does here, and the ref `useBusy` returns has the words said:

```tsx
import { Button, useBusy } from '@jasonsdevspace/design-kit/react';

/** Drawn under a `StatusProvider`. The page sets `saving` to true while the save runs. */
export const SaveRound = ({ saving, save }: { saving: boolean; save: () => void }) => {
    const busy = useBusy<HTMLButtonElement>();
    return (
        <Button ref={busy} accent busy={saving ? 'Saving the round.' : false} onClick={save}>
            Save the round
        </Button>
    );
};
```

**Attaching**

A page that writes the markup itself attaches the button with `attachBusy(button, { status })` from
`./controls`. In React `useBusy()` does so, and speaks on the nearest
[`StatusProvider`](#status-line), or through a `say` the page gives it. With neither it throws.
Attached, a busy button is marked `aria-disabled` where the page has not marked it, and only that
mark is taken away again once the page takes `data-busy` away.

**`attachBusy` options**

| Option   | Default | What it does                                                                                                                                   |
| -------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `status` | none    | The status line the words are said on                                                                                                          |
| `say`    | none    | A function that says the words, for a page that has one for its line already, as `attachStatus` returns, and the one used where both are given |
| `signal` | none    | An `AbortSignal` that takes the button down when it aborts                                                                                     |

Taken down, by the function `attachBusy` returns or by its `signal`, as [Taking a control
down](#taking-a-control-down) has it, the button no longer stops a press, loses the mark the attach
set and drops words not yet said.

**What a press does**

A busy button is off at once, so a second press does nothing. It keeps its look for `--dk-wait`,
400ms, before it is drawn off, so a fast save does not flash it gray, and the pointer shows the wait
at once.

A press by pointer, Enter or Space, or by Enter in a field of the form it submits, is stopped before
the button's own handlers and React's `onClick` hear it, though a capture listener further up still
does. A screen reader hears the off state at once, as it must for the press to be stopped.

**What is said**

Once `--dk-wait` has passed, the button's words are said once on the status line. They are said
politely, so they wait for words already there, and the end of a progress beside them takes their
place. `busy` set to true says "Saving.", which fits a save alone, so any other action, such as a
delete or a send, gives its own words. Words not yet said when the page takes `data-busy` away are
dropped, so a result a toast says is never followed by a late "Saving."

A script that times a change of its own to the same wait, such as drawing other controls off once
the work has run that long, reads it with `waitOf(button)`, which gives the button's `--dk-wait` in
milliseconds.

**How the wait looks**

`--dk-wait` is a delay rather than a motion, so it stands under reduced motion and in forced colors,
where the button then takes `GrayText` as an off one does.

Drawn off, the button also shows a row of three dots centered at its foot, so a visitor who sees it
can tell a button at work from one that cannot be pressed. The dots pulse, never fainter than 3:1 on
design-kit's grounds, and stand still under reduced motion and in forced colors. They sit in the
band every button keeps below its words, so they never meet words that wrap or grow. They take no
place in the row, so the button keeps its size, an icon alone or a text button included, and they
hold no words, so its name stays as it was.

#### Edge cases of a button

**A disabled button**

The sheet draws a `disabled` button, and one inside a disabled fieldset, the same as an off one.

**A button in a narrow place**

A frame that sizes the button by its content, such as a table's cell, a float or an inline block,
keeps a short word such as Remove whole. A track the page makes narrower than a short word, such as
a `minmax(0, 1fr)` column beside others or in a table's cell, squeezes the button, and the word
breaks inside it rather than running past its track.

**A page without the base sheet**

The label breaks the word on a page without the base sheet too. Such a page sets
`box-sizing: border-box` itself, as the base sheet does, or a link drawn as a button runs past its
place by its padding and its edge.

**The pointer over a current button**

A current button marked `aria-current="page"` or `"step"`, a link drawn as one included, shows the
default arrow under a pointer and drops the cues of a press, as an off one does, since the place the
visitor is in offers nothing new to press: it does not move or lose its shadow when held, and a
current accent button takes no underline under a pointer. A busy current button still shows the
wait. A button marked `"date"`, `"time"`, `"location"` or `"true"` keeps the hand and the cues,
since it can still be pressed to do something, such as picking today in a calendar.

A selected tab and a tab marked `"page"` or `"step"` show the arrow too, while a pressed tab keeps
the hand, since a press turns it off. Pills, the tab bar and the strip's and footer's links keep the
browser's link pointer.

**A long row of page numbers**

The row holds three lines at most on a phone 320 pixels wide at twice the text size up to 9,999
pages. Past that a row can take four or five lines there, since a number of five digits beside a gap
and another number is wider than the column in a wide face.

Firefox before 128 reads no alternative text in `content`, so there it draws the ellipsis and a
screen reader may say it beside the gap's words.

**What a page's own style does to a busy button**

A busy button's dots take `--dk-fg`, the system's gray in forced colors, so a page that recolors a
busy button's words, as on a dark band, sets `--dk-fg` there too.

A page that sets a transition of its own on a busy button replaces the wait, and the button is drawn
off at once, though its dots still wait.

The dots are a busy button's `::after`, so a page draws nothing of its own there while it is busy.
They set `content`, `position`, `inset-block-end`, `inset-inline`, `margin-inline`, `width`,
`height`, `color`, `background` and `animation`, and `forced-color-adjust` in forced colors, so a
page whose own rule draws something in a `dk-button`'s `::after` resets those it does not set
itself. A busy button is `position: relative`, as its dots are placed against it, so an element a
page places absolutely inside it sits against the button while it is busy.

**A busy button before its script runs**

Only a busy button marked off draws its dots, so markup that marks a button busy before an attach
runs, or with no script, draws no dots on the accent's fill.

### Fields

<!-- example: fields -->

```html
<div class="dk-field">
    <label class="dk-field-label" for="email" id="email-label">Email</label>
    <p class="dk-field-hint" id="email-hint">Where the receipt goes</p>
    <p class="dk-field-error" id="email-error">
        <span class="dk-visually-hidden">Error:</span>
        Enter an email address
    </p>
    <input
        class="dk-input"
        type="email"
        id="email"
        aria-describedby="email-hint email-error"
        aria-invalid="true"
    />
</div>
<div class="dk-field">
    <label class="dk-field-label" for="sort" id="sort-label">Sort by</label>
    <select class="dk-select" id="sort">
        <option value="">Choose an order</option>
        <option value="price">Price</option>
    </select>
</div>
<div class="dk-field">
    <label class="dk-field-label" for="note" id="note-label">Note</label>
    <p class="dk-field-hint" id="note-hint">Shown to the picker</p>
    <textarea class="dk-textarea" rows="3" id="note" aria-describedby="note-hint"></textarea>
</div>
```

A field is its label, a hint when it has one, an error when it has one, and then the control,
`.dk-input`, `.dk-select` or `.dk-textarea`. The error sits above the control, so a phone's keyboard
or an open list never covers it, and the hint stays while the error shows, since it often says how
to put the error right. The error starts with a visually hidden "Error:", with the space after it
outside the hidden span, so it is told from the hint by more than its color. `aria-describedby`
lists only what is drawn, the hint and then the error, followed by any description of the page's
own, and is left off when there is none. `aria-invalid="true"` is there only while an error is
drawn.

<details>
<summary>How a field is drawn</summary>

A control is as tall as a button, at both widths, and padded as one is, so its text starts where a
button's label does. Its text is never under 16px, so a phone does not zoom the page when the field
is tapped. It sits on the page's own ground, so it reads as a well on a card. The hint and the error
are in the caption size, the error in the danger color, and an invalid control's edge in the danger
color too. In forced colors, where that color is gone, an invalid control gains a dashed line around
its edge in `CanvasText`, which moves nothing as the error comes and goes, and gives way to the
focus ring when it has focus. A disabled control is drawn on the surface ground in the muted text.
The select is a native `<select>`, its caret drawn as a background at the end its words run toward.
It takes that side from the `dir` on the select or on anything above it, not from the CSS
`direction` property, so a page read right to left sets `dir="rtl"`. In forced colors the browser's
own arrow comes back. A select that shows its options as a list, with `multiple` or a `size`, is
left as the browser draws it, with no caret. A textarea takes the same look but is as tall as its
rows, three unless given, its lines at the body's leading and its text at the top rather than
centered, and it resizes in height alone, since a wider one would push its column.

</details>

**`InputField`, `SelectField`, `TextareaField` and `ValueField` props**

| `InputField`, `SelectField`, `TextareaField`, `ValueField` | Default            | What it does                                                                                        |
| ---------------------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------- |
| `label`                                                    | required           | Names the control                                                                                   |
| `hint`                                                     | none               | Drawn when it holds something, and read as a description                                            |
| `error`                                                    | none               | Drawn when it holds something, and marks the control invalid                                        |
| `id`                                                       | from `useId`       | The control's id. Set it when something else links to the field                                     |
| `action`                                                   | none               | Drawn after the control in a `dk-field-action` row, on `InputField`, `SelectField` and `ValueField` |
| `mark`                                                     | none               | `'required'` or `'optional'`, drawn in words in the label, apart from the native `required`         |
| `markWords`                                                | design-kit's words | The mark's words in place of design-kit's, as in another language                                   |
| `measure`                                                  | none               | `'short'` or `'full'`, the field's [named measure](#a-fields-width), on its frame                   |
| `code`                                                     | `false`            | On `TextareaField`, a [field for code](#a-field-for-code), with a phone's typing aids off           |
| `readOnly`                                                 | `false`            | On `SelectField`, draws the chosen option's words as a value and a hidden field for each value      |

Every other prop goes to the control, `ref` and `className` included, except `style`, `aria-invalid`
and `action`, which the field draws beside the control. A select field's children are its options,
and a textarea field's text is its `defaultValue` or `value`, never children, with three rows unless
given `rows`. `ValueField` takes no `rows`, `cols` or `readOnly`, since it is one row, sized to its
value, and read only for the page. An `aria-describedby` of the page's own is listed after the hint
and the error.

#### A field's width

A field holds to the width of its column, so a word with no place to break, such as an email address
in an error, breaks inside it rather than pushing the field past the column's edge. An error's words
allow a break after each "@", by a `<wbr>`, so an address too long for its line breaks there rather
than at whichever letter or stop the line runs out on, and design-kit's own words keep punctuation
away from the address they show. A page that puts an address in its own label or hint can add
`<wbr>` after the "@" for the same break.

A frame that sizes itself by what it holds, such as a table cell, a float, an inline block, a
popover or a grid track sized to its content, makes a field as wide as its longest word, a select's
widest option among them, a button beside it or not, so a short word in its label, hint, error or
choices stays whole there. A page that wants the field narrower gives the frame a width, and a word
longer than that width breaks inside the field. A field asks no least width of a page's own row or
track that squeezes it, so in a flex row beside a wide picture, or in a grid track narrower than its
words, the field gives way and its words break to fit, while a stepper's field, inline or not, keeps
its stepper's least width. Beside a button, a select whose option is too long for both moves the
button under it, in a `dk-fields` row too. A page that set `min-width: 0` on a field in a row of its
own no longer needs to.

In a page, a band or a stack, in a form there too, a field holds to `--dk-measure` as the prose
beside it does, so a field for a short name never runs the width of a wide panel, and a callout in
its form ends where the fields end. So does a callout written before or after a field or a row of
fields in what holds them, for a page that draws its fields with no form. A page sets
`--dk-field-measure` on a field or on its form, a shorter length for a short answer such as a ZIP
code, or `none` for the column's width. A callout reads `--dk-field-measure` from what holds it, so
a page that sets the property on one field sets it on the container, or on the callout too, for
their ends to match. Fields set side by side go in a `dk-fields` row, as [fields side by
side](#fields-side-by-side) shows, and a row of the page's own sets `none` on the row, so each field
fills its cell. In a dialog or a popover the property has no effect, since the dialog's own width
sizes its fields.

Two classes name a measure. `dk-field-short` holds a field to 8rem, for a quantity, a count or a
short code. It is a cap in rem, so it grows with the text and never pushes a page sideways. A short
field with a button beside its control, in a page, a band or a stack, holds the control to 8rem and
grows to `--dk-measure`, so the button stays beside the control wherever both fit and moves under it
where they do not. In a `dk-fields` row it holds the control to 8rem too, but for a date or a
time, as [a field with a button in a row](#a-field-with-a-button-in-a-row) has it. In a dialog or a popover the short class changes
nothing, as with the property. A length a page sets in `--dk-field-measure` on a field without the
class still holds the whole field, the button inside it. `dk-field-full` sets no cap, so the field
runs the width of its column. Write either class on a field's frame, or on a form, a row of fields
or anything else that holds fields. There it sets the measure on each field inside and leaves the
row, an intro and a callout at their own. A class on a frame wins over one on what holds it. In
React, a field's `measure` prop, `'short'` or `'full'`, puts the class on the field's frame. A
page's own `--dk-field-measure` on a frame wins over the class. One set on what holds the field
gives way to the class, since the class sets the property on the field itself.

```tsx
import { InputField } from '@jasonsdevspace/design-kit/react';

export const Quantity = () => <InputField label="Quantity" inputMode="numeric" measure="short" />;
```

#### A field's height

In a page's own row, a field shorter than the tallest beside it keeps its control at its own height,
with the spare room below it, and in a `dk-fields` row the fields line up along their foot instead.
An inline stepper in a page's row keeps its label and stepper at the top of its cell, its label
level with the labels beside it. A field given more height than its parts, by a height or a flex
grow of the page's own, leaves the room below them too, so a control meant to fill its field, such
as a textarea that fills a panel, takes the room by the page's own `grid-template-rows` on the
field, which gives the control's row `1fr`, as `auto 1fr` for a label and its control or
`auto auto 1fr` with a hint.

#### A plain form

In a form with no class attribute, a field, a row of fields, a row of actions or a callout not
marked `data-empty` stands `--dk-space-4` below what sits above it, once another of those has come
before it, so a form's buttons go in a `dk-actions`, a lone submit too. Nothing else in a plain form
is given room. An empty callout counts as none there when it is marked `data-empty`, as `Callout`
marks one, and one written empty without the mark counts as a block, so the block after it stands a
step below it. A row whose fields are all hidden still takes a plain form's step, so a page that
hides every field in a row hides the row itself, with `hidden`. A form with a class attribute lays
out its own parts.

#### A required or an optional field

<!-- example: fieldMarks -->

```html
<div class="dk-field">
    <label class="dk-field-label" for="rule-name" id="rule-name-label"
        >Rule name <span class="dk-field-mark" aria-hidden="true">(required)</span></label
    ><input class="dk-input" required="" id="rule-name" aria-required="true" />
</div>
<div class="dk-field">
    <label class="dk-field-label" for="rule-note" id="rule-note-label"
        >Note <span class="dk-field-mark">(optional)</span></label
    ><input class="dk-input" id="rule-note" />
</div>
```

A field is marked required or optional in words in its label, `mark="required"` or
`mark="optional"`, never by an asterisk alone, which needs a key to explain it. The words are in the
muted text at the normal weight, so they do not compete with the label. Required is said by the
control's `aria-required`, so its words are hidden from a screen reader, which would otherwise say
it twice, and optional is said in the label's name, since nothing else says it. A form where most
fields are required marks the optional ones instead, and a form uses one kind of mark, never both,
as the example shows each kind only to draw it. A set of choices keeps "(required)" in its legend's
name, since not every screen reader says a group is required, and a set of radios is marked
`aria-required` as well. A required set of checkboxes says in its hint how many to choose, such as
"Choose at least one." The words are design-kit's unless a page gives its own as `markWords`, as a
page in another language does. The mark does no checking. `required` stays the native attribute,
since design-kit's check on submit reads it and it tells a screen reader a field is required where a
form marks its optional fields. `attachForm` turns the browser's own check off. The field, select,
textarea, stepper and set of choices all take `mark`. In forced colors the mark takes the text's
color and is told apart by its words.

#### Read only, off, busy and disabled

<!-- example: readOnlyFields -->

```html
<div class="dk-field">
    <label class="dk-field-label" for="round" id="round-label">Round</label>
    <textarea class="dk-textarea dk-value" rows="1" readonly="" id="round">Round 3 of 10</textarea>
</div>
<div class="dk-field">
    <label class="dk-field-label" for="score" id="score-label">Score</label>
    <input class="dk-input" readonly="" id="score" value="42" />
</div>
<div class="dk-field">
    <label class="dk-field-label" for="game" id="game-label">Game</label>
    <textarea class="dk-textarea dk-value" rows="1" readonly="" id="game">
Wizard, the card game of tricks and bids</textarea>
    <input type="hidden" name="game" value="wizard" />
</div>
<div class="dk-field">
    <label class="dk-field-label" for="cards" id="cards-label">Cards each</label>
    <p class="dk-field-error dk-stepper-range" id="cards-range" hidden="">
        <span class="dk-visually-hidden">Error:</span>
        Enter a whole number from 1 to 10.
    </p>
    <div class="dk-stepper" role="group" aria-labelledby="cards-label">
        <button type="button" class="dk-button dk-stepper-down" aria-controls="cards" hidden="">
            <span aria-hidden="true">−</span>
            <span class="dk-visually-hidden">Lower Cards each</span>
        </button>
        <input
            class="dk-input dk-stepper-value"
            type="number"
            inputmode="numeric"
            min="1"
            max="10"
            step="1"
            readonly=""
            id="cards"
            value="3"
        />
        <button type="button" class="dk-button dk-stepper-up" aria-controls="cards" hidden="">
            <span aria-hidden="true">+</span>
            <span class="dk-visually-hidden">Raise Cards each</span>
        </button>
        <span class="dk-visually-hidden dk-stepper-limits" id="cards-limits"></span>
        <span
            class="dk-visually-hidden dk-stepper-status"
            role="log"
            aria-relevant="additions"
        ></span>
    </div>
</div>
```

A value a visitor should read but not change, such as a saved round's total or a setting fixed for
this game, is read only, `readOnly` on the field. It stays in the tab order, so a keyboard reaches
it and a screen reader reads it, and its words can be copied. It keeps its edge's width, drawn clear
on a clear ground with its text in the page's color, so it lines up with the fields beside it and
reads as a value, while a field that can be changed keeps its edge and its well. In forced colors
its edge takes the ground's color. A value of words is a `ValueField`, which wraps and shows whole
where the browser sizes a field to its content, as the next section says. A read-only `InputField`
is one line and cuts off what runs past its edge, so it is for a short figure, such as a score, or
for a field held read only for a moment while it saves, which keeps its place and its height as it
turns. A select has no read-only state, so a read-only `SelectField` draws the chosen option's words
as a value, as `ValueField` draws one, so a long option wraps rather than being cut off, and a
hidden field carries its value, so the form still sends it. Enter in it does not submit the form, as
Enter in a field of one line would. It is read only for the page rather than for a moment, since
turning it on or off draws a new control. A read-only stepper shows its value alone, its buttons
hidden while the field is read only, and with both hidden its figures start where a read-only
field's words start, at a field's height, so it keeps the edge of a column of read-only values, in a
browser with `:has()`. Without it the figures stay centered. A tall one keeps the larger target. An
inline stepper's value sits at its row's end, after its label, with no column to line up with, so it
keeps its centered figures. A read-only value stands as tall as one that can be changed, at every
width. A stepper is read only for the page, as a setting fixed for the game is, since hiding its
buttons changes its row.

A button that can do nothing for now is off, `aria-disabled`, kept in the tab order with the reason
beside it. `aria-disabled` does not stop typing in a field, so a field held for a moment is read
only, or the button that saves it is busy. A button whose press is still being carried out is
[busy](#a-busy-button). A field is `disabled` only where the form must not send it, since Tab passes
over a disabled field and a screen reader reads it only while browsing, as unavailable, and its hint
says why. A stepper whose field turns read only while a button has focus keeps that button, marked
off, and its value where it stood, the other button keeping its room out of sight in a browser with
`:has()`, until focus leaves it, so focus is never dropped and nothing moves under it. A stepper in
the middle of a save is busy, not read only.

#### A value of words

<!-- example: valueField -->

```html
<div class="dk-field">
    <label class="dk-field-label" for="dealer" id="dealer-label">Dealer</label>
    <p class="dk-field-hint" id="dealer-hint">Chosen for this round</p>
    <textarea
        class="dk-textarea dk-value"
        rows="1"
        readonly=""
        id="dealer"
        aria-describedby="dealer-hint"
    >
Ana deals, and Ben keeps the score</textarea>
</div>
```

A value of words a visitor reads but cannot change, such as who deals this round, is a `ValueField`:
a read-only textarea with `dk-value` and one row, sized to its value. Words that run past the
field's width wrap and show whole, at 320 wide with twice the text size and wider spacing too, where
a read-only field of one line cuts them off. A value of one line stands as tall as a field beside
it, its words level with the field's. It is drawn as every read-only field is, its edge clear and
its text in the page's color, and it stays in the tab order with words that can be copied. A screen
reader may call it a text area where it calls a field of one line a text field. It is read only for
the page, with no `readOnly` to turn off, and Enter in it does not submit the form. A browser that
cannot size a field to its content, Firefox before 152 and Safari before 26.2, draws it one field
tall, and a long value scrolls inside it, and on a desktop browser it can be dragged taller by its
handle.

```tsx
import { ValueField } from '@jasonsdevspace/design-kit/react';

export const Dealer = () => (
    <ValueField
        label="Dealer"
        hint="Chosen for this round"
        defaultValue="Ana deals, and Ben keeps the score"
    />
);
```

A `ValueField` takes an `action` as `InputField` does, and the value keeps the room the button
leaves in its row.

#### A field with a button

<!-- example: fieldAction -->

```html
<form class="dk-field" role="search">
    <label class="dk-field-label" for="search" id="search-label">Search the products</label>
    <div class="dk-field-action">
        <input class="dk-input" type="search" id="search" name="q" />
        <button type="submit" class="dk-button"><span class="dk-button-label">Search</span></button>
    </div>
</form>
```

A control with a button beside it, such as a search with the button that runs it, sits in a
`dk-field-action` under the field's label. The control takes the room the button leaves, and both
stand one height, the taller of the two, at every width and text size, but in a `dk-fields` row,
where the control keeps its own height at the foot of a taller button. Where the button would leave
the control too narrow to type in, as at a large text size on a phone, the button moves under it.
The button is a `dk-button`, and its words say what it does, as Search rather than Go. It keeps
those words while the request it started runs, and shows the wait with `data-busy`, as [a busy
button](#a-busy-button) does, so neither the button nor the control changes size.

A page with React draws the same field from `InputField` or `SelectField` with an `action`, inside
a form of its own. The field draws its label, hint and error as always, and puts the control and the
action in a `dk-field-action` row. The action comes after the control in the tab order, as on the
screen, and is named by its own words, not the field's label.

```tsx
import { Button, InputField } from '@jasonsdevspace/design-kit/react';

export const ProductSearch = () => (
    <form role="search">
        <InputField
            label="Search the products"
            type="search"
            name="q"
            action={<Button type="submit">Search</Button>}
        />
    </form>
);
```

##### A field with a button in a row

In a [`dk-fields` row](#fields-side-by-side) a field with a button takes at least 16.5rem, or the
whole row where that is less. Where the row has no room for that beside another field, the field
takes a line of its own with its button still beside its control. The control starts from 8rem and
the button from 6rem, and the button takes the width of its words where they fit and wraps them
where they do not. So every text field, value and select in the row stands level with the others,
but for a select too wide for its button, and a button whose words change moves no field sideways,
though the row grows taller where they take another line. Give the button a short label there, since
one on 3 lines leaves a gap between the field's label and its control.

- **A plain field and one with a button** share a line where the row is at least 27.5rem wide, and 2
  with a button where it is at least 34rem.
- **3 fields, one with a button,** need 38.5rem, more than the measure, so they take 2 lines. A row
  with `--dk-field-measure: none` holds them on one where its column has the room.
- **A date, a month, a week or a time** with a button belongs on a line of its own, outside the row.
  Each browser draws these fields at a width of its own, so the row gives one no more room than a
  plain field, and its button can move under it, which leaves its control above the ones beside it.
- **A short field** holds its control to 8rem, or to a `--dk-field-measure` the page sets on it, up
  to the room its button leaves.
- **A select** is never narrower than its widest option where its field has the room. Where the
  select and the button do not both fit, the button moves under the select, which then stands above
  the controls beside it. A short select keeps its button beside it instead, and cuts an option
  wider than itself, as it does outside a row.
- **A field with a `--dk-field-measure` of its own** under the least width above, and no
  `dk-field-short`, grows to that least width where it has a button.
- **These lengths** are counted in steps of `--dk-space-8`, 4rem until it is set again, so a widget
  or a page that sets its steps again moves them all together.

#### A field for code

<!-- example: codeField -->

```html
<div class="dk-field">
    <label class="dk-field-label" for="query" id="query-label">Query</label>
    <p class="dk-field-hint" id="query-hint">One SQL statement</p>
    <textarea
        class="dk-textarea dk-textarea-code"
        rows="4"
        autocapitalize="off"
        autocorrect="off"
        autocomplete="off"
        spellcheck="false"
        id="query"
        aria-describedby="query-hint"
    >
SELECT sku, held FROM reservations ORDER BY held DESC;</textarea>
</div>
```

A field a visitor types code into, such as a query, a command or a value in JSON, is a textarea
with `dk-textarea-code` beside `dk-textarea`. A field that holds words a visitor reads, such as a
note, stays a plain text area.

Its text is in the face code blocks use, so straight quotes, dashes and columns read as they do in a
block beside it. It keeps a field's size, never under 16px, so a phone does not zoom the page when
the field is tapped. Its label, hint, error, edge and focus ring are a text area's own. A long line
wraps inside it, and a page that wants lines kept whole writes `wrap="off"`, so the field scrolls
inside itself. Tab moves focus on, as in any field.

Without React, a page writes `autocapitalize="off"`, `autocorrect="off"`, `autocomplete="off"` and
`spellcheck="false"` on the textarea. A capital or a curled quote a phone puts in breaks the code,
and Chrome on Android hides its suggestions only where autocomplete is off.

A page with React draws it from `TextareaField` with `code`, which writes the class and the four
attributes. A page's own `autoCapitalize`, `autoCorrect`, `autoComplete` or `spellCheck` wins over
the field's, so a field for code in a language with words in it can keep its spelling marks.

```tsx
import { TextareaField } from '@jasonsdevspace/design-kit/react';

export const Query = () => <TextareaField label="Query" hint="One SQL statement" rows={4} code />;
```

#### A file field

A file upload starts from a file field, a button that opens the browser's own file chooser.

<!-- example: fileField -->

```html
<div class="dk-field">
    <label class="dk-field-label" for="products">Products</label>
    <p class="dk-field-hint" id="products-hint">A CSV file with a row for each product</p>
    <label class="dk-button dk-file">
        <span class="dk-button-label">Choose a file</span>
        <input
            type="file"
            id="products"
            accept=".csv"
            aria-describedby="products-hint"
            name="products"
        />
    </label>
</div>
```

A file field is a design-kit button that holds the native file input, `label.dk-button.dk-file` with
the input inside it. A visitor reaches it by Tab and opens the browser's own chooser by Space or
Enter, as with any file input, and a click anywhere on the button opens it too. The input takes the
field's label and the button's words as its name, "Products Choose a file". Any button class goes on
the label, the accent and the large size included. The sheet draws the ring on the button, since the
input lies over it out of sight, and a disabled input draws the button off.

The browser's own words for a chosen file are not drawn. A screen reader still reads the chosen
file's name as the input's value, so a page that keeps the file for a form to send shows its name
beside the button for the eye, and adds it to no description or live region, which would say it
twice. An error is written above the button as for any field, and the button keeps its edge.
A file field takes no busy state, since its label is never disabled, so a page shows an upload's
progress in its status line. Reading or checking the file stays the page's.

#### A drop zone

<!-- example: dropZone -->

```html
<div class="dk-field">
    <div class="dk-drop">
        <p>Drop a file here, or</p>
        <label class="dk-button dk-file">
            <span class="dk-button-label">Choose a file</span>
            <input type="file" accept=".csv" name="upload" />
        </label>
    </div>
</div>
```

A `dk-drop` is a zone a file can be dropped on, edged in a dashed line and inset as a panel is,
with its words and its file field in a row that wraps. A page writes it in a `dk-field` wherever it
sits, in a page, a band, a stack or a form, so it keeps a field's measure rather than running the
column's width, and a form with no class spaces it as a field. While a file is dragged over it, the
page marks it with `data-over`, and its edge turns solid in the accent on the highlight. A zone
whose input is disabled is drawn off as a disabled field is, its edge in the line color, and keeps
that look whatever the page marks.

The sheet draws the mark and design-kit adds no script, so the page's own handler sets it. The
handler takes a drag only while it holds a file and the zone's input is not disabled, so selected
text or a link dragged over the zone leaves it as it is. A drag that crosses the zone's words or its
button fires a `dragleave` on the way, so the handler counts each `dragenter` and `dragleave`, which
holds the mark wherever the drag enters, and takes it off at none or on a drop:

```js
const zone = document.querySelector('.dk-drop');
const input = zone.querySelector('input');
let over = 0;
const takes = (event) => !input.disabled && event.dataTransfer.types.includes('Files');
zone.addEventListener('dragenter', (event) => {
    if (!takes(event)) return;
    over += 1;
    zone.dataset.over = '';
});
zone.addEventListener('dragleave', () => {
    if (over === 0) return;
    over -= 1;
    if (over === 0) delete zone.dataset.over;
});
zone.addEventListener('dragover', (event) => {
    if (takes(event)) event.preventDefault();
});
zone.addEventListener('drop', (event) => {
    event.preventDefault();
    over = 0;
    delete zone.dataset.over;
    const [file] = event.dataTransfer.files;
    if (!file) return;
    // Read or keep the file, and say what was done with it in the page's status line.
});
```

A file let go just outside the zone would open in the browser in place of the page, so the page
also turns the browser's own drop off for the whole window:

```js
window.addEventListener('dragover', (event) => event.preventDefault());
window.addEventListener('drop', (event) => event.preventDefault());
```

A visitor on a phone, by keyboard or by a screen reader may not be able to drag, so the zone always
holds a file field. The button is the way in, and the drop is only a shortcut. The zone takes no
focus and no role, and its words say "Drop a file here, or" before the button rather than asking
for a drag alone. The page says what it did with a dropped file in its status line, as it does for
a chosen one.

#### Fields side by side

<!-- example: fieldsRow -->

```html
<div class="dk-fields">
    <div class="dk-field">
        <label class="dk-field-label" for="bid" id="bid-label">Bid</label>
        <p class="dk-field-error dk-stepper-range" id="bid-range" hidden="">
            <span class="dk-visually-hidden">Error:</span> Enter a whole number from 0 to 10.
        </p>
        <div class="dk-stepper" role="group" aria-labelledby="bid-label">
            <button type="button" class="dk-button dk-stepper-down" aria-controls="bid" hidden="">
                <span aria-hidden="true">−</span
                ><span class="dk-visually-hidden">Lower Bid</span></button
            ><input
                class="dk-input dk-stepper-value"
                type="number"
                inputmode="numeric"
                min="0"
                max="10"
                step="1"
                id="bid"
                value="3"
            /><button type="button" class="dk-button dk-stepper-up" aria-controls="bid" hidden="">
                <span aria-hidden="true">+</span
                ><span class="dk-visually-hidden">Raise Bid</span></button
            ><span class="dk-visually-hidden dk-stepper-limits" id="bid-limits"></span
            ><span
                class="dk-visually-hidden dk-stepper-status"
                role="log"
                aria-relevant="additions"
            ></span>
        </div>
    </div>
    <div class="dk-field">
        <label class="dk-field-label" for="player" id="player-label">Player</label
        ><input class="dk-input" id="player" />
    </div>
</div>
```

Fields set side by side, such as a stepper's field beside a player's name, sit in a `dk-fields` row,
which needs no rules of the page's own. Every field in the row starts from one length,
`--dk-fields-least`, 10rem until a page sets it, a stepper's width rounded up, and the fields share
what is left, so a field's width comes from the row alone and a long label, a hint or an error never
moves the field beside it. A field with a button beside its control asks for more, as [a field with
a button in a row](#a-field-with-a-button-in-a-row) says. Two fields share a line where the row is
at least 21rem wide, two lengths and the gap, which in a page's column is a screen from 368 pixels,
and a narrower row or a larger text size stacks them, each on a line of its own with its label
whole. The fields stand `--dk-space-4` apart both ways, [a plain form's](#a-plain-form) step, and a
row written straight in a panel, a dialog, a stack or anything else that spaces what it holds by
`--dk-flow-step` stands its lines that step apart, so a wrapped field sits as far below as a field
under another wherever the row is written. The fields line up along their foot, so their controls
stand level where one label takes two lines or one field shows a hint or an error. A stepper is as
tall as the fields beside it at every width, so its label stands level with theirs, and a tall
stepper, at the larger target, stands its label above theirs. An inline stepper and a choice field
each take a line of their own in the row. The row holds to `--dk-field-measure` as a field does, so
in a page, a band or a stack it ends where the fields and the callout around it end, and a page sets
`none` on the row for its column's width. A field in the row narrows by the same property, as a ZIP
code's field with `--dk-field-measure: 6rem` does, and the others share the rest. The length a row
sets for a stepper wider than 10rem, and for two fields on a screen 360 pixels wide, is under [a
stepper in a row](#a-stepper-in-a-row). In a form with no class attribute the row is one of
design-kit's blocks, as [a plain form](#a-plain-form) spaces them. A page with React writes the
`div` around the fields' components.

```tsx
import { InputField, StepperField } from '@jasonsdevspace/design-kit/react';

/** The page attaches the stepper, whose buttons are hidden until then. */
export const BidAndPlayer = () => (
    <div className="dk-fields">
        <StepperField label="Bid" min={0} max={10} />
        <InputField label="Player" />
    </div>
);
```

#### A refused form

A refused form is one whose submit is stopped because a field in it is wrong. Form validation rests
on the browser's own constraints. They decide what is valid, `required`, `type`, `pattern`, `min`,
`max`, `minlength`, `maxlength` and `step`, and design-kit, never the browser's bubble, draws the
errors, as record 21 has it. design-kit then moves focus to what is wrong and says it on the status
line, unless focus moves to an error summary, which reads its own words. The check runs only on a
submit, never while someone is typing or as they leave a field, and checks beyond the browser's
constraints are the page's.

In markup a page writes itself, `attachForm` checks the form, draws its errors and says the refusal
on the screen's own status line. The HTML of a field with its error is under [Fields](#fields).

```js
import { attachForm } from '@jasonsdevspace/design-kit/controls';

const form = document.querySelector('#rule');
attachForm(form, { status: document.querySelector('.screen-status') });
form.addEventListener('submit', (event) => {
    // Only a submit whose fields pass the browser's constraints reaches the page.
    event.preventDefault();
});
```

In React the page draws the errors in design-kit's place, from the failures `useFormRefusal` hands
it:

```tsx
import { type FormEvent, useState } from 'react';

import { Button, InputField, useFormRefusal } from '@jasonsdevspace/design-kit/react';

/** A form that asks for a player's name, drawn under a `StatusProvider`. */
export const PlayerForm = () => {
    const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
    const [form] = useFormRefusal<HTMLFormElement>({
        errorWords: { valueMissing: 'Enter your name.' },
        onInvalid: (failures) => {
            setErrors(Object.fromEntries(failures.map(({ field, words }) => [field.id, words])));
        },
    });
    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrors({});
    };
    return (
        <form ref={form} onSubmit={submit}>
            <InputField id="player" label="Name" name="player" required error={errors['player']} />
            <Button type="submit">Add the player</Button>
        </form>
    );
};
```

A longer form lists its errors over its fields too, in [an error summary](#an-error-summary).

**`attachForm` and `useFormRefusal` options**

| Option       | Taken by     | Default                                               | What it does                                                                                                                                                                               |
| ------------ | ------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `status`     | `attachForm` | none                                                  | The status line the refusal is said on                                                                                                                                                     |
| `say`        | both         | none, and in React the screen's `StatusProvider`      | A function that says the refusal, for a page that has one for its line already, as `attachStatus` returns, and the one used where `status` is given too                                    |
| `summary`    | both         | none                                                  | A function that gives the form's [error summary](#an-error-summary), which takes focus where two fields or more are in error                                                               |
| `errorWords` | both         | design-kit's words                                    | Words for the ways a field fails, in place of design-kit's, each given as words or as a function of the control that returns them                                                          |
| `onInvalid`  | both         | none, and required in React unless `invalid` is given | Called as `onInvalid(failures, shown)` on a submit that fails, for a page that draws the errors itself. With `attachForm` the page then calls `refuse`, which `useFormRefusal` does for it |
| `invalid`    | both         | none                                                  | The older name of `onInvalid`, which still works. Where a page gives both names, `onInvalid` alone is called                                                                               |
| `signal`     | `attachForm` | none                                                  | An `AbortSignal` that takes the form down when it aborts                                                                                                                                   |

**What each returns**

`attachForm(form, { status, summary })` from `./controls` returns a function, `refuse`, for a check
of the page's own. `useFormRefusal({ onInvalid })` returns a ref for the form and the same function,
which speaks on the screen's `StatusProvider`. Calling it moves focus to what is wrong and says it.
It does not stop the submit, which the page's handler does with `event.preventDefault()`. What it
returns calls off that refusal alone.

**Attaching**

A form is attached as it is drawn, never from its submit handler, since design-kit's check and
`noValidate` must already be in place when the first submit comes. An attached form takes
`noValidate` from script, so a page without script still gets the browser's own check. Fields not in
error are marked `aria-invalid="false"` as the form is attached, so a browser does not read an empty
required field as invalid before anything is submitted.

`attachForm` draws into the markup it finds, so a page lets it draw errors only in markup nothing
will draw again, such as a page written by hand or the React components rendered to static HTML and
attached from plain script. `attachForm` drawing its own errors in a form React still draws, as from
an effect, is not supported.

A form React still draws refuses through `useFormRefusal`, whose `onInvalid` hands the failures to
the page to draw. The page draws them since React writes a field's error, its id and the control's
`aria-describedby` and `aria-invalid` again whenever the field's props change, and would find
design-kit's words and marks in what it holds as its own. In React, a form with no `StatusProvider`
above it and no `say` throws, since its refusal would reach no one.

**Taking it down**

`attachForm(form, { status, signal })` is taken down by its `signal`, as [Taking a control
down](#taking-a-control-down) has it. Its listeners come off, a refusal not yet landed and a reset
still waiting are called off, and the errors it drew go. Nothing is said after, not even "Form
cleared.", and a refusal the page calls after does nothing.

The form keeps design-kit's check, its `noValidate` and the `aria-invalid="false"` marks while any
attach in it is still attached. Once the last is taken down it gets back its own `noValidate` and
loses the marks, so the browser checks it again. A signal already aborted leaves the form as its
markup drew it.

**What a submit does**

On a submit design-kit reads the `validity` of each of the form's fields, before the page's handler.
Where any field fails it stops the submit, draws each failing field's error as a field draws its
own, after its hint and marked as a set of choices marks one, and refuses. An error the page already
drew for the field takes design-kit's words until the field passes. Where every field passes, the
page's handler runs as ever.

The errors design-kit drew go once their fields pass on a later checked submit, or a reset goes
through. A button marked `formnovalidate` submits unchecked and clears them.

**Checks a page adds itself**

The page's submit handler makes the checks the constraints cannot express, such as two fields that
must match or a name already taken. It clears its own errors as it checks again. On a submit that
fails such a check, the page draws its errors and calls the function that refuses, and design-kit
does the same itself for the browser's constraints. A page that refuses later than it was asked
passes `{ from }`, where focus was then, as `moveFocus` takes it.

In React, `refuse` is called in the submit handler, after an await in it too, or in an effect with
dependencies. It is never called as the component renders nor in an effect that runs on every
render, since refusing renders the component again.

**Errors drawn in React**

`useFormRefusal` asks for `onInvalid`, since the markup is the page's. The first list it is handed
holds the failures to draw, and the page sets its errors from them, keyed by each failure's `field`,
which is a set's fieldset for a set. The refusal follows once they are drawn. `onInvalid` is called
only for a submit that fails, so the page's own submit handler clears the errors it set. Where a
form holds an attached stepper, `onInvalid` can be handed an empty first list, as [the edge
cases](#edge-cases-of-a-refused-form) say.

**The words of an error**

Each way a field fails takes words that say what to do, these among them:

| What is wrong                                                                          | Words                                                     |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| An empty field                                                                         | "Enter a value."                                          |
| An empty set or select                                                                 | "Choose an option."                                       |
| An unchecked box that stands alone, as [a checkbox field](#a-checkbox-field) draws one | "Check the box to go on."                                 |
| A malformed address                                                                    | "Enter an email address like name@example.com here."      |
| A malformed web address                                                                | "Enter the full web address, with https:// at the start." |
| A value too short                                                                      | "Enter at least 8 characters."                            |
| A number under its least                                                               | "Enter 18 or more."                                       |
| A date and time before its least                                                       | "Enter November 22, 2026 at 9:00 AM or later."            |
| A fraction                                                                             | "Enter a whole number."                                   |
| What the page refuses with `setCustomValidity`                                         | The page's own words from it                              |

A field's own words for a failure come first, as `data-error-value-missing="Enter your name."` on
the control or on its set's fieldset. Then come the words a page gives the form as `errorWords`, as
a page in another language gives them, then design-kit's. Each attribute is the failure's `validity`
name in kebab case after `data-error-`, such as `data-error-pattern-mismatch` or
`data-error-too-short`.

A field with a `pattern` gives words of its own, since a pattern cannot be put in words. Without
words of its own it asks for the format its hint shows.

**Where focus goes**

Once the errors are drawn, focus moves to the heading of [an error summary](#an-error-summary) where
the form has one and two fields or more are in error, else to the first field in error that can take
focus.

Fields are taken in the page's order, one tied to the form from outside with those inside, so one
that stands before the form comes first. A field tied to another form is that form's, wherever it
stands, and a refusal of the form around it passes it over.

In a set focus moves to the checked radio or the first control that can take focus, since the set's
fieldset takes none. It moves a frame after the call in a page without React. In React it moves a
frame after the render that draws the errors commits, even where the page set them after an await,
as a page that saves to the browser's storage first does. Focus a visitor moved after the refusal
was asked for stays where they put it.

A field is scrolled into view before focus lands on it: its legend or label, then its error, then
the control, or the label a choice stands in. Each takes the least scroll that shows it, so all
three are on the screen where it holds them, and nothing moves where they already are. A field that
already has focus, as after Enter pressed in it, is brought back the same way where its new error
pushed it off the screen.

The scroll stops short of the page's `scroll-padding`, so the label lands below [a pinned site
header](#a-pinned-site-header). A page with a sticky header of its own sets `scroll-padding-top`, as
it does for links within the page, or the label and error land under it.

**What is said**

One message is said. The errors themselves are not live, since a form that fails in several fields
at once would speak over itself.

Where focus moves to a summary, whose heading reads its own words, nothing is said. Where focus
moves to a field, or was already on it or on the summary, which a screen reader does not read again,
the first field's name and error are said, with how many fields need attention where more are wrong.
A field's name comes from its label, its legend or its `aria-label`. It leaves out any part the
label or legend hides from a screen reader, such as a required mark, and the words of a control
inside it, such as a select's options. A field that shows no error has its name and the count said.
Where focus was already on the summary and no field is marked, as for an error the page draws only
in the summary, the summary's own words are said, and for one with the class `dk-error-summary` its
heading's, which are the count unless the page wrote its own.

VoiceOver on iOS reads a field's error only as a hint, after a pause, which other speech cuts off
and which a visitor who turns hints off never hears, and focus moved by script may not land, so the
error is always said. A screen reader that reads the error as focus lands hears it twice, which
slows a visitor less than an error never heard.

A second refusal calls off one not yet landed, moves focus and speaks again, so a visitor who
submits again hears it again.

**A reset**

A reset that goes through after a refusal, with no passing submit or reset since, says "Form
cleared." on the status line, whoever drew the errors, since focus stays on the button and the
errors go out of hearing. A reset with no refusal standing says nothing. A reset that goes through
also calls off a refusal not yet landed, since it would say errors no longer shown.

Errors a page drew are its own to clear on a reset. Where the page calls the reset off, the errors
design-kit drew stay, and so does a stepper's own.

#### An error summary

An error summary lists what is wrong over a refused form's fields, with a link to each. Give a form
one where the first field and the submit button cannot both be seen on a phone's screen, or where a
field stands in a closed section. A short form needs none, since focus goes to the first field in
error and its error is beside it. Keep a required field out of a closed section, or open the section
while its field is in error, since a field alone in error there is not shown.

It is a danger [callout](#callouts) with the class `dk-error-summary`, first inside the form, with
an empty heading that takes focus from script and an empty list. It stands over the fields, so
[fields side by side](#fields-side-by-side) go in a `dk-fields` row under it, never on the form
itself. It stands inside the form it belongs to, so two forms on a page have one each. One outside
the form is passed over, and focus goes to the first field in error. Where a page attaches a part of
a form, the summary stands inside that part, and one outside it is passed over the same way. The
page writes it hidden:

<!-- example: errorSummary -->

```html
<form id="invite">
    <div class="dk-callout dk-callout-danger dk-error-summary" id="invite-errors" hidden="">
        <div class="dk-callout-body">
            <h2 class="dk-callout-title" tabindex="-1"></h2>
            <ul class="dk-stack dk-stack-pair" role="list"></ul>
        </div>
    </div>
    <div class="dk-field">
        <label class="dk-field-label" for="invite-name" id="invite-name-label">Name</label
        ><input class="dk-input" required="" id="invite-name" name="name" />
    </div>
    <div class="dk-field">
        <label class="dk-field-label" for="invite-email" id="invite-email-label"
            >Email address</label
        ><input class="dk-input" type="email" required="" id="invite-email" name="email" />
    </div>
    <div class="dk-actions">
        <button type="submit" class="dk-button">
            <span class="dk-button-label">Send the invitation</span>
        </button>
    </div>
</form>
```

```js
import { attachForm } from '@jasonsdevspace/design-kit/controls';

const form = document.querySelector('#invite');
attachForm(form, {
    status: document.querySelector('.screen-status'),
    summary: () => form.querySelector('.dk-error-summary'),
});
form.addEventListener('submit', (event) => {
    // Only a submit whose fields pass the browser's constraints reaches the page.
    event.preventDefault();
});
```

In React, `ErrorSummary` draws it from the second list `onInvalid` is handed:

```tsx
import { type FormEvent, useRef, useState } from 'react';

import {
    Button,
    ErrorSummary,
    InputField,
    type SummaryError,
    useFormRefusal,
} from '@jasonsdevspace/design-kit/react';

/** A form that invites a player, with a summary of its errors, drawn under a `StatusProvider`. */
export const InviteForm = () => {
    const summary = useRef<HTMLDivElement>(null);
    const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
    const [listed, setListed] = useState<readonly SummaryError[]>([]);
    const [form] = useFormRefusal<HTMLFormElement>({
        summary: () => summary.current,
        // Errors drawn in the fields, and every failure listed with the words its field shows.
        onInvalid: (failures, shown) => {
            setErrors(Object.fromEntries(failures.map(({ field, words }) => [field.id, words])));
            setListed(shown);
        },
    });
    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrors({});
        setListed([]);
    };
    return (
        <form ref={form} onSubmit={submit}>
            <ErrorSummary ref={summary} errors={listed} />
            <InputField id="name" label="Name" name="name" required error={errors['name']} />
            <InputField
                id="email"
                label="Email address"
                name="email"
                type="email"
                required
                error={errors['email']}
            />
            <div className="dk-actions">
                <Button type="submit">Send the invitation</Button>
            </div>
        </form>
    );
};
```

**`ErrorSummary` props**

| `ErrorSummary` | Default                        | What it does                                               |
| -------------- | ------------------------------ | ---------------------------------------------------------- |
| `errors`       | required                       | Every field in error, as `onInvalid` hands its second list |
| `title`        | how many fields need attention | The heading's words, after a hidden "Error:"               |
| `headingLevel` | `2`                            | 2 to 6, the heading's level                                |

Every other prop goes to the summary's `<div>`, `id`, `ref` and `className` included, except those
[a callout](#callouts) refuses.

Each error is a `SummaryError`: the `field`, as the element or its id, the `words` its field shows,
the field's `name`, and the `control` that fails, which is linked to where the field has no id. A
failure `onInvalid` hands has all four, and for a check of its own a page writes the first three.
Give each field an id, as every field component does, since an error whose field and control have
none is listed with no link.

**When it shows**

A summary shows from two fields in error up. With one in error focus goes to that field, as in a
form with no summary, since the field gives its label, its error and its control in one move. A
field alone in error inside a closed `<details>` cannot take focus, so the section stays closed,
focus stays where it is, and the field's name and error are said on the status line.

Focus goes to the summary's heading, which reads "Error: 3 fields need attention", and the status
line says nothing, so nothing is heard twice. Reading on reaches the list. Where the page writes
words of its own in the heading, or passes a `title`, they stay in place of the count. In markup the
page writes them before the first refusal, since once `attachForm` has written the count there it
takes the heading as its own and empties it. The page also writes the hidden "Error:" before its own
words, as `<span class="dk-visually-hidden">Error:</span>`, which `ErrorSummary` does itself.

**Its lines**

Each line is a field's name and its error, as "Name: Enter a value.", in the form's order, since
several fields can share the same error. The line links to the id of the field, or of a set's first
choice. `attachForm` gives no field an id, so a field with none is listed without a link.

Where `attachForm` draws the errors, the summary is design-kit's, and `attachForm` writes the lines
from the fields marked invalid, so a check of the page's own that draws its errors and calls
`refuse` is listed the same way. Each refusal, a submit that passes, one from a button marked
`formnovalidate`, a reset that goes through and a takedown replace or empty what the summary holds,
whoever wrote it, and only words the page wrote in its heading stay. Put a message about the whole
form, such as a server's answer that it was not sent, in a [callout](#callouts) of its own.

Where the page gives `onInvalid`, the page draws the summary, and design-kit only moves focus and
follows its links. The lines come from the second list, `onInvalid(failures, shown)`, which holds
every failure in the form's order with the words its field shows. The first list leaves out an
attached stepper that shows its own error, so a summary built from it would never list that stepper.
In the second its words are the stepper's own, without the "Error:" a screen reader alone is given.
In React the page empties `errors` with its other errors.

The lines stay as they are until the next submit, as each field's own error does, so nothing moves
while a visitor types.

A server can draw the summary filled and on show, and its lines are followed as the page loads.
Leave a count out of a heading a server writes, since its words stay. A line a server or a page
writes links to the field's id as it is, not percent-encoded.

**Following a line**

A line opens each closed `<details>` around its field, brings the field's label, its error and its
control into view clear of a pinned header, and moves focus to the control. In a set that is the
checked radio or the first control. The address does not change.

A click with Ctrl, Cmd, Shift or Alt held is left to the browser, and so is a line to a field hidden
by anything but a closed `<details>`.

**A summary with no `dk-error-summary`**

A summary a page draws without the class, as one written for an earlier release, works as it did. It
takes focus itself, so it needs a `tabindex` of -1, on a refusal the page calls, as `useFormRefusal`
does, and with one field in error too. Its links are the browser's to follow. `attachForm` never
fills it, and moves focus to the first field where it draws the errors itself.

#### Edge cases of a refused form

**A stepper in the form**

An attached stepper owns its error, so the form draws nothing on it and never marks it, except at
two times: where the page shows an error of its own in the stepper's field, and where the page
refuses the value with `setCustomValidity` and the stepper finds nothing else wrong with it. At any
other time, a stepper that fails shows its own error as the form refuses, for a blank or letters as
for a value past its range. It takes back its own words not yet said, on its own line, on a page's
and through a page's `say`, so the refusal is the one message said for a value typed past the range
and submitted at once, by Enter or a press on the button. An error the stepper said before that, as
focus left it, has been heard, and the refusal follows it. A form design-kit does not check, and a
stepper the check passes over, as one marked off, leave the stepper's own words said.

An attached stepper whose own error shows is left out of the failures, whatever its failure, since
the stepper owns that error, as in a form design-kit draws. So `onInvalid` can be handed an empty
list, where only such steppers fail, and the refusal still counts the stepper and names it. A page
does not take an empty list for a pass, nor read the first failure as present.

**Which fields are checked**

The check reads the whole form, even where a part of it is attached, and the fields tied to it from
outside by `form`, and leaves a field inside it that is tied to another form to that form. It passes
over a field marked off. In the number of fields said to need attention, a set counts once, however
many of its choices are marked invalid.

**A part of a form attached**

Where a part of a form is attached, the form around it takes `noValidate`. A form's own attach
checks it where a part of it was attached first, so its options are the ones the check takes. A
refusal the page calls looks only in the part it attached.

**A number off its step**

A number off its step is told the values it takes, as "Enter 2, or 2 plus a multiple of 5." or
"Enter a multiple of 5." They are counted from the browser's step base, its `min` where that parses,
else its `value` attribute where that parses, else 0.

The step and its base are written as their attributes write them, as a range failure's words write
its limit, and a `min` that does not parse is left out. Any step equal to 1 is read as "Enter a
whole number." where the step base is a whole number.

**A date or a time past its limit**

A dated field's limit is the wall time written, with no zone moving it, and "or later" or "or
earlier" after it. A date reads as "November 22, 2026", a time as "9:00 AM", a month as "November
2026" and a week as "the week of November 23, 2026", from its Monday. A date and time are joined by
"at".

The limit is written in the nearest `lang` around the field, past any shadow root it sits in, where
that language is English and in US English otherwise, since the words around it are English. It
keeps the Gregorian calendar and Latin digits the field takes, whatever calendar or digits the
language tag picks, so `lang="en-u-ca-buddhist"` still gives "November 22, 2026". It writes a year
to four digits as the field does, so a month in year 1 is "January 0001" and never reads as a day. A
limit past any date a script can hold is shown as written, and a fraction of a second is shown to
the limit's own digits.

A time whose limits both parse with its most before its least is a window overnight, and a time in
its gap takes "Enter a time between 10:00 PM and 6:00 AM the next day."

Safari and Firefox draw a month or week field as a text field, which has no limits to fail.

**What cannot take focus**

An error summary is passed over where it is hidden, inert, out of sight or not focusable as a field
is.

A field in error is passed over where it is disabled, inert, marked off, itself or by its set, or
out of sight.

Refused with fields in error that none can take focus in, as one out of sight, focus stays where it
is and the first field's name and error are said, with the count where more are wrong. Refused with
nothing wrong and no summary, focus stays too.

**A transition or another React root**

Errors set in a transition are refused inside the same `startTransition`, and errors drawn in
another React root are not waited for.

**How a field is scrolled to**

Where the screen cannot hold the label, the error and the control, as for a choice far down a long
set, the control that takes focus is on the screen, and its error too where the two fit. The control
stops short of the screen's edge by its focus ring.

A field wholly off the screen lands at the nearest edge of it, where the browser's own scroll for a
focus puts such a field in the middle of the screen, in Chrome, in Safari and in Firefox since 117.
Inside a dialog, a panel or an app frame the scroll moves that box first, and the page around it
where the box is itself out of view.

The scroll is a jump, on a page with `scroll-behavior: smooth` too. An error summary comes into view
the same way, its heading last, so the heading is on the screen where the whole list does not fit.
One without the class is scrolled to as the browser focuses it. Under jsdom, which has no
`scrollIntoView`, focus moves and nothing scrolls.

**Inside a frame**

A form the page attaches inside a frame of its own origin that it drives checks and refuses as it
does on the page, and focus moves to the summary or the field in error in the frame.

### Choice fields

A choice field asks a visitor to choose from a set under one label: one of its radios, or any number
of its checkboxes.

A page with one setting to turn on or off draws [a checkbox field](#a-checkbox-field), not a set of
one, which would name the setting twice, once in its legend and once on its box.

The first set here is radios, with a hint and an error, and the second is checkboxes in a row:

<!-- example: choiceField -->

```html
<fieldset
    class="dk-field dk-choice-field"
    id="rule"
    role="radiogroup"
    aria-describedby="rule-hint rule-error"
    aria-invalid="true"
>
    <legend class="dk-field-label">What the rule does</legend>
    <p class="dk-field-hint" id="rule-hint">A rule applies to every search</p>
    <p class="dk-field-error" id="rule-error">
        <span class="dk-visually-hidden">Error:</span>
        Choose what the rule does
    </p>
    <div class="dk-choices">
        <label class="dk-choice">
            <input type="radio" aria-describedby="rule-error" name="rule" value="pin" />
            <span class="dk-choice-words">
                Pin
                <span class="dk-choice-hint">to the top of the results</span>
            </span>
        </label>
        <label class="dk-choice">
            <input type="radio" aria-describedby="rule-error" name="rule" value="hide" />
            <span class="dk-choice-words">Hide</span>
        </label>
    </div>
</fieldset>
<fieldset class="dk-field dk-choice-field" id="facets">
    <legend class="dk-field-label">Show</legend>
    <div class="dk-choices dk-choices-row">
        <label class="dk-choice">
            <input type="checkbox" name="facets" checked="" value="brand" />
            <span class="dk-choice-words">Brand</span>
        </label>
        <label class="dk-choice">
            <input type="checkbox" name="facets" value="price" />
            <span class="dk-choice-words">Price</span>
        </label>
    </div>
</fieldset>
```

In React, `ChoiceField` draws the set from its `choices`:

```tsx
import { ChoiceField } from '@jasonsdevspace/design-kit/react';

export const RuleKind = ({ error }: { error?: string | undefined }) => (
    <ChoiceField
        label="What the rule does"
        name="rule"
        hint="A rule applies to every search"
        error={error}
        choices={[
            { value: 'pin', label: 'Pin', hint: 'to the top of the results' },
            { value: 'hide', label: 'Hide' },
        ]}
    />
);
```

Each choice takes `defaultChecked` to start chosen, or `checked` and `onChange` where the page holds
the value.

**`ChoiceField` props**

| `ChoiceField`         | Default      | What it does                                                                                       |
| --------------------- | ------------ | -------------------------------------------------------------------------------------------------- |
| `label`               | required     | Names the set, as its legend                                                                       |
| `name`                | required     | The controls' name, shared by every choice                                                         |
| `choices`             | required     | Each a `value`, a `label`, a `hint` and the control's own props, and a `figure` with `cards`       |
| `type`                | `'radio'`    | `'checkbox'` where any number of choices can be on                                                 |
| `row`                 | `false`      | Draws the choices in a row that wraps                                                              |
| `cards`               | `false`      | Draws the choices as [cards](#choices-as-cards), each `figure` under its `label`, never with `row` |
| `hint`, `error`, `id` | as a field's | The hint and the error describe the set, and the id is the fieldset's                              |
| `mark`, `markWords`   | as a field's | The mark in the legend, kept in its name since not every screen reader says a group is required    |
| `measure`             | as a field's | The named measure, on the fieldset                                                                 |

Every other prop goes to the `<fieldset>`, `ref` and `className` included, except `style`,
`children`, `aria-invalid` and `role`, which follows the set's `type`.

A choice's own props go to its control, `ref` among them, except `style`, `className` and
`aria-invalid`, and `type` and `name`, which the set gives. Its `value` tells the choices apart, and
`off` marks it [off](#a-choice-that-is-off), which TypeScript refuses beside `disabled`.

**The markup**

A set of radios or checkboxes is a `fieldset` with the field's class and `.dk-choice-field`, whose
legend is the field's label, then the hint and the error as a field has them, then the choices in
`.dk-choices`, one under the other, or `.dk-choices-row` for a row that wraps. Each choice is a
`label.dk-choice` holding a native radio or checkbox and its word in `span.dk-choice-words` right
after the control, with a gloss in `.dk-choice-hint` after the word, inside that span, which is read
as part of the choice's name.

**What a screen reader is told**

The hint and the error describe the set, through `aria-describedby` on the fieldset. A set of radios
carries `role="radiogroup"`, and `aria-invalid="true"` on the fieldset while an error is drawn,
since the keyboard enters a radio group at the chosen radio, wherever that is, and a radio takes no
invalid state of its own. Each radio is described by the error as well, since a screen reader that
lands on a radio may read nothing of its group. Checkboxes are each a stop of their own, so each
carries `aria-invalid="true"` instead, and is described by the error too.

The arrow keys move and check among radios, as the browser has them, and a choice a visitor can
never make uses `disabled` on its control. A choice a visitor cannot make for now is
[off](#a-choice-that-is-off) instead, so it keeps its stop and focus.

<details>
<summary>How a choice is drawn</summary>

A choice is the field's height, and a thumb's target on a phone and at every width in an app's
frame, on a page that ends in a tab bar and in a dialog inside or beside either or marked
`dk-dialog-app`. It takes the highlight under a pointer and after the keyboard, as the ring does, so
the whole word reads as one target with the ring on the control itself, and a tap leaves no choice
lit once it is done. A choice centers its control on its words. A choice that holds its words in
`.dk-choice-words`, as the components and the markup above write them, sets its box beside the first
line of its words instead: its control comes first, then its words, which keep the label's font
family and size, then anything a page adds after them, such as a mark. A page that writes a choice
by hand marks its words the same way to have its box set so. Words of one line sit in the middle of
the choice with the control beside them, and words that wrap run down from beside the control, which
stays in the middle of their first line whatever line height the words take. The control, the words
and anything after them stand on the first line's baseline, each a gap past the last however wide a
field stretches the choice, so a mark taller than a line keeps the words and the box on its line.

A word with no place to break, such as a column name from a spreadsheet, breaks inside the choice
where it reaches the choice's edge, in a row of choices or a column of them, without `:has()` too,
so the choice never reaches past its field. A frame that sizes the field by its content still makes
the choice as wide as its longest word, so a short word stays whole there, and a count a page adds
after the words keeps its own size, though a choice with a count or another piece after its words
may then break a short word there, as [the edge cases](#edge-cases-of-a-choice-field) have it.

The highlight reaches past the control by the choice's own padding, so the control stays in line
with the legend, into the room around the field, which a container that clips must leave. A gloss is
in the muted text at the caption size, and a choice whose control is disabled or off is in the muted
text with no highlight. Every control of an invalid set draws a thin line in the danger color around
it, and a dashed line in `CanvasText` in forced colors, each giving way to the ring. The theme
switch's choice is the same label of a radio and its word, drawn by rules of its own as a pill word
with the radio under it, as the Theme switch section says.

</details>

#### A choice that is off

A choice a visitor cannot make for now, such as a filter that would find nothing once another is
chosen, is off. Its control takes `aria-disabled="true"` in place of `disabled`, so it stays where
it is in the tab order and keeps focus if it had it, where a disabled control would drop focus to
the page. Say why it is off in a `.dk-choice-hint` gloss after its word, such as "None with Acme",
which is read as part of its name.

```html
<fieldset class="dk-field dk-choice-field" id="brand">
    <legend class="dk-field-label">Brand</legend>
    <div class="dk-choices">
        <label class="dk-choice">
            <input type="checkbox" name="brand" value="acme" />
            <span class="dk-choice-words">Acme</span>
        </label>
        <label class="dk-choice">
            <input type="checkbox" name="brand" value="bolt" aria-disabled="true" />
            <span class="dk-choice-words">
                Bolt
                <span class="dk-choice-hint">None with Acme</span>
            </span>
        </label>
    </div>
</fieldset>
```

The attribute does nothing by itself, so the page stops the press. It calls `preventDefault()` in a
`click` handler on the control, which keeps it as it was:

```js
for (const control of document.querySelectorAll('.dk-choice > input')) {
    control.addEventListener('click', (event) => {
        if (control.getAttribute('aria-disabled') === 'true') event.preventDefault();
    });
}
```

That one handler covers Space, a click on the words, a tap and the arrow keys on a radio, since
each sends the control a `click`. Undoing the press on `change` comes too late, after a screen
reader has said the new state and the form's value has changed.

A choice that is already checked when it goes off stays checked, and unlike a disabled one it still
goes with the form, so the page unchecks it as it turns it off.

In React a choice in `choices` takes `off`. It writes `aria-disabled="true"` on the control and
stops the press before React reads the box, so the box stays as it was and neither the choice's
`onClick` nor its `onChange` runs, whether the page holds `checked` or gives `defaultChecked`. A
guard of the page's own in `onClick` is not enough there, since React builds a box's or a radio's
`onChange` from the same `click`, while the box still shows the press. TypeScript refuses `off`
with `disabled`, since one keeps the choice in the tab order and the other takes it out:

```tsx
import { useState } from 'react';

import { ChoiceField } from '@jasonsdevspace/design-kit/react';

export const BrandFilter = () => {
    const [acme, setAcme] = useState(false);
    const [bolt, setBolt] = useState(false);
    const boltOff = acme;
    return (
        <ChoiceField
            label="Brand"
            name="brand"
            type="checkbox"
            choices={[
                {
                    value: 'acme',
                    label: 'Acme',
                    checked: acme,
                    onChange: (event) => {
                        setAcme(event.currentTarget.checked);
                        // Bolt goes off with Acme, so it is unchecked as it goes.
                        if (event.currentTarget.checked) setBolt(false);
                    },
                },
                {
                    value: 'bolt',
                    label: 'Bolt',
                    hint: boltOff ? 'None with Acme' : undefined,
                    checked: bolt,
                    off: boltOff,
                    onChange: (event) => {
                        setBolt(event.currentTarget.checked);
                    },
                },
            ]}
        />
    );
};
```

A press on a choice marked `off` sends its control a `click` that stops before React reads it. The
React `onClick` and `onChange` of the choice, the set, a form or any element around them never run
for it, and nor does a `click` listener the page adds in the bubble phase to the control, an element
around it or the document, as none runs for a disabled control. Only a React `onClickCapture` on an
element around the choice, such as the set or a form, and a listener that captures on the element
React renders into or above it, such as the document or the window, still hear it. A click on the
words first sends their label a `click` of its own, which bubbles to the set, the form and the
document as it does for a disabled choice. The choice's own handlers for keys or a pointer, such as
`onKeyDown` and `onMouseDown`, still run, so they check `off` themselves. While the choice is off,
`off` takes the place of the page's own `onClickCapture` and `aria-disabled` on it, and gives them
back once it is on.

An off choice is drawn as a disabled one is, its words in the muted color with no highlight under
a pointer and the plain pointer on its words and its box, and an off card takes no edge under a
pointer and is never drawn as chosen. Its box fades to half and draws a checked state in the muted
color, so it keeps no accent, while with keyboard focus the box is drawn whole, so its ring is
whole too. In forced colors its words are in `GrayText`, and its box, which forced colors draw in
the system's own colors, keeps its fade.

#### Choices as cards

A set of choices a visitor picks between by a figure, such as the stock left of each product, draws
its choices as cards with `.dk-choices-cards` beside `.dk-choices`.

<!-- example: choiceCards -->

```html
<fieldset class="dk-field dk-choice-field" id="product" role="radiogroup">
    <legend class="dk-field-label">Product</legend>
    <div class="dk-choices dk-choices-cards">
        <label class="dk-choice">
            <input type="radio" name="product" checked="" value="DEMO-1" />
            <span class="dk-choice-words">
                DEMO-1
                <span class="dk-visually-hidden">,</span>
                <span class="dk-choice-figure">5</span>
                <span class="dk-choice-hint">available of 5</span>
            </span>
        </label>
        <label class="dk-choice">
            <input type="radio" name="product" value="DEMO-2" />
            <span class="dk-choice-words">
                DEMO-2
                <span class="dk-visually-hidden">,</span>
                <span class="dk-choice-figure">1</span>
                <span class="dk-choice-hint">available of 3</span>
            </span>
        </label>
        <label class="dk-choice">
            <input type="radio" name="product" value="DEMO-3" />
            <span class="dk-choice-words">
                DEMO-3
                <span class="dk-visually-hidden">,</span>
                <span class="dk-choice-figure">12</span>
                <span class="dk-choice-hint">available of 20</span>
            </span>
        </label>
    </div>
</fieldset>
```

In React, `ChoiceField` draws them with `cards`, each choice's figure given as its `figure`.

The cards stand in columns that wrap, as many as fit at a tile's least width, which is one on a
phone held upright. Each card is the choice's own `label.dk-choice`, holding its title, then a
figure in `span.dk-choice-figure`, then its hint in `.dk-choice-hint`, one under another inside
`span.dk-choice-words`, in the order they are read. A hidden comma after the title keeps the title
and the figure apart when read, and none comes between the figure and the hint, which read as one
phrase, so the first card above is read as "DEMO-1, 5 available of 5". The figure is in the mono
face with figures of one width, so figures line up from card to card.

A press anywhere on a card chooses it, and the arrow keys move among the cards as among any radios.
The chosen card stands on the highlight with an edge twice as thick in the accent beside its filled
dot, and the ring goes around the card in place of the control's. Under a pointer a card's edge
turns to the text color and its ground stays clear, so only the chosen card is lit.

Checkboxes take the same cards, with no `role="radiogroup"` on their fieldset. The group's hint and
error, and a choice that is off, work as in any set of choices.

A plain list of choices fits better for choices of a word or two with no figure to compare, for more
choices than fit on a phone's screen as cards, and for choices in a narrow column. Cards and a plain
list both hold a value a form keeps. Where picking goes somewhere or does something at once, with no
value held, [a list of options](#a-list-of-options) fits instead.

#### Edge cases of a choice field

**A count, an icon or a mark after the words**

A choice that holds a count, an icon or anything else after its words is left out of a field's
promise to keep a short word whole where a frame sizes the field by its content. Its words may break
a short word in such a frame, while a long code still fits, so a page that draws one there gives the
frame a width.

A mark a page draws as the choice's own `::after` stands after the words too, but design-kit cannot
see it to have the words give way, so a word too long for the choice runs past it by the mark's
width, and a page whose words may hold one writes the mark as an element after the words.

**A page's own style on a choice**

In a choice that holds its words in `.dk-choice-words`, the box and the line it is set by take the
label's type, so words given a font size of their own move the box off their line. Such a choice's
`::before` is design-kit's, where it draws a space of no width that holds the box on the words'
first line, so a page sets no content there, and its display is design-kit's too, so a page sets
none of its own on it.

**A choice written without `dk-choice-words`**

A choice written without `.dk-choice-words` keeps the box in the middle of everything it holds, and
holds its words in the span right after its control.

### A checkbox field

<!-- example: checkboxField -->

```html
<div class="dk-field">
    <div class="dk-choices">
        <label class="dk-choice" for="sold-out" id="sold-out-label">
            <input type="checkbox" id="sold-out" aria-describedby="sold-out-hint" name="sold-out" />
            <span class="dk-choice-words">Hide sold-out items</span>
        </label>
    </div>
    <p class="dk-field-hint" id="sold-out-hint">They show again once restocked</p>
</div>
<p class="dk-field-intro"><a href="/terms">Read the terms</a> before you agree to them.</p>
<div class="dk-field">
    <p class="dk-field-error" id="terms-error">
        <span class="dk-visually-hidden">Error:</span>
        Select if you agree to the terms.
    </p>
    <div class="dk-choices">
        <label class="dk-choice" for="terms" id="terms-label">
            <input
                required=""
                type="checkbox"
                id="terms"
                aria-describedby="terms-error"
                aria-invalid="true"
                name="terms"
            />
            <span class="dk-choice-words">I agree to the terms</span>
        </label>
    </div>
</div>
```

One setting a visitor turns on or off is a lone checkbox with its label and hint and no group around
it: a `.dk-field` holding the box's `label.dk-choice` in a `div.dk-choices`, the list a set of
choices holds its labels in, so every choice design-kit draws sits in one and takes one set of
rules. The list is a plain `div`, which adds nothing to the accessible tree. A label written
straight in the field, as design-kit wrote it before, still draws as it did, its hint under its
words and a long code inside the field, though a short word may break where a frame sizes the field
by its content, and design-kit keeps drawing it so through 0.9.x. The label wraps the box and points
at it with `for`, so the box and its words are one target and the words are the box's name. The
error sits before the list, above the box, and the hint after it, under the words, and both describe
the box through its `aria-describedby`, the hint before the error, so a screen reader reads both on
the box. The box carries `aria-invalid="true"` while an error is drawn, and `aria-required="true"`
where the field is marked required. A form's refusal counts a checkbox field as its own field
wherever it stands, either shape of it, so a page's own section of settings in a `fieldset` never
takes its boxes for one set, and each box's error goes above that box alone.

A required box is for a visitor's consent, such as agreeing to terms, since a setting has a default
rather than a choice the visitor must make. What a consent box asks the visitor to agree to is
linked from running text just before its field, so the link is read and reached by the keyboard just
before the box. A link in the label would take the tap meant for the box, and a link in the hint
would be read as part of the box's description, with no sign that it is a link. The line is a
`p.dk-field-intro`, which takes a plain form's step above it as a field does, or the flow's step in
a page, a band, a stack, a panel, an app's body or a dialog, and stands the short step above its
field, so it reads as leading into the box. A paragraph with no class keeps the flow's step. The
box's error names what to agree to, such as "Select if you agree to the terms.", rather than where
it sits, since a word such as "above" holds only for a reader who sees the page as it is laid out. A
refused submit moves focus to the box, past the line, and the link is the stop just before it. A box
a visitor can never change uses `disabled` on its control. A box a visitor cannot change for now is
off, with `aria-disabled="true"` and its press stopped in a `click` handler, or `off` in React, as
[a choice that is off](#a-choice-that-is-off) has them, with the reason in the field's hint. A
checkbox has no read-only state, so `CheckboxField` with `readOnly` draws its state in words, "On"
or "Off" unless given others, as a value a visitor reads, as a read-only select does, with a hidden
field carrying the box's value while it is checked, so the form sends what the box would. A
read-only box is never refused, since no one could change it, so it takes no `required` and says
nothing of being required.

<details>
<summary>How a checkbox field is drawn</summary>

The box sits at the field's edge, in line with the labels and controls above it, and its label hugs
its words, so its highlight under a pointer and after the keyboard never reads as a row of a list.
Its words are in the choice's look, as a box in a set is. The hint starts under the words, past the
box and the gap, so it reads as a note on the setting, while the error stays in line with the box.
The label is the field's height, and a thumb's target wherever a choice is one: on a phone, and at
every width in an app's frame, on a page that ends in a tab bar and in a dialog inside or beside
either or marked `dk-dialog-app`. In a row of fields it takes a line of its own, so its hint never
pushes the box out of line with the controls beside it. A box that is off is in the muted text, and
in `GrayText` in forced colors.

</details>

**`CheckboxField` props**

| `CheckboxField`                     | Default      | What it does                                                                                                                  |
| ----------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `label`                             | required     | Names the box, as the words beside it                                                                                         |
| `hint`, `error`, `id`               | as a field's | The hint and the error describe the box, and the id is the box's                                                              |
| `mark`, `markWords`                 | as a field's | The mark in the label, hidden from a screen reader where it says required                                                     |
| `measure`                           | as a field's | The named measure, on the field's frame                                                                                       |
| `readOnly`                          | `false`      | Draws the state in words as a value, never refused, and a hidden field when on                                                |
| `onWords`, `offWords`               | `On`, `Off`  | The words a read-only field shows for each state                                                                              |
| `name`, `checked`, `defaultChecked` | none         | The box's own, and with `readOnly` the hidden field's                                                                         |
| `off`                               | `false`      | Off for now, kept in the tab order while a press changes nothing, never with `disabled` or `readOnly`                         |
| `disabled`                          | `false`      | The box's own, for a box a visitor can never change, and with `readOnly` the value's and the hidden field's, never with `off` |
| `value`                             | `'on'`       | What the form sends while the box is checked, from the hidden field with `readOnly`                                           |

Every other prop goes to the box, `ref` and `className` included, except `style`, `type` and
`aria-invalid`. With `readOnly`, every other prop goes to the value drawn, its `ref` among them,
which holds that textarea, and `name`, `value`, `checked` and `defaultChecked` go to the hidden
field. An `aria-describedby` of the page's own is listed after the hint and the error.

### A list of options

<!-- example: rowsOptions -->

```html
<ul class="dk-rows dk-rows-options" role="list" aria-label="Categories">
    <li>
        <a class="dk-row" href="./books/">
            <span class="dk-row-text"><span class="dk-row-title">Books</span></span>
            <span class="dk-visually-hidden">,</span>
            <span class="dk-row-figure">
                1,204
                <span class="dk-visually-hidden">results</span>
            </span>
        </a>
    </li>
</ul>
<ul class="dk-rows dk-rows-options" role="list" aria-label="Rules that apply">
    <li>
        <button type="button" class="dk-row">
            <span class="dk-row-text">
                <span class="dk-row-title">Boost new books</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">Raises books from this year by two</span>
            </span>
        </button>
    </li>
</ul>
```

A list of choices that each act at once, a category to go to or a rule to open, is a list of rows
with `.dk-rows-options` beside `.dk-rows`. Each row is a link row that goes somewhere, or a
`button.dk-row` that opens something, drawn in the accent at the small size with no rule between
rows. A count goes at the row's end in `.dk-row-figure`, in the muted color, and a summary under the
title in `.dk-row-detail`. The title is underlined under a pointer and after the keyboard, so an
option reads as a link however it is reached. A row is named by its words with the title first, with
the hidden commas and units the [Rows](#rows) section writes, so the link above is read as "Books,
1,204 results" and the button as "Boost new books, Raises books from this year by two". Each list is
named, here by its `aria-label`, so a screen reader tells one list from another.

A list of options fits where picking goes somewhere or does something at once, with no value held
to submit and nothing to undo but going back. A [radio group](#choice-fields) fits a value a form
keeps, and [choices as cards](#choices-as-cards) fit a value where a figure decides it. A lone
option, such as a way up above a list, is a list of one row.

<details>
<summary>How a list of options is drawn</summary>

A row keeps the rows' target height at every width, its ring inside it, and its reach past the
column in a container that pads its content. A figure stands at the row's end on the title's first
line, so a long title wraps with the figure still beside where it starts. On a screen narrower than
18 times the visitor's text size, as at a large text size on a phone, every figure in the list moves
to a line of its own under its words, at the row's end and with no gap, so it reads as its own
row's. In forced colors a button row takes `LinkText`, as the link rows beside it do. A row that is
[off](#a-row-that-is-off), a link or a button, is in the muted color and its title is drawn lighter,
at the normal weight, so it differs from a live option in the accent by more than its hue, and in
forced colors it takes `GrayText`.

</details>

### Stepper

A stepper is a field for a small whole number, such as a bid from nothing to ten, that is quicker to
step than to type on a phone: a number field with a button to lower the value before it and one to
raise it after. It is a design-kit field, so its label, hint and error work as every field's do,
around a native `input type="number"` that says its value to a screen reader. Without script it is
that number field alone, its buttons hidden.

<!-- example: stepper -->

```html
<div class="dk-field dk-stepper-inline">
    <label class="dk-field-label" for="players" id="players-label">Players</label>
    <p class="dk-field-error dk-stepper-range" id="players-range" hidden="">
        <span class="dk-visually-hidden">Error:</span>
        Enter a whole number from 2 to 8.
    </p>
    <div class="dk-stepper dk-stepper-tall" role="group" aria-labelledby="players-label">
        <button type="button" class="dk-button dk-stepper-down" aria-controls="players" hidden="">
            <span aria-hidden="true">−</span>
            <span class="dk-visually-hidden">Lower the number of players</span>
        </button>
        <input
            class="dk-input dk-stepper-value"
            type="number"
            inputmode="numeric"
            min="2"
            max="8"
            step="1"
            required=""
            id="players"
            value="4"
        />
        <button type="button" class="dk-button dk-stepper-up" aria-controls="players" hidden="">
            <span aria-hidden="true">+</span>
            <span class="dk-visually-hidden">Raise the number of players</span>
        </button>
        <span class="dk-visually-hidden dk-stepper-limits" id="players-limits"></span>
        <span
            class="dk-visually-hidden dk-stepper-status"
            role="log"
            aria-relevant="additions"
        ></span>
    </div>
</div>
```

```js
import { attachStepper } from '@jasonsdevspace/design-kit/controls';

attachStepper(document.querySelector('.dk-stepper'));
```

In React, `StepperField` draws the same markup, and an effect of the page's own attaches it. This
one says its presses on the page's shared line:

```tsx
import { useEffect, useRef } from 'react';

import { attachStepper } from '@jasonsdevspace/design-kit/controls';
import { StepperField, useStatus } from '@jasonsdevspace/design-kit/react';

/** Drawn under a `StatusProvider`. */
export const Seats = () => {
    const say = useStatus();
    const box = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const stepper = box.current?.querySelector<HTMLElement>('.dk-stepper');
        return stepper ? attachStepper(stepper, { say }) : undefined;
    }, [say]);
    return (
        <div ref={box}>
            <StepperField id="seats" label="Seats" min={2} max={8} />
        </div>
    );
};
```

**`StepperField` props**

| `StepperField`        | Default                                         | What it does                                                                                                                                                                                                                    |
| --------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`               | required                                        | Names the field                                                                                                                                                                                                                 |
| `min`, `max`          | required                                        | The least and the greatest value                                                                                                                                                                                                |
| `step`                | `1`                                             | What a press adds or takes away                                                                                                                                                                                                 |
| `subject`             | the label, where it is words                    | The words after Lower and Raise in the buttons' names, needed where the label is more than words                                                                                                                                |
| `rangeError`          | a sentence giving the limits and any step but 1 | What a value the field refuses is told, shown for a blank required field and for letters as well as a value past the limits or between steps, so it is written as an instruction, such as `'Enter a whole number from 2 to 8.'` |
| `inline`              | `false`                                         | Puts the label to the left, on one line with the stepper                                                                                                                                                                        |
| `tall`                | `false`                                         | Draws the buttons and the value at `--dk-target-large`                                                                                                                                                                          |
| `hint`, `error`, `id` | none                                            | As for every field                                                                                                                                                                                                              |
| `mark`, `markWords`   | as a field's                                    | As for every field                                                                                                                                                                                                              |
| `measure`             | none                                            | As for every field. The stepper inside keeps its own width.                                                                                                                                                                     |

A value that needs more than two figures, such as a score in the hundreds, takes
`--dk-stepper-digits` in the page's sheet, so the value is never cut.

**`attachStepper` options**

| Option   | Default                | What it does                                                                                                  |
| -------- | ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| `status` | the stepper's own line | A status line of the page's own to say each press on                                                          |
| `say`    | none                   | A function that says each press, as React's `useStatus` returns, and the one used where `status` is given too |
| `words`  | none                   | A function of the value that returns words of the page's own, said after the value in one message             |
| `signal` | none                   | An `AbortSignal` that takes the stepper down when it aborts                                                   |

```js
import { attachStepper } from '@jasonsdevspace/design-kit/controls';

attachStepper(document.querySelector('.dk-stepper'), {
    status: document.querySelector('#page-status'),
    words: (players) => `${players} seats at the table.`,
});
```

With `words`, such as how many tricks are still to enter, one message says the value and the page's
words, "2, the most. Every trick is in.", rather than two lines changing at once, which can drop
one.

**Attaching**

`attachStepper(element, options)` takes the stepper or its field, attaches each stepper once
whichever it is given, and shows the buttons. It returns the function that takes the stepper down
again, as its `signal` does. Options given when it is attached again take the place of the last, by
the rule [Taking a control down](#taking-a-control-down) sets for whose options apply.

**What a press does**

A press steps the value by the step, and one that changes it fires the `input` and `change` events a
typed value fires. The field still takes a typed value. A button that would pass the least or the
greatest value is off, by `aria-disabled` so focus stays on it, as both are on a field that is
disabled or read only, and a press of an off button does nothing. The buttons' `aria-disabled` is
the stepper's to set.

A status line out of sight says the value a press sets, since focus stays on the button. It also
says that the value is the least or the most where a press lands on a limit, as "8, the most", or on
the last value a step reaches short of the greatest, so a press that does nothing next is expected.

**What a screen reader is told**

The buttons are named for what they do and to which field, "Lower the number of players" and "Raise
the number of players". The box is a group named by the label, with `role="group"` and
`aria-labelledby` naming the label's id, so the place focus may land has a name.

Most screen readers do not say a number field's limits, so once attached the field is described by
its range in words, such as "From 2 to 8.", or "Only 3." where the least and the greatest are one
value. The words come after any description the page gives the field, from a span out of sight with
`dk-stepper-limits`, which the attach function fills and follows as the limits change. Leave the
range out of the hint, which would read it twice. While the stepper's error shows, the error, which
names the range, describes the field in its place.

**A wrong value**

A stepper is wrong exactly where the browser's constraints say its field is, so its error and its
form's refusal agree. A value outside the limits, between steps, such as 2.5 with a step of 1, or
that is no number, or none at all in a field that is `required`, shows the stepper's own error once
the value is changed, or as a form design-kit checks refuses it. The error waits hidden in the
markup, and is cleared as soon as the value is right again, even while it is still being typed.

The status line says the error after the field's name, as a refused form names a field, such as
"Bid: Error: Enter a whole number from 0 to 10.", since focus has moved on by then. The name is the
label's words without any part the label hides from a screen reader, so a required mark is left out.
A press says the value alone.

The error's words are the markup's, which `rangeError` sets on `StepperField`, never `data-error-*`
or a form's `errorWords`. Those reach an attached stepper only at the two times its form draws on
it, as [the edge cases](#edge-cases-of-a-stepper) say. The markup's words are shown for a blank
required field and for letters too, so write them as an instruction. They need not name the field,
which the status line names before them.

A blank in a field that is not required passes, shows no error, and its form saves, so a stepper
whose blank has no meaning takes `required`, as the example here does. The `required` attribute is
what makes a blank wrong, not the mark in the label, which only says the field is required.

**Refusing a press**

Before a press changes the value, its field fires `dk-step`, with a `detail` of the `value` the
press would step to as the event fires, as the field's string, and `raise`, true for the raise
button. A page that calls `preventDefault()` on it refuses the press: the value stays, no `input` or
`change` fires, nothing is said and the buttons are marked for the value that stands. A refused
press is silent, so the page says why in the same listener, on its own line or through the `say` it
gives the stepper.

```js
// `othersBid` and `tricks` are the page's own, what the other players bid and how many tricks the
// round holds.
import { attachStatus } from '@jasonsdevspace/design-kit/controls';

const say = attachStatus(document.querySelector('#page-status'));
document.querySelector('#bid').addEventListener('dk-step', (event) => {
    if (Number(event.detail.value) + othersBid === tricks) {
        event.preventDefault();
        say('The bids may not add up to the tricks.');
    }
});
```

React's `onBeforeInput` and the field's props do not hear `dk-step`, so a React page listens through
a ref:

```tsx
import { type RefObject, useEffect, useRef } from 'react';

import { attachStepper } from '@jasonsdevspace/design-kit/controls';
import { StepperField, useStatus } from '@jasonsdevspace/design-kit/react';

/** Drawn under a `StatusProvider`. The page sets `saving` to true while a save is under way. */
export const Bid = ({ saving }: { readonly saving: RefObject<boolean> }) => {
    const say = useStatus();
    const field = useRef<HTMLInputElement>(null);
    useEffect(() => {
        const stop = new AbortController();
        field.current?.addEventListener(
            'dk-step',
            (event) => {
                if (saving.current) {
                    event.preventDefault();
                    say('Wait for the save to finish.');
                }
            },
            { signal: stop.signal }
        );
        return () => {
            stop.abort();
        };
    }, [say, saving]);
    useEffect(() => (field.current ? attachStepper(field.current, { say }) : undefined), [say]);
    return <StepperField ref={field} id="bid" label="Bid" min={0} max={10} />;
};
```

A listener that refuses presses for a while, as while a save is under way, leaves the field enabled
while focus is in it, since a focused field that is disabled drops focus in Chromium and Firefox,
and a disabled field leaves the tab order and the form's data. A disabled `fieldset` around the
stepper is not a way to refuse, since it drops a focused button's focus and the stepper does not
hear it.

The event bubbles and is not composed. `StepperStep` types the detail, and the event is named in
`HTMLElementEventMap`, so a listener on the field needs no cast. [Decision record
0051](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0051-a-stepper-asks-its-page-before-a-press-by-an-event-of-the-kits-own-name.md)
gives why the event has design-kit's own name.

<details>
<summary>How a stepper is drawn</summary>

A stepper takes its height from the rules a field and a button take theirs from. On a page wider
than 48rem, in a panel and in a dialog there too, its buttons and its value are `--dk-field-height`
tall, 36 pixels. At 48rem wide or less, in an app's frame, on a page that ends in a tab bar and in a
dialog on either, they are `--dk-target` tall, 44 pixels. Either way a stepper stands level with a
field or a button beside it, and its buttons are `--dk-target` wide, so a press keeps the target's
width where the stepper is a field's height. In a tall stepper the buttons are `--dk-target-large`
both ways and the value as tall, at every width. [Decision record
0026](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0026-a-stepper-is-as-tall-as-a-field-wherever-it-stands.md)
gives why. Where a large text size leaves the stepper less room than its buttons take, on a phone,
the buttons grow narrower, never under the target at the usual text size, and keep their height, so
the stepper fits its field, in an app's dock too. How wide its field stands in a row is under [a
stepper in a row](#a-stepper-in-a-row). The value is in the mono face with figures of one width,
centered, with room for two figures unless `--dk-stepper-digits` says more, and for the spacing
between letters WCAG asks a page to allow, so the field does not change width as the value changes
and no figure is cut off, and in a tall stepper it is at the heading size. Its height, edge
included, is its buttons', so it stands level with them. With its label to the left the label takes
the room the stepper leaves and wraps within it, and the stepper moves under the label where a large
text size leaves no room for both. Its errors sit on lines above it, as every field's do, and its
hint on a line below, which only the inline stepper does. In a stepper with its label above, the
hint sits under the label and over the errors, as in any field. The number field's own spin buttons
are taken away, since the stepper's buttons stand in for them and they would keep their room even
out of sight.

</details>

#### A stepper in a row

A stepper's field with its label above is never narrower than the stepper at the least width its
buttons narrow to, in a browser with `:has()`, wherever the page's row leaves its items their own
least width, so beside a text field the field keeps its stepper and the row's other fields take the
room left. The stepper alone sets that width, so a long word, a picture or words that never wrap in
its label, hint or error leave the field as wide as its stepper. A row whose items or tracks have no
least width, such as `min-width: 0` or `minmax(0, 1fr)`, can still squeeze the field below its
stepper, which is the row's choice. A stepper's field with its label to the left keeps that least
width in such a row too, in every browser, its stepper moving under the label where the row leaves
no room for both. In a page's own row that cannot wrap, the stepper's field keeps its least width
and the fields beside it take what is left, which at a large text size can be too little for a word
in their labels.

Set beside other fields in a `dk-fields` row, as [fields side by side](#fields-side-by-side) shows,
the stepper's field starts from the row's length, wider than a stepper of two figures, and a field
with no room left beside it moves to a line of its own. A row with a stepper wider than 10rem sets
`--dk-fields-least` to hold it at its full size: 10.5rem for a stepper of three figures, by
`--dk-stepper-digits`, 12rem for a tall stepper and 13.25rem for a tall one of three figures. Left
at 10rem, such a stepper keeps its field as wide as itself in a browser with `:has()`, a tall one
with its buttons narrowed toward the target but never under it, and the pair stacks on a screen
where the two do not fit. A page that wants two fields side by side on a screen 360 pixels wide sets
the length to 9.75rem, still as wide as a stepper of two figures.

#### Edge cases of a stepper

**Values and limits**

`StepperField` asks a phone for its full keyboard where the least value is below nothing, since the
numeric one has no minus. Markup written by hand leaves out `inputmode="numeric"` there.

Each press reads the value again first, so a value a script or a form's reset set is followed. The
buttons' `aria-disabled` changes after the page's own `input` and `change` listeners. A value the
page takes after the press's events, as one a timer sets, is not said, and the buttons follow it by
the next press or focus, so a page that takes a value later says it itself as it takes it.

**The status line and the page's words**

The stepper's line is emptied once the value is typed over, its form is reset or the stepper is
taken down, and a message still waiting then, on whichever line, is not said. On a page's own
`status` line, a message leaves as every message there does, and the stepper clears at those times
only what it said there, so the page's own words stay. Words said through `say` leave when the
line's time for them is up, since the stepper cannot take them back from a function.

`words` is read as the message is put on the line, a moment after the press, so the page's own state
has caught up with it. It is not asked for a press that says nothing.

**A press the page puts back**

Besides canceling `dk-step`, a page can refuse a press by putting the value back, as a React field
refusing a change while a save is under way does. That press is not said, and as its events end the
buttons follow the value kept. It is judged then, by the number the field holds, so "9" put back for
"09" is the same value. A page that puts a press back says why there too, where it refuses.

In React, a change handler that sets no state and a layout effect both put the value back in time. A
page that puts it back later, in `useEffect` or after a save fails, says so itself, since the
stepper has already said the value.

The words of an earlier press the page took are still said, once, and a reason the page gives
through the same `say` before they are put in takes their place, while on the page's `status` line
both are heard. An error that showed before the press, or that a change was waiting to show, stays
only while the value kept is still wrong, and one still waiting is then drawn and said. Letters
typed into a blank field and put back to blank show none, unless the field is required and their
error already showed, as after Tab.

**A press refused by `dk-step`**

When a press is refused, the words of an earlier press the page took that still wait are said,
naming the value as that earlier press's events ended, unless the page says words of its own through
the same `say`, which take their place, as newer words on a `say` always do. A refused press leaves
the value as it was, so an error a change was waiting to show, or one for letters typed into a blank
field, is shown and said before the page is asked, and a reason the page says through the same `say`
as it refuses takes its place.

A listener that disables the field, sets a value of its own, changes the step or the limits so the
press would land elsewhere, or takes the stepper down stops the press too. A press of an off button,
one that would change nothing, or one on a field whose step is `any` fires no `dk-step`.

Only the buttons fire it, and the field's own keys fire none. A value stepped by them is the
browser's, whose own `beforeinput` Firefox does not let a page cancel, so a page refuses a key step
by putting the value back, as it refuses a typed value.

**When an error is shown**

Letters typed into a blank field leave its value blank and fire no `change`, so the stepper shows
its error for them and says it as focus leaves the field, while a blank that focus only passes
through stays quiet until it is changed. Focus leaving by the keyboard shows an error at once. Focus
that stays on the value, as when the window is switched, reports nothing.

A press anywhere in the page holds the error of a change or of letters back until the press ends,
however long it is held, so the error drawn above never moves a control from under the pointer. The
click lands on the stepper's own buttons as on a Save button below it, one tied to the form from
outside it, or a button beside a stepper in no form, and so does the submit it makes.

A press of the stepper's own button that has a value to step to, after 99, after letters or after a
required value is cleared, steps to it on that press, with no error drawn, and says the new value
alone, such as "10, the most". A press that has none, as one for more after 99, shows the error and
says it as the press ends.

A press dragged off the button, or one on the field's hint or label, shows the error and says it
once as the press ends, except that letters typed into a blank field are not reported where a press
on the label gives focus back. A press that turns into a drag shows it as the drag starts. A submit
the form refuses shows the error and says one message.

A value drawn outside the limits or between steps shows the error as the stepper is attached, and
again when a form's reset brings it back, with nothing said, so a page that draws that state writes
no code of its own for it. A field drawn blank shows none, and a required one none until it is
changed, so a stepper attached again, as on a remount, shows the error for a value past its limits
but not for a field left blank. An error that shows follows `required` and `step` as a script
changes them, as it does its limits.

A field that is disabled or read only shows no error for letters or for a value drawn wrong, since
no one can put it right.

**Beside the page's errors and a form's**

The attach function adds and takes away only its own error, so an error or a hint the page draws
keeps its place. Where the page draws its own error in the field, the page's error is the one shown
as the page loads, and letters show none beside it. A value typed past the range there shows both,
the page's until the page clears it. A page that draws the field again, as React does when the
page's own error comes or goes, rewrites the field's description and its invalid mark, and the
attach function puts its shown error back in both at once.

An attached stepper owns its error for every failure it holds, at a submit and a reset as at a
change, so a required one drawn blank and submitted untouched shows its own error, and its form
draws no error on it, never marks it, and in React hands `onInvalid` nothing for it. The form draws
on it, or hands the failure to a page that draws its own errors, at two times: where the page shows
an error of its own in the field, and where the page refuses the value with `setCustomValidity` and
the stepper finds nothing else wrong with it. A stepper that fails the page's refusal and its range
at once shows its range error alone, with the page's words at the next submit once the value is in
range, since one error shows at a time and a value the field cannot hold comes first.

As its error clears, a stepper in a form design-kit checks is marked `aria-invalid="false"`, as
every field not in error is there, and one outside such a form loses the mark. A stepper taken down
once its field has left the page has every form design-kit checks that held the field let go of it
and takes its mark away, so a stepper drawn again and again in one form leaves no field held, while
a field still in the page keeps its mark until its form is let go.

**Focus as a stepper is taken down**

A stepper taken down while one of its buttons has focus hands focus to the value where the value is
read only and enabled, and otherwise, or where the value refuses focus, to the box, so a keyboard
user keeps their place and an editable value does not open a phone's keyboard. Where the box refuses
focus too, focus goes on to the app frame's body or the page's main content, as it does from a
toast, a dialog or a panel. A stepper taken down and attached again as focus leaves it, as a page
that checks a field on leaving and draws it again does, keeps its buttons.

Where the box has no tabindex, design-kit gives it one of -1 as focus goes to it, and leaves it
there, so a script can focus the box while the tab order passes it by. Where the box refuses focus,
that tabindex goes again at once. A tabindex the page gave the box is kept, and the box draws the
focus ring where the browser shows focus.

**Inside a frame**

A stepper the page attaches inside a frame of its own origin that it drives, other than one held
inside a frame of another origin, as [Where focus can be](#where-focus-can-be) has it, reads focus
there as it does on the page. A button that has focus as its value turns read only stays until focus
leaves it, and a takedown hands focus to the value or the box in the frame, and where both refuse
it, to the frame's own app frame body or main content.

### Slider

A setting with a range, such as a picture's quality or a volume, is a slider: `dk-slider` on the
native range input. Its value in words is a `dk-slider-words` output, on a line of its own straight
above the track. The same words are the input's `aria-valuetext`, so a screen reader says them at
each step in place of a bare number. The words stay outside the label, so the slider's name stays
the same at every step.

<!-- example: slider -->

```html
<div class="dk-field">
    <label class="dk-field-label" for="quality" id="quality-label">Picture quality</label>
    <p class="dk-field-hint" id="quality-hint">
        A lower quality keeps the picture moving on a slow network.
    </p>
    <output class="dk-slider-words" for="quality" id="quality-words" aria-live="off">High</output>
    <input
        class="dk-slider"
        min="1"
        max="4"
        id="quality"
        aria-describedby="quality-hint"
        type="range"
        aria-valuetext="High"
        value="3"
    />
</div>
```

```js
// `applyQuality` is the page's own function, which applies a picture's quality.
const slider = document.querySelector('#quality');
const output = document.querySelector('#quality-words');
const words = ['Low', 'Medium', 'High', 'Best'];
const show = () => {
    const said = words[slider.valueAsNumber - 1];
    output.value = said;
    slider.setAttribute('aria-valuetext', said);
};
show();
slider.addEventListener('input', show);
slider.form?.addEventListener('reset', () => setTimeout(show));
addEventListener('pageshow', show);
slider.addEventListener('change', () => applyQuality(slider.valueAsNumber));
```

The markup carries the starting words in the output and in `aria-valuetext`, so a page whose script
has not run still says them. The page writes both from the value in one function. It runs as the
script loads, for a value the browser put back on a reload, and on `input`. It runs on `pageshow`
too, for a page restored from the back and forward cache, and a moment after the form's `reset`,
since the value goes back only after that event. The page applies the setting on `change`, which
comes once a drag lets go and at each press of a key, so a drag does not apply every step it passes.

Keep each step's words to one line at 320px and twice the text size, since words that wrap to a
second line push the track down as the visitor drags. The example's words fit, and a 33-character
step such as "Best, 1080p at 60 frames a second" does not.

The words are an `output` with `aria-live="off"`, as React Aria's slider writes them. An `output`
is a live region of its own, so without `aria-live="off"` a screen reader would read each change
twice, once from `aria-valuetext` and once from the words.

In React, `SliderField` draws the same markup and writes the words into both from its `words`.
`onCommit` comes from the native `change` event, where `onChange` comes at every step:

```tsx
import { useState } from 'react';

import { SliderField } from '@jasonsdevspace/design-kit/react';

const WORDS = ['Low', 'Medium', 'High', 'Best'];

/** A picture's quality, applied once the visitor lets go. */
export const Quality = ({ apply }: { readonly apply: (quality: number) => void }) => {
    const [quality, setQuality] = useState(3);
    return (
        <SliderField
            id="quality"
            label="Picture quality"
            hint="A lower quality keeps the picture moving on a slow network."
            min={1}
            max={4}
            value={quality}
            words={WORDS[quality - 1] ?? ''}
            onChange={(event) => {
                setQuality(event.currentTarget.valueAsNumber);
            }}
            onCommit={apply}
        />
    );
};
```

**`SliderField` props**

| `SliderField`          | Default      | What it does                                                                                                                                         |
| ---------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`                | required     | Names the slider                                                                                                                                     |
| `words`                | required     | The value in words, such as "High", drawn straight above the track and given as the value text                                                       |
| `onCommit`             | none         | Called with the value once a drag lets go and at each press of a key, where the page applies the setting                                             |
| `hint`                 | none         | Drawn under the label when it holds something, and read as a description                                                                             |
| `error`                | none         | Drawn when it holds something, and marks the slider invalid                                                                                          |
| `id`                   | from `useId` | The input's id, and what the words' id starts with                                                                                                   |
| `mark`                 | none         | `'optional'` alone, drawn in words in the label. A slider always holds a value, and ARIA gives it no `aria-required`, so it is never marked required |
| `markWords`, `measure` | none         | As for every field                                                                                                                                   |

Every other prop goes to the input, `ref`, `className`, `min`, `max`, `step`, `value` and `onChange`
included, except `style`, as on every field, `type` and `aria-valuetext`, which the field sets, and
`aria-invalid`, which it sets from `error`.

#### How a slider is drawn

The track up to the thumb, its filled part, is in the accent and the rest in `--dk-control`, the
edge of a field, which stands 3 to 1 on the page's ground, a card's, a raised panel's and
`--dk-highlight`, so a slider goes on any of them. The track's ends are square. The thumb is a disc
1.5rem across, `--dk-target-small`, and never under 24px, in the accent. The input is as tall as a
field, 2.25rem, `--dk-field-height`, and 2.75rem, `--dk-target`, where a field is that tall. With a
mouse, a press anywhere in that height moves the thumb there, above or below the thin track too. In
Safari and Chrome on an iPad, and in Chrome on an Android phone, a tap on the track moves the thumb
there too. In forced colors the track is `Canvas` with an edge in `CanvasText`. The filled part, the
thumb and the focus ring are `Highlight`, since the slider keeps its own colors there. A disabled
slider draws its thumb and filled part in `--dk-control` on a track in `--dk-line`, and in
`GrayText` in forced colors.

A slider with an error draws its thumb and filled part in `--dk-danger`, and in forced colors takes
the dashed outline a field with an error does. A page shows a slider's error on `change` or on
submit, never on `input`, since an error drawn then pushes the track down as the visitor drags.

### Dialog

A dialog asks a question over the page, its sheet form opens a panel from the bottom of a phone, and
its side form a full-height panel from the side. Each is the native `dialog` element opened as a
modal, so the browser holds focus inside, closes it on Escape and makes the page behind it inert.
The scrim is the shade drawn over the page around it. design-kit has no React component for a
dialog, so a page in React writes the same markup.

This markup has two dialogs, a question and a sheet of options, each with the button that opens it:

<!-- example: dialog -->

```html
<button type="button" class="dk-button" id="finish" aria-haspopup="dialog" aria-controls="end-game">
    End the game
</button>
<dialog
    class="dk-dialog"
    id="end-game"
    aria-labelledby="end-game-title"
    aria-describedby="end-game-text"
>
    <h2 class="dk-dialog-title" id="end-game-title">End the game now?</h2>
    <p id="end-game-text">The scores so far are kept in the history.</p>
    <form class="dk-dialog-actions" method="dialog">
        <button type="submit" class="dk-button" value="keep">Keep playing</button>
        <button type="submit" class="dk-button dk-button-accent" value="end">End the game</button>
    </form>
</dialog>
<button
    type="button"
    class="dk-button"
    id="show-options"
    aria-haspopup="dialog"
    aria-controls="round-options"
>
    Round options
</button>
<dialog class="dk-dialog dk-dialog-sheet" id="round-options" aria-labelledby="round-options-title">
    <h2 class="dk-dialog-title" id="round-options-title" tabindex="-1" autofocus="">
        Round options
    </h2>
    <div class="dk-field">
        <label class="dk-field-label" for="dealt" id="dealt-label">Cards dealt</label>
        <select class="dk-select" id="dealt">
            <option value="10">Ten each</option>
            <option value="7">Seven each</option>
        </select>
    </div>
    <form class="dk-dialog-actions" method="dialog">
        <button type="submit" class="dk-button dk-button-accent">Done</button>
    </form>
</dialog>
```

The script attaches each dialog and opens it from its button. `attachDialog` returns the function
that opens the dialog, which takes the press's event so focus can go back to the button. The page
ends the game where the question was answered with `end`:

```js
// `endGame` is the page's own function, which ends the game.
import { attachDialog } from '@jasonsdevspace/design-kit/controls';

const dialog = document.querySelector('#end-game');
const open = attachDialog(dialog);
document.querySelector('#finish').addEventListener('click', (event) => {
    // Closed with no answer, a dialog can keep the last one.
    dialog.returnValue = '';
    open(event);
});
dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'end') endGame();
});

const openOptions = attachDialog(document.querySelector('#round-options'));
document.querySelector('#show-options').addEventListener('click', openOptions);
```

In React an effect attaches the dialog and a ref keeps what opens it, as [Taking a control
down](#taking-a-control-down) has it. This is the question alone:

```tsx
import { useEffect, useRef } from 'react';

import { attachDialog, type OpenDialog } from '@jasonsdevspace/design-kit/controls';

export const EndGame = ({ onEnd }: { readonly onEnd: () => void }) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const open = useRef<OpenDialog>(null);
    useEffect(() => {
        if (!dialog.current) return undefined;
        const attached = new AbortController();
        open.current = attachDialog(dialog.current, { signal: attached.signal });
        return () => {
            attached.abort();
        };
    }, []);
    return (
        <>
            <button
                type="button"
                className="dk-button"
                aria-haspopup="dialog"
                aria-controls="end-game"
                onClick={(event) => {
                    // Closed with no answer, a dialog can keep the last one.
                    if (dialog.current) dialog.current.returnValue = '';
                    open.current?.(event);
                }}
            >
                End the game
            </button>
            <dialog
                className="dk-dialog"
                id="end-game"
                aria-labelledby="end-game-title"
                aria-describedby="end-game-text"
                ref={dialog}
                onClose={(event) => {
                    if (event.currentTarget.returnValue === 'end') onEnd();
                }}
            >
                <h2 className="dk-dialog-title" id="end-game-title">
                    End the game now?
                </h2>
                <p id="end-game-text">The scores so far are kept in the history.</p>
                <form method="dialog" className="dk-dialog-actions">
                    <button type="submit" className="dk-button" value="keep">
                        Keep playing
                    </button>
                    <button type="submit" className="dk-button dk-button-accent" value="end">
                        End the game
                    </button>
                </form>
            </dialog>
        </>
    );
};
```

**`attachDialog` options**

| Option     | Default | What it does                                                                                                                                             |
| ---------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stay`     | `false` | Keeps the dialog open on Escape, a phone's Back and a tap on the scrim, for a dialog that must be answered                                               |
| `returnTo` | none    | A function that gives the element focus goes to as the dialog closes, where it opened with nothing to go back to or what opened it no longer takes focus |
| `signal`   | none    | An `AbortSignal` that takes the dialog down when it aborts                                                                                               |

**What it returns**

`attachDialog(dialog, { stay, returnTo, signal })` returns the function that opens the dialog.
Handed the event of the press that opened it, from a listener on the button, on a part of the page
that holds it or in React, it finds the button the press landed on, since Safari gives a clicked
button no focus to remember. Called otherwise, it takes the element to return to, or remembers what
had focus.

**Attaching it again**

Attaching a dialog again with options replaces them, by the rule [Whose options
apply](#whose-options-apply) sets out. Attaching it again with none leaves them as they were, so a
dialog attached to stay still stays. Either returns the same function, and an open dialog stays
open.

Options with no key but `signal` given a value, as `{}`, `{ signal }` or `{ stay: undefined }`,
count as none. So a dialog attached through a ref made afresh on every render, or with props that
leave `stay` undefined, keeps `stay`. A page that means it to be dismissed again attaches it with `{
stay: false }`.

**Taking it down**

A dialog is taken down by its `signal`, as [Taking a control down](#taking-a-control-down) has it.
The function that opens it then does nothing. The page's own `closedby`, the attribute that says
what closes a dialog, is put back. What becomes of one the page sets while the dialog is attached is
under [the edge cases](#edge-cases-of-a-dialog).

An open dialog closes as it is taken down. Focus is handed back to what opened it where focus is in
the dialog, inside a shadow tree within it too, has fallen to the body or is still where the browser
handed it as the dialog closed.

Its listeners are on the dialog, so a dialog taken from the page takes them with it.

**Its name and its answers**

A dialog is named by its heading, a `dk-dialog-title` its `aria-labelledby` points to. A short
question is also described by its text, through `aria-describedby`, so a screen reader says what an
answer leads to before the answers.

Its answers sit in a `form method="dialog"`, so a press of one closes it and leaves the answer in
the dialog's `returnValue`, which the page reads on `close`. A tap on the scrim leaves the last
answer in place, and so does an Escape in Safari and Firefox. So a page clears it as it opens the
dialog, or a close with no answer would read as the "End the game" before it.

**Closing it**

`attachDialog` closes the dialog on a tap on the scrim around it too, once the dialog is in place.
Only a tap that starts and ends there counts, so a drag out of the dialog closes nothing.

A dialog that must be answered is attached with `{ stay: true }`, and then stays open on Escape, a
phone's Back and the scrim. In Chrome 125 to 133 a second Escape or Back closes it all the same, as
[the edge cases](#edge-cases-of-a-dialog) say.

**Where focus goes as it opens**

In a dialog that asks a question, the first answer takes focus as the dialog opens. So an answer
that cannot be taken back comes last and the one that keeps things as they are first, and a press of
Enter as the dialog opens changes nothing. Such a dialog gives its title no `tabindex`, so it opens
on that answer. Where something that takes focus comes before the answer, such as a link or a corner
Close, the answer takes `autofocus`.

A sheet whose title and options come before its first control gives its title `tabindex="-1"`, so it
opens at its top with its title said, rather than scrolled to a control further down. `attachDialog`
focuses that title as the dialog opens unless focus landed on an element the page marked with
`autofocus`, in every engine and whether React drew it on the server or in the browser. The title
also takes `autofocus`, so it opens there before the page's script has run.

In a dialog React draws in the browser, `autoFocus` writes no attribute, so a title with
`tabindex="-1"` takes focus first. A dialog meant to open on a field there gives its title no
`tabindex`.

**Where focus goes as it closes**

Focus goes back to what opened the dialog when it closes, however it is closed. Where it opened with
nothing to go back to, or what opened it takes no focus by the time it closes, focus goes to what
`returnTo` gives, then to what had focus as the dialog opened, where that was something else. After
that comes each frame the opener sat inside, as [the edge cases](#edge-cases-of-a-dialog) say, and
last the [app frame](#app-frame)'s body or the main content, where that takes focus, as the skip
link's `tabindex="-1"` lets it. Every piece ends there where nothing nearer takes focus.

A dialog whose answer removes what opened it, such as a Delete that takes its row, gives `returnTo`
the next row's control or the list's heading, so focus stays where the visitor was working rather
than going to the main content.

A page that has somewhere more useful for focus, such as the next field after a Save, asks for it
with [`moveFocus`](#moving-focus-after-a-change) in the task that closes the dialog. Focus goes
there rather than to the opener, whether that task closes the dialog, takes it from the page or
takes it down. A request asked in an earlier task, such as before an awaited save, lands only where
its animation frame comes after the dialog closes, so a page that awaits before closing asks again
just before it closes.

**A long dialog**

A dialog scrolls inside itself when it holds more than the screen does. While one is open as a modal
the page behind it does not scroll, in a browser with `:has()`.

**In an app**

On a page with [an app's frame](#app-frame), or one that ends in [a tab bar](#tab-bar), a dialog is
written inside the frame, or before or after it as its sibling. It then takes the frame's sizes at
every width, a phone's target for each control among them. A dialog that sits anywhere else, such as
one a page portals to the body beside a wrapper that holds the frame, carries `dk-dialog-app` to
take them:

```html
<div id="root">
    <div class="dk-app">...</div>
</div>
<dialog class="dk-dialog dk-dialog-app" aria-labelledby="rename-title">...</dialog>
```

In an app, take an action at once and offer Undo in a toast rather than asking first, so a dialog
asks only where nothing could undo the answer.

<details>
<summary>How a dialog is drawn</summary>

A dialog sits in the middle of the screen, at most `--dk-dialog-width` wide, on the raised ground
with the raised shadow and an edge forced colors keep, over a scrim in `--dk-scrim`. It stands what
it holds `--dk-space-3` apart, and its actions further. Its title is at the title size, and its
actions sit at its end, wrapping under one another where the room runs out. On a phone, and in a
dialog on an app's page at every width, the actions grow to fill their row, so stacked ones are the
dialog's width rather than two widths at its end, and a text button keeps its link's width. It pads
by `--dk-space-5`, and by `--dk-space-4` at 48rem wide or less and on an app's page, as a panel
does, with a sheet still clear of the home indicator. A dialog is on an app's page where it is
written inside an app's frame or a page that ends in a tab bar, or before or after one as its
sibling, a picture of either aside, or where it carries `dk-dialog-app`. One set apart with no such
class, such as inside a wrapper of its own beside the frame, is drawn as on a content page, which
shows above 48rem wide: its controls at the field's height, the wider inset and its actions at its
end. Its margins from the screen's edges and its padding stop growing with the text past their usual
size, so on a phone at a large text size what it holds, such as a stepper, keeps its room. They stop
there too where a page sets the space tokens larger.

A `dk-dialog-sheet` sits at the bottom edge, the app's column wide, with its top corners rounded and
its last line clear of the home indicator. It rises into place over `--dk-duration-medium` as it
opens. In Chrome and Edge it drops back over `--dk-duration-short` as it closes, and the scrim fades
with it. In Safari and Firefox it closes at once. A visitor who asks for less motion sees it open
and close in place.

</details>

#### A panel from the side

A list of filters, a site's navigation or a cart opens from the side in a `dk-dialog-side`, at the
start of the line, or at its end with `dk-dialog-side-end`. A dialog that slides from the side is
often called a drawer.

This one holds a page's filters, with [a Close in its corner](#a-close-in-the-corner) and a line
inside it that says what its Clear did:

<!-- example: sidePanel -->

```html
<button
    type="button"
    class="dk-button"
    id="show-filters"
    aria-haspopup="dialog"
    aria-controls="filters"
>
    Filters
</button>
<dialog class="dk-dialog dk-dialog-side" id="filters" aria-labelledby="filters-title">
    <h2 class="dk-dialog-title" id="filters-title" tabindex="-1" autofocus="">Filters</h2>
    <form class="dk-close" method="dialog">
        <button type="submit" class="dk-button dk-button-text dk-button-quiet" value="close">
            <span aria-hidden="true">×</span>
            <span class="dk-visually-hidden">Close</span>
        </button>
    </form>
    <div class="dk-visually-hidden" role="log" aria-relevant="additions"></div>
    <div class="dk-field">
        <label class="dk-field-label" for="filter-sort" id="filter-sort-label">Sort by</label>
        <select class="dk-select" id="filter-sort">
            <option value="relevance">Relevance</option>
            <option value="price">Price, low to high</option>
        </select>
    </div>
    <div class="dk-field">
        <div class="dk-choices">
            <label class="dk-choice" for="filter-in-stock" id="filter-in-stock-label">
                <input type="checkbox" id="filter-in-stock" name="in-stock" />
                <span class="dk-choice-words">In stock only</span>
            </label>
        </div>
    </div>
    <form class="dk-dialog-actions" method="dialog">
        <button type="button" class="dk-button">Clear</button>
        <button type="submit" class="dk-button dk-button-accent" value="show">Show results</button>
    </form>
</dialog>
```

The script attaches it as any dialog, and its Clear puts the filters back and says so on that line:

```js
import { attachDialog, attachStatus } from '@jasonsdevspace/design-kit/controls';

const filters = document.querySelector('#filters');
const open = attachDialog(filters);
document.querySelector('#show-filters').addEventListener('click', open);
const say = attachStatus(filters.querySelector('[role="log"]'));
filters.querySelector('.dk-dialog-actions [type="button"]').addEventListener('click', () => {
    filters.querySelector('#filter-sort').selectedIndex = 0;
    filters.querySelector('#filter-in-stock').checked = false;
    say('Filters cleared.');
});
```

**Opening and closing it**

It is a form of the dialog, written and attached as one, so `attachDialog` opens it, with the
options and the function it returns under [Dialog](#dialog), and the browser holds focus inside and
makes the page behind it inert. Escape, its Close, an answer, a tap on the scrim that starts and
ends there and a phone's Back each close it and hand focus back to what opened it. It has no swipe
to close, since Safari on an iPhone takes a swipe in from the screen's edge as its own Back.

**The side it opens from**

Its side comes from the page's `dir` attribute, not the `direction` property. A page read right to
left sets `dir="rtl"` on the root or on an element around the dialog, and a `dk-dialog-side` then
opens from the right.

**Its title and its Close**

Its head holds its title and a Close in the corner. The title takes `tabindex="-1"` and `autofocus`,
so focus lands on it as the panel opens and a screen reader says its name first, and Tab goes to the
Close next. React writes `autofocus` only in the markup it renders on the server, and `attachDialog`
opens a panel React draws in the browser on its title all the same, in every engine.

**Its actions**

Its actions, a `dk-dialog-actions` at its end, follow what it holds, so on a panel shorter than the
screen they sit right under it, as in a centered dialog.

On a panel that holds more than the screen, where the screen is at least 30rem tall, a height that
grows with the text size, they stay at its foot as what the panel holds scrolls under them. There,
the control focus moves to is scrolled clear of them. The room kept clear is two rows of actions, so
a side panel keeps its foot to one or two actions whose labels fit on one line at twice the text
size, and none of them a tall button, as Clear and Show results do. A third action, or a label that
wraps inside its button, can leave the control in focus under the foot.

On a shorter screen, such as a phone on its side or one at a large text size, the whole panel
scrolls as one, so nothing stays over the control in focus.

**What it says while it is open**

While the panel is open the page behind it is inert, and a status line there is not heard. A panel
that says something while it is open, such as the count of results its filters leave, says it on a
line inside it, an `attachStatus` line written in the panel or, in React, a `StatusProvider` inside
the `dialog` element. A count that changes with each choice asks to settle, as [Status
line](#status-line) sets out, so a quick run of choices is heard once. What is said as the panel
closes, such as the count once Show results is pressed, goes on the page's own line, since the
panel's line leaves with it.

<details>
<summary>How a side panel is drawn</summary>

It is full height, `100dvh`, at every width, and never turns into a sheet, so a page that wants a
sheet on a phone uses `dk-dialog-sheet`. It is `--dk-app-column` wide, 28rem, and leaves a strip of
scrim 44px wide, or the target's width where that is less, so at 320px it is 276px wide at any text
size. It is drawn on the raised ground with the raised shadow, square, over a scrim in `--dk-scrim`,
with a 1px `--dk-line` edge on its inner side alone, which forced colors keep. It pads by the
dialog's inset and the safe areas at its top, its bottom and its screen edge, so its title, its
Close and its foot keep clear of a notch, the home indicator and the edges of a phone on its side.
On a screen at least 30rem tall, the foot stands on the raised ground with a 1px `--dk-line` edge
above it, on a short panel too.

It slides in from its edge over `--dk-duration-medium` as it opens, mirrored right to left. In
Chrome and Edge it slides back out over `--dk-duration-short` as it closes, and the scrim fades with
it. In Safari and Firefox it closes at once. The page behind can be used from the moment it closes.
A visitor who asks for less motion sees it open and close in place.

</details>

#### A Close in the corner

A quiet Close sits in the top corner of a dialog or a panel in a `dk-close` right after the title,
which wraps beside it rather than run under it.

The markup shows both, a dialog whose Close is apart from its answers and a panel whose Close names
what it closes:

<!-- example: cornerClose -->

```html
<dialog
    class="dk-dialog"
    id="leave-game"
    aria-labelledby="leave-game-title"
    aria-describedby="leave-game-text"
>
    <h2 class="dk-dialog-title" id="leave-game-title">Leave the game for now?</h2>
    <form class="dk-close" method="dialog">
        <button type="submit" class="dk-button dk-button-text dk-button-quiet" value="close">
            <span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span>
        </button>
    </form>
    <p id="leave-game-text">The scores are kept, and the game waits where you left it.</p>
    <form class="dk-dialog-actions" method="dialog">
        <button type="submit" class="dk-button" value="stay" autofocus="">Keep playing</button
        ><button type="submit" class="dk-button dk-button-accent" value="leave">
            Leave the game
        </button>
    </form>
</dialog>
<div class="dk-panel" id="round-tips">
    <h3 class="dk-panel-title">Round tips</h3>
    <div class="dk-close">
        <button type="button" class="dk-button dk-button-text dk-button-quiet">
            <span aria-hidden="true">×</span
            ><span class="dk-visually-hidden">Close round tips</span>
        </button>
    </div>
    <p>Ana deals first, and the cards go round to the left.</p>
</div>
```

The dialog is attached as any [dialog](#dialog) is. The panel is one a button opens in place,
pushing the page down. That button, which the markup leaves out, names the panel, as
`aria-controls="round-tips"`, and says in `aria-expanded` whether it starts open, `true` for this
one. The panel is attached by it:

```js
import { attachPanel } from '@jasonsdevspace/design-kit/controls';

const tips = attachPanel(document.querySelector('[aria-controls="round-tips"]'));
```

Then the button opens and closes the panel, every attached button that names it follows, and the
Close closes it and marks the buttons collapsed, with no script of the page's own. A panel that
starts closed carries `hidden` in its markup, so it never shows before the script runs.

**`attachPanel` options**

`attachPanel(button, { signal })` takes the button down when `signal` aborts, as `detach` does and
as [Taking a control down](#taking-a-control-down) has it, and a signal already aborted attaches
nothing. It has no other option.

**What it returns**

What it returns, of the type `PanelControl`, holds `set` and `detach`. `set`, of the type
`SetPanel`, opens or closes the panel from the page's own code, as `tips.set(false)`. `detach` takes
the button down, as a page does before it removes the button, after which `set` does nothing.

**Attaching the button and taking it down**

The first button attached for a panel starts it as its markup says, and a button attached for it
later, one drawn again among them, marks itself as the panel is and leaves the panel alone. A button
attached again returns the same, and one with no `aria-controls` is refused with an error that says
so. A press of the panel's button does nothing while it is off, with `aria-disabled="true"`, and
focus never goes back to it.

A button taken from the page without being taken down stays held by design-kit until it is, so a
page takes a button down before it removes it. A button taken down, by its signal or `detach`, takes
`aria-expanded="false"`, since it no longer follows the panel and would otherwise go on saying the
panel is open after another button closes it.

**A Close in a dialog**

In a dialog the `dk-close` is a `form method="dialog"`, so a press closes the dialog with no script
and leaves `close` in its `returnValue`, apart from an answer. The Close comes after the title, so
the keyboard and a screen reader meet the dialog's name first. It never takes focus as the dialog
opens: a dialog that asks a question gives its first answer `autofocus`, and a sheet its title, as
[Dialog](#dialog) has it. Where nothing asks for focus, as when React's `autoFocus` writes no
attribute, `attachDialog` opens the dialog on a title given `tabindex="-1"`, and otherwise moves
focus off the Close to the first field or answer after it that takes focus, or to the title where
nothing can. A dialog has one Close, in the corner or among its actions, never both, and a dialog
attached to stay, which must be answered, has none.

**A Close in a panel**

A panel's Close names what it closes out of sight, such as Close round tips, since a panel has no
name of its own. Escape with focus in a panel or on its button closes the innermost such panel and
marks the press handled, so a dialog around the panel stays open.

A panel no button opens is closed by the page's own script, which moves focus to what comes after
the panel, or to the heading before it where nothing follows.

**Where focus goes as a panel closes**

However a panel closes, by its button, its Close, Escape, a Done of the page's own or `set`, focus
goes to the button that opened it where focus is in the panel, inside a shadow tree within it too,
or where nothing has focus and the visitor's last place, the last focus that moved or their last
press, was in it, as [decision
0019](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0019-a-closing-panel-hands-focus-back-only-where-the-visitors-place-was-in-it.md)
sets out.

Focus anywhere else, where the visitor or the page put it, stays where it is, so a Done or a link
that moves focus to what it shows keeps it there, before or after it closes the panel, and a close
from the page's code after the visitor focused or pressed something outside the panel leaves them
where they are. Where focus goes back and the visitor's last press was a link in the panel to a
place on the same page outside it, one that opens no new tab and downloads nothing, focus goes to
that place instead. Where the button that opened the panel takes no focus, [the edge
cases](#edge-cases-of-a-dialog) say where focus goes.

**Where the Close sits**

The Close keeps the ×, with Close out of sight beside it, and is the target at every width, centered
on the title's first line wherever the padding leaves it room. At a large text size, where a
dialog's or a phone's panel padding is held at no more than 16px, it keeps its ring inside instead
and sits a little below that line.

It is placed in the corner rather than laid out, so what the dialog or panel holds stays in its
order and at its own width, and what comes before the Close keeps free the room it takes, so a title
or an eyebrow wraps beside it. Its ring stays inside the dialog and clear of what follows the title.

**A Close at the end of a row**

A page's own sheet, such as a guided tour's, can end a row of its own with the Close instead, after
the words that head it, and marks it with `dk-button-end`:

```html
<div class="tour-head">
    <p class="tour-count">Stop 2 of 5</p>
    <button type="button" class="dk-button dk-button-text dk-button-quiet dk-button-end">
        <span aria-hidden="true">×</span><span class="dk-visually-hidden">Close the tour</span>
    </button>
</div>
```

`dk-button-end` on a quiet button sets the × on the content edge, where a text button's words sit,
with no rule of the page's, and React's `Button` takes it as `className`. On any other button it
does nothing. It is for the × alone, written as a child hidden from a screen reader, as in this
markup and as `Button` draws it with `text` and `quiet` and no children.

The row ends at its holder's padding edge, and the holder pads that side by at least
`--dk-space-4-held`, as a panel, a tile and a dialog do. The target keeps its size and reaches into
that padding, and the focus ring is a square centered on the ×, no larger than the field height, so
it stays inside the padding at any text size.

A quiet button that shows its words keeps its own place, since a square centered on a word would not
hold it, and one with no hidden × of its own keeps the ring around its box. A Close in a `dk-close`
and a toast's close need no class.

#### Edge cases of a dialog

**A tap while a dialog moves into place**

A tap that starts while the dialog moves into place closes nothing, since the scrim there is where
the dialog is coming to rest. That covers a sheet's rise, a panel's slide, any animation of the
page's own on the dialog that ends, and a transition of its translate, transform or scale. An
animation of the page's own on the dialog that never ends does not hold off a close.

**A side panel or a sheet emptied as it closes**

In Chrome and Edge a side panel or a sheet is still in sight for a moment after its `close` event. A
page that empties it then would show it leave blank, so the page waits for its motion first, and
leaves it alone where it has been opened again meanwhile:

```js
// A cart in a side panel, with its items in a list.
const cart = document.querySelector('#cart');
cart.addEventListener('close', async () => {
    await Promise.allSettled(cart.getAnimations().map((a) => a.finished));
    if (!cart.open) cart.querySelector('ul').replaceChildren();
});
```

Where the browser closes it at once there is nothing to wait for, and the same code empties it
straight away. A page that takes the whole dialog away as it closes, as a React component may, has
nothing to wait for either, since its scrim goes with it.

**Something new in a side panel or a sheet still open**

In Chrome and Edge a side panel or a sheet closed and opened again at once stays where it is, so
nothing tells a visitor that what it holds has changed. A page that goes from one thing to the next
in it, such as from filters to a sort order, leaves it open, changes its title and moves focus to
that title with [`moveFocus`](#moving-focus-after-a-change).

**A dialog that must be answered, in Chrome before 134**

A dialog attached with `{ stay: true }` is held open by its `closedby` attribute, which Chrome reads
from version 134. Chrome 125 to 133, at design-kit's floor, lets a page refuse a close once and
closes the dialog on a second Escape or Back, so a page there treats a dialog that must be answered
as one that can be dismissed too.

**A page's own `closedby`**

As a dialog is taken down, a `closedby` the page set while the dialog was attached without `stay`
stays as the page set it, while one that options given since took away gives way to the page's own.

**Focus the page moves as a dialog closes**

Focus the page moves elsewhere in the task that closes a dialog stays where it put it, while focus
it puts back on what had focus as the dialog opened counts as the browser's handing it back.

**An opener inside a frame**

Where a dialog's opener sat inside frames as the dialog opened, each of them is tried after what
`returnTo` gives and what had focus as the dialog opened, the innermost first. So an opener that
went with the page its frame left hands focus to that frame. The app frame's body or the main
content comes after them, the page's before the dialog's own where a dialog inside a frame was
opened from the page.

Since such a frame is of the page's origin, `returnTo` can give a place in its next page, such as
its heading, which is nearer than the frame, and that is why it comes first.

**A dialog inside a frame**

A dialog the page attaches inside a frame of its own origin that it drives hands focus back as it
does on the page, to an opener in the frame or on the page. It stays in the document it was attached
in, so a page that moves it into another takes it down and attaches it again.

A dialog in a frame makes only that frame inert, so Tab past its last control and a screen reader's
reading keys reach the page around it, and a page that needs the whole view held opens the dialog on
the page.

**A side panel on a page written top to bottom**

A page written top to bottom keeps the panel at the left or the right by the same `dir`, so a
`dk-dialog-side` opens from the left where `dir` is `ltr`. That place is all the side form promises
on such a page. What the panel holds runs in the page's own writing, its foot scrolls with the rest
rather than staying put, and its Close sits where a corner Close sits in any dialog on such a page.

**The state of a side panel's button**

`attachDialog` writes no `aria-expanded` on the button that opens a side panel, since that button is
on the inert page behind the panel for as long as it is open.

**Which panel a button opens**

The button and the panel are found at each press, so a panel drawn again keeps working. Listeners on
the document serve every panel in it, and are taken off once every button in it is taken down.

A button's panel is looked for by the id its `aria-controls` names, in the button's own root and
then in each root around it, out through the hosts to the document, as a focus request finds an id.
So a widget's panel beside its button inside a shadow root opens there, and a page's panel opens
from a button inside a widget. The root is looked for as the button is attached and kept, so a panel
the page draws later in another root is never found, and a page attaches the button once its panel
is drawn.

Each panel's state is kept by the root that holds it. So a widget's panel and the page's with the
same id stay apart, and an element of one root that shares a panel's id in another closes nothing. A
panel's id must be the only one in its root, so a page that shows markup its visitors wrote prefixes
or strips the ids in it.

Keep a panel in the same root as its button. A button that names a panel in a root around it still
opens it, but a screen reader hears only its expanded state, and an accessibility check reports the
id as missing while it is open.

**An Escape a panel leaves alone**

A panel leaves alone an Escape the page has already handled, one that ends typing in a script such
as Japanese, one in an open dialog or an open popover inside the panel, and one on a search with
words in it or on a combobox or a button whose list or menu is open. An Escape on a panel's button
that is off closes only an open panel around that button.

Those checks read where the key was pressed, inside a page's own component where the component's
shadow root is open, and the component's host among them, so a component that marks its host as an
open combobox keeps its Escape.

Inside a closed shadow root the page sees only the host, so design-kit listens on a closed root a
button sits in as well, and the panel opens, closes and hands focus back to its button there, as
[Where focus can be](#where-focus-can-be) has it.

**A panel's button taken down or drawn again**

An open panel stays design-kit's while an attached button names it. Once the button that opened it
is taken down, Escape and its Close both still close it, and focus goes back to the first attached
button in the page that names it, as [decision
0019](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0019-a-closing-panel-hands-focus-back-only-where-the-visitors-place-was-in-it.md)
has it.

A button attached for a panel while it is open takes it where no attached button named it. So a
button drawn again, the only one among them, keeps the panel open whatever its new markup says and
closes it by Escape. Once no attached button names it, neither Escape nor its Close closes it, and
it stays as it is for the page to hide.

**A panel whose button takes no focus**

Where focus goes back as a panel closes and the button that opened it takes no focus, it goes to the
first other attached button that names it, else the first thing after the panel the keyboard reaches
by Tab, in the order the page draws it, else the app frame's body or the page's main content.

In that order a control slotted into a widget after its panel, one inside a following widget's open
shadow root, a following frame and a custom element whose closed shadow root takes focus for it come
in their turn, past the host of a shadow root the panel sits in to the page after it too.

**The `tabindex` design-kit writes for a panel**

Safari focuses a pressed button only where it has a tabindex, so design-kit writes `tabindex="0"` on
an attached button and the corner Close. It writes `tabindex="-1"` on the panel, so a press anywhere
in it leaves focus in it, and on the place a link sends focus to. Each is written where the page set
none, and a tabindex the page set is kept. A panel the page draws again while it is open takes its
own and its Close's as a press in it begins.

A page closes a panel from a press's `click`, since a close from its `pointerdown` comes before the
browser moves focus for the press.

**A panel inside a frame**

A panel whose button the page attaches inside a frame of its own origin that it drives, other than
one held inside a frame of another origin, as [Where focus can be](#where-focus-can-be) has it,
works in that frame's document as it does on the page, and the button stays in the document it was
attached in, so a page that moves it into another takes it down and attaches it again.

### A panel under its button

A panel, often called a dropdown, that opens under the button that asked for it, over the page
rather than in it, such as one filter's choices in a store, a set of display settings or a short
form. The page stays usable beside it, so results can change while it is open. A dropdown that picks
one value for a form is a `select`, one of the [fields](#fields).

```html
<button type="button" class="dk-button" popovertarget="color">Color</button>
<div
    class="dk-panel dk-popover"
    id="color"
    popover
    role="group"
    aria-label="Filter by color"
    tabindex="-1"
>
    <fieldset class="dk-field dk-choice-field">
        <legend class="dk-field-label">Color</legend>
        <div class="dk-choices">
            <label class="dk-choice">
                <input type="checkbox" name="color" value="rust" />
                <span class="dk-choice-words">Rust</span>
            </label>
            <label class="dk-choice">
                <input type="checkbox" name="color" value="blue" />
                <span class="dk-choice-words">Blue</span>
            </label>
        </div>
    </fieldset>
    <div class="dk-dialog-actions">
        <button type="button" class="dk-button dk-button-text">Clear</button>
        <button type="button" class="dk-button" popovertarget="color" popovertargetaction="hide">
            Done
        </button>
    </div>
</div>
```

```js
import { attachPopover } from '@jasonsdevspace/design-kit/controls';

attachPopover(document.querySelector('[popovertarget="color"]'));
```

In React, `usePopover()` gives the ref for the button:

```tsx
import { Button, type Choice, ChoiceField, usePopover } from '@jasonsdevspace/design-kit/react';

type ColorFilterProps = {
    readonly choices: readonly Choice[];
    readonly clear: () => void;
};

export const ColorFilter = ({ choices, clear }: ColorFilterProps) => {
    const button = usePopover();
    return (
        <>
            <Button ref={button} popoverTarget="color">
                Color
            </Button>
            <div
                className="dk-panel dk-popover"
                id="color"
                popover=""
                role="group"
                aria-label="Filter by color"
                tabIndex={-1}
            >
                <ChoiceField type="checkbox" label="Color" name="color" choices={choices} />
                <div className="dk-dialog-actions">
                    <Button text onClick={clear}>
                        Clear
                    </Button>
                    <Button popoverTarget="color" popoverTargetAction="hide">
                        Done
                    </Button>
                </div>
            </div>
        </>
    );
};
```

The page keeps which boxes are on. Each of `choices` carries its `value`, its `label` and the box's
own `checked` and `onChange`, and `clear` turns every box off.

| Name                                | What it does                                                               |
| ----------------------------------- | -------------------------------------------------------------------------- |
| `dk-panel`                          | Gives the edge and the spacing of what it holds, as any panel              |
| `dk-popover`                        | Places it, pads it by 16 pixels, sets the raised ground, scrolls it inside |
| `dk-popover-end`                    | Beside `dk-popover`, lines it up with the button's end edge                |
| `dk-dialog-actions`                 | The foot, the panel's last child, as a dialog has                          |
| `attachPopover(button, { signal })` | Closes it as focus leaves, and returns what takes it down                  |
| `usePopover()`                      | Returns the ref for the button, which does the same                        |

The browser opens and closes the panel, on a press of its button, on Escape and on a press outside,
and opens one at a time, so a press on another panel's button closes the first and opens the second.
`attachPopover(button)` adds what the browser leaves out. The panel closes as focus moves to
something outside both, a frame in the page included, and a button or a box in it takes focus as it
is pressed, as does the button that opens it, which Safari gives none, so Tab goes on from what was
pressed. Enter in a field sends its form with focus left in the field, and a page's own `click()`
moves no focus. Closing it from inside hands focus back to the button. The browser does that only
for the first popover open, so for a panel opened inside another, as a tool's panel is in a
[toolbar's](#toolbar) sheet, `attachPopover()` does it. A press outside leaves focus where the
browser puts it for that press. It stays open as the window loses
focus, as a press lands on its own words and as a page draws what it holds again.

Attach the button once it is in the page. The panel is found at each event, so it can be drawn
again. A page that draws the button again takes the old one down and attaches the new one, which
`usePopover()` does for itself. The function returns what takes the button down, as its `signal`
does, as [Taking a control down](#taking-a-control-down) has it.

The panel comes right after its button, so Tab and a screen reader meet it in order and the button,
unless it is a text button, takes the pressed look while it is open. Elsewhere it works without that
look. `tabindex="-1"` on the panel is part of the piece: a press on plain words then leaves focus in
the panel, and without it focus goes to whatever holds the panel, such as a `main` with a tabindex,
which counts as leaving and closes it. The button takes no `aria-expanded`, since the browser says
whether the panel is open.

Name the panel for what it is for, such as Filter by color, and not with the label of the one field
in it, which a screen reader would read twice, nor by its button, whose words may change. Keep the
field's legend in sight, since where the panel slides over its button only the legend names it. A
button may show how many choices are on, or the one chosen. Its first word stays the same and starts
its name, and the count is in words for a screen reader, with no comma, which would be read:

```html
<button type="button" class="dk-button" popovertarget="color">
    <span class="dk-button-label">
        Color<span class="dk-visually-hidden">1 on</span> <span aria-hidden="true">1</span>
    </span>
</button>
```

A button whose words change keeps the panel at its start edge, since with `dk-popover-end` the panel
would move under the pointer as the button grows.

Done goes at the end of the foot with Clear before it, since a press outside is hard to make with a
screen reader on a phone. Clear is a text button and Done a plain one, not the accent, since each
choice has already taken effect. design-kit gives Clear no action, so the page's own listener on it
turns the choices off. Keep the words to Clear, since the foot keeps room for one row. The foot is a
`div`, since the dialog's `form method="dialog"` would close a dialog around the panel. A page that
has no Clear to offer once nothing is on turns it off with `aria-disabled="true"`, or `off` in
React, rather than take it away with the focus it holds.

A page closes the panel with `panel.hidePopover()`, as a store does when a category is chosen,
before it draws the new results, and focus goes back to the button. Where a redraw keeps the focused
control, as React does for a box whose key is stable, focus stays on it. Where a redraw replaces
that control, the page gives the panel [`keepFocus`](#when-a-later-change-takes-the-control-away) as
both the part and the target, so focus lands on the panel:

```js
import { keepFocus } from '@jasonsdevspace/design-kit/controls';

const panel = document.querySelector('#color');
keepFocus(panel, () => panel);
```

It is not a menu, so it takes no `menu` role and no arrow keys of its own. A part of the page that
opens in place and pushes the page down is [a panel a button opens in
place](#a-close-in-the-corner), and a question that must be answered, or a view that takes over, is
a [dialog](#dialog). On a panel inside a dialog, Escape closes the panel and leaves the dialog open,
except in Safari 26, and probably earlier, where it closes the dialog too. A press on the dialog's
scrim closes both in every browser. Don't put a panel in a dialog where closing it would lose what a
visitor typed.

<details>
<summary>Where a panel under its button opens</summary>

It opens under the button from its start edge, or its end edge with `dk-popover-end`, `--dk-space-2`
away, so the button's ring never touches it. The button that names it is its anchor, so a page
writes no anchor name, and it stays with a button in a pinned bar as the page scrolls. Near a side
edge of the window it lines up with the button's other edge. Near the window's foot it opens above,
once the room below, less `--dk-space-2` at each end, is under 6rem, or 9rem where its foot stays in
sight. Where neither side has that, it slides over the button and stays inside the window. A panel
too wide for either side of its button is centered under it, or above it, and keeps 16 pixels from
the window's edges. It is as wide as what it holds, up to 24rem, and `--dk-panel-shadow` does not
reach it, since it casts `--dk-shadow-raised`.

A panel taller than its room is held to that room and scrolls inside, and its foot stays in sight
under a line of its own. What has focus is scrolled clear of the foot. In a window under 30rem tall,
as a phone at twice the text size is, the foot scrolls with the rest. A long panel with little room
below opens below and scrolls, even where there is more room above. It opens and closes with no
movement.

A browser without anchor positioning, which Firefox to 146, Safari to 18 and Chrome to 128 are,
draws the panel in the middle of the window. In Firefox 144 the panel is usable there. Chrome 129 to
132 probably draws it at the window's top start. On a page that scrolls, WebKit 26.0, which Safari
26.0 is built on, opens a panel below a button at the window's foot, past the window's edge, so a
visitor scrolls the page to reach it. WebKit 26.5 opens it above.

</details>

### Callouts

A callout is a message set apart from the page in one of four tones, for information, something that
went right, something that needs care or something that went wrong. It can hold a title, more detail
on the message, and actions such as a button. This one says that a load failed and offers to try
again:

<!-- example: callout -->

```html
<div class="dk-callout dk-callout-danger">
    <div class="dk-callout-body">
        <p class="dk-callout-title">
            <span class="dk-visually-hidden">Error:</span>
            The products could not be loaded
        </p>
        <p>Check the file, then load it again.</p>
        <details>
            <summary>What the store returned</summary>
            <p>The file has no column named Price.</p>
        </details>
    </div>
    <div class="dk-callout-actions">
        <button type="button" class="dk-button">
            <span class="dk-button-label">Try again</span>
        </button>
    </div>
</div>
```

A plain `dk-callout` is for information, the `'info'` tone, and sits on the highlight. Add
`dk-callout-success` for something that went right, `dk-callout-warning` for something that needs
care before it goes wrong, such as stock running low, or `dk-callout-danger` for something that went
wrong, and the callout sits on that color's own ground. The words stay in the page's text color in
every tone.

A success, warning or danger callout starts its title, or its message when it has no title, with a
visually hidden "Success:", "Warning:" or "Error:", so the tone is not told by color alone. The
space after the word is outside the hidden span.

The title is a paragraph, or a heading from `h2` to `h6` where the callout is a section a visitor
would jump to. It opens `.dk-callout-body`, the message. The detail, when there is some, follows the
message in `.dk-callout-detail`, outside it, and the actions follow the detail.

A callout has no role unless the page gives it one, whatever its tone, so a message on the page when
it loads is read in its place rather than over the page's title, as [decision
0007](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0007-a-callout-takes-a-role-only-when-asked.md)
explains.

In React, `Callout` draws this markup from its props, as `<Callout tone="danger" title="The products
could not be loaded"><p>Check the file, then load it again.</p></Callout>`, with buttons in
`actions`. An example with a detail and an action is below, under "A message that arrives after the
page has loaded".

**`Callout` props**

| `Callout`      | Default         | What it does                                                                         |
| -------------- | --------------- | ------------------------------------------------------------------------------------ |
| `tone`         | `'info'`        | `'success'`, `'warning'` or `'danger'` for what went right, needs care or went wrong |
| `title`        | none            | Drawn at the start of the message                                                    |
| `children`     | none            | The message                                                                          |
| `detail`       | none            | More on the message, drawn under it and outside its live region                      |
| `headingLevel` | none            | 2 to 6 draws the title as that heading                                               |
| `live`         | none            | `'status'` or `'alert'`, the role the message takes                                  |
| `prefix`       | the tone's word | The word read first. An empty string drops it                                        |
| `actions`      | none            | Drawn after the message, outside it                                                  |

A live callout's message is drawn even when it is empty, so the page can fill it later, and the
callout marks itself `data-empty` until it has a title, a message, a detail or actions.

Every other prop goes to the callout's `<div>`, `id`, `ref` and `className` included, except
`style`, `role`, the `title` attribute, `dangerouslySetInnerHTML` and the live attributes, since the
message takes its role from `live` alone.

**A message that arrives after the page has loaded**

A message that arrives after the page has loaded is made live in three steps.

1. Put the callout on the page with `role="status"` on `.dk-callout-body`, read when the screen
   reader is next idle, or `role="alert"`, read at once. The title and the tone's word are read with
   the message, and the detail and the actions are not. Put a disclosure, raw output or anything a
   visitor opens in `.dk-callout-detail`, since a change inside a live message reads the whole
   message again in most screen readers, or only the change in others, and a change in the detail
   reads nothing, for `role="status"` and `role="alert"` alike. A callout with no role may hold
   detail in the message or in the detail.
2. Leave the message empty at first, and mark the callout `data-empty`, as `Callout` does for a live
   callout with no title, message, detail or actions. A marked callout leaves the flow, drawn as
   visually hidden text is, so it takes no room and opens no gap, the flow's step and the room kept
   for a toast pass over it, and it stays in the tree a screen reader reads. The mark holds whatever
   the message holds, a space left in it for one. A callout with an empty message and no detail or
   actions is also taken out of sight unmarked, so one written without the mark is not drawn while
   its message is empty, though [a plain form](#a-plain-form) still counts it as a block and stands
   the block after it a step below, so a page marks it there too.
3. Fill the message when there is something to say, which is when a screen reader reads it, and take
   the mark away in the same step, as a page does when it gives the callout a detail or actions,
   since a callout left marked keeps its words out of sight. A page that empties the message again,
   with no detail or actions, marks it again. For success, warning or danger, put the hidden word in
   with it, as `<span class="dk-visually-hidden">Success:</span> Saved.`

The detail is never read out, so the message carries everything a visitor needs to know or do. The
detail holds only more of it, reached by reading on from the message.

Draw a live callout straight after the control that fills it, so reading on from the control reaches
the message and then its detail.

A callout whose action, such as the Try again below, can bring the same message straight back, with
the callout not emptied in between, takes no `live`, and the page says the message from the press,
as [An answer to a press](#an-answer-to-a-press) has it. One emptied while a load runs again keeps
`live`, as [A failure with Try again](#a-failure-with-try-again) has it.

<!-- example: calloutDetail -->

```html
<div class="dk-callout dk-callout-danger">
    <div class="dk-callout-body" role="status">
        <span class="dk-visually-hidden">Error:</span>
        The store refused a quantity below one.
    </div>
    <div class="dk-callout-detail">
        <details>
            <summary id="returned-title">What the store returned</summary>
            <pre
                class="dk-code"
                role="region"
                aria-labelledby="returned-title"
                tabindex="0"
                translate="no"
            ><code>ERROR: quantity below one (SQLSTATE 23514)</code></pre>
        </details>
    </div>
    <div class="dk-callout-actions">
        <button type="button" class="dk-button">
            <span class="dk-button-label">Try again</span>
        </button>
    </div>
</div>
```

In React, the same callout passes the disclosure as its `detail`.

```tsx
import { Button, Callout } from '@jasonsdevspace/design-kit/react';

export const Refused = () => (
    <Callout
        tone="danger"
        live="status"
        actions={<Button>Try again</Button>}
        detail={
            <details>
                <summary id="returned-title">What the store returned</summary>
                <pre
                    className="dk-code"
                    role="region"
                    aria-labelledby="returned-title"
                    tabIndex={0}
                    translate="no"
                >
                    <code>ERROR: quantity below one (SQLSTATE 23514)</code>
                </pre>
            </details>
        }
    >
        The store refused a quantity below one.
    </Callout>
);
```

In React, `Callout` takes the three steps itself, so a page may mount a live callout with its words,
as `{problem && <Callout live="alert" tone="danger">{problem}</Callout>}`. Mounted on the client
with a title, a message, a detail or actions, it draws at its full size at once, so a control below
it stays where focus put it.

Its live region is empty for 100 ms, then takes the words, so a screen reader reads them, and a
callout mounted again with the same words is read again. Until then the title and the message are
painted out of a screen reader's reach, and the detail and the actions are `inert`, so nothing in
the callout takes focus.

Give `live` only to a message that arrives once the screen is drawn. A message that is part of the
screen a visitor navigates to is read in its place, after the router says the new page's name, as it
would be on a full load, so it takes no `live`. Nor does a message that answers a press and may
answer the next press in the same words, as [An answer to a press](#an-answer-to-a-press) has it.

Never move focus to a live callout. For 100 ms after it mounts with its words its live region is
empty and its detail and actions take no focus, and a live region that holds focus as its words
change can be read twice, once for the focus and once for the change. A message a page moves focus
to, such as a summary of what went wrong after a failed submit, is a callout without `live`, read
because focus reaches it.

**How a callout is drawn**

A callout's edge is transparent, and shows only in forced colors and on paper, where the ground is
dropped and the edge marks where the callout starts and ends.

A word with no place to break breaks inside the callout rather than pushing it past its column, on a
page without the base sheet too, and a callout that content sizes, beside a wide picture or in a
float, keeps each word whole.

#### An answer to a press

A message that answers a press, such as a store's answer to a change, is a callout without `live`,
and the page says the answer on the [status line](#status-line) from the press. A live callout is
read when its words change. The same answer to a second press changes nothing, so it is not read,
and a visitor who cannot see the page cannot tell the press was taken. The status line adds each
message as an element of its own, so the same words said for a second press are heard a second
time. A failure a load meets stays a live callout, as
[A failure with Try again](#a-failure-with-try-again) has it, since Try again empties the callout
while the load runs and the failure put in after is a change.

Say the answer where it arrives, in the press's own handler, after an await in it too, through
`useStatus`'s function or the one `attachStatus` returns. Never say it through `useSaid`, which
speaks only when the words change, or from an effect on the answer, which follows the answer's
value and not the press. Say what the callout shows, starting with the word the callout starts
with, the tone's "Success:", "Warning:" or "Error:" or its `prefix`, since that word is hidden in
the callout and the line reads only what it is given, and end it with a period. Draw the callout
straight after the button, so reading on from the button reaches the answer. Give the callout no
`live`, put no live region around it, move no focus to it and do not name it as the button's
description, since each would have it read a second time beside the line. Inside a dialog, say it
on a line inside that dialog, a `StatusProvider`'s in React, since the page's own line is not heard
behind it.

On a repeat, a visitor who can see the page sees the same words stay, with nothing to show the
press was taken. Where the answer takes a moment, make the button
[a busy button](#a-busy-button) for the wait, which shows the press was taken, and whose own words
give way to the answer said with them.

<!-- source: answer -->

```tsx
import { useState } from 'react';

import { Button, Callout, useStatus } from '@jasonsdevspace/design-kit/react';

/** What the store answered a press with, and whether it took the change. */
export type Answer = { readonly taken: boolean; readonly words: string };

/**
 * A change a visitor asks a store for with a press, and the store's answer drawn after the button.
 * It is drawn under a `StatusProvider`. The answer is said from the press, so the same answer to a
 * second press is heard again. The callout that shows it takes no `live`, which would have it read
 * only when its words change. `ask` gives an answer for a failure too, so it never rejects.
 */
export const Reserve = ({ ask }: { readonly ask: () => Promise<Answer> }) => {
    const [answer, setAnswer] = useState<Answer | null>(null);
    const say = useStatus();
    const press = () => {
        void ask().then((next) => {
            setAnswer(next);
            // Said for each answer, starting with the tone's word, which the callout holds out of
            // sight.
            say(`${next.taken ? 'Success:' : 'Error:'} ${next.words}`);
        });
    };
    return (
        <>
            <Button onClick={press}>Reserve one</Button>
            {answer ? (
                <Callout tone={answer.taken ? 'success' : 'danger'}>{answer.words}</Callout>
            ) : null}
        </>
    );
};
```

The same in plain script, on a callout written with no role and hidden until the first answer,
where `ask` is the page's own call to its store. The page sets the callout's tone class and its
hidden word as it fills it, so the callout and the line never tell two tones:

```html
<button type="button" class="dk-button" id="reserve">
    <span class="dk-button-label">Reserve one</span>
</button>
<div class="dk-callout" id="answer" hidden>
    <div class="dk-callout-body">
        <span class="dk-visually-hidden" id="tone"></span>
        <span id="shown"></span>
    </div>
</div>
```

```js
// `ask` is the page's own function, which asks the store and gives an answer for a failure too.
import { attachStatus } from '@jasonsdevspace/design-kit/controls';

const say = attachStatus(document.querySelector('.screen-status'));
const callout = document.querySelector('#answer');
document.querySelector('#reserve').addEventListener('click', async () => {
    const answer = await ask();
    const word = answer.taken ? 'Success:' : 'Error:';
    callout.className = `dk-callout dk-callout-${answer.taken ? 'success' : 'danger'}`;
    callout.hidden = false;
    // Only the words change. The message has no role, so the line alone says them.
    document.querySelector('#tone').textContent = word;
    document.querySelector('#shown').textContent = answer.words;
    say(`${word} ${answer.words}`);
});
```

#### A failure with Try again

A failure that loading or saving meets is a live callout of the danger tone, mounted empty with
`role="alert"` and filled with what happened and a way forward. Try again goes in the actions, so
the alert reads the failure and never the button's words, and is named Try again unless the page
words it otherwise.

<!-- example: tryAgain -->

```html
<div data-empty="" class="dk-callout dk-callout-danger">
    <div class="dk-callout-body" role="alert"></div>
</div>
```

Try again empties the callout and puts the part's `.dk-loading` line back while the load runs again,
with the callout outside the part's `aria-busy`, so a screen reader holds back nothing the callout
says. A page that waited from its first HTML puts back its waiting statuses instead, as [Try again
after a first load fails](#try-again-after-a-first-load-fails) has it. A failure is put in a moment
after the callout empties, so one that comes back at once is still a change a screen reader hears,
and the same failure is read a second time. Emptying the callout takes away Try again, the control
that had focus, so `useFocusAfterDraw` sends focus to what is loading again, the part's heading,
which takes it by its tabindex of -1. A failure moves no focus, since the alert reads it, and focus
moved as an alert is read would cut it short or read it twice. The next Tab from the heading reaches
Try again.

Once a retry loads, the part says the result once through `useStatus` on the screen's [status
line](#status-line), so it is drawn under a `StatusProvider`, in words that come from what loaded,
such as "Showing 3 products." or "No products to show." The result is a change the visitor asked
for, drawn away from focus on the heading, and the loading line inside `aria-busy` is not heard, so
silence after the heading sounds like a retry still loading. The first load says nothing of its
result, as a region that loads as the page opens says nothing. A load that ends after the part has
left the page draws and says nothing.

<!-- source: products -->

```tsx
import { useEffect, useId, useRef, useState } from 'react';

import { Button, Callout, useFocusAfterDraw, useStatus } from '@jasonsdevspace/design-kit/react';

/**
 * How long a failure waits after the callout empties, so a failure that comes back at once is
 * still a change a screen reader hears.
 */
const SETTLE = 100;

/** What the status line says after Try again, and what the part shows where none loaded. */
const saidOf = (products: number) =>
    products === 0
        ? 'No products to show.'
        : products === 1
          ? 'Showing 1 product.'
          : `Showing ${String(products)} products.`;

type Loading = 'loading' | 'failed' | 'loaded';

/**
 * A part of the page that loads its products, says so when the load fails and offers Try again,
 * drawn under a `StatusProvider`, since it says what a retry loaded on that provider's line. `load`
 * gives the names of the products, and is the same across renders, as a module's own function is,
 * since the first load runs again when it changes.
 */
export const Products = ({ load }: { readonly load: () => Promise<readonly string[]> }) => {
    const [state, setState] = useState<Loading>('loading');
    const [products, setProducts] = useState<readonly string[]>([]);
    const heading = useId();
    const focusNext = useFocusAfterDraw();
    const say = useStatus();
    // Whether the part is still on the page, so a load that ends after it has gone draws and says
    // nothing.
    const mounted = useRef(false);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    const start = (retry: boolean) => {
        setState('loading');
        load().then(
            (loaded) => {
                if (!mounted.current) return;
                setProducts(loaded);
                setState('loaded');
                // A retry's products draw away from focus on the heading, so its result is said,
                // once.
                if (retry) say(saidOf(loaded.length));
            },
            () => {
                window.setTimeout(() => {
                    if (mounted.current) setState('failed');
                }, SETTLE);
            }
        );
    };
    // The first load, whose failure is read where it is and moves no focus, and whose result is
    // not said, as for a part that loads as the page opens.
    useEffect(() => {
        start(false);
    }, [load]);
    const tryAgain = () => {
        start(true);
        // Try again goes with the failure, so focus goes to what is loading again.
        focusNext(heading);
    };
    const failed = state === 'failed';
    return (
        <section aria-labelledby={heading}>
            <h2 id={heading} tabIndex={-1}>
                Products
            </h2>
            <Callout
                tone="danger"
                live="alert"
                title={failed ? 'The products could not be loaded' : undefined}
                actions={failed ? <Button onClick={tryAgain}>Try again</Button> : undefined}
            >
                {failed ? <p>Check your connection.</p> : null}
            </Callout>
            <div aria-busy={state === 'loading'}>
                {state === 'loading' ? <p className="dk-loading">Loading the products.</p> : null}
                {state === 'loaded' && products.length === 0 ? <p>{saidOf(0)}</p> : null}
                {state === 'loaded' && products.length > 0 ? (
                    <ul>
                        {products.map((name) => (
                            <li key={name}>{name}</li>
                        ))}
                    </ul>
                ) : null}
            </div>
        </section>
    );
};
```

#### Edge cases of a callout

**What a page notices of the wait**

The wait is the 100 ms before `Callout` puts the words of a live callout into its live region. A
page may notice three things from it.

The words are seen a tenth of a second before they are read.

A component inside the title or the message mounts twice, once as the words are painted and once as
they go into the live region, while one in the detail or the actions mounts once.

`autoFocus` on a control in the detail or the actions takes no focus, since the control is `inert`
as it mounts. A page's own `focus()` on such a control as it mounts, as from a ref, is refused too,
so it waits until the control is no longer `inert`.

The wait runs for every live callout the client mounts with words, after a client-side navigation
too, since the callout cannot tell a new screen from a message that arrived on the one in sight.

**In a test**

A test that waits for the words by their text finds the painted copy, which goes after the wait, so
it waits for them in the live region, as
`await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Not loaded.'))`. A test
that presses a control in the actions waits for the words in the live region first.

**A callout the server drew**

A callout the server drew keeps its words through hydration and is not read again for them, a part
of the page streamed in late included. Where React gives up on hydrating a part of the page and
draws it again on the client, after a mismatch or an update that reaches it first, a live callout
there waits as one mounted on the client does.

A live callout in a part of the page the server streams in late arrives with its words and keeps
them through hydration, so a `status` there may go unread. A page whose streamed message must be
heard puts the live callout, empty, in the part of the page drawn first, and fills it when the
message is ready, or says it on the status line.

**Giving `live` to a callout already shown, or taking it away**

Giving `live` or taking it away, or a different `live`, while a callout shows its words changes only
the message's role, so the callout stays the same element, focus stays where it was, and the words
stay in sight. Taking `live` away ends a wait. A callout without `live` never waits.

A callout given `live` with words it did not show, as `Saving` becomes `Saved.`, waits as one just
mounted does. Its detail and actions stay the same elements, so an open detail stays open, but they
are `inert` for the wait, so focus in either falls to the page. A page that gives `live` to a
callout someone may be reading gives it new words in a later render.

A detail that changes alone starts no wait. A callout left with nothing to say during a wait is
marked `data-empty`.

### Toast

A toast, also called a snackbar, is a short message that appears over the page, says what just
happened and offers one action, such as Undo, in place of asking before a save or a delete. The
markup holds its live region and its two buttons, empty and hidden, in the group that keeps them
together, and draws nothing until a message is shown. Write it once, on the page from the start:
outside a [content page](#content-pages) or before its last piece, or inside `dk-app-toast` in an
[app's frame](#app-frame).

This page saves a round, and its toast offers Undo:

<!-- example: toast -->

```html
<p>
    Rounds saved:
    <span id="rounds-saved">2</span>
</p>
<button type="button" class="dk-button" id="save-round">Save the round</button>
<div class="dk-toast">
    <p class="dk-toast-message" aria-hidden="true"></p>
    <div class="dk-visually-hidden dk-toast-status" role="log" aria-relevant="additions"></div>
    <div class="dk-toast-buttons">
        <button
            type="button"
            tabindex="0"
            class="dk-button dk-button-text dk-toast-action"
            hidden=""
        ></button>
        <button
            type="button"
            tabindex="0"
            class="dk-button dk-button-text dk-button-quiet dk-toast-close"
            hidden=""
        >
            <span aria-hidden="true">×</span>
            <span class="dk-visually-hidden">Close</span>
        </button>
    </div>
</div>
```

The script attaches the toast once and keeps the function that shows a message, `show`, which it
calls each time something happens:

```js
import { attachToast } from '@jasonsdevspace/design-kit/controls';

const show = attachToast(document.querySelector('.dk-toast'));
const rounds = document.querySelector('#rounds-saved');
document.querySelector('#save-round').addEventListener('click', () => {
    const before = rounds.textContent;
    const round = Number(before) + 1;
    rounds.textContent = String(round);
    show(`Round ${round} saved.`, {
        label: 'Undo',
        onAction: () => {
            rounds.textContent = before;
            show(`Round ${round} is no longer saved.`);
        },
    });
});
```

In React the toast is drawn from the start, so its status line is on the page before it speaks. An
effect attaches it and a ref keeps what shows a message, as [Taking a control
down](#taking-a-control-down) has it:

```tsx
import { useEffect, useRef, useState } from 'react';

import { attachToast, type ShowToast } from '@jasonsdevspace/design-kit/controls';
import { Button, Toast } from '@jasonsdevspace/design-kit/react';

export const Rounds = () => {
    const [saved, setSaved] = useState(2);
    const toast = useRef<HTMLDivElement>(null);
    const show = useRef<ShowToast>(null);
    useEffect(() => {
        if (!toast.current) return undefined;
        const attached = new AbortController();
        show.current = attachToast(toast.current, { signal: attached.signal });
        return () => {
            attached.abort();
        };
    }, []);
    const save = () => {
        const round = saved + 1;
        setSaved(round);
        show.current?.(`Round ${round} saved.`, {
            label: 'Undo',
            onAction: () => {
                setSaved(saved);
                show.current?.(`Round ${round} is no longer saved.`);
            },
        });
    };
    return (
        <>
            <p>Rounds saved: {saved}</p>
            <Button onClick={save}>Save the round</Button>
            <Toast ref={toast} />
        </>
    );
};
```

**`Toast` props**

| `Toast`     | Default | What it does                                               |
| ----------- | ------- | ---------------------------------------------------------- |
| `className` | none    | A page's class, after design-kit's                         |
| `ref`       | none    | The toast drawn, for a page that hands it to `attachToast` |

**What `attachToast` takes and returns**

`attachToast(element)` returns the function that shows a message, with one action or none. Its one
option is `signal`, which takes the toast down.

The function it returns takes the message and, where there is an action, `{ label, onAction }`, the
action's words and what choosing it does. It returns what dismisses that message, which does nothing
once another has replaced it or it has gone.

The message is drawn in the toast and said on its status line, which is out of sight and on the page
from the start, so a screen reader hears it without focus moving. The line keeps the message until
the toast leaves, and is the one copy a screen reader reads, since the words drawn are hidden from
it. The same words shown twice are heard twice.

With an action, the line says its name too, as in "Round 3 saved. Undo is available.", so a visitor
who cannot see the toast learns there is a way back.

**Attaching and taking it down**

A page that takes a toast down while the toast stays on the page, such as on a screen it draws
itself, attaches it as `attachToast(element, { signal })`, as [Taking a control
down](#taking-a-control-down) has it. Taken down, the toast dismisses its message as its Close does
and lets its line go. It takes off its listeners, its observer, its listener on the window's size
and its timer, and takes away a tabindex it added that the page has not changed since.

A toast missing a part is refused at its first attach even with a signal already aborted.

**When it leaves**

A toast leaves when its close button, its action, or Escape with focus in it dismisses it, or the
next message replaces it. One with an action stays until then, since a timer would take the action
away from anyone slower than it. One with no action also leaves after five seconds. The pointer over
it or focus in it holds that wait, and the five seconds start again once neither does.

A message with no action replaces one with an action and its way back, so a page shows one after
another only once the first is done with. More than one action is a dialog's job.

**Where focus goes as it leaves**

When a toast leaves with focus in it, focus goes to the first of these that takes it:

1. The control focus last came into the toast from.
2. The control that had focus the last time a message came with focus outside the toast.
3. The body of the app's frame, or the page's main content where there is no frame or its body takes
   no focus. The `tabindex="-1"` the skip link's markup puts on the main content lets it take focus.

So a keyboard user who moved on from where they were as the message came lands where they left off.
An action runs after the toast has left, so an action that takes away what focus came from moves
focus itself.

The toast's Close and its action carry `tabindex="0"`, which `Toast` draws and `attachToast` adds
where a page's markup has none. Safari focuses a pressed button only where it has a tabindex, so
with one a press leaves focus in the toast, and focus goes back as the toast leaves.

**Reaching the action with F8**

F8 reaches a shown action in one keystroke from anywhere on the page, so a keyboard user does not
Tab through the whole page to get to it, as [decision record
0029](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0029-f8-moves-focus-to-a-shown-toasts-action-and-back.md)
has it.

Pressed with no modifier while a toast with an action is shown, it moves focus to the action.
Pressed again in the toast, it sends focus back by the list above, with the toast still shown. From
the action, Enter or Space chooses it and Escape dismisses the toast, and either way focus goes back
to the control F8 was pressed on. The action carries `aria-keyshortcuts="F8"` while it is shown.

A message leaves focus where it is, so a second Enter on the control that raised it does what it did
the first time. Only where the action has focus and a message with no action takes its place does
focus move, to the toast's Close. Without F8 the action is still in the Tab order, just before
Close, and stays until dismissed. A page whose visitors should learn the key names it where its
keyboard help lives, or in the message's words, which the status line reads.

**Keeping what has focus in view**

When a message arrives, what has focus stays in view, scrolled clear of the toast where the toast,
measured where it comes to rest, would cover it. A control counts as covered only where it meets the
toast across as well as down, so one beside a narrow toast on a wide screen stays where it is. A
control taller than the room above the toast is left where it is too.

**Where it sits**

One toast serves a page. In an app's frame it sits in the frame's place for it, `dk-app-toast`,
floating over the foot of the body just above the dock, and showing it there does not move the dock.
The last thing in the body keeps a margin under it, so its last line scrolls clear of the toast, by
the rows `attachToast` marks on the frame in `data-toast-rows` while the toast floats there and
takes off as it leaves. Where the body is short of room or is not the frame's own child, and on a
short screen, the toast takes a row of its own above the dock instead, as [App frame](#app-frame)
has it.

On a page with no frame of its own it sits at the bottom of the screen, over the page and clear of
the safe areas, in the app's column. While it is shown there, what the keyboard reaches stops short
of it and the page's end scrolls clear of it, by the rows the toast takes, two at least and five at
most. Its attach function marks the rows it measured, one to five, in its `data-rows` attribute as
it shows and while it stays. A message longer than five rows can cover what the keyboard reaches, so
a toast's message is a short sentence.

A page that ends in a tab bar and shows toasts is drawn in the frame, where the toast clears the
bar.

A toast shown while a dialog is open sits under the dialog's scrim, dimmed and out of a screen
reader's reach, so a page shows its message once the dialog has closed.

<details>
<summary>How the toast is drawn</summary>

Shown, the toast is a raised card on `--dk-raised` with an edge in the line color, which forced
colors draw where the shadow is gone. It rises into place over `--dk-duration-medium` as it arrives,
at once for a visitor who asks for less motion. A message that replaces one still shown takes its
place in the card without rising again, since the toast stays shown. A message of a few lines wraps
beside the buttons. Where the buttons do not fit beside the message, as on a phone at a large text
size, with a long action or in a frame narrower than the screen, their group takes the row under it,
at its end, the action and the close button together. A toast written before 0.7.0, with no group,
does so only on a screen under 20rem wide. The close button carries `dk-button-quiet` beside
`dk-toast-close`, and that class alone draws it, so it stays quiet beside the action, and is the
target both ways at every width. Outside a frame the toast sits at `--dk-stack-toast`, over a bar. A
toast does not print.

</details>

#### Edge cases of a toast

**Which place takes focus**

Of the places focus goes to as a toast leaves, the first is passed over where focus last came into
the toast from nowhere. Where none of them takes focus, it still leaves the toast, so it falls to
the page's body in every engine rather than staying on the toast's hidden button.

The toast takes off its shown state before it hands focus back, so the room the sheet keeps under a
shown toast does not scroll the control focus goes to. Where a page's own listener moves focus
elsewhere as the toast hands it back, the toast goes no further down the list and that focus stays.

**Focus as a toast is taken down**

Where focus is in the toast as it is taken down, inside a shadow tree within it or on a control
slotted into it too, it goes where a dismiss sends it. So does focus that has fallen to the body or
to nothing because the page took the toast away with focus in it. Focus a visitor has put anywhere
else stays.

**F8 and the keys around it**

Where none of the places focus goes back to takes it, F8 in the toast leaves focus where it is. F8
with Shift, Control, Alt or Meta, held so that it repeats, or pressed to convert text in an input
method does nothing, and the toast keeps the key's default wherever it moves no focus.

A page needs nothing to give the key to its toast, and the toast listens for it on the document only
while a message with an action is shown. A page's own F8 handler on an element below the document
runs first and wins where it prevents the default, while one on the window or the document may run
after the toast's, so it checks `defaultPrevented`.

On a keyboard whose top row sends media or action keys, a Mac's and many laptops' among them, the
key is Fn and F8, and on a Chromebook Search and the top-row key in its place.

**Keeping a control inside a frame in view**

With focus inside a frame of the page's own origin as a message comes, the control that has focus
there is the one kept in view. The toast measures that control where each frame around it places it,
past the frame's border and padding, scaled across and down as the frame is drawn and cut to what
the frame shows inside its scrollbars, so a tall frame does not hide it. A control the frame has
scrolled out of its own sight is left where it is, and a frame rotated or skewed is measured by its
bounding box.

A frame of another origin, whose controls a page cannot reach, or one where only its body has focus,
is measured whole. One taller than the room above the toast is left where it is.

**Handing focus back into a frame**

The toast reads focus from the page down, into each frame of the page's own origin that has it.
Where focus was inside a frame the last time a message came with focus outside the toast, it goes
back to the control there, inside a frame within that frame too. Focus that comes into the toast
from inside a frame counts as coming from nowhere.

Focus goes to the frame instead where that control is gone, marked off or on a page the frame has
since replaced, and to the frame itself for a frame of another origin. Firefox does not focus a
frame of another origin while a key is being pressed, so a dismiss by keyboard there goes on down
the list, to the body of the app's frame or the main content.

**F8 and a toast attached inside a frame**

Focus inside a frame sends its keys to the frame, so F8 there does not reach a toast on the page.

A toast the page attaches inside a frame of its own origin works in that frame's document as it does
on the page. It stays in the document it was attached in, so a page that moves it into another takes
it down and attaches it again.

**A shown toast drawn again**

A shown toast is drawn from its `data-shown` attribute, which a page that draws the toast again, as
React does when its class changes, leaves alone. `dk-toast-shown` is still set beside it for a page
that reads the class, though such a redraw takes it away while the toast stays shown, so
`data-shown` is the one to read.

**A toast written already shown**

A page that writes a toast already shown into a live frame, with `data-shown` in its markup and no
attach, writes the mark on the frame too, since the body keeps no room without it:

```html
<div class="dk-app" data-toast-rows="3">
    ...
    <main id="main-content" tabindex="0" class="dk-app-body">...</main>
    <div class="dk-app-toast">
        <div class="dk-toast" data-shown="" data-rows="3">...</div>
    </div>
    ...
</div>
```

The value is the toast's `data-rows`, or empty for the two rows a toast with no count keeps. A toast
attached after that takes the mark off as it is dismissed. A picture of a frame needs no mark.

### Disclosures

A disclosure is a `details` and its `summary`, the browser's own, which shows or hides what it holds
when the summary is pressed, by a click, a tap, Enter or Space. A screen reader says the summary's
words and whether it is expanded. Several, one under another, make what is often called an
accordion. The base sheet gives every summary the pointer, the focus ring and
room above and below its words, so it stands at least `--dk-target` tall at any text size,
design-kit's target for anything pressed, with the browser's marker level with its words. It is the
target wide at least, even where a parent shrinks it to its words. A summary that wraps takes that
room once and stands taller by each line it adds. A page's own padding for its summary still wins,
in rules outside any layer or in a layer after `dk`.

A callout can hold one, such as the details of a failure under its message, as the
[callout](#callouts) example does with "What the store returned". A heading that is a summary's
child is drawn inline, so the browser's marker stays on its line rather than on a line of its own
above it. It draws at the summary's own size at every level, no larger than a panel's title, and
its weight sets it apart from a plain summary, so a page picks the level for the outline alone.

### Pills

<!-- example: pills -->

```html
<ul class="dk-pills" role="list">
    <li class="dk-pill"><span class="dk-pill-label">TypeScript</span></li>
    <li class="dk-pill"><span class="dk-pill-label">React</span></li>
</ul>
<nav aria-label="Pages">
    <ul class="dk-pills" role="list">
        <li>
            <a class="dk-pill" href="./" aria-current="page">
                <span class="dk-pill-label">Home</span>
            </a>
        </li>
        <li>
            <a class="dk-pill" href="./tokens/"><span class="dk-pill-label">Tokens</span></a>
        </li>
    </ul>
</nav>
```

A pill is a chip that names something, or a link among others in a row, both `.dk-pill` in a
`.dk-pills` list. A chip has a faint edge in the line color and no states, so it never reads as a
control, and it is no target. A word or two that marks one thing, such as New, is a
[badge](#badges). A link has no edge and steps back in the muted text as the strip's links do, and
the one that is the current page carries `aria-current` and stands on the highlight at the heading's
weight, which forced colors keep. A link pill is the field height, and a thumb's on a phone. The
list keeps room for the focus ring at its sides, its text still on the column's line, and no margin
above or below, so a container's step stands it from what is around it. It keeps `role="list"`,
since Safari drops the role of a list drawn with no markers outside a `nav`. A row that switches
what one part of a page shows, or pages or toggles underlined where chosen, is tabs, below.

A pill's words go in a `dk-pill-label` span, so a word too long for the screen, such as a column's
name in a chip, breaks inside the pill, and a chip with such a word wraps onto more lines inside its
column, on a wide screen too, with corners the target's half. A pill written without it keeps a long
word whole and wider than its place. The label breaks the word on a page without the base sheet too.
Such a page sets `box-sizing: border-box` itself, as the base sheet does, or a plain pill or a link
pill runs past its place by its padding and its edge.

A pill draws in the face of the text around it, and a page sets `--dk-pill-font` for another, such as
the mono face for chips that name languages and tools, on a list by a class of its own or on
`:root, .dk-look` for every pill. It sets a value that names a token on a look as well as the root,
as `tokens.css` sets its own, since a value is worked out where it is set, and a look with a mono
face of its own would otherwise keep the root's:

```css
:root,
.dk-look {
    --dk-pill-font: var(--dk-font-mono);
}
```

<!-- example: removableChips -->

```html
<ul class="dk-pills" role="list" aria-label="Filters on" id="filters-on">
    <li>
        <button type="button" class="dk-pill">
            <span class="dk-visually-hidden">Remove brand</span>
            <span class="dk-pill-label">Acme</span><span aria-hidden="true">×</span>
        </button>
    </li>
    <li>
        <button type="button" class="dk-pill">
            <span class="dk-visually-hidden">Remove price</span>
            <span class="dk-pill-label">Under $50</span><span aria-hidden="true">×</span>
        </button>
    </li>
    <li>
        <button type="button" class="dk-button dk-button-text">
            <span class="dk-button-label">Clear all</span>
        </button>
    </li>
</ul>
```

A removable chip is a `button` pill in a `.dk-pills` list named for what it holds, its words in
`dk-pill-label`, which it needs for its pointer and press states and so a long name breaks inside
it, and a × hidden from a screen reader. Its name says what pressing it does, written out of sight
before the words, so it is "Remove brand Acme" from what the button holds, as the quiet Close is
named, and a browser that translates the page translates the name too. The visible filter is inside
the name, which voice control needs, and naming the facet tells apart two filters alike in different
facets. It stands on the highlight with an accent edge, the field height, and a thumb's on a phone,
and a pointer or a press underlines its words, which forced colors keep. A chip written without the
label shows no state under a pointer or a press.

Once a chip is gone, focus goes to the chip that takes its place, then the one before where it was
the last, or else the heading the list sits under, which carries `tabindex="-1"`. Clear all sends
focus to that heading. A keyboard is never left on nothing, as WCAG 2.4.3 asks. Ask with `moveFocus`
given a function that looks the list up again by its id once the change is drawn, so a list the
page draws anew still finds its chip. Ask in the press's handler only where the chip leaves the list
in that same press. A page that takes it away after a request, once the answer comes, asks once the
new list is drawn, as [Moving focus after a change](#moving-focus-after-a-change) says, since asked
earlier the function would find the pressed chip still there and focus would drop when it goes:

```js
import { moveFocus } from '@jasonsdevspace/design-kit/controls';

const chips = () => document.querySelectorAll('#filters-on button.dk-pill');
document.addEventListener('click', (event) => {
    const chip =
        event.target instanceof Element && event.target.closest('#filters-on button.dk-pill');
    if (!chip) return;
    // Read as the chip is pressed, its place among the chips, before the page takes it away.
    const at = [...chips()].indexOf(chip);
    // The page takes the filter away here, in the same press, and draws the list without it.
    moveFocus(
        () => {
            const left = chips();
            return left[Math.min(at, left.length - 1)] ?? null;
        },
        { fallbacks: ['results-heading'] }
    );
});
```

React asks the same through `useFocusAfterDraw`. On pressing, a screen reader hears nothing from the
chip itself. Focus lands on the next chip and its name is read, "Remove price Under $50, button",
which tells the visitor the one they pressed is gone and where they are, and where the only chip
goes, the heading is read. The change to the results is the page's to say on its status line, such
as "12 results", which a results page already says after any filter change, so the chip adds no live
region of its own. Where focus lands on the heading, a page whose status line would repeat the
heading's words may leave that message out.

### Badges

<!-- example: badge -->

```html
<p>
    Version 2.4.0
    <span class="dk-badge">Latest</span>
</p>
<ul class="dk-rows dk-rows-tiles dk-rows-columns" role="list">
    <li>
        <a class="dk-row" href="/mugs/harbor/">
            <span class="dk-row-text">
                <span class="dk-row-title">Harbor mug</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-badge">New</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">Holds 12 ounces</span>
            </span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </a>
    </li>
    <li>...</li>
</ul>
```

A badge is a small filled label, `dk-badge` on a `span`, that marks one thing with a word or two,
such as New or Sale. It is plain text with no states, so it is never made a link or a button, and it
stays out of a group of buttons. A pill is the right piece for a set of names, a link among others
or a filter that can be removed.

In a line of text it makes the line no taller, and moves to the next line whole where it does not
fit. In a tile it stands on a line of its own between the title and the detail, or on the detail's
line where it is written inside the detail. It is as wide as its words, alone on a line too. Its
words say what it means, never its color or an icon alone, so it reads the same in forced colors,
which draw it as an edge around the words.

In a link tile it goes after the title, with a hidden comma on each side that has words, so a screen
reader pauses there. Its words are part of the link's name, as "Harbor mug, New, Holds 12 ounces".
In a card covered by one link it goes after the heading, outside the link, so it is read with the
card and is not part of the link's name. On a line of its own it needs no commas there, since the
heading and the paragraphs are read apart. Inside a paragraph it takes the hidden comma between it
and the words beside it.

Its ground is the page's text color and its text the page's ground, which hold 4.5 to 1 in both
themes. A page sets others with `--dk-badge-ground` and `--dk-badge-color`, on one badge or a part
of the page by a class of its own. A page that sets the ground sets the text too, and keeps them at
4.5 to 1 in both themes, such as with `light-dark()`, here for a `<span class="dk-badge sale">`:

```css
.sale {
    --dk-badge-ground: light-dark(#a3123a, #ffb3c4);
    --dk-badge-color: light-dark(#fff, #3d0014);
}
```

### Tabs

<!-- example: tabs -->

```html
<div class="dk-tabs" role="tablist" aria-label="Code">
    <button
        type="button"
        class="dk-tab"
        role="tab"
        id="markup-tab"
        aria-selected="true"
        aria-controls="markup"
    >
        <span class="dk-tab-label">Markup</span>
    </button>
    <button
        type="button"
        class="dk-tab"
        role="tab"
        id="react-tab"
        aria-selected="false"
        aria-controls="react"
        tabindex="-1"
    >
        <span class="dk-tab-label">React</span>
    </button>
</div>
<div id="markup" role="tabpanel" aria-labelledby="markup-tab" tabindex="0">…</div>
<div id="react" role="tabpanel" aria-labelledby="react-tab" tabindex="0" hidden="">…</div>
<nav aria-label="Categories">
    <ul class="dk-tabs" role="list">
        <li>
            <a class="dk-tab" href="./" aria-current="page">
                <span class="dk-tab-label">All</span>
            </a>
        </li>
        <li>
            <a class="dk-tab" href="./books/"><span class="dk-tab-label">Books</span></a>
        </li>
    </ul>
</nav>
<div class="dk-tabs" role="group" aria-label="Show">
    <button type="button" class="dk-tab" aria-pressed="true">
        <span class="dk-tab-label">Open</span>
    </button>
    <button type="button" class="dk-tab" aria-pressed="false">
        <span class="dk-tab-label">Closed</span>
    </button>
</div>
```

Tabs are a row of muted words with the chosen one in the page's text over an accent line, each
`.dk-tab` in a `.dk-tabs` row over a rule. Each tab draws the rule along its own foot and stands on
the row's, so a row too wide for its place wraps onto more lines with every tab on a line, the
chosen one's line over it. The classes draw the row, with no React component, since the chosen tab
and its panel belong to the page. The keys come from `attachRoving`, below. The chosen tab carries
the attribute a screen reader already reads for its control: `aria-selected="true"` on a tab,
`aria-current` on a link among pages, or `aria-pressed="true"` on a toggle, each drawn alike. It
keeps the resting weight, so no tab moves as the choice does. In forced colors the chosen tab stands
in the system's selection colors, as the current pill does, and a resting tab keeps its line. A tab
is the strip's height, and a thumb wide and tall on a phone, with a smaller step of padding at its
sides there, so more tabs share a line. Its first word sits in from the rule's end by its padding,
as a pill's does, and a flush row, below, sets its words on the column's edges. A row of links keeps
`role="list"`, as the pills do, and each link fills its item down to the rule.

A tab's words go in a `dk-tab-label` span, so a word too long for the screen, such as a category's
name from a catalog, breaks inside the tab, on a page without the base sheet too. A tab written
without it keeps a long word whole and wider than its place.

A row of toggles where pressing one releases the one that was on is one choice, though a screen
reader hears each toggle as a control of its own and cannot tell that the others let go. The page
sets `aria-pressed="false"` on every other toggle in the row as it sets one to `"true"`, and names
the row with `role="group"` and an `aria-label` that says what the choice is of, such as Show, so a
screen reader hears the row's name before its toggles. Where the choice changes what a part of the
page shows, write tabs with their panels instead, and where it is a value a form sends, radios, as
the theme switch draws its choices.

A row with `role="tablist"` takes the tabs pattern's keys from `attachRoving(row, { onMove })` in
`./controls`, or `useRoving()` in React: one tab in the tab order, the chosen one, and the left and
right arrows, Home and End moving focus along the row, wrapping from one end to the other, with up
and down left alone. `attachRoving` moves focus and the page chooses, since the page owns the
panels. It calls `onMove` for the keys alone, never for a click, so the page chooses a tab on a
click as well, and one whose panel is slow to draw gives no `onMove` and leaves the choice to the
click, which Enter and Space make too. A tab marked off is reached, to hear why, but never handed to
`onMove`, and a click on it reaches the page, which refuses it. Choosing a tab sets `aria-selected`
on each tab and shows the one panel. Every panel stays in the page, the others under `hidden`, so
each tab's `aria-controls` finds its own, and a panel of text alone takes `tabindex="0"`, so Tab
goes from the tab into it. `orientation` sets which arrows move, `'horizontal'` for left and right
alone, `'vertical'` for up and down alone and `'grid'` for each way as the cells are drawn. Left
out, a tablist follows its `aria-orientation`, or moves by left and right where it has none, and any
other group is a grid. `current` is a function that gives the cell the Tab key lands on, for a page
that knows it other than by `aria-selected="true"`. `aria-controls` names each tab's panel. The base
sheet keeps the focus ring on a tab given a tabindex of -1, so the ring follows the arrow keys. A
row attached while it is drawn at no size, in a closed `details`, under `hidden` or `display: none`,
or in a dialog not yet open, places its stop as it comes into sight, so a page can attach it as the
page loads. A row under `inert`, or hidden in a way that keeps its size, places its stop as its
cells next change or are reached.

```js
import { attachRoving } from '@jasonsdevspace/design-kit/controls';

const row = document.querySelector('[role="tablist"]');
const tabs = row.querySelectorAll('[role="tab"]');
const choose = (tab) => {
    if (tab.getAttribute('aria-disabled') === 'true') return;
    for (const each of tabs) {
        each.setAttribute('aria-selected', String(each === tab));
        document.getElementById(each.getAttribute('aria-controls')).hidden = each !== tab;
    }
};
for (const tab of tabs) tab.addEventListener('click', () => choose(tab));
attachRoving(row, { onMove: choose });
```

In React, `useRoving` attaches the row:

```tsx
import { useState } from 'react';

import { useRoving } from '@jasonsdevspace/design-kit/react';

const TABS = [
    { id: 'markup', label: 'Markup', words: 'The markup a page writes.' },
    { id: 'react', label: 'React', words: 'The React a page writes.' },
];

export const Code = () => {
    const [shown, setShown] = useState('markup');
    const choose = (tab: HTMLElement) => {
        const panel = tab.getAttribute('aria-controls');
        if (panel && tab.getAttribute('aria-disabled') !== 'true') setShown(panel);
    };
    const row = useRoving<HTMLDivElement>({ onMove: choose });
    return (
        <>
            <div className="dk-tabs" role="tablist" aria-label="Code" ref={row}>
                {TABS.map(({ id, label }) => (
                    <button
                        key={id}
                        type="button"
                        className="dk-tab"
                        role="tab"
                        id={`${id}-tab`}
                        aria-selected={shown === id}
                        aria-controls={id}
                        onClick={(event) => choose(event.currentTarget)}
                    >
                        <span className="dk-tab-label">{label}</span>
                    </button>
                ))}
            </div>
            {TABS.map(({ id, words }) => (
                <div
                    key={id}
                    id={id}
                    role="tabpanel"
                    aria-labelledby={`${id}-tab`}
                    tabIndex={0}
                    hidden={shown !== id}
                >
                    {words}
                </div>
            ))}
        </>
    );
};
```

#### A tab row on its column's edges

<!-- example: tabsFlush -->

```html
<header class="masthead">
    <h1>Shelf</h1>
    <nav aria-label="Categories">
        <ul class="dk-tabs dk-tabs-on-rule dk-tabs-flush" role="list">
            <li>
                <a class="dk-tab" href="./" aria-current="page"
                    ><span class="dk-tab-label">All</span></a
                >
            </li>
            <li>
                <a class="dk-tab" href="./books/"><span class="dk-tab-label">Books</span></a>
            </li>
        </ul>
    </nav>
</header>
```

`dk-tabs-flush` beside `dk-tabs` reaches past the column by a tab's padding, so the first word of
each line starts on the column's start and a row the page sets at the column's end ends its last
word there, in either direction of writing. The chosen line of the first or last tab, and the row's
own rule where it draws one, run that padding past the column, so the rule and the line start
together. A tab's focus ring is drawn inside it. It suits a column that pads its sides by at least
16px and draws no border at them, such as a page, a band or a masthead, since in a bordered card the
rule would stop just short of the border. In a column the page marks `dk-padded`, which only
promises 4px, the page pads by 16px or leaves the class off. Limits: a short word that opens a
wrapped line after the first sits in the middle of its tab on a phone, and at 1.5 times the text or
more on a screen wider than 48rem the reach stays 16px, so the words stand up to 2px in at 1.5 times
and 8px in at twice, as they do on a phone past twice the text.

#### A tab row on its container's rule

```html
<header class="masthead">
    <h1>Shelf</h1>
    <nav aria-label="Categories">
        <ul class="dk-tabs dk-tabs-on-rule" role="list">
            <li>
                <a class="dk-tab" href="./" aria-current="page"
                    ><span class="dk-tab-label">All</span></a
                >
            </li>
            <li>
                <a class="dk-tab" href="./books/"><span class="dk-tab-label">Books</span></a>
            </li>
        </ul>
    </nav>
</header>
```

Where the row sits at the foot of a container that draws a rule of its own, such as a masthead,
`dk-tabs-on-rule` beside `dk-tabs` draws no rule and stands a pixel lower, so the chosen tab's line
lies over the container's rule and the resting tabs' edges lie on it, rather than two rules
stacking. The container draws its rule as a border of design-kit's 1px line. A container that pads
its foot sets `--dk-tabs-rule-inset` to that padding, on itself or the row, and the row reaches down
through it to the rule. Without it the row stands that far above the rule. Write the value with its
unit, such as `0px`, never a bare `0`, which leaves the row off the rule. The property passes down,
so where another row on a rule nests deeper in that container, the page sets it on that row itself.
The row keeps to that foot in a bar that centers what it holds. It suits a container whose rule sits
right under the row, so a bar where something can wrap under the row, such as a copy button beside
it on a phone, gives the row the room it has left and lets the row draw its own rule instead. In
forced colors the row draws no rule of its own there either, and the chosen tab's mark reaches the
container's.

### Icons

<!-- example: icon -->

```html
<div class="dk-actions">
    <button type="button" class="dk-button">
        <svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14"></path>
        </svg>
        <span class="dk-button-label">Add a player</span>
    </button>
    <button type="button" class="dk-button dk-button-icon" aria-pressed="false">
        <svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
            <path
                fill="currentColor"
                d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"
            ></path>
        </svg>
        <span class="dk-visually-hidden">Favorite game</span>
    </button>
</div>
```

An icon is an inline `svg` with `dk-icon`, one em square so it grows with the text around it, at
twice the text size too. The sheet strokes it in the text's color, at `max(1.5px, 0.125em)` with
round caps and joins and no fill, and keeps that width whatever the drawing's scale, so a path drawn
in a 24 unit box holds its weight at a small size. Forced colors redraw it with the text, in the
system's text or link color. A mark drawn in fill, such as a brand's, writes `fill="currentColor"`
on its path, so it takes the text's color too, and the sheet leaves it with no outline. The sheet
reaches only paths written inside the icon, so a page draws them there rather than through a `use`
of a sprite, whose paths keep a stroke that scales. No icons ship with design-kit, so a page draws
the few it needs in a helper of its own. A button whose face is an icon alone, such as the star
above, adds `dk-button-icon`, which draws its icon at 1.25rem rather than at the button's small
text, so it reads in a square the target wide and still grows with the text. A tab bar's icons are
drawn at 1.5rem. Both are sized by `--dk-icon-size` and stroked at two in twenty four of it,
`max(1.5px, var(--dk-icon-size) / 12)`, so an icon weighs no more than the words beside it.

The words beside an icon go in a `dk-button-label` span, so a word too long for the screen breaks
inside the button. `Button` leaves a button with an icon among its words as the page wrote it, so
the page writes the span. A button written without it keeps a long word whole and wider than its
place.

An icon says nothing to a screen reader. The markup carries `aria-hidden="true"`, which a sheet
cannot set, and `focusable="false"`, and every icon sits beside words, in sight or out of it, so an
icon is never a control's only name. A toggle whose face is an icon alone names itself in a
`dk-visually-hidden` span, as the star above does. An svg `title` is left out, since a screen reader
would say it beside the control's own name.

### Eyebrows

<!-- example: eyebrow -->

```html
<p class="dk-eyebrow">Signed in as a guest</p>
<h2>Your basket</h2>
<p class="dk-eyebrow dk-eyebrow-as-written">Version 2.4.0</p>
<h2>What changed</h2>
```

An eyebrow is a small label over a heading or a group, such as a hero's theme or a list's name, in
the muted text at the caption size and the heading's weight. A plain `dk-eyebrow` is in caps,
tracked by `--dk-tracking-caps` so the caps read at that size. Words that must read as written, such
as a version as npm writes it, take `dk-eyebrow dk-eyebrow-as-written`, which keeps their case and
spaces them as the text the eyebrow sits in, with the size, color, weight and steps of any eyebrow.
The class draws nothing on its own, without `dk-eyebrow`. An eyebrow is text, not a heading, so it
adds nothing to the page's outline, and it has no margin of its own, so in the explainer, a panel,
an app's body or a dialog it stands one of the container's steps from what is above it, and
`--dk-space-1` from a heading after it, or from a title row that starts with that heading, since it
names that heading.

An eyebrow draws in the face around it and the muted text, and a page sets `--dk-eyebrow-font` and
`--dk-eyebrow-color` for others, such as the mono face and the accent, on a part of the page by a
class of its own or on `:root, .dk-look` for every eyebrow. The color is one of the text roles, such
as `--dk-accent`, which holds 4.5 to 1 on design-kit's own grounds, the page's, the card's, a raised
panel's and a callout's, in both themes, and forced colors draw it in the system's text color. On a
ground a page sets, such as a tile's or a band's own, and with an accent a page sets, holding it is
the page's. A page sets a value that names a token on a look as well as the root, as `tokens.css`
sets its own, since a value is worked out where it is set, and a look with an accent of its own
would otherwise keep the root's. A page that sets an accent on one part alone sets the color there
too, or the eyebrows in that part keep the root's accent:

```css
:root,
.dk-look {
    --dk-eyebrow-font: var(--dk-font-mono);
    --dk-eyebrow-color: var(--dk-accent);
}
```

### Breadcrumb

<!-- example: breadcrumb -->

```html
<nav class="dk-breadcrumb" aria-label="Category">
    <ol role="list">
        <li><a href="/">All products</a></li>
        <li><a href="/kitchen/">Kitchen</a></li>
        <li><a href="/kitchen/toasters/" aria-current="page">Toasters</a></li>
    </ol>
</nav>
<h1>Toasters</h1>
```

A breadcrumb, the trail of pages above the one a visitor is on, is a `nav class="dk-breadcrumb"`
around an ordered list of links, the WAI-ARIA breadcrumb pattern. The page names the nav, such as
Category for a shop's trail or Breadcrumb, and writes `role="list"` on the list, as the pills do.
Safari can drop the role of a list drawn with no markers, but keeps it for one in a `nav`, as this
one is. The current page is marked `aria-current="page"`, on its link or on a `span` of plain words,
and a trail may stop at the current page's parent instead, such as one link back to a list of
projects. An item out of sight, such as one hidden until focused, is passed over, so a separator
stands only between two items in sight.

The trail is muted at the small size and wraps onto as many lines as it needs, never scrolling
sideways, a long name breaking inside its item. Between two items the sheet draws a slash, an edge
that leans the same way in either direction, as a typed slash does, so a screen reader never hears
a separator and forced colors draw it as they draw an edge. The links keep their underline, and the
current page takes the page's text and no underline, so it differs by more than its color. Each
link or item is at least 24 pixels square. The trail has no margin of its own, so it stands one of
its container's steps from what is above it, and `--dk-space-1` from a heading after it, as an
eyebrow does, a piece out of sight between them included. The step holds where the heading is the
first child in sight of a title row after the trail, a `header`, a `dk-split` or a `dk-stack`, such
as a row of the heading and its actions. The row then takes the step on its top, and its own
alignment places the heading within it. A section, an article, an aside, a panel, a band, any other
`div` and a row that opens with anything else keep their own step.

A breadcrumb draws in the face around it, and a page sets `--dk-breadcrumb-font` for another, such
as the mono face its eyebrows take, since a trail stands in an eyebrow's place over the title:

```css
:root,
.dk-look {
    --dk-breadcrumb-font: var(--dk-font-mono);
}
```

## Theme switch and copy button

Two of design-kit's controls that do something in the browser: a switch for the theme a visitor
saves, and a button that copies a block's text. Each is markup the components draw, or a page writes
by hand, and a function from `@jasonsdevspace/design-kit/controls` that a page calls on it, which
returns a function that takes it down again. The markup is hidden until it is attached, so a visitor
without script meets no control that does nothing, and the functions set no style, so a page's
policy can refuse every style it did not serve. Nothing runs when the module is imported. One
listener, for the page going out of sight or coming back, which drops a focus request made while the
page is out of sight or before it goes, starts once a piece or a request that reads it loads.

### Theme switch

The theme switch lets a visitor choose dark mode, light mode or the system's setting, and saves the
choice for the site.

<!-- example: themeSwitch -->

```html
<div class="dk-theme-switch" hidden="">
    <span class="dk-theme-switch-name" id="theme-name" aria-hidden="true">Theme</span>
    <button
        type="button"
        class="dk-theme-switch-button"
        id="theme-button"
        aria-labelledby="theme-name theme-button"
        aria-expanded="false"
        aria-controls="theme-choices"
    >
        System
    </button>
    <div
        class="dk-theme-switch-choices"
        id="theme-choices"
        role="radiogroup"
        aria-labelledby="theme-name"
        aria-describedby="theme-note"
    >
        <label class="dk-theme-switch-choice">
            <input type="radio" name="theme" checked="" value="system" />
            <span>System</span>
        </label>
        <label class="dk-theme-switch-choice">
            <input type="radio" name="theme" value="light" />
            <span>Light</span>
        </label>
        <label class="dk-theme-switch-choice">
            <input type="radio" name="theme" value="dark" />
            <span>Dark</span>
        </label>
        <span class="dk-visually-hidden" id="theme-note">
            Your choice is saved for every page of this site.
        </span>
    </div>
</div>
<noscript>
    <p class="dk-theme-switch-noscript">With scripts on, a Theme switch sits here.</p>
</noscript>
```

The switch is its name, Theme, a button for the collapsed form, and a group named Theme of three
native radios, System, Light and Dark, described by a note that the choice is saved for every page
of the site, which a page can word for itself. The name carries `aria-hidden="true"`, since the
button's name and the group's label both take it through `aria-labelledby`, which reads hidden text,
so a screen reader hears it once, as part of each. The note sits inside the group, after its
choices, so it is read with the group it describes, and `aria-describedby` still reaches it while
the group is collapsed out of sight. A switch written by hand puts them the same way. The markup
checks System, as a first visit's switch shows it, so a switch no script attaches, such as one in an
[inert picture](#app-frame), shows a choice. `attachThemeSwitch(element)` takes the switch, or an
element that holds it, checks the choice the page draws in its place, shows the switch, and saves
and draws a choice under the theme contract's key, `system` following the system's scheme. It
follows a choice saved in another tab, a page restored by Back and the reset of a form that holds
it, which would put back the System the markup checks, and where the browser refuses storage it
holds the choice for as long as the page is open. The chosen word is drawn as a pressed button is,
with an edge twice as thick in the accent. The choices keep one row wherever it fits, and wrap onto
as many as they need where the switch's column is narrower, as at a large text size on a phone, so
every choice stays in sight. In a demo's strip and footer, an explainer and its header, a site's
header, a content page, a band, a panel, a callout, an app's bar and body, a dialog or a column
marked `dk-padded`, the switch reaches past the column by the room it keeps for its ring, so its
name starts on the column's line. At a page's bare edge, and on the frame's side of a table's first
or last cell, it stays inside, so nothing scrolls sideways.

In a demo's strip on a screen narrower than 20rem, which is a phone with the browser's text set
larger, three choices at a thumb's target no longer fit the row, so the sheet collapses the switch
to its name and the button, as it does at every width in a [site's header](#site-header), where the
button stands the target tall. The button names the current choice and is heard as the switch's name
and the choice, "Theme System". At rest the button stands on the control's edge with no ground, as a
quiet button does, and takes the pressed look only while its list is open. It is as wide as the
widest of the switch's words whatever the choice, the chosen word in its middle, so the button and
its open list keep one size and place as the choice moves, as a native select does. It is in every
switch's markup and shown by the sheet alone, so the markup is one whatever the width. The name sits
closer to the button than to the choices, so the two fit one row at twice the text size in a wide
font, and the strip's room of one row holds the switch. Where they still do not, as with the wider
text spacing, the button drops under the name and the switch stands a row taller than an empty room.
Only a room handed a copy of the name and the button, the button holding the word that draws widest,
keeps the strip's height then. Pressed, the button opens the group under
itself, over the page, one choice to a row at a thumb's target and focus on the chosen one, so the
arrow keys move the choice without closing it. A choice picked by a pointer closes the group with
focus back on the button, as Escape does, and a tap outside or focus leaving the switch closes it
where it is, while a swipe beside it leaves it open so a touch can scroll to choices below the
screen's edge. At 20rem and wider, and outside a strip or a site's header at any width, the button
stays hidden and the choices keep their row, wrapping as they do outside a strip where the column is
narrower.

`attachThemeSwitch(element, { signal })` attaches a switch once however often it is called before it
is taken down, and taking it down, by the function it returns or by its `signal`, as [Taking a
control down](#taking-a-control-down) has it, hides it again. A switch attached after every switch
was taken down shows, and draws, the choice saved meanwhile, or the one the page holds where the
browser would not save it. Every switch on a page shows one choice, each with radios named for its
own id. The theme is the page's, so a switch belongs on the page and not inside a frame it drives.
After the switch the component draws a line inside `noscript`, "With scripts on, a Theme switch sits
here.", which only a visitor without script sees, and which a page words for itself or turns off
with an empty `noscript`. A page that writes the switch by hand adds the line as it likes. A page
with React attaches the switch in an effect, as below, which runs after hydration, so the words the
switch writes into its button never meet the markup the server drew.

```tsx
import { attachThemeSwitch } from '@jasonsdevspace/design-kit/controls';
import { ThemeSwitch } from '@jasonsdevspace/design-kit/react';
import { useEffect, useRef } from 'react';

export const Settings = () => {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => (ref.current ? attachThemeSwitch(ref.current) : undefined), []);
    return (
        <div ref={ref}>
            <ThemeSwitch />
        </div>
    );
};
```

In a demo's strip it goes in `tools`, with `toolsLabel="Settings"`, so its landmark is not named
Theme as its group is. In a demo's footer it goes in `tools` with no label, as [Page
chrome](#page-chrome) shows. A page that writes the switch by hand writes the button and the group
around the radios as the markup above has them, since the attach function wires the button it finds.
`chooseTheme(choice)` saves and draws a choice from anywhere else on the page, and every switch on
the page shows it. It listens as a switch does, so on a page with no switch a choice saved in
another tab is followed, and one the browser will not save is held on the page. A value that is not
`light`, `dark` or `system` is ignored.

`ThemeSwitch` draws the switch `hidden`, and it stays hidden until `attachThemeSwitch` attaches it.
A switch takes no room until then, so what holds it can grow as it shows. Marked `data-waits`, which
`ThemeSwitch` writes when given `waits`, it keeps its room out of sight on a screen where script
runs, and nothing moves as it shows. Attaching it clears the mark, so a switch taken down leaves no
gap. Without script, and on paper, it takes no room.

- Mark a switch only where the page's script attaches it. Where the script fails to load, or
  `attachThemeSwitch` is given a signal already aborted, the room stays empty, as a marked copy
  button's does.
- The mark keeps the switch's own room, not the space a page's flow puts before a piece, so a marked
  switch goes in a footer, a row or a box, as a [room copy](#keeping-a-parts-room) does.
- In a [site's header](#site-header) the room copy stays beside the switch, and the switch goes
  unmarked. In a demo's strip a switch drawn with the page needs no mark, since the strip's section
  stands a control tall from the start.
- `waits` is for a switch that is in the page, hidden until it is attached. `toolsWaiting` on the
  strip is for switches not drawn yet, and keeps one row of room, or the room of the copy given in
  `toolsRoom`. A [room copy](#keeping-a-parts-room) written by hand does the same for any other part
  a script draws later.

**`ThemeSwitch` props**

| `ThemeSwitch` | Default                     | What it does                                                              |
| ------------- | --------------------------- | ------------------------------------------------------------------------- |
| `id`          | from `useId`                | What the name's and note's ids start with                                 |
| `name`        | the id                      | The radios' name, unique on a page                                        |
| `note`        | where the choice is saved   | What the group is described by                                            |
| `noscript`    | a sentence about the switch | The line a visitor without script reads after the group. Empty draws none |
| `className`   | none                        | A page's class, after design-kit's                                        |
| `ref`         | none                        | The switch drawn                                                          |
| `waits`       | `false`                     | Keeps the switch's room, out of sight, until it is attached               |

#### A picture for each theme

A picture drawn in a light and a dark version, such as a diagram, shows each in its own theme with
`dk-only-light` and `dk-only-dark`. The one for the other theme is gone, out of the accessibility
tree as well, so a screen reader finds one picture. Each follows the theme on the root as the switch
changes it, the system's scheme where the root names no theme, and the light one alone on paper.
The sheet hides the other picture rather than show this one, so the shown picture keeps its own
display, and the rule is important in the `dk` layer, so a page's own display rule on a picture
never shows both.

<!-- example: themePictures -->

```html
<p>
    <img
        class="dk-only-light"
        src="flow-light.svg"
        width="640"
        height="320"
        alt="An order waits its turn behind any order for the same product."
    /><img
        class="dk-only-dark"
        src="flow-dark.svg"
        width="640"
        height="320"
        alt="An order waits its turn behind any order for the same product."
    />
</p>
```

Give both the same `alt`, since they show the same thing, so the words a screen reader says don't
change with the theme. A picture marked `loading="lazy"` is fetched when its theme first shows,
or as the page is printed for the light one, in Chromium and Firefox. Safari fetches both at once.

A picture for the other theme is a piece out of sight, so the flow takes no step from it. The flow
reads the theme the root names, which the theme script always sets, on paper as on screen. Writing
the pair inside an element of its own, such as the `p` above, avoids each of these support limits:

- With no theme on the root, on a page without the theme script, the hidden picture counts as a
  piece, so the shown one written after it, first in what holds it, stands a step low.
- In the dark theme on paper, the light picture prints a step low when the dark one is written
  before it, first in what holds it.
- After another piece out of sight, such as a visually hidden heading, the shown picture takes the
  step it would after any piece, not one that differs, such as the short step under a title.

### Copy button

<!-- example: copyButton -->

```html
<pre
    class="dk-code"
    id="install"
    role="region"
    aria-label="The install command"
    tabindex="0"
><code>npm install @jasonsdevspace/design-kit</code></pre>
<button type="button" class="dk-button dk-copy" hidden="">
    <span class="dk-copy-words">
        <span>Copy</span>
        <span aria-hidden="true">Copied</span>
        <span aria-hidden="true">Selected</span>
    </span>
    <span class="dk-visually-hidden">install command</span>
</button>
<div class="dk-visually-hidden" role="log" aria-relevant="additions"></div>
```

```js
import { attachCopyButton } from '@jasonsdevspace/design-kit/controls';

const block = document.querySelector('#install');
attachCopyButton(document.querySelector('.dk-copy'), {
    source: () => block,
    status: document.querySelector('.dk-copy + [role="log"]'),
});
```

In React an effect attaches it, once the button, its block and the status line are drawn:

```tsx
import { useEffect, useRef } from 'react';

import { attachCopyButton } from '@jasonsdevspace/design-kit/controls';
import { CopyButton, StatusLine } from '@jasonsdevspace/design-kit/react';

export const Install = () => {
    const block = useRef<HTMLPreElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    const status = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const source = block.current;
        if (!source || !button.current || !status.current) return undefined;
        return attachCopyButton(button.current, { source: () => source, status: status.current });
    }, []);
    return (
        <>
            <pre
                className="dk-code"
                id="install"
                role="region"
                aria-label="The install command"
                tabIndex={0}
                ref={block}
            >
                <code>npm install @jasonsdevspace/design-kit</code>
            </pre>
            <CopyButton name="install command" ref={button} />
            <StatusLine ref={status} />
        </>
    );
};
```

`attachCopyButton(button, { source, status, signal })` copies the text of the element `source()`
returns when the button is pressed, read at each press, so a button beside tabs copies the block its
tab shows. Where the browser refuses the clipboard, it selects that text instead. The button says
Copied or Selected for a moment, its three words sharing one cell so it keeps its width, and the
status line says which to a screen reader, with how to copy a selection with the keys or the
device's own command. One status line serves every button on a page, and it is on the page from the
start, since a line added at the moment it speaks may go unheard. Attaching a button again takes its
new `source`, and its new `status` or `say` in place of either, by the rule for whose options apply
that the section linked below sets out, so a page that draws it again with a new source copies from
that one, puts a word shown for the last source back to Copy where the new source gives another
element, and returns the function it returned the first time. Taking a button down, by that function
or by its `signal`, as [Taking a control down](#taking-a-control-down) has it, hides it and puts it
back to Copy.

A page that has a function to speak through already gives it as `say`, in place of `status`, and it
wins where a page gives both. In React that is what `useStatus()` returns, so a screen under a
[`StatusProvider`](#status-line) needs no `StatusLine` or `CopyStatus` of its own for its copy
buttons. A component that has one drops it and its ref, and passes `say` where its effect passed
`status`:

```tsx
import { useEffect, useRef } from 'react';

import { attachCopyButton } from '@jasonsdevspace/design-kit/controls';
import { CopyButton, StatusProvider, useStatus } from '@jasonsdevspace/design-kit/react';

const InstallCommand = () => {
    const block = useRef<HTMLPreElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    const say = useStatus();
    useEffect(() => {
        const source = block.current;
        if (!source || !button.current) return undefined;
        return attachCopyButton(button.current, { source: () => source, say });
    }, [say]);
    return (
        <>
            <pre
                className="dk-code"
                role="region"
                aria-label="The install command"
                tabIndex={0}
                ref={block}
            >
                <code>npm install @jasonsdevspace/design-kit</code>
            </pre>
            <CopyButton name="install command" ref={button} />
        </>
    );
};

export const InstallScreen = () => (
    <StatusProvider>
        <InstallCommand />
    </StatusProvider>
);
```

Each copy button takes a `useStatus()` call of its own. The words said through one call take the
place of the last ones said through it, so a copy that shares a call with a message, or with another
button, can put the other's words out before they are heard. The component that attaches the button
sits under the provider it speaks through, so a copy button in a dialog is attached by a component
inside the provider in that dialog. In plain JavaScript a button given neither `status` nor `say`
copies and says nothing, and since `attachStatus` returns the same function for a line each time, a
copy button there takes the line itself as `status`, which keeps its words apart from the page's.

A page that wants the button to keep its room while it waits, so what holds it does not grow when
it shows, writes `data-waits` on it, as [A tile with actions](#a-tile-with-actions) does. The button
then takes its room out of sight on a screen where script runs, and none without script or on paper.
Attaching it clears the mark, so a button taken down, or hidden again on purpose, takes no room. In
React, `CopyButton` writes the mark when given `waits`:

```tsx
import { CopyButton } from '@jasonsdevspace/design-kit/react';

export const CopyEmail = () => <CopyButton name="email address" waits />;
```

`CopyButton` draws the button `hidden`, and it stays hidden until `attachCopyButton` attaches it.

**`CopyButton` props**

| `CopyButton` | Default  | What it does                       |
| ------------ | -------- | ---------------------------------- |
| `name`       | required | What it copies, read after Copy    |
| `className`  | none     | A page's class, after design-kit's |
| `ref`        | none     | The button drawn                   |
| `waits`      | `false`  | Keeps its room while it waits      |

`CopyStatus` takes `className` and `ref` the same way, its ref the line drawn, for a page that hands
it to a copy button's attach function and has no `StatusProvider`.

#### A copy button for a code block

<!-- example: codeHead -->

```html
<div class="dk-code-head">
    <p class="dk-code-title" id="install-title">Install design-kit</p>
    <button type="button" class="dk-button dk-copy" hidden="" data-waits="">
        <span class="dk-copy-words">
            <span>Copy</span>
            <span aria-hidden="true">Copied</span>
            <span aria-hidden="true">Selected</span>
        </span>
        <span class="dk-visually-hidden">install command</span>
    </button>
</div>
<pre
    class="dk-code"
    role="region"
    aria-labelledby="install-title"
    tabindex="0"
    translate="no"
><code>npm install @jasonsdevspace/design-kit</code></pre>
```

A code block's copy button sits in a `dk-code-head` with the block's title, at the end of the
title's line, and wraps under the title where the line has no room. The block follows the head as
it follows a title on its own. The button is hidden until it is attached, so without script the
head shows the title alone, as an explainer's block does. Marked `data-waits`, it keeps its room on
a screen where script runs, so the head is as tall before the button shows as after.

##### A code block with tabs

<!-- example: codeTabs -->

```html
<div class="dk-code-head">
    <p class="dk-code-title" id="counter-title">A counter</p>
    <div class="dk-tabs" role="tablist" aria-labelledby="counter-title">
        <button
            type="button"
            class="dk-tab"
            role="tab"
            id="counter-markup-tab"
            aria-selected="true"
            aria-controls="counter-markup"
        >
            <span class="dk-tab-label">Markup</span></button
        ><button
            type="button"
            class="dk-tab"
            role="tab"
            id="counter-react-tab"
            aria-selected="false"
            aria-controls="counter-react"
            tabindex="-1"
        >
            <span class="dk-tab-label">React</span>
        </button>
    </div>
    <button type="button" class="dk-button dk-copy" hidden="" data-waits="">
        <span class="dk-copy-words"
            ><span>Copy</span><span aria-hidden="true">Copied</span
            ><span aria-hidden="true">Selected</span></span
        >
        <span class="dk-visually-hidden">counter code</span>
    </button>
</div>
<div>
    <div id="counter-markup" role="tabpanel" aria-labelledby="counter-markup-tab">
        <pre
            class="dk-code"
            role="region"
            aria-labelledby="counter-title counter-markup-tab"
            tabindex="0"
            translate="no"
        ><code>…</code></pre>
    </div>
    <div id="counter-react" role="tabpanel" aria-labelledby="counter-react-tab" hidden="">
        <pre
            class="dk-code"
            role="region"
            aria-labelledby="counter-title counter-react-tab"
            tabindex="0"
            translate="no"
        ><code>…</code></pre>
    </div>
</div>
```

The tabs sit in the head between the title and the copy button and take the room those leave, so
their rule reaches the button. Where the line has no room, the button wraps under the rule at the
head's end, and the title takes a line of its own above the tabs where it needs one. Each block
stays a region named by the title and its tab, inside its tab's panel, since [decision record
0008](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0008-a-scroll-frame-is-always-a-region.md)
keeps every scroll frame a region. The panels share one `div` after the head, so the block stands
the head's short step under it whichever tab is chosen, since the flow passes over one piece out of
sight, not two.

A head may hold tabs without a title. The row is then named by `aria-label` and takes the id each
block's `aria-labelledby` names in the title's place, so the blocks keep their names:

```html
<div class="dk-code-head">
    <div class="dk-tabs" role="tablist" id="counter-tabs" aria-label="A counter">…</div>
    <button type="button" class="dk-button dk-copy" hidden="" data-waits="">…</button>
</div>
<div>
    <div id="counter-markup" role="tabpanel" aria-labelledby="counter-markup-tab">
        <pre
            class="dk-code"
            role="region"
            aria-labelledby="counter-tabs counter-markup-tab"
            tabindex="0"
            translate="no"
        ><code>…</code></pre>
    </div>
    …
</div>
```

The keys are `attachRoving`'s, as under [Tabs](#tabs), and it calls `onMove` for the keys alone, so
the page chooses a tab on a click as well as in `onMove`. The copy button's `source` returns the
chosen panel's block, read at each press, so it copies what the visitor sees, and wherever the page
chooses a tab it attaches the button again, which puts a Copied or Selected still showing for the
last block back to Copy. A page may also rename the button's hidden words for the chosen tab, as the
design-kit site does. Tabs need the page's script, so a page that may run without it writes each
block under a head of its own and builds the tabs in its script, as that site does.

#### A copy button beside a command

<!-- example: command -->

```html
<div class="dk-command">
    <span id="install-name" hidden="">The install command</span>
    <pre
        class="dk-code"
        role="region"
        aria-labelledby="install-name"
        tabindex="0"
        translate="no"
    ><code>npm install @jasonsdevspace/design-kit</code></pre>
    <button type="button" class="dk-button dk-copy" hidden="" data-waits="">
        <span class="dk-copy-words">
            <span>Copy</span>
            <span aria-hidden="true">Copied</span>
            <span aria-hidden="true">Selected</span>
        </span>
        <span class="dk-visually-hidden">install command</span>
    </button>
</div>
```

One command, such as an install line, sits in a `dk-command` with its copy button at the end of its
line, in one frame on a code block's ground, and the button wraps under the command where the line
has no room for both. The command scrolls inside its block rather than widen the page, with the
shade a code block shows at the end it scrolls toward. The block drops its own ground and edge, so
forced colors and paper draw one edge, the frame's. With no title shown, the block is a region named
by a span through `aria-labelledby`, rather than `aria-label`, since the block is `translate="no"`
and a label written on it would not be translated. The span is `hidden`, so a screen reader reading
the page line by line does not hear the name once as text and again as the region's name. The copy
button is marked `data-waits`, so it keeps its room, out of sight, while it waits for its script,
and nothing below the frame moves when it shows. Without script the button takes no room and the
command stands alone, and on paper the button is gone and the command wraps whole. As with any copy
button marked `data-waits`, the room stays empty where the module fails to load or
`attachCopyButton` is given a signal already aborted.

## Status, focus, waits and progress

The pieces that speak on a screen's status line, a refused form, a busy button, progress and a
stepper given one, take turns on it, so what a visitor must hear is said once and in turn. Focus
moves after a change to where a visitor carries on, and to a view's heading on an arrival a press
brought. A wait shows as a busy button, a loading line or progress, by what is known of it. A busy
button is under [Buttons](#buttons), an answer to a press and a failure with Try again under
[Callouts](#callouts), and an empty state under [Rows](#rows).

### Status line

<!-- example: statusLine -->

```html
<div class="dk-visually-hidden screen-status" role="log" aria-relevant="additions"></div>
```

A line written before 0.9.9, `<p class="dk-visually-hidden" role="status">`, still works. On a
`role="status"` line that has no `aria-atomic` of its own, design-kit sets `aria-atomic="false"`, so
each message added is read alone, and it leaves the role as the page wrote it. The markup above is
the one to use.

A status line is what a screen reader hears a message on without focus moving, such as a seat's new
place in a list, a name saved or a copy button's result. It is out of sight, and it is on the page
from the start, prerendered with the screen, since a line added at the moment it speaks may go
unheard. One is enough for a screen, with one more inside a dialog that speaks.

```js
import { attachStatus } from '@jasonsdevspace/design-kit/controls';

const line = document.querySelector('.screen-status');
if (line) {
    const say = attachStatus(line);
    say('Ana moves to seat 2.');
}
```

`attachStatus(line)` returns the function that says a message on the line. It adds each message to
the end of the line a tenth of a second later, as a `<span>` of its own, and takes it out two
seconds after, so a visitor reading line by line finds no old words. A screen reader reads each
message as it is added, and reads nothing again as another is added or one is taken out. The same
words said twice are added twice and heard twice. A part of the page is the function `attachStatus`
returns, each piece that speaks on the line, such as a copy button, and in React each component's
`useStatus` function. A part's words replace only its own earlier words, so of a quick run from one
part only the last is heard, while a message from another part is heard as well. `attachStatus(line,
{ signal })` is taken down by its signal, as [Taking a control down](#taking-a-control-down) has it,
and `StatusProvider` takes its line down the same way as it unmounts. Taken down, the line is let
go: its timers are cleared and the words said or held for it are dropped, so nothing more is said
there, by any piece given the line, until it is attached again. A toast's own line, which the toast
lets go as it is taken down, is attached afresh by the page's next `attachStatus` where the page had
attached it too, and that call takes the old attach down. The function an attach returned says
nothing once that attach is taken down, while a piece given the line itself as its `status` speaks
on the line's next attach, so a page that attaches a line again hands its pieces the new function,
or the line. `useStatus` hands out a function that always speaks through the line's current attach.
A piece's own timers, such as a busy button's wait, still come due, and say nothing there. A
stepper, a form, a busy button or progress given the line speaks on it without attaching it, so none
of them holds the line, and a line a page attaches with a signal is taken down once every signal
holding it has aborted.

Every piece that speaks on a line follows one policy. Words are said at once. Words that change with
each press, such as a count still to enter, ask to settle, as `say(words, { settle: 700 })`, and
wait that long for their words to stop changing, so a screen reader hears the count once the presses
stop rather than every step of it or none. Words the same part says again in the meantime take the
place of those not yet said, so a count still changing is said once, as it ends up. Words from
another part leave them waiting and are said as well, so words that settle follow anything another
part said while they waited. End each message with a period, a question mark or an exclamation
point. Two messages added in one moment can reach a screen reader as one run of speech, and the mark
at the end of each is what makes it pause between them. The same words said twice are heard twice.
Words that must be heard, such as a save's result or the end of a progress, never wait to settle,
and words that settle never drop words already said. A stepper's press words are put in a tenth of a
second after each press, so a quick run of presses is heard once, at its end, and on a page's line
they leave as every message there does.

Words that should give way to a result, such as a progress's steps and its end, or a busy button's
notice that work goes on, ask to be polite, as `say(words, { polite: true })`. Polite words said in
the same moment as firm words are left unsaid, so a result said with them is heard in their place,
and so are polite words said at once while firm words settle. Polite words that settle are held behind another part's firm words settling instead, and said after them. Polite words said while firm words are
being said wait for them to leave and are said then, the last of them alone, so the end of a
progress is heard after a stepper's press or a copy, however many follow, and polite words not yet
put in when firm words come wait for those in turn. Polite words that settle wait out their settle
as well, so a count still changing behind firm words is heard once it holds still. Polite words
given as a function, such as the busy notice, wait for any words on the line, polite ones too, and
are read as they are put in, so they never put out the end of a progress and say nothing once the
work is done.

Words given as a function that throws as it is read, such as a stepper's `words`, are not said. The
line is left free, so polite words waiting for it are said in their turn, and the error is reported
through `reportError`, as an uncaught one is, so the page's own error handling still hears it.

Attached again, a line returns the function it returned first, with its words, unless it was let go
of, as a toast lets its own line go when the toast is taken down, when it returns one afresh. A
stepper speaks on a line of its own inside its field, and the toast on one of its own, so a page
finds its screen's line by a class of its own rather than by its role, which those share.

A screen whose action shows a toast leaves its own line quiet for that action, since the toast says
what happened on its own line and the two would speak over each other. A field's error is not live,
since a form that fails in several fields at once would speak over itself, and a refused form says
one message on the line, as [A refused form](#a-refused-form) has it. While a dialog is open the
page behind it is inert, and a line there is not heard, so a screen that speaks while a dialog is
open puts a line inside the dialog and says its messages there.

React's `StatusLine` draws the line, taking `className` and `ref`, its ref the line drawn.
`CopyStatus` is the same component under the name a copy button's line was given first.

In React, `StatusProvider` draws a screen's line and attaches it, and `useStatus()` returns a
function of the component's own, the same across renders, that says a message on the line from
anywhere under the provider. The line is attached before the effects of the parts under it run, so a part's first
effect is heard, and words said before the line is in the page are held for each component and said
once it is. A
provider inside the dialog element itself takes the calls of the parts inside it on a line of its
own, so they are heard while the page behind is inert. Words said as a dialog closes, such as a
save's result, go through the page's own `say`, since the dialog's line leaves with it. A part with
no provider above it throws.

```tsx
import { StatusProvider, useStatus } from '@jasonsdevspace/design-kit/react';

const Seats = () => {
    const say = useStatus();
    return <button onClick={() => say('Ana moves to seat 2.')}>Move Ana</button>;
};

export const Screen = () => (
    <StatusProvider>
        <Seats />
    </StatusProvider>
);
```

A line worked out from the page's state, such as a count of results, is said by `useSaid(words,
options)`, which takes the words and `useStatus`'s options, `settle` and `polite`, and returns
nothing. It says the words on the nearest provider's line, as a part of its own, each time they
change, and nothing for empty words. Its words, on the line or still waiting to settle or to be put
on it, are dropped once the words change or empty, or the component unmounts, so a count the visitor
has moved past is never said and holds up no other part's words. It speaks when its words change, so
the same words twice in a row are said once. A page that must say the same words again for each
event, such as "Added to basket" for each press, calls `useStatus`'s function from the event
instead. Where it shows the words too, it shows them in a callout without `live`, as
[An answer to a press](#an-answer-to-a-press) has it.
The options are read as the words change, so they may be written inline, and a change to an option
alone says nothing. Words a page draws on a server are said once hydration runs the effect, as on
any first render, so a page that wants nothing said on load starts its words empty and sets them on
the first change. With no provider above it, it throws.

```tsx
import { useSaid } from '@jasonsdevspace/design-kit/react';

const Results = ({ count }: { count: number }) => {
    const words = count === 1 ? '1 result.' : `${String(count)} results.`;
    useSaid(words, { settle: 750 });
    return <p>{words}</p>;
};
```

**`StatusLine` and `CopyStatus` props**

| `StatusLine`, `CopyStatus` | Default | What it does                                                                     |
| -------------------------- | ------- | -------------------------------------------------------------------------------- |
| `className`                | none    | A page's class, after design-kit's                                               |
| `ref`                      | none    | The line drawn, for a page that hands it to `attachStatus` or a piece's `status` |

**`StatusProvider` props**

| `StatusProvider` | Default | What it does                                 |
| ---------------- | ------- | -------------------------------------------- |
| `children`       | none    | The part of the page that speaks on the line |

### Moving focus after a change

When a change takes away the control that had focus or brings a visitor somewhere new, focus goes
where they can carry on, so a keyboard and a screen reader never fall back to the top of the page,
as WCAG 2.4.3 asks.

**Which case calls for it**

| What happens                                                                                            | What moves focus                                           | In React                                      |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------- |
| A press or a key takes away the control it was made on, or draws the control the visitor goes on to     | `moveFocus`                                                | [`useFocusAfterDraw`](#moving-focus-in-react) |
| A press brings a new view, such as the next step                                                        | [`focusOnArrival`](#focus-on-arrival)                      | `useArrivalFocus`                             |
| A change no handler asked for, such as an answer that lands late, takes away the control that had focus | [`keepFocus`](#when-a-later-change-takes-the-control-away) | `useKeptFocus`                                |

Leave focus alone where the control that had it stays and only something beside it changes, and say
the change on the [status line](#status-line). Leave it alone as a visitor chooses in a list, a set
of radios or a row of tabs too. An attached dialog, toast or panel hands focus back itself as it
closes.

**After a press**

`moveFocus(target, { fallbacks })` from `./controls` moves focus to a control, given as an element
or an id, once the change is drawn, one animation frame later, so a control the page draws in answer
to the same press or key is there. Ask in the handler of the press or key that makes the change, or,
where the change waits for an answer, once it is made. Then read `activeOf()` in the press and pass
it as `from`, so focus a visitor has moved while they waited stays where they put it. A heading
takes focus only where it carries `tabindex="-1"`, so the page writes it on `players-heading` here:

```js
import { moveFocus } from '@jasonsdevspace/design-kit/controls';

// Ben's row and its Remove button go, so focus goes to the next player's, then the one before,
// or else the list's heading.
document.querySelector('#remove-ben').addEventListener('click', () => {
    document.querySelector('#ben').remove();
    moveFocus('remove-cy', { fallbacks: ['remove-ana', 'players-heading'] });
});
```

In React, `useFocusAfterDraw` gives the function that asks. The page's `remove` here takes the
player out of its state at once:

```tsx
import { Button, useFocusAfterDraw } from '@jasonsdevspace/design-kit/react';

type Player = { readonly id: string; readonly name: string };

type PlayersProps = {
    readonly players: readonly Player[];
    readonly remove: (id: string) => void;
};

export const Players = ({ players, remove }: PlayersProps) => {
    const focusNext = useFocusAfterDraw();
    return (
        <section aria-labelledby="players-heading">
            <h2 id="players-heading" tabIndex={-1}>
                Players
            </h2>
            <ul className="dk-rows" role="list">
                {players.map(({ id, name }, index) => {
                    const next = players[index + 1];
                    const before = players[index - 1];
                    return (
                        <li key={id} className="dk-row">
                            <span className="dk-row-text">{name}</span>
                            <Button
                                id={`remove-${id}`}
                                aria-label={`Remove ${name}`}
                                onClick={() => {
                                    remove(id);
                                    focusNext(next && `remove-${next.id}`, {
                                        fallbacks: [
                                            before && `remove-${before.id}`,
                                            'players-heading',
                                        ],
                                    });
                                }}
                            >
                                Remove
                            </Button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
};
```

**`moveFocus` options**

The function `useFocusAfterDraw` gives takes the same ones.

| Option          | Default                       | What it does                                                                                                                                                                   |
| --------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `fallbacks`     | none                          | Where focus goes, in order, when the target is gone, hidden, inert, disabled or marked off                                                                                     |
| `preventScroll` | `false`                       | Whether focus lands without scrolling the page, `true` for every place and `'fallbacks'` for all but the target, as [Focus without scrolling](#focus-without-scrolling) has it |
| `from`          | what has focus as it is asked | Where focus was when the change was asked for, for a request made later, such as from an effect                                                                                |
| `signal`        | none                          | An `AbortSignal` that calls the request off before it lands                                                                                                                    |

Where the target is gone, hidden, inert, disabled or marked off, focus goes to the first of the
fallbacks that takes it, and then to the app frame's body or the page's main content, where that
takes focus, as the skip link's `tabindex="-1"` lets it. The target and each fallback are given as
an element, an id or a function that returns the element as focus moves. Each, here and for
`focusOnArrival` below, can be any HTML or SVG element that takes focus, such as a link in an inline
chart.

#### Moving focus in React

`useFocusAfterDraw()` returns a function that moves focus as `moveFocus` does, the same function
across renders. It makes each request once the render it was asked in commits, rather than after an
animation frame alone, so it lands in the animation frame that paints the change.

A page that sets its state after an await, as a save to the browser's storage does, and then asks
finds the control drawn and on, though React draws that state in a task of its own and an animation
frame can come before it. So does a page whose change is drawn by another component.

Ask in a handler, or in an effect with dependencies. After an await in the handler, pass as `from`
what `activeOf()` gave before it. Never ask as the component renders nor in an effect that runs on
every render, since asking renders the component again. Where focus was is read as the request is
asked, inside a shadow root too. A change made in a transition is asked for inside the same
`startTransition`. A change React draws later, in a transition or behind a suspense, can also be
asked for in an effect once it is drawn. A change drawn in another React root is not waited for.

A request takes the place of one the same `useFocusAfterDraw` has not yet landed, so the last asked
for wins, and what it returns calls off that request alone. Between two components that each call
the hook, the first request to land takes focus and the other is dropped, whichever was asked last.
Where both may ask for one change, call the hook once in a component around them and pass both the
function it returns, so the last asked for wins.

One asked as the component first draws, from a ref on its own markup, waits for its render as any
other does.

A request still waiting as its component unmounts is made then, so a row that is removed can send
focus to the next, as [A request as its component unmounts](#a-request-as-its-component-unmounts)
has it.

#### Focus without scrolling

Focus lands where the visitor can see it by default, as the browser scrolls to what takes it.
`moveFocus(target, { preventScroll })` takes `true` to focus the target and every fallback without
scrolling the page. It takes `'fallbacks'` to spare the fallbacks and the walk to the app frame's
body or the main content while the target still scrolls into view. An app frame's body is focused
without scrolling either way, since it scrolls itself. `focusOnArrival` takes no such option, since
an arrival is a new view, and focus landed out of view there leaves a keyboard visitor lost.

Pass `preventScroll: 'fallbacks'` where the target is where the visitor is working but a fallback
may sit far from it, as a closed product hands focus back to its row, or else to the results
heading. The row comes into view, and the heading takes focus without moving the page, so the next
Tab starts from the results. The cost is that focus on a far fallback sits out of view until that
Tab, which then scrolls to the next stop.

Pass `true` only where the target is in view already or the page scrolls to it itself, since focus
out of view shows a keyboard visitor no focus at all, and a magnifier that follows focus has nothing
on screen to follow. Name the nearer places first, the next item, then the previous, then the
heading, as the players above do, so a fallback taken without scrolling is most often in view
anyway:

<!-- source: results -->

```tsx
import { useEffect, useId } from 'react';

import { useFocusAfterDraw } from '@jasonsdevspace/design-kit/react';

/** A product in the results, by its own id and its name. */
export type Product = { readonly id: string; readonly name: string };

/**
 * Search results, each a row that opens its product. As a product closes, the page passes it as
 * `closed`, a new object each time one closes, and focus goes back to its row, or to the results
 * heading where the results changed while it was open and its row is gone. The page draws an empty
 * state in place of results that hold none.
 */
export const Results = ({
    products,
    closed,
}: {
    readonly products: readonly Product[];
    readonly closed: Product | null;
}) => {
    const heading = useId();
    const focusNext = useFocusAfterDraw();
    useEffect(() => {
        if (!closed) return;
        // The row comes into view, and the heading, which may sit far above where the visitor
        // was reading, takes focus where the page is, so the next Tab starts from the results.
        // Focus on the heading is then out of view until that Tab, which scrolls to the next stop.
        focusNext(`${heading}-${closed.id}`, { fallbacks: [heading], preventScroll: 'fallbacks' });
    }, [closed, focusNext, heading]);
    return (
        <section aria-labelledby={heading}>
            <h2 id={heading} tabIndex={-1}>
                Results
            </h2>
            <ul className="dk-rows" role="list">
                {products.map((product) => (
                    <li key={product.id}>
                        <a
                            id={`${heading}-${product.id}`}
                            className="dk-row"
                            href={`/products/${product.id}/`}
                        >
                            <span className="dk-row-text">
                                <span className="dk-row-title">{product.name}</span>
                            </span>
                            <span className="dk-row-sign" aria-hidden="true">
                                ›
                            </span>
                        </a>
                    </li>
                ))}
            </ul>
        </section>
    );
};
```

#### Focus on arrival

A view a press brings, such as the next round or the one a tab bar opens, takes focus on its
heading, so a screen reader says where the visitor is. In React, `useArrivalFocus(key)` returns a
ref for that heading:

```tsx
import { useArrivalFocus } from '@jasonsdevspace/design-kit/react';

export const Round = ({ round }: { readonly round: number }) => {
    const heading = useArrivalFocus<HTMLHeadingElement>(round);
    return <h2 ref={heading}>Round {round}</h2>;
};
```

The hook gives the heading a tabindex of -1 where it has none. It focuses the heading when the view
is first drawn and when the key changes, such as the round on screen. It does so for a visitor's
press on a button or a link, a submit, a file chosen in a field the view removes or files dropped.

A view takes no focus:

- as the page first draws
- after a key that moves or types, such as Tab or an arrow along a row of tabs
- after a press on nothing or on a control that is off
- more than five seconds after the press with focus still on the control pressed, as a view a poll
  brings

The hook's key is a string, a number, a boolean, `null` or `undefined`, compared by value. Change it
on a press or a submit, never as a visitor chooses in a list or a set of radios, which would move
them as they choose, as WCAG 3.2.2 has it.

A row of tabs' panels take no focus on arrival, since a tab keeps focus as its panel changes, so
they leave the hook out.

**Without React**

A page without React calls `focusOnArrival(heading, { from })` from `./controls` as each view draws.
The hook calls it too. The page writes the heading's `tabindex="-1"` itself, and a press made before
this script loads is not heard:

```js
import { focusOnArrival } from '@jasonsdevspace/design-kit/controls';

document.querySelector('#continue').addEventListener('click', () => {
    document.querySelector('#payment').hidden = false;
    focusOnArrival('payment-heading');
});
```

**`focusOnArrival` options**

| Option      | Default                       | What it does                                                                                                                                                    |
| ----------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fallbacks` | none                          | Where focus goes, in order, when the heading cannot take it                                                                                                     |
| `from`      | what has focus as it is asked | Where focus was. A page that removes the control before it calls gives that control, or a view that comes more than five seconds after the press takes no focus |
| `changed`   | `false`                       | Whether the view was already drawn and its key changed, as a press, Back or Forward changes it                                                                  |
| `signal`    | none                          | An `AbortSignal` that calls the request off before it lands                                                                                                     |

A view given `changed` lands with any view first drawn for that press, so the first in the page
still takes focus. A view is dropped as a request to `moveFocus` is, and one asked once the page is
back in sight lands without the views asked before it went. An abort calls off a request not yet
landed, as the function `focusOnArrival` returns does, and a signal already aborted asks for nothing
and leaves the press for another view.

**When a view takes focus**

A view that loads after a press compares focus with where it was at the press. Focus still on the
control pressed moves to the new view's heading. So does focus that fell to the page's body as the
heading that took focus for that press left the page. Focus still on that heading, and focus the
visitor or a script moved since, stays where it is.

A view already drawn takes focus as its key changes only for a press still standing, so a poll or a
timer that changes the key after the visitor's next input, or more than five seconds after the
press, moves nothing.

A loading view that took focus hands it to the view drawn in its place. One that stays on the page
keeps it as the results arrive beside it. So draw the results in its place, or keep the heading and
say the result on the status line.

Views first drawn by one press land together, and the first in the page takes focus, so a view's
title is heard before a section of it. Focus a view placed itself as it drew, as a field with
autofocus does, is never taken.

In a browser with the Navigation API, Back and Forward count as a press for a view whose key
changes, so a view keyed on the address takes focus as the visitor goes back to it, including one a
router draws in a transition or once its data loads. A view they draw for the first time takes no
focus, so focus and scrolling stay where the browser put them. A view whose key changes later, as
what the page fetches arrives, takes none either. In a browser without the Navigation API, Back and
Forward bring no focus, as the accessibility notes say. [The edge
cases](#edge-cases-of-moving-focus) cover fragments and a page's own Back control.

**Files chosen or dropped**

Choosing a file brings focus only where the view it brings removes the field, since a field that
stays is a setting, as a select is. A file chosen through a button that opens a hidden file field
brings no focus, since the field stays. Say the result on the status line, or call `moveFocus` once
the result is drawn.

A drop that carries files counts as a press, but not one into a text field or an editable area,
which is typing, nor one on a zone that is off. A drop zone also offers a file field or a button.

**A view that is slow to arrive**

A view that can take longer than five seconds to arrive also says its arrival on the status line.
After that it takes focus only where its own drawing removes the control pressed, or the heading
that took focus for that press.

A control that leaves first, as a button a status line replaces at once, keeps the five-second
limit, since a view a poll draws later looks the same to design-kit. Give the status line a heading
with `useArrivalFocus`, so the view drawn in its place takes focus at any delay, or say the result
on the status line. Once that heading leaves with no view drawn in its place, no later view takes
focus.

**A view that loads in a later chunk**

A page whose arrival views load in a later chunk, as a lazy route's do, writes
`import '@jasonsdevspace/design-kit/arrival-presses';` in its entry, in markup and in React alike.
The listeners that note the visitor's last press start only once `focusOnArrival`, `useArrivalFocus`
or the `./arrival-presses` entry loads. A press made before then is not heard, so without the import
the press that loads the views brings no focus.

A development server, and a bundler that keeps every module an entry gathers, as Parcel does, load
the listeners on any import, so check focus on arrival in a production build.

#### When a later change takes the control away

`keepFocus(part, target, { fallbacks, preventScroll })` from `./controls` moves focus to the target
once a change no handler asked for takes away the control that had focus inside the part, such as a
filter that an answer landing late removes from the results. It acts where the focused control is
removed, or made `hidden`, `inert` or disabled, by a disabled `<fieldset>` around it too. It acts
too where the part itself, or an element around it, is taken away, hidden or made inert.

```js
import { keepFocus } from '@jasonsdevspace/design-kit/controls';

// The filters an answer redraws. Focus goes to their heading, or else to the results heading.
const filters = document.querySelector('.filters');
keepFocus(filters, 'filters-heading', { fallbacks: ['results-heading'] });
```

The page writes `tabindex="-1"` on both headings, and runs this once the part is on the page.

In React, `useKeptFocus(target, options)` returns a ref for the part and takes the part down as it
unmounts. It reads its target and options from its last committed render as focus lands, so a
function written inline on every render is never attached again. The page draws `results-heading`,
with a `tabIndex` of -1, outside the part:

```tsx
import type { ReactNode } from 'react';

import { useKeptFocus } from '@jasonsdevspace/design-kit/react';

export const Filters = ({ children }: { readonly children: ReactNode }) => {
    const filters = useKeptFocus<HTMLDivElement>('filters-heading', {
        fallbacks: ['results-heading'],
    });
    return (
        <div className="filters" ref={filters}>
            <h2 id="filters-heading" tabIndex={-1}>
                Filters
            </h2>
            {children}
        </div>
    );
};
```

**`keepFocus` options**

`useKeptFocus` takes all but `signal`.

| Option          | Default | What it does                                                            |
| --------------- | ------- | ----------------------------------------------------------------------- |
| `fallbacks`     | none    | Where focus goes, in order, when the target cannot take it              |
| `preventScroll` | `false` | Whether focus lands without scrolling the page, as `moveFocus` takes it |
| `signal`        | none    | An `AbortSignal` that ends the watch                                    |

**Where focus goes**

Once the control goes, focus goes to the target, or else the first fallback that takes it, then the
app frame's body or the main content inside the part's own root, so a widget never sends focus out
to its host page. Where none of them takes focus, focus stays on the page's body.

The target and each fallback take what `moveFocus` takes, an element, an id or a function, read as
focus lands. An id is looked for from the part outward, so a widget in a shadow root finds its own
heading.

The function `keepFocus` returns takes the watch down, as aborting its `signal` does, and a part
watched again joins its watch and runs on the newest holder's target and options, as the other
controls do.

**Which place to name**

Name as the target the nearest container or control that outlives the change, such as the filter
group's heading, and the page's heading as a fallback. A sighted keyboard visitor's next Tab from
the body goes on near where the control was, and a far heading costs them their place. Where the
same answer says something on the status line, let the target's name carry what changed, as a
heading that reads "Results, 12 found" does, since a reader may drop a status said as focus moves. A
target given `preventScroll` must already be in view, or the page answers for WCAG 2.4.11 itself.

**When it lands**

`keepFocus` reads the page once, a task after the second animation frame that follows the change,
and lands only where focus is still free: on the page's body, or on the place its last landing put
it while that stands in, as below. It lands nothing where focus has moved, a pointer has been
pressed or the page has been out of sight since the change.

So a `moveFocus`, a `useFocusAfterDraw` request or a view's arrival for the same change lands first,
an arrival asked from the effect of a transition's render among them. A visitor who moved focus
keeps it where they put it, whether they left the part before the change or moved during the wait,
and one who clicks a blank area during the wait stays on the body.

The focus it lands stands in for a later request until the visitor's next key or pointer press, or
for one second. A design-kit request asked by then still takes it, so an arrival whose effect comes
later still reaches its heading, and a reader who reads on without moving focus, in browse mode or
by swiping, is never pulled back by a request that comes long after.

Where the control goes while the visitor is in another window, with the page still in sight, focus
lands as the window comes back.

**When the whole part goes**

Name a fallback outside the part, such as the place that takes its role in the new layout or the
page's heading, since the places inside it go with it. A move the page, a dialog or a view's arrival
makes for the same change lands first, and the part's own then moves nothing.

In React, as its component unmounts with focus inside the part, or a Suspense boundary or a hidden
`Activity` hides it, focus goes to the first of the target and fallbacks that outlives the part,
read as focus lands.

Where the page takes the whole part away with focus inside, or an element around it, focus goes to
the first place that outlives the part: its target and fallbacks, then those of each watched part
around it, then the app frame's body or the main content. The parts around it are those it sat in
the last time focus was inside it on the page. Their targets and fallbacks are read as focus lands,
and so is a main content drawn anew.

**What is not watched**

Some changes are not watched. A page most often meets two cases, and [the edge
cases](#edge-cases-of-moving-focus) list the rest.

A control, or an element around the part, hidden by a class or a style is not seen, since only
`hidden`, `inert` and `disabled` are watched. Every engine drops focus from such a control to the
body as it stops being drawn, and the watch lets it go, so nothing moves then or on a later change.
A page that hides one that way moves focus itself. Where focus is inside, it calls
`moveFocus('results-heading')` in the task that adds the class, and leaves out the `from: null` of
the example here, since focus is still on the control as that request lands.

Once the page stops the watch, nothing moves for the part, even where the page took it away just
before. So a page whose components stop their watches as they go, in a custom element's
`disconnectedCallback` or a framework's unmount, asks `moveFocus` just before the removal, while
focus is still inside. It tries its target and fallbacks, then the app frame's body or the main
content around the target, and does not walk the watched parts around. The example's `from: null`
has it land only once focus has fallen to the page's body, and `results-heading` carries
`tabindex="-1"`. A React page uses `useKeptFocus` instead, which lands as its component unmounts.

```js
import { moveFocus } from '@jasonsdevspace/design-kit/controls';

const filters = document.querySelector('.filters');
if (filters.contains(document.activeElement)) moveFocus('results-heading', { from: null });
filters.remove();
```

#### When a request lands

Focus a visitor has moved since the request is left where they put it. A request takes focus only
while focus is free, which is while it is:

- where it was when asked, inside a frame, an `<iframe>`, of the page's own origin too
- on the page's body, as it is once the control that had it is removed, or where Chromium drops
  focus from a frame the page hides while a request asked inside it waits
- on the body of a frame focus was in
- where design-kit has handed it back since, as a toast, a dialog or a panel does as it closes and a
  stepper as it is taken down
- on what the browser hands it to as a dialog closes, until the dialog's close is handled
- where a watched part moved it, until the visitor's next key or pointer press or for one second, as
  [When a later change takes the control away](#when-a-later-change-takes-the-control-away) has it

A request made while the page is out of sight, or before it goes, is dropped, so focus does not jump
when the visitor comes back. So is one whose animation frame comes more than ten seconds late, as
one the browser holds back out of view can. One a long render holds on a page in sight for less
still lands.

Each request is new, so the same control asked for twice is focused twice. Where two `moveFocus`
requests wait at once, the first to land takes focus and the other is dropped, so a page calls off
the one it no longer wants. The function `moveFocus` returns calls a request off before it lands, as
aborting the `signal` it is given does.

#### Edge cases of moving focus

Most pages meet none of these. They are for a router, a widget in a shadow root, a page with frames
and a part whose places nest.

**Back, Forward and fragments**

Back and Forward count as a press in a browser with the Navigation API, and the first views they
draw spend that press. Where Back draws no view that asks, the press stands as any press does, until
the visitor's next input or for five seconds with focus still where it was, so a view whose key
changes in that time takes focus.

A link or a button that changes the fragment stays its own press, so the view a hash router draws
for it takes focus, and Back and Forward between fragments count as Back and Forward. A fragment or
an address a script sets with no input brings no focus.

A Back control on the page that goes back as it is pressed stays its own press, so the view it draws
takes focus as for any press. One that goes back after a moment, as after a save, brings no focus to
a view drawn for the first time, so the page moves focus itself there.

**Arrivals inside shadow roots and frames**

Views one press draws are ordered as the page draws them, through shadow roots, so where one of them
sits inside a shadow root and another outside it, the first in the page takes focus in every engine.
Where focus was is read inside an open shadow root too, so a press on a widget's own button there
brings focus to the heading. So does a press inside a closed one once design-kit has read focus
there, as [Where focus can be](#where-focus-can-be) has it.

The presses and keys heard are:

- the page's
- those inside each closed shadow root design-kit has read focus in
- a submit or a file chosen inside each open shadow root focus has entered, a key or a click has
  passed through or design-kit reads focus through a node in
- those inside each frame of the page's own origin that holds a piece, and each frame around it out
  to the page, for as long as the piece is attached, as React Aria hears a frame only once a
  component asks from it

The listeners are for keys, clicks, submits, changes and drops on the document and on that of each
frame of the page's own origin a piece is attached in, and on the window for focus entering a frame.
They are for Back and Forward too, where the browser has the Navigation API. A change counts only as
a file is chosen, and a drop only where it carries files. Once they start, they hear the frames the
pieces attached before them sit in.

A piece holds its frame by its attach, and `useArrivalFocus` by its heading while it is drawn. So a
press on a control inside such a frame brings focus to the heading of the view it opens, and a key
that moves or types inside one leaves no press standing, as on the page.

Focus going on from such a frame into a frame of another origin or a frame holding no piece clears
the press, and so does the frame going on to another page, since the visitor is there now. A frame
of the page's origin inside a frame of another origin is not heard even with a piece attached in it.
A piece's element moved into another document after its attach is taken down and attached again,
since it is heard in the documents it sat in as it was attached.

A frame that holds no piece, a frame of another origin and one sandboxed without `allow-same-origin`
are not heard. A frame inside a closed shadow root is heard while a piece is attached in it, but
focus there reads as the root's host to the page, so where focus enters it from the page a standing
press is cleared as for an unheard frame.

Where focus enters an unheard frame from the page after a press there, by a click, a key, the page's
script or the frame's own, the press is cleared, so a view that arrives leaves focus in the field
the visitor moved to inside the frame, and a press inside such a frame brings no focus to the view
it opens, as a click in an iframe editor's content does not. The visitor stays where they were, and
the view is there when they read on. A `moveFocus` the page calls for a press inside such a frame
still moves focus, since the page cannot see the visitor move inside it.

Focus a page script moves into a frame that holds a piece leaves the press standing, since the next
input there is heard, though the view leaves focus there, as it leaves focus a script moved
anywhere. Once the last piece in a frame is taken down, a press made there, or standing while focus
is there, is cleared, since an input there goes unheard from then on. A press in a frame the press
itself takes from the page, as an overlay's Continue does, still brings focus to the view it opens.
In Firefox, a page script that moves focus to the page just after focus enters a frame clears the
press.

A mousedown on the scrollbar of a frame of another origin leaves the press standing in Chromium and
WebKit, as a scroll on the page does. Firefox, where scrollbars are drawn over the content, may take
it as a click in the frame and clear the press. Since a heading that takes no focus is not read out,
a page whose views can arrive while focus is in a frame says each view's arrival on the [status
line](#status-line) as well.

**Kept focus in nested parts and unwatched changes**

A control that already has focus as the part is watched, by autofocus or a script, counts as one
focused later does, and a part inside a frame of the page's own origin lands in that frame.

Where watched parts nest, the innermost one around the control keeps it, and the walk goes on from
the inner part's places to the target and fallbacks of each part around it, then to the app frame's
body or the main content. An inner watch the page stopped before a later change leaves that change
to the watched part around it, which lands on its own places.

Inside a view transition held for fonts or images, a ref made afresh on each render, such as one
merged inline, is decided by whether the part is still drawn, so a render that hides an element
around it by a class or a style with focus inside moves focus off the blank body, where a stable ref
does not.

Focus inside a closed shadow root outside every watched part in that root, a move of focus inside an
open shadow root between two controls outside every watched part in that root, a part or frame moved
to another document, a change inside a host's shadow tree the part is slotted through, a control
hidden by a class or a style, an `inert` set outside the shadow root the control is in, and a move
that takes the control out and puts it back are not watched, and focus stays where the browser
leaves it. A loss while the window lacks focus moves focus as the window comes back.

In more detail, with other cases as rare:

- A control a click leaves without focus, as Safari and Firefox on macOS leave a button, was never
  kept, so nothing moves for it.
- An `inert` set outside the shadow root the control is in lets the control go without moving
  focus, so a later removal moves nothing either.
- A `slot` attribute set on the control or an element around it, or a shadow root attached to an
  element around it, is not seen.
- A child added or taken away near the control, with the control still on the page, leaves it held
  without reading its style. So a child change that stops the control being drawn without taking it
  away, as a slot's assigned nodes changing or a new first summary putting the control into a
  closed `details` element's content, goes unseen until the next focus move.
- Changes made in one task are seen together, so a part moved and removed at once lands from where
  it was before the move.
- A part outside a closed shadow root hears focus inside it as the root's host, so a removal inside
  the root, or one of the three attributes set there, is seen only by a watched part inside it.
- A move of focus from one control to another inside an open shadow root is heard only inside that
  root. Where neither control is in a watched part inside the root, a part outside it moves nothing
  if the second control alone then goes.
- A part inside a frame is watched in the frame's document, so nothing moves where the page removes
  the frame.
- A script that moves focus while the window lacks focus fires no event in Chromium, so the watch
  reads focus again as the window comes back, and a loss read then lands only where focus is still
  free.
- A focused part moved into a shadow root by `moveBefore` crashes the page in Chromium 159 and
  Chrome 158, with or without design-kit on it, so a page does not make that move.

##### An id inside a shadow root

An id is looked for in the root where focus was when the request was made, then in each root around
it, out through the hosts to the page, so a widget drawn inside a shadow root finds its own control
before an element of the page around it that shares the id, and a widget's own button that asks for
a heading in the page's markup finds that heading.

An id the widget's root does not hold as the request lands is looked for in the page ahead of the
fallbacks, so a widget asks for a control it may not have drawn yet by passing the element or a
function that returns it, not its id.

Focus inside a closed shadow root reads as its host, so a request asked there with no `from` looks
from the root the host sits in and finds no id inside the closed root, though `useFocusAfterDraw`
given its target as an element inside the root reads where focus was through it, so its fallbacks
given as ids are found there. A widget in a closed root passes its own control as an element, not as
an id, and may give its own control as `from`, which the request reads inside the closed root, so it
lands while focus stays on that control.

The form's refusal, a stepper and progress find the errors, hints and labels they read in their own
element's root alone. A panel is found from its button's root outward, as an id is here, and listens
on the document the button sits in. `activeOf()` from `./controls` returns what has focus, for a
page that asks later and passes `from` itself. It follows focus into each open shadow root that
holds it, and gives the host of a closed one.

A request keeps where focus was inside a frame of the page's own origin as well, and compares where
focus is as the document it was in sees it, while that document is still the one its frame shows: a
move between two controls of that frame counts as the visitor's, a body no one can type in, of that
document or of the page around it, counts as free, and focus elsewhere counts as moved, so focus a
visitor put in another frame's blank space or an editor's body stays theirs. Where the frame has
left the page or loaded another page since, the request compares as the page sees it, with focus in
the frame read as the frame. A request's id and the app frame's body or main content it falls back
to are looked for from the page's view of where focus was, the frame where focus was in one, whether
the page passes `from` or not, so a request asked with focus in a frame finds its id on the page,
from the root the frame sits in outward, a shadow root around the frame first.

##### A request as its component unmounts

Give a request asked as its component unmounts no signal that the unmount aborts, so it still lands.
A request still waiting when the component unmounts, or when an `Activity` hides it, is made then,
with where focus was read as it was asked, so a row that asks for focus on the next as its press
removes it moves focus there, at once, after an await, from a timer or in a transition. Nothing at
unmount calls a request off, only what it returned or a newer request. It lands only where focus is
still where it was or has fallen to the page's body, so a visitor who moved on keeps their place.

React tells the hook nothing of which update unmounted the component, so a request in a transition
an urgent update overtook lands before the transition draws, and goes to its fallbacks where the
transition draws its target.

A request asked after the component has gone, as a panel that closes itself and then asks after an
await, waits an animation frame and is made then, taking focus only from the page's body, whatever
`from` it was given, and only where its target is in sight, so a visitor already on the next screen
is left where they are. It still finds an id in the root where focus was as it was asked, or where
the `from` it was given is, then in each root around it out to the page. Focus has most often fallen
to the page's body by then, so a widget drawn inside a shadow root passes `from`, an element still
in that root, to find its own control, and with no `from` an id is found there only while focus is
still in that root. One whose target an `Activity` hides with the component is held until the
component shows, and is made then.

### Where focus can be

The pieces read focus on the page, in an open shadow root, in a frame of the page's origin, in a
frame inside an open shadow root, in an open shadow root inside a frame, and in a frame whose next
page has not yet arrived. In each of those places a dialog and a toast hand focus back to the
control that had it, `moveFocus` lands, `keepFocus` moves focus from a control taken away inside
the part it watches, but for the changes it does not watch, `focusOnArrival` focuses a view's
heading after a press there, in a frame only where it holds a piece, and a view that arrives after
the visitor moves on from a press into a field there leaves them in it. A stepper going read only
or taken down, a form's refusal, a grid of cells, a table's pinned column, a theme switch and the
React hooks, drawn in any of those places, work there as they do on the page, and so does a panel
drawn in a frame or beside its button inside an open shadow root. That holds in Chromium, Firefox
and WebKit.

Once a frame has loaded its next page, the control that had focus in it has gone with the page it
left, so a toast hands focus back to the frame, and so does a dialog whose `returnTo` gives nothing
that takes focus, and a view that arrives leaves the visitor in it. Where the page takes a frame
away while a dialog or a toast is open, or removes the control a dialog was opened from, they hand
focus to the frame the control sat in while that frame is still on the page, and otherwise to the
app frame's body or the main content.

A page sees focus inside a closed shadow root as the root's host, while a piece drawn inside the
root reads focus there through the element it holds. So a dialog, `moveFocus`, `keepFocus` on a part
inside the root, a view that arrives after the visitor moves into a field there, a panel, a stepper
going read only or taken down, a form's refusal, a grid of cells, a table's pinned column, a theme
switch and `useRoving` drawn inside the root work there as they do on the page, and so do
`useFocusAfterDraw`, `useFormRefusal` and `useArrivalFocus`, which read where focus was through
their target where it is an element, the form a refusal is for, or their heading once it is drawn. A
`keepFocus` part outside the root hears focus inside it as the host, so it keeps a control there
only through a watched part inside the root.
So a visitor who moves to another control in the same closed root before one of them lands is left
there. A target given as an id or a function reads focus as the host, as does focus inside another
closed root or one nested in the widget's own, so a move made there before the request lands is read
as no move. A toast on the page hands focus back to the host, which takes no focus, so focus goes on
to the main content. A press inside the root is heard once design-kit has read focus there, as a
piece in it does when it opens, closes or is asked for focus, a hook does when it asks, and
`useArrivalFocus` does as its heading is drawn. A view that press draws for the first time reads
where focus was through the control pressed, so its `useArrivalFocus` heading takes focus and a
visitor who moves on first is left where they went. The first press in a widget design-kit has not
read focus in yet reaches the page as a press on its host, which is no control, so the view it
brings takes no focus.

A page sees nothing inside a frame of another origin. A dialog or a toast hands focus back to the
frame rather than to the control in it, and Firefox, which will not focus such a frame from a key,
takes a toast dismissed by Enter on to the main content. A press inside the frame is never heard,
so the view it brings takes no focus, while `moveFocus` still lands and a view that arrives after
the visitor moves into a field there leaves them in it. A page cannot draw a piece inside one.

Focus inside a frame of the page's origin held by a frame of another origin reads as that outer
frame, as the page reads it, since the page cannot reach into the outer frame. A dialog or a toast
hands focus back to the outer frame rather than to the control inside, and a press there is not
heard.

Where `Element`'s prototype has no `checkVisibility`, as under jsdom in a page's unit tests, the
controls approximate it from what needs no layout: display, visibility, `content-visibility`, closed
details and the slots of open shadow roots. They read an element as out of sight when it is off the
page, or in a document with no window, which draws nothing, when it or an element around it has
`display: none`, which `hidden`, a closed dialog, React's hidden Activity and, under a jsdom whose
sheet hides one as jsdom 31's does, a closed popover give it, when it has `display: contents`
itself, which a slot has, though its children still draw, but not when it is the root, which CSS
draws as a block, when an element around it has `content-visibility: hidden`, which
`hidden="until-found"` gives it, when it sits in a closed details after its first summary, when it
is a child of a host with an open shadow root that no slot takes, or a slot's own content where
something is slotted into it, or, where the browser's check would read it, when its `visibility` is
hidden. Around an element means through the slot that draws it and out to a shadow root's host. A
closed shadow root is not read, so a host's child reads as drawn there. A page's unit tests need no
shim for it, and a page that needs to know exactly what is drawn tests it in a browser.

Where the window has no `ResizeObserver`, as in jsdom, the roving group, the toast, the site header,
the pages list and the contents list attach and work without a stub, and watch no size. Where it has
no `IntersectionObserver`, as in jsdom too, the contents list attaches without a stub and marks no
section from scrolling. jsdom opens no popover, so a panel under its button attaches and never opens
there. Under jsdom a control hears no size change, so the site header measures once as it attaches,
the pages list does not close as its button stops being drawn, and a roving group attached out of
sight takes its stop only once a cell is clicked or focused, which leaves Tab passing over the group
until then.

A form control named after a property of the DOM, such as `children`, `matches`, `elements` or
`parentNode`, takes the place of the form's own property of that name, as the HTML standard warns.
Such a form is not supported, except that no walk up the page from a control inside it hangs. An
element the document names after one of its own properties, such as `activeElement` or `nodeType`,
can still make design-kit throw or misplace focus, but never makes it hang.

### A part of the page that is loading

<!-- example: loading -->

```html
<article aria-labelledby="product" aria-busy="true">
    <h2 id="product">Product</h2>
    <p class="dk-loading">Loading the product.</p>
</article>
```

A part of the page waiting for its content, such as a product on its way, carries
`aria-busy="true"` while it waits, so a screen reader holds off reading it half drawn, and holds a
`.dk-loading` line that says what is coming. The page puts the line in with the mark, since the
line's wait is timed from when it first matches. The line shows only once the wait outlasts
`--dk-wait`, 400ms, so a fast answer shows nothing. The wait is a delay rather than a motion, so it
stands under reduced motion and in forced colors. The line is words in the muted text, with no
spinner, since its words already show what is happening. To keep the room the content will take,
so nothing below it moves when it comes, the page writes a copy of it in its place, as [Keeping a
part's room](#keeping-a-parts-room) has it:

<!-- example: loadingRoom -->

```html
<article aria-labelledby="product-facts" aria-busy="true">
    <h2 id="product-facts">Product</h2>
    <div class="dk-room">
        <div class="dk-room-copy" aria-hidden="true" inert="">
            <dl class="dk-terms">
                <div>
                    <dt>Price</dt>
                    <dd>$24</dd>
                </div>
                <div>
                    <dt>Ships</dt>
                    <dd>In two days</dd>
                </div>
            </dl>
        </div>
        <p class="dk-loading">Loading the product.</p>
    </div>
</article>
```

The `dk-room` holds the copy and the line, under the heading, which stays as the content comes. The
line draws over the copy and is shorter than it, so the part keeps the content's height while it
waits, as [Keeping a part's room](#keeping-a-parts-room) says. When the content comes, the page
draws it in the room in place of the copy and the line.

Once the content is drawn, the page takes the line out and the mark away in one change, since the
line shows at once the moment the mark goes. Where the wait fails, the page puts a danger callout
with a way forward in the line's place and takes the mark away, so the line never stays up.

The line is out of the tree a screen reader reads while it waits, and is not live, so nothing is
heard of it. Where the wait follows a visitor's own action and focus stays where it was, the page
says the line's words on the screen's status line once the wait outlasts `--dk-wait`, then says the
result. Said as a function with a settle of the same wait, the words are dropped where the load
finished first, as a busy button's are, and the result said after them takes their place:

```tsx
import { type ChangeEvent, type ReactNode, useRef } from 'react';

import { waitOf } from '@jasonsdevspace/design-kit/controls';
import { SelectField, useStatus } from '@jasonsdevspace/design-kit/react';

/**
 * Drawn under a `StatusProvider`. `load` gives the words that say how the load ended, a failure's
 * too, so it never rejects. `children` are the products, or while they load their loading line in a
 * region marked `aria-busy`, which it waits in.
 */
export const SortProducts = ({
    load,
    children,
}: {
    readonly load: (by: string) => Promise<string>;
    readonly children?: ReactNode;
}) => {
    const say = useStatus();
    const newest = useRef(0);
    const results = useRef<HTMLDivElement>(null);

    const sort = (event: ChangeEvent<HTMLSelectElement>) => {
        newest.current += 1;
        const mine = newest.current;
        let loading = true;
        // Settled for the --dk-wait the products' loading line waits by.
        say(() => (loading ? 'Loading the products.' : null), {
            settle: waitOf(results.current ?? event.currentTarget),
        });
        void load(event.target.value).then((words) => {
            loading = false;
            // A choice made since then says its own result.
            if (mine === newest.current) say(words);
        });
    };
    return (
        <>
            <SelectField label="Sort by" onChange={sort}>
                <option value="relevance">Relevance</option>
                <option value="price">Price</option>
            </SelectField>
            <div ref={results}>{children}</div>
        </>
    );
};
```

A region that loads as the page opens says nothing, since a visitor arriving finds it as they read.
A button that starts the wait is [busy](#a-busy-button), not loading, and a wait with a known amount
is progress.

A part that focus lands on while it waits, such as a product view a link has just opened, is named,
since its line is out of the tree for the wait and some screen readers hold back a busy part's
content. A heading names it where the title is known, as in the section's first example. Where
nothing better is known, an article may be named by its loading line with `aria-labelledby`, since
a name may come from a hidden element pointed to directly, and takes `tabindex="-1"` so the page
can move focus to it:

<!-- example: loadingByLine -->

```html
<article aria-labelledby="product-loading" aria-busy="true" tabindex="-1">
    <p id="product-loading" class="dk-loading">Loading the product.</p>
</article>
```

A section is named by its line only where it is already a [named
band](#bands-and-groups-of-sections), so a part that would otherwise be a plain section is an
article for the wait, and no landmark called Loading comes and goes. Each part's line has an id
of its own, since two lines with one id name both parts by the first.

The part takes its new name in the same change that takes the line out, or it is left with no name,
and a section loses its region. A screen reader does not always say a new name on the element that
has focus, so where focus is still on the part, the page moves it to the drawn part's heading in
that same change.

Chrome, Firefox and Safari each take a name from a hidden element `aria-labelledby` points to, but a
screen reader may not say it, so a heading still names the part wherever the title is known. An
`aria-label` with the same words names the part too, but a browser translating the page leaves an
`aria-label` set by script in the page's own language. A part takes one or the other, never both,
since once the line goes an `aria-labelledby` left pointing at it names nothing, and the name falls
through to the `aria-label`, so the part keeps the Loading name.

#### A waiting line drawn with the first HTML

<!-- example: waiting -->

```html
<div class="dk-waiting" role="status"><p class="dk-loading">Preparing the store.</p></div>
<div class="dk-waiting first-visit" role="status">
    <p class="dk-loading">A first visit takes longer, while the store is set up in this browser.</p>
</div>
<div class="dk-waiting stalled" role="status">
    <p class="dk-loading">This is taking longer than it should. Reload the page to try again.</p>
</div>
<noscript>
    <p class="dk-muted">
        The store needs JavaScript. Turn it on in this browser and reload the page.
    </p>
</noscript>
```

```css
.first-visit {
    --dk-wait: 5s;
}

.stalled {
    --dk-wait: 20s;
}
```

A page whose script draws its content says the content is on the way from its first HTML, before
any script loads, with `dk-waiting` on a `role="status"` that holds one `.dk-loading` line. Each
line is out of sight and out of the tree a screen reader reads until `--dk-wait` has passed, timed
from when the page first draws it, then shows and joins its status, so a screen reader hears it as
words added to a live region. Each line has a status of its own, so a line that shows is its
status's whole content, and an earlier line is never said again as a later one shows. A later line
waits longer by a class of the page's that sets `--dk-wait`, as above. The last says to reload at
a long wait, which covers a script that is blocked or fails. A page sets only `--dk-wait` on a
status, never `animation` on a line, since a page rule that sets it wins and shows the line early.
The wait is a delay, so it stands under reduced motion and in forced colors.

<!-- example: waitingRoom -->

```html
<section aria-labelledby="store-basket">
    <h2 id="store-basket">Basket</h2>
    <div class="dk-room">
        <div class="dk-room-copy" aria-hidden="true" inert="">
            <dl class="dk-terms">
                <div>
                    <dt>Items</dt>
                    <dd>None yet</dd>
                </div>
                <div>
                    <dt>Delivery</dt>
                    <dd>Free on orders over $40</dd>
                </div>
            </dl>
        </div>
        <div class="dk-waiting" role="status"><p class="dk-loading">Preparing the store.</p></div>
        <div class="dk-waiting first-visit" role="status">
            <p class="dk-loading">
                A first visit takes longer, while the store is set up in this browser.
            </p>
        </div>
        <div class="dk-waiting stalled" role="status">
            <p class="dk-loading">
                This is taking longer than it should. Reload the page to try again.
            </p>
        </div>
    </div>
    <noscript>
        <p class="dk-muted">
            The store needs JavaScript. Turn it on in this browser and reload the page.
        </p>
    </noscript>
</section>
```

```css
.first-visit {
    --dk-wait: 5s;
}

.stalled {
    --dk-wait: 20s;
}
```

A page that keeps the room of what its script draws writes the statuses straight in a `dk-room`,
after a copy of that content, as [Keeping a part's room](#keeping-a-parts-room) has it. The later
waits take the same classes and the same rules. In a room the statuses share one place, with the
latest to show in sight in place of the one before. A status takes no room until its wait has
passed, so the room keeps the copy's height while the copy is the tallest of what it holds. The
class that sets `--dk-wait` goes on the status there, not its line, since the status waits by it
too, and a page sets no `animation` on a status. A waiting line holds words alone, with no link or
button, since an earlier line goes out of sight but stays in the tab order. The part around the
room takes no `aria-busy`, since readers hold back what a busy part holds, so none of the lines
would be heard. The `<noscript>` line follows the room, as it follows the statuses anywhere.

With scripts off, `(scripting: none)` takes every waiting status out of sight and out of the tree,
and the `<noscript>` line after them says what to do. A script blocker that leaves scripting on
shows the statuses and the `<noscript>` line together, and the reload line still gives a way
forward.

The page keeps the waiting element from its first HTML until its content draws, and takes every
waiting status out in the same change that draws the content, which a live region does not speak.
A page whose script draws over its first screen hydrates it, as React's `hydrateRoot` does, rather
than drawing it again. A waiting line drawn again is a new line, so it waits again from the start,
blinks out and back, and may be heard a second time. Whatever the script says goes on the screen's
[status line](#status-line), which never says the waiting words again. A widget whose script
attaches a shadow root to the element holding its waiting line needs nothing more, since an
element's own children leave sight and the tree as it takes a shadow root with no slot. Where the
wait fails with script running, the page puts a danger callout with a way forward in the statuses'
place, as for a part, and Try again puts them back, as [Try again after a first load
fails](#try-again-after-a-first-load-fails) has it. [Decision
0038](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0038-a-waiting-line-drawn-with-the-first-html-is-kept-never-drawn-again.md)
records why.

A screen reader hears or reads each line once. One that reads a page into a view of its own as the
page loads may read a line shown by then in place, rather than say it as it shows.

The statuses need `components.css` in the tree they sit in, and inside a shadow root all three
sheets, as [a widget in a shadow root](#a-widget-in-a-shadow-root) loads them. A host page that
loads no design-kit sheet draws the lines at once and keeps them with scripts off, so a widget's
snippet for another site's page writes words that read right in both. A waiting status never sits
inside an `aria-busy` part, which keeps it out of the tree, so it would never be heard.

##### Try again after a first load fails

Try again on a page that waited from its first HTML empties the callout and puts the waiting
statuses back after it, where they stood before the failure. They are written as the first HTML
wrote them and drawn as new elements, and no `.dk-loading` line goes in an `aria-busy` part. The
warning above about a line drawn again is about one wait, the first HTML's, met again as the script
starts. A failure has already taken those statuses out, so a retry's statuses are a new wait the
visitor asked for, and each line waiting from the start and heard again is what a new wait should
do. A retry that hangs still reaches the reload line.

Focus goes to the part's heading, as for any [Try again](#a-failure-with-try-again). The statuses
say the wait, so the script says only the result on the screen's [status line](#status-line), once,
after every retry, a quick one too. The words come from what loaded, such as "Your basket has 3
items." or "Your basket is empty." The result is a change the visitor asked for, drawn away from
focus, and silence after the heading sounds like a retry still loading. The first load says nothing
of its result, as a region that loads as the page opens says nothing.

Where a retry fails, the statuses are taken out in the same change that fills the callout, a moment
after it empties, as [A failure with Try again](#a-failure-with-try-again) has it. The alert is
assertive, so it may cut off the heading or a waiting line being spoken, which is right, since the
failure is what the visitor must hear next.

<!-- source: basket -->

```tsx
import { useEffect, useId, useRef, useState } from 'react';

import { Button, Callout, useFocusAfterDraw, useStatus } from '@jasonsdevspace/design-kit/react';

/**
 * How long a failure waits after the callout empties, so a failure that comes back at once is
 * still a change a screen reader hears.
 */
const SETTLE = 100;

/** What the basket shows once it loads, and what the status line says after Try again. */
const saidOf = (items: number) =>
    items === 0
        ? 'Your basket is empty.'
        : items === 1
          ? 'Your basket has 1 item.'
          : `Your basket has ${String(items)} items.`;

type Loading = 'waiting' | 'failed' | 'loaded';

/**
 * The store's basket, which the server draws waiting and the client hydrates, each under a
 * `StatusProvider`, so the client's tree matches the first HTML and the statuses it drew are kept
 * until the basket draws. `load` gives the count of items in the basket, and is the same across
 * renders, as a module's own function is, since the first load runs again when it changes.
 */
export const Basket = ({ load }: { readonly load: () => Promise<number> }) => {
    const [state, setState] = useState<Loading>('waiting');
    const [items, setItems] = useState(0);
    const heading = useId();
    const focusNext = useFocusAfterDraw();
    const say = useStatus();
    // Whether the basket is still on the page, so a retry that ends after it has gone draws and
    // says nothing.
    const mounted = useRef(false);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    // The first load, whose result is not said, as for a part that loads as the page opens. A load
    // the cleanup has dropped draws nothing, so under `StrictMode` only one load's end draws.
    useEffect(() => {
        let current = true;
        load().then(
            (count) => {
                if (!current) return;
                setItems(count);
                setState('loaded');
            },
            () => {
                window.setTimeout(() => {
                    if (current) setState('failed');
                }, SETTLE);
            }
        );
        return () => {
            current = false;
        };
    }, [load]);
    const tryAgain = () => {
        // A new wait the visitor asked for, so the statuses are drawn again and each line waits
        // again from the start.
        setState('waiting');
        focusNext(heading);
        load().then(
            (count) => {
                if (!mounted.current) return;
                setItems(count);
                setState('loaded');
                // The basket draws away from focus on the heading, so the result is said, once.
                say(saidOf(count));
            },
            () => {
                window.setTimeout(() => {
                    if (mounted.current) setState('failed');
                }, SETTLE);
            }
        );
    };
    const failed = state === 'failed';
    return (
        <section aria-labelledby={heading}>
            <h2 id={heading} tabIndex={-1}>
                Basket
            </h2>
            <Callout
                tone="danger"
                live="alert"
                title={failed ? 'The basket could not be loaded' : undefined}
                actions={failed ? <Button onClick={tryAgain}>Try again</Button> : undefined}
            >
                {failed ? <p>Check your connection.</p> : null}
            </Callout>
            {state === 'waiting' ? (
                <>
                    <div className="dk-waiting" role="status">
                        <p className="dk-loading">Preparing the store.</p>
                    </div>
                    <div className="dk-waiting first-visit" role="status">
                        <p className="dk-loading">
                            A first visit takes longer, while the store is set up in this browser.
                        </p>
                    </div>
                    <div className="dk-waiting stalled" role="status">
                        <p className="dk-loading">
                            This is taking longer than it should. Reload the page to try again.
                        </p>
                    </div>
                </>
            ) : null}
            {state === 'loaded' ? <p>{saidOf(items)}</p> : null}
            <noscript>
                <p className="dk-muted">
                    The store needs JavaScript. Turn it on in this browser and reload the page.
                </p>
            </noscript>
        </section>
    );
};
```

### Progress

Something that works through a known amount, such as an import through a file or an upload, shows
how far it has come with `dk-progress` on the native `progress` element, labeled by what is
progressing, with words under it that say the amount:

<!-- example: progress -->

```html
<div class="dk-field">
    <label class="dk-field-label" for="import">Importing products</label>
    <progress
        id="import"
        class="dk-progress"
        value="12"
        max="40"
        aria-describedby="import-words"
    ></progress>
    <p class="dk-field-hint" id="import-words">12 of 40</p>
</div>
```

The bar is a short track in the line color with the fill in the accent, which stands 4.5 to 1 and
more against it in both themes, its leading edge square so it marks the amount exactly, and in
forced colors the fill takes the highlight on an edged track. The track is too faint to tell how
much is left by color alone, so a bar with an amount always carries its words, which `Progress`
asks for. The browser gives the bar its role, its value and its range, so a screen reader reads the
label, how far it has come in hundredths and then the words, which describe it. A bar with no
`value` draws an empty track, not the browser's looping motion, since a wait with no amount to
measure is [a loading line's](#a-part-of-the-page-that-is-loading). `Progress` in React draws the
label, the bar and the words, from its `label`, `value`, `max` and `words`.

Progress is said on the screen's [status line](#status-line) by `attachProgress(bar, { status,
signal })` from `./controls`, or `useProgress()` in React, which speaks on the line of the nearest
`StatusProvider`. It says the bar's name, from its label or the words it is labeled by, and its
words, such as "Importing products, 12 of 40.", at steps the page sets with `steps`, each quarter
until it sets others, and once at the end, or the `done` words in its place, such as "Imported 40
products.". Each is said at once, with no wait for the amount to stop changing, since a steady
import never stops, and at least three seconds after the last step, so one is heard before the next,
while the end never waits. Nothing replaces the end until the amount goes back for another run. The
amount a bar first shows is not said, an amount that becomes known at the end, after the bar is
attached, aside, so a bar attached already full says nothing, and a bar with no amount says nothing.
Taken down, by the function it returns or by its `signal`, as [Taking a control
down](#taking-a-control-down) has it, it says nothing more, and a step not yet heard on the `status`
line it was given is dropped, while one handed to a page's `say` is the page's. `say` is a function
for a line the page has already, as `attachStatus` returns, and the one used where both are given.
What it says is polite, `say(words, { polite: true })`, so it gives way to a page's own result said
with it, and waits for firm words already being said, while a busy button's words beside it, polite
too, give way to it:

<!-- source: importing -->

```tsx
import { Progress, useProgress } from '@jasonsdevspace/design-kit/react';

/**
 * An import working through a file, under a `StatusProvider`, said each quarter and once at the
 * end on the screen's status line, where the page's own words win over it.
 */
export const Importing = ({ done, total }: { readonly done: number; readonly total: number }) => {
    const bar = useProgress({ done: `Imported ${String(total)} products.` });
    return (
        <Progress
            ref={bar}
            label="Importing products"
            value={done}
            max={total}
            words={`${String(done)} of ${String(total)}`}
        />
    );
};
```

**`Progress` props**

| `Progress`  | Default                 | What it does                                                                                        |
| ----------- | ----------------------- | --------------------------------------------------------------------------------------------------- |
| `label`     | required                | Names the bar, as what is progressing                                                               |
| `value`     | none                    | How far it has come, out of `max`. Left out while the amount is unknown, which draws an empty track |
| `max`       | `1`                     | The whole amount                                                                                    |
| `words`     | required with a `value` | Words that say the amount, such as "12 of 40", drawn under the bar and read as its description      |
| `id`        | from `useId`            | The bar's id, and what the words' id starts with                                                    |
| `className` | none                    | A page's class, after design-kit's, on the field that holds the bar                                 |
| `ref`       | none                    | The bar, for a page that hands it to `useProgress` or `attachProgress`                              |

A run that fails partway takes the bar's `value` away, so it says no more, and puts a live danger
callout with a way forward beside it, as a failed load does. The callout reads the failure, so the
status line says nothing of it and the failure is heard once. A run that works says its result, in
`done` or in words of the page's own, which the end gives way to.

## Content pages

A content page, such as a landing page or an about page, is a `dk-page` on its main content: its
title, its lead, its one action and its sections, spaced by design-kit with no rule of the page's
own.

<!-- example: contentPage -->

```html
<main id="main-content" tabindex="-1" class="dk-page">
    <h1>Scorekeeper</h1>
    <p class="dk-lead">Keep score for any card game on one phone passed around the table.</p>
    <p><a class="dk-button dk-button-accent" href="/app/">Start a game</a></p>
    <section>
        <h2 id="how">How it works</h2>
        <p>...</p>
        <ul>
            <li>...</li>
        </ul>
    </section>
    <section>
        <h2 id="games">The games it knows</h2>
        ...
    </section>
</main>
```

`dk-page` spaces what it holds by `--dk-flow-step`, `--dk-space-4`, as an explainer does, with
`--dk-space-6` above its first child under the header's rule and nothing added by a child out of
sight, and stands its sections `--dk-space-7` apart, with no rule between them. The first piece in
sight after a section or a group of sections, such as a row of page numbers after the last one,
stands the same step from it, so it reads as the page's own and not as the end of that section. A
bare `dk-button` there takes a line of its own and stands that step too, so a row of buttons goes in
a `dk-actions`. A band in a content page keeps its own room in place of that step. It ends on a
band's room before the footer, `--dk-band-room`, `--dk-space-7` until a page sets it, as a margin of
that room and the footer's step under its last piece in sight, which the footer's own step and a
step out of sight fold into, so with no footer after it a content page ends a footer's step further
down than a band. A band last in the page keeps its own room and takes no more. A page in a
`dk-picture`, or one that is the picture, has no footer after it, so it ends at its last piece. In a
[footer page](#a-footer-at-the-foot-of-a-short-page), as its `main` or inside it, the column keeps
the margin from folding, so its last piece keeps the band's room alone and the footer's own step
stands under it, and the page ends the same. An explainer that is a page's `main`, or the last piece
in sight in `main`, ends on the same room in the same way, as [explainer pages](#explainer-pages)
say. Write a toast, a script or a template before a content page's last piece in sight or outside
the page, since the room goes to its last piece and one of those draws nothing, so the page would
end with no room. A link hidden until focus last in a content page belongs in a paragraph of its
own, as [the sheets](#the-sheets) show, since a bare one takes the page's end room when it is
focused. Its `h1` is at the display size, with the lead `--dk-space-2` under it, as an explainer's
is, a section's `h2` at the title size, `--dk-space-3` over its text, and a section's `h3` at the
body size, `--dk-space-5` under a piece in sight before it, with no room of its own as the section's
first piece in sight, and `--dk-space-1` over its text, as an explainer's is. It starts its text at
the strip's inset, by the same band insets, so the page reads as one column from the strip to the
footer and keeps clear of a phone's sides. Only its prose holds to the measure, its paragraphs, its
plain lists and a quote, with its [steps](#steps) and its [fields](#a-fields-width), so a table, a
grid of tiles or a figure takes the column. The spacing is set on the page, between what it holds,
never on a paragraph's own margin, so a reader's own sheet that adds room under a paragraph adds the
room it asks for and breaks nothing, and nothing is reordered, so focus and reading follow the
markup. `dk-lead` is the lead, in the page's text color at the lead size and held to the measure,
the explainer's lead under a name of its own, and `dk-lead dk-muted` is a muted lead. [Decision
0017](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0017-a-content-page-is-a-container.md)
says why a content page is a container of its own.

### A heading on a narrow phone

A page's headings larger than its body text give way to the screen's width, so on a narrow phone at
a large text size a long word stays whole in the page's column and each level stays under the one
above it. A heading keeps its own size, or the size a page sets, wherever that is smaller than its
limit. The limit is the screen's width less two side steps, `--dk-space-4-held` each, over the
number here:

| Heading                                                                       | Divided by | At most, 320 pixels wide |
| ----------------------------------------------------------------------------- | ---------- | ------------------------ |
| A page's, an explainer's, a band's and a hero's title, and an `h1` in a stack | 6.75       | 42.7 pixels              |
| A band's heading, and an `h2` with no class                                   | 7          | 41.1                     |
| A section's heading and a heading in `dk-sections`                            | 7.25       | 39.7                     |
| A `dk-panel-title`                                                            | 7.5        | 38.4                     |
| An `h3` with no class                                                         | 7.6        | 37.9                     |

So a title set at 48 pixels draws at 42.7 on a screen 320 pixels wide, at every text size, and at
its own size from 356. A size in rem grows with the text until it meets the limit, and no heading
gets smaller as the text grows. No limit goes under `--dk-text-body`, so where a phone zooms the
page to a window of a few words, a heading is never smaller than the text under it.

An `h1` outside those places keeps the browser's size, as `dk-app-title` and `dk-dialog-title` keep
theirs. A page's own rule for a heading, outside a layer or in one after `dk`, replaces the limit
with the size. A page that wants the limit as well writes it in the rule:

```css
.masthead h2 {
    font-size: min(2.5rem, max(var(--dk-text-body), (100vw - 2 * var(--dk-space-4-held)) / 7));
}
```

[Decision
0059](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0059-a-heading-gives-way-to-the-screen-each-level-a-little-sooner.md)
says why the levels give way together.

### A page's contents

A long content page lists its sections in a `nav` with `dk-contents`, after the lead. On a phone it
stands in the page's flow, and from 64rem, the contents' line, it stands in a gutter at the page's
start that runs the page's height, its words level with the title, and stays in sight as the page
scrolls, with the section in view marked.

```html
<main id="main-content" tabindex="-1" class="dk-page">
    <h1>Controls</h1>
    <p class="dk-lead">...</p>
    <nav class="dk-contents" id="contents" tabindex="-1" aria-labelledby="contents-name">
        <div class="dk-contents-list">
            <p class="dk-eyebrow" id="contents-name">On this page</p>
            <ul role="list">
                <li><a href="#fields">Fields</a></li>
                <li>
                    <a href="#choices">Choices</a>
                    <ul role="list">
                        <li><a href="#cards">Choices as cards</a></li>
                    </ul>
                </li>
            </ul>
        </div>
    </nav>
    <section>
        <h2 id="fields">Fields</h2>
        ...
        <p class="dk-contents-back"><a href="#contents">Back to contents</a></p>
    </section>
    ...
</main>
```

```js
import { attachContents } from '@jasonsdevspace/design-kit/controls';

attachContents(document.querySelector('.dk-contents'));
```

The list is set off by a 2px line at its start, in the small text, its links muted and the target
tall on a phone, where it runs in two columns where two hold its longest word. A group's links under
a section's step in by `--dk-space-3`. `dk-contents-list` holds the eyebrow that names the list and
the list itself, and is the part that stays in sight, `--dk-space-4` under `--dk-sticky-top`, the
room a [pinned site header](#site-header) keeps, and scrolls within itself on a window too short for
it, with room for a focused link's ring. The `nav` is named by its eyebrow, and its lists carry
`role="list"`, as the pills do. The `id` and `tabindex="-1"` are for a link back, whose focus lands
on the `nav`, so the keyboard goes on from there. A page with a `dk-contents` as a child of its
`dk-page` takes the gutter on its own, so no page class is needed, and a page without one is
unchanged. In a picture, in an app's frame, in a tab bar page, in a band or anywhere outside a
`dk-page` the list stays in the flow at every width, and on paper it prints in the flow as an
outline however wide the paper is. The lengths are in rem, so the line and the gutter follow the
text size a visitor and the page set, and at twice the text size a laptop keeps the list in the flow
as a phone does.

`attachContents(element)` takes the `nav` or anything in it, once the markup is on the page, and
marks the link to the section in view with `aria-current="location"`, drawn in the page's text at
the medium weight, and on `Highlight` in forced colors as a current pill is. The section in view is
the last, in the page's order, whose top has passed a line a third of the way down what the window
shows under the root's `scroll-padding-block-start`, so under a pinned header the line is in what
the visitor sees, and it follows the header as the header grows or lets go, whichever was attached
first. The mark stays between two sections, clears above the first, and moves to the last link once
what follows the page, such as the footer after the page or after the `main` that holds it, is
wholly in sight, so a short last section still takes it. A link a visitor presses is marked at once
and stays marked until they next scroll, however short its section, and a press in a section's group
marks that section's link. The function marks only while the list sticks beside the column, so on a
phone nothing is marked, and it brings the marked link into the list's own scroll without moving the
page. Only the top-level links are marked, the first where two name one section, and a mark a page
sets on a link itself is left alone. Without script the list draws in both forms with nothing
marked. The function returns what takes it down, and so does its `signal`, as [Taking a control
down](#taking-a-control-down) has it. A React page attaches it in a ref, as a table is:

```tsx
import type { ReactNode } from 'react';

import { attachContents } from '@jasonsdevspace/design-kit/controls';

// Outside the component, so it is the same function on every render.
const attached = (nav: HTMLElement | null) => (nav ? attachContents(nav) : undefined);

/** `children` is the `dk-contents-list`, whose eyebrow has the id `contents-name`. */
export const Contents = ({ children }: { readonly children: ReactNode }) => (
    <nav
        className="dk-contents"
        id="contents"
        tabIndex={-1}
        aria-labelledby="contents-name"
        ref={attached}
    >
        {children}
    </nav>
);
```

`dk-contents-back` goes on the paragraph of a link back to the list at a section's end. A link back
follows the list, in a section or in the page itself, since one before the list has nowhere to go
back to. On a phone it is in sight and as tall as a link in the list, from 64rem on a page whose
list is in the gutter it waits out of sight until it has focus, since the list is in sight beside
the column, and on paper it is gone.

A link counts only where its `#` names a heading or other element inside a `section` of the page, so
a link to a heading outside a `section`, or to another page, is never marked. The list sticks only
where nothing around the page clips with `overflow: hidden` or `auto`, such as a page's `body {
overflow-x: hidden }`, which leaves the list scrolling away while it still marks. `overflow: clip`
keeps it sticking. A page that draws its sections again takes the list down and attaches it again,
since the sections are read once. A page whose last piece is taller than the window, with nothing
after the page, marks the last link only once that piece crosses the line. Inside a shadow root the
marking works, but the browser does not scroll to a fragment there, so the links do not move the
page. A screen reader hears "current location" on reaching the marked link, never as the page
scrolls.

On a page whose root sets `scroll-behavior: smooth`, Chrome drops the place Back or Forward leads to
when either is pressed before a scroll to a section, or back from one, has ended. The address
changes, and the page goes on to where that scroll was going, so the visitor is not where they asked
to be. Leave smooth scrolling off on a page that links to its own sections.

### Bands and groups of sections

A landing page that runs in bands the width of the screen, each on a ground of its own, draws each
band with `dk-band` rather than a content page, and a group of sections side by side with
`dk-sections`:

<!-- example: bands -->

```html
<main id="main-content" tabindex="-1">
    <section class="dk-band">
        <div class="dk-band-hero">
            <div class="dk-stack">
                <p class="dk-eyebrow">For game night</p>
                <h1>Scorekeeper</h1>
                <p class="dk-lead">Keep score for any card game on one phone.</p>
                <p><a class="dk-button dk-button-accent" href="/app/">Start a game</a></p>
            </div>
            <img src="table.jpg" width="880" height="1008" alt="" />
        </div>
    </section>
    <section class="dk-band dk-band-apart" aria-labelledby="install">
        <h2 id="install">Install it</h2>
        <div class="dk-sections">
            <section>
                <h3>On an iPhone</h3>
                <p>...</p>
            </section>
            <section>
                <h3>On an Android phone</h3>
                <p>...</p>
            </section>
        </div>
    </section>
</main>
```

A band starts its content at the band insets, as the strip and a content page do, and spaces what it
holds by the flow, with `--dk-band-room` above and below it, `--dk-space-7` until a page sets it,
and the page sets its ground and its edge unless it takes `dk-band-apart`. Its `h1` is at the
display size, in a stack too, and its `h2` at the heading size, or `--dk-band-heading-size` where a
page sets it. Each gives way, a page's own size included, [on a narrow
phone](#a-heading-on-a-narrow-phone), and a section it holds spaces as a content page's does. Its
own prose and a stack's are held to the measure. `dk-band-apart` sets the band on the card's ground,
and a piece in it, such as a tile, steps back to the page's ground, as in a panel. A grid the band
holds is one piece of its flow, so the grid's items stand apart by its gap alone, and a column of
pieces in a grid's cell, such as a hero's words beside its picture, is a `dk-stack`, the flow with
no room of its own, at the step of what holds it. `dk-sections` sets its sections as many to a row
as fit at `--dk-sections-least` or more, 20rem until a page sets it, one to a row on a phone,
`--dk-space-7` apart, each with its heading, an `h2` under a page's `h1` or an `h3` under a band's
`h2`, at the title size and `--dk-space-3` over its text, and its prose held to the measure. A group
in a content page, a band or an app's `dk-app-body` stands a section's step from what comes before
it, or the flow's step under the heading that names it, so a group and a section under it read as
one page. The first piece in sight after a group or a band's section stands the same step from it,
so a row that follows reads as the band's own, and a form after a group in an app's body as a part
of its own rather than one more row of the group's last section. The app's body draws a group's
steps as a page does, and a group's sections there take an `h2` under the app bar's `h1`, or an `h3`
under a heading that names the group. A bare `dk-button` right after a group takes a line of its own
and stands that step too, and a row of buttons goes in a `dk-actions`. A section straight in an
app's body keeps the flow's step. A heading out of sight adds no step, so a group under one starts
where a group with no heading does. A section's heading at the title size, in a group, in a band, on
a content page or in an explainer, draws a little smaller on a screen too narrow for the visitor's
text size, as at twice the size on a 320px phone, so a word as long as "infrastructure" stays whole.

A band a visitor would jump to, such as Install it, takes `aria-labelledby` naming its heading, so
it is a region landmark named as its heading is. The hero takes no name, since it opens the main
content the skip link lands on, and a section in a group takes none either, so a screen reader's
list of landmarks keeps to the parts of the page and a reader moves between a group's sections by
their headings, as between an explainer's. [Decision
0030](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0030-a-band-is-named-where-a-visitor-would-jump-to-it.md)
says when a band or a section is named.

#### A hero

A hero, the words that open a page beside its picture, is a `dk-band-hero` holding the words' stack
and then the picture, so a reader hears what the page is before the picture. The class can sit on an
element inside a band, or on the band or the content page itself, and the hero spaces its words and
picture the same in each. On a phone the two stand one over the other, `--dk-space-6` apart, the
picture no taller than `--dk-hero-picture-size`. From 48rem they stand side by side, centered on
each other, with the picture that wide, 28rem until a page sets it, and never past 45% of the row,
so the words keep room for its `h1`, which takes `--dk-text-hero` there, larger than the display
size it keeps on a phone. An `img`, a `video` or a `picture` fills its cell and keeps its
proportions, cropped rather than stretched, and one in a `figure` keeps its own shape with its
caption under it. Give a picture the width and height it was made at, so it holds its room while it
loads. A picture that only sets a mood, beside words that already say what the page is, takes
`alt=""`. One that shows what the words do not, such as the app's screen, says so in its `alt` and
keeps its subject in frame, with an `object-position` of the page's own or `object-fit: contain`,
since the crop grows as a visitor's text does, and a picture with words in it goes in a `figure`,
uncropped. A hero video does not play by itself, or carries `controls` so a visitor can stop it.

A drawing, an `svg` written straight in the hero or straight in its `figure`, needs a `viewBox`, and
one without keeps its own size. It is never cropped, and is as wide as an `img` in its place,
whatever `width` it names. Where the hero is one column, on a phone or at a large text size, it is
no taller than three quarters of the screen, so it can be seen whole, and one that would be taller
narrows and starts where the words do. It needs no `width` or `height`. One that names either keeps
the full width there, with the drawing centered in it. Where it names both, they keep its
`viewBox`'s proportions, since a browser takes its shape from them and leaves empty bands beside a
drawing of another shape. A page that wants it smaller gives it a `max-width` in a rule of its own.
A `width` there is kept as the page wrote it, so the drawing is centered in it where the screen's
height holds it.

Colors named by the tokens follow the theme, and in a contrast theme the system's light or dark
setting. A color the page sets, a token's included, follows both only where its light and dark
values are in one `light-dark()`. Give the drawing `role="img"` and an `aria-label` that says what
it shows, or `aria-hidden="true"` where it only sets a mood. An `svg` deeper in the hero, such as an
icon in a link or a caption, keeps its own size, and so does a `dk-icon`, a `dk-site-mark` or a
`dk-visually-hidden` one anywhere in it.

<!-- example: heroDrawing -->

```html
<div class="dk-band-hero">
    <div class="dk-stack">
        <h1>Scorekeeper</h1>
        <p class="dk-lead">Keep score for any card game on one phone.</p>
    </div>
    <svg viewBox="0 0 320 240" role="img" aria-label="Three cards laid out on a table">
        <rect width="320" height="240" rx="12" fill="var(--dk-surface)"></rect>
        <rect x="40" y="64" width="72" height="112" rx="8" fill="var(--dk-accent)"></rect>
        <rect x="124" y="64" width="72" height="112" rx="8" fill="var(--dk-control)"></rect>
        <rect x="208" y="64" width="72" height="112" rx="8" fill="var(--dk-success)"></rect>
    </svg>
</div>
```

A hero may hold a third part after the picture, such as an install command or a note on what the
page needs. On a phone it comes after the picture, so the picture starts inside the first screen,
and from 48rem it stands under the words beside the picture, the words and the part centered on it
together. Written third, it is read and reached by the keyboard third at every width, so a link in
the picture, such as one in its caption, comes before it. A hero's parts are its children, words,
picture and the third part, and a piece out of sight among them is not counted, nor a `script`,
`style`, `template` or `link`. A picture drawn for each theme, a `dk-only-light` and a
`dk-only-dark` image, goes in a `picture` or in one element of its own, since written straight in
the hero both are counted where the root names no theme.

A hero of words alone, with no picture, is a `dk-band-hero` holding only the words' stack, and from
48rem the words take the hero's whole width rather than leave the picture's column empty, the lead
still held to the measure. A link hidden until focused in the hero is never counted, so focusing it
does not narrow the words. A hero with no picture that holds a command or a note too writes it in
the words' stack, since a second part takes the picture's place beside the words. A picture drawn
for one theme alone is counted where the root names no theme, so a hero of words with only a
`dk-only-dark` picture keeps the picture's column under a root that follows the system's theme.

<!-- example: heroWords -->

```html
<div class="dk-band-hero">
    <div class="dk-stack">
        <h1>Scorekeeper</h1>
        <p class="dk-lead">Keep score for any card game on one phone, with no account.</p>
        <p class="dk-actions">
            <a class="dk-button dk-button-accent" href="/app/">Start a game</a
            ><a class="dk-button" href="/games/">See the games</a>
        </p>
    </div>
</div>
```

A page's, an explainer's, a band's and a hero's titles, an `h1` in a stack and a band's heading draw
in the face around them at the heading's weight, and a title's lines are balanced. A page with a
display face of its own sets `--dk-display-font`, `--dk-display-weight`, `--dk-page-title-size` and
`--dk-hero-title-size` on its root, or on the part of the site that wears it by a class of its own,
and `--dk-band-heading-size` for a band's heading, which keeps the heading size until a page sets
it. It ends the face with a generic family, keeps a rem term in a `clamp()` so the title grows with
the text size, and keeps each title's and heading's longest word inside 320 wide at twice the text
size. A title gives way [on a narrow phone](#a-heading-on-a-narrow-phone) on its own, but a wider
face or a heavier `--dk-display-weight` can still break a long word there. A `@font-face` and its
fallback stay the page's. It sets a value that names a token on a look as well
as the root, as `tokens.css` sets its own, since a value is worked out where it is set, and a look
with a face of its own would otherwise keep the root's:

```css
:root,
.dk-look {
    --dk-display-font: 'Instrument Serif', Georgia, serif;
    --dk-display-weight: var(--dk-weight-normal);
    --dk-page-title-size: clamp(2rem, 1.6rem + 2vw, 3rem);
    --dk-hero-title-size: clamp(3rem, 2rem + 5vw, 5rem);
    --dk-band-heading-size: var(--dk-page-title-size);
}
```

<!-- example: heroThird -->

```html
<div class="dk-band-hero">
    <div class="dk-stack">
        <h1>design-kit</h1>
        <p class="dk-lead">Tokens, sheets and controls for pages that work for everyone.</p>
        <p><a class="dk-button dk-button-accent" href="/start/">Get started</a></p>
    </div>
    <img
        src="controls.png"
        width="880"
        height="660"
        alt="Buttons, fields and switches from design-kit in the light theme"
    />
    <div class="dk-command">
        <span id="hero-install-name" hidden="">The install command</span>
        <pre
            class="dk-code"
            role="region"
            aria-labelledby="hero-install-name"
            tabindex="0"
            translate="no"
        ><code>npm install @jasonsdevspace/design-kit</code></pre>
        <button type="button" class="dk-button dk-copy" hidden="" data-waits="">
            <span class="dk-copy-words"
                ><span>Copy</span><span aria-hidden="true">Copied</span
                ><span aria-hidden="true">Selected</span></span
            >
            <span class="dk-visually-hidden">install command</span>
        </button>
    </div>
</div>
```

#### A band's heading with its action

A band's heading with its action at the end, such as a closing call to act, is a `dk-band-split`
holding the heading's stack and then the action:

<!-- example: bandSplit -->

```html
<section class="dk-band" aria-labelledby="another">
    <div class="dk-band-split">
        <div class="dk-stack">
            <p class="dk-eyebrow">Another round?</p>
            <h2 id="another">Good company, great games</h2>
        </div>
        <p class="dk-actions">
            <a class="dk-button dk-button-accent dk-button-large" href="/app/">Open the app</a>
        </p>
    </div>
</section>
```

`dk-band-split` sets the two on one line across the band, rather than held to the measure, the
action at the end and centered on the heading's stack, `--dk-space-5` apart, and its heading at a
band heading's size. Where they do not fit, the action stands under the heading at the start, the
step of what holds the row apart, a band's in a band or a content page and a panel's in a panel or a
dialog. The class can sit on an element inside a band or on the band itself, as the hero's can, and
written on the band the row takes a band's step. What it holds keeps no margin of its own, so the
flow's step never lowers the action, and each piece breaks a word too long for the line rather than
push the page sideways. The row is written in a band, a content page, a panel or a dialog, which
give it its step, and anywhere else the action stands right under the heading with no room between
the two.

### Stacks

A stack, a split row, a note and a numeral work the same in a content page, a band, a panel, a
dialog and an app's body.

A column of pieces inside another piece, such as a hero's words, a label over its value or a heading
over a list, is a `dk-stack`, the flow with no room of its own. A plain stack spaces what it holds
at the step of what holds it, a page, a band, a panel, a dialog or an app's body, and one outside
them names its own step. Written beside
`dk-stack`, `dk-stack-pair` spaces what it holds at `--dk-space-2`, for a label over its value or a
header's lines, and `dk-stack-heading` at `--dk-space-3`, for a heading over what it heads:

<!-- example: stacks -->

```html
<div class="dk-stack dk-stack-pair">
    <p class="dk-note">Next to play</p>
    <p>Ana</p>
</div>
<div class="dk-stack dk-stack-heading">
    <h2>Round 3</h2>
    <ul class="dk-stack" role="list">
        <li>Ana, 42 points</li>
        <li>Ben, 37 points</li>
    </ul>
</div>
```

Each step sets `--dk-flow-step` on what the stack holds, and holds between all of it, under a title
or a section's heading too, so a pair drawn as a page's section still spaces as a pair. A stack
inside one takes its step for its own pieces unless it names its own. A piece out of sight adds no
step: one hidden or visually hidden, a link marked `dk-hidden-until-focus` while it has no focus, an
empty live callout marked `data-empty`, a [picture](#a-picture-for-each-theme) for the theme the
root does not name, a dialog, which the browser draws out of the flow unless an [inert
picture](#app-frame) draws it in place, or a popover, open or closed, which the browser draws in the
top layer or not at all. One marked `hidden="until-found"` is in sight and takes its step, since a
browser that reads the value draws it as a box. Firefox before 139 and Safari before 26.2 hide a
paragraph marked so while design-kit still counts it, as the accessibility notes say. A dialog or a
popover takes no step either, so a modal opens in the middle of the screen wherever it is written,
and a popover stands in the middle of the screen or where its anchor places it. A popover taller
than the screen is held to it and scrolls inside, so it starts at the screen's top, while one
anchored near the screen's edge still takes the place a fallback such as `flip-block` offers. A
popover a page draws in place with a rule of its own still counts as out of sight, so it takes no
step and the piece after it stands as if it were not there. Write such a popover inside an element
of its own. A title or a heading out of sight gives what follows it none of its own step. A step
between two pieces passes over one piece out of sight between them. After two in a row a piece takes
the step it would take after any other piece, since a rule names each piece it passes over and
cannot pass over any number of them. The spacing is set between the pieces, never on a paragraph's
own margin, so a reader's own sheet that adds room under a paragraph adds the room it asks for. A
group with a heading needs no `section` of its own, since a named section is a landmark, and one for
every round fills a screen reader's list of landmarks.

A stack on a `ul` or an `ol` drops the list's markers, its indent and its own room. Give it
`role="list"`, since VoiceOver in Safari, on an iPhone most of all, stops calling a list a list once
its markers are gone, and then no longer says how many items it holds. On an `ol` whose numbers
matter, such as a ranking, put the number in each item's words, since the numbers drawn go too. A
list nested in one keeps its own markers. Scores compared across players and rounds are a table
rather than a stack of lists. The step between a page's sections stays the page's, since that is
the page's rhythm rather than a piece's.

### Split rows, notes and numerals

A title with a figure or a control at its end, such as a player's name and the round, is a
`dk-split`, held to the measure with the prose, and a band's heading with its action, such as a
closing call to act, is a [`dk-band-split`](#a-bands-heading-with-its-action) across the band. A
note that is not a field's hint or error, such as the round under a name or a word beside a label's,
is a `dk-note`, and a figure read from across a table, such as a score, is a `dk-numeral`:

<!-- example: splitRow -->

```html
<div class="dk-stack dk-stack-pair">
    <div class="dk-split">
        <h2>Ana</h2>
        <p class="dk-note dk-figures">Round 4 of 10</p>
    </div>
    <p class="dk-numeral">212 <span class="dk-visually-hidden">points</span></p>
    <p class="dk-note">The first to 300 points wins.</p>
</div>
```

`dk-split` sets what it holds on one line, the first at the start and the last at the end, lined up
on their first line's baseline, and puts the end under the start, `--dk-space-1` apart, where the
two do not fit, with `--dk-space-3` between them on one line. What it holds keeps no room of its
own, and each piece breaks a word too long for the line, so a long name holds on a 320px phone
rather than push the page sideways. `dk-note` is the muted text at the small size and the normal
weight, so one beside a label's words reads as a note rather than at the label's weight, and it
holds 4.5 to 1 on every ground design-kit draws, so a note adds no color to check. `dk-muted` is the
same muted color and nothing else, so a line at the body size, a lead or a section's paragraph
written with it keeps its own size and weight, and a link inside keeps the accent and the browser's
underline, so a page that takes the underline away gives the link a cue other than its color. Write
it on the paragraph rather than on a group, since on a group it would mute the headings too. It is
for plain text, not for a piece that sets its own color, such as a row, whose color wins.
`dk-numeral` is `--dk-text-numeral` in the mono face with tabular figures, so a score that changes
keeps its width, at the strong weight on a line no taller than the figure. A numeral never breaks,
since a score split over two lines reads as two numbers, so on a phone at a large text size it stops
at a size five figures fit in, such as `-1234`. Give a numeral its unit, out of sight where the
screen shows it elsewhere, so a screen reader says what it counts. A numeral that changes is not a
live region, which would read every score on every change, so say the change on the screen's [status
line](#status-line), with whose score it is, as `say('Ana, 212 points.')`. A number in a row is a
`dk-row-figure`, which lines up digits the same way, rather than a numeral. A figure among words,
such as the round in a note or a seat in a row's detail, takes the font's own figures, which in many
faces are narrower for a 1 than for a 0, so `dk-figures` beside the piece, as `dk-note dk-figures`,
or on a `span` around the figure, gives it figures of one width. A round that changes then keeps the
words after it in place, and seats down a list line up. It sets the figures alone, so the piece
keeps its size, color and weight, and a page that wants the font's figures leaves it off. A split
row on a page, a band or a stack holds to the measure with the prose around it, so its end stays
near its start.

### Description lists

Facts that each have a name, such as a game's players, rounds and scoring, are a description list,
`dl class="dk-terms"`, with each term and its descriptions in a `div` of their own, as HTML allows:

<!-- example: terms -->

```html
<dl class="dk-terms">
    <div>
        <dt>Players</dt>
        <dd>Three to six</dd>
    </div>
    <div>
        <dt>Rounds</dt>
        <dd>Ten, with one more card dealt each round</dd>
    </div>
    <div>
        <dt>Scoring</dt>
        <dd>Twenty points for a bid made, and ten for each trick taken</dd>
        <dd>Ten points off for each trick over or under the bid</dd>
    </div>
</dl>
```

Each term is at the medium weight, a label's, so it reads as the name over its description rather
than as a heading, and each description stands `--dk-space-1` under the term or the description
before it, with no indent. Each pair after the first is ruled from the one before by a 1px rule in
the line color, which forced colors keep, with `--dk-space-4` on each side of the rule. The first
pair has no rule over it and the last none under it, so the list's own edges are its container's. A
pair out of sight, such as one a page hides, adds no rule and takes none away, so the pairs after it
are ruled as if it were not there, however many are hidden together. The list has no margin of its
own, so a page, a band, a stack, a panel or a dialog sets the step above it, and on a page, a band
or a stack it holds to the measure with the prose around it. In a panel or a dialog it takes their
width. A screen reader reads each term before its descriptions. Browsers and screen readers count a
list's pairs and parts differently, so the number of items one says is not promised.

### A picture beside its facts

A page about one thing, such as a product, a game or a place, opens with a `dk-subject` holding the
thing's picture and then its facts in a `dk-stack`, so the picture comes first on the screen and in
the markup:

<!-- example: subject -->

```html
<div class="dk-subject">
    <img src="hearts.jpg" width="880" height="1008" alt="Four hands of cards fanned on a table" />
    <div class="dk-stack">
        <h1>Hearts</h1>
        <p class="dk-lead">A trick-taking game for four, where every heart counts against you.</p>
        <dl class="dk-terms">
            <div>
                <dt>Players</dt>
                <dd>4</dd>
            </div>
            <div>
                <dt>A round takes</dt>
                <dd>About 10 minutes</dd>
            </div>
        </dl>
        <p><a class="dk-button dk-button-accent" href="/app/">Start a game</a></p>
    </div>
</div>
```

The picture is an `img`, a `video`, an inline `svg` or a `picture` element written straight in the
subject. The facts are a stack, so a title, a price, a [description list](#description-lists) and a
button space themselves as they do anywhere else, and anything more, such as a caption or a note,
goes in the stack. Where the subject is wider than 48rem, the picture and the facts take half the
row each, lined up at their tops and `--dk-space-6` apart. Where it is not, the picture stands
`--dk-space-4` over the facts in its own shape, no wider than `--dk-subject-picture-size`, 28rem
until a page sets it, and no taller than half the screen's height, so on a laptop or a phone held on
its side at a large text size the title still starts on the first screen, under a tall photo too. A
picture smaller than that keeps its own size. The line is the subject's own width rather than the
screen's, so in an app's frame or a narrow column on a wide screen it keeps one column. The subject
is a query container, so an unnamed `@container` rule inside its facts measures the subject. A query
container takes no width from what it holds, so the subject stretches across a grid's track or a
flex line, a centered one too, with its own margins kept. In a float or an `auto` track, which ask
what they hold for a width, it draws one column 20rem wide, or narrower where the screen is. Right
to left, the picture stands at the start, on the right. The picture's corners round as a tile's do,
so a product's page matches the card a visitor pressed to reach it. Give an image or a video its
`width` and `height` in pixels, the size it was made at and never a ratio such as 16 and 9. The two
hold its room while it loads, over the facts too in a browser that reads a number from an attribute,
as the accessibility statement's known limitations set out, and over the facts it draws no wider
than that `width`. In a `picture` element they go on the `img`. Where a `source` carries a `width`
and `height` of its own, for a file of another shape, the picture keeps its shape and holds its room
only beside the facts. Give a video a poster in the shape the two name, since it takes its poster's
height once that arrives, and `controls`, which the keyboard reaches before the facts' links. The
subject draws no edge, ground or color of its own, its title is the stack's `h1` at a page title's
size, and what it holds keeps no margin of its own, so the flow's step never stands the facts lower
than the picture.

A drawing takes its shape from its `viewBox`, and its colors follow a contrast theme where [a
hero's](#a-hero) would. Hide it from a screen reader with `aria-hidden="true"` only where the facts
say everything it shows, as they do here, and otherwise give it `role="img"` and an `aria-label`
that says what it shows:

<!-- example: subjectDrawing -->

```html
<div class="dk-subject">
    <svg viewBox="0 0 4 3" aria-hidden="true">
        <rect width="3" height="3" fill="#2f4f4f"></rect>
        <rect x="3" width="1" height="3" fill="#c9a227"></rect>
    </svg>
    <div class="dk-stack">
        <h1>Trail jacket</h1>
        <p>$129</p>
        <p>Comes in slate and mustard.</p>
    </div>
</div>
```

A subject with no picture, or with its picture hidden, gives its facts the whole row:

<!-- example: subjectFacts -->

```html
<div class="dk-subject">
    <div class="dk-stack">
        <h1>Trail jacket</h1>
        <p>$129</p>
    </div>
</div>
```

## Explainer pages

An explainer is the page that says how a demo works, the one the strip's "How it works" link leads
to, with each piece live on
[the explainer pieces page](https://design-kit.dev/explainer-pieces/).
`components.css` styles its layout and the steps, panels, tables and code blocks it holds, by the
markup below, which every page writes by hand, since none of these pieces has logic to hide.

### Page layout

<!-- example: explainerPage -->

```html
<a class="dk-skip" href="#main-content">Skip to content</a>
<div class="dk-strip">
    <nav class="dk-strip-links" aria-label="Portfolio">
        ... <a href="./" aria-current="page">How it works</a> ...
    </nav>
</div>
<header class="dk-explainer-header"><a href="../">Example</a></header>
<main id="main-content" tabindex="-1" class="dk-explainer">
    <h1>How Example works</h1>
    <p class="dk-explainer-lead">What the demo does, in a sentence or two.</p>
    <p><a class="dk-button dk-button-accent" href="../">Open the demo</a></p>
    <section>
        <p class="dk-explainer-number" aria-hidden="true">01</p>
        <h2 id="order">What happens when an order comes in</h2>
        <p>...</p>
        <h3>What usually goes wrong</h3>
        <p>...</p>
    </section>
</main>
<footer class="dk-footer">
    <p class="dk-footer-links">
        <a href="./" aria-current="page">How it works</a><span aria-hidden="true">&nbsp;· </span>...
    </p>
</footer>
```

The header holds a link back to the demo, outside `main`, so the skip link passes it and reading
starts at the h1. The link is the target tall, so a thumb finds the way back, and it moves neither
the header nor the title. `main` holds the h1, the lead, the one action as an accent button, and
then the sections. Each section holds its number, hidden from a screen reader since its heading says
what the section is, then an h2 with an id, then its text, with an h3 for each part of it.

A section is a plain `<section>`, never named, and its h2 ids are a contract other pages link to, so
a page keeps an id when it rewords its heading, as [decision
0009](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0009-explainer-sections-are-never-landmarks.md)
explains.

<details>
<summary>Sections, landmarks and spacing</summary>

A named section would become a region landmark. Left unnamed, the page's landmarks stay the strip's
navigation, the demo's switches when it has some, the header, the main content, the footer and the
frames that scroll. A reader moves between sections by their headings. An in-page link needs no
tabindex on the heading, since a jump to a fragment moves where the keyboard goes next. Each h2 has
a scroll margin, so a jump stops short of it and leaves the section's number and rule in sight above
it. An explainer keeps no table of contents, since it is short enough to move through by its
headings, and a long content page lists its sections as [a page's contents](#a-pages-contents)
does.

The header and the explainer start their text at the column's inset, where the strip's links start,
and every part of the explainer holds to `--dk-measure`, 34rem, no more than 80 characters a line in
the body size. Each part is spaced from the one before it, so a list, a table, a panel and a code
block space alike. The h1 is the display size and the lead a step over the body. A section opens on
a rule in the line color, with 2rem of space above and below it, then its number in the muted
caption size, its heading in the title size, and its text, with an h3 at the body size.

An explainer that is a page's `main`, or the last piece in sight in `main`, ends on a band's room,
`--dk-band-room`, `--dk-space-7` until a page sets it, and the footer's step, as [a content
page](#content-pages) does, in a footer page too, so a page that sets `--dk-band-room` moves the
bands, the content pages and the explainers together. With no footer after it, it ends on that room
and step all the same, as a content page with no footer does. An explainer with a piece after it in
`main`, one wrapped in an element of the page's own inside `main`, and one drawn inside another
piece, such as a copy shown in a card, end at their last piece. A band last in an explainer is not
supported, since an explainer holds to the measure.

</details>

### Steps

<!-- example: steps -->

```html
<ol class="dk-steps" role="list">
    <li>
        <strong class="dk-steps-title">The order names a product.</strong>
        <span class="dk-steps-note">It says how many it wants.</span>
    </li>
    <li>
        <span class="dk-steps-arrow" aria-hidden="true">↓</span>
        <strong class="dk-steps-title">It waits its turn.</strong>
        <span class="dk-steps-note">Behind any order for the same product.</span>
    </li>
    <li>
        <span class="dk-steps-arrow" aria-hidden="true">↓</span>
        <strong class="dk-steps-title">
            Someone approves it.
            <span class="dk-badge">By hand</span>
        </strong>
        <span class="dk-steps-note">Nothing ships until they do.</span>
    </li>
</ol>
```

Steps show what a demo does one after another, each in a box of its own with an edge in the line
color and large corners, in the small text. A step's title is at medium weight, with its note in the
muted text on a line below. Every step after the first opens with an arrow, hidden from a screen
reader. The list keeps `role="list"`, since WebKit with VoiceOver drops a list's meaning when its
markers are gone. The list carries no margin of its own, so it takes room only from what holds it.
A word too long for a step breaks inside it, and a web address may break anywhere, so put `<wbr>`
after its dots and slashes to choose where it does. A `dk-badge` in a step's title marks what sets
that step apart, such as one a person approves.

Straight in a page, a band or a stack, or in a section of a page, a band or a `dk-sections` group,
the list holds to `--dk-measure`, as the prose beside it does. A page whose steps hold more than
words, such as a picture beside them, sets `--dk-measure` on the list, to a length or to `none` for
the column's width. A field, a `dk-lead` and the prose of a `dk-stack` in a step take that value
too, so prefer a length, and set `--dk-measure` back to `34rem`, or the page's own, on the `li` of a
step that holds one. A step's title, its note and a paragraph straight in it run the step's width.

### Panels

<!-- example: panel -->

```html
<div class="dk-panel">
    <h3 class="dk-panel-title">How the numbers were taken</h3>
    <p>
        Each strategy ran three times on the same laptop with the same orders, and the table shows
        the middle run.
    </p>
</div>
```

A panel sets a part of a page apart on the card ground. Where it starts a part of the page, as a
panel in an explainer's section does, its title is a heading one level under its section's, an `h3`
under the section's `h2`, so a screen reader moving by headings reaches it. Its title stays a
paragraph only where the panel starts no part of its own, such as a few words set apart under a
heading that already names them. Either is drawn alike. A panel differs from a callout in having
no tone, no hidden word and no live role, and in being at the body size rather than the small text.
It has no role at all. It is not an `aside`, since inside `main` an aside becomes a complementary
landmark, and a box in the reading flow is not complementary to it. Nor is it a named `section`,
which would be a region landmark, or a `figure`.

<details>
<summary>How a panel is drawn</summary>

A panel sits on `--dk-surface` with an edge in the line color and large corners. The edge is what
draws it, since the card ground is close to the page's, and it stays in forced colors. A panel is
padded by `--dk-card-inset`, which a tile's sides share: 1.5rem, and at 48rem wide or less 1rem held
at no more than 16px at any text size, so a panel and the tiles in it leave their words room on a
phone at twice the text size. In an app's frame, on a page that ends in a tab bar and in a dialog
inside or beside either, where the column is a phone's, it is padded the same held 1rem at every
width. What it holds is spaced 0.75rem from the one before it, a step closer than an explainer's
parts. Inside an explainer its title steps down to the body size, as a tile's title there does.

</details>

#### A raised panel

<!-- example: panelRaised -->

```html
<div class="dk-panel dk-panel-raised">
    <h2 class="dk-panel-title">Flip 7, round 4</h2>
    <p>Ana is next to score.</p>
    <a class="dk-button dk-button-accent dk-button-tall" href="/game/?id=12">Continue the game</a>
</div>
```

`dk-panel-raised` sets a panel above the cards on a page, for the one thing to pick up again above a
list, such as a game in play above the games to start. Its title is a heading at the screen's next
level, an `h2` under the screen's `h1`, so a screen reader moving by headings reaches the one thing
to pick up again. It sits on `--dk-raised`, a step above the card ground in both themes, where a
plain panel would match a page's cards. In the light theme the raised ground is the page's own, so
its edge and its shadow draw the panel there. A page with a shadow of its own for it sets
`--dk-panel-shadow`, or `none` for no shadow, and writes no rule over the `dk-` class. With none
set, a raised panel casts the resting shadow, `--dk-shadow-resting`, which a page's own replaces. It
keeps the panel's edge, its corners and its padding, and stays a block with no role. A pinned column
or a code block inside it takes grounds of its own that stand apart from the raised one. A raised
panel belongs on a page or in an app's body, since a dialog is drawn on the raised ground already.

### Tables

<!-- example: table -->

```html
<p class="dk-table-title" id="bench-title">Orders a second under each strategy</p>
<div class="dk-table-scroll" role="region" aria-labelledby="bench-title" tabindex="0">
    <table class="dk-table" aria-labelledby="bench-title">
        <thead>
            <tr>
                <th scope="col">Scenario</th>
                <th scope="col" class="dk-table-number">Orders a second</th>
                <th scope="col" class="dk-table-number">Slowest 1%, ms</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <th scope="row">Hot product, row lock</th>
                <td class="dk-table-number">700</td>
                <td class="dk-table-number">48.5</td>
            </tr>
        </tbody>
    </table>
</div>
```

The title is a paragraph above the frame, never a `<caption>`, since a caption takes the table's
width and scrolls off a phone with it. The one title names both the frame and the table. Its id is
unique on the page, and both `aria-labelledby` attributes point to it. The frame is a region with a
tabindex of 0 at every width, so a keyboard can reach it and scroll it with the arrow keys. It is a
region whether or not it scrolls, as [decision
0008](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0008-a-scroll-frame-is-always-a-region.md)
explains.

```js
import { attachTable } from '@jasonsdevspace/design-kit/controls';

for (const frame of document.querySelectorAll('.dk-table-scroll')) attachTable(frame);
```

In React a ref attaches it. The ref is written outside the component, so it is the same function on
every render, and serves every frame, one drawn later included:

```tsx
import { attachTable } from '@jasonsdevspace/design-kit/controls';

const attached = (frame: HTMLDivElement | null) => (frame ? attachTable(frame) : undefined);

export const Strategies = () => (
    <>
        <p className="dk-table-title" id="bench-title">
            Orders a second under each strategy
        </p>
        <div
            className="dk-table-scroll"
            role="region"
            aria-labelledby="bench-title"
            tabIndex={0}
            ref={attached}
        >
            <table className="dk-table" aria-labelledby="bench-title">
                <thead>
                    <tr>
                        <th scope="col">Scenario</th>
                        <th scope="col" className="dk-table-number">
                            Orders a second
                        </th>
                        <th scope="col" className="dk-table-number">
                            Slowest 1%, ms
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <th scope="row">
                            <a href="/strategies/row-lock">Hot product, row lock</a>
                        </th>
                        <td className="dk-table-number">700</td>
                        <td className="dk-table-number">48.5</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </>
);
```

A table whose cells hold a link or a button, as the React one above does, attaches each frame with
`attachTable(element)` once its markup is on the page, passing the frame or anything in it. What the
keyboard reaches then comes fully into view, clear of a pinned column, where Chromium and Safari
would leave one that is partly in view cut by the frame's edge, in a table the page attaches inside
a frame of its own origin too. Focus a pointer brings is left to the browser. A page without React
calls `attachTable` for each frame it adds later. The function `attachTable(element, { signal })`
returns takes it down, and so does its `signal`, as [Taking a control down](#taking-a-control-down)
has it. Without script the frame keeps a target's room at its end, so a link with no more than that
showing still comes into view.

A column's header is `th scope="col"`, the cell that names a row is `th scope="row"`, and every cell
of a numeric column, its header included, is `.dk-table-number`. A table is never stacked into cards
on a phone, since `display: block` on a table's parts drops its table semantics in WebKit. It
scrolls in its frame instead. A header gives its unit in words a screen reader says well, "Slowest
1%, ms" rather than "p99 ms".

A table reads the way its frame does. A page sets `dir` on the frame or on an element above it, not
on the table, its head or body, a row or a cell. A table or a part of it whose `dir` differs from
its frame's is outside what design-kit supports, since the frame's shades and the edge it opens at
follow the frame, not the table. Words in a cell that read the other way go in a `<bdi>`, as HTML
advises, or in a `<span>` with their own `dir` where the words alone do not show it, so the cell
keeps the frame's direction and its place. A table already set the other way keeps the drawing it
has, which design-kit neither specifies nor extends.

```html
<th scope="row"><bdi>سارة</bdi></th>
```

<details>
<summary>How a table is drawn</summary>

A frame is as wide as what holds it, so a table wider than that scrolls inside it. On a content page
it takes the page's column, past the measure its prose holds to, and in an explainer's section it
holds to the measure, as the section does. A table is in the small text, with each row ruled in the
line color. Its column headers are the muted text at medium weight, and a row's header is at medium
weight too. The outer cells keep no padding on their outer side, so the table's text lines up with
the prose around it. Which side is outer follows the `dir` on the frame or above it. A table turned
by CSS `direction` alone, with no `dir`, is not followed. It keeps its outer padding on the wrong
side, its pinned column unpinned and its frame's room for that column where nothing covers it, as
[Decision
0035](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0035-a-side-a-logical-property-cannot-follow-comes-from-dir.md)
says. At 48rem wide or less the cells keep a step closer to each other, so a table of a word and
four figures of up to three digits, with headers as long as "Average", fits a 320px phone at the
usual text size, on a content page and in an app's frame. The step follows the screen's width, not
the frame's, so a table in a narrow panel on a wide screen keeps the wider one, and paper takes the
closer step. Figures sit to the right and on screen never wrap, while text in a cell wraps and keeps
its first line level with the rest of its row. A figure column's header wraps as text does, so a
table of a word and two figures under headers of two words fits a 320px phone. On screen code in a
cell stays on one line, hyphens and spaces alike, so a token's name never breaks after `--dk-`, and
a long expression scrolls the frame as a wide table does. On paper a table up to the paper's width
shows whole, its figures and code wrapping. A table still wider than the paper, such as one of many
rounds, loses its last columns when printed, since design-kit does not scale it down to fit. A page
that holds one can suggest printing it landscape, or leave it to be read on screen, where it scrolls
in its frame. The frame's scroll padding keeps a target's room at its end edge, which a browser
counts as out of view. Words in a cell hidden with `dk-visually-hidden` take no width where they
sit, so they never widen the page. The frame holds no position of its own, so a page's piece placed
absolutely in a cell, such as a menu, hangs over the page rather than being cut by the frame.

A frame that scrolls further shows a shade at each edge it scrolls toward, since a phone hides its
scroll bar, and none at an end that is in view, so a frame whose table fits shows none. Each shade
grows as the frame's own scroll leaves that end, on any ground, either way the frame reads, and for
a visitor who asks for less motion too. It is drawn behind the cells and reaches only the last few
pixels of a cell the edge cuts, and under a pinned column the start's shade is hidden, where the
column's rule marks the edge. A browser that cannot tie an animation to a scroll shows no shade, and
neither do forced colors or paper.

</details>

#### A pinned first column

A table wider than a phone, such as the scores of each player across every round, can keep the
cells that name its rows in view while the rest scrolls sideways under them, so a reader in the
middle of it still knows whose row it is. The table takes `dk-table-pinned` beside `dk-table`, and
stays one table in its named frame, so a screen reader reads its heads as before.

<!-- example: pinnedTable -->

```html
<p class="dk-table-title" id="scores-title">Scores by round</p>
<div class="dk-table-scroll" role="region" aria-labelledby="scores-title" tabindex="0">
    <table class="dk-table dk-table-pinned" aria-labelledby="scores-title">
        <thead>
            <tr>
                <th scope="col">Player</th>
                <th scope="col" class="dk-table-number">Round 1</th>
                <th scope="col" class="dk-table-number">Round 2</th>
                <th scope="col" class="dk-table-number">...</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <th scope="row">Ana</th>
                <td class="dk-table-number">24</td>
                <td class="dk-table-number">31</td>
                <td class="dk-table-number">...</td>
            </tr>
        </tbody>
    </table>
</div>
```

The pinned cells take the page's ground, or a panel's, or a dialog's raised one, so the cells
passing under them never show through, and a rule at their end says where the pinned column stops. A
table on a ground of its own, such as a callout's, sets that ground in `--dk-table-ground`. The
table draws its borders cell by cell, so a pinned cell's rule travels with it. The pinned column
sticks to the frame's start and draws its rule on its inner side, both by the frame's `dir`. Only
the first column is pinned, and the header row scrolls with the table, since a table of a few rows
needs no pinned header.

A table whose cells hold a link or a button sets `--dk-table-pinned-size` on its frame to the pinned
column's width, 8rem unless it does, so what the browser scrolls into view stops beside the pinned
column, and once `attachTable` is attached the column's own width counts wherever it is wider. The
frame keeps that room at its start and a target's room at its end. On a phone at a large text size,
under 17.5rem wide, the column scrolls with the rest and the frame keeps no room for it, since a
column of names would leave no space for a figure beside it. At 17.5rem and wider, as on any phone
at the usual text size, it stays pinned. Names in the pinned column are kept short all the same,
since a long one widens the column wherever it stays pinned, and the wider text spacing a reader may
set narrows what is left beside it. No cell in the first column spans rows, since the cell after it
would be the one pinned.

A detail under a header's words, such as a player's total or a round not yet counted, is a `div`
with `dk-note` in the cell, on a line of its own at the normal weight in the muted text, its figures
of one width as every cell's are. A visually hidden comma before it makes a screen reader pause
between the words and the detail. A bare figure takes hidden words that say what it is, as " in all"
does in the example, so the header reads as "Ana, 212 in all" rather than "Ana, 212". A cell that
steps back, such as Out, takes `dk-muted`. Both hold 4.5 to 1 on design-kit's own grounds, the page,
a panel and a dialog, in both themes, and a page that sets `--dk-table-ground` checks its own. Keep
the detail short in a pinned column, since it widens the column as a long name does.

<!-- example: tableDetails -->

```html
<p class="dk-table-title" id="totals-title">Scores and totals</p>
<div class="dk-table-scroll" role="region" aria-labelledby="totals-title" tabindex="0">
    <table class="dk-table dk-table-pinned" aria-labelledby="totals-title">
        <thead>
            <tr>
                <th scope="col">Player</th>
                <th scope="col" class="dk-table-number">Round 1</th>
                <th scope="col" class="dk-table-number">Round 2</th>
                <th scope="col" class="dk-table-number">
                    Round 3<span class="dk-visually-hidden">,</span>
                    <div class="dk-note">not yet counted</div>
                </th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <th scope="row">
                    Ana<span class="dk-visually-hidden">,</span>
                    <div class="dk-note">212 <span class="dk-visually-hidden">in all</span></div>
                </th>
                <td class="dk-table-number">104</td>
                <td class="dk-table-number">108</td>
                <td class="dk-table-number">30</td>
            </tr>
            <tr>
                <th scope="row">
                    Ben<span class="dk-visually-hidden">,</span>
                    <div class="dk-note">95 <span class="dk-visually-hidden">in all</span></div>
                </th>
                <td class="dk-table-number">95</td>
                <td class="dk-table-number dk-muted">Out</td>
                <td class="dk-table-number">41</td>
            </tr>
        </tbody>
    </table>
</div>
```

### Code blocks

<!-- example: code -->

```html
<p class="dk-code-title" id="lock-title">The statement that holds the stock</p>
<pre
    class="dk-code"
    role="region"
    aria-labelledby="lock-title"
    tabindex="0"
    translate="no"
><code>UPDATE stock SET held = held + 1
WHERE product_id = $1 AND held &lt; on_hand;</code></pre>
```

On screen a block of code keeps its lines as written and scrolls inside itself, since wrapping would
break its indentation and show line breaks the code does not have. On paper it shows whole and wraps
its lines, so nothing is cut off. It is a named region with a tabindex of 0, for the same reasons as
a table's frame. Its title says what the code is for, such as "Run it yourself", rather than naming
its language. `translate="no"` keeps a browser's translation of the page off the identifiers. A
block never takes `lang` for its programming language, since `lang` names a human language. The
code starts right after `<code>`, since a line break there shows as a blank first line, and a `<` or
`&` in it is written `&lt;` or `&amp;`. The markup alone draws no copy button. A block gets one only
from a page's script, which sets it beside the title in a `dk-code-head` and attaches it, as the
copy button's section shows.

<details>
<summary>How a code block is drawn</summary>

A block sits on the card ground, or on the page's own ground inside a panel, so it reads as set into
what holds it. Its edge is transparent, and shows in forced colors and on paper, where the ground is
dropped. A block and its title carry no margin of their own, so outside a container that spaces what
it holds they take room only from what holds them, and a `dk-code-head` hidden above a block adds no
step under it. A block that scrolls further shows the table frame's shade at each edge it scrolls
toward, over its own ground, either way it reads, where the browser can draw it. Words hidden in a
block with `dk-visually-hidden` never widen the page, as in a table's frame.

</details>

## App pieces

App pieces build a page that works like a phone app, and each is shown live on [the app pieces
page](https://design-kit.dev/app-pieces/). That page also shows [a raised panel](#a-raised-panel)
and [a pinned first column](#a-pinned-first-column), which the reference keeps with Panels and
Tables.

### App frame

An app's screen is a frame as tall as the screen: a bar across the top that says where the visitor
is, a body that scrolls between, and a dock at the bottom for what the screen is for.
`components.css` styles the markup below with no script. The frame is the page's whole content, with
nothing above or below it but a skip link, since anything else would add to the screen's height and
push the dock out of view.

<!-- example: appFrame -->

```html
<div class="dk-app">
    <header class="dk-app-bar">
        <h1 class="dk-app-title">Round 3</h1>
        <button type="button" class="dk-button dk-button-text">Scores</button>
    </header>
    <main id="main-content" tabindex="0" class="dk-app-body">...</main>
    <div class="dk-app-toast">
        <div class="dk-toast">
            <p class="dk-toast-message" aria-hidden="true"></p>
            <div
                class="dk-visually-hidden dk-toast-status"
                role="log"
                aria-relevant="additions"
            ></div>
            <div class="dk-toast-buttons">
                <button
                    type="button"
                    tabindex="0"
                    class="dk-button dk-button-text dk-toast-action"
                    hidden=""
                ></button>
                <button
                    type="button"
                    tabindex="0"
                    class="dk-button dk-button-text dk-button-quiet dk-toast-close"
                    hidden=""
                >
                    <span aria-hidden="true">×</span>
                    <span class="dk-visually-hidden">Close</span>
                </button>
            </div>
        </div>
    </div>
    <section class="dk-app-dock" aria-label="Actions">
        <button type="button" class="dk-button dk-button-accent dk-button-tall">
            Save the round
        </button>
    </section>
    <nav class="dk-app-tabs dk-tabbar" aria-label="Sections">...</nav>
</div>
```

The bar's title is the page's only `h1`, so each screen has one and a screen reader finds it by its
heading. The bar has room for a mark before the title and one action after it. The body is the
page's `main`, and the one part that scrolls, so the bar and the dock stay in view. It stands what
it holds `--dk-space-4` apart, as an explainer does, and its padding puts the first of it that far
under the bar. It has `tabindex="0"` on every screen, so the keyboard reaches it and the arrow keys
scroll it whatever it holds, as a frame that scrolls always does in design-kit. The dock is a
`section` named for what it holds, so a screen reader moving by landmark finds the screen's main
button after the body. It holds that button at the larger target, and a second one below it, or a
compact one beside it in a row, where a screen has two.

`dk-app-toast` is a toast's place, above the dock, and `dk-app-tabs` is a tab bar's, at the bottom
edge. A screen leaves out any part it does not have, the dock included, and its row closes to
nothing. Each part names its row, so the order they are written in is the order the keyboard and a
screen reader take them, and it is the order above.

A page drawn in the frame says `viewport-fit=cover` in its viewport meta, which is what gives the
safe area tokens their values:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

<details>
<summary>How the frame is drawn</summary>

The frame is a grid of rows: the bar, the body, the toast's place, the dock and the tab bar's place.
Its column is a phone's whatever the screen, so every button, field, select and choice in it is the
target tall at every width, as on a phone, and one screen has one height of control. A page that
ends in a tab bar does the same, as does a dialog written inside either, or before or after it as
its sibling, or one that carries `dk-dialog-app`, and so do a theme switch, pills and tabs there,
and a button in a toast. A dialog set apart from the frame with no such class, such as one inside a
wrapper of its own, is drawn as a content page's is. A demo's strip and footer stay as they are on
every page. A page that shows a picture of a screen, such as a page of a design system's pieces,
gives `dk-picture` to the picture's wrapper or to the frame itself and makes it `inert`, so the
keyboard and a screen reader pass it by. A frame, a page that ends in a tab bar or a shown toast is
a picture when it carries `dk-picture` or sits inside an element with the class, and the page around
a picture keeps its column, its dialogs and its foot as a content page does. A pictured toast sits
in its place rather than over the foot of the page. A pictured frame or page that ends in a tab bar
is as tall as what it holds, its bars in their places in it rather than held to the screen, and the
page draws the edge, the corners and the room around it.

An inert picture draws the pieces a page would open or a script would attach as they stand once
opened or attached, by the sheet alone, since no script attaches a picture. A `dk-dialog` in an
inert picture is drawn open in its place, with no `open` written, so the live copy of the same
markup stays closed for `showModal()`. It keeps its width, edge, corners and shadow, starts at the
top of what holds it and stands the step of what holds it under a piece before it, a dialog and a
sheet in the middle of what holds them and a side dialog at its start, as tall as what it holds. It
is not modal, so the page keeps scrolling, and it never slides in. An inert picture shows every
dialog it holds open, so a page that wants one closed leaves it out. A button's panel is open in its
markup already, and where the pair stands outside a container that spaces what it holds, a
`dk-stack` around them stands the panel the step under its button. A content page in a picture
starts its words at its own inset, measured on its own width, and a picture of a page, a band or a
sheet gets no room from what holds it on the sides it runs to, so the page sets its own frame's
padding to nothing there. In an inert picture, the theme switch and a copy button, each with or
without `data-waits`, and a stepper's buttons are drawn as attached, each at its own display, a
read-only stepper shows its value alone, and the switch's line for a visitor without script is left
out. The switch shows System, the choice its markup checks. A picture without `inert` keeps them
hidden and its dialogs closed, so it never draws controls that look live and do nothing, and a page
can still open a dialog in it. Nothing in an inert picture is reached or heard, its live regions
included, and its name goes with the rest, so a picture that is the only copy on a page is named
outside the inert element, by a `figure` whose `figcaption` sits outside it or by a wrapper with
`role="img"` and an `aria-label` around it, never on it:

```html
<figure>
    <div class="dk-picture" inert>...</div>
    <figcaption>The end of a round, with the scores dialog open</figcaption>
</figure>
```

Two limits hold. A stepper at its least or its most is not marked so in a picture, since no script
reads its value, so plain markup writes `aria-disabled="true"` on that button. A waiting control
written as the bare child of a container that spaces what it holds still counts as out of sight to
the step, as its `hidden` says, so the piece after it stands the step from the piece before it. The
control written inside an element of its own takes its step, as a pair of theme pictures does.

Only a toast's attach function reads a height, the toast's and the body's, as it shows and while it
stays. A dock grows with what it holds and a tab bar grows at a large text size, so the body ends
where the rows below it begin. A toast floats over the foot of the body, just above the dock, where
the body has room for it, so showing or hiding one there never moves the dock under a thumb about to
press it again. While one floats, its place opens on a rule, under which the body scrolls as it does
under the bar, and the body leaves room for the toast after its last element, as many rows as its
attach function measured it at, up to five, so its last line scrolls clear of the toast and what the
keyboard reaches in it stops short of the toast. The attach function marks the frame with those
rows, as `data-toast-rows`, while the toast floats over the body, and the sheet keeps the room by
that mark, with or without `:has()` and through a body the page draws afresh. A page that writes a
toast already shown into a live frame writes the mark too, as [Toast](#toast) shows. The toast
floats, and the room is kept, where the body is the frame's own child, and where it sits deeper,
inside a form for one, the toast takes its row above the dock. Where the body would keep less than a
row and a half above that room, as on a phone on its side or at a large text size, the toast takes
its row above the dock instead, so nothing in the body is covered by it or the bar, and the attach
function scrolls the page by as much as the frame's foot moved, its dock or its tab bar where it has
none, so the foot stays under the thumb. The toast is measured again while it stays, as the screen
turns or the text size changes. The room is that element's margin, so the body ends in a block, such
as a paragraph or a list, as its content does. On a screen too short for the frame the toast takes
its row above the dock, or the tab bar where there is none, and `attachToast()` scrolls the page at
once by as much as that foot moved, in every engine, whether or not the page was scrolled. It stops
short of taking a control that shows focus out of sight, and a foot below the window is left to
move. Each row but the body's is never shorter than what it holds, and the body keeps
`--dk-app-body`, 8rem, a few lines, so where the rows come to more than the screen the page scrolls
and no row covers its neighbor or squeezes the body to nothing. What the body holds out of sight,
such as a row's words for a screen reader, scrolls with it and never lengthens the page.

The frame's height is `100dvh`, the dynamic height, so a phone browser's own bars coming and going
do not push the dock out of view. A pictured frame is as tall as what it holds instead, as the app
frame's first paragraph says. The bar pads itself past `--dk-safe-top`, so its ground runs up under
a notch and its title starts below it. The frame pads itself past the side safe areas, and its
lowest part, the tab bar, or the dock or the body where nothing comes after it, pads itself past
`--dk-safe-bottom`, so its ground runs down under the home indicator and what it holds stays clear
of it, even where the page scrolls whole. The bar, the body, the toast's place and the dock pad
their sides by `--dk-app-side`, the held step, no more than 16px at any text size, as a panel's
words stand in, so at a large text size the frame's words keep their room. On a page with an app's
frame or a tab bar, the band insets take the same held step, so the skip link and a demo's strip
start where the frame's words do.

The bar is `--dk-app-bar` tall, 4rem, or taller where a long title wraps, which it does within the
room the mark and the action leave. An action takes a row of its own under the title where the
title's longest word would not fit beside it, except in a picture or where the title is in an
element of the page's own. On a phone at a large text size in the browser's settings, under 16rem
wide, the title takes a row of its own under the mark and the action, across the bar's whole width,
keeping its size and every word, and it stays first in the markup. On a wide screen the frame stays
within `--dk-app-column`, 28rem, in the middle. Where the rows come to more than the screen and the
page scrolls whole, a swipe that reaches the body's end carries on to the page, so the dock and the
tab bar below are reached the same way. The page under the frame neither reloads on a pull past the
top of the body nor bounces. The body is the containing block for what it holds, so a menu that
should draw over the frame is drawn in the top layer, as a `popover` is, not by `position: absolute`
alone.

On a screen less than 24rem tall, a phone on its side or a page zoomed until its window is a few
lines tall, the frame is as long as what it holds and the page scrolls whole, so the bar and the
dock never squeeze the body out of reach. On a phone on its side the frame pads past a side safe
area only by what the column's own margin does not already clear. On paper the frame is as long and
as wide as what it holds and the body prints whole.

</details>

#### A screen that leaves room for a toast

A screen that fills the body, such as one with its controls at its foot, would have something to
scroll as a toast shows, and the toast would cover its last part. Set its least height short of the
body by `--dk-app-toast-room`, the room a toast of one row takes, and, where the frame holds, such a
toast covers nothing and moves nothing. A toast of more rows, as even a short one is on a phone at
twice the text size or under wider text spacing, takes more room than that, one `--dk-target` for
each row more, and the body scrolls to clear it as it does for any screen.

```html
<main id="main-content" tabindex="0" class="dk-app-body">
    <div class="round">
        <header>...</header>
        <div class="round-keys">...</div>
    </div>
</main>
```

```css
.round {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    gap: var(--dk-flow-step);
    min-height: calc(100% - var(--dk-app-toast-room));
}

.round-keys {
    align-self: end;
}
```

The screen is the body's one child, so the room the body keeps under its last element is the
screen's own margin. Only the least height reads the property, so a screen taller than the body
scrolls as it would. The column is `minmax(0, 1fr)` so a wide piece in the screen, such as a table,
scrolls in its own frame, and the gap keeps the header and keys a flow step apart where the screen
outgrows the body. The keys stand that room above the body's foot whether or not a toast shows, so
they never move as one comes and goes.

On a screen under 24rem tall, as a phone is at twice the text size, the frame is as long as what it
holds and the page scrolls whole. There a toast takes its row above the dock, the body keeps no
room, and the least height reads as none, so the screen keeps its content's height with its keys a
flow step under its header.

#### A compact action beside the main one

<!-- example: dockInline -->

```html
<section class="dk-app-dock" aria-label="Actions">
    <div class="dk-app-dock-inline">
        <button type="button" class="dk-button dk-button-tall">
            <span class="dk-button-label">Scores</span>
        </button>
        <button type="button" class="dk-button dk-button-accent dk-button-tall">
            <span class="dk-button-label">Save the round</span>
        </button>
    </div>
</section>
```

Where a screen has a compact action beside its main one, such as Scores beside the button that moves
a round on, `dk-app-dock-inline` holds the two on one row: the compact action at its own width and
the main one taking the rest, never under the target's width or its own longest word, its words
wrapping inside it where they must, and the two stretched to one height. Each keeps the target as
its least width, with a step less padding at its sides, so at twice the text size on a 320px phone a
compact word such as Scores still shares the row, and the main action can be narrower than it is
tall, though never under the target. Where the two cannot share it, as a compact word as long as
Scoreboard or a compact action of several words cannot at that size, they take two rows rather than
scroll the page sideways or cut a word. A main action whose words are in its label, as above, lets a
word wider than the dock break inside it. Keep the compact action to a short word. The main action
is last, so it sits nearest the thumb and comes last in the keyboard's order, after the one used now
and then.

### Tab bar

A tab bar holds an app's top-level places at the bottom of a phone, under the thumb. It is a `nav`
holding a list of links, from two to five, each a label with room for an icon over it.

<!-- example: tabBar -->

```html
<nav class="dk-tabbar" aria-label="Sections">
    <ul>
        <li>
            <a href="/" aria-current="page">
                <svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                    ...
                </svg>
                Play
            </a>
        </li>
        <li>
            <a href="/history/">
                <svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                    ...
                </svg>
                History
            </a>
        </li>
        <li>
            <a href="/players/">
                <svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                    ...
                </svg>
                Players
            </a>
        </li>
    </ul>
</nav>
```

Each place has an address, so the links are links and take no tab role. The link for the place the
visitor is in carries `aria-current="page"`, or `aria-current="true"` on a page beneath that place,
and is drawn in the page's text color at the strong weight under an accent line, so it is told apart
by more than its color. Every link has a label, one short word where it can be, since five links
share a phone's width. An icon is an `svg` before the label, hidden from a screen reader, which the
bar draws at 1.5rem.

In an app's frame the bar is the frame's last part, `class="dk-app-tabs dk-tabbar"`, after the dock
in the keyboard's order, and the frame keeps it clear of the home indicator. On a page that scrolls
whole, the bar is the last child of an element with `dk-tabbar-page`, the `body` as a rule:

```html
<body class="dk-tabbar-page">
    <main id="main-content" tabindex="-1" class="dk-app-body">...</main>
    <nav class="dk-tabbar" aria-label="Sections">...</nav>
</body>
```

Its content takes `dk-app-body`, padded as a frame's body is, a step above and below and the frame's
sides at each side, and spaced by the flow, so its words start where the bar's and a frame's do. On
such a page the body grows with what it holds and the page scrolls whole, so it takes no tabindex of
0 as a frame's body does. Such a page says `viewport-fit=cover` in its viewport meta, as a frame's
does, which is what gives the safe area tokens their values. `dk-tabbar-page` makes its element a
column, so the page's other children are that column's items, each as wide as the column unless it
sets a width of its own, apart from a link hidden until focus, which shows at its words' width.

<details>
<summary>How the bar is drawn</summary>

The links share the bar's width evenly where their labels fit, and each is at least
`--dk-target-large` tall. A link is never narrower than its label's longest word, so one with a long
word takes more than an even share, and where the words cannot share a row the links take another. A
label of several words wraps between them and the bar grows with it, so nothing is cut off. Only a
word longer than the whole bar breaks.

`dk-tabbar` draws the bar and places nothing. `dk-tabbar-page` is the app's column, as a frame is:
`--dk-app-column` wide at most, in the middle of a wide screen, at least as tall as the screen, and
padded past the side safe areas. The bar in it sticks to the bottom of the screen while the page
scrolls, over the page at `--dk-stack-bar`, and pads itself past `--dk-safe-bottom`. In a picture
the page is as tall as what it holds and its bar sits at its foot, raised over nothing and with no
room for a phone's edges. On a short page it is still at the bottom. At the page's end it sits after
the last of the content and never over it, so the page pads by no height. The page's root has a
`scroll-padding-bottom` that holds a bar of two rows, with the labels of one row on two lines, so
what the keyboard reaches, or a link within the page leads to, stops short of a bar up to that tall,
in a browser with `:has()`. A taller bar, such as one of three rows, can cover part or all of what
the keyboard reaches. Five links with long labels, such as Dashboard, Statistics, Notifications,
Standings and Settings, take three rows on a phone up to 390 pixels wide where the page sets its own
root to twice the usual size. A page that sets its root that large keeps to four links, with shorter
words for a phone 320 pixels wide.

On a screen less than 24rem tall, a phone on its side or a page zoomed until its window is a few
lines tall, the bar scrolls with the page and waits at its end, so it takes no part of a screen that
short. So it does on a screen 18rem wide or less by the browser's own text size, a phone at a large
text setting, where its links can take more rows than the page keeps room for. A text size the page
sets on its root does not count toward that width, so there the bar stays at the bottom of the
screen.

Only the current link has a line, and the others are padded to its depth, so forced colors draw one
line, and there the current link stands on `Highlight`, as the current tab and pill do. A tab bar
does not print, and a page that ends in one prints as long as what it holds.

</details>

### Button grid

A grid of buttons is a set picked from, such as the cards in a hand, each a toggle that says
whether it is on, or a pad of plain keys that act when pressed, as a number pad's do. It is classes
alone, since the cells' state is the page's.

<!-- example: buttonGrid -->

```html
<div class="dk-button-grid" role="group" aria-label="Cards in hand">
    <button type="button" class="dk-button" aria-pressed="true">
        <span class="dk-button-label">7</span>
    </button>
    <button type="button" class="dk-button" aria-pressed="false">
        <span class="dk-button-label">8</span>
    </button>
    <button type="button" class="dk-button" aria-pressed="true">
        <span class="dk-button-label">9</span>
    </button>
    <button type="button" class="dk-button" aria-pressed="false" aria-disabled="true">
        <span class="dk-button-label">10</span>
    </button>
</div>
<div class="dk-button-grid dk-button-grid-tall" role="group" aria-label="Score">
    <button type="button" class="dk-button"><span class="dk-button-label">1</span></button>
    <button type="button" class="dk-button"><span class="dk-button-label">2</span></button>
    <button type="button" class="dk-button dk-button-icon">
        <svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
            <path d="M8 4h13v16H8l-6-8z"></path>
            <path d="m11 9 6 6m0-6-6 6"></path>
        </svg>
        <span class="dk-visually-hidden">Delete</span>
    </button>
</div>
<div class="dk-button-grid dk-button-grid-fixed" role="group" aria-label="Points scored">
    <button type="button" class="dk-button"><span class="dk-button-label">1</span></button>
    <button type="button" class="dk-button"><span class="dk-button-label">2</span></button>
    <button type="button" class="dk-button"><span class="dk-button-label">3</span></button>
    <button type="button" class="dk-button"><span class="dk-button-label">4</span></button>
    <button type="button" class="dk-button"><span class="dk-button-label">5</span></button>
    <button type="button" class="dk-button"><span class="dk-button-label">6</span></button>
    <button type="button" class="dk-button"><span class="dk-button-label">7</span></button>
    <button type="button" class="dk-button"><span class="dk-button-label">8</span></button>
    <button type="button" class="dk-button"><span class="dk-button-label">9</span></button>
    <button type="button" class="dk-button dk-button-grid-span">
        <span class="dk-button-label">0</span>
    </button>
    <button type="button" class="dk-button dk-button-icon">
        <svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
            <path d="M8 4h13v16H8l-6-8z"></path>
            <path d="m11 9 6 6m0-6-6 6"></path>
        </svg>
        <span class="dk-visually-hidden">Delete</span>
    </button>
</div>
```

The grid is a `role="group"` named for what it holds, by `aria-labelledby` where the screen shows
that name already, and each cell is a `dk-button`, never an accent one, since a filled cell reads as
a toggle that is on. A toggle carries `aria-pressed`, so a screen reader says whether it is on, and
acts at once, so it is never a checkbox in a form. A plain key carries no pressed state, and is
named for what it enters, with a name out of sight where its face is a mark, which it draws as an
icon in an icon button, as Delete is above. A grid where only one can be on is a choice field.

A cell marked `aria-disabled` keeps its place in the tab order and still fires its click, so the
page's handler ignores it, as the `Button` component does when it is off. Each cell is a stop for
the Tab key. A page with many cells gives the group one stop instead with `attachRoving(grid, {
signal })` in `./controls`, or `useRoving()` in React, so the arrow keys move between cells and Home
and End reach the ends. Its `orientation`, `current` and `onMove` are as [Tabs](#tabs) has them. Up
and down move to the nearest cell in the row above or below as the grid is drawn, so it holds at any
count of columns, left and right follow the page's reading direction, and an arrow held with Alt,
Control or Command is left to the browser. A cell marked off keeps its place, a cell that is
disabled or out of sight is passed over and never the stop, and where the cell that had focus is
taken out, focus goes to the next cell still there, or the one before, on a page whose body a
visitor can type in too. A grid the page attaches inside a frame of its own origin keeps its one
stop, its arrows and that hand on in the frame as on the page. A grid attached while it is drawn at
no size, as in a closed `details` or under `hidden`, places its stop as it comes into sight, and a
cell a page's rule hides as it resizes the grid hands the stop on. A grid with the group's role, as
above, or none takes the toolbar's while attached, so a screen reader says the arrows move within
it, and keeps its `aria-label`, which a toolbar needs. Taken down, as [Taking a control
down](#taking-a-control-down) has it, each cell takes back its own tabindex and the grid its own
role.

The page sets how many columns it wants in `--dk-button-grid-columns`, in its own sheet, three
unless it does:

```css
.hand {
    --dk-button-grid-columns: 6;
}
```

A keyboard or a number pad keeps its rows at every width, so a page marks its grid
`dk-button-grid-fixed`. A fixed grid draws the columns asked for at every width, each an even
share of the grid. A cell marked `dk-button-grid-span` draws across two of them, as the zero does
above. A page sets another count in `--dk-button-grid-span` on the cell, such as six for a space
bar, and the cell never spans more columns than the grid has. In a grid without
`dk-button-grid-fixed`, which drops columns as it narrows, a cell marked `dk-button-grid-span`
draws one column.

```css
.keyboard {
    --dk-button-grid-columns: 10;
}

.keyboard .space {
    --dk-button-grid-span: 6;
}
```

A fixed grid's cells have no inline padding. Each is at least the target wide wherever the grid has
2.75rem for each column and 0.5rem for each gap between columns, or 3.5rem a column in a tall grid.
Where the grid is narrower, its cells share its width evenly and draw under the target. A word wider
than its share breaks inside its key, and a single letter wider than its share runs past it. Each
column and the gap beside it keep at least 24px, the least WCAG 2.2 allows for a target with its
spacing, wherever the grid has 24px for each column less one gap. For a keyboard of ten at the usual
text size, that is 232px. So a page asks for no more columns than its narrowest screen holds at the
largest text size it supports. In an app's frame on a phone 320px wide, inside its 16px gutters, a
number pad of three keeps the target up to 1.9 times the text size. A keyboard of ten keeps its
letters inside its keys up to 1.25 times the text size, or 1.5 times from 360px wide. In a modal
dialog on a phone 320px wide, a letter runs past its key from 1.25 times the text size. Up and down
from a cell across two or more columns move to the nearest cell in the row above or below. Where two
are as near, they move to the one first in reading order, as up from the zero reaches the 7.

<details>
<summary>How the grid is drawn</summary>

Where the columns asked for would make a cell narrower than `--dk-target`, a grid that is not fixed
draws fewer. A grid of four, six, eight, nine, ten or twelve cells draws the most columns that fit
and divide its cells evenly, so six cells asked for in six columns, in an app's frame on a phone
320px wide inside its 1rem gutters, draw as two rows of three, never five and one. Where none larger
fits, the grid draws two columns, and where not even two fit, one. A grid of fewer cells than the
columns asked for keeps them in one row wherever they all fit. A grid of any other count, such as
thirteen, draws as many as fit, five on that phone. Where the columns asked for fit, the grid draws
them, whatever count of cells it holds, and the grid counts its cells again as a page adds or takes
one away. Each cell is at least the target tall. In a `dk-button-grid-tall` grid each is at least
`--dk-target-large` both ways, for keys pressed at arm's length, and a `dk-button-tall` cell is that
tall in any grid. The cells are spaced by 0.5rem, and a label wraps within its cell at a large text
size. The grid takes the width of what holds it, so it sits in a block with a width of its own,
never in a box that shrinks to fit what it holds. In such a box a grid draws one column, and a fixed
grid draws its columns only as wide as their words.

A toggle that is on is filled in the text color with the page's ground as its words, at the strong
weight, so on and off differ by how light the cell is and by weight, not by hue alone, and the
accent is left to the one action the view leads with. Under a pointer its edge turns to the accent,
text selected on it swaps the pair so it stays in sight, and forced colors fill it in the system's
selection colors. A cell that is off, by `disabled` or by `aria-disabled`, has a dashed edge and
keeps the page's text color, where a faded one is hard to tell from a toggle that is only not
pressed, and in forced colors takes the system's gray as any off button does. One that is off and on
keeps a thicker edge in the control's color, or in the highlight in forced colors, and the strong
weight of a toggle that is on. A cell reads the button's `--dk-button-shadow` and
`--dk-button-press`, so a page that sets them gives every cell a shadow and a press, and a toggle
that is on rests where a held one lands.

</details>

### Rows

A list of rows holds the games played, the players or the steps to install: each row a title, a
muted line of detail under it, and room at its end for a figure, a tag, one button or a group of
buttons, with a rule between rows. It is classes alone, since a row holds no state of its own.

<!-- example: rows -->

```html
<ul class="dk-rows" role="list">
    <li>
        <a class="dk-row" href="/games/12/">
            <span class="dk-row-text">
                <span class="dk-row-title">Flip 7</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">Four players, won by Ana</span>
            </span>
            <span class="dk-visually-hidden">,</span>
            <span class="dk-row-figure">
                212
                <span class="dk-visually-hidden">points</span>
            </span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </a>
    </li>
    <li>
        <button type="button" class="dk-row">
            <span class="dk-row-text">
                <span class="dk-row-title">Skyjo</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">Three players, in play</span>
            </span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </button>
    </li>
    <li>...</li>
</ul>
<ul class="dk-rows" role="list">
    <li>
        <div class="dk-row">
            <span class="dk-row-text">
                <span class="dk-row-title">Ana</span>
                <span class="dk-row-detail">Played 12 games</span>
            </span>
            <button type="button" class="dk-button dk-button-text">
                Remove
                <span class="dk-visually-hidden">Ana</span>
            </button>
        </div>
    </li>
    <li>...</li>
</ul>
```

The list is a `ul` with `role="list"`, since Safari drops a list's role from one drawn with no
bullets, and with it the number of rows a screen reader says. A list with no rows is not drawn, so
a page puts an empty state in its place, as below.

A row is a link, is a button or holds a button, never more than one, so a tap never does two things.
A row that leads somewhere is one `a.dk-row` across its width, one stop for the keyboard, ending in
a chevron, a `dk-row-sign` hidden from a screen reader, that says so on a phone, where nothing
hovers. It is named by all of its words with the title first, so a screen reader says the title
before the rest, and a visitor who speaks to their device can say any of what they see. A comma out
of sight after the title and before the figure makes a pause between them when read aloud, and a
figure's unit out of sight says what it counts. A row that acts at once, such as opening a game's
scores, is a `button.dk-row` with `type="button"`, across its width and named by its words as a link
row is. In a plain list it ends in a `dk-row-sign` as a link row does, so it reads as something to
tap on a phone, while [a list of options](#a-list-of-options) writes its rows with none. A row a
visitor cannot use for now is [off](#a-row-that-is-off), drawn as an off button is. A row with an
action of its own, such as removing it, is a `div.dk-row` with the button at its end, named for what
it does and to which row, with the row's name out of sight where the button's face says only the
action. An action that removes a row acts at once with a toast that offers Undo, in place of asking
first. A figure at the end is a `dk-row-figure`, and a tag a `dk-pill`. A detail whose figures line
up down the rows, such as a seat, takes [`dk-figures`](#split-rows-notes-and-numerals) beside
`dk-row-detail`.

A row's figure is the amount alone, such as "$12,400.00". A figure as long as "$12,400.00 a month"
leaves the title too little room on a phone, and its words can break partway. Words in sight that go
with the amount belong in the row's detail, such as "Paid monthly" for "a month" or "Stock, out of
2,000" for "of 2,000". The detail is read aloud before the figure, so write it to make sense there.
A long word in the title needs a shorter figure still. On a phone 320 pixels wide, "$1,240,000.00"
breaks "Infrastructure" in a tile, though not in a plain row, and a tile in a panel has less room
again.

A list of rows does not belong in a table's cell. On a phone the column is often too narrow for a
title beside its figure, so the title's words can break, beside a short figure too. Give each item a
row of the [table](#tables) in place of a row in a list, its name the row's header and its amount in
a `dk-table-number` cell, which keeps their words whole:

```html
<tr>
    <th scope="row">Harbor mug</th>
    <td class="dk-table-number">$12</td>
    <td>Front shelf</td>
</tr>
```

<details>
<summary>How the rows are drawn</summary>

Each row is at least `--dk-target` tall, and at least `--dk-target-large` in a list whose classes
are `dk-rows dk-rows-tall`. A row pads each side by the room a focus ring takes. In an explainer, a
content page, a band, a panel, a callout, an app's body, a dialog or a column marked `dk-padded` it
reaches past the column by as much, as the pills and the choices do, so its words start on the
column's line, while a list at a page's bare edge or in a table's cell keeps its rows inside it, so
nothing scrolls sideways. In a table's frame an inner cell's padding holds the ring, so the words
there stay on the column's line, while a row in the first or last cell in sight stays inside the
cell on the side toward the frame's edge, whichever way the list or the row reads, with the
direction taken from `dir` on the frame or what holds it, not from CSS `direction` alone, so the
words in the first cell stand in from the header's by the room the ring takes. Any container that
pads its content, such as a panel, a band, a callout, a dialog or anything marked `dk-padded`, loses
its reach on that side when written in an outer cell. A block of the page's own that scrolls
sideways is the page's to pad by that room, since design-kit cannot tell it from the column. A
button at its end sits in the middle of its height. The rule between rows is in the line color,
which forced colors keep as an edge, and a row takes no ground of its own, so a list sits on a page
or a panel alike. The end sits on the line of the title's first line, so a long title wraps and the
row grows with its end still beside where the title starts, and a row of one line sits in the middle
of its height. On a screen narrower than 18 times the visitor's text size, as at a large text size
on a phone, every row with a figure moves its figure to a full line under its words, ending at the
row's end, and its sign ends the title's line, so the words read across however long the figure is
and the figures and the signs each line up down the list, with the sign of a row that has no figure
too. A button or a group of buttons after the figure takes a line under it. A figure too long for
one line wraps at a space and never inside an amount, which would read as two. An amount wider than
the line, as "$12,400.00" can be in a tile in a panel at twice the text size on the narrowest phone,
runs on past the line's end while the row keeps its width, so a short figure suits a tile there. The
screen's width and the text size decide this, never a row's words or its figure, so on such a screen
no list holds some figures beside their words and some under them. A screen at the usual text size,
from 320 pixels up, is wider than 18 times it. There a row draws its figure beside its title, in a
popover or a table's column sized by its content as well as on a page, but for a row with a picture
and a tile in columns, whose figure moves under the words where they would have less than twelve
characters.

A link row's chevron is in the muted color. Its focus ring is drawn inside it, around the whole row,
and a pointer over it, or a thumb pressing it, underlines the title. A figure is in the mono face
with figures of one width, so a column of them lines up.

</details>

A page whose own column pads its content, such as a store's results in its own `main`, marks that
column `dk-padded`, so the rows, an empty state and a theme switch in it start on the column's line
as they do in design-kit's containers. The class draws nothing, no padding, margin or ground, so the
page pads the column in its own sheet, on each side and at every width, by at least the ring's room,
`--dk-ring-width` and `--dk-ring-offset` together, 4px. The rows and an empty state reach past the
column at any depth, so the page marks the column whose padding stands beside them. They reach past
the sides of any box of the page's own between that column and them as well, such as an unpadded
aside in a grid, so that box keeps the ring's room at each side, as its own padding or as a gap of
at least 4px to what stands beside it. A box that scrolls or clips its overflow keeps that room as
its own padding, since it cuts the row and its ring at its edge.

```css
.results {
    padding-inline: var(--dk-space-4-held);
}
```

#### A row that is off

A row a visitor cannot use for now, such as a filter that would find nothing once another is chosen,
is off. It takes `aria-disabled="true"`, so it keeps its stop and focus stays on it. Say why it is
off in its `dk-row-detail`, such as "None with Acme", which is read as part of its name. An off link
row keeps its `href` and takes no `role` and no `tabindex`, so every browser's Tab treats it as it
treats the live rows beside it, Safari's, which passes over links, included:

```html
<ul class="dk-rows" role="list" aria-label="Brands">
    <li>
        <a class="dk-row" href="./acme/">
            <span class="dk-row-text"><span class="dk-row-title">Acme</span></span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </a>
    </li>
    <li>
        <a class="dk-row" href="./bolt/" aria-disabled="true">
            <span class="dk-row-text">
                <span class="dk-row-title">Bolt</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">None with Acme</span>
            </span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </a>
    </li>
</ul>
```

The page stops an off row's press with one listener on the document, since a click and Enter, with
or without a key held, each send the row a `click`, and a middle click sends an `auxclick`. It reads
the row as the press lands, so a row the page draws or turns off later is covered too. It listens in
the capture phase, before any listener below it, so a router that listens on the page's root or the
`html` element sees the press already stopped, and no handler below can keep the press from it:

```js
for (const type of ['click', 'auxclick']) {
    document.addEventListener(
        type,
        (event) => {
            if (
                event.target instanceof Element &&
                event.target.closest('a.dk-row[aria-disabled="true"]')
            ) {
                event.preventDefault();
            }
        },
        true
    );
}
```

To turn a row off, the page sets `aria-disabled="true"`, and to turn it on, it takes it away. The
row stays a link throughout, so focus stays on it. The link's menu, a long press on a phone and a
drag to the tab bar still open an off row's `href`, which no script stops, and so does a press
before the page's script has run. So the `href` must lead to a page that works, where the live row
would, such as results that say there are none. A React page, which writes the row itself, may call
`preventDefault()` in the row's `onClick` and `onAuxClick` while it is off in place of the listener,
and keeps the listener for any off row it draws outside React. A page whose own script handles a
row's press, as a router does, checks `aria-disabled` in its `click` handler and returns early,
calling `preventDefault()`, and so does a button row's handler, as for [a button that is
off](#buttons). A button row takes `disabled` in place of `aria-disabled` only where it should leave
the tab order.

The off link row of 0.9.26, with no `href` and with `role="link"` and `tabindex="0"`, still works
and is drawn the same, but Safari's Tab stops on it and passes over the live rows beside it.

An off row is drawn as an off button is, in the muted color with the plain pointer and its title at
the normal weight, lighter than a live row's, and takes no underline under a pointer, a press or
the keyboard. In forced colors it takes `GrayText`.

#### An empty state

A list, a table or a set of rows with nothing in it yet draws a `dk-empty` in its place: what is
missing, in words, and the next step as a button under it, with no picture needed:

<!-- example: empty -->

```html
<div class="dk-empty">
    <p>No players yet.</p>
    <button type="button" class="dk-button">
        <span class="dk-button-label">Add a player</span>
    </button>
</div>
```

The words are the muted text at the body size, and the empty state has no ground and no edge, so it
never reads as a callout. Its sides are a row's, so its words start where a row's title would, on
the column's line in an explainer, a content page, a band, a panel, a callout, an app's body, a
dialog or a column marked `dk-padded`, and inside a bare edge, with `--dk-space-3` above and below.
Its button is a plain `dk-button`, never the accent one, since the accent action is the dock's, and
a screen whose add control is already in view leaves it out and says in the words where that control
is. It is not live: it is read where it is, as the list would be.

A list a visitor empties, as a search that matches nothing does, says so on the screen's
[status line](#status-line) once they stop typing, naming what they searched for so a typo is
heard, and its empty state offers to clear the search. Clearing it takes away the button just
pressed, which a keyboard or a screen reader was on, so focus goes back to the search field, with
the whole list under it again:

<!-- source: games -->

```tsx
import { useId, useState } from 'react';

import { Button, InputField, useFocusAfterDraw, useStatus } from '@jasonsdevspace/design-kit/react';

const GAMES = ['Flip 7', 'Skyjo', 'Wizard'] as const;

/** The games whose names hold the search, matched whatever the case. */
const matching = (search: string) =>
    GAMES.filter((game) => game.toLowerCase().includes(search.trim().toLowerCase()));

/** What the empty state and the status line say when the search matches nothing. */
const noMatch = (search: string) => `No games match “${search.trim()}”.`;

/** How long the search's words wait, in milliseconds, for a visitor to stop typing. */
export const SEARCH_SETTLE = 700;

/** What the status line says once a visitor stops typing. */
const counted = (search: string) => {
    const found = matching(search).length;
    if (found === 0) return noMatch(search);
    return `${String(found)} ${found === 1 ? 'game matches' : 'games match'}.`;
};

/**
 * Saved games narrowed by a search, under a `StatusProvider`. A search that matches nothing puts
 * the empty state in the list's place, with a way to clear the search.
 */
export const Games = () => {
    const [search, setSearch] = useState('');
    const field = useId();
    const say = useStatus();
    const focusNext = useFocusAfterDraw();
    const shown = matching(search);
    const clear = () => {
        setSearch('');
        say(`Search cleared, ${String(GAMES.length)} games.`);
        // The empty state and the button pressed go, so focus goes back to the search.
        focusNext(field);
    };
    return (
        <section className="dk-stack dk-stack-heading" aria-labelledby={`${field}-heading`}>
            <h2 id={`${field}-heading`}>Saved games</h2>
            <InputField
                id={field}
                label="Search the games"
                type="search"
                value={search}
                onChange={(event) => {
                    setSearch(event.target.value);
                    say(counted(event.target.value), { settle: SEARCH_SETTLE });
                }}
            />
            {shown.length > 0 ? (
                <ul className="dk-rows" role="list">
                    {shown.map((game) => (
                        <li key={game}>
                            <a
                                className="dk-row"
                                href={`/games/${game.toLowerCase().replaceAll(/\s+/g, '-')}/`}
                            >
                                <span className="dk-row-text">
                                    <span className="dk-row-title">{game}</span>
                                </span>
                                <span className="dk-row-sign" aria-hidden="true">
                                    ›
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="dk-empty">
                    <p>{noMatch(search)}</p>
                    <Button onClick={clear}>Clear the search</Button>
                </div>
            )}
        </section>
    );
};
```

#### A row with several buttons

<!-- example: rowActions -->

```html
<ul class="dk-rows" role="list">
    <li>
        <div class="dk-row">
            <span class="dk-row-text">
                <span class="dk-row-title">Ana</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">Seat 1</span>
            </span>
            <span class="dk-row-actions">
                <button type="button" class="dk-button dk-button-icon" aria-disabled="true">
                    <svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                        <path d="M12 19V5M6 11l6-6 6 6"></path>
                    </svg>
                    <span class="dk-visually-hidden">Move Ana up</span>
                </button>
                <button type="button" class="dk-button dk-button-icon">
                    <svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                        <path d="M12 5v14M6 13l6 6 6-6"></path>
                    </svg>
                    <span class="dk-visually-hidden">Move Ana down</span>
                </button>
                <button type="button" class="dk-button dk-button-icon">
                    <svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                        <path d="M6 6l12 12M18 6L6 18"></path>
                    </svg>
                    <span class="dk-visually-hidden">Remove Ana</span>
                </button>
            </span>
        </div>
    </li>
    <li>...</li>
</ul>
```

A row whose end holds more than one button, such as a seat's move up, move down and remove, puts
them in a `dk-row-actions` group after its text, a step apart. The text keeps room for about twelve
characters of its own size beside the group, and where the row has less, at a large text size or on
a narrow phone, the group moves under the text to the row's end, so a name reads across rather than
down the screen a letter at a time. Every row in a list moves its group at the same size, so the
buttons stay in one column down the list. A group wider than the row, at twice the text size on the
narrowest phone, wraps inside itself. A row with a picture keeps it beside the text where the text
keeps its twelve characters, and where it would not, the picture moves above the text at the row's
start. The buttons keep their order, and the keyboard reaches them after the row's text, as it does
one button. A row with one button at its end needs no group.

Each button is named for what it does and to which row, as a single one is, with the name out of
sight where the button shows only an icon. A button that cannot act for this row, such as the first
seat's Move up, is off with `aria-disabled="true"` rather than taken away, so the buttons keep their
places down the list, and a press of it that moved the seat to the top keeps focus on it.

#### A row with a picture

<!-- example: rowPicture -->

```html
<ul class="dk-rows" role="list">
    <li>
        <a class="dk-row" href="/players/ana/">
            <img class="dk-row-picture" src="/players/ana.jpg" alt="" loading="lazy" />
            <span class="dk-row-text">
                <span class="dk-row-title">Ana</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">Played 12 games</span>
            </span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </a>
    </li>
    <li>...</li>
</ul>
```

A `dk-row-picture` as a row's first child, such as a player's face, sits at the row's start in a
column of its own, so every title in the list starts on one line. It is `--dk-target` wide and tall
and cropped to fill that square, or the size a page sets with `--dk-row-picture-size`, with
design-kit's corners, and never more than a quarter of the screen's width, so the text keeps its
room on a phone. [A picture that is not square](#a-picture-beside-the-words-that-is-not-square) sets
its shape too. Beside the picture the text keeps room seven times its own size wide, enough for a
word of about ten letters at a tile's title size, with the sign beside it. Where the row is
narrower, as on a phone at a large text size, the picture moves above the text, at its start, and
where the text and the sign don't fit on one line, the sign ends the row on the line under it.
Beside a figure or a group of buttons the text keeps twelve characters instead, and where it would
have less the figure or the group moves under the words, a figure with the sign after it. On a
screen narrower than 18 times the visitor's text size, in a list that has a figure, every figure
stands under its words and every sign ends its title's line, as in [any row with a figure](#rows).
Rows of one kind, those that end in a sign alone, in a figure or in a group of buttons, make the
same choice at the same width. The title names the link, so the picture has empty alt text, and the
link's name starts with its title. It sits inside the room the row keeps for its focus ring, so the
ring never covers it.

#### Tiles

A list of tiles offers a few places to go, such as the games to start, each on a ground of its own.

<!-- example: rowTiles -->

```html
<ul class="dk-rows dk-rows-tiles" role="list">
    <li>
        <a class="dk-row game-flip-7" href="/new/?game=flip-7">
            <span class="dk-row-text">
                <span class="dk-row-title">Flip 7</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">3 or more players</span>
            </span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </a>
    </li>
    <li>...</li>
</ul>
```

```css
.game-flip-7 {
    --dk-tile-ground: light-dark(rgb(255 236 214), rgb(74 46 20));
}
```

A list of tiles is a list of rows with `dk-rows-tiles` beside `dk-rows`, each a row on a ground of
its own, a link row or, as below, a card that leads nowhere or a tile with actions. The page sets
the ground with `--dk-tile-ground` by a class of its own on the row, never a style attribute, which
a strict `style-src` refuses, and chooses a ground that holds the title and the muted detail at 4.5
to 1, and the muted sign at 3 to 1, in both themes, such as with `light-dark()`. A ground that holds
the title can still leave the detail or the sign faint, so the page checks each. The focus ring sits
outside the tile, on the ground design-kit holds it to, so a tile's ground asks nothing of it. In a
table's first or last cell, found by the table's `dir`, the list keeps that room on the frame's
side, so the ring is never cut, and the tile there stands in from the column's line by it. A tile
keeps what a link row has: the sign that says it leads somewhere on a phone, where nothing hovers,
its title underlined under a pointer and under a pressing thumb, and its focus ring, drawn outside
it, as a separate control's is. A tile casts no shadow, so a raised panel above the list stays the
one thing lifted, and a page that wants its tiles lifted sets `--dk-tile-shadow`, such as to
`var(--dk-shadow-resting)`. A list with no tiles is not drawn, as a list of rows is not.

A tile takes a picture at its start as a row does. Where it sits in a panel and the page sets no
ground, a tile steps off the panel's ground, as a code block does, to the page's ground in a plain
panel and to the card's, `--dk-surface`, in a raised one.

##### Tiles in columns

<!-- example: tileColumns -->

```html
<ul class="dk-rows dk-rows-tiles dk-rows-columns" role="list">
    <li>
        <a class="dk-row" href="/design-kit/buttons/">
            <img
                class="dk-row-picture"
                src="/previews/buttons.png"
                alt=""
                width="480"
                height="270"
                loading="lazy"
            />
            <span class="dk-row-text">
                <span class="dk-row-title">Buttons</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">Every kind and state</span>
            </span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </a>
    </li>
    <li>...</li>
</ul>
```

`dk-rows-columns` beside `dk-rows-tiles` flows the tiles into as many columns as fit, each at least
`--dk-tile-least` wide, in the order they are written, row by row, so the keyboard visits them as
they are read. On a phone they fall to one column, and a lone last tile keeps one column's width. A
tile there sets its title at the body size, and its picture across its top at the picture's own
shape, which its `width` and `height` attributes give before it loads, with the text and the sign on
the line under it. A page that wants every picture one height, or draws one in markup, which has no
shape of its own, sets `--dk-tile-picture-height` on the list it sizes, in rem so it grows with the
text, since set higher up it reaches every list of tiles in columns inside, as design-kit's other
properties do. An `img` or a `video` with `dk-row-picture` fills that height cropped rather than
stretched. An inline `svg` takes the box and keeps its whole drawing in it, where its
`preserveAspectRatio` places it, and a `picture` element's image is not sized to the box, whichever
of the two holds the class. A single column just under two tiles' width is wide, so at 5rem an image
there is cut to a strip, and a picture with words or figures in it, which the crop could cut, keeps
its own shape. With `dk-rows-pictures-beside` the picture keeps `--dk-row-picture-size` and
`--dk-row-picture-ratio` instead. A figure at a tile's end, such as a price, keeps twelve characters
of the text beside it, as a row's group of buttons does, and where the tile is narrower it moves
under the words to the tile's end, with the sign after it. On a screen narrower than 18 times the
visitor's text size, in a list that has a figure, every figure stands under its words and every sign
ends its title's line. The tiles on one line end together, and a short tile beside a tall one starts
its picture and title at its top, level with the tall one's, with the room it gains under its text.
Without `dk-rows-columns` a list of tiles stays one column. A card that leads to several places is
not one link tile. Where one of them is the card's own, it is a card covered by one link, below, and
where none is, a tile with actions.

<!-- example: tilePicturesBeside -->

```html
<ul class="dk-rows dk-rows-tiles dk-rows-columns dk-rows-pictures-beside" role="list">
    <li>
        <a class="dk-row" href="/players/ana/">
            <img
                class="dk-row-picture"
                src="/players/ana.jpg"
                alt=""
                width="64"
                height="64"
                loading="lazy"
            />
            <span class="dk-row-text">
                <span class="dk-row-title">Ana</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">Played 12 games</span>
            </span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </a>
    </li>
    <li>...</li>
</ul>
```

A small square mark, such as a brand's logo, an app's icon or a player's face, grows to the tile's
width across its top and pushes the title down, so `dk-rows-pictures-beside` beside
`dk-rows-columns` keeps each tile's picture at its start instead, beside the words, as a row in one
column keeps it. Beside the picture the text keeps room seven times its own size wide, enough for a
word of about ten letters at a tile's title size, with the sign beside it. Where the row is
narrower, as on a phone at a large text size, the picture moves above the text, at its start, and
where the text and the sign don't fit on one line, the sign ends the row on the line under it.
Beside a figure or a group of buttons the text keeps twelve characters instead, and where it would
have less the figure or the group moves under the words, a figure with the sign after it. On a
screen narrower than 18 times the visitor's text size, in a list that has a figure, every figure
stands under its words and every sign ends its title's line, as in [any row with a figure](#rows).
Rows of one kind, those that end in a sign alone, in a figure or in a group of buttons, make the
same choice at the same width. The picture is `--dk-row-picture-size` wide and tall, the target
unless the page sets it, or the shape `--dk-row-picture-ratio` gives, and beside the words its top
is level with the title's first line, so a tile is no taller than its words or its picture asks. The
sign stays at the tile's end, a group of buttons at its end moves under the words where the tile is
narrow, as a row's does, and the picture keeps to the start in either direction of writing. Without
the class the picture stays across the top, which suits a preview of a page.

A picture that should reach the tile's edges, as a shop's or a gallery's often does, takes
`dk-rows-pictures-flush` on the list.

<!-- example: tilePicturesFlush -->

```html
<ul class="dk-rows dk-rows-tiles dk-rows-columns dk-rows-pictures-flush prints" role="list">
    <li>
        <a class="dk-row" href="/prints/harbor/">
            <img
                class="dk-row-picture"
                src="/prints/harbor.jpg"
                alt=""
                width="480"
                height="240"
                loading="lazy"
            />
            <span class="dk-row-text">
                <span class="dk-row-title">Harbor</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">Photograph</span>
            </span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </a>
    </li>
    <li>
        <a class="dk-row" href="/prints/dunes/">
            <svg
                class="dk-row-picture"
                viewBox="0 0 2 1"
                preserveAspectRatio="none"
                aria-hidden="true"
            >
                <path fill="#f2b880" d="M0 0h2v1H0z"></path>
                <path fill="#c8553d" d="M0 .7 2 .4V1H0z"></path>
            </svg>
            <span class="dk-row-text">
                <span class="dk-row-title">Dunes</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">Screen print</span>
            </span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </a>
    </li>
    <li>...</li>
</ul>
```

```css
.prints {
    --dk-tile-picture-height: 8rem;
}
```

With `dk-rows-pictures-flush` beside `dk-rows-columns` each picture runs to its tile's top and both
sides, over the tile's padding and inside its edge, with the tile's own corners at its top. The
words keep the tile's padding, and so does a tile with no picture in the same list. The focus ring
stays whole around the tile. The class needs `dk-rows-columns`, and never goes with
`dk-rows-pictures-beside`, which puts the picture somewhere else. The picture is the first thing in
its tile, so a card with one holds no `dk-row-mark`, which is also written first.

The picture keeps its own shape, so it stands a little taller than without the class, or takes the
height a page sets with `--dk-tile-picture-height`, which an `img` or a `video` fills cropped. An
inline `svg` with a `viewBox` keeps that shape at every width, such as 2 to 1 for
`viewBox="0 0 2 1"`, and one without needs the height set. It takes `aria-hidden="true"`, since the
title names the tile. To fill a height the page sets it takes `preserveAspectRatio="none"` as well,
which stretches the drawing, so it suits fields of color and not a logo or words. A `picture`
element is not supported, as across any tile's top.

How many tiles a list holds and how wide its column is decide whether one is left alone on the last
line, so at some widths one always is. The lone tile stays at the start of its line and in the
list's order, since it reads as part of the list there. Stretched across the line or set in its
middle it would look like the one that matters most, and moving tiles to fill the line would take
the keyboard out of the order the eye reads.

A page whose count of tiles leaves one alone at the widths its readers use most sets
`--dk-tile-least` on its list by a class of its own, so more stand on a line. A line holds as many
tiles as fit at the least width with the list's gap between each two, so in a content page's column
of 70rem, at the default gap and text size, five tiles fit at a least width up to 13.4rem and six up
to about 11rem. A value at that edge drops a tile onto the next line at a larger text size or in a
panel, which is narrower by its padding, so a page leaves some room under it. Five tiles at 13.25rem
stand on one line at 1280 pixels wide and wider, and four over one at 1024, as on a tablet held
sideways. The value is worked out for one count of tiles and one gap, so a list whose count or gap
changes works it out again. The default of 15rem is the width a name of a few words fits, so a page
that goes below it keeps its tiles' names short.

```css
.game-list {
    --dk-tile-least: 13.25rem;
}
```

A page that wants more or less room between its tiles sets `--dk-tile-gap` on its list by a class of
its own. One value stands between the rows and between the columns, and the columns that fit are
worked out with it. It moves nothing else, so the padding in a tile stays. Set higher up, it reaches
every list of tiles inside, one in a single column included. Keep it at
`calc(var(--dk-ring-width) + var(--dk-ring-offset))` or more, the room a focus ring takes, since
with less the next covered tile can draw over part of the ring.

```css
.prints {
    --dk-tile-gap: var(--dk-space-5);
}
```

<details>
<summary>How the tiles are drawn</summary>

A tile's title is at the lead size, since a tile is a place to go that stands alone, and at the body
size in an explainer, as a panel's title there is. Tiles stand `--dk-space-3` apart, or
`--dk-tile-gap` where a page sets it, each with an edge in the line color and large corners, in
place of the rule between rows. Each is at least `--dk-target-large` tall, padded `--dk-space-3`
above and below and `--dk-card-inset` at its sides, as a panel is, so its words start on a raised
panel's line, and its detail wraps within it at any text size. With no ground set, a tile sits on
the ground its container steps to, `--dk-ground-step`, `--dk-surface` on a page, and casts no
shadow. A tile stays inside the column in an explainer, a content page, a band, a panel, a callout,
an app's body, a dialog or a column marked `dk-padded`, where a row reaches past it, since its edge,
not its words, lines up with the column. In forced colors the edge stays, in the system's color, and
the ground and any shadow give way to the system's.

</details>

##### A picture beside the words that is not square

Beside the words, an `svg` wider than it is tall, such as a field of a product's colors, sits in the
middle of its square with blank above and below it, and makes its row taller, and an `img` is
cropped to the square. `--dk-row-picture-ratio` on the list gives either a shape of its own, the
width over the height, written as CSS writes a ratio:

```html
<ul class="dk-rows dk-rows-tiles dk-rows-columns dk-rows-pictures-beside products" role="list">
    <li>
        <a class="dk-row" href="/products/harbor-mug/">
            <svg class="dk-row-picture" viewBox="0 0 2 1" aria-hidden="true">
                <path fill="#2f5d62" d="M0 0h2v1H0z"></path>
                <path fill="#dfc9a8" d="M0 .6 2 .3V1H0z"></path>
            </svg>
            <span class="dk-row-text">
                <span class="dk-row-title">Harbor mug</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">Stoneware</span>
            </span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </a>
    </li>
    <li>...</li>
</ul>
```

```css
.products {
    --dk-tile-least: 24rem;
    --dk-row-picture-size: 9rem;
    --dk-row-picture-ratio: 2 / 1;
}
```

`--dk-row-picture-size` is then the picture's width, and its height follows, so it keeps its shape
where a quarter of the screen makes it smaller and where it moves above the words. An `img` fills
the shape cropped, with room kept for it before it loads. A tile as narrow as the default 15rem has
no room for a picture this wide beside its words, so the list sets a wider `--dk-tile-least`. It
works in a plain row too, with the classes for tiles left out. A picture over a tile's words keeps
its own shape, or the height `--dk-tile-picture-height` gives.

##### Cards that lead nowhere

<!-- example: tileCards -->

```html
<h2 id="games">The games it scores</h2>
<ul class="dk-rows dk-rows-tiles dk-rows-columns" role="list" aria-labelledby="games">
    <li>
        <div class="dk-row game-flip-7">
            <span class="dk-row-mark" aria-hidden="true"><span>7</span></span>
            <div class="dk-row-text">
                <h3 class="dk-row-title">Flip 7</h3>
                <p class="dk-row-detail">Push your luck to 200.</p>
                <p class="dk-row-detail">3 or more players</p>
            </div>
        </div>
    </li>
    <li>...</li>
</ul>
```

```css
.game-flip-7 {
    --dk-tile-ground: light-dark(rgb(255 236 214), rgb(74 46 20));
}
```

A card that leads nowhere, such as a game an app scores, is a `div.dk-row` in a list of tiles, with
no sign. Its words are a heading at the page's next level and paragraphs in a `div.dk-row-text`,
since a heading may not sit in a `span`, and they keep no margin or line height of their own, so
each line of a card stands as tall as a line of a link tile. The heading takes `dk-row-title`, so it
is drawn at a tile's title size and weight, and each paragraph takes `dk-row-detail`. The page sets
its ground and its shadow with `--dk-tile-ground` and `--dk-tile-shadow`, as for a link tile, and
the card flows into columns and ends level with the tiles beside it in the same way. It is no stop
for the keyboard and has no underline or ring, since nothing happens when it is pressed. Keep cards
that lead nowhere and link tiles in separate lists.

A card that leads nowhere, or a covered card in a list of tiles, may hold a mark, a large faint
glyph or drawing that says nothing a reader needs, such as a game's number. It is a
`span.dk-row-mark` written first in the card and marked `aria-hidden="true"`, so a screen reader
skips it, holding one element: its glyphs in a `span`, or a drawing as an inline `svg` with
`width="1em" height="1em"`. It stands on a line of its own over the words at the card's end, in the
display face a page sets with `--dk-display-font`, at 7rem or half the width inside the card where
that is less, so one or two glyphs never cross the words or are cut off at any width or text size.
The mark adds nothing to the card's width, so a card as wide as its words, such as one in a flex
item, stays as wide as they are. A selection over the card copies its words without the mark, though
find in page still finds it. A drawing fills and strokes in `currentColor`, so it takes the text
color in each theme and the system's in forced colors. A drawing with a fixed fill vanishes on a
dark card, and an `img` is not supported, since it takes neither the mark's size nor its color.
Glyphs that read left to right, such as `−2`, take `dir="ltr"` on their `span`, so in a card written
right to left they keep their order and the mark still stands at the card's end. Give every card in
a list a mark or none, so their titles stay level. The mark is a container for its own width, so a
page's own `@container` query inside it measures the mark. A link tile, a tile with actions or a
button and a row in a plain list take no mark, and one written there is drawn as plain text.

##### A tile with actions

<!-- example: tileActions -->

```html
<ul class="dk-rows dk-rows-tiles dk-rows-columns" role="list">
    <li>
        <div class="dk-row">
            <span class="dk-row-text">
                <span class="dk-row-title">Email</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">name@example.com</span>
            </span>
            <span class="dk-row-actions">
                <a class="dk-button" href="mailto:name@example.com">Email me</a>
                <button type="button" class="dk-button dk-copy" hidden="" data-waits="">
                    <span class="dk-copy-words">
                        <span>Copy</span>
                        <span aria-hidden="true">Copied</span>
                        <span aria-hidden="true">Selected</span>
                    </span>
                    <span class="dk-visually-hidden">email address</span>
                </button>
            </span>
        </div>
    </li>
    <li>
        <a class="dk-row" href="https://github.com/jasonsdevspace">
            <span class="dk-row-text">
                <span class="dk-row-title">GitHub</span>
                <span class="dk-visually-hidden">,</span>
                <span class="dk-row-detail">github.com/jasonsdevspace</span>
            </span>
            <span class="dk-row-sign" aria-hidden="true">›</span>
        </a>
    </li>
</ul>
<div class="dk-visually-hidden" role="log" aria-relevant="additions"></div>
```

A tile that is not a link and holds its own actions, such as an address with a mail link and a copy
button, is a `div.dk-row` with a `dk-row-actions` group, in the same list as link tiles, unlike a
card that leads nowhere. Its words are plain text a visitor can select, outside any link or button,
and it has no sign, since pressing its face does nothing. Its actions stand beside the words,
centered on the words, where the tile has room for them and twelve characters of words, and under
the words at the tile's end where it does not, such as in a tile among three on a line. A link tile
beside it on the same line stands as tall as it does. Its copy button waits hidden for its script,
as any copy button does, and marked `data-waits` it keeps its room on a screen where script runs,
out of sight, so the tile does not grow or move when the button shows. Without script, and on paper,
the button takes no room.

A copy button holds its room only with `data-waits`, which attaching it clears, so one taken down or
hidden on purpose leaves no gap, while one whose script fails to load or whose signal was already
aborted keeps its room out of sight. A copy button without `data-waits` takes no room until it
shows, so what holds it grows then.

##### A card covered by one link

<!-- example: coveredCard -->

```html
<h2 id="projects">Projects</h2>
<ul class="dk-rows dk-rows-tiles dk-rows-columns" role="list" aria-labelledby="projects">
    <li>
        <div class="dk-row dk-covered">
            <div class="dk-row-text">
                <h3 class="dk-row-title">
                    <a class="dk-cover" href="https://jasonsdevspace.com/shelflens/">ShelfLens</a>
                </h3>
                <p class="dk-row-detail">
                    A product search that forgives typos and knows synonyms.
                </p>
                <p class="dk-row-detail">
                    Its code is on
                    <a class="dk-above-cover" href="https://github.com/jasonsdevspace/shelflens"
                        >GitHub</a
                    >.
                </p>
            </div>
        </div>
    </li>
    <li>...</li>
</ul>
```

The card takes `dk-covered`, its one main link `dk-cover`, and the link's box reaches over the card,
so a press anywhere on it follows the link. The link's words alone name it, so a screen reader hears
the destination, not the card's whole text. Put the link in the card's heading.

After the keyboard the ring is drawn around the card, in the focus color at design-kit's ring width
and offset. A browser without `:has()` draws the link's own ring instead. The ring follows the
covered card's own corners. The sheet rounds the card from `--dk-covered-radius`, and the press area
with it, so a page rounds the card with the property, never with a `border-radius` of its own, which
rounds the card and leaves the press area square. The property takes one length, such as
`var(--dk-radius-large)`, since the forms of `border-radius` with several parts or a percentage do
not carry over. A tile keeps its own corners. On a card with an edge the press area follows the
card's outer curve inside the edge, which leaves a crescent under a third of the edge's width inside
each corner. On focus the browser scrolls the link into view, not the whole card, so a tall card can
keep part of its ring below the window until the visitor scrolls. Keep the heading link near the
card's top, so most of the card comes into view with it.

Every other link or button on the card takes `dk-above-cover`, which lifts it over the cover with
its own press and ring. The class goes on a link or a button only, since it makes what it is on
`position: relative`. One without it is under the cover and cannot be pressed by a pointer. A raised
link sits in a sentence or is at least 24 pixels each way, such as a `dk-button`, since a tap that
misses a smaller one follows the card's link.

The card's words are under the cover, so a drag over them does not select them, as a link's words
are not selected by a drag. A card whose words a visitor copies, such as an address, is not covered.
Nothing between the card and its link may be positioned, since the cover reaches over the nearest
positioned box. Covered cards do not nest. A covered card in a table's first or last cell is not
given the room a link tile's ring is, so its ring may be cut by the frame. Use a link tile there.

The same classes cover a figure with its caption's link. No design-kit rule rounds a figure, so
where its picture is rounded the page sets the figure's `--dk-covered-radius` to match, and the ring
and the press area follow it.

Don't cover a card that leads to several places of equal weight, which is a tile with actions, a
card holding any control, a button included, a card holding a menu or a list that opens over its
neighbors, which the card's layer would keep under the next card, a card whose words a visitor
copies, or a card whose link's words do not name where it goes on their own.

### Toolbar

An app screen with several tools for one thing, such as the keys, the drive and the power of
another computer, writes them as a toolbar. Each tool is as wide as its words, a slot at the row's
end holds words for the state, and on a phone the tools fold behind one button that opens them as a
sheet at the window's foot:

<!-- example: toolbar -->

```html
<div class="dk-toolbar">
    <button type="button" class="dk-button dk-toolbar-fold" popovertarget="pc-tools">Tools</button>
    <div
        class="dk-toolbar-tools"
        id="pc-tools"
        popover=""
        role="toolbar"
        aria-label="Tools for Office PC"
        tabindex="-1"
    >
        <button type="button" class="dk-button" popovertarget="pc-paste">Paste</button>
        <div
            class="dk-panel dk-popover"
            id="pc-paste"
            popover=""
            role="group"
            aria-label="Paste text"
            tabindex="-1"
        >
            <div class="dk-field">
                <label class="dk-field-label" for="pc-text">Text to type</label>
                <textarea class="dk-input" id="pc-text" rows="3"></textarea>
            </div>
            <div class="dk-dialog-actions">
                <button
                    type="button"
                    class="dk-button"
                    popovertarget="pc-paste"
                    popovertargetaction="hide"
                >
                    Close
                </button>
                <button type="button" class="dk-button dk-button-accent" id="pc-type">
                    Type on Office PC
                </button>
            </div>
        </div>
        <button type="button" class="dk-button" popovertarget="pc-keys">Shortcuts</button>
        <div
            class="dk-panel dk-popover"
            id="pc-keys"
            popover=""
            role="group"
            aria-label="Send a shortcut"
            tabindex="-1"
        >
            <button type="button" class="dk-button">Control, Alt, Delete</button>
            <div class="dk-dialog-actions">
                <button
                    type="button"
                    class="dk-button"
                    popovertarget="pc-keys"
                    popovertargetaction="hide"
                >
                    Done
                </button>
            </div>
        </div>
        <button type="button" class="dk-button" popovertarget="pc-drive">Drive</button>
        <div
            class="dk-panel dk-popover"
            id="pc-drive"
            popover=""
            role="group"
            aria-label="Drive"
            tabindex="-1"
        >
            <p>No drive is connected to Office PC.</p>
            <div class="dk-dialog-actions">
                <button
                    type="button"
                    class="dk-button"
                    popovertarget="pc-drive"
                    popovertargetaction="hide"
                >
                    Done
                </button>
            </div>
        </div>
        <button type="button" class="dk-button" popovertarget="pc-power">Power</button>
        <div
            class="dk-panel dk-popover"
            id="pc-power"
            popover=""
            role="group"
            aria-label="Power"
            tabindex="-1"
        >
            <button type="button" class="dk-button">Restart Office PC</button>
            <div class="dk-dialog-actions">
                <button
                    type="button"
                    class="dk-button"
                    popovertarget="pc-power"
                    popovertargetaction="hide"
                >
                    Done
                </button>
            </div>
        </div>
        <button type="button" class="dk-button" popovertarget="pc-which">Choose computer</button>
        <div
            class="dk-panel dk-popover"
            id="pc-which"
            popover=""
            role="group"
            aria-label="Choose computer"
            tabindex="-1"
        >
            <fieldset class="dk-field dk-choice-field">
                <legend class="dk-field-label">Computer</legend>
                <div class="dk-choices">
                    <label class="dk-choice">
                        <input type="radio" name="pc" checked="" value="office" />
                        <span class="dk-choice-words">Office PC</span>
                    </label>
                    <label class="dk-choice">
                        <input type="radio" name="pc" value="lab" />
                        <span class="dk-choice-words">Lab server</span>
                    </label>
                </div>
            </fieldset>
            <div class="dk-dialog-actions">
                <button
                    type="button"
                    class="dk-button"
                    popovertarget="pc-which"
                    popovertargetaction="hide"
                >
                    Done
                </button>
            </div>
        </div>
        <button type="button" class="dk-button" id="pc-full" aria-pressed="false" hidden="">
            Full screen
        </button>
    </div>
    <p class="dk-toolbar-state">Good signal. No drive.</p>
</div>
```

```js
import { attachPopover, attachRoving } from '@jasonsdevspace/design-kit/controls';

const tools = document.querySelector('.dk-toolbar-tools');
attachRoving(tools);
attachPopover(document.querySelector('.dk-toolbar-fold'));
// Attach each panel by its tool. The tool comes before the panel's Close or Done, which names the
// panel too, so the query finds the tool first.
for (const panel of tools.querySelectorAll('.dk-popover'))
    attachPopover(document.querySelector(`[popovertarget="${panel.id}"]`));
```

The tools are one list, `dk-toolbar-tools`, marked `popover` with `role="toolbar"` and a name, and
the fold button, `dk-toolbar-fold`, names it in its `popovertarget`. Where the toolbar is 40rem wide
or more, the list is drawn in the row and the button is hidden. Under 40rem of the toolbar's own
width, the tools fold behind the button, and the list opens as a sheet at the window's foot over a
scrim, rising as a [sheet dialog](#dialog) does. Since the row and the sheet are one list, the sheet
holds the same tools in the same order, with one set of ids, and a React page draws them once. Keep
the tools' words short, so they fit in the row down to 40rem.

Each tool is a `dk-button`, as wide as its words, and a tool that opens something has its panel
right after it, as a [panel under its button](#a-panel-under-its-button) does. `attachRoving()`
gives the list one stop for Tab, and its arrow keys move by where the tools are drawn, left and
right in the row and up and down in the sheet. It sets no role on this list, so the page writes
`role="toolbar"` itself.

`attachPopover()` on the fold button closes the sheet as focus leaves it, and on each tool it does
what it does for any panel. A tool's panel is a popover inside the sheet, so the sheet stays open
while the panel is open. Escape, Done or Close in the panel hands focus back to its tool, with the
sheet still open. A page can close the sheet with `hidePopover()` when a tool acts at once, as Full
screen does in [A remote screen in full screen](#a-remote-screen-in-full-screen).

The state slot, `dk-toolbar-state`, holds words only, never a button. A screen reader does not
announce a change to it, so a change the visitor must hear goes to the [status line](#status-line),
or to the remote screen's own messages.

The fold button takes no `aria-expanded`, since the browser already says whether the list is open.
The list keeps `role="toolbar"` in the sheet too, never `menu`.

Over a [remote screen](#a-remote-screen), a press on a tool while the visitor is in control gives
control back, as focus leaving the screen does.

<details>
<summary>How the toolbar is drawn</summary>

The toolbar is its own query container, so it folds by its own width, in a page's column, beside an
aside or in full screen, and its 40rem grows with the visitor's text size. It fills a flex row or a
grid's track, a centered one too. In a float or an `auto` track, which size it by what it holds, it
takes `min(20rem, 100vw - 4rem)` as its width and folds. In a flex column it keeps the height of
what it holds. Firefox reads no `max-content` in a maximum height ([Bugzilla
1672559](https://bugzilla.mozilla.org/show_bug.cgi?id=1672559)), so in a column a page writes
itself, Firefox grows it into the column's spare height. Where the row is too narrow for the state's
words beside the tools, they wrap under the tools.

In the row, the tools keep a [dark part's](#a-dark-part-of-a-page) scheme, and opened as a sheet
they take the page's, as whatever opens over a dark part does. The sheet is the window's width up
to the app's column, scrolls within itself where it is taller than the window, and keeps the safe
area at its foot. It rises into place as it opens and closes at once. A visitor who asks for less
motion sees it open in place. A phone turned with the sheet open keeps it open, inside the window,
until it closes. The fold button is drawn as pressed while the sheet is open. In forced colors every
tool, the fold button and the sheet keep an edge, and the open fold button is drawn in the system's
selection colors.

</details>

### A remote screen

A page that shows another computer's screen, as a remote desktop or a KVM does, writes it as a
remote screen, on a [dark part](#a-dark-part-of-a-page) under the heading that names the computer:

<!-- example: remote -->

```html
<h2 id="pc-name">Office PC</h2>
<div class="dk-remote dk-look dk-look-dark">
    <div
        class="dk-remote-screen"
        tabindex="0"
        role="application"
        aria-labelledby="pc-name pc-state"
        aria-describedby="pc-room pc-how"
    >
        <span class="dk-visually-hidden" id="pc-state">
            <span class="dk-remote-rest">(not in control)</span>
            <span class="dk-remote-held">(in control)</span>
        </span>
        <div class="dk-room dk-room-keep-copy" id="pc-room">
            <div class="dk-room-copy" aria-hidden="true" inert="">
                <canvas class="dk-remote-picture" width="1920" height="1080"></canvas>
            </div>
            <div class="dk-room-copy" aria-hidden="true" inert="">
                <p class="dk-loading">No picture from Office PC. Check that it is on.</p>
            </div>
            <div class="dk-waiting" role="status">
                <p class="dk-loading">Connecting to Office PC.</p>
            </div>
        </div>
    </div>
    <div class="dk-remote-strip">
        <p id="pc-how">
            <span class="dk-remote-rest">
                Press Enter, or select the screen, to take control of Office PC. To give back
                control, press Control, Option and Shift together, then let go.
            </span>
            <span class="dk-remote-held">
                In control of Office PC. To give back control, press Control, Option and Shift
                together, then let go.
            </span>
        </p>
        <button type="button" class="dk-button">
            <span class="dk-remote-rest">Take control of Office PC</span>
            <span class="dk-remote-held">Give back control</span>
        </button>
    </div>
</div>
```

The wrapper takes `dk-remote` beside `dk-look dk-look-dark`, so its frame is dark in both themes
and never glares on a light page. It keeps the focus ring's room inside its edge, so the screen's
ring is drawn on the dark part rather than on the page's ground. The screen, `dk-remote-screen`, is
what takes focus, named by the computer's heading and its state's words and described by the line
in its room, then the strip's words. Its edge is drawn in the line color at rest. The strip under
it, `dk-remote-strip`, holds the words that say how to take control and a button, side by side
where they fit and wrapping onto rows of their own at a narrow width or a large text size. The strip
is sized by the longer words of both states, so nothing under the screen moves when control is
taken. The strip says Option on a Mac and Alt elsewhere, in the page's own words.

The picture is the page's `video`, `canvas` or `img`, marked `dk-remote-picture`, with the `width`
and `height` of the stream, so it has the stream's shape before its first frame. It is as wide as
its column and as tall as that shape gives, up to three quarters of the window's height, and the
stream is fit inside it whole, with the dark part beside it where a cap or a frame of another shape
leaves room. It is as wide as its column even before a `video` has a frame, which Safari would
otherwise draw at 300 by 150. A page sets no size of its own on it. An `img` takes `alt=""`, since
the screen's name already says what it is. A `video` takes no `controls`, since in control no key
reaches them.

The picture's room is a [kept room](#keeping-a-parts-room) marked `dk-room-keep-copy`, with two
copies before its waiting status. One holds a picture of the same shape, and the other holds the
longer of the connecting line and the no-picture line, in the words the page shows. So the room is
the taller of the two from the first paint, and its height stays the same as the connecting line
shows after its wait, as the picture comes and as it goes. The page keeps each line short, since a
line taller than the picture makes the room taller than the picture, which then sits at the room's
top with the dark part under it, as the no-picture line here does at 320 pixels and twice the text
size. When the picture comes, the page puts it in place of the waiting status and leaves both
copies. As the picture takes the waiting status's place, `picture(true)` says "Connected to Office
PC." on the attach's status line, in the wrapper's `data-connected` where the page gives its own
words, since a screen reader hears nothing there otherwise. When the picture stops, the page
puts its no-picture line, a `.dk-loading` line such as "No picture from Office PC. Check that it is
on.", in the picture's place, and the picture again in the line's place when it is back.

The words of both states are in the markup, each in a `dk-remote-rest` or a `dk-remote-held`
element, and only those of the state in force show and are read: the state's words in the screen's
name, the strip's words and the button's label. The wrapper carries `data-control` while the screen
holds the keys. The sheet only reads it, and `attachRemoteScreen()`, below, sets it as it takes the
keys and takes it off as it gives them back, so the markup here draws the state the attach gives:

<!-- example: remoteHeld -->

```html
<h2 id="held-name">Office PC</h2>
<div class="dk-remote dk-look dk-look-dark" data-control="">
    <div
        class="dk-remote-screen"
        tabindex="0"
        role="application"
        aria-labelledby="held-name held-state"
        aria-describedby="held-room held-how"
    >
        <span class="dk-visually-hidden" id="held-state">
            <span class="dk-remote-rest">(not in control)</span>
            <span class="dk-remote-held">(in control)</span>
        </span>
        <div class="dk-room dk-room-keep-copy" id="held-room">
            <div class="dk-room-copy" aria-hidden="true" inert="">
                <canvas class="dk-remote-picture" width="1920" height="1080"></canvas>
            </div>
            <div class="dk-room-copy" aria-hidden="true" inert="">
                <p class="dk-loading">No picture from Office PC. Check that it is on.</p>
            </div>
            <canvas class="dk-remote-picture" width="1920" height="1080"></canvas>
        </div>
    </div>
    <div class="dk-remote-strip">
        <p id="held-how">
            <span class="dk-remote-rest">
                Press Enter, or select the screen, to take control of Office PC. To give back
                control, press Control, Option and Shift together, then let go.
            </span>
            <span class="dk-remote-held">
                In control of Office PC. To give back control, press Control, Option and Shift
                together, then let go.
            </span>
        </p>
        <button type="button" class="dk-button">
            <span class="dk-remote-rest">Take control of Office PC</span>
            <span class="dk-remote-held">Give back control</span>
        </button>
    </div>
</div>
```

In control, the screen's edge turns to the accent, the strip's words to the text color, and the
strip's button, which gives control back, is drawn as the [accent button](#buttons), with the words
of that state, so the state is in words as well as a color. The screen takes every touch in
control, so the page does not pan under a drag on it, where at rest a pan on it scrolls the page.
In forced colors the edge is drawn in the highlight color in control. A page's accent on the part
turns the edge, the ring and the button with it, and a page's `--dk-ring-width: 0` takes the edge
away, leaves the ring offset's room around the screen and leaves the words.

`attachRemoteScreen()` from `./controls` is what takes the keys and the pointer and gives them back.
A page attaches it once, with the `.dk-remote` that holds the screen and its strip, a
[status line](#status-line) or a `say` function to speak on, an `onKey` that sends each key to the
other computer and an `onPointer` that sends the pointer. It starts at rest, taking off a
`data-control` the markup wrote. The page tells it with `picture(true)` and `picture(false)` as its
stream starts and stops:

```js
// `sendKey` sends a key to the other computer, pressed or let go, and `sendPointer` the pointer.
import { attachRemoteScreen } from '@jasonsdevspace/design-kit/controls';

const remote = attachRemoteScreen(document.querySelector('.dk-remote'), {
    onKey: sendKey,
    onPointer: sendPointer,
    status: document.querySelector('.screen-status'),
});
// As the stream's first frame is drawn.
remote.picture(true);
```

Focus alone takes nothing, so Tab passes over the screen at rest. Enter on the screen, a click or a
tap on it, a screen reader's activation or the strip's button takes control, with focus on the
screen. That Enter or click is not sent to the other computer, so a press meant only to take control
presses nothing there. A page that wants focus alone to take control passes `takeOnFocus: true`.
Then Tab stops at the screen, so a visitor tabbing through the page must give control back to go
on, and the strip's words at rest are never heard, so a page that passes it says so in the strip's
words.

In control every key goes to `onKey` while the screen has focus, as `{ down, code, key }`, Tab and
Escape among them. None reaches a listener the page added, a toast's F8 included, except one on
`window` in the capture phase added before the attach. The browser acts on none but the shortcuts it
keeps for itself, which Keyboard Lock hands over in full screen. Control, Alt and Shift pressed
together and let go with no other key between them give control back, with focus left on the
screen, so a shortcut of the three and a letter still reaches the other computer. On a Mac, Option
is Alt. A page names another chord with `chord`, a list of `key` values, and says it in the strip's
words. The strip's button gives control back too, with focus left on the button, and so does a press
on the button let go away from it. `take()` and `giveBack()` do the same from the page's own code.

Every key sent down is sent up once, as control ends and as focus leaves the screen. As the page is
hidden, every key is let go and control is kept. Focus moving to the strip's button keeps control
until the button is pressed, focus moving to another window keeps it, and focus moving anywhere else
in the page gives it back. A key already down as control starts is never sent, nor its lift. On a
Mac, an iPhone or an iPad, a key other than a modifier pressed under Command is lifted at once. In
full screen, where the browser offers Keyboard Lock, control asks for it, so system shortcuts reach
the other computer, and lets it go as control or full screen ends. A browser that refuses the lock
leaves the page no error.

In control every press, move, lift and wheel on the picture goes to `onPointer` as
`{ type, x, y, buttons, dx, dy, mode }`, where `type` is `pointerdown`, `pointermove`, `pointerup`
or `wheel`. `x` and `y` are a place in the picture's own pixels, by a video's or an image's own size
once it has one and by its `width` and `height` until then, with the letterbox that
`object-fit: contain` leaves around a stream of another shape left out, so the device's pixel ratio
plays no part. `buttons` is the buttons down, `dx` and `dy` are a wheel's delta or a move's
movement, and `mode` is a wheel's `deltaMode`, since engines differ in lines and pixels, and 0 for
the rest. A second button pressed or let go while another is held comes as a `pointermove` whose
`buttons` changed, as the browser gives it, so a page that sends one event for each button compares
`buttons` with the last record's. A picture with no size yet, such as a video with no frame and no
`width`, sends nothing.

A move or a press in the letterbox sends nothing. A press begun inside the picture is held to its
nearest edge while it is down, and its lift is sent there. No lift, and no move with a button held,
is sent unless its press was, so nothing of the press and the click that take control is sent, and
a press begun outside the screen and dragged onto it sends its moves with `buttons` 0 and no lift.
A double-click at rest takes control with its first click and sends its second as one click. Every
button still down is sent up once, at the place it was last sent, as the screen loses the pointer's
capture, as the browser cancels the press, as control ends, as focus leaves the screen for anywhere
but the strip's button and as the page is hidden. A lift the browser never gives, as for a button
let go outside the window, is sent where the press last was, before the next move or wheel that
comes with no button down.

A right press is sent and opens no menu, a wheel on the screen scrolls nothing, and a drag on the
picture selects nothing and drags no image. In control no listener the page added hears a press, a
move, a lift, a wheel or a menu over the screen, except one that hears it in the capture phase,
before the screen's own, and in either state none hears a click, a double-click or another button's
click on it. A touch is sent as a press of the first button, as the browser gives it, so a drag on
the screen in control drags on the other computer, and a second finger is never sent. At rest the
pointer is the page's, and nothing of it is sent.

A page that passes `pointerLock: true` has control ask for Pointer Lock as it is taken, so the
pointer stays on the screen and the browser hides it, and lets it go as control ends. Under the lock
no place is known, so `x` and `y` are `null` and only `dx` and `dy` are given. When the browser ends
the lock, by Escape or as another window takes focus, control is given back and said, and every key
and button is let go, so a click on the screen takes control and the lock again. A browser that
refuses the lock leaves the page no error.

Each change is said once on the status line, in the wrapper's words where the page gives them:
`data-connected` as the first picture comes, "Connected to Office PC.", `data-taken` as control is
taken, "In control of Office PC.", `data-given` as it is given back, "No longer in control of Office
PC.", `data-lost` as the picture stops, "No picture from Office PC. Check that it is on.", and
`data-back` as it comes back, "The picture from Office PC is back." Where one is missing, the
English is said with the computer's name, read from the element the screen's `aria-labelledby` names
first. The same state twice says nothing. Changes made in one task are said as one message, in the
order they came, so control given back as the picture is lost says "No longer in control of Office
PC. No picture from Office PC. Check that it is on." The attach changes none of the markup's words.

The attach throws an error that names a missing `.dk-remote-screen` or strip button. Aborting its
`signal` gives control back with nothing said, sends up every key and button still down, takes off
the status line anything it said that is still waiting to be heard, and leaves the words as the
markup has them. A React page attaches it from a ref callback with an `AbortController` of its own,
and aborts before it closes its stream, so closing it says no lost picture.

#### A remote screen in full screen

A [toolbar](#toolbar) for the remote screen is the wrapper's first child, inset as the strip is, and
the status line its last, so putting `dk-remote` in full screen holds all of them. Full screen needs
no class of its own:

```html
<div class="dk-remote dk-look dk-look-dark" id="pc">
    <div class="dk-toolbar">...</div>
    <div class="dk-remote-screen" ...>...</div>
    <div class="dk-remote-strip">...</div>
    <div class="dk-visually-hidden screen-status" role="log" aria-relevant="additions"></div>
</div>
```

```js
const full = document.querySelector('#pc-full');
const part = document.querySelector('#pc');
// iPhone Safari cannot put a part of the page in full screen, so the tool shows only where it can.
full.hidden = !document.fullscreenEnabled;
full.addEventListener('click', () => {
    if (document.fullscreenElement) {
        document.exitFullscreen();
        return;
    }
    // Close the sheet first, so it hands focus back to Tools, inside the part. Left for full
    // screen to close, the sheet drops focus on the page in WebKit.
    full.closest(':popover-open')?.hidePopover();
    part.requestFullscreen();
});
document.addEventListener('fullscreenchange', () => {
    full.setAttribute('aria-pressed', String(document.fullscreenElement === part));
});
```

Full screen is a toggle, so it carries `aria-pressed`, which the page keeps in step as full screen
starts and ends, by the browser's Escape too. In full screen the picture keeps its cap of three
quarters of the window's height.

## React components

Every optional prop of every component takes `undefined` as if it were left out, so a wrapper that
passes on a prop it might not have been given compiles under `exactOptionalPropertyTypes` too.

**Hooks**

Where `./react` gives a hook for a control, it attaches that control's function from `./controls` to
the element its ref lands on, and returns what the function returns, the same across renders, as
[decision 0020](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0020-react-hooks-wrap-the-attach-functions.md)
has it. It sets its options again only when one changes. Its ref makes an `AbortController` as the
element arrives, hands the function its `signal`, and returns the cleanup that aborts it, which
React 19 calls as the element leaves, so the hook's part is taken down at once and the control comes
down as [taking a control down](#taking-a-control-down) has it, a form's check included, a microtask
after the last signal holding it aborts. React calls a ref's cleanup and the next ref in one commit,
so a ref made afresh on every render, as an arrow that returns what the hook's ref returns, such as
`ref={(el) => form(el)}`, or a helper that merges refs and passes the cleanup on, keeps its control,
and so does an element passed from one hook's ref to another's, as `ref={editing ? edit : add}` on
one form, which then runs on the hook it went to. Two hooks on one element, through a ref that
merges both, each hold its control, so dropping one leaves the other working on its own options. The
hook keeps every element its ref is on, so one ref on several elements keeps those left working as
one goes, and a form refuses a failed submit through itself. A ref called with null, as a helper
written to merge refs before React 19 calls it, dropping the cleanup, lets every element go in the
same way. Under `StrictMode` in development, React runs the cleanup and the ref again as the page
first draws, and the control stays attached as it was, with nothing doubled or dropped, so words a
part says on `StatusProvider`'s line in a first effect are kept through that second run, and the
function `useStatus` returns keeps speaking. A page without React calls the same function on the
same markup and gets the same behavior. `useBusy`, `useFormRefusal` and `useProgress` speak on the
nearest `StatusProvider`'s line, or through `say` where the page gives one, and take no `status`.

## Taking a control down

Each function that attaches a piece takes an `AbortSignal` as `signal` in its options, as
`addEventListener` does, and an abort takes the piece down. The table gives what each function takes
and returns.

| Function            | Takes                                   | Options beside `signal`                               | Returns                                                                                     |
| ------------------- | --------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `attachBusy`        | the button                              | `status`, `say`                                       | what takes it down                                                                          |
| `attachContents`    | the `nav`, or anything in it            | none                                                  | what takes it down                                                                          |
| `attachCopyButton`  | the button                              | `source`, required, and one of `status` and `say`     | what takes it down                                                                          |
| `attachDialog`      | the `dialog`                            | `stay`, `returnTo`                                    | the function that opens it                                                                  |
| `attachForm`        | the form, or a part of one              | `status`, `say`, `summary`, `errorWords`, `onInvalid` | the function that refuses it                                                                |
| `attachPanel`       | the panel's button                      | none                                                  | `{ set, detach }`, where `set` opens or closes the panel and `detach` takes the button down |
| `attachPopover`     | the panel's button                      | none                                                  | what takes it down                                                                          |
| `attachProgress`    | the `progress`                          | `steps`, `done`, `status`, `say`                      | what takes it down                                                                          |
| `attachRoving`      | the group                               | `orientation`, `current`, `onMove`                    | what takes it down                                                                          |
| `attachSiteHeader`  | the header                              | none                                                  | what takes it down                                                                          |
| `attachSitePages`   | the pages' button                       | none                                                  | what takes it down                                                                          |
| `attachStatus`      | the line                                | none                                                  | the function that says a message                                                            |
| `attachStepper`     | the stepper, or its field               | `status`, `say`, `words`                              | what takes it down                                                                          |
| `attachTable`       | the table's frame, or anything in it    | none                                                  | what takes it down                                                                          |
| `attachThemeSwitch` | the switch, or an element that holds it | none                                                  | what takes it down                                                                          |
| `attachToast`       | the toast                               | none                                                  | the function that shows a message                                                           |

The status line, the toast, a form's check and the dialog return what says, shows, refuses or opens
rather than what takes them down, so the signal alone takes them down: the line is let go, the
toast's message is dismissed as its Close dismisses it, and an open dialog closes with focus handed
back to what opened it, and what each returned does nothing after. `moveFocus` and `focusOnArrival`
take a `signal` too, which calls off a request not yet landed, as the function each returns does,
and `keepFocus` takes one that ends its watch, as the function it returns does. The rest of this
section covers the attaches.

In React the effect that attaches a piece takes it down by what the attach returns. Where that is
what takes it down, as for the copy button, the stepper and the theme switch, the effect returns the
attach's call. Where it is what the page calls, as for the dialog, the toast and the status line,
the effect makes an `AbortController`, hands the attach its `signal` and aborts it in the cleanup,
and a ref keeps what the attach returned for a handler to call. The React under [Dialog](#dialog)
and [Toast](#toast) is written so.

Once a control is taken down, nothing it started acts, such as a copy the clipboard answers late,
and calling what takes it down or aborting a signal again does nothing.

### A signal already aborted

A signal already aborted does nothing: the control stays as the markup drew it, a control already
attached keeps the options it had, and what the attach returns does nothing. A part a control cannot
work without is looked for at the first attach, before the signal is read, so markup missing one,
such as a stepper with no buttons or a panel's button with no `aria-controls`, throws under a signal
already aborted as it does under any other. A control already attached is handed back as it is, so
attaching it again after its markup has lost a part returns the control and throws nothing.

### Signals that hold a control

Each signal an attach of an element is given holds that element's control, and a control attached
again returns what its first attach returned, as [decision
0022](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0022-every-attach-takes-a-signal-that-takes-its-piece-down.md)
and [decision
0023](https://github.com/jasonsdevspace/design-kit/blob/main/docs/decisions/0023-a-control-outlives-a-takedown-and-an-attach-in-one-task.md)
set out. Once every signal holding a control has aborted, the control is taken down a microtask
later, unless the same element is attached again by then, which keeps the control as it was, with
its state, such as a busy wait, a form's check and its errors, an open dialog or a shown toast. So a
page that aborts and attaches the same element in one task keeps its control, and one that attaches
after a microtask starts afresh. Until the takedown lands, the control is whole, so a call in the
abort's own task, such as a panel's `set`, still acts, and a dialog left open keeps the page behind
it inert.

The function an attach returns takes the control down at once, whoever holds it, so a page that
means to start afresh within the task calls it. A call with no signal holds the control for the
page's life where nothing else holds it, an attach in the abort's own task among them, is filed
under that hold where the page already holds the control without a signal, and elsewhere speaks for
the newest holder without holding. An attach made from inside a control's own takedown, as a
dialog's close handler that attaches it again, gets a control of its own. A page that passes a fresh
signal it never aborts on every call keeps each one as a holder, so it aborts what it no longer
needs.

### Handing focus back

A toast, a dialog, a panel or a stepper hands focus back as it is taken down. A toast, a dialog or a
panel hands it back only where focus is in it, inside a shadow tree within it too, such as on a
page's own button component in a toast or a dialog's form, or where focus is on the body or nowhere
and the piece had it as it left, and a dialog also where focus is still on what the browser handed
it to as the dialog closed. A stepper hands it back only where focus is on one of the buttons it
hides. Either way, focus a page sets in the abort's own task stays, and a `moveFocus` asked in that
task still lands. A control slotted into a piece drawn inside a shadow root counts as in the piece.

Where nothing nearer takes focus, a piece hands it to the body of an app frame around it or a main
content, tried in order from the piece out through the page as it is drawn, through the slot an
element is drawn in and the host of each shadow root: the body of each app frame it is in, each
main content it is in, and as the walk leaves a shadow root, that root's main content, out to the
document's. One that takes no focus, as a main content with no tabindex, is passed over for the
next. So a widget's own main content comes before the app frame around the widget, and a piece
inside a widget in an app a component draws, or slotted into one, finds the app's body.

Each place a piece hands focus back to can be any HTML or SVG element that takes focus, such as a
link in an inline chart, and one that is hidden, inert or disabled is passed over for the next. A
control marked off with `aria-disabled` still takes focus, so it is passed over only where a piece
checks for it, as a panel does for its buttons. The toast and the dialog hand focus to it, though a
toast does not follow a frame on to a control marked off inside it.

As a piece hands focus back, it tries each place in turn and counts one as taken where focus moves
onto it or inside it, in a shadow tree it holds or on a control slotted into it too, as a host that
delegates focus hands it on, or where it has focus already. One that refuses focus is passed over
though focus is inside it, as a section with no tabindex is. Where a page's own listener moves focus
elsewhere as one is tried, it goes no further and that focus stays. A walk that focuses nothing is
not taken for a handback, so a `moveFocus` asked before it leaves alone what the page focused. A
dialog also tries what the browser handed focus to as it closed, after what its `returnTo` gives, so
where its opener has gone and nothing nearer takes focus, a `moveFocus` asked in the task that
closed it still lands.

### Whose options apply

A control runs on its newest holder's options. A new holder's options apply at once. A later call
from the newest holder, or from the holder whose options apply, replaces them, and a call from an
older holder is kept and applies once every newer holder that gave options has let go. When the
holder whose options apply lets go, the newest one left that gave options takes over with them a
microtask later, unless a newer holder has given its own by then. A call with no signal applies its
options at once, and they stay with the page where the page holds the control without a signal, and
elsewhere leave with the newest holder they are filed under.

Options count as given only where a key other than `signal` has a value, `null` and `false` among
values, so `{}`, `{ signal }` and options whose every other key is `undefined` count as none, and a
call that gives none keeps its holder's last ones. Options that count as given replace the holder's
last ones whole, so a key left out goes back to its default, and a page puts every default back by
giving one option the value it has by default, as `{ stay: false }` for a dialog, which puts back
its `returnTo` too. Where no holder left gave options, the control goes back to its defaults, as a
first attach that gave none has them, though a copy button keeps its source and what it speaks
through.

### A page that draws its own screens

A page that draws its screens itself gives each screen's controls one controller, and aborts the old
screen's as it attaches the next, so a control the next screen draws afresh is attached afresh and
the old one comes down, while one it keeps on the page is kept, its state with it. Until it is
aborted, a signal keeps what its controls hold alive, so a page hands over one that lives no longer
than the controls. A control that stays for the page's whole life, such as the switch in the strip,
is attached once with no signal.

```js
import { attachCopyButton, attachThemeSwitch } from '@jasonsdevspace/design-kit/controls';

attachThemeSwitch(document.querySelector('.dk-theme-switch'));

let screen = new AbortController();
const showScreen = () => {
    screen.abort();
    screen = new AbortController();
    // Draw the screen, then attach its controls.
    attachCopyButton(document.querySelector('.dk-copy'), {
        source: () => document.querySelector('#install-command'),
        status: document.querySelector('.screen-status'),
        signal: screen.signal,
    });
};
```

## What the package exports

Import each entry by the package name and the entry's own, such as
`@jasonsdevspace/design-kit/controls`. Each heading here lists what that entry holds.

The three sheets ship compact: a line for each rule, with no comments or indentation. Their sources,
[`tokens.css`](src/tokens.css), [`base.css`](src/base.css) and
[`components.css`](src/components.css), hold the comments that explain each rule. In `base.css` and
`components.css` each selector ships in a form browsers match faster, with the same matches and the
same weight: `:where(.a, .b > .c)` in the source is `:where(.a),:where(.b)>:where(.c)` as it ships.
Those two sheets hold no space beside a comma or a combinator, or just inside parentheses, in a
selector, and none beside a comma or just inside parentheses in a value. So a selector copied from a
browser's tools reads differently from the source, and a search for the class names of the piece it
styles finds the rule. In the source, `:--out-of-sight` stands for the list in
[`out-of-sight.ts`](src/out-of-sight.ts), the pieces out of sight a step passes over, and the build
puts the list in its place. A rule copied from the source into a page needs the list put in too, or
it loses each selector that holds the name, with no error. Code that reads a sheet as text is best
given a CSS parser, since the space between a sheet's parts and the form of its selectors can change
in any release. The modules ship with their names as written and no comments, for a page's bundler
to minify, and their types keep the docs an editor shows.

### `@jasonsdevspace/design-kit/tokens.css`

The layer order and every named value, each under the `--dk-` prefix, set on the root, on a shadow
root's host and on `dk-widget`, and the values design-kit works out for itself under `--_dk-`.

### `@jasonsdevspace/design-kit/tokens.resolver.json`

Every named value the format can hold, in the Design Tokens Community Group's format, 2025.10, for a
tool that reads that format, with light and dark as the theme's two contexts.

### `@jasonsdevspace/design-kit/base.css`

Type, the size of an `h2` and an `h3` with no class, colors, links, a part in `dk-look`, the
selection, inline code and code blocks, pictures and videos held to their column, form controls in
the page's type, a field's `placeholder`, tables, ticked boxes and dots in the accent, a pointer on
what takes a click, a summary's height, the focus ring, `.dk-visually-hidden`,
`.dk-hidden-until-focus`, the room a waiting copy button and a stepper's hidden button keep, and the
reduced-motion rule.

### `@jasonsdevspace/design-kit/components.css`

The classes every piece in this reference is drawn with, from the page chrome to the dialog, each
under its own heading in [the contents](#contents).

### `@jasonsdevspace/design-kit/theme`

`themeScript`, `THEME_KEY`, `THEMES`, `THEME_CHOICES` and the types `Theme` and `ThemeChoice`.

### `@jasonsdevspace/design-kit/controls`

`attachThemeSwitch()`, `attachCopyButton()`, `attachStepper()`, `attachToast()`, `attachDialog()`,
`attachPanel()`, `attachTable()`, `attachStatus()` and `chooseTheme()`, which make the controls
work, `attachPopover()`, which closes a panel under its button as focus leaves both, `moveFocus()`,
which moves focus once a change is drawn, `activeOf()`, which reads what has focus inside an open
shadow root too, `focusOnArrival()`, which focuses a view's heading on an arrival a press brought,
`keepFocus()`, which moves focus once a later change takes away the control that had it inside a
part, `attachRoving()`, which moves among a group's cells by the arrow keys, `attachContents()`,
which marks the section in view in a page's contents, `attachForm()`, which checks a form against
the browser's constraints on submit, draws the errors and refuses it, `attachBusy()`, which says a
busy button's wait, `waitOf()`, which gives the wait `--dk-wait` sets for an element in
milliseconds, `attachProgress()`, which says progress at its steps, `attachRemoteScreen()`, which
takes a [remote screen](#a-remote-screen)'s keys and pointer for another computer and gives them
back, `attachSitePages()`, which closes a site header's pages when focus leaves the button and the
list, the button goes out of sight or a page is picked, `attachSiteHeader()`, which keeps what
scrolls into view clear of a pinned site header, `pageWindow()`, which gives the numbers a [row of
page numbers](#a-row-of-page-numbers) shows, and the types `AttachOptions`, which carries the
`signal` that holds a control, `CopyOptions`, `CopySayOptions`, `ShowToast`, `ToastAction`,
`OpenDialog`, `DialogOpener`, `DialogOptions`, `PanelControl`, `SetPanel`, `StepperOptions`,
`StepperStep`, `Say`, `SayOptions`, `FocusTarget`, `MoveFocusOptions`, `KeptFocusOptions`,
`ArrivalOptions`, `RovingOptions`, `RovingOrientation`, `FormOptions`, `Failure`, `FailureWords`,
`FieldFailure`, `Refuse`, `BusyOptions`, `ProgressOptions`, `RemoteKey`, `RemoteOptions`,
`RemotePointer`, `RemoteScreen` and `PageGap`.

### `@jasonsdevspace/design-kit/react`

It holds `SkipLink`, `PortfolioStrip`, `DemoFooter`, `Button`, `InputField`, `SelectField`,
`TextareaField`, `ValueField`, `ChoiceField`, `CheckboxField`, `StepperField`, `SliderField`,
`Callout`, `ErrorSummary`, `ThemeSwitch`, `CopyButton`, `StatusLine`, which `CopyStatus` also names,
`Progress`, `Toast` and `StatusProvider`, a props type for each named after it, such as
`ButtonProps`, the hooks `useStatus()`, `useSaid()`, `useFocusAfterDraw()`, `useArrivalFocus()`,
`useKeptFocus()`, `useRoving()`, `useFormRefusal()`, `useBusy()`, `usePopover()` and
`useProgress()`, the `FocusAfterDraw` and `ArrivalKey` types they use, the `Choice` and
`CalloutTone` types a page writes a choice or a tone with, the `DemoFooterLink` type it writes a
footer's own link with, the `SummaryError` type it writes an error of its own check with, and the
portfolio's addresses, `PORTFOLIO_URL`, which the strip links, `PORTFOLIO_WORK_URL` and
`GITHUB_PROFILE_URL`, which the chrome does not link and a page can link itself.

### `@jasonsdevspace/design-kit/vite`

`themeScriptPlugin()`, `themeScriptHash`, `THEME_PLACEHOLDER`, `browserFloor()` and
`lightningcssFloor()`.

### `@jasonsdevspace/design-kit/arrival-presses`

No values. Imported bare, it starts the listeners that note the visitor's last press for focus on
arrival, as [Focus on arrival](#focus-on-arrival) has it.

## The theme contract

A site saves its visitor's theme in `localStorage` under `theme`, as the theme switch does, and the
script sets `data-theme` on the root from it.

| Saved under `theme`                                  | `data-theme` on the root                                      |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| `light` or `dark`                                    | the same                                                      |
| `system`, nothing, another value, or storage refused | the system's scheme, or `light` where the browser cannot tell |

It sets the theme again when the system's scheme changes, when another tab saves or clears a choice,
and when the browser restores the page from its back and forward cache. Storage belongs to an
origin, so a site keeps its own saved theme, sites at different origins never share one, and two at
one origin, such as two folders of one host, do. Print always draws the light values, whatever the
theme, since paper is light and the browser drops backgrounds. A page that sets `color-scheme` on
its own elements outside a layer sets them back to light in print too. On paper a badge keeps its
ground, since its words are the page's ground color, a callout and a code block keep an edge in the
line color, a code block and a scrolling table show whole, up to the paper's width, with their code
and figures wrapping, and an app's frame, or a page that ends in a tab bar, is as long as what it
holds. What does nothing on paper does not print: the theme switch, the copy button, the skip link,
a tab bar, a toast, and a strip's section of switches with the room it keeps for them.

A page that names its theme color for each scheme, two `<meta name="theme-color">` whose media
queries are exactly `(prefers-color-scheme: light)` and `(prefers-color-scheme: dark)`, before the
script, gets the browser's bar in the ground of the theme the page draws. The script points both at
that ground on the first paint and on every change of the root's theme, the switch's, another tab's,
the system's and a page restored by Back included, so the bar never shows the other theme's ground.
A theme color with any other query is left alone, and so are both when either is missing or without
content.

A page whose Content Security Policy allows inline script only by its hash names the script with
`themeScriptHash`, already quoted as a policy source. It is the hash of the script in the installed
version, so the policy reads it from the package rather than keeping a copy that goes stale when the
script changes. It holds as long as nothing after the plugin rewrites the inline script, as an HTML
minifier would.

```ts
import { themeScriptHash } from '@jasonsdevspace/design-kit/vite';

const policy = `script-src 'self' ${themeScriptHash}`;
```
