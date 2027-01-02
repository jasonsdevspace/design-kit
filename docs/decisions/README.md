# Decision records

The decisions in design-kit that had a real alternative, with the options rejected, what the choice
costs, and the test behind it.

1. [The kit is a workspace, built on pack and installed from
   npm](0001-a-workspace-built-on-pack.md): a workspace built by name before each pack and installed
   from npm as packed, over a single root package and an install from git.
2. [The kit's rules sit in dk layers, with a prefix and no weight](0002-rules-sit-in-dk-layers.md):
   every name prefixed and every rule in a dk layer inside `:where()`, over unprefixed names and a
   prefix with `:where()` alone.
3. [Each color holds both themes in one light-dark()](0003-one-light-dark-per-color.md): each color
   role one `light-dark()` of its two values, over a dark block that names each role twice.
4. [One theme contract with the portfolio, set before the first paint](0004-one-theme-contract.md):
   one contract in design-kit, its theme script put inline before the body is parsed, over a copy in
   each demo and CSS alone.
5. [The components carry no stylesheet of their own](0005-components-carry-no-stylesheet.md): one
   `components.css` a page loads itself and markup alone from the components, over a sheet each
   component imports and a sheet per component.
6. [A control's state is an attribute, and its rules weigh
   nothing](0006-a-control-state-is-an-attribute.md): the native and ARIA attributes, with
   `aria-disabled` for off and every rule in `:where()`, over a class for each state and `disabled`
   for off.
7. [A callout takes a role only when a page asks for
   one](0007-a-callout-takes-a-role-only-when-asked.md): no role in any tone unless the page passes
   `live`, over a role chosen from the tone.
8. [A frame that scrolls is always a named region](0008-a-scroll-frame-is-always-a-region.md): a
   table or a block of code in a frame that is always a region, titled from outside it, over code
   that wraps, a region only where it overflows and the title as a `<caption>`.
9. [An explainer's sections are never landmarks](0009-explainer-sections-are-never-landmarks.md):
   plain sections a reader moves between by their headings, over sections named as landmarks.
10. [The markup each piece draws lives in one module of examples](0010-one-module-of-examples.md):
    one module of examples that the reference's blocks and the browser tests both draw, over each
    surface writing its own, the README as the source and a documentation framework.
11. [The site is built with Vite and React's static render, with no script of
    React's](0011-the-site-is-built-with-vite-and-a-static-render.md): Vite and React's static
    render, over Storybook, a documentation or static site framework and pages written by hand.
12. [The site has a script of its own, from its own path, beside the kit's theme
    script](0012-the-site-has-a-script-of-its-own.md): a module of the site's own from its own path,
    over React in the browser, a second inline script named by its hash and no switch.
13. [design-kit's controls ship their behavior as a module a page attaches to their
    markup](0013-controls-attach-to-markup.md): markup from a component and a function a page
    attaches to it, over a React component with its own state and a script that builds each control
    with the DOM.
14. [A piece with no state of its own ships as classes
    alone](0014-stateless-pieces-ship-as-classes.md): classes alone, with the state in the attribute
    a screen reader reads, over a component for each.
15. [A toast's attach function returns what shows a
    message](0015-a-toast-attach-returns-what-shows-a-message.md): an attach function that returns
    what shows a message, over one that returns a teardown beside a second export that shows, and a
    function that builds the toast for each message.
16. [A page changes how a piece draws only through the properties it
    names](0016-a-page-changes-how-a-piece-draws-only-through-the-properties-it-names.md): a
    property design-kit names, reads with a fallback and leaves unset, over a page's own class on a
    design-kit piece and a token for each choice.
17. [A content page is a container of its own](0017-a-content-page-is-a-container.md): `dk-page`, a
    container of its own that spaces a content page by the flow and holds it to the measure, over a
    reset of every block's margins, the explainer, a content page per band and a width of a field's
    own.
18. [The tokens ship in the design tokens format, written by hand and held by a
    test](0018-the-tokens-ship-in-the-design-tokens-format-written-by-hand.md): one resolver
    document written by hand, shipped as written and held to the sheet by a test, over generating
    either one from the other.
19. [A closing panel hands focus to its button only where the visitor's place was in
    it](0019-a-closing-panel-hands-focus-back-only-where-the-visitors-place-was-in-it.md): focus
    handed to the button only where focus, or the visitor's last place, was in the panel, over the
    path of the last click and a flag set by a press or focus outside the panel.
20. [The kit's React hooks wrap its attach
    functions](0020-react-hooks-wrap-the-attach-functions.md): a hook for each attach a React page
    needs, holding nothing but the attach's handle, over leaving pages to attach in an effect and
    behavior written in React with state of its own.
21. [A refused form checks the browser's constraints
    itself](0021-a-refused-form-checks-the-browsers-constraints-itself.md): `noValidate` set from
    script and the browser's constraints checked by design-kit on submit, over leaving the browser's
    check on, leaving the check to each page and canceling each `invalid` event.
22. [Every attach takes a signal that takes its piece
    down](0022-every-attach-takes-a-signal-that-takes-its-piece-down.md): a `signal` option on every
    attach, with calls after teardown doing nothing, over a release function for each piece,
    `Symbol.dispose`, one handle from every attach and calls that throw or warn.
23. [A control outlives a takedown and an attach in one
    task](0023-a-control-outlives-a-takedown-and-an-attach-in-one-task.md): each signal that
    attaches an element holding its control until a microtask after the last of them aborts, over
    deferring the takedown in the hooks and leaving it to pages.
24. [A plain form spaces only the kit's blocks](0024-a-plain-form-spaces-only-the-kits-blocks.md):
    only design-kit's own blocks spaced, each only after another of them, over spacing every part by
    tag names and a flex column with a gap.
25. [A row of fields sizes each field by a length, never by its
    content](0025-a-row-of-fields-sizes-each-field-by-a-length-never-by-its-content.md): every field
    starting from one length and sharing the rest, over a flex row sized by content, a grid of equal
    tracks, a container query, fixed widths and no row.
26. [A stepper is as tall as a field wherever it
    stands](0026-a-stepper-is-as-tall-as-a-field-wherever-it-stands.md): a stepper that sets no
    height, so its parts take a field's, over leaving it the target tall, a row lined up by its
    labels, a height of its own and buttons as wide as they are tall.
27. [A `:has()` on an element that holds the page is written only where the rule draws that
    element](0027-a-has-on-an-element-that-holds-the-page-is-written-only-where-the-rule-draws-that-element.md):
    a `:has()` on the root, the body or a frame written only where that element is the rule's
    subject, over a property the root sets, a sibling `:has()`, a class on each subject and the
    body's own padding.
28. [A read-only value of words is a textarea the kit sizes to its
    value](0028-a-read-only-value-of-words-is-a-textarea-the-kit-sizes-to-its-value.md):
    `ValueField`, a read-only textarea of one row design-kit sizes to its value, over a read-only
    input and selectors keyed on `[readonly]` or `[rows='1']`.
29. [F8 moves focus to a shown toast's action and
    back](0029-f8-moves-focus-to-a-shown-toasts-action-and-back.md): F8 with no modifier while a
    toast with an action is shown, over focus on the action as it shows, the toast next in the Tab
    order and F6.
30. [A band is named where a visitor would jump to
    it](0030-a-band-is-named-where-a-visitor-would-jump-to-it.md): a band named only where a visitor
    would jump to it, over naming every band and section and naming none.
31. [A box out of sight has no width, so it scrolls
    nothing](0031-a-box-out-of-sight-has-no-width-so-it-scrolls-nothing.md): a box with no width
    left where its words are, over the pin with the box written across, the pin on both axes and a
    pull back along the line.
32. [A step between neighbors passes over one piece out of
    sight](0032-a-step-between-neighbors-passes-over-one-piece-out-of-sight.md): each step taken
    from the piece in sight before it, past one piece out of sight, over a guard with `~` alone,
    `:has()`, `:nth-child(of)` and the step at the end of the first piece.
33. [A piece's words break where its box is narrower than
    them](0033-a-pieces-words-break-where-its-box-is-narrower-than-them.md): a choice's words alone
    giving way, with a marked choice's words spanning its box's column, over a cap on each piece, a
    label element and breaking anywhere, and a row's figure breaking only at a space.
34. [A field reports its longest word to a frame that sizes by content and gives way to a
    squeeze](0034-a-field-reports-its-longest-word-to-a-frame-that-sizes-by-content-and-gives-way-to-a-squeeze.md):
    a field's column of `minmax(auto, 100%)` that gives way to a squeeze, with a checkbox field's
    label held in a list of choices, over caps on each part, a `fit-content()` column and a checkbox
    field laid out as a flex column.
35. [A side a logical property cannot follow comes from
    `dir`](0035-a-side-a-logical-property-cannot-follow-comes-from-dir.md): each side a logical
    property cannot follow found by the `dir` of the frame, the dialog or the table that decides it,
    with physical properties, over logical rules with physical ones for turned cells, taking the
    table out of the outer cells' rules and forcing the table's direction on its cells.
36. [A piece's words that may hold a long word are a label of their
    own](0036-a-pieces-words-that-may-hold-a-long-word-are-a-label-of-their-own.md): a label that
    breaks a word too long for its piece, with a cap on a piece that holds one, over a cap on each
    piece with a column for words alone and a label that breaks anywhere.
37. [A pinned site header is measured, with the sheets' estimate
    first](0037-a-pinned-site-header-is-measured-with-the-sheets-estimate-first.md): a header
    `attachSiteHeader` measures, with the sheets' estimate for the first paint, over an estimate
    alone and pinning only once measured.
38. [A waiting line drawn with the first HTML is kept, never drawn
    again](0038-a-waiting-line-drawn-with-the-first-html-is-kept-never-drawn-again.md): a class for
    each status, the wait in CSS and the element kept, with the statuses drawn again as a new wait
    on Try again after a failed first load, over a function that hands the line over, a mark from
    the theme script, one container for every line and a log.
39. [A theme switch's markup checks System](0039-a-theme-switchs-markup-checks-system.md): the
    System radio checked in the markup, over a choice drawn by the sheet and the choice of the page
    that draws the picture.
40. [A panel beside its button outside a flow is spaced by a
    stack](0040-a-panel-beside-its-button-outside-a-flow-is-spaced-by-a-stack.md): no design-kit
    rule, with a `dk-stack` around the pair, over a step on the pair everywhere and a step in a
    picture alone.
41. [The room around a picture is the page's](0041-the-room-around-a-picture-is-the-pages.md): the
    page setting its own frame's room, over a token that undoes the room of what holds a picture.
42. [A page's contents mark the section in view only beside the
    column](0042-a-pages-contents-mark-the-section-in-view-only-beside-the-column.md): `dk-contents`
    and `attachContents`, marking the section in view only while the list sticks beside the column,
    over plain markup and a grid on the page.
43. [A page's contents take the gutter from
    64rem](0043-a-pages-contents-take-the-gutter-from-64rem.md): 64rem, where the column keeps 48rem
    beside the gutter, over 48rem and 50rem.
44. [A page's contents ship a link back](0044-a-pages-contents-ship-a-link-back.md):
    `dk-contents-back` on a paragraph of one link back, over leaving the link to the page.
45. [A page's contents mark top-level sections
    only](0045-a-pages-contents-mark-top-level-sections-only.md): the mark on the top-level section
    in view, over the deepest group in view.
46. [A page's contents take no React hook](0046-a-pages-contents-take-no-react-hook.md): a callback
    ref the reference shows, over a hook.
47. [A page's contents measure in rem, as the host sets
    it](0047-a-pages-contents-measure-in-rem-as-the-host-sets-it.md): rem as the host page sets it,
    over design-kit's twins on the root.
48. [Focus a part loses goes to the page's nearest place and stands in until the visitor's next
    press](0048-focus-a-part-loses-goes-to-the-pages-nearest-place-and-stands-in-until-the-visitors-next-press.md):
    a watch on the part by a `MutationObserver` that lands late on the nearest place and stands in
    until the visitor's next press, over a hook alone and `focusout` alone.
49. [The tokens are set on a shadow root's host and on a widget's
    container](0049-the-tokens-are-set-on-a-shadow-roots-host-and-on-a-widgets-container.md): the
    tokens on `:root`, `:host` and `.dk-widget`, with the scheme on the root alone and a reset on
    the widget, over `:host` alone and a sheet of tokens for widgets.
50. [A widget measures in rem, as its host page sets
    it](0050-a-widget-measures-in-rem-as-its-host-page-sets-it.md): rem as the host page sets it,
    written as a support limit, over every length token written again in em.
51. [A stepper asks its page before a press, by an event of the kit's own
    name](0051-a-stepper-asks-its-page-before-a-press-by-an-event-of-the-kits-own-name.md): the
    cancelable `dk-step` event a press fires on its field, over a synthetic `beforeinput` and a
    function option, and a press settled as its events end, over a wait for the page's answer.
52. Not taken. A draft held a record 52 of its own, one record per document read again at every
    check with one landing rule, which was never accepted, and record 56 supersedes its landing
    rule.
53. [A panel under its button rests on the browser's
    popover](0053-a-panel-under-its-button-rests-on-the-browsers-popover.md): the browser's popover
    and anchor positioning, with script only to close it as focus leaves and to focus what is
    pressed, over a position worked out in script.
54. [A dark part is a look, and the root hands it the page's
    scheme](0054-a-dark-part-is-a-look-the-root-hands-its-scheme-to.md): a class beside `dk-look`
    and the page's scheme kept in a private property for what opens, over the root taking its own
    scheme from it, the theme rules written twice and a class of its own.
55. [A piece that switches its columns queries its own
    width](0055-a-piece-that-switches-its-columns-queries-its-own-width.md): the subject as its own
    query container, stretched in a grid or a flex line and given a fallback width in a float or an
    `auto` track, over a calc whose lines match, a cap keyed to the screen and a wrapper the page
    supplies.
56. [Kept focus reads a loss once and lands only where focus is still
    free](0056-kept-focus-reads-a-loss-once-and-lands-only-where-focus-is-still-free.md): one read,
    a task after the second frame, that lands only where focus is still on the body with no focus,
    press or change of sight since the loss, and a loss while the window is away read as it comes
    back, over the draft's full promise and a `focusin` listener on the document.
57. [A site chooses whether its header folds on a
    phone](0057-a-site-chooses-whether-its-header-folds-on-a-phone.md): a class that puts a header's
    pages behind their button under 40rem, over a new width for every header, a count of the links
    and a width measured in script.
58. [The sheets ship whole, and the build opens their
    selectors](0058-the-build-opens-the-sheets-selectors.md): each part of a selector in a `:where()`
    of its own as it ships, so a browser passes over more rules, over a sheet for each piece, a cut
    to the classes an app uses and a source written that way.
59. [A heading gives way to the screen, each level a little
    sooner](0059-a-heading-gives-way-to-the-screen-each-level-a-little-sooner.md): a limit by the
    screen's width on a page's headings over the body's size, never under it, and the page's side
    steps held at 16 pixels, over sizes with no limit and a limit on the text tokens.
60. [The source names the list of pieces out of sight, and the build fills it
    in](0060-the-source-names-the-list-of-pieces-out-of-sight.md): `:--out-of-sight` in the source
    sheets, with the list put in as plain text by the build, over a copy in every rule, a script
    that rewrites the copies, the custom selectors plugin and a class for a name.
61. [A side panel and a sheet move by one
    transition](0061-a-side-panel-and-a-sheet-move-by-one-transition.md): one transition of
    `translate` for the opening and the closing, drawn on the way out only where the browser can hold
    a closed dialog over the page, over keyframes for the opening, a script that holds the close back
    and no motion until every browser draws it.
62. [A kept room's stand-ins share one place, the latest in
    sight](0062-a-kept-rooms-stand-ins-share-one-place-the-latest-in-sight.md): a `dk-room` whose
    copy and stand-ins each take a column as wide as the room, the last in sight and a waiting
    status out of flow until its wait, over a rule on the busy part and a one-cell stack.
63. [An off choice stops its press before React reads the
    box](0063-an-off-choice-stops-its-press-before-react-reads-the-box.md): `aria-disabled` and a
    press stopped in the capture phase, so React builds no `onChange`, over a box set back in
    `onChange`, a state of design-kit's own and a guard in `onClick` alone.
64. [An off link row keeps its href, and the page stops its
    press](0064-an-off-link-row-keeps-its-href-and-the-page-stops-its-press.md): an `href` with
    `aria-disabled` alone and one listener on the document that stops the press, over the 0.9.26
    markup with no `href`, a tabindex that follows the live rows' and a handler design-kit ships.
65. [A remote screen takes the keys by choice, and never sends the press that takes
    them](0065-a-remote-screen-takes-the-keys-by-choice-and-never-sends-the-press-that-takes-them.md):
    control taken by Enter, a click or the strip's button with that press stopped, given back by a
    chord on its release or the button, every held key let go as it ends and every word the page's,
    the pointer sent in the picture's own pixels with no button left down, over focus as control
    with the press that gives focus sent on, the taking press sent on and a chord read on its third
    press.
66. [A toolbar folds into its own list, drawn as a
    sheet](0066-a-toolbar-folds-into-its-own-list-drawn-as-a-sheet.md): one list of tools marked
    `popover`, drawn in the row from 40rem of the toolbar's width and opened as a sheet under that,
    with focus handed back from a panel nested in it, over a sheet dialog that holds the tools twice
    and a menu of the tools that do not fit.
67. [A slider's thumb draws its filled
    side](0067-a-sliders-thumb-draws-its-filled-side.md): a band painted by the thumb's
    `border-image` and clipped at the input's left and right edges, with square ends as its cost,
    over `accent-color` on the browser's own slider and a property the page's script sets.
