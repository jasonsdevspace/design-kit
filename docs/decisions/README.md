# Decision records

The decisions in the kit that had a real alternative, with the options rejected, what the choice
costs, and the test behind it.

1. [The kit is a workspace, built on pack and installed from
   npm](0001-a-workspace-built-on-pack.md): how the compiled entries reach a demo, and why a git
   install was measured and turned down.
2. [The kit's rules sit in dk layers, with a prefix and no weight](0002-rules-sit-in-dk-layers.md):
   how the kit loads beside a page's own styles without taking its names or winning over its rules.
3. [Each color holds both themes in one light-dark()](0003-one-light-dark-per-color.md): one value
   per role for both themes, and the browser floor that sets.
4. [One theme contract with the portfolio, set before the first paint](0004-one-theme-contract.md):
   the key, the themes and the script in one place, put inline by a plugin that fails the build of
   a page without it.
5. [The components carry no stylesheet of their own](0005-components-carry-no-stylesheet.md): one
   `components.css` a page loads itself, and markup alone from the React components, which is the
   contract a page without React writes by hand.
6. [A control's state is an attribute, and its rules weigh
   nothing](0006-a-control-state-is-an-attribute.md): pressed, open, current, invalid and off drawn
   from the attributes a screen reader reads, off as `aria-disabled` so it keeps its focus, and every
   rule in `:where()` so a state wins by order.
7. [A callout takes a role only when a page asks for
   one](0007-a-callout-takes-a-role-only-when-asked.md): no role from the tone, so a message on the
   page at load is not read out of turn, and a live message's role on the message alone.
8. [A frame that scrolls is always a named region](0008-a-scroll-frame-is-always-a-region.md):
   tables and code that scroll inside themselves on screen at every width with no script, titled
   from outside the frame rather than by a caption, and code that wraps only on paper, with a copy
   button only from a page's script.
9. [An explainer's sections are never landmarks](0009-explainer-sections-are-never-landmarks.md):
   plain sections a reader moves between by their headings, ids other pages link to, and jumps
   that keep a section's number in sight.
10. [The markup each piece draws lives in one module of examples](0010-one-module-of-examples.md):
    the reference's blocks written from React elements the browser tests import too, rather than
    kept in step by hand, and why a documentation framework was turned down.
11. [The site is built with Vite and React's static render, with no script of
    React's](0011-the-site-is-built-with-vite-and-a-static-render.md): static pages drawn from the
    published kit's components under the policy a demo sets, and why Storybook, docs frameworks and
    pages written by hand were turned down.
12. [The site has a script of its own, from its own path, beside the kit's theme
    script](0012-the-site-has-a-script-of-its-own.md): a script of the site's own, allowed from its
    own path alone, that puts the kit's theme switch in the site's header and copy buttons beside
    the code, and why React in the browser and a second inline script were turned down.
13. [The kit's controls ship their behavior as a module a page attaches to their
    markup](0013-controls-attach-to-markup.md): the theme switch, the copy button, the stepper, the
    toast, the dialog, the panel and the table as markup from a component and a function a page
    calls on it, from `./controls`, and the behaviors added since, a form's check and refusal, a
    busy button, progress, moving focus and a group's keys, the size budgets of the sheets and the
    controls with each raise, the budgets of two attaches alone, focus on arrival alone, the React
    hooks a page pays for and `Callout` alone, the fixed margin size-limit holds them to, the
    controls in parts a page's bundler can split from an entry that only gathers them, and why a
    stateful component and a script that builds the DOM were turned down.
14. [A piece with no state of its own ships as classes
    alone](0014-stateless-pieces-ship-as-classes.md): tabs, pills and the eyebrow as classes a page
    writes by hand, with the roles the page writes, the keys `attachRoving` runs and the chosen tab
    the page owns, and why a component for each was turned down.
15. [A toast's attach function returns what shows a
    message](0015-a-toast-attach-returns-what-shows-a-message.md): a toast as markup on the page
    from the start and a function that shows each message in it, said with its action's name, and
    the status line's attach, which says words at once, once they settle or politely, and why a
    separate export to show a message and a toast built by script were turned down.
16. [A page changes how a piece draws only through the properties it
    names](0016-a-page-changes-how-a-piece-draws-only-through-the-properties-it-names.md): a ground,
    a shadow or a width a page sets through a property the kit reads with a fallback and leaves
    unset, listed with its default and its contrast duty, and why a page's own class over a kit
    piece and a token for each were turned down.
17. [A content page is a container of its own](0017-a-content-page-is-a-container.md): `dk-page`
    spacing a landing or an about page's blocks and sections by the flow and holding its prose and
    its lead to the measure, with bands, stacks and groups of sections for a landing page in bands,
    fields and the callouts beside them held to the measure too, and why a reset of every block's
    margins, the explainer, a content page per band and a width of a field's own were turned down.
18. [The tokens ship in the design tokens format, written by hand and held by a
    test](0018-the-tokens-ship-in-the-design-tokens-format-written-by-hand.md):
    `tokens.resolver.json` as one 2025.10 resolver document shipped as written, renaming or dropping
    a token in it or moving to a later edition a breaking change, and why generating it from the
    sheet or the sheet from it were turned down.
19. [A closing panel hands focus to its button only where the visitor's place was in
    it](0019-a-closing-panel-hands-focus-back-only-where-the-visitors-place-was-in-it.md): focus
    handed back where it is in the panel, or where it is on the body or nowhere and the visitor's
    last focus or press was in it, the rule the toast and a dialog taken down share, a panel and its
    buttons given a tabindex for Safari, focus sent on to where a link in the panel jumps, Escape, a
    panel kept the kit's while an attached button names it, `moveFocus` falling back by the same
    walk, focus kept as it is and compared through one view for a dialog, a panel, a stepper, a form
    and a group of cells inside a frame the page drives and for a focus request asked from one, the
    presses and keys a focus request hears in a frame of the page's own origin while a piece is
    attached in it, a press cleared as focus enters a frame that holds no piece, a request's id
    looked for in each root outward from where focus was, the presses and keys heard inside a closed
    shadow root the kit has read focus in, and why the path of the last click, a flag for
    interaction outside and hearing every frame from the page's load were turned down.
20. [The kit's React hooks wrap its attach
    functions](0020-react-hooks-wrap-the-attach-functions.md):
    a hook for each attach a React page needs, a form, a busy button, progress and a group of cells,
    the status line through `StatusProvider`, and for moving focus, each attaching through a
    callback ref whose cleanup aborts the signal it gave its attach and taking its part down at
    once, while the kit keeps the control through a ref made afresh, setting its options again only
    when one changes, and making a focus request once the page's change is drawn or as its component
    unmounts, a form React still draws refused only through `useFormRefusal`, with an attached
    stepper's own observer as the one exception to one owner for each node and attribute, the markup
    components held free of effects by the lint, and why leaving pages to attach in an effect,
    behavior written in React, three ways of telling a stale focus request apart, and a mark on
    every React field and an observer that repairs React's markup were turned down.
21. [A refused form checks the browser's constraints
    itself](0021-a-refused-form-checks-the-browsers-constraints-itself.md):
    the browser's constraints as the truth and the kit's errors in place of its bubble, `noValidate`
    from script so a page without script keeps the browser's check, words for each failure a field
    or a page can replace, a dated limit and a step named as the field reads them, an attached
    stepper as the one owner of its own error, the research behind it, and why leaving the check on,
    leaving the check to each page and canceling each `invalid` event were turned down.
22. [Every attach takes a signal that takes its piece
    down](0022-every-attach-takes-a-signal-that-takes-its-piece-down.md):
    `{ signal }` on every attach, nothing attached for a signal already aborted, an abort that does
    what the detach does, a teardown complete and safe to repeat, calls after it that do nothing, a
    later attach joining the piece, which record 23 settles, the internal helper that keeps it, the
    research behind it, and why a release function for each piece, `Symbol.dispose`, one handle from
    every attach and calls that throw or warn were turned down.
23. [A control outlives a takedown and an attach in one
    task](0023-a-control-outlives-a-takedown-and-an-attach-in-one-task.md):
    every signal that attaches an element holding its control, a takedown a microtask after the last
    of them aborts that an attach before then cancels, a detach that still takes it down at once,
    the newest holder's options, the hooks taking their part down at once, a stepper handing focus
    back from its buttons, and why deferring the takedown in the hooks and leaving it to pages were
    turned down.
24. [A plain form spaces only the kit's blocks](0024-a-plain-form-spaces-only-the-kits-blocks.md):
    a field, a row of fields, a row of actions and a callout that is not empty in a form with no
    class attribute each stand a step below what sits above them once another has come before, a
    page's own markup there drawn as in a form with a class, buttons in a row of actions, and why
    spacing every part by tag names and a flex column were turned down.
25. [A row of fields sizes each field by a length, never by its
    content](0025-a-row-of-fields-sizes-each-field-by-a-length-never-by-its-content.md): `dk-fields`
    starting every field from `--dk-fields-least` and sharing the rest, a field narrowed by
    `--dk-field-measure`, and why a stepper's field sized by its stepper, a grid of equal tracks, a
    container query, fixed widths and no row were turned down.
26. [A stepper is as tall as a field wherever it
    stands](0026-a-stepper-is-as-tall-as-a-field-wherever-it-stands.md): a stepper's buttons and
    value setting no height, so each takes `--dk-field-height` on a wide page and `--dk-target` on a
    phone, in an app and on a tab bar page from the rules every button and field take theirs from,
    the buttons the target wide at both, a tall stepper at the larger target everywhere, and why
    leaving a stepper the target tall, a row that lines its fields up by their labels, a height of
    the stepper's own and buttons as wide as they are tall were turned down.
27. [A `:has()` on an element that holds the page is written only where the rule draws that
    element](0027-a-has-on-an-element-that-holds-the-page-is-written-only-where-the-rule-draws-that-element.md):
    Chromium restyling everything inside the root, the body or a frame whose `:has()` draws
    something else, the body as the subject of its own rule under a page's toast, `attachToast`
    marking a frame with `data-toast-rows`, a dialog told by the frame it sits in or beside or by
    `dk-dialog-app`, and why a property the root sets, a sibling `:has()`, a class on each subject
    and the body's own padding were turned down.
28. [A read-only value of words is a textarea the kit sizes to its
    value](0028-a-read-only-value-of-words-is-a-textarea-the-kit-sizes-to-its-value.md):
    `ValueField` and a read-only select drawing a read-only textarea with `dk-value`, one row, as
    tall as its words where the browser sizes a field to its content and one field tall where it
    cannot, its first line level with a read-only field's, and why a read-only input, a selector
    keyed on `[readonly]` and one keyed on `[rows='1']` were turned down.
29. [F8 moves focus to a shown toast's action and
    back](0029-f8-moves-focus-to-a-shown-toasts-action-and-back.md): the key with no modifier and
    not held, back where focus came from with the toast still shown, `aria-keyshortcuts` while the
    action is shown, a listener on the document only while a message with an action is shown, a
    toast inside a frame of the page's own origin listening in the frame's document, why focus on
    show, the toast next in the Tab order and F6 were turned down, and why a spoken hint is left to
    a screen reader walk.
30. [A band is named where a visitor would jump to
    it](0030-a-band-is-named-where-a-visitor-would-jump-to-it.md): a band that is a destination of
    its own named by its heading as a region landmark, the hero and a section inside a group of
    sections left unnamed, and why naming every band and section and naming none were turned down.
31. [A box out of sight has no width, so it scrolls
    nothing](0031-a-box-out-of-sight-has-no-width-so-it-scrolls-nothing.md): hidden text left where
    its words are, with no width, a pixel of height and no margin, so it scrolls nothing in any way
    of writing, the empty callout's two forms copying it, held to it by a test, and why the pin
    with the box written across, the pin on both axes and a pull back along the line were turned
    down.
32. [A step between neighbors passes over one piece out of
    sight](0032-a-step-between-neighbors-passes-over-one-piece-out-of-sight.md): every step that
    differs taken from the piece in sight before it, over one piece out of sight between, the seven
    pieces out of sight spelled one way, a picture for the other theme among them, a first or last
    piece the first or last in sight, a code block, the titles and a list of steps with no margin
    of their own, and why a guard with `~` alone, `:has()`, `:nth-child(of)` and the step at the
    end of the first piece were turned down.
33. [A piece's words break where its box is narrower than
    them](0033-a-pieces-words-break-where-its-box-is-narrower-than-them.md): a choice's words alone
    giving way and breaking a word too long for them, a marked choice's words spanning its box's
    column held to the choice's width, a count after them keeping its size, a callout's column
    keeping its longest word whole where content sizes it, and why a cap on each piece, a label
    element and breaking anywhere were turned down.
34. [A field reports its longest word to a frame that sizes by content and gives way to a
    squeeze](0034-a-field-reports-its-longest-word-to-a-frame-that-sizes-by-content-and-gives-way-to-a-squeeze.md):
    a field's column of `minmax(auto, 100%)` that keeps a short word whole in a table cell, a float
    or a popover and a long code inside the field, a field that still narrows in a row or a track
    that squeezes it, a checkbox field's label held in a list of choices, and why caps on each part,
    a `fit-content()` column and a checkbox field laid out as a flex column were turned down.
35. [A side a logical property cannot follow comes from
    `dir`](0035-a-side-a-logical-property-cannot-follow-comes-from-dir.md): the frame's shade, the
    side dialog, a framed table's outer cells and the rows, switch and tiles in them, a pinned
    column, its frame's room and the side `attachTable` measures from, each finding its sides by
    `dir` with physical properties, what a table turned by CSS `direction` alone and a turned table
    nested in a cell cost, and why logical rules with physical ones for turned cells, taking the
    table out of the outer cells' rules and forcing the table's direction on its cells were turned
    down, narrowed on 2026-12-06 to tables that read the same way as their frame.
36. [A piece's words that may hold a long word are a label of their
    own](0036-a-pieces-words-that-may-hold-a-long-word-are-a-label-of-their-own.md): a button's, a
    pill's and a tab's words in a label that breaks a word wider than the piece, the piece held to
    what holds it, a short word kept whole where content sizes it, a labeled chip that wraps on a
    wide screen, the React `Button` writing the label around words alone, the limit of a full
    button as the dock's main action, and why caps on each piece and a label that breaks anywhere
    were turned down.
37. [A pinned site header is measured, with the sheets' estimate
    first](0037-a-pinned-site-header-is-measured-with-the-sheets-estimate-first.md): a header that
    stays at the top as the page scrolls, the room what scrolls into view keeps under it measured by
    `attachSiteHeader` over an estimate in the tokens, letting go past a third of the screen, and why
    an estimate alone and pinning only once measured were turned down.
38. [A waiting line drawn with the first HTML is kept, never drawn
    again](0038-a-waiting-line-drawn-with-the-first-html-is-kept-never-drawn-again.md): a status
    per line with `dk-waiting`, each line shown and joining its status at its own `--dk-wait`, the
    last saying to reload, every status gone with script off, the element kept until the content
    draws and hydrated rather than drawn again, the hand checks a reader's speech rests on, and why
    a function that hands the line over, a mark from the theme script, one container for every line
    and a log were turned down.
39. [A theme switch's markup checks System](0039-a-theme-switchs-markup-checks-system.md): the
    System radio checked in the reference's markup and by `ThemeSwitch`'s default, so a switch no
    script attaches, as in an inert picture, shows a choice, and why a choice drawn by the sheet and
    the choice of the page that draws the picture were turned down.
40. [A panel beside its button outside a flow is spaced by a
    stack](0040-a-panel-beside-its-button-outside-a-flow-is-spaced-by-a-stack.md): no kit step
    between a button and its panel, a `dk-stack` around the pair where it stands outside a
    container that spaces what it holds, and why a step on the pair everywhere and in a picture
    alone were turned down.
41. [The room around a picture is the page's](0041-the-room-around-a-picture-is-the-pages.md): a
    picture of a page, a band or a sheet given no room by what holds it on the sides it runs to, the
    page setting its own frame's padding, and why a token that undoes that padding was turned down.
42. [A page's contents mark the section in view only beside the
    column](0042-a-pages-contents-mark-the-section-in-view-only-beside-the-column.md): `dk-contents`
    in a content page's flow on a phone and in a sticky gutter the page takes by `:has()` on a wide
    screen, `attachContents` marking the section that crosses a line under the root's scroll
    padding only while the list sticks, read from the sheet, and why plain markup and a grid on the
    page were turned down.
43. [A page's contents take the gutter from
    64rem](0043-a-pages-contents-take-the-gutter-from-64rem.md): the contents' line, where the
    column keeps 48rem beside the gutter, and why 48rem and 50rem were turned down.
44. [A page's contents ship a link back](0044-a-pages-contents-ship-a-link-back.md):
    `dk-contents-back` in sight on a narrow screen, out of sight until focus from 64rem and gone on
    paper, and why leaving it to the page was turned down.
45. [A page's contents mark top-level sections
    only](0045-a-pages-contents-mark-top-level-sections-only.md): the mark on a section's link
    alone, and why marking the deepest group was turned down.
46. [A page's contents take no React hook](0046-a-pages-contents-take-no-react-hook.md): a callback
    ref that attaches the contents, as a table's does, and why a hook was turned down.
47. [A page's contents measure in rem, as the host sets
    it](0047-a-pages-contents-measure-in-rem-as-the-host-sets-it.md): the gutter following the
    page's root and the line the visitor's text size, and why the kit's twins on the root were
    turned down.
48. [Focus a part loses goes to the page's nearest place and stands in until the visitor's next
    press](0048-focus-a-part-loses-goes-to-the-pages-nearest-place-and-stands-in-until-the-visitors-next-press.md):
    `keepFocus` and `useKeptFocus` watching a part by a `MutationObserver` for a focused control
    removed, hidden, made inert or disabled, the hook landing focus as its part unmounts or React
    hides it, and a part the page takes away, hides or makes inert with focus inside landing from
    places read while it was on the page, through one observer on the kept control's line held only
    while focus is inside, landing a task after the second frame only where focus is still on the
    body, on the target, its fallbacks, those of each watched part around it or a home in the part's
    own root, one landing for the page, standing in for a later request until the visitor's next
    press or for one second, the walk in VoiceOver on macOS of the live ShelfLens store that kept
    its late landing, with the phones and NVDA untested for it, and why a hook alone, `focusout`
    alone, one frame, ten seconds, the visitor's last press, an observer over a detached part, a
    `moveFocusOut` helper, a landing at every teardown and an observer on the document were turned
    down.
49. [The tokens are set on a shadow root's host and on a widget's
    container](0049-the-tokens-are-set-on-a-shadow-roots-host-and-on-a-widgets-container.md): the
    tokens on `:host` and `dk-widget` beside the root, the scheme on the root alone, every property
    a page sets reset on `dk-widget`, a widget's support limits, and why `:host` alone and a sheet
    of tokens for widgets were turned down.
50. [A widget measures in rem, as its host page sets
    it](0050-a-widget-measures-in-rem-as-its-host-page-sets-it.md): a widget's lengths following
    the host page's root size as a support limit, and why every length token again in em was turned
    down.
51. [A stepper asks its page before a press, by an event of the kit's own
    name](0051-a-stepper-asks-its-page-before-a-press-by-an-event-of-the-kits-own-name.md): the
    cancelable `dk-step` a press fires on its field, the buttons alone, its types, and why a
    synthetic `beforeinput` and a function option were turned down.
52. [One record per document keeps the focused control, read again from where focus is at every
    check](0052-one-record-per-document-keeps-the-focused-control-read-again-from-where-focus-is-at-every-check.md):
    kept focus held in one record for each document with no hand-over between watches, closed
    shadow roots read where a watched part sits or has sat, a stopped inner watch's control passed
    to the watch around it, the window-away limits in Chromium, and why a record in each watch, a
    record written from the last event and one listener on the document were turned down.
