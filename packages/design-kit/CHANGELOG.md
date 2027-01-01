# Changelog

What changed in each version of `@jasonsdevspace/design-kit`, newest first. Releases follow semantic
versioning. Until 1.0.0, a minor version can rename a token or change what the theme script reads,
and a patch changes neither. A change to the theme script changes `themeScriptHash`, so a page reads
the hash from the installed package rather than keeping a copy. An entry that asks something of a
page opens with **Upgrading.** Each version from `0.1.0-next.1` on has a release on GitHub with its
entry as the notes.

## 0.10.0-rc.0

A remote screen draws another computer's picture on a dark part, in the picture's own shape at any
width, with the words and the edge of its state. It takes the keyboard for another computer by
Enter, a click or its strip's button, and gives it back by Control, Alt and Shift let go alone or by
the button again. A screen that fills an app's body can stand short of it by a token that names the
room a toast of one row takes, so such a toast covers nothing and moves nothing. An off link row
keeps its `href`, so Safari's Tab passes over it as it passes the live rows beside it, and the page
stops its press with one listener on the document. A page that imports `waitOf()` in its entry and
the busy button only in a part it loads later is no longer sent the busy button in its entry. The
reference says what Try again puts back on a page that waited from its first HTML: the waiting
statuses again, as a new wait, with the result said on the status line. The reference's products
say what a retry loaded on the status line, so a screen reader visitor who presses Try again hears
the result after the heading. A page that writes the 0.9.26 off link row reads Upgrading. The
function `attachRemoteScreen()`, its types `RemoteKey`, `RemoteOptions` and `RemoteScreen`, the
classes `dk-remote`, `dk-remote-screen`, `dk-remote-picture`, `dk-remote-strip`, `dk-remote-rest`
and `dk-remote-held`, and the token `--dk-app-toast-room` are added. No class, token or export is
removed, and no token's value changes. The theme script is unchanged, so
`themeScriptHash` is the same.

- **Upgrading.** What a page may have to change in its own markup, rules or script:
    - **An off link row.** A page writing the 0.9.26 off link row, with no `href` and with
      `role="link"` and `tabindex="0"`, keeps today's behavior, Safari's stop for Tab included,
      until it moves. A page that moves gives the row its `href` back, takes away its `role` and
      `tabindex`, and adds the reference's listener on the document, in the capture phase, for both
      `click` and `auxclick` in the same change, since a row with its `href` and no listener looks
      off and still goes there. A React page may guard the row's `onClick` and `onAuxClick` in
      place of the listener. The `href` leads to a page that works, such as results that say there
      are none, since the link's menu, a long press, a drag to the tab bar and a press before the
      script runs still open it.
- **Tokens.** What changes in `tokens.css` and what reads it:
    - **`--dk-app-toast-room`.** It is added, the room a toast of one row takes at the foot of an
      app's body while it floats there, `--dk-target`, two `--dk-space-1`, 3px and two
      `--dk-space-2`, 71px at the usual text size. Each row more adds one `--dk-target`. It is
      worked out on the root and again on each `dk-app`, from the tokens set there, so a frame that
      sets its own target or steps keeps the room its toast takes. A `dk-look` inside the frame
      reads the frame's room, since its toast reads the frame's steps and not the look's. A page
      reads it and never sets it.
- **Sheets.** What changes in `base.css` and `components.css`:
    - **A remote screen.** `dk-remote` on a `dk-look dk-look-dark` wrapper keeps the focus ring's
      room inside its edge. `dk-remote-screen` is edged in `--dk-line` at rest and in the accent in
      control, and `dk-remote-picture`, a `video`, `canvas` or `img` with its `width` and `height`,
      is as wide as its column and no taller than three quarters of the window, with the stream fit
      inside it whole. `dk-remote-strip` holds the strip's words and button, sized by both states'
      words so nothing moves as control changes, and in control its words take the text color and
      its own button is drawn as `dk-button-accent`, its selection included, with no transition.
      Only the words in `dk-remote-rest` or `dk-remote-held` for the state in force show, by
      `data-control` on the wrapper, which also gives the screen every touch. Forced colors draw the
      edge in `Highlight` in control.
    - **The room for a toast.** For a toast of one row, the room an app's body keeps under its last
      element and its scroll padding read `--dk-app-toast-room`. Neither changes at any text size.
      On a page that sets `--dk-target` on the body or on its last element, the room for one row
      now follows the toast's own target, which the frame sets, so it is no more than the toast
      takes.
- **Controls.** What changes in the controls:
    - **`attachRemoteScreen()`.** It is added. `attachRemoteScreen(remote, options)` takes the
      `.dk-remote` that holds the screen and its strip, and sets `data-control` on it while the
      screen holds the keys. Focus alone takes nothing unless a page passes `takeOnFocus`, and the
      Enter or click that takes control is not sent. In control every key goes to `onKey` as
      `{ down, code, key }` and none to the page's own listeners. Control, Alt and Shift pressed and
      let go with no other key give control back with focus on the screen, and `chord` names other
      keys. Focus moving elsewhere in the page ends control, and the teardown gives control back
      with nothing said. Every key sent down is sent up once as control ends, as focus leaves and as
      the page is hidden, a key down before control started is never sent, and on macOS and iOS a
      key pressed under Command is lifted at once. Keyboard Lock is asked for only in control and in
      full screen, and a refusal reaches the page as no error. Each change is said once on the
      `status` line or through `say`, from the wrapper's `data-taken`, `data-given`,
      `data-connected`, `data-lost` and `data-back`, with English that names the computer where one
      is missing, and the changes of one task are said as one message in the order they came.
      `take()` and `giveBack()` do the same from the page's code, and `picture(on)` says the first
      picture, its loss and its return. It throws an error that names a missing `.dk-remote-screen`
      or strip button, and its types are `RemoteKey`, `RemoteOptions` and `RemoteScreen`. Decision
      record 65 holds the choice.
    - **`waitOf()`.** It is a module of its own, and the busy button reads its wait through it.
      Before, it shared the busy button's module, and a bundler that keeps modules whole put that
      module, and the busy button with it, in the entry of a page whose entry imported `waitOf()`.
      It is still exported from `./controls`, and neither `waitOf()` nor `attachBusy` changes what
      it does.
- **Package.** size-limit, run with Rolldown 1.5.1 over a build at the `design-kit-v0.9.26` tag and
  over this release, gives every function of the controls together at 24,571 bytes, up from 23,522,
  for the remote screen's attach. `attachRemoteScreen` alone has a size limit of its own, 3.75 KiB,
  and is at 3,005. `waitOf` alone, at 145 bytes, has a size limit of its own, 0.25 KiB, and no other
  function changes. `components.css` is at 16,762, up from 16,543, for the remote screen and the
  room for a toast, `tokens.css` at 2,762, up from 2,727, for the room for a toast, and `base.css`
  at 1,522, up from 1,495, for the selection of a remote screen's button in control. The limit on
  `components.css` rose from 16.25 KiB to 18 KiB and the limit on every function of the controls
  from 23.25 KiB to 25.5 KiB, once for every piece 0.10.0 brings. Every other limit stays, and the
  package packs to 127,690 bytes, up from 125,033, with `remote.js` and `wait.js` and their types
  added.
- **Docs.** The links pinned to a tag point at `design-kit-v0.10.0-rc.0`. What the reference now
  says:
    - **A remote screen.** The new section, under App pieces, writes the screen at rest and in
      control, with its picture's room as a kept room of two copies, a picture of the stream's
      shape and the longer of its connecting and no-picture lines, so its height holds as the
      picture comes. The screen is described by the line in its room, then the strip's words. It
      attaches the screen, says how control is taken, held and given back, when each key is let go
      and what is said, and says "Connected to Office PC." as the picture takes the waiting status's
      place, since a screen reader hears nothing there otherwise. The strip's words say how to give
      control back at rest as well as in control.
    - **A screen that leaves room for a toast.** The new section, under App frame, writes a screen
      whose least height stands short of the body by `--dk-app-toast-room`, with its keys at its
      foot, and says what it does on a screen under 24rem tall. The table of tokens names
      `--dk-app-toast-room`.
    - **A row that is off.** It writes the row with its `href` and `aria-disabled` alone, prints the
      listener, says how a React page guards `onClick` and `onAuxClick`, and turns a row off or on
      by `aria-disabled` alone. The accessibility statement no longer lists the off link row's stop
      in Safari among its known limitations. Decision record 64 holds the choice.
    - **Try again after a first load fails.** The new section, under "A waiting line drawn with the
      first HTML", puts the waiting statuses back after the emptied callout in place of a
      `.dk-loading` line in an `aria-busy` part, sends focus to the part's heading, and says only
      the result on the screen's status line, once after every retry, while the first load says
      nothing of its result. It says why the warning about a line drawn again is about the first
      HTML's one wait and not a retry's, and shows the store's basket, which the server draws
      waiting and the client hydrates, as the worked example. "A failure with Try again" and the
      waiting section's failure sentence link to it. Decision record 38 holds the amendment.
    - **A failure with Try again.** It draws its products under a `StatusProvider` and says the
      result once on the screen's status line after every retry that loads, in words that come
      from what loaded, such as "Showing 3 products.", while the first load says nothing of its
      result. Its `load` gives the products' names, which the part draws as a list, or shows "No
      products to show." where none loaded, in place of `children`, and a load that ends after the
      part has left the page draws and says nothing. It says why the result is said after a retry,
      and links to "Try again after a first load fails" for a page that waited from its first HTML.

## 0.9.26

The code, styles and types of `0.9.26-rc.0`, so a page on that prerelease changes nothing.
size-limit holds the budgets `0.9.26-rc.0` held, and every figure is the one it gives.

For a page coming from 0.9.25, the release adds what follows. A link row, a checkbox and a radio
marked `aria-disabled="true"` are drawn as off, as a button and a button row already were, so a page
can turn a choice off and keep focus on it with no rule of its own. An off row's title is drawn at
the normal weight. A `dk-room` marked `dk-room-keep-copy` keeps its copy once the part comes, so the
room stays as tall as the taller of the two and nothing below it moves for a part no taller than its
copy. A group of sections in an app's body stands apart from what comes before and after it, as in a
page. A script can read the wait `--dk-wait` sets for an element with `waitOf()`, so a change it
times to a busy button's or a loading line's wait follows a page's own value. The token `--dk-bar`
is a gray for the fill of a bar with its amount written across it, and for a slider's empty track.
No sheet draws with it, so it changes nothing until a page names it. An empty state breaks a word
longer than its line, such as a name, so it fits a narrow screen. A `ChoiceField` choice and a
`CheckboxField` take `off`, which keeps a choice in the tab order while a press on it changes
nothing, as `Button`'s `off` does. A button right after a section or a group of sections stands the
section's step below it. A toast in newer WebKit keeps a control inside a frame scaled by zoom clear
of itself, and no longer scrolls one that lies past what the frame shows. A TypeScript page that
extends `Choice` or omits from it, a page with a bare button right after a section, and a page that
writes `--dk-wait` as a `calc()` or times a busy button by its own `transition-delay` read
Upgrading. The class `dk-room-keep-copy`, the token `--dk-bar` and the function `waitOf()` are
added. No class, token or export is removed, and no token's value changes. The theme script is
unchanged, so `themeScriptHash` is the same.

- **Upgrading.** What a page may have to change in its own markup, rules or script:
    - **A choice's type.** `Choice` is now a union, since a choice takes `off` or `disabled` and
      never both. A page's `interface X extends Choice` no longer compiles, so write a type alias
      that intersects `Choice` in its place. `Omit<Choice, K>` does not distribute over the union,
      so it merges the two forms into one a choice no longer takes. Write an omit that distributes
      in its place, such as `T extends unknown ? Omit<T, K> : never`, since design-kit exports none.
    - **A button after a section.** A bare `dk-button` right after a section or a `dk-sections`
      group now takes a line of its own, so two bare buttons, or a button and words, no longer share
      one. Write a row of buttons in a `dk-actions`, as the reference does. A page's own
      `text-align: center` no longer centers a bare button there, since it is a block as wide as its
      words. Write a lone button inside a paragraph, as the reference does, and the centering
      reaches it within the paragraph's measure.
    - **A busy button's wait.** A `--dk-wait` written as a `calc()`, which the sheets resolve, gives
      no wait to a script or to a busy button's words, so write one time in `s` or `ms`. A page rule
      that sets a busy button's `transition-delay`, most often a `transition` shorthand, which
      resets the delay, no longer moves when its words are said.
- **Tokens.** What changes in `tokens.css` and what reads it:
    - **`--dk-wait`.** It takes one time in `s` or `ms`, and any other value gives no wait. Before,
      a busy `dk-button` waited for a `calc()` before its words as its look does, where now its
      words are said at once and its look still waits.
    - **`--dk-bar`.** It is added, `#8a8a8a` in the light theme and `#6b6b6b` in the dark, in
      `tokens.css` and `tokens.resolver.json`. It is the fill of a bar with its amount written
      across it, and a slider's empty track. On a track in `--dk-bg` or `--dk-surface` it stands 3
      to 1 and more, and an amount in `--dk-fg` reads at 4.5 to 1 and more on the fill and on the
      track, in both themes. It falls short on `--dk-line` and `--dk-highlight`, and in the dark
      theme on `--dk-raised` and a callout's ground, so a page that puts a bar there draws its track
      in `--dk-bg` or `--dk-surface`. The amount is written in `--dk-fg`, never `--dk-muted`, which
      does not read on the fill.
- **Sheets.** What changes in `base.css` and `components.css`:
    - **An off row and an off choice.** A link row marked `aria-disabled="true"` is drawn as an off
      button row is, in the muted color with the plain pointer and no underline under a pointer or
      a press, and in `GrayText` in forced colors. Before, it kept a live link's color and
      underline. The off link row the reference writes, with no `href`, `role="link"` and
      `tabindex="0"`, takes the plain pointer and the focus ring a live row has. A choice whose
      checkbox or radio is marked `aria-disabled="true"` is drawn as a disabled one is, its words in
      the muted color, unlit under a pointer, and in `GrayText` in forced colors, and an off card
      takes no edge under a pointer and is never drawn as chosen. Its box fades to half but for
      keyboard focus, so its ring stays whole, and draws its checked state in `--dk-muted` rather
      than the accent. A checkbox or a radio marked `aria-disabled="true"` takes the plain pointer,
      in a choice or bare, and so does the label around it. An off row's title, a link row's or a
      button row's, `disabled` or marked `aria-disabled`, is drawn at `--dk-weight-normal` from this
      release on, where it was at `--dk-weight-medium`, so in a list of options it differs from a
      live title in the accent by more than its hue. Live rows and choices, and disabled choices,
      draw as before.
    - **A room that keeps its copy.** The class `dk-room-keep-copy` is added. On a `dk-room`, it
      keeps the room drawn as before while a `.dk-loading` line or a `dk-waiting` status is in it.
      Once none is left, the room draws its copy and its part in one place, from the room's top, so
      it is as tall as the taller of the two and as wide as the wider, a table cell or a squeezed
      flex item around it included, and the part's words stay whole. A part taller than its copy
      moves what is below it by its extra height and no more. The part starts at the copy's top
      with its block margins taken. The room no longer clips the part, so a focus ring at its edge
      shows whole and a wide table in it scrolls inside the room, while the copy clips what it
      holds, so nothing in it widens the page. A marked room whose copy the page takes away, for a
      message in the part's place, is a plain box. The page writes the copy first and the part as
      one element, a `dk-stack` where it holds several pieces, and a single value in a `span`,
      since bare text as the part drops below the copy. A room with no mark draws as before.
    - **A group of sections in an app's body.** A `dk-sections` group in `dk-app-body` draws its
      steps as in `dk-page` and `dk-band`, by the same rules: `--dk-space-7` from the piece before
      it, or the flow's step under the heading that names it, and `--dk-space-7` to the next piece
      in sight after it, so a form after the group no longer reads as one more row of its last
      section. A group last in the body, or followed only by pieces out of sight, takes no step
      under it, and on paper none where only pieces hidden in print follow it. A section straight
      in the body keeps the flow's step.
    - **An empty state.** `dk-empty` takes `overflow-wrap: break-word`, and each of its parts is no
      wider than the empty state, so a word longer than the line breaks onto the next one and the
      page no longer scrolls sideways on a phone. A word that fits is kept whole, so an empty state
      in a holder sized by what it holds is drawn as narrow as before.
    - **A button after a section.** A `dk-button` right after a section or a `dk-sections` group in
      `dk-page` or `dk-band`, or a group in `dk-app-body`, is drawn as a block as wide as its words,
      so its step folds into the room under the section as a paragraph's does. It stood a flow step
      further down, 64 pixels at the usual text size where sections stand 48 apart, and it now
      stands as far below as they stand apart. A link hidden until focused there does the same once
      it has focus, and a full button keeps its width. The rule passes over one piece out of sight
      between. A bare button there that ends a content page now stands as far from the footer as a
      paragraph would, 80 pixels at the usual text size where it stood 112.
- **Controls.** What changes in the controls:
    - **`waitOf()`.** It is added. It takes an element and gives its `--dk-wait` in milliseconds, as
      its computed style holds it, and 0 for a value that is not one time, such as `none`, a bare
      `0` or none at all. A busy button reads its wait through it, from `--dk-wait` rather than
      from its own `transition-delay`. So a button given `attachBusy` with no `dk-button` class now
      waits for `--dk-wait` before its words, where it said them at once.
    - **A toast.** It reads what a frame of the page's own origin shows, across and down, from the
      frame document's client size or its visual viewport's, whichever is nearer the frame
      window's size. WebKit scales one of the two by the frame's zoom, the client size in earlier
      builds and the visual viewport in newer ones, and the toast read the visual viewport alone.
      In newer WebKit it counted a control low in a frame scaled down by zoom as out of sight and
      left it covered, and scrolled a control past the foot of a frame scaled up as if the frame
      showed it.
- **React.** `off` on a choice in `choices` or on `CheckboxField` writes `aria-disabled="true"` and
  sends the control a `click` that stops before React reads the box, so the box stays as it was and
  neither `onClick` nor `onChange` runs, controlled or not, for a click on the box or its words,
  Space or an arrow key onto a radio. The next press once it is on runs `onChange` once. TypeScript
  refuses `off` beside `disabled`, and beside `readOnly` on `CheckboxField`. No React `onClick` or
  `onChange` around the choice runs for the press, and nor does a `click` listener in the bubble
  phase on the control, an element around it or the document, as none runs for a disabled control.
  A React `onClickCapture` around the choice, and a listener that captures on the element React
  renders into or above it, still hear it. A click on the words first sends their label a `click`
  of its own, which bubbles as it does for a disabled choice, and the choice's own handlers for
  keys or a pointer still run. A choice marked `aria-disabled` by the page, with its own guards,
  works as before.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.25` tag and over this release
  with Rolldown 1.5.1, the bundler #1764 brought, gives every function of the controls together at
  23,522 bytes, up from 23,441, and `attachToast` alone at 4,393, up from 4,353, with no other
  function changed. 0.9.25 released those two at 23,514 and 4,357, measured by Rolldown 1.2.19,
  which gives most other functions a few bytes more and `Callout` alone 4 fewer. `components.css` is
  at 16,543, up from 16,397, and `tokens.css` at 2,727, up from 2,716. The limit on every function
  of the controls rose from 23,552 bytes to 23,808 for the toast's change, which measured 23,571
  under Rolldown 1.2.19. The same built files measure 23,522 under the newer Rolldown, a change in
  measuring with nothing changed in what ships. Every other limit stays, and the package packs to
  125,037 bytes, up from 123,815.
- **Docs.** The links pinned to a tag point at `design-kit-v0.9.26`. What the reference now
  says:
    - **A row that is off.** The markup of an off link row with no `href`, with `role="link"` and
      `tabindex="0"` and the reason in its detail, why the page takes its `href` away, the order in
      which it changes them so focus stays on the row, and how a page whose own script handles the
      press stops it in a `click` handler.
    - **A choice that is off.** The markup of a choice marked `aria-disabled="true"` with the reason
      in its gloss, the `click` handler that stops its press, which Space, a click on the words, a
      tap and the arrow keys on a radio all send, and that the page unchecks a checked choice as
      it turns it off, since unlike a disabled one it still goes with the form. In React a choice
      takes `off`, shown in the example, and which listeners still hear a press on it. The plain
      markup's `click` handler stays.
    - **A checkbox field.** A box a visitor can never change uses `disabled`, and a box a visitor
      cannot change for now is off, with `aria-disabled="true"` and its press stopped in a `click`
      handler, with the reason in the field's hint. In React it takes `off`, and its props table
      lists `off` and `disabled`.
    - **A list of options.** An off row's title is drawn lighter as well as muted.
    - **`ChoiceField` props.** A choice's `off`, which TypeScript refuses beside `disabled`.
    - **Keeping a part's room.** A room that keeps its copy while it waits and once the part comes,
      and when a page uses one. It asks for a copy written for the data most visitors have at the
      narrowest width, rather than the most the part can hold, with no live region in it, and for
      the part reached through one wrapper of the page's own, never by a query on the room, which
      finds the copy's button or status first.
    - **A group of sections.** It names the app's body beside a page and a band, with the heading
      levels its sections take there.
    - **A button after a section.** A bare `dk-button` right after a section or a group takes a
      line of its own at the section's step, with a row of buttons in a `dk-actions`, and on paper
      a button after a piece marked hidden in print there stands the flow's step further down than
      the section's step.
    - **A busy button.** `waitOf()` is named there and among the controls' exports.
    - **A part of the page that is loading.** Its example settles a load on the status line for the
      `--dk-wait` its loading line waits by, read with `waitOf()`, in place of 400.
    - **Tokens.** The table of tokens names `--dk-bar`, the tracks it is drawn on and the color of
      the amount across it.

## 0.9.26-rc.0

A link row, a checkbox and a radio marked `aria-disabled="true"` are drawn as off, as a button and a
button row already were, so a page can turn a choice off and keep focus on it with no rule of its
own. An off row's title is drawn at the normal weight. A `dk-room` marked `dk-room-keep-copy` keeps
its copy once the part comes, so the room stays as tall as the taller of the two and nothing below
it moves for a part no taller than its copy. A group of sections in an app's body stands apart from
what comes before and after it, as in a page. A script can read the wait `--dk-wait` sets for an
element with `waitOf()`, so a change it times to a busy button's or a loading line's wait follows a
page's own value. The token `--dk-bar` is a gray for the fill of a bar with its amount written
across it, and for a slider's empty track. No sheet draws with it, so it changes nothing until a
page names it. An empty state breaks a word longer than its line, such as a name, so it fits a
narrow screen. A `ChoiceField` choice and a `CheckboxField` take `off`, which keeps a choice in the
tab order while a press on it changes nothing, as `Button`'s `off` does. A button right after a
section or a group of sections stands the section's step below it. A toast in newer WebKit keeps a
control inside a frame scaled by zoom clear of itself, and no longer scrolls one that lies past what
the frame shows. A TypeScript page that extends `Choice` or omits from it, a page with a bare button
right after a section, and a page that writes `--dk-wait` as a `calc()` or times a busy button by
its own `transition-delay` read Upgrading. The class `dk-room-keep-copy`, the token `--dk-bar` and
the function `waitOf()` are added. No class, token or export is removed, and no token's value
changes. The theme script is unchanged, so `themeScriptHash` is the same.

- **Upgrading.** What a page may have to change in its own markup, rules or script:
    - **A choice's type.** `Choice` is now a union, since a choice takes `off` or `disabled` and
      never both. A page's `interface X extends Choice` no longer compiles, so write a type alias
      that intersects `Choice` in its place. `Omit<Choice, K>` does not distribute over the union,
      so it merges the two forms into one a choice no longer takes. Write an omit that distributes
      in its place, such as `T extends unknown ? Omit<T, K> : never`, since design-kit exports none.
    - **A button after a section.** A bare `dk-button` right after a section or a `dk-sections`
      group now takes a line of its own, so two bare buttons, or a button and words, no longer share
      one. Write a row of buttons in a `dk-actions`, as the reference does. A page's own
      `text-align: center` no longer centers a bare button there, since it is a block as wide as its
      words. Write a lone button inside a paragraph, as the reference does, and the centering
      reaches it within the paragraph's measure.
    - **A busy button's wait.** A `--dk-wait` written as a `calc()`, which the sheets resolve, gives
      no wait to a script or to a busy button's words, so write one time in `s` or `ms`. A page rule
      that sets a busy button's `transition-delay`, most often a `transition` shorthand, which
      resets the delay, no longer moves when its words are said.
- **Tokens.** What changes in `tokens.css` and what reads it:
    - **`--dk-wait`.** It takes one time in `s` or `ms`, and any other value gives no wait. Before,
      a busy `dk-button` waited for a `calc()` before its words as its look does, where now its
      words are said at once and its look still waits.
    - **`--dk-bar`.** It is added, `#8a8a8a` in the light theme and `#6b6b6b` in the dark, in
      `tokens.css` and `tokens.resolver.json`. It is the fill of a bar with its amount written
      across it, and a slider's empty track. On a track in `--dk-bg` or `--dk-surface` it stands 3
      to 1 and more, and an amount in `--dk-fg` reads at 4.5 to 1 and more on the fill and on the
      track, in both themes. It falls short on `--dk-line` and `--dk-highlight`, and in the dark
      theme on `--dk-raised` and a callout's ground, so a page that puts a bar there draws its track
      in `--dk-bg` or `--dk-surface`. The amount is written in `--dk-fg`, never `--dk-muted`, which
      does not read on the fill.
- **Sheets.** What changes in `base.css` and `components.css`:
    - **An off row and an off choice.** A link row marked `aria-disabled="true"` is drawn as an off
      button row is, in the muted color with the plain pointer and no underline under a pointer or
      a press, and in `GrayText` in forced colors. Before, it kept a live link's color and
      underline. The off link row the reference writes, with no `href`, `role="link"` and
      `tabindex="0"`, takes the plain pointer and the focus ring a live row has. A choice whose
      checkbox or radio is marked `aria-disabled="true"` is drawn as a disabled one is, its words in
      the muted color, unlit under a pointer, and in `GrayText` in forced colors, and an off card
      takes no edge under a pointer and is never drawn as chosen. Its box fades to half but for
      keyboard focus, so its ring stays whole, and draws its checked state in `--dk-muted` rather
      than the accent. A checkbox or a radio marked `aria-disabled="true"` takes the plain pointer,
      in a choice or bare, and so does the label around it. An off row's title, a link row's or a
      button row's, `disabled` or marked `aria-disabled`, is drawn at `--dk-weight-normal` from this
      release on, where it was at `--dk-weight-medium`, so in a list of options it differs from a
      live title in the accent by more than its hue. Live rows and choices, and disabled choices,
      draw as before.
    - **A room that keeps its copy.** The class `dk-room-keep-copy` is added. On a `dk-room`, it
      keeps the room drawn as before while a `.dk-loading` line or a `dk-waiting` status is in it.
      Once none is left, the room draws its copy and its part in one place, from the room's top, so
      it is as tall as the taller of the two and as wide as the wider, a table cell or a squeezed
      flex item around it included, and the part's words stay whole. A part taller than its copy
      moves what is below it by its extra height and no more. The part starts at the copy's top
      with its block margins taken. The room no longer clips the part, so a focus ring at its edge
      shows whole and a wide table in it scrolls inside the room, while the copy clips what it
      holds, so nothing in it widens the page. A marked room whose copy the page takes away, for a
      message in the part's place, is a plain box. The page writes the copy first and the part as
      one element, a `dk-stack` where it holds several pieces, and a single value in a `span`,
      since bare text as the part drops below the copy. A room with no mark draws as before.
    - **A group of sections in an app's body.** A `dk-sections` group in `dk-app-body` draws its
      steps as in `dk-page` and `dk-band`, by the same rules: `--dk-space-7` from the piece before
      it, or the flow's step under the heading that names it, and `--dk-space-7` to the next piece
      in sight after it, so a form after the group no longer reads as one more row of its last
      section. A group last in the body, or followed only by pieces out of sight, takes no step
      under it, and on paper none where only pieces hidden in print follow it. A section straight
      in the body keeps the flow's step.
    - **An empty state.** `dk-empty` takes `overflow-wrap: break-word`, and each of its parts is no
      wider than the empty state, so a word longer than the line breaks onto the next one and the
      page no longer scrolls sideways on a phone. A word that fits is kept whole, so an empty state
      in a holder sized by what it holds is drawn as narrow as before.
    - **A button after a section.** A `dk-button` right after a section or a `dk-sections` group in
      `dk-page` or `dk-band`, or a group in `dk-app-body`, is drawn as a block as wide as its words,
      so its step folds into the room under the section as a paragraph's does. It stood a flow step
      further down, 64 pixels at the usual text size where sections stand 48 apart, and it now
      stands as far below as they stand apart. A link hidden until focused there does the same once
      it has focus, and a full button keeps its width. The rule passes over one piece out of sight
      between. A bare button there that ends a content page now stands as far from the footer as a
      paragraph would, 80 pixels at the usual text size where it stood 112.
- **Controls.** What changes in the controls:
    - **`waitOf()`.** It is added. It takes an element and gives its `--dk-wait` in milliseconds, as
      its computed style holds it, and 0 for a value that is not one time, such as `none`, a bare
      `0` or none at all. A busy button reads its wait through it, from `--dk-wait` rather than
      from its own `transition-delay`. So a button given `attachBusy` with no `dk-button` class now
      waits for `--dk-wait` before its words, where it said them at once.
    - **A toast.** It reads what a frame of the page's own origin shows, across and down, from the
      frame document's client size or its visual viewport's, whichever is nearer the frame
      window's size. WebKit scales one of the two by the frame's zoom, the client size in earlier
      builds and the visual viewport in newer ones, and the toast read the visual viewport alone.
      In newer WebKit it counted a control low in a frame scaled down by zoom as out of sight and
      left it covered, and scrolled a control past the foot of a frame scaled up as if the frame
      showed it.
- **React.** `off` on a choice in `choices` or on `CheckboxField` writes `aria-disabled="true"` and
  sends the control a `click` that stops before React reads the box, so the box stays as it was and
  neither `onClick` nor `onChange` runs, controlled or not, for a click on the box or its words,
  Space or an arrow key onto a radio. The next press once it is on runs `onChange` once. TypeScript
  refuses `off` beside `disabled`, and beside `readOnly` on `CheckboxField`. No React `onClick` or
  `onChange` around the choice runs for the press, and nor does a `click` listener in the bubble
  phase on the control, an element around it or the document, as none runs for a disabled control.
  A React `onClickCapture` around the choice, and a listener that captures on the element React
  renders into or above it, still hear it. A click on the words first sends their label a `click`
  of its own, which bubbles as it does for a disabled choice, and the choice's own handlers for
  keys or a pointer still run. A choice marked `aria-disabled` by the page, with its own guards,
  works as before.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.25` tag and over this release
  with Rolldown 1.5.1, the bundler #1764 brought, gives every function of the controls together at
  23,522 bytes, up from 23,441, and `attachToast` alone at 4,393, up from 4,353, with no other
  function changed. 0.9.25 released those two at 23,514 and 4,357, measured by Rolldown 1.2.19,
  which gives most other functions a few bytes more and `Callout` alone 4 fewer. `components.css` is
  at 16,543, up from 16,397, and `tokens.css` at 2,727, up from 2,716. The limit on every function
  of the controls rose from 23,552 bytes to 23,808 for the toast's change, which measured 23,571
  under Rolldown 1.2.19. The same built files measure 23,522 under the newer Rolldown, a change in
  measuring with nothing changed in what ships. Every other limit stays, and the package packs to
  125,037 bytes, up from 123,815.
- **Docs.** The links pinned to a tag point at `design-kit-v0.9.26-rc.0`. What the reference now
  says:
    - **A row that is off.** The markup of an off link row with no `href`, with `role="link"` and
      `tabindex="0"` and the reason in its detail, why the page takes its `href` away, the order in
      which it changes them so focus stays on the row, and how a page whose own script handles the
      press stops it in a `click` handler.
    - **A choice that is off.** The markup of a choice marked `aria-disabled="true"` with the reason
      in its gloss, the `click` handler that stops its press, which Space, a click on the words, a
      tap and the arrow keys on a radio all send, and that the page unchecks a checked choice as
      it turns it off, since unlike a disabled one it still goes with the form. In React a choice
      takes `off`, shown in the example, and which listeners still hear a press on it. The plain
      markup's `click` handler stays.
    - **A checkbox field.** A box a visitor can never change uses `disabled`, and a box a visitor
      cannot change for now is off, with `aria-disabled="true"` and its press stopped in a `click`
      handler, with the reason in the field's hint. In React it takes `off`, and its props table
      lists `off` and `disabled`.
    - **A list of options.** An off row's title is drawn lighter as well as muted.
    - **`ChoiceField` props.** A choice's `off`, which TypeScript refuses beside `disabled`.
    - **Keeping a part's room.** A room that keeps its copy while it waits and once the part comes,
      and when a page uses one. It asks for a copy written for the data most visitors have at the
      narrowest width, rather than the most the part can hold, with no live region in it, and for
      the part reached through one wrapper of the page's own, never by a query on the room, which
      finds the copy's button or status first.
    - **A group of sections.** It names the app's body beside a page and a band, with the heading
      levels its sections take there.
    - **A button after a section.** A bare `dk-button` right after a section or a group takes a
      line of its own at the section's step, with a row of buttons in a `dk-actions`, and on paper
      a button after a piece marked hidden in print there stands the flow's step further down than
      the section's step.
    - **A busy button.** `waitOf()` is named there and among the controls' exports.
    - **A part of the page that is loading.** Its example settles a load on the status line for the
      `--dk-wait` its loading line waits by, read with `waitOf()`, in place of 400.
    - **Tokens.** The table of tokens names `--dk-bar`, the tracks it is drawn on and the color of
      the amount across it.

## 0.9.25

The code, styles and types of `0.9.25-rc.0`, so a page on that prerelease changes nothing.
size-limit holds the budgets `0.9.25-rc.0` held, and every figure is the one it gives.

For a page coming from 0.9.24, the release adds what follows. A part that keeps its room while it
loads can hold its copy and its loading line or waiting lines in a `dk-room`, which draws the line
over the copy. Nothing below the part moves as a line shows or as the part comes, while the copy is
the tallest of what the room holds. A page takes the room by wrapping its copy and its line or
statuses in one, so a page written as the 0.9.24 reference shows draws as before and has nothing to
change. The class `dk-room` is added. No class, token or export is removed, and no token's value
changes. The theme script is unchanged, so `themeScriptHash` is the same.

- **Sheets.** The class `dk-room` is added. It holds a part's `dk-room-copy`, a busy part's
  `.dk-loading` line or the `dk-waiting` statuses drawn with the first HTML, and then the part.
  Before, a copy and a loading line or waiting lines written side by side stood one after another in
  flow, so the part's place was as tall as all of them together, and what followed moved up when the
  part came. While a copy or a status is in a room, the room is as tall as the tallest of what it
  holds, and only the line, or the latest waiting line to show, is in sight. A waiting status in a
  room takes no room until its wait has passed. A room in a holder sized by what it holds, such as a
  table cell, is as wide as the copy at every stage, and the line wraps at that width. A line that
  wraps past the copy's lines, or a later waiting line taller than the copy, makes the room taller
  while it waits, and what is below it rises when the content comes. So a line takes words no
  longer than the copy, such as "Loading." beside a price. The page keeps the room and puts the part
  in it, in place of the copy and what stood in for it, in one change. The room is then a plain box,
  whose pieces stand the steps they would outside it, as the copy's do. In a room, `--dk-wait` goes
  on the status, not its line, and a page sets no `animation` on a status. A busy part or a waiting
  status written without a `dk-room` draws as before, and a page that wants the fix wraps its copy
  and its line or statuses in one.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.24` tag and over this release,
  gives `components.css` at 16,397 bytes, up from 16,236. The limit on it is raised from 16,384
  bytes to 16,640. Every other entry keeps its figure and its limit, and the package packs to
  123,815 bytes, up from 123,646.
- **Docs.** The links pinned to a tag point at `design-kit-v0.9.25`. What the reference now
  says:
    - **Keeping a part's room.** How a `dk-room` holds the copy and what stands in for the part,
      that a line takes words no longer than the copy, and that the room is left with no copy once
      the part comes.
    - **A part of the page that is loading.** An example of the line drawn over a copy in a room.
    - **A waiting line drawn with the first HTML.** An example of the statuses sharing one place in
      a room, with the rules for their later waits, in a part with no `aria-busy`.

## 0.9.25-rc.0

A part that keeps its room while it loads can hold its copy and its loading line or waiting lines in
a `dk-room`, which draws the line over the copy. Nothing below the part moves as a line shows or as
the part comes, while the copy is the tallest of what the room holds. A page takes the room by
wrapping its copy and its line or statuses in one, so a page written as the 0.9.24 reference shows
draws as before and has nothing to change. The class `dk-room` is added. No class, token or export
is removed, and no token's value changes. The theme script is unchanged, so
`themeScriptHash` is the same.

- **Sheets.** The class `dk-room` is added. It holds a part's `dk-room-copy`, a busy part's
  `.dk-loading` line or the `dk-waiting` statuses drawn with the first HTML, and then the part.
  Before, a copy and a loading line or waiting lines written side by side stood one after another in
  flow, so the part's place was as tall as all of them together, and what followed moved up when the
  part came. While a copy or a status is in a room, the room is as tall as the tallest of what it
  holds, and only the line, or the latest waiting line to show, is in sight. A waiting status in a
  room takes no room until its wait has passed. A room in a holder sized by what it holds, such as a
  table cell, is as wide as the copy at every stage, and the line wraps at that width. A line that
  wraps past the copy's lines, or a later waiting line taller than the copy, makes the room taller
  while it waits, and what is below it rises when the content comes. So a line takes words no
  longer than the copy, such as "Loading." beside a price. The page keeps the room and puts the part
  in it, in place of the copy and what stood in for it, in one change. The room is then a plain box,
  whose pieces stand the steps they would outside it, as the copy's do. In a room, `--dk-wait` goes
  on the status, not its line, and a page sets no `animation` on a status. A busy part or a waiting
  status written without a `dk-room` draws as before, and a page that wants the fix wraps its copy
  and its line or statuses in one.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.24` tag and over this release,
  gives `components.css` at 16,397 bytes, up from 16,236. The limit on it is raised from 16,384
  bytes to 16,640. Every other entry keeps its figure and its limit, and the package packs to
  123,826 bytes, up from 123,646.
- **Docs.** The links pinned to a tag point at `design-kit-v0.9.25-rc.0`. What the reference now
  says:
    - **Keeping a part's room.** How a `dk-room` holds the copy and what stands in for the part,
      that a line takes words no longer than the copy, and that the room is left with no copy once
      the part comes.
    - **A part of the page that is loading.** An example of the line drawn over a copy in a room.
    - **A waiting line drawn with the first HTML.** An example of the statuses sharing one place in
      a room, with the rules for their later waits, in a part with no `aria-busy`.

## 0.9.24

The code, styles and types of `0.9.24-rc.0`, so a page on that prerelease changes nothing.
size-limit holds the budgets `0.9.24-rc.0` held, and every figure is the one it gives.

For a page coming from 0.9.23, the release adds what follows. A refused form can list its errors in
a summary over its fields, which takes focus and links to each field. In Chrome and Edge a side
panel slides out by its edge and a sheet drops back as it closes, and in Safari and Firefox both
close at once, as before. A tab bar keeps every word of its labels whole and takes another row where
the words cannot share one. On a screen under 16rem wide the focus ring of a Back button in an app
bar is whole. On a page that reads right to left, a select's arrow stands clear of the option's
words, the skip link shows where the strip's links start and a toast's message stands as far from
its edge as it does left to right. A page whose own rules or script reach into a side panel, a sheet
or a tab bar, that sets its own root text size over a tab bar, or that reads right to left, reads
Upgrading. The class `dk-error-summary`, the component `ErrorSummary` and the types
`ErrorSummaryProps` and `SummaryError` are added. No class, token or export is removed, and no
token's value changes. The theme script is unchanged, so `themeScriptHash` is the same.

- **Upgrading.** What a page may have to change in its own rules or script:
    - **A side panel and a sheet.** For a `dk-dialog-side`, a `dk-dialog-side-end` or a
      `dk-dialog-sheet`:
        - In Chrome and Edge the dialog is in sight for a moment after its `close` event. A page
          that empties it there waits for its motion first, as the reference shows, or it leaves
          blank. A rule for what it holds written under `[open]` stops applying as it closes, so a
          page writes it without `[open]`.
        - A `transition` of the page's own takes the place of the opening and the closing, so one
          that changes something else, such as a color, turns both off. A page that wants them
          writes its rule for `[open]` alone, with `translate var(--dk-duration-medium)` in its
          list.
        - `animation: none` no longer stops the opening, and an `animation` of the page's own runs
          beside it rather than in its place. A page that wants no motion, or its own animation
          alone, sets `transition: none`, which stops the closing too.
        - `animationend` no longer fires on the dialog for its opening. A page that waits for the
          opening waits for the dialog's own motion once it has opened it, and goes on only where
          the dialog is still `open`. That is
          `await Promise.allSettled(dialog.getAnimations().map((motion) => motion.finished))`, which
          settles at once where nothing moves. A page does not wait for `transitionend` instead,
          since none fires where nothing moves, as in Safari and Firefox for a dialog the page's own
          script closes and opens again in one task.
        - A `translate` of the page's own on the dialog takes the place of the one that moves it, so
          it stands still as it opens and closes. A page places the dialog with a margin or a
          `transform`.
    - **A tab bar.** The tabs of a `dk-tabbar` are laid out by flex, not by a grid. A page whose own
      rules set columns on the bar's `ul` sets `display: grid` and `grid-auto-flow: column` there
      too, and `min-width: 0` on each `li`, or a long word widens its column rather than break as it
      did. One that moves an icon, or a label in an element of its own, with `align-items` on the
      link sets `align-self` on that instead. A label written straight in the link still follows
      `align-items`. A page with `dk-tabbar-page` that sets its root to about twice the usual text
      size keeps to four links, with shorter words for a phone 320 pixels wide, since five with long
      labels can take three rows, more than the page keeps room for.
    - **A page with `dir="rtl"`.** One that gave its `dk-select` the wide padding on the right, to
      keep the words off the arrow there, drops that rule, or a long option runs under the arrow,
      which now stands on the left. One that places the skip link with a `left` of its own adds
      `right: auto` to that rule, or the focused link stretches between the two sides. A
      `background-position` that put the arrow on the left, and a rule that moved the link to the
      right or gave a toast its wide padding on the right, still win and can go. A select turned
      back to left to right by the CSS `direction` property alone takes `dir="ltr"` instead, or the
      arrow stands on its first letters. A page turned by that property alone, with no `dir`, keeps
      its rules for a select and the skip link.
    - **A type.** `name` is required on `FieldFailure`, the failure `onInvalid` is handed. A
      TypeScript page that builds one itself, most likely in a test, adds it or stops compiling.
- **Sheets.** What changes in `components.css`:
    - **A side panel and a sheet.** Each opens and closes by one transition of `translate`, so one
      closed partway through opening turns back from where it stands. In Chrome and Edge the closing
      takes `--dk-duration-short`, the scrim fades with it, and focus, a click and a Tab go to the
      page from its start. One closed and opened again at once, or a moment later, stays in place or
      turns back there, where 0.9.23 moved it into place again in every browser, as Safari and
      Firefox still do. A visitor who asks for less motion sees both open and close at once. Firefox
      before 129 opens each with no motion.
    - **A tab bar.** A tab in a `dk-tabbar` is never narrower than its label's longest word, where
      0.9.23 broke the current tab's History before its last letter on a phone 320 pixels wide at
      twice the text size, and Standings among five tabs at the usual size. The tabs still share the
      bar evenly where their labels fit, and a word longer than the whole bar still breaks. Five
      long labels can take a second row at the usual text size. On a page with `dk-tabbar-page` the
      root's `scroll-padding-bottom` holds a bar of two rows, with the labels of one row on two
      lines, so what takes focus stops higher above a bar of one row than it did.
    - **An app bar.** Under 16rem wide, which a phone 320 pixels wide reaches at a little over 1.25
      times the text size in its browser's settings, a `dk-app-bar` that holds more than its title
      keeps the reach of a control's focus ring above its first row and between its rows. The edge
      of the screen no longer cuts the top of the ring off, and its foot no longer touches the
      title's letters. The bar is 8px taller with two rows and 12px with three, or 4px where it
      holds one row, where its rows come to less than its least height, or where its title is in an
      element of the page's own with nothing beside it. A bar whose `dk-app-title` stands alone in
      it, a bar in a picture and a wider screen draw as before.
    - **Right to left.** Three parts were placed by the left or the right alone, and now mirror on a
      page with `dir="rtl"`. The arrow of a `dk-select`, which covered the first letters of the
      option, stands on the left, where the room is kept for it. A focused `dk-skip`, which showed
      at the left, stands at `--dk-band-right`, clear of the safe area at that side. Both take their
      side from the `dir` on them or on anything above them, so a page turned by the CSS `direction`
      property alone draws them as before. A `dk-toast` keeps its wide padding before its message,
      by `dir` or by `direction`, where it was always on the left. A page that reads left to right,
      a select with `multiple` or a `size` and one in forced colors draw as before.
- **Controls.** `attachForm` fills an error summary, a danger callout with the class
  `dk-error-summary` that its `summary` option gives, from two fields in error up. Focus goes to the
  summary's heading, which counts the fields, on a refusal `attachForm` makes itself and on one the
  page calls, and the status line says nothing. A line brings its field's label, error and control
  into view, opens a closed `<details>` around the field, moves focus to the control and leaves the
  address alone. The summary stands inside its form, and a submit that passes, a reset and a
  takedown empty and hide it, whoever wrote what it held. A field with no id is listed with no link.
  With one field in error focus goes to the field, as before. Each failure `onInvalid` is handed has
  the field's `name`. The name a refusal says leaves out the words of a control inside the label,
  such as a select's options. A summary without the class works as it did in 0.9.23.
- **React.** `ErrorSummary` draws the summary from the second list `onInvalid` is handed, and takes
  a `title` and a `headingLevel`. `useFormRefusal` moves focus to it and follows its lines. The
  types `ErrorSummaryProps` and `SummaryError` are exported.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.23` tag and over this release,
  gives `components.css` at 16,236 bytes, up from 16,052, `attachForm` alone at 7,962, up from
  7,474, `attachStepper` alone at 4,971, up from 4,957, and every function of the controls together
  at 23,514, up from 23,077. The limit on that last set is raised from 23,296 bytes to 23,552. Every
  other entry keeps its figure and its limit, and the package packs to 123,646 bytes, up from
  121,352.
- **Docs.** The links pinned to a tag point at `design-kit-v0.9.24`. What the reference now says:
    - **An error summary.** A section of its own says when a form needs one, with an example in
      markup and one in React. It takes the place of the summary built by hand.
    - **A side panel and a sheet.** How each leaves, how a page that empties one waits for its
      motion, and what a page does that shows something new in one still open.
    - **A tab bar.** How the tabs share the bar, how tall a bar the page keeps room for, and when a
      page keeps to four links.
    - **Right to left.** A select's caret and the skip link take their side from `dir`, not from the
      CSS `direction` property.
    - **A table and a checkbox field.** A `dk-table-scroll` is as wide as what holds it. The
      reference said it held to the measure, which it does in an explainer's section and not on a
      content page. Every place where the label of a checkbox field is a thumb's target is named,
      the same as for a choice, where a page that ends in a tab bar and a dialog were left out.

## 0.9.24-rc.0

A refused form can list its errors in a summary over its fields, which takes focus and links to each
field. In Chrome and Edge a side panel slides out by its edge and a sheet drops back as it closes,
and in Safari and Firefox both close at once, as before. A tab bar keeps every word of its labels
whole and takes another row where the words cannot share one. On a screen under 16rem wide the focus
ring of a Back button in an app bar is whole. On a page that reads right to left, a select's arrow
stands clear of the option's words, the skip link shows where the strip's links start and a toast's
message stands as far from its edge as it does left to right. A page whose own rules or script reach
into a side panel, a sheet or a tab bar, that sets its own root text size over a tab bar, or that
reads right to left, reads Upgrading. The class `dk-error-summary`, the component `ErrorSummary` and
the types `ErrorSummaryProps` and `SummaryError` are added. No class, token or export is removed,
and no token's value changes. The theme script is unchanged, so `themeScriptHash` is the same.

- **Upgrading.** What a page may have to change in its own rules or script:
    - **A side panel and a sheet.** For a `dk-dialog-side`, a `dk-dialog-side-end` or a
      `dk-dialog-sheet`:
        - In Chrome and Edge the dialog is in sight for a moment after its `close` event. A page
          that empties it there waits for its motion first, as the reference shows, or it leaves
          blank. A rule for what it holds written under `[open]` stops applying as it closes, so a
          page writes it without `[open]`.
        - A `transition` of the page's own takes the place of the opening and the closing, so one
          that changes something else, such as a color, turns both off. A page that wants them
          writes its rule for `[open]` alone, with `translate var(--dk-duration-medium)` in its
          list.
        - `animation: none` no longer stops the opening, and an `animation` of the page's own runs
          beside it rather than in its place. A page that wants no motion, or its own animation
          alone, sets `transition: none`, which stops the closing too.
        - `animationend` no longer fires on the dialog for its opening. A page that waits for the
          opening waits for the dialog's own motion once it has opened it, and goes on only where
          the dialog is still `open`. That is
          `await Promise.allSettled(dialog.getAnimations().map((motion) => motion.finished))`, which
          settles at once where nothing moves. A page does not wait for `transitionend` instead,
          since none fires where nothing moves, as in Safari and Firefox for a dialog the page's own
          script closes and opens again in one task.
        - A `translate` of the page's own on the dialog takes the place of the one that moves it, so
          it stands still as it opens and closes. A page places the dialog with a margin or a
          `transform`.
    - **A tab bar.** The tabs of a `dk-tabbar` are laid out by flex, not by a grid. A page whose own
      rules set columns on the bar's `ul` sets `display: grid` and `grid-auto-flow: column` there
      too, and `min-width: 0` on each `li`, or a long word widens its column rather than break as it
      did. One that moves an icon, or a label in an element of its own, with `align-items` on the
      link sets `align-self` on that instead. A label written straight in the link still follows
      `align-items`. A page with `dk-tabbar-page` that sets its root to about twice the usual text
      size keeps to four links, with shorter words for a phone 320 pixels wide, since five with long
      labels can take three rows, more than the page keeps room for.
    - **A page with `dir="rtl"`.** One that gave its `dk-select` the wide padding on the right, to
      keep the words off the arrow there, drops that rule, or a long option runs under the arrow,
      which now stands on the left. One that places the skip link with a `left` of its own adds
      `right: auto` to that rule, or the focused link stretches between the two sides. A
      `background-position` that put the arrow on the left, and a rule that moved the link to the
      right or gave a toast its wide padding on the right, still win and can go. A select turned
      back to left to right by the CSS `direction` property alone takes `dir="ltr"` instead, or the
      arrow stands on its first letters. A page turned by that property alone, with no `dir`, keeps
      its rules for a select and the skip link.
    - **A type.** `name` is required on `FieldFailure`, the failure `onInvalid` is handed. A
      TypeScript page that builds one itself, most likely in a test, adds it or stops compiling.
- **Sheets.** What changes in `components.css`:
    - **A side panel and a sheet.** Each opens and closes by one transition of `translate`, so one
      closed partway through opening turns back from where it stands. In Chrome and Edge the closing
      takes `--dk-duration-short`, the scrim fades with it, and focus, a click and a Tab go to the
      page from its start. One closed and opened again at once, or a moment later, stays in place or
      turns back there, where 0.9.23 moved it into place again in every browser, as Safari and
      Firefox still do. A visitor who asks for less motion sees both open and close at once. Firefox
      before 129 opens each with no motion.
    - **A tab bar.** A tab in a `dk-tabbar` is never narrower than its label's longest word, where
      0.9.23 broke the current tab's History before its last letter on a phone 320 pixels wide at
      twice the text size, and Standings among five tabs at the usual size. The tabs still share the
      bar evenly where their labels fit, and a word longer than the whole bar still breaks. Five
      long labels can take a second row at the usual text size. On a page with `dk-tabbar-page` the
      root's `scroll-padding-bottom` holds a bar of two rows, with the labels of one row on two
      lines, so what takes focus stops higher above a bar of one row than it did.
    - **An app bar.** Under 16rem wide, which a phone 320 pixels wide reaches at a little over 1.25
      times the text size in its browser's settings, a `dk-app-bar` that holds more than its title
      keeps the reach of a control's focus ring above its first row and between its rows. The edge
      of the screen no longer cuts the top of the ring off, and its foot no longer touches the
      title's letters. The bar is 8px taller with two rows and 12px with three, or 4px where it
      holds one row, where its rows come to less than its least height, or where its title is in an
      element of the page's own with nothing beside it. A bar whose `dk-app-title` stands alone in
      it, a bar in a picture and a wider screen draw as before.
    - **Right to left.** Three parts were placed by the left or the right alone, and now mirror on a
      page with `dir="rtl"`. The arrow of a `dk-select`, which covered the first letters of the
      option, stands on the left, where the room is kept for it. A focused `dk-skip`, which showed
      at the left, stands at `--dk-band-right`, clear of the safe area at that side. Both take their
      side from the `dir` on them or on anything above them, so a page turned by the CSS `direction`
      property alone draws them as before. A `dk-toast` keeps its wide padding before its message,
      by `dir` or by `direction`, where it was always on the left. A page that reads left to right,
      a select with `multiple` or a `size` and one in forced colors draw as before.
- **Controls.** `attachForm` fills an error summary, a danger callout with the class
  `dk-error-summary` that its `summary` option gives, from two fields in error up. Focus goes to the
  summary's heading, which counts the fields, on a refusal `attachForm` makes itself and on one the
  page calls, and the status line says nothing. A line brings its field's label, error and control
  into view, opens a closed `<details>` around the field, moves focus to the control and leaves the
  address alone. The summary stands inside its form, and a submit that passes, a reset and a
  takedown empty and hide it, whoever wrote what it held. A field with no id is listed with no link.
  With one field in error focus goes to the field, as before. Each failure `onInvalid` is handed has
  the field's `name`. The name a refusal says leaves out the words of a control inside the label,
  such as a select's options. A summary without the class works as it did in 0.9.23.
- **React.** `ErrorSummary` draws the summary from the second list `onInvalid` is handed, and takes
  a `title` and a `headingLevel`. `useFormRefusal` moves focus to it and follows its lines. The
  types `ErrorSummaryProps` and `SummaryError` are exported.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.23` tag and over this release,
  gives `components.css` at 16,236 bytes, up from 16,052, `attachForm` alone at 7,962, up from
  7,474, `attachStepper` alone at 4,971, up from 4,957, and every function of the controls together
  at 23,514, up from 23,077. The limit on that last set is raised from 23,296 bytes to 23,552. Every
  other entry keeps its figure and its limit, and the package packs to 123,655 bytes, up from
  121,352.
- **Docs.** The links pinned to a tag point at `design-kit-v0.9.24-rc.0`. What the reference now
  says:
    - **An error summary.** A section of its own says when a form needs one, with an example in
      markup and one in React. It takes the place of the summary built by hand.
    - **A side panel and a sheet.** How each leaves, how a page that empties one waits for its
      motion, and what a page does that shows something new in one still open.
    - **A tab bar.** How the tabs share the bar, how tall a bar the page keeps room for, and when a
      page keeps to four links.
    - **Right to left.** A select's caret and the skip link take their side from `dir`, not from the
      CSS `direction` property.
    - **A table and a checkbox field.** A `dk-table-scroll` is as wide as what holds it. The
      reference said it held to the measure, which it does in an explainer's section and not on a
      content page. Every place where the label of a checkbox field is a thumb's target is named,
      the same as for a choice, where a page that ends in a tab bar and a dialog were left out.

## 0.9.23

The code, styles and types of `0.9.23-rc.0`, so a page on that prerelease changes nothing.
size-limit holds the budgets `0.9.23-rc.0` held, and every figure is the one it gives.

For a page coming from 0.9.22, the release adds what follows. A refused form focuses and counts the
fields that belong to it, wherever they stand on the page. An app bar moves its action to a row of
its own before it breaks a word of the title, and what a side panel holds no longer ends on the line
above its actions. A hero's drawing fits the screen where the hero is one column, and an inline
drawing in a hero or a subject follows the system's light or dark setting in a contrast theme. The
longest sections of the reference open with what a piece is, an example and its options. A page that
follows the 0.9.22 reference changes nothing, and Upgrading names one thing to check. No class,
token or export is added or removed, and no token's value changes. The theme script is unchanged, so
`themeScriptHash` is the same.

- **Upgrading.** A page whose own rules keep a `dk-app-title` on one line and cut it with an
  ellipsis sets `flex-basis: 0` on the title too, inside `@media (width >= 16rem)`, or the action
  moves under it. On a narrower screen the title already has a row of its own.
- **Sheets.** What changes in `components.css`:
    - **An app bar.** The action in a `dk-app-bar` takes a row of its own under the title where the
      title's longest word would not fit beside it, where the page sets a large text size on its
      root too. A second row adds its own height and `--dk-space-2` between the two, so the focus
      ring of a control on the first row is whole. A bar of one row grows by up to 8px where what it
      holds comes within 8px of the bar's least height or passes it. A bar in a picture, or with its
      title in an element of the page's own, draws as before.
    - **A side panel.** On a screen at least 30rem tall, where the actions of a `dk-dialog-side` or
      a `dk-dialog-side-end` draw a line above them, they take a margin of `--dk-space-5`, so the
      panel's last line or callout ends as far above the line as the actions start below it. A
      shorter screen and every other dialog look as before.
    - **A hero's drawing.** Under 48rem, which a wide screen reaches at a large text size, an inline
      `svg` with a `viewBox` in a `dk-band-hero` or in its `figure` is no taller than three quarters
      of the screen. It narrows to suit and starts where the words do. One that names a `width` or
      `height` keeps the column's full width, and one that a page's rule gives a `width` keeps that
      width, each with the drawing centered in it. On a phone held upright only a tall drawing
      changes.
    - **A drawing in a contrast theme.** An inline `svg` with a `viewBox` in a `dk-band-hero`, in
      its `figure` or in a `dk-subject` takes its tokens' light or dark values from the system and
      not from the saved theme. A shape in `currentColor` draws as before.
- **Controls.** A refusal from `attachForm` takes the fields tied to the form from outside with the
  `form` attribute together with those inside it, in the page's order, for focus and for the count
  it says. It passes over a field or a set inside the form that is tied to another, which the other
  form's refusal takes. The `aria-invalid="false"` marks go by the same rule, from the time the form
  is attached until it is taken down, so a field tied to a form that is not attached is no longer
  marked. A refusal the page calls for an attached part of a form still looks only in that part.
- **React.** `useFormRefusal` refuses and marks the same fields.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.22` tag and over this release,
  gives `components.css` at 16,052 bytes, up from 15,909, `attachForm` alone at 7,474, up from
  7,364, and every function of the controls together at 23,077, up from 22,971. The limit on that
  last set is raised from 23,040 bytes to 23,296. Every other entry keeps its figure and its limit,
  and the package packs to 121,352 bytes, up from 120,948.
- **Docs.** The longest sections of the reference open with what a piece is, an example and its
  options or props, and end with what a page meets less often, under a heading named for the piece,
  such as Edge cases of a dialog. Every heading of 0.9.22 keeps its anchor. The links pinned to a
  tag point at `design-kit-v0.9.23`.
    - **A refused form.** The options of `attachForm` and `useFormRefusal` and the words for the
      common failures have tables. A summary takes focus on a refusal the page calls, as
      `useFormRefusal` does for it, and where `attachForm` draws the errors itself focus goes to the
      first field in error. The form draws on an attached stepper where the page shows its own error
      there or refuses the value with `setCustomValidity` and the stepper finds nothing else wrong
      with it. `errorWords` takes a function of the control for a failure as well as words.
    - **A dialog, a side panel and a corner Close.** The options of `attachDialog` have a table.
      `returnTo` is used where what opened a dialog takes no focus, hidden or disabled as well as
      gone, and what had focus as the dialog opened is tried after it. An answer takes `autofocus`
      where something that takes focus comes before it. A side panel's foot has its edge on a short
      panel too, on a screen at least 30rem tall. An Escape on a panel's button that is off closes
      an open panel around that button. How TalkBack with Chrome on Android reads a dialog as it
      opens is in the accessibility notes alone.
    - **A toast and a callout.** The props of `Toast` and `Callout` stand near the top, and what
      `attachToast` takes and returns comes right after its examples. A message leaves focus where
      it is, except that one with no action moves focus from the action it replaces to the toast's
      Close, which comes after the action in the Tab order. As a toast leaves, focus can go back to
      what had it the last time a message came with focus outside the toast. A toast takes a row of
      its own above the dock where the body is short of room or is not the frame's own child, and on
      a short screen. The room under the body's last line is a margin, not padding. A toast under a
      dialog is dimmed by its scrim, and a screen reader cannot reach it.
    - **Buttons and choice fields.** Buttons, a busy button, a row of page numbers and choice fields
      each have an example in React, and the options of `attachBusy` have a table. Only the page
      ends a busy button's wait, by taking `data-busy` away, with an `aria-disabled` it wrote
      itself, or by setting `busy` to false. A button's least width is its least height, but a text
      button has none unless it is small or quiet, and a tall button in a `dk-app-dock-inline` row
      takes the target's, and one in a button grid its column's. `ChoiceField` writes the `role` of
      its fieldset itself. The error describes each checkbox of a set too, a dialog in an app gives
      a choice the larger target, and cards stand in as many columns as their width has room for.
    - **Moving focus after a change.** The section opens with which case calls for it, shows
      `useFocusAfterDraw` and `focusOnArrival` in examples that say what each needs on the page,
      such as a heading's `tabindex`, and has tables for the options of `moveFocus`,
      `focusOnArrival` and `keepFocus`. The last request asked wins within one `useFocusAfterDraw`,
      and between two components the first to land does. `keepFocus` reads its target and fallbacks
      as focus lands, goes on to the app frame's body as well as the main content, sees a disabled
      `<fieldset>` around the control, and can move focus on from where its last landing still
      stands in. `activeOf` follows focus into an open shadow root alone, the key of
      `useArrivalFocus` can be `null` or `undefined`, and a change, a drop, Back and Forward are
      named among what focus on arrival listens for. A page that asks after a wait passes `from`,
      and one that hides a control by a class calls `moveFocus` without it.
    - **The page chrome.** The parts come in the order a page draws them, and the skip link, the
      strip and the footer each have their example and props together. The footer has a second line
      only where the demo has a privacy notice, and no link to the portfolio. `toolsWaiting` keeps
      the room of `toolsRoom` where a page gives one, and one row otherwise. Without script
      `PortfolioStrip` draws a line in that room's place, which a page that writes the markup writes
      itself, and a copy of the switches in the room takes both classes there. On a phone held on
      its side a site's header, a content page and a band clear the phone's edges too, as the strip
      and the footer do. That NVDA is untested with a pinned site header and with a page's contents
      is in the accessibility notes alone.
    - **A hero, a subject and an app bar.** The hero says how tall a drawing stands, and that a page
      makes one smaller with `max-width`. A hero and a subject say how a drawing's colors follow a
      contrast theme, and what a color of the page's own needs to follow it. The app frame says when
      the bar's action takes a row of its own.

## 0.9.23-rc.0

A refused form focuses and counts the fields that belong to it, wherever they stand on the page. An
app bar moves its action to a row of its own before it breaks a word of the title, and what a side
panel holds no longer ends on the line above its actions. A hero's drawing fits the screen where the
hero is one column, and an inline drawing in a hero or a subject follows the system's light or dark
setting in a contrast theme. The longest sections of the reference open with what a piece is, an
example and its options. A page that follows the 0.9.22 reference changes nothing, and Upgrading
names one thing to check. No class, token or export is added or removed, and no token's value
changes. The theme script is unchanged, so `themeScriptHash` is the same.

- **Upgrading.** A page whose own rules keep a `dk-app-title` on one line and cut it with an
  ellipsis sets `flex-basis: 0` on the title too, inside `@media (width >= 16rem)`, or the action
  moves under it. On a narrower screen the title already has a row of its own.
- **Sheets.** What changes in `components.css`:
    - **An app bar.** The action in a `dk-app-bar` takes a row of its own under the title where the
      title's longest word would not fit beside it, where the page sets a large text size on its
      root too. A second row adds its own height and `--dk-space-2` between the two, so the focus
      ring of a control on the first row is whole. A bar of one row grows by up to 8px where what it
      holds comes within 8px of the bar's least height or passes it. A bar in a picture, or with its
      title in an element of the page's own, draws as before.
    - **A side panel.** On a screen at least 30rem tall, where the actions of a `dk-dialog-side` or
      a `dk-dialog-side-end` draw a line above them, they take a margin of `--dk-space-5`, so the
      panel's last line or callout ends as far above the line as the actions start below it. A
      shorter screen and every other dialog look as before.
    - **A hero's drawing.** Under 48rem, which a wide screen reaches at a large text size, an inline
      `svg` with a `viewBox` in a `dk-band-hero` or in its `figure` is no taller than three quarters
      of the screen. It narrows to suit and starts where the words do. One that names a `width` or
      `height` keeps the column's full width, and one that a page's rule gives a `width` keeps that
      width, each with the drawing centered in it. On a phone held upright only a tall drawing
      changes.
    - **A drawing in a contrast theme.** An inline `svg` with a `viewBox` in a `dk-band-hero`, in
      its `figure` or in a `dk-subject` takes its tokens' light or dark values from the system and
      not from the saved theme. A shape in `currentColor` draws as before.
- **Controls.** A refusal from `attachForm` takes the fields tied to the form from outside with the
  `form` attribute together with those inside it, in the page's order, for focus and for the count
  it says. It passes over a field or a set inside the form that is tied to another, which the other
  form's refusal takes. The `aria-invalid="false"` marks go by the same rule, from the time the form
  is attached until it is taken down, so a field tied to a form that is not attached is no longer
  marked. A refusal the page calls for an attached part of a form still looks only in that part.
- **React.** `useFormRefusal` refuses and marks the same fields.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.22` tag and over this release,
  gives `components.css` at 16,052 bytes, up from 15,909, `attachForm` alone at 7,474, up from
  7,364, and every function of the controls together at 23,077, up from 22,971. The limit on that
  last set is raised from 23,040 bytes to 23,296. Every other entry keeps its figure and its limit,
  and the package packs to 121,364 bytes, up from 120,948.
- **Docs.** The longest sections of the reference open with what a piece is, an example and its
  options or props, and end with what a page meets less often, under a heading named for the piece,
  such as Edge cases of a dialog. Every heading of 0.9.22 keeps its anchor. The links pinned to a
  tag point at `design-kit-v0.9.23-rc.0`.
    - **A refused form.** The options of `attachForm` and `useFormRefusal` and the words for the
      common failures have tables. A summary takes focus on a refusal the page calls, as
      `useFormRefusal` does for it, and where `attachForm` draws the errors itself focus goes to the
      first field in error. The form draws on an attached stepper where the page shows its own error
      there or refuses the value with `setCustomValidity` and the stepper finds nothing else wrong
      with it. `errorWords` takes a function of the control for a failure as well as words.
    - **A dialog, a side panel and a corner Close.** The options of `attachDialog` have a table.
      `returnTo` is used where what opened a dialog takes no focus, hidden or disabled as well as
      gone, and what had focus as the dialog opened is tried after it. An answer takes `autofocus`
      where something that takes focus comes before it. A side panel's foot has its edge on a short
      panel too, on a screen at least 30rem tall. An Escape on a panel's button that is off closes
      an open panel around that button. How TalkBack with Chrome on Android reads a dialog as it
      opens is in the accessibility notes alone.
    - **A toast and a callout.** The props of `Toast` and `Callout` stand near the top, and what
      `attachToast` takes and returns comes right after its examples. A message leaves focus where
      it is, except that one with no action moves focus from the action it replaces to the toast's
      Close, which comes after the action in the Tab order. As a toast leaves, focus can go back to
      what had it the last time a message came with focus outside the toast. A toast takes a row of
      its own above the dock where the body is short of room or is not the frame's own child, and on
      a short screen. The room under the body's last line is a margin, not padding. A toast under a
      dialog is dimmed by its scrim, and a screen reader cannot reach it.
    - **Buttons and choice fields.** Buttons, a busy button, a row of page numbers and choice fields
      each have an example in React, and the options of `attachBusy` have a table. Only the page
      ends a busy button's wait, by taking `data-busy` away, with an `aria-disabled` it wrote
      itself, or by setting `busy` to false. A button's least width is its least height, but a text
      button has none unless it is small or quiet, and a tall button in a `dk-app-dock-inline` row
      takes the target's, and one in a button grid its column's. `ChoiceField` writes the `role` of
      its fieldset itself. The error describes each checkbox of a set too, a dialog in an app gives
      a choice the larger target, and cards stand in as many columns as their width has room for.
    - **Moving focus after a change.** The section opens with which case calls for it, shows
      `useFocusAfterDraw` and `focusOnArrival` in examples that say what each needs on the page,
      such as a heading's `tabindex`, and has tables for the options of `moveFocus`,
      `focusOnArrival` and `keepFocus`. The last request asked wins within one `useFocusAfterDraw`,
      and between two components the first to land does. `keepFocus` reads its target and fallbacks
      as focus lands, goes on to the app frame's body as well as the main content, sees a disabled
      `<fieldset>` around the control, and can move focus on from where its last landing still
      stands in. `activeOf` follows focus into an open shadow root alone, the key of
      `useArrivalFocus` can be `null` or `undefined`, and a change, a drop, Back and Forward are
      named among what focus on arrival listens for. A page that asks after a wait passes `from`,
      and one that hides a control by a class calls `moveFocus` without it.
    - **The page chrome.** The parts come in the order a page draws them, and the skip link, the
      strip and the footer each have their example and props together. The footer has a second line
      only where the demo has a privacy notice, and no link to the portfolio. `toolsWaiting` keeps
      the room of `toolsRoom` where a page gives one, and one row otherwise. Without script
      `PortfolioStrip` draws a line in that room's place, which a page that writes the markup writes
      itself, and a copy of the switches in the room takes both classes there. On a phone held on
      its side a site's header, a content page and a band clear the phone's edges too, as the strip
      and the footer do. That NVDA is untested with a pinned site header and with a page's contents
      is in the accessibility notes alone.
    - **A hero, a subject and an app bar.** The hero says how tall a drawing stands, and that a page
      makes one smaller with `max-width`. A hero and a subject say how a drawing's colors follow a
      contrast theme, and what a color of the page's own needs to follow it. The app frame says when
      the bar's action takes a row of its own.

## 0.9.22

The code, styles and types of `0.9.22-rc.0`, so a page on that prerelease changes nothing.
size-limit holds the budgets `0.9.22-rc.0` held, and every figure is the one it gives.

For a page coming from 0.9.21, the release adds what follows. A demo's footer can hold the theme
switch, and a switch marked `data-waits` keeps its room until it is attached, so nothing on the page
moves as it shows. The switch draws its focus ring whole at any ring a page sets. A page that
follows the 0.9.21 reference changes nothing. The API adds two React props, `tools` on `DemoFooter`
and `waits` on `ThemeSwitch`. No class, token or export is added or removed, and no token's value
changes. The theme script is unchanged, so `themeScriptHash` is the same.

- **Sheets.** A theme switch marked `data-waits` keeps its room out of sight while it waits hidden,
  on a screen where script runs, as a copy button does. One without the mark takes no room until it
  shows, as before. Each choice of the switch keeps the ring's room above and below its word, so the
  ring is whole where a page sets a wider `--dk-ring-offset` or `--dk-ring-width`, and where a
  visitor widens the text spacing. The row grows only where the ring needs more than it had. On a
  wide screen that is about a pixel at an offset of 3 pixels, and about 4 pixels at design-kit's own
  ring under WCAG's text spacing.
- **Controls.** `attachThemeSwitch` clears `data-waits`, so a switch taken down leaves no gap.
- **React.** `DemoFooter` takes `tools` and draws it last, on a row of its own, for a demo's theme
  switch. `ThemeSwitch` takes `waits`, which writes the mark.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.21` tag and over this release,
  gives `base.css` at 1,495 bytes, up from 1,482, `components.css` at 15,909, up from 15,904, and
  every function of the controls together at 22,971, up from 22,968. Every other entry keeps its
  figure, and the package packs to 120,948 bytes, up from 120,762. No limit is raised.
- **Docs.** The reference shows a demo's footer that holds the switch, in HTML and in React, and
  says where a page marks a switch and where it does not. The links pinned to a tag point at
  `design-kit-v0.9.22`.

## 0.9.22-rc.0

A demo's footer can hold the theme switch, and a switch marked `data-waits` keeps its room until it
is attached, so nothing on the page moves as it shows. The switch draws its focus ring whole at any
ring a page sets. A page that follows the 0.9.21 reference changes nothing. The API adds two React
props, `tools` on `DemoFooter` and `waits` on `ThemeSwitch`. No class, token or export is added or
removed, and no token's value changes. The theme script is unchanged too, so
`themeScriptHash` is the same.

- **Sheets.** A theme switch marked `data-waits` keeps its room out of sight while it waits hidden,
  on a screen where script runs, as a copy button does. One without the mark takes no room until it
  shows, as before. Each choice of the switch keeps the ring's room above and below its word, so the
  ring is whole where a page sets a wider `--dk-ring-offset` or `--dk-ring-width`, and where a
  visitor widens the text spacing. The row grows only where the ring needs more than it had. On a
  wide screen that is about a pixel at an offset of 3 pixels, and about 4 pixels at design-kit's own
  ring under WCAG's text spacing.
- **Controls.** `attachThemeSwitch` clears `data-waits`, so a switch taken down leaves no gap.
- **React.** `DemoFooter` takes `tools` and draws it last, on a row of its own, for a demo's theme
  switch. `ThemeSwitch` takes `waits`, which writes the mark.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.21` tag and over this release,
  gives `base.css` at 1,495 bytes, up from 1,482, `components.css` at 15,909, up from 15,904, and
  every function of the controls together at 22,971, up from 22,968. Every other entry keeps its
  figure, and the package packs to 120,960 bytes, up from 120,762. No limit is raised.
- **Docs.** The reference shows a demo's footer that holds the switch, in HTML and in React, and
  says where a page marks a switch and where it does not. The links pinned to a tag point at
  `design-kit-v0.9.22-rc.0`.

## 0.9.21

The code, styles and types of `0.9.21-rc.0`, so a page on that prerelease changes nothing.
size-limit holds the budgets `0.9.21-rc.0` held, and every figure is the one it gives.

For a page coming from 0.9.20, the release adds what follows. A long page answers sooner in Safari
as a tab is chosen, a dialog opens or closes, or focus moves. `base.css` and `components.css` are
smaller, and a copy button can speak on the status line a page shares, through the function React's
`useStatus` returns. Three properties and one callback have names that match their neighbors, and
each older name still works. A page that follows the 0.9.20 reference changes no markup, and
Upgrading names five things to check. The API adds the new names, the copy button's `say` and the
type `CopySayOptions`. No class, token or export is removed since 0.9.20, and no token's value
changes. The theme script is unchanged, so `themeScriptHash` is the same.

- **Upgrading.** Five things may ask for a change:
    - A `dk-steps` list straight in a page, a band or a stack, or in a section of a page, a band or
      a `dk-sections` group, is narrower where its column is wider than `--dk-measure`, 34rem until
      a page sets it. A page that sets its steps side by side, or holds a picture, a table or a code
      block in a step, may want the width it had, and sets `--dk-measure` on the list, to a length
      or to `none` for the column's width. A field, a `dk-lead` and the prose of a `dk-stack` in a
      step take that value too, so prefer a length, and set `--dk-measure` back to `34rem`, or the
      page's own, on the `li` of a step that holds one. An explainer's steps draw as they did.
    - A page that has `dk-hidden-until-focus` on a wrapper moves it to the link itself. On a wrapper
      the link inside still shows on focus, but the wrapper now counts as out of sight while it
      does, so a piece after it can stand a step nearer. A breadcrumb's item that carries the class
      draws as it did.
    - A test, a script or a build that looks in the text of `base.css` or `components.css` for a
      whole selector, or for a value with a comma or parentheses, looks for it without the spaces
      the two no longer hold, or reads the sheet with a CSS parser. A selector for a first or last
      piece, or one that passes over a piece out of sight, has also changed, in `tokens.css` too.
    - A page that takes one of the new property names renames every use of it together, since the
      new name set on the root wins over the older one set nearer a piece. A page that keeps the
      older names changes nothing.
    - A page in TypeScript that writes a `signal` in what it hands `useRoving` no longer compiles,
      and leaves it out, since it did nothing there. A type a page builds from the options
      `useFormRefusal` takes finds `invalid` optional there, beside `onInvalid`, and one built from
      the options `attachCopyButton` takes finds `status` optional, beside `say`. Each is now a
      union, so an `interface` can no longer extend it, and a `type` with `&` can. `CopyOptions` is
      as it was.
- **Tokens.** `dk-widget` resets `--dk-badge-color`, `--dk-hero-picture-size` and
  `--dk-subject-picture-size` beside the older names, so no name of either kind reaches a widget
  from its host page.
- **Sheets.** After a change, a browser no longer tries every element of the page against the rules
  that find a container's first or last piece or space a corner Close. A move of focus no longer
  sets off most of the rules that pass over a piece out of sight. On a page of about 2,000 elements
  in WebKit, on a desktop, an arrow key in the tabs takes 23 ms, down from 204, and a move of focus
  5 ms, down from 84. On an iPad Pro, in Chrome, which runs on WebKit there, a page of that length
  answers an arrow key in the tabs in 27 ms, down from 414 ms, and opens a dialog in 26 ms, down
  from 166 ms. In Chrome on a Pixel 10 Pro the arrow key takes 16 ms, down from 38 ms, and the
  dialog about what it did. In `base.css` and `components.css` a selector ships with no space beside
  a comma or a combinator, a value with none beside a comma, and neither with one just inside its
  parentheses. `tokens.css` keeps its spaces. `--dk-badge-color` sets the color of a badge's text in
  place of `--dk-badge-text`, `--dk-hero-picture-size` the size of a hero's picture in place of
  `--dk-band-hero-picture`, and `--dk-subject-picture-size` the width of a subject's picture in
  place of `--dk-subject-picture`. Each older name is read where the new one is unset. `dk-steps`
  holds to `--dk-measure` wherever the prose beside it does.
- **Controls.** `attachCopyButton` takes `say` in place of `status`, as `attachBusy` and
  `attachProgress` do, and says the same words through it. The new type `CopySayOptions` names those
  options. `attachForm` takes `onInvalid` in place of `invalid`, and calls `onInvalid` alone where a
  page gives both.
- **React.** A screen under `StatusProvider` needs no second status line for its copy buttons, since
  each can speak through a `useStatus` call of its own. `useFormRefusal` takes `onInvalid` in place
  of `invalid`, as `attachForm` does. It asks for one of the two in its types, and a submit that
  fails with neither says `onInvalid` is missing. `useRoving` takes no `signal` in its types, since
  it makes one of its own.
- **Package.** `tokens.css`, `base.css`, `components.css` and `controls.js` stay side by side in
  `dist`, so a page with no build tool can link them by path. Before 1.0.0, a change to that is
  listed under Upgrading. Import no other file by its path. size-limit, run over a build at the
  `design-kit-v0.9.20` tag and over this release, gives `components.css` at 15,904 bytes, down from
  16,100, and `base.css` at 1,482, down from 1,505, with `tokens.css` as it was at 2,716. Every
  function of the controls together comes to 22,968, up from 22,931, and the package packs to
  120,762 bytes, down from 131,517. No limit is raised. The description on npm now says that some of
  the behavior, not all of it, has a React hook.
- **Docs.** The README and the reference take a developer to code that works as it is copied:
    - **The README** takes a page with no build tool, a new Vite page and a new React app each to a
      first page that works. It shows a whole page with a theme switch and no build tool, and says
      what to do about that page's inline scripts under a strict policy, to clear the sheet a new
      Vite project comes with, which can hold the page on the system's theme, how sheets loaded in
      the wrong order look, and which pieces have a hook in React.
    - **The examples** in the reference have the imports they need, and each block of React is a
      whole component. A dialog, a toast, a row of tabs, a copy button and a table are shown
      attached, in React and in plain JavaScript. The dialog's clear its `returnValue` as they open
      it, since one closed by a tap on its scrim, or by Escape in Safari and Firefox, keeps the
      answer before it. The side panel's Clear clears its choices, the toast's Undo puts back what
      was saved, and the tabs choose on a click as well as by the keys. The refused form draws its
      errors, the stepper that waits for a save is attached, and a load says the newest choice's
      result.
    - **Attaching and taking down.** The reference says to attach a piece once its markup is on the
      page and what the error looks like otherwise, that `CopyButton` and `ThemeSwitch` stay hidden
      until each is attached, and how a React effect takes a piece down. A table gives what each
      attach function takes and returns. A copy button is shown on a provider's line, with why each
      takes a `useStatus` call of its own.
    - **Props and options.** The props tables gain what they left out on `Button`, `Callout` and
      `CheckboxField`, and `StatusLine`, `CopyStatus` and `StatusProvider` have tables of their own.
      `attachRoving`'s `orientation` and `current` are written up, and so is `say` on a busy button,
      a form and progress. The new property names and `onInvalid` are shown, with each older name
      given as still working.
    - **The stepper's section** opens with what a stepper is, an example, the props of
      `StepperField`, a table of the options of `attachStepper` and how it is attached. What a page
      meets less often is under Edge cases of a stepper, and every heading keeps its anchor.
    - **What was wrong or unsaid.** A page reads the theme saved at its own origin, where the
      reference said only a page on the portfolio's origin reads one. Safari keeps the role of a
      list in a `nav`, so a breadcrumb's is not lost. The label of a button, a pill and a tab breaks
      a long word on a page without `base.css`, and such a page sets `box-sizing: border-box`
      itself, or a plain pill or a link drawn as a button or a pill runs past its place by its
      padding and its edge.
    - **Steps and the sheets' source.** The reference shows a step whose title holds a `dk-badge`,
      for one a person approves, and says how to give a list of steps more width. It shows a
      selector as it now ships. The README and the reference say what `:--out-of-sight` stands for
      in the source of `tokens.css` and `components.css`, and that a rule copied from there needs
      the list put in.
    - **In an editor,** the comment on each name the scripts export is a few sentences and a link to
      its section of the reference, where the long ones ran to hundreds of words and some names had
      none.
    - The links pinned to a tag point at `design-kit-v0.9.21`.

## 0.9.21-rc.0

A long page answers sooner in Safari as a tab is chosen, a dialog opens or closes, or focus moves.
`base.css` and `components.css` are smaller, and a copy button can speak on the status line a page
shares, through the function React's `useStatus` returns. Three properties and one callback have
names that match their neighbors, and each older name still works. A page that follows the 0.9.20
reference changes no markup, and Upgrading names five things to check. The API adds the new names,
the copy button's `say` and the type `CopySayOptions`. No class, token or export is removed since
0.9.20, and no token's value changes. The theme script is unchanged, so
`themeScriptHash` is the same.

- **Upgrading.** Five things may ask for a change:
    - A `dk-steps` list straight in a page, a band or a stack, or in a section of a page, a band or
      a `dk-sections` group, is narrower where its column is wider than `--dk-measure`, 34rem until
      a page sets it. A page that sets its steps side by side, or holds a picture, a table or a code
      block in a step, may want the width it had, and sets `--dk-measure` on the list, to a length
      or to `none` for the column's width. A field, a `dk-lead` and the prose of a `dk-stack` in a
      step take that value too, so prefer a length, and set `--dk-measure` back to `34rem`, or the
      page's own, on the `li` of a step that holds one. An explainer's steps draw as they did.
    - A page that has `dk-hidden-until-focus` on a wrapper moves it to the link itself. On a wrapper
      the link inside still shows on focus, but the wrapper now counts as out of sight while it
      does, so a piece after it can stand a step nearer. A breadcrumb's item that carries the class
      draws as it did.
    - A test, a script or a build that looks in the text of `base.css` or `components.css` for a
      whole selector, or for a value with a comma or parentheses, looks for it without the spaces
      the two no longer hold, or reads the sheet with a CSS parser. A selector for a first or last
      piece, or one that passes over a piece out of sight, has also changed, in `tokens.css` too.
    - A page that takes one of the new property names renames every use of it together, since the
      new name set on the root wins over the older one set nearer a piece. A page that keeps the
      older names changes nothing.
    - A page in TypeScript that writes a `signal` in what it hands `useRoving` no longer compiles,
      and leaves it out, since it did nothing there. A type a page builds from the options
      `useFormRefusal` takes finds `invalid` optional there, beside `onInvalid`, and one built from
      the options `attachCopyButton` takes finds `status` optional, beside `say`. Each is now a
      union, so an `interface` can no longer extend it, and a `type` with `&` can. `CopyOptions` is
      as it was.
- **Tokens.** `dk-widget` resets `--dk-badge-color`, `--dk-hero-picture-size` and
  `--dk-subject-picture-size` beside the older names, so no name of either kind reaches a widget
  from its host page.
- **Sheets.** After a change, a browser no longer tries every element of the page against the rules
  that find a container's first or last piece or space a corner Close. A move of focus no longer
  sets off most of the rules that pass over a piece out of sight. On a page of about 2,000 elements
  in WebKit, on a desktop, an arrow key in the tabs takes 23 ms, down from 204, and a move of focus
  5 ms, down from 84. In `base.css` and `components.css` a selector ships with no space beside a
  comma or a combinator, a value with none beside a comma, and neither with one just inside its
  parentheses. `tokens.css` keeps its spaces. `--dk-badge-color` sets the color of a badge's text in
  place of `--dk-badge-text`, `--dk-hero-picture-size` the size of a hero's picture in place of
  `--dk-band-hero-picture`, and `--dk-subject-picture-size` the width of a subject's picture in
  place of `--dk-subject-picture`. Each older name is read where the new one is unset. `dk-steps`
  holds to `--dk-measure` wherever the prose beside it does.
- **Controls.** `attachCopyButton` takes `say` in place of `status`, as `attachBusy` and
  `attachProgress` do, and says the same words through it. The new type `CopySayOptions` names those
  options. `attachForm` takes `onInvalid` in place of `invalid`, and calls `onInvalid` alone where a
  page gives both.
- **React.** A screen under `StatusProvider` needs no second status line for its copy buttons, since
  each can speak through a `useStatus` call of its own. `useFormRefusal` takes `onInvalid` in place
  of `invalid`, as `attachForm` does. It asks for one of the two in its types, and a submit that
  fails with neither says `onInvalid` is missing. `useRoving` takes no `signal` in its types, since
  it makes one of its own.
- **Package.** `tokens.css`, `base.css`, `components.css` and `controls.js` stay side by side in
  `dist`, so a page with no build tool can link them by path. Before 1.0.0, a change to that is
  listed under Upgrading. Import no other file by its path. size-limit, run over a build at the
  `design-kit-v0.9.20` tag and over this release, gives `components.css` at 15,904 bytes, down from
  16,100, and `base.css` at 1,482, down from 1,505, with `tokens.css` as it was at 2,716. Every
  function of the controls together comes to 22,968, up from 22,931, and the package packs to
  120,773 bytes, down from 131,517. No limit is raised. The description on npm now says that some of
  the behavior, not all of it, has a React hook.
- **Docs.** The README and the reference take a developer to code that works as it is copied:
    - **The README** takes a page with no build tool, a new Vite page and a new React app each to a
      first page that works. It shows a whole page with a theme switch and no build tool, and says
      what to do about that page's inline scripts under a strict policy, to clear the sheet a new
      Vite project comes with, which can hold the page on the system's theme, how sheets loaded in
      the wrong order look, and which pieces have a hook in React.
    - **The examples** in the reference have the imports they need, and each block of React is a
      whole component. A dialog, a toast, a row of tabs, a copy button and a table are shown
      attached, in React and in plain JavaScript. The dialog's clear its `returnValue` as they open
      it, since one closed by a tap on its scrim, or by Escape in Safari and Firefox, keeps the
      answer before it. The side panel's Clear clears its choices, the toast's Undo puts back what
      was saved, and the tabs choose on a click as well as by the keys. The refused form draws its
      errors, the stepper that waits for a save is attached, and a load says the newest choice's
      result.
    - **Attaching and taking down.** The reference says to attach a piece once its markup is on the
      page and what the error looks like otherwise, that `CopyButton` and `ThemeSwitch` stay hidden
      until each is attached, and how a React effect takes a piece down. A table gives what each
      attach function takes and returns. A copy button is shown on a provider's line, with why each
      takes a `useStatus` call of its own.
    - **Props and options.** The props tables gain what they left out on `Button`, `Callout` and
      `CheckboxField`, and `StatusLine`, `CopyStatus` and `StatusProvider` have tables of their own.
      `attachRoving`'s `orientation` and `current` are written up, and so is `say` on a busy button,
      a form and progress. The new property names and `onInvalid` are shown, with each older name
      given as still working.
    - **The stepper's section** opens with what a stepper is, an example, the props of
      `StepperField`, a table of the options of `attachStepper` and how it is attached. What a page
      meets less often is under Edge cases of a stepper, and every heading keeps its anchor.
    - **What was wrong or unsaid.** A page reads the theme saved at its own origin, where the
      reference said only a page on the portfolio's origin reads one. Safari keeps the role of a
      list in a `nav`, so a breadcrumb's is not lost. The label of a button, a pill and a tab breaks
      a long word on a page without `base.css`, and such a page sets `box-sizing: border-box`
      itself, or a plain pill or a link drawn as a button or a pill runs past its place by its
      padding and its edge.
    - **Steps and the sheets' source.** The reference shows a step whose title holds a `dk-badge`,
      for one a person approves, and says how to give a list of steps more width. It shows a
      selector as it now ships. The README and the reference say what `:--out-of-sight` stands for
      in the source of `tokens.css` and `components.css`, and that a rule copied from there needs
      the list put in.
    - **In an editor,** the comment on each name the scripts export is a few sentences and a link to
      its section of the reference, where the long ones ran to hundreds of words and some names had
      none.
    - The links pinned to a tag point at `design-kit-v0.9.21-rc.0`.

## 0.9.20

The code, styles and types of `0.9.20-rc.0`, so a page on that prerelease changes nothing. No public
token, property or class is added or renamed since 0.9.19, and no entry's exports change. The theme
script is unchanged since 0.9.19, so `themeScriptHash` is the same. size-limit holds the budgets
`0.9.20-rc.0` held, and every figure is the one it gives.

For a page coming from 0.9.19, the release adds what follows. On a narrow phone at a large text
size, a page's headings give way to the screen's width with their levels' order kept, and no title
gets smaller as the text grows. A page's sides stop at 16 pixels, so its lines are wider there. No
page has to change its markup, and Upgrading names four cases that may ask for a change in a page's
own CSS.

- **Upgrading.** A page at design-kit's own sizes, with a root text size of 16 pixels or less,
  changes nothing, and at the usual text size draws as it did. A page may see its layout differ with
  nothing to do, since its column is wider at a large text size: what stood on two rows can fit one,
  and a `dk-subject` stands its picture beside its facts on a slightly narrower screen. What may ask
  for a change:
    - A page that uses `--dk-space-4` to line its own column up with the header, as the reference's
      `dk-padded` example did, or to pull a piece out to the screen's edge, writes
      `padding-inline: var(--dk-space-4-held)` or
      `margin-inline: calc(-1 * var(--dk-space-4-held))`, or the two no longer meet at a large text
      size.
    - A page whose own layer comes before `dk`, as in `@layer page, dk`, and sizes an `h2` or an
      `h3` there, by its tag, a class or a reset, now gets design-kit's size. It names its layer
      after `dk`, as `@layer dk, page`, or sizes them outside a layer.
    - A page whose `--dk-space-4` is over 16 pixels, set by the page or by a root size over 16
      pixels, has its sides narrow to 16 at the usual text size. One that wants wider sides sets
      both on `:root, .dk-look`:
      `--dk-band-left: calc(max(var(--dk-safe-left), var(--dk-column-inset)) + 1.5rem)`, and the
      same for `--dk-band-right` with `--dk-safe-right`.
    - A page that sets `--dk-band-heading-size`, `--dk-text-heading` or `--dk-text-title` above 36
      pixels draws a band's heading at up to 41.1 on a screen 320 pixels wide and a section's at up
      to 39.7, where both stopped at 36. One that wants the smaller band heading sets
      `--dk-band-heading-size: min(3rem, (100vw - 2rem) / 8)`, its own size in place of 3rem.
- **Tokens.** `--dk-band-left` and `--dk-band-right` end in `--dk-space-4-held` where they ended in
  `--dk-space-4`, so a page's sides stay at 16 pixels as the text grows. At 320 pixels wide and
  twice the text size a line has 288 pixels where it had 256.
- **Sheets.** A page's headings larger than its body text stop at a share of the screen's width, a
  little sooner for each level down, and never under the body's size. A bare `h1`, an app's title
  and a dialog's title keep their own size. At 320 pixels wide and twice the text size a title draws
  at 42.7 pixels where it drew at 37.9, a band's heading at 41.1 and a section's at 39.7, both from
  32, an `h2` with no class at 41.1 from 48, and a `dk-panel-title` at 38.4 from 40. `base.css` now
  sizes an `h2` and an `h3` with no class, at the 1.5em and 1.17em browsers draw them. A page's
  contents hold their links' side padding at 12 pixels, so a link's focus ring stays on the screen
  at a large text size.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.19` tag and over this release,
  gives `base.css` at 1,505 bytes, up from 1,438, `components.css` at 16,100, up from 16,069, and
  `tokens.css` at 2,716, up from 2,713. Every other figure is the one 0.9.19 gives, and no limit
  moved.
- **Docs.** The reference adds [a heading on a narrow
  phone](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.20/packages/design-kit/REFERENCE.md#a-heading-on-a-narrow-phone),
  with what each heading does there, a page's own title size among them, and how a page writes the
  same limit in a rule of its own. The links pinned to a tag point at `design-kit-v0.9.20`.

## 0.9.20-rc.0

On a narrow phone at a large text size, a page's headings give way to the screen's width with their
levels' order kept, and no title gets smaller as the text grows. A page's sides stop at 16 pixels,
so its lines are wider there. No page has to change its markup, and Upgrading names four cases that
may ask for a change in a page's own CSS. No public token, property or class is added or renamed
since 0.9.19, and no entry's exports change. The theme script is unchanged, so
`themeScriptHash` is the same.

- **Upgrading.** A page at design-kit's own sizes, with a root text size of 16 pixels or less,
  changes nothing, and at the usual text size draws as it did. A page may see its layout differ with
  nothing to do, since its column is wider at a large text size: what stood on two rows can fit one,
  and a `dk-subject` stands its picture beside its facts on a slightly narrower screen. What may ask
  for a change:
    - A page that uses `--dk-space-4` to line its own column up with the header, as the reference's
      `dk-padded` example did, or to pull a piece out to the screen's edge, writes
      `padding-inline: var(--dk-space-4-held)` or
      `margin-inline: calc(-1 * var(--dk-space-4-held))`, or the two no longer meet at a large text
      size.
    - A page whose own layer comes before `dk`, as in `@layer page, dk`, and sizes an `h2` or an
      `h3` there, by its tag, a class or a reset, now gets design-kit's size. It names its layer
      after `dk`, as `@layer dk, page`, or sizes them outside a layer.
    - A page whose `--dk-space-4` is over 16 pixels, set by the page or by a root size over 16
      pixels, has its sides narrow to 16 at the usual text size. One that wants wider sides sets
      both on `:root, .dk-look`:
      `--dk-band-left: calc(max(var(--dk-safe-left), var(--dk-column-inset)) + 1.5rem)`, and the
      same for `--dk-band-right` with `--dk-safe-right`.
    - A page that sets `--dk-band-heading-size`, `--dk-text-heading` or `--dk-text-title` above 36
      pixels draws a band's heading at up to 41.1 on a screen 320 pixels wide and a section's at up
      to 39.7, where both stopped at 36. One that wants the smaller band heading sets
      `--dk-band-heading-size: min(3rem, (100vw - 2rem) / 8)`, its own size in place of 3rem.
- **Tokens.** `--dk-band-left` and `--dk-band-right` end in `--dk-space-4-held` where they ended in
  `--dk-space-4`, so a page's sides stay at 16 pixels as the text grows. At 320 pixels wide and
  twice the text size a line has 288 pixels where it had 256.
- **Sheets.** A page's headings larger than its body text stop at a share of the screen's width, a
  little sooner for each level down, and never under the body's size. A bare `h1`, an app's title
  and a dialog's title keep their own size. At 320 pixels wide and twice the text size a title draws
  at 42.7 pixels where it drew at 37.9, a band's heading at 41.1 and a section's at 39.7, both from
  32, an `h2` with no class at 41.1 from 48, and a `dk-panel-title` at 38.4 from 40. `base.css` now
  sizes an `h2` and an `h3` with no class, at the 1.5em and 1.17em browsers draw them. A page's
  contents hold their links' side padding at 12 pixels, so a link's focus ring stays on the screen
  at a large text size.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.19` tag and over this release,
  gives `base.css` at 1,505 bytes, up from 1,438, `components.css` at 16,100, up from 16,069, and
  `tokens.css` at 2,716, up from 2,713. Every other figure is the one 0.9.19 gives, and no limit
  moved.
- **Docs.** The reference adds [a heading on a narrow
  phone](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.20-rc.0/packages/design-kit/REFERENCE.md#a-heading-on-a-narrow-phone),
  with what each heading does there, a page's own title size among them, and how a page writes the
  same limit in a rule of its own. The links pinned to a tag point at `design-kit-v0.9.20-rc.0`.

## 0.9.19

The code, styles and types of `0.9.19-rc.0`, so a page on that prerelease changes nothing. No public
token or property is added or renamed since 0.9.18. The theme script is unchanged since 0.9.18, so
`themeScriptHash` is the same. size-limit holds the budgets `0.9.19-rc.0` held, and every figure is
the one it gives.

For a page coming from 0.9.18, the release adds what follows. A page of many elements is styled
sooner as it is first drawn. The sheets ship compact and the modules without their comments, so a
page with no build step downloads less. A site with many pages can put them behind a button on a
phone. A live callout that arrives with its words takes its full room at once, so a control below it
stays where focus put it. A field with a button in a row of fields keeps the button beside its
control. A row or a tile with a long figure stays inside what holds it at twice the text size on a
phone. A drawing written as SVG in a hero is as wide as a picture in its place. The first press of a
stepper's button lands after a wrong value is typed. A page that follows the 0.9.18 reference
changes no markup, and Upgrading names five things to check. The public API adds one class,
`dk-site-header-fold`, and no entry's exports change.

- **Upgrading.** Five things may ask for a change. The first is a live `Callout` that arrives with
  its words, which are painted a tenth of a second before they go into the live region. A test that
  waits for them by their text finds the painted copy, which goes, so it looks in the live region,
  as `await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Not loaded.'))`, and
  does so before it presses a control in the actions. One that finds a waiting callout by
  `data-empty`, or expects its detail and actions to be out of the page, checks that its live region
  is empty instead. The detail and the actions are `inert` until the words go in, so `autoFocus` or
  a page's own `focus()` on a control there is refused as the callout mounts. A page that moves
  focus there drops it, or draws the callout without `live`. A component in the title or the message
  mounts twice. The second is an `svg` with a `viewBox` written straight in a `dk-band-hero`, or
  straight in its `figure`, which now fills its cell. One meant to be smaller takes a width from a
  rule of the page's own, or the `dk-icon` class where it is an icon. One whose `width` and `height`
  have another shape than its `viewBox` takes the `viewBox`'s proportions or leaves both off. The
  third is a test, a script or a build that looks for a whole selector in the text of `base.css` or
  `components.css`. It looks for the new form, where `:where(.a, .b > .c)` ships as
  `:where(.a), :where(.b) > :where(.c)`, or reads the sheet with a CSS parser. A search for a class
  name, a property or a value finds what it did. The fourth is a page that holds a sheet to an
  integrity hash, which takes the new hash. The fifth is a page whose own `input` or `change`
  listener reads what a stepper shows. On a press the buttons' `aria-disabled` now changes after
  that listener runs, and the error for a typed value waits for a press on the stepper to end. The
  listener reads the field instead, its `value` against its `min`, `max` and `step` for a button
  that is off, and its `validity` for the error. Both are right as it runs, unless the page puts the
  value back after it. Nothing else asks for a change, and the markup the 0.9.18 reference shows
  still draws and works. A page may see these differ with nothing to do. In a `dk-fields` row, the
  button of a text field, a value or a select sits beside its control where it sat under it, but for
  a select too wide for its button. That field can take a line of its own, and it or a field beside
  it can be narrower. A date, a month, a week or a time with a button draws as it did, so a page
  gives one a line of its own, outside the row. At a large text size on a phone, a row's figure
  moves under its words in a list of any kind, and the row's sign stands on the line of its words. A
  stepper shows the error for a typed value as a press on its buttons, its hint or its label ends,
  and not while the press is down.
- **Sheets.** The build writes each selector of `base.css` and `components.css` in a form browsers
  match faster, with every rule matching and weighing what it did. On a page of search results in
  Chromium, with the processor slowed 4 times as Lighthouse slows a phone, the results draw in 59 ms
  where they took 99. Styling a page that holds every example the reference shows six times over
  takes 105 ms in Safari on an iPad Pro where it took 339. All three sheets ship with no indentation
  or blank lines and a line for each rule, at the same paths. On a screen under 40rem,
  `dk-site-header-fold` beside `dk-site-header` puts the pages in a list under a button, which takes
  a header with its tools and 6 pages from 221 pixels tall to 61 at 390 wide. In any site header, a
  list left open as a phone turns keeps its ground on a page with no script. In a `dk-fields` row, a
  field with a button beside a text, value or select control takes at least 16.5rem, or the whole
  row where that is less. On a screen narrower than 18 times the visitor's text size, a
  `dk-row-figure` stands on a full line under the row's words and its `dk-row-sign`, in tiles in
  columns, a row with a picture and a table too. An `svg` with a `viewBox`, straight in a
  `dk-band-hero` or in a `figure` there, is as wide as an `img` in its place and is never cropped.
  The detail or the actions of a live callout with no title or message stand where they do without
  `live`.
- **Controls.** `attachStepper` draws no error while a press is down anywhere in the page, so the
  button stays under the pointer and the press lands. A press the page takes says its new value
  alone, and one that is dragged off a button, or is on the hint or the label, has the error drawn
  and said once as it ends. A press the page puts back is judged by the number the field holds as
  the press's events end, and the page's reason is heard where the field was past its limit. The
  `./controls` entry exports its functions in groups that gzip packs smaller, which changes no name
  and no behavior.
- **React.** A live `Callout` mounted on the client with its words, or given `live` with new ones,
  draws at its full size at once, where it was a pixel high for 100 ms and then pushed down what was
  below it. Its live region still takes the words after those 100 ms, so a screen reader reads them
  as before.
- **Package.** Each module ships without its comments, with names as written, and the types keep
  their docs. `controls.js` and the modules it loads come to 48,312 bytes gzipped with no bundler,
  where they came to 113,162, and the package packs to about 131 KB, where 0.9.18 packed about 207.
  size-limit, run over a build at the `design-kit-v0.9.18` tag and over this release, gives
  `components.css` at 16,069 bytes, down from 18,470, `tokens.css` at 2,713, down from 3,053, and
  `base.css` at 1,438, down from 1,505. Every function of the controls is at 22,931 bytes, down from
  23,024, `attachForm` alone at 7,348, down from 7,350, and `Callout` alone at 1,106, up from 1,046.
  Every other figure is the one 0.9.18 gives. The limit of `components.css` falls from 19 KB to 16
  KB, as record 13 gives, and no other limit moved.
- **Docs.** The reference adds [a site header that
  folds](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.19/packages/design-kit/REFERENCE.md#a-site-header-that-folds)
  and [a field with a button in a
  row](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.19/packages/design-kit/REFERENCE.md#a-field-with-a-button-in-a-row),
  and [a
  hero](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.19/packages/design-kit/REFERENCE.md#a-hero)
  shows one with a drawing. The accessibility statement names the hand checks made on `0.9.19-rc.0`.
  The links pinned to a tag point at `design-kit-v0.9.19`. Record 13 gives the figures as 0.9.19
  released them. The entry for `0.9.19-rc.0` gives each change in full.

## 0.9.19-rc.0

A page of many elements is styled sooner as it is first drawn, since a browser passes over more of
the rules the page does not use. The three sheets ship compact and the modules without their
comments, so a page that loads them with no build step downloads less and the package is smaller to
install. A site with many pages can put them behind a button on a phone, in place of lines of links.
A live callout that arrives with its words takes its full room at once, so a control below it stays
where focus put it. A field with a button in a row of fields keeps the button beside its control. A
row or a tile with a long figure stays inside what holds it at twice the text size on a phone, in a
table too, and a drawing written as SVG in a hero is as wide as a picture in its place. The first
press of a stepper's button lands after a wrong value is typed, and the page's reason for putting a
press back is heard where the field was past its limit. A page that follows the 0.9.18 reference
changes no markup, and Upgrading names five things to check. The public API adds one class,
`dk-site-header-fold`. No public token or property is added or renamed since 0.9.18, and no entry's
exports change. The theme script is unchanged, so `themeScriptHash` is the same.

- **Upgrading.** Five things may ask for a change. The first is a live `Callout` that arrives with
  its words. A test that waits for the words by their text now finds the painted copy at once, which
  goes a tenth of a second later, so it waits for the words in the live region, as
  `await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Not loaded.'))`. A test
  that finds a waiting callout by `data-empty`, or expects its detail and actions to be out of the
  page, checks that its live region is empty instead. `autoFocus` on a control in the `detail` or
  the `actions` no longer takes focus, since the control is `inert` until the words go into the live
  region. A page's own `focus()` on such a control as it mounts, as from a ref, is refused too, so
  it waits until the control is no longer `inert`. A test that presses a control in the actions
  waits for the words in the live region first. The reference says never to move focus to a live
  callout, so a page that does drops `autoFocus`, or draws the callout without `live`. A component
  in the title or the message mounts twice, once as the words are painted and once as they go in.
  The second is an `svg` with a `viewBox` written straight in a `dk-band-hero`, or straight in its
  `figure`, which now fills its cell where its `width` and `height` attributes used to size it. One
  meant to be smaller takes a width from a rule of the page's own, which wins, or the `dk-icon`
  class where it is an icon. One that names a `width` and `height` of another shape than its
  `viewBox` shows empty bands, so give it the `viewBox`'s proportions or leave both off. The third
  is a test, a script or a build that looks for a whole selector in the text of `base.css` or
  `components.css`. It looks for the new form, or reads the sheet with a CSS parser. A search for a
  class name, a property or a value finds what it did. The fourth is a page that holds a sheet to an
  integrity hash, which takes the new hash with the new version. The fifth is a page whose own
  `input` or `change` listener reads what a stepper shows. On a press the buttons' `aria-disabled`
  now changes after those listeners, and the error for a typed value waits for a press on the
  stepper to end. The listener reads the field instead, its `value` against its `min`, `max` and
  `step` for a button that is off, and its `validity` for the error. Both are right as the listener
  runs, unless the page puts the value back after it. Nothing else asks for a change, and the markup
  the 0.9.18 reference shows still draws and works. A page may see these differ with nothing to do.
  In a `dk-fields` row, the button of a text field, a value or a select sits beside its control
  where it sat under it, but for a select too wide for its button, whose button still sits under it.
  Where the row has no room for that beside another field, as on a phone, the field takes a line of
  its own. A plain field and one with a button share a line from a row 27.5rem wide, 2 with a button
  from 34rem, and 3 fields, one with a button, from 38.5rem, more than the measure. A plain field
  beside a short one with a button is narrower, 264 pixels where it was 400 in a page 1280 pixels
  wide. The control of a field with a button, and no `dk-field-short`, is narrower beside a long
  label, since the button took a line of its own before. A short select whose page sets a longer
  measure, or `none`, can be narrower too, and cut its option. A field whose own
  `--dk-field-measure` is under its least width, with no `dk-field-short`, grows to that where it
  has a button. A date, a month, a week or a time with a button draws as it did, so its button can
  still move under it, and a page gives one a line of its own, outside the row. At a large text size
  on a phone, a row's figure moves under its words in a list of any kind, where a row with a picture
  or a `dk-row-actions` and tiles in columns kept it beside them, and the row's sign stands on the
  line of its words where it stood after the figure. On a stepper, the error for a typed value shows
  as a press on its buttons, its hint or its label ends, and not while the press is down, and a
  press the page puts back no longer says the same number written another way, as "9" for "09".
- **Sheets.** The build writes each selector of `base.css` and `components.css` in a form browsers
  match faster: `:where(.a, .b > .c)` ships as `:where(.a), :where(.b) > :where(.c)`. Every rule
  matches what it did, weighs what it did and keeps its place. On a page of search results in
  Chromium, with the processor slowed 4 times as Lighthouse slows a phone, the results draw in 59 ms
  where they took 99. The gain comes once, as a page of many elements is styled, and not on each
  press or key. WebKit gains less, and Firefox shows no difference to measure. A selector copied
  from a browser's tools now reads differently from the source, so search the source for its class
  names. All three sheets ship with no indentation or blank lines and a line for each rule, at the
  same paths and with their rules in the order of the source. That saves nothing for a site whose
  build minifies its CSS, and its sheets grow a little with the other changes in this release. On a
  screen under 40rem, `dk-site-header-fold` beside `dk-site-header` shows the button the nav starts
  with in place of the pages, which open in a list under it. A header without the class shows the
  button only under 20rem, as before. With the class, a header with its tools and 6 pages falls from
  221 pixels to 61 at 390 wide, and to 117 at 320. The class needs the button, `popover` on the list
  and the tools written before the nav, as the reference writes them. In any site header, a list
  left open as a phone turns, on a page with no script, keeps its ground until it closes, where it
  drew see-through over the page. In a `dk-fields` row, a field with a button beside a text, value
  or select control takes at least 16.5rem, or the whole row where that is less. The control starts
  from 8rem, and the button from 6rem, wrapping its words beside it, so a label that changes moves
  no field sideways. A word longer than the button breaks inside it, with a `dk-button-label` or
  without. These lengths are counted in steps of `--dk-space-8`, so they follow a widget that sets
  its steps again. With `dk-field-short` the control holds to 8rem, or to the measure the page sets
  on the field. A select that is not short is never narrower than its widest option where the field
  has the room. A row of fields with no button draws as it did. On a screen narrower than 18 times
  the visitor's text size, a `dk-row` with a `dk-row-figure` sets its words and its `dk-row-sign` on
  one line and the figure on a full line under them, in a list of any kind, in tiles in columns and
  in a row with a picture. The signs line up down the list, with that of a row that has no figure
  too. A tile with a figure such as "$1,240.00" no longer reaches past its panel or scrolls the page
  sideways, under the wider text spacing WCAG asks a page to allow as well. Whatever follows the
  figure, such as a button or a `dk-row-actions`, takes a line under it. A figure breaks only at a
  space there, and an amount wider than its line, as "$12,400.00" can be in a tile in a panel at 320
  pixels, runs past the line's end. In a table, the column grows to hold the figure and whatever is
  written after it, a form, a link, a select or a `dk-stepper` included. A popover sized by such a
  row is narrower on that screen, since the figure stands under the words. Words in a
  `dk-visually-hidden` between a row's parts take no room, so the page does not scroll sideways, and
  a dialog written in a row stays inside the screen. At the usual text size from 320 pixels up a row
  draws as it did. An `svg` with a `viewBox`, straight in a `dk-band-hero` or straight in a `figure`
  there, is as wide as an `img` in its place, whatever `width` it names, and is never cropped. In
  Safari, one with no `width` straight in the hero drew wider than its column from 48rem and pushed
  the page sideways, and in every browser one in a `figure` left a few pixels of empty room over its
  caption. An icon deeper in the hero keeps its own size, and so does an `svg` with no `viewBox`, a
  `dk-site-mark` and a `dk-visually-hidden` one. The detail or the actions of a live callout with no
  title or message stand where its padding puts them, as they do without `live`. They stood a gap
  lower, since the callout's empty live region took a row of its own, and the region keeps its box
  and its place for a screen reader.
- **Controls.** The first press of a stepper's button lands after a wrong value is typed. The error
  for a value past the limit, a required value cleared or letters typed over a number was drawn
  above the field as the pointer went down, which moved the button away and lost the click.
  `attachStepper` now draws no error while a press is down anywhere in the page, its own buttons,
  hint and label included, as it already drew none for a press outside the stepper. A press the page
  takes says its new value alone, so after 99 with a most of 10 a press for less says "10, the
  most". A press dragged off a button, or one on the hint or the label, has the error drawn and said
  once as it ends. Letters typed into a blank field are reported that way too, where a press dragged
  off a button, or one on the hint, left them with no error. A press on the label gives focus back
  to the field, so it reports none for them. Tab still shows an error at once. A press the page puts
  back, as a controlled React field that refuses the change does, is judged by the number the field
  holds as the press's `input` and `change` events end, where the text was compared, so "9" written
  back for "09" is no longer said. A press put back, or refused by `dk-step`, shows the error where
  the value is still wrong. Letters typed into a blank field and put back to blank show none, unless
  the field is required and their error already showed. The page's reason is now heard where the
  field was past its limit, and through the same `say` it takes the place of an earlier press's
  words not yet put in. On a page's `status` line both are heard. With no reason given, those words
  are still said, once, also where the `say` puts them in late or a listener stops the `input`
  event, and they name the value that press gave where a script sets another before the next press.
  The buttons' `aria-disabled` changes after the page's own `input` and `change` listeners, where it
  changed before them. The `./controls` entry exports its functions in groups that do the same kind
  of work, which gzip packs smaller. That changes no name and no behavior, and a page that imports
  one function, other than `attachStepper`, downloads what it did, to within 3 bytes.
- **React.** A live `Callout` mounted on the client with its words, or given `live` with new ones,
  draws at its full size at once. It was a pixel high for 100 ms and then pushed down what was below
  it, which could take a control `useFocusAfterDraw` had just focused off the screen. Its live
  region is still empty for those 100 ms and then takes the words, so a screen reader reads them as
  before, and they are seen a tenth of a second before they are read. Until then the words on screen
  are out of a screen reader's reach, and the detail and the actions are `inert`. The detail and the
  actions are drawn once, so an open detail stays open as `live` is given with new words.
- **Package.** Each module ships without its comments. Names stay as written, so an error still
  names the function it came from, and the types keep their docs. `controls.js` and the modules it
  loads come to 48,312 bytes gzipped with no bundler, where they came to 113,162, and leaving the
  comments out changes no page's bundle. The package packs to 131,474 bytes, where 0.9.18 packed
  206,851. size-limit, run over a build at the `design-kit-v0.9.18` tag and over this release, gives
  `components.css` at 16,069 bytes, down from 18,470, `tokens.css` at 2,713, down from 3,053, and
  `base.css` at 1,438, down from 1,505. Every function of the controls is at 22,931 bytes, down from
  23,024, `attachForm` alone at 7,348, down from 7,350, and `Callout` alone at 1,106, up from 1,046.
  Every other figure is the one 0.9.18 gives. The limit of `components.css` falls from 19 KB to 16
  KB, as record 13 gives, and no other limit moved.
- **Docs.** The reference adds [a site header that
  folds](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.19-rc.0/packages/design-kit/REFERENCE.md#a-site-header-that-folds),
  with when a site should add the class, what markup it needs, and that each page of the site names
  itself in its main heading, since the closed header does not mark the current page. It adds [a
  field with a button in a
  row](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.19-rc.0/packages/design-kit/REFERENCE.md#a-field-with-a-button-in-a-row),
  which advises a line of its own for a date or a time with a button, and says that the button keeps
  its words while a request runs and shows the wait with `data-busy`. [A
  hero](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.19-rc.0/packages/design-kit/REFERENCE.md#a-hero)
  shows one with a drawing. The reference says what a page may notice while a live callout's words
  wait, where a row's figure and sign stand on a narrow screen, that the figure is the amount alone,
  with the words that go with it in the row's detail, since a long figure can break the title's
  words on a phone, and that a list of rows does not belong in a table's cell, with a table row for
  each item in its place. It says when a stepper holds an error back and what each way of ending the
  press shows, when a press is judged, when a page's reason takes the place of a value, and that a
  page that puts a value back later, in `useEffect` or after a save fails, says so itself, since the
  stepper has already said the value, as in 0.9.18. It shows the click handler with which a page
  answers the skip link itself, for a page whose router keeps the route in the fragment, and says
  that in Chrome, Tab after a click on plain text in the main content goes to its first control. The
  README and the reference say how the sheets, their selectors and the modules ship, and link to
  each sheet's source, which keeps its comments. The links pinned to a tag point at
  `design-kit-v0.9.19-rc.0`.

## 0.9.18

The code, styles and types of `0.9.18-rc.0`, so a page on that prerelease changes nothing. No public
token is added or renamed since 0.9.17. The theme script is unchanged since 0.9.17, so
`themeScriptHash` is the same. size-limit holds the budgets `0.9.18-rc.0` held, and every figure is
the one it gives.

For a page coming from 0.9.17, the release adds what follows. A page about one thing, such as a
product, a game or a place, can set its picture beside its facts, and a text area can be a field for
code. A refused form scrolls the field it focuses into view with its label or legend and its error.
A short field with a button keeps the button beside its control wherever both fit. At twice the text
size on a narrow phone, a page's title keeps a long word whole and a row's figure moves under its
words. A heading inside a summary draws at the summary's size, a step with a long web address keeps
inside the screen, and an accent button keeps its words readable in every frame as it changes. A
part that keeps focus lands a loss that came while the visitor was in another window as the window
comes back. No page has to change its markup. A page with a sticky header of its own, or one that
sets a title size to a keyword, has one property to check, as Upgrading says. The public API adds
the `dk-subject` and `dk-textarea-code` classes, `code` on `TextareaField`, and a property a page
may set, `--dk-subject-picture`.

- **Upgrading.** A page with a sticky header of its own that uses `attachForm` or `useFormRefusal`
  sets `scroll-padding-top` on the root to the header's height, if it does not already, or a refused
  field's label and error can land under the header. A page with a pinned `dk-site-header` changes
  nothing. `--dk-band-heading-size`, `--dk-page-title-size` and, on a screen narrower than 48rem,
  `--dk-hero-title-size` take a length alone. A keyword such as `xx-large`, which 0.9.17 drew a
  band's heading, a page's title and a hero's title on a phone at, now leaves them at the body size,
  so a page that set one writes a length, or a `clamp()`, `min()` or `max()` of lengths. Nothing
  else asks for a change, and the markup the 0.9.17 reference shows still draws and works. A page
  may see these differ with nothing to do. A short field with a button beside its control grows to
  `--dk-measure`, so the button sits beside the control and not under it. An `h1`, `h2` or `h3` in a
  `summary` is smaller, and an `h5` or `h6` is larger. On a phone, a title and a band's or a
  section's heading are smaller where a long word would break, as at a large text size, or at the
  usual one where the page sets a size much larger than design-kit's. At a large text size on a
  phone, a row's figure stands under its words. An accent button changes its edge and ground at once
  where it faded them. A refused field that was wholly off the screen lands at the nearest edge of
  it and not in the middle. One the screen cut, or one that already had focus, now scrolls until its
  label and error show. A step breaks a word too long for it where it pushed the page sideways. A
  click on a blank area just after a kept control goes leaves focus on the body.
- **Tokens.** `dk-widget` resets `--dk-subject-picture`, so a host page's value never reaches a
  widget.
- **Sheets.** `dk-subject` holds a picture and then its facts in a `dk-stack`, side by side where
  the subject is wider than 48rem and the picture over the facts where it is not, no wider than
  `--dk-subject-picture` there. An image's or a video's `width` and `height` attributes hold its
  room while its file loads, over the facts too in Chrome 133, Firefox 155 and Safari 27.3 and
  later. `dk-textarea-code` on a `dk-textarea` writes in `--dk-font-mono` at a field's size. A field
  with `dk-field-short` and a button beside its control, in a page, a band or a stack and outside a
  row of fields, a dialog and a popover, holds the control to 8rem and grows to `--dk-measure`, so
  the button stays beside the control wherever both fit. A title, a band's heading and a section's
  heading give way to the screen's width where their size would break a long word on a phone. On a
  screen narrower than 18 times the visitor's text size, a `dk-row-figure` moves under the row's
  words, in a row with no picture or `dk-row-actions` and outside `dk-rows-columns`. A heading
  written straight inside a `summary` takes the summary's size. `dk-steps` breaks a word too long
  for a step inside it. `dk-button-accent` changes its edge and ground at once, as its words change.
  `dk-input`, `dk-select`, `dk-textarea` and `dk-choice` take a `scroll-margin-block` of the focus
  ring's width and offset, so one scrolled to an edge of the screen keeps its ring whole.
- **Controls.** `attachForm` scrolls a refused field's legend or label, its error and its control
  into view, each by the least scroll that shows it, before focus lands on the control. Where the
  screen cannot hold all three, the control is the one kept in view. A field already in view moves
  nothing, the label stops below a pinned site header, and the scroll is a jump. `keepFocus` reads a
  loss once, a task after the second frame, and lands only where focus is still on the body, or on
  the place its last landing stands in on, with no focus moved, no pointer pressed and the page
  never out of sight since the change. A loss while the window lacks focus lands when the window
  comes back. A loss after an inner watch was stopped lands on the places of the watched part around
  it, where nothing moved. A part outside a closed shadow root hears focus inside it as the root's
  host, however focus was read.
- **React.** `TextareaField` takes `code`, which writes `dk-textarea-code` and turns off capitals,
  correction, suggestions and the spelling check, each of which a page can set again.
  `useFormRefusal` scrolls a refused field into view as `attachForm` does, and `useKeptFocus` reads
  and lands a loss as `keepFocus` does.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.17` tag and over this release,
  gives `components.css` at 18,470 bytes, up from 17,982, `tokens.css` at 3,053, up from 3,045, and
  `base.css` at 1,505, up from 1,503. Every function of the controls is at 23,024 bytes, up from
  22,576, `attachForm` alone at 7,350, up from 7,330, `keepFocus` alone at 3,625, up from 3,570, and
  `useKeptFocus` alone at 4,012, down from 4,038. The status hooks with `useFocusAfterDraw`,
  `moveFocus`, `useArrivalFocus` and `useKeptFocus` are at 8,204 bytes, up from 8,010. Every other
  figure is the one 0.9.17 gives. The limit of `components.css` rose from 17.75 KB to 19 KB, as
  record 13 gives, and no other limit moved.
- **Docs.** The reference adds [a picture beside its
  facts](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.18/packages/design-kit/REFERENCE.md#a-picture-beside-its-facts),
  [a field for
  code](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.18/packages/design-kit/REFERENCE.md#a-field-for-code)
  and [an answer to a
  press](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.18/packages/design-kit/REFERENCE.md#an-answer-to-a-press).
  The accessibility statement names the hand checks made on `0.9.18-rc.0`. The package README's
  links pinned to a tag, and the reference's own link to the accessibility statement, point at the
  `design-kit-v0.9.18` tag. Record 13 gives the figures as 0.9.18 released them. The entry for
  `0.9.18-rc.0` gives each change in full.

## 0.9.18-rc.0

A page about one thing, such as a product, a game or a place, can set its picture beside its facts,
and a text area can be a field for code. A refused form scrolls the field it focuses into view with
its label or legend and its error. A short field with a button keeps the button beside its control
wherever both fit. At twice the text size on a narrow phone, a page's title keeps a long word whole
and a row's figure moves under its words. A heading inside a summary draws at the summary's size, a
step with a long web address keeps inside the screen, and an accent button keeps its words readable
in every frame as it changes. A part that keeps focus lands a loss that came while the visitor was
in another window as the window comes back. No page has to change its markup. A page with a sticky
header of its own, or one that sets a title size to a keyword, has one property to check, as
Upgrading says. The public API adds the `dk-subject` and `dk-textarea-code` classes, `code` on
`TextareaField`, and a property a page may set, `--dk-subject-picture`. No public token is added or
renamed since 0.9.17. The theme script is unchanged, so `themeScriptHash` is the same.

- **Upgrading.** A page with a sticky header of its own that uses `attachForm` or `useFormRefusal`
  sets `scroll-padding-top` on the root to the header's height, if it does not already, or a refused
  field's label and error can land under the header. A page with a pinned `dk-site-header` changes
  nothing. `--dk-band-heading-size`, `--dk-page-title-size` and, on a screen narrower than 48rem,
  `--dk-hero-title-size` take a length alone. A keyword such as `xx-large`, which 0.9.17 drew a
  band's heading, a page's title and a hero's title on a phone at, now leaves them at the body size,
  so a page that set one writes a length, or a `clamp()`, `min()` or `max()` of lengths. Nothing
  else asks for a change, and the markup the 0.9.17 reference shows still draws and works. A page
  may see these differ with nothing to do. A short field with a button beside its control grows to
  `--dk-measure`, so the button sits beside the control and not under it. An `h1`, `h2` or `h3` in a
  `summary` is smaller, and an `h5` or `h6` is larger. On a phone, a title and a band's or a
  section's heading are smaller where a long word would break, as at a large text size, or at the
  usual one where the page sets a size much larger than design-kit's. At a large text size on a
  phone, a row's figure stands under its words. An accent button changes its edge and ground at once
  where it faded them. A refused field that was wholly off the screen lands at the nearest edge of
  it and not in the middle. One the screen cut, or one that already had focus, now scrolls until its
  label and error show. A step breaks a word too long for it where it pushed the page sideways. A
  click on a blank area just after a kept control goes leaves focus on the body.
- **Tokens.** `dk-widget` resets `--dk-subject-picture`, so a host page's value never reaches a
  widget.
- **Sheets.** `dk-subject` holds a picture, an `img`, a `video`, an inline `svg` or a `picture`
  element, and then the facts in a `dk-stack`. Where the subject is wider than 48rem the two take
  half the row each, lined up at their tops. Where it is not, the picture stands over the facts in
  its own shape, no wider than `--dk-subject-picture`, 28rem until a page sets it, and no taller
  than half the screen's height. An image's or a video's `width` and `height` attributes, in pixels,
  hold its room while its file loads, over the facts too in Chrome 133, Firefox 155 and Safari 27.3
  and later, and over the facts it draws no wider than its `width` attribute. A `picture` element
  whose `source` carries a `width` and `height` of its own keeps its file's shape and holds its room
  only beside the facts. The subject is a query container, and the line is a container query on its
  own width, so it moves out as the text grows, every rule switches at it together, and in an app's
  frame the subject keeps one column. An unnamed `@container` rule inside its facts measures the
  subject. It stretches across a grid's track or a flex line, and in a float or an `auto` track it
  draws one column 20rem wide, or narrower where the screen is. Facts with no picture, or with the
  picture hidden, take the whole row. The picture's corners round as a tile's do, and the subject
  draws no edge, ground or color of its own. A `dk-textarea` with `dk-textarea-code` writes in
  `--dk-font-mono`, the face of a code block, so straight quotes, dashes and columns read as they do
  in a block beside it. It keeps a field's size, never under 16px, so a phone does not zoom the page
  when the field is tapped, and its label, hint, error, edge and focus ring are a text area's own. A
  field with `dk-field-short`, on the field or on what holds it, that has a button beside its
  control, in a page, a band or a stack outside a row of fields, holds the control to its measure
  and grows itself to `--dk-measure`. The button sits beside the 8rem control, level with it, and
  moves under it only where both do not fit, as at 320 pixels at twice the text size, or in a panel
  at 320 pixels. A short field without a button is unchanged, and so is one with a button in a row
  of fields, a dialog or a popover, and a length a page sets on a field without the class still
  holds the whole field, the button inside it. A select with a long option holds to 8rem and ends in
  an ellipsis, its button beside it, and a field that runs its column, by `dk-field-full` or by
  `none` a page sets, keeps its select inside the column. A page's, an explainer's, a band's and a
  hero's title, and an `h1` in a stack, give way to the screen's width where their size would break
  a word of twelve letters across a phone's column, as at twice the text size on a 320 pixel phone,
  where a word such as "Backgammon" broke in two. A band's heading and a section's heading give way
  a step further, so they stand under the title there. A size a page sets, by
  `--dk-page-title-size`, `--dk-hero-title-size` or `--dk-band-heading-size`, gives way the same.
  Everywhere else each draws at the size it drew at, and a longer word still breaks inside the
  column with nothing sideways. On a screen narrower than 18 times the visitor's text size, a row
  with a `dk-row-figure` and no picture, in a plain or tall list, a list of options or tiles in one
  column, moves its figure under its words to the row's end, its sign with it. Every row in a list
  moves at once, so the figures still line up, and a figure too long for one line wraps there and
  keeps its sign beside its last line. In a list of options a moved figure sits right under its
  words. At the usual text size from 320 pixels up a row draws as it did. A heading of any level
  written straight inside a `summary` takes the summary's size rather than the browser's size for
  its level, so it stays under a panel's title, level with it inside an explainer, and the summary
  keeps the target's height. Its weight still sets it apart from a plain summary. `dk-steps` breaks
  a word too long for a step inside it, rather than growing past what holds it and pushing the page
  sideways. Steps whose words fit draw as they did, and a frame that sizes the list by its content
  still keeps a short word whole. `dk-button-accent` changes its edge and ground at once, as its
  words change, so its words never sit on a ground half faded to the other look. In 0.9.17 the
  contrast of its words fell to 1.00 to 1 in the first frame as it turned on, to 1.01 to 1 in the
  light theme and 1.15 to 1 in the dark one as it turned off, and as low as 1.20 to 1 as it was let
  go. Its pressed, open and current looks change at once too. A plain button still fades its edge
  under a pointer and its edge and ground as it is pressed. `dk-input`, `dk-select`, `dk-textarea`
  and `dk-choice` take a `scroll-margin-block` of the focus ring's width and offset, so a control or
  a choice scrolled to an edge of the screen, by a refused form or by the keyboard, keeps its ring
  whole.
- **Controls.** `attachForm` scrolls a refused field into view before focus lands on it: its legend
  or label, then its error, then the control, or the label a choice stands in, each by the least
  scroll that shows it, and then focuses the control without the browser's own scroll. Before, a
  field the top of the screen cut was focused with its label and error left above the screen, and a
  field that already had focus, as after Enter pressed in it, was not scrolled at all while its new
  error pushed it down. A field already in view moves nothing. Where the screen cannot hold all
  three, as for a choice far down a long set, the control that takes focus is on the screen, and its
  error too where the two fit. The label stops below a pinned site header, by the page's
  `scroll-padding`. A field inside a dialog, a panel or an app frame scrolls that box first, and the
  page around it where the box is itself out of view. The scroll is a jump, on a page with
  `scroll-behavior: smooth` too. An error summary is focused and scrolled to as before, and focus a
  visitor moved before the refusal landed is left alone with the page where it was. Under jsdom,
  which has no `scrollIntoView`, focus moves and nothing scrolls. `keepFocus` reads a loss once, a
  task after the second frame, and lands only where focus is still on the body, or on the place its
  last landing stands in on, with no focus moved, no pointer pressed and the page never out of sight
  since the change. A loss while the window lacks focus lands when the window comes back, where it
  landed while the visitor was away. A click on a blank area during the wait now leaves focus on the
  body. A loss after an inner watch was stopped lands on the places of the watched part around it,
  where nothing moved. A key press on a place a stopped watch's landing stood in on keeps focus
  there. Focus a script moves out of the part before the page takes the control away in the same
  task stays where the script put it. A part outside a closed shadow root hears focus inside it as
  the root's host, however focus was read.
- **React.** `TextareaField` takes `code`, which writes `dk-textarea-code` and sets
  `autoCapitalize`, `autoCorrect` and `autoComplete` to `'off'` and `spellCheck` to `false`, so a
  phone puts in no capital, correction or suggestion. A page's own value for any of the four wins.
  `useFormRefusal` scrolls a refused field into view as `attachForm` does, once the render that
  draws the page's errors has committed. `useKeptFocus` reads and lands a loss as `keepFocus` does.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.17` tag and over this release,
  gives `components.css` at 18,470 bytes, up from 17,982, `tokens.css` at 3,053, up from 3,045, and
  `base.css` at 1,505, up from 1,503. Every function of the controls is at 23,024 bytes, up from
  22,576, `attachForm` alone at 7,350, up from 7,330, `keepFocus` alone at 3,625, up from 3,570, and
  `useKeptFocus` alone at 4,012, down from 4,038. The status hooks with `useFocusAfterDraw`,
  `moveFocus`, `useArrivalFocus` and `useKeptFocus` are at 8,204 bytes, up from 8,010. Every other
  figure is the one 0.9.17 gives. The limit of `components.css` rose from 17.75 KB to 19 KB, as
  record 13 gives, and no other limit moved.
- **Docs.** The reference adds [a picture beside its
  facts](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.18-rc.0/packages/design-kit/REFERENCE.md#a-picture-beside-its-facts),
  [a field for
  code](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.18-rc.0/packages/design-kit/REFERENCE.md#a-field-for-code)
  and [an answer to a
  press](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.18-rc.0/packages/design-kit/REFERENCE.md#an-answer-to-a-press),
  which shows in React and in plain script how a page has the same answer heard again when a second
  press brings it. It says what a refusal scrolls into view, how a short field with a button is
  sized, where a row's figure goes on a narrow screen, that a heading in a `summary` draws at the
  summary's size, when a title gives way, that a wider face of the page's own can still break a long
  word there, and that a web address in a step may break anywhere, with `<wbr>` to choose where. It
  says that `--dk-band-heading-size` and `--dk-page-title-size` take a length, and lists
  `--dk-subject-picture` among the properties a page sets. The contents section says that Chrome
  drops the place Back or Forward leads to when either is pressed before a smooth scroll ends, and
  to leave smooth scrolling off there. What a part that keeps focus does not watch is one sentence.
  It now names a move of focus between two controls inside an open shadow root, where neither is in
  a watched part inside that root, after which a part outside moves nothing if the second control
  goes. 0.9.17 behaved the same way. The links pinned to a tag point at `design-kit-v0.9.18-rc.0`.

## 0.9.17

A panel can open under its button, over the page, a tile's picture can run to the tile's edges, a
page can set the room between its tiles and the shape of a picture beside a row's words, and a badge
marks one thing with a word or two. A page can name one part as dark, such as a header band, and
what opens from it stays in the page's own colors. A link pressed in a page's contents stays marked
until the visitor scrolls. Page numbers and section headings fit a narrow phone better, and a
field's placeholder draws in the page's quiet text, so it can be read in both themes. A page that
links the three sheets as they ship downloads about 46 KB less gzipped, since they no longer carry
their comments. No page has to change its markup. A page that sets its own ground and text color may
need to set `--dk-muted` too, as Upgrading says. The public API adds `attachPopover` and
`usePopover`, the `dk-popover`, `dk-popover-end`, `dk-rows-pictures-flush`, `dk-badge` and
`dk-look-dark` classes, and four properties a page may set, `--dk-tile-gap`,
`--dk-row-picture-ratio`, `--dk-badge-ground` and `--dk-badge-text`, and lets a page set
`--dk-ground` on a dark part. No public token is added or renamed since 0.9.16. The theme script is
unchanged, so `themeScriptHash` is the same.

- **Upgrading.** A page or a `dk-look` that sets its own ground and text color but not `--dk-muted`
  sets `--dk-muted` too, since a `placeholder` there now draws in the page's quiet text, which can
  fall under 4.5 to 1 on that ground, as on a dark look in a light page. A page with a `placeholder`
  rule of its own keeps it. Nothing else asks for a change, and the markup the 0.9.16 reference
  shows still draws and works. A page may see these differ with nothing to do. Every `placeholder`
  takes the page's quiet text. The numbers in a `dk-page-numbers` row stand closer together. A
  section's heading is smaller on a screen under 348 pixels wide at twice the text size, and on a
  phone where the page sets a `--dk-text-title` much larger than design-kit's. A link pressed in a
  page's contents keeps its mark until the visitor scrolls, and the words beside the contents stay
  in place as something above them loads. A waiting copy button keeps its room where a page's reset
  took it away. A strip that shows a switch is 8 pixels taller in a window 48rem wide or less at the
  usual text size, and one whose section holds only words, or nothing, is 12 pixels taller.
- **Tokens.** `--dk-ground`, set on a dark part, is the part's ground. `dk-widget` resets the four
  new properties, so a host page's values never reach a widget. The name and description inside
  `tokens.resolver.json` say design-kit, and every token in it stays as it was.
- **Sheets.** `dk-popover` beside `dk-panel`, on an element with `popover` right after the button
  that names it, opens under that button, or above it where there is too little room below. One too
  wide for either side is centered on its button, and `dk-popover-end` lines it up with the button's
  end edge. A browser without anchor positioning, which Firefox to 146, Safari to 18 and Chrome to
  128 are, draws it in the middle of the window, where it can still be used. In Safari 26, and
  probably earlier, Escape in a panel inside a dialog closes the dialog too. A long list scrolls
  inside it, and in a window at least 30rem tall its `dk-dialog-actions` foot of Clear and Done
  stays in sight. A site header's Pages list draws as before by rules the two share.
  `dk-rows-pictures-flush` beside `dk-rows-columns` runs each picture to its tile's top and both
  sides, with the tile's own corners at its top, while the words keep the tile's padding and the
  focus ring stays whole. `--dk-tile-gap` sets the gap between tiles, between rows and columns
  alike, and the columns that fit are worked out with it. Unset, it is `--dk-space-3`, as before.
  `--dk-row-picture-ratio` sets the shape of a `dk-row-picture` beside a row's words, its width over
  its height, such as `2 / 1`, in a plain row, in a tile and in a tile with
  `dk-rows-pictures-beside`. `--dk-row-picture-size` is then its width, and the height follows.
  Unset, the picture is a square, as before. A picture over a tile's words does not read it.
  `dk-badge` on a `span` draws a small filled label in the page's text color, with no states. It
  makes no line of text taller at the usual spacing, stands on a line of its own in a tile, keeps
  its ground in print and takes an edge in forced colors. `--dk-badge-ground` and `--dk-badge-text`
  set its colors, and a page that sets the ground sets the text too. `dk-look-dark` beside `dk-look`
  draws a part in the dark colors on a light page or a dark one. The page takes its build target
  from `browserFloor()`, since a build aimed lower draws the part in the page's colors. A palette
  that gives a role one color gives it a dark value first, and the class is not for use inside a
  widget. A dialog or a popover that opens from the part, a site header's pages and the choices of a
  collapsed theme switch draw in the page's scheme. A pinned site header, a tab bar and an app's bar
  draw on the part's ground. Paper and forced colors draw the part as the page is. A page that names
  no dark part draws as before. A `placeholder` takes `--dk-muted`, where each browser drew a gray
  of its own that could fall under 4.5 to 1. A rule of the page's still wins, and forced colors keep
  the browser's own color. The numbers in a `dk-page-numbers` row stand `--dk-space-1` apart on a
  line, where they took the step between action buttons, so a middle page's row, such as page 7 of
  72, stays on one line at 320 pixels. Lines that wrap stand as far apart as before. A section's
  heading at the title size, on a content page, in an explainer, in a band and in `dk-sections`,
  gives way to the screen's width where the text is too large for it, 36.8 pixels in place of 40 at
  320 pixels and twice the text size, so a word such as "infrastructure" stays whole. At the usual
  text size and design-kit's own title size, it is the size it was. A copy button marked
  `data-waits`, and a stepper's hidden button beside a shown one, keep their room on a page whose
  reset hides `[hidden]` with an important rule, as Tailwind 4's does, in the layer order the
  reference gives. Those two rules moved from `components.css` to `base.css`. At 48rem wide or less,
  a select or a button in `dk-strip-tools` keeps a small gap from the strip's edges, where it
  touched the rule under it. The section stands as tall as a control and that gap before its
  switches come, so the content holds still as a theme switch shows, where it moved 4 pixels. A
  strip with no such section, and any strip wider than 48rem, is as tall as before. Beside a page's
  contents in the gutter, what a visitor reads stays in place as something above it loads, in a
  browser that holds a reader's place, where Chromium and Firefox held the list instead and the
  words jumped.
- **Controls.** `attachPopover(button)` closes the panel as focus moves to something outside both,
  and gives the button, and a button or a box in the panel, focus as it is pressed, which Safari
  does not. Enter in a field leaves focus in the field. `attachContents` marks the link a visitor
  presses at once and keeps it marked until they next scroll, by wheel, touch, keyboard, scrollbar
  or Back. Before, a section shorter than a third of the window lost its mark to the one after it,
  and one near the page's end lost it to the last. A press in a section's group marks that section.
  After the scroll the section in view is marked as before. A press into a frame closes a site
  header's Pages list in Firefox too, where it stayed open. In Safari, a second press on the list's
  button closes it where the header sits inside an element that takes focus, such as a `body` with a
  `tabindex`. Before, a button that held focus closed the list and opened it again on that press.
- **React.** `usePopover()` returns the ref for the button, which does what `attachPopover` does.
- **Package.** The sheets ship without their comments, which stay in the source in the repository.
  Every rule ships as the source writes it, and a site whose build already took the comments out
  saves nothing. size-limit, run over a build at the `design-kit-v0.9.16` tag and over this release,
  gives `components.css` at 17,982 bytes, down from 55,904, `tokens.css` at 3,045, down from 8,768,
  and `base.css` at 1,503, down from 3,810. The removed comments are why each sheet falls. Measured
  without them on both sides, the release adds 447 bytes to `components.css`, 126 to `tokens.css`
  and 219 to `base.css`. Every function of the controls is at 22,576 bytes, up from 22,028, and
  `attachPopover` alone, a new entry, is within 1.25 KB, at 1,138 bytes. Every other script keeps
  the figure 0.9.16 gives. The three sheets' limits fell with the comments, from 54.75 KB to 17.5
  KB, from 8.75 KB to 3 KB and from 3.75 KB to 1.5 KB, and the limit of `components.css` then rose
  to 17.75 KB for the panel. Each is as record 13 gives.
- **Docs.** The reference adds [A panel under its
  button](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.17/packages/design-kit/REFERENCE.md#a-panel-under-its-button),
  [a dark part of a
  page](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.17/packages/design-kit/REFERENCE.md#a-dark-part-of-a-page)
  with its limits, the flush pictures, a picture beside the words that is not square and the badge,
  and says how a press in a page's contents is marked, where a hidden button's room is held, when a
  section's heading gives way and the gap a strip's switches keep. It also says to leave a
  `placeholder` off a field that is disabled or read-only. The accessibility statement names the
  panel's limit in Safari 26. The example for a page with a reset in a layer names the components'
  own layer `design-kit`, and a page that followed it before has nothing to change. The package is
  called design-kit where its docs said "the kit", and the links pinned to a tag point at
  `design-kit-v0.9.17`.

## 0.9.16

A row of page numbers written from the new `pageWindow` stays within three lines on a phone at twice
the text size, up to 9,999 pages. `pageWindow` gives the numbers the row shows, so a page writes the
row where it writes its HTML. A popover written after a page's last section no longer takes the
page's end room, and an open popover stands where the browser places it. A page can hide a piece on
paper with `dk-hidden-in-print`, and the page prints with the room it has without that piece. The
reference writes its row of page numbers as links, gives React components and the pieces of an app's
screen sections of their own, names its controls section Controls as the site does, and moves each
prop table and three of its sections beside the text they serve. The package README gives the
install line once and moves Foundations up beside What is in it. No public token is added or renamed
since 0.9.15. The public API adds `pageWindow` with its `PageGap` type, and the `dk-page-numbers`,
`dk-page-gap` and `dk-hidden-in-print` classes. The theme script is unchanged since 0.9.15, so
`themeScriptHash` is the same. size-limit holds the budgets 0.9.15 held but for four entries, whose
limits rise as record 13 gives, and adds one, for `pageWindow` alone.

- **Sheets.** A popover is a piece out of sight, open or closed, as a dialog is, so a content page
  or a band ends on its room under the last section before a popover. No step of the flow lands on a
  popover, so the browser centers it or places it by its anchor, and one taller than the screen
  scrolls inside from the screen's top. `dk-hidden-in-print` hides a piece when printed, and on
  paper the section step and a content page's, an explainer's or a footer page's end room pass over
  it as they pass over a piece out of sight on screen. `dk-page-numbers` draws a row of page numbers
  whose numbers keep one width per digit, and `dk-page-gap` draws a gap between them as an ellipsis
  a screen reader passes over, reading the words written in it.
- **Controls.** `pageWindow(current, total)` gives the page numbers a row shows, the first, the last
  and the pages around the current one, with each run of pages left out, so a page writes the row
  from it where it writes its HTML.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.15` tag and over this release,
  gives every function of the controls at 22,028 bytes, up from 21,884, and `attachTable` alone at
  1,319, up from 1,312. `pageWindow` alone, a new entry, is within 0.25 KB, at 229 bytes.
  `tokens.css` is at 8,768 bytes, up from 8,749, and `components.css` at 55,904, up from 54,930.
  Every other figure is the one 0.9.15 gives. Since 0.9.15 the limit of `components.css` rose from
  53.75 KB to 54.75 KB, once for this release's three sheet changes. The limit of `keepFocus` alone
  rose from 3.5 KB to 4 KB, of `useKeptFocus` alone from 4 KB to 4.25 KB, and of the store page's
  set, the status hooks with `useFocusAfterDraw`, `moveFocus`, `useArrivalFocus` and `useKeptFocus`,
  from 8 KB to 8.25 KB, ahead of a change to `keepFocus` that is held for a later release. This
  release does not ship that change, so those three stay at the sizes 0.9.15 gives, 3,570, 4,038 and
  8,010 bytes, with 526, 314 and 438 to spare, and their limits stay as they are until a size audit
  after this release. Each is as record 13 gives.
- **Docs.** The reference names a popover among the pieces out of sight, and a popover a page draws
  in place inside a content page as a support limit. It names `dk-hidden-in-print` with what the kit
  already leaves off paper, and shows a row of page numbers written from `pageWindow`, with the
  words for a gap and the nav's name. The example under A button for the current page is a `nav`
  named Article pages holding a link drawn as a button for each page, `/articles/`, `/articles/2/`
  and `/articles/3/`, with the open page's link marked `aria-current="page"` and its number written
  with no `dk-button-label`, as the reference's other links drawn as buttons are. The text says the
  open page's number stays a link, and that `Button` writes the same attribute with `current` for a
  row a page's own script pages in place. Taking a control down sits just before the exports, Layers
  and palettes just after The sheets, and the paragraph on the presses `focusOnArrival` hears under
  Focus on arrival, which the `./arrival-presses` entry now links. A part of the page that is
  loading links Keeping a part's room. React components sits just before Taking a control down and
  holds the rule on a prop given `undefined` and how a hook attaches its control. The `Button`,
  field, `ChoiceField`, `CheckboxField` and `Callout` props sit under Buttons, Fields, Choice
  fields, A checkbox field and Callouts, and the Checkout example the package README already shows
  is gone. App frame, Tab bar, Button grid and Rows sit under App pieces, and Stepper, Dialog and
  Toast under Controls, each a level deeper, and every link to them lands where it did. The Controls
  section's opening names the kinds of control it holds, says the base sheet draws the disclosures,
  and says a state is drawn from a native, ARIA or data attribute, never a class of the kit's. A
  link to `#buttons-fields-and-callouts` still lands on it. The package README's install line stays
  in the opening and Setup no longer repeats it, and Foundations sits right after What is in it,
  before What it exports, with the Contents line in the same order. The package README's links
  pinned to a tag, and the reference's own link to the accessibility statement, point at the
  `design-kit-v0.9.16` tag. Record 13 gives the figures as 0.9.16 released them.

## 0.9.15

A part `keepFocus` watches that a page takes away with focus inside moves focus to the first place
its parts name that outlives it. `keepFocus` keeps the control through a window losing focus, so a
part taken away while the visitor is in another window still lands. A piece that follows a section
on a content page or a band stands a section's step from it. The reference leads its kept focus
limits with the two a page most often meets, and names a case where a watch does not read focus
again as the window comes back. The reference and the README name everything the package exports, as
0.9.15 ships it. Upgrading names what changes for a piece after a section. No public token is added
or renamed since 0.9.14, and the public API is unchanged. The theme script is unchanged since
0.9.14, so `themeScriptHash` is the same. size-limit holds the budgets 0.9.14 held but for four
entries, whose limits rise a quarter of a kilobyte each as record 13 gives, and adds none.

- **Upgrading.** The first piece in sight after a section on a content page or a band, such as a row
  of page numbers after the last section, stands lower than before, a section's step from it. A
  page that added its own room above such a piece can drop its rule, since the kit now keeps that
  step under the section. A page that set a smaller step above such a piece sets the section's
  `margin-block-end` instead, since a smaller step above the piece now folds into the section's.
- **Sheets.** A section or a group of sections in a `dk-page` or a `dk-band` keeps `--dk-space-7`
  under it where a piece in sight follows, and that piece's own step folds into it, so the first
  such piece, such as a `dk-actions` row of page numbers after the last section, stands a section's
  step from it where it stood the flow's step and no longer reads as the end of that section.
  Pieces out of sight and a script, style, template or link between them are passed over, and a
  band on a content page keeps its own room.
- **Controls.** `keepFocus` lands focus where the page removes the part, or an element around it, or
  hides one with `hidden` or `inert`, with focus inside. A landing waiting as the page takes the
  part away still lands. A control removed inside an open shadow root nested in the part is seen. A
  control hidden by a class or a style no longer leaves the watch to move focus on a later change.
  The watch observes only the focused control and the elements around it, and only while a control
  inside the part has focus. A child change near the control that leaves it on the page leaves it
  held without a style read, so one that stops it being drawn, as a slot reassigned or a new first
  summary putting it into a closed `details` element's content, goes unseen until the next focus
  move. A focused part moved into a shadow root by `moveBefore` is untested, since Chromium crashes
  the page on that move with or without the kit. A window that loses focus fires `focusout` from the
  focused control but leaves focus on it, so the watch keeps the control and lands focus where the
  page then removes the part or the control. The watch reads focus again as the window comes back,
  so a control a script moved focus off while the window was away is let go. A control focus left
  while it stayed on the page still counts for nothing.
- **React.** `useKeptFocus` keeps its control through a window losing focus, as `keepFocus` does.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.14` tag and over this release,
  gives every function of the controls at 21,884 bytes, up from 21,588. `keepFocus` alone is at
  3,570 bytes, up from 3,241, and `useKeptFocus` alone at 4,038, up from 3,739. The store page's
  set, the status hooks with `useFocusAfterDraw`, `moveFocus`, `useArrivalFocus` and `useKeptFocus`,
  is at 8,010 bytes, up from 7,711, and `components.css` at 54,930, up from 54,774. Every other
  figure is the one 0.9.14 gives. Since 0.9.14 the limit of `keepFocus` alone rose from 3.25 KB to
  3.5 KB, of `useKeptFocus` alone from 3.75 KB to 4 KB, of the store page's set from 7.75 KB to 8 KB
  and of `components.css` from 53.5 KB to 53.75 KB, each as record 13 gives.
- **Docs.** The reference and record 48 say where focus lands as a page takes a watched part away
  with focus inside, and as a window loses focus, with a hand walk for a filter taken away while the
  visitor is in another window. The reference's limits on `keepFocus` open with a control hidden by
  a class or a style and a stopped watch with its recipe of asking `moveFocus` before the removal,
  and list the rarer cases after them. What each limit says is unchanged. The reference and record
  48 say that a watch attached around a control that already has focus, or one given a focused
  control that `moveBefore` moved into its part, while the window lacks focus does not read focus
  again as the window comes back. So a script that moves focus off that control while the window is
  away leaves it kept, and its removal after the window comes back still lands where focus is free
  for it. The reference says the first piece in sight after a section on a content page or a band
  stands the section's step from it. The reference names the `StepperStep` type among the controls'
  exports, everything `base.css` sets, from links and code blocks to tables, ticked boxes and a
  summary's height, and points to its contents for the classes `components.css` holds. The README
  names the `./arrival-presses` entry in its exports table, and says which components' props the
  reference gives together and where the rest sit. The package README's links pinned to a tag, and
  the reference's own link to the accessibility statement, point at the `design-kit-v0.9.15` tag.
  Record 13 gives the figures as 0.9.15 released them.

## 0.9.14

The code, styles and types of `0.9.14-rc.0`, so a page on that prerelease changes nothing. No public
token is added or renamed since 0.9.13. The theme script is unchanged since 0.9.13, so
`themeScriptHash` is the same. size-limit holds the budgets `0.9.14-rc.0` held, and every figure is
the one it gives.

For a page coming from 0.9.13, the release moves focus, as a part `useKeptFocus` holds unmounts with
focus inside, to the first place it or a watched part around it names that outlives it, then to the
homes. A stepper says nothing for a press its page puts back, and a page can refuse a stepper press
before it changes the value. A live callout can hold detail inside its box that is not read out with
its message. Wrapped rows of the footer's links sit at least 24 pixels apart on a phone. A page's
unit tests under jsdom attach the contents list with no `ResizeObserver` or `IntersectionObserver`
stub. Where an element has no `checkVisibility`, as under jsdom, the controls read it as the browser
does when its own `display` is `contents` or its document has no window. The controls read the
DOM's own properties through its getters in more places, so a form's control or a document's
element named after one of them answers for it in fewer.

- **Upgrading.** A page's unit test under jsdom that gives `checkVisibility` to one element gives it
  to `Element.prototype` instead, which every element then reads, and deletes it after, since the
  controls now read the method only there. A footer written by hand adds `dk-footer-links` to its
  links paragraph. One drawn by `DemoFooter` needs no change, and one left as it was spaces its
  wrapped rows as before. A page that sets a stepper's value after the press's events, in a
  transition or by a timer, says the value itself as it sets it, since the stepper no longer says
  it.
- **Sheets.** `.dk-callout-detail` after `.dk-callout-body` stacks under a callout's message, and a
  callout with an empty message and a detail stays drawn. `dk-footer-links` sets the footer's links
  on lines at least 24 pixels tall, and gives back the extra half leading in a negative margin, so a
  single line keeps its height.
- **Controls.** Before a press changes the value, a stepper's field fires `dk-step`, bubbling and
  cancelable, with `detail.value`, the value the press would step to, and `detail.raise`, and a
  canceled press changes nothing, fires nothing more and says nothing. The field's own keys fire
  none. `StepperStep` types the detail, and `HTMLElementEventMap` names the event on elements.
- **React.** `useKeptFocus` lands focus as its component unmounts, or Suspense or `Activity` hides
  it, with focus inside. `Callout` takes `detail`, drawn under the message and before the actions,
  outside the live region, and held back with the words while a live callout waits, and a detail
  that changes alone starts no wait. `DemoFooter` writes `dk-footer-links` on its links paragraph.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.13` tag and over this release,
  gives every function of the controls at 21,588 bytes, up from 21,065, and `attachForm` alone at
  7,330, up from 7,286. `useFocusAfterDraw` with `moveFocus` is at 2,769 bytes, up from 2,717,
  `useArrivalFocus` alone at 4,334, up from 4,301, and `focusOnArrival` alone at 3,959, up from
  3,922. `keepFocus` alone is at 3,241 bytes, up from 2,932, and `useKeptFocus` alone at 3,739, up
  from 3,178. The presses imported bare from the `./arrival-presses` entry are at 1,892 bytes, up
  from 1,861. The status hooks with `useFocusAfterDraw` and `moveFocus` are at 4,451 bytes, up from
  4,402, and the store page's set, those with `useArrivalFocus` and `useKeptFocus`, at 7,711, up
  from 7,150. `Callout` alone is at 1,046 bytes, up from 1,018, and `components.css` at 54,774, up
  from 54,595. Every other figure is the one 0.9.13 gives. Since 0.9.13 the limit of `useKeptFocus`
  alone rose from 3.5 KB to 3.75 KB, and of `Callout` alone from 1 KB to 1.25 KB, each as record 13
  gives.
- **Docs.** The package README's links pinned to a tag, and the reference's own link to the
  accessibility statement, point at the `design-kit-v0.9.14` tag. Record 13 gives the figures as
  0.9.14 released them.

## 0.9.14-rc.0

A part `useKeptFocus` holds that unmounts with focus inside moves focus to the first place it or a
watched part around it names that outlives it, then to the homes. A stepper says nothing for a press
its page puts back, and a page can refuse a stepper press before it changes the value. A live
callout can hold detail inside its box that is not read out with its message. Wrapped rows of the
footer's links sit at least 24 pixels apart on a phone. A page's unit tests under jsdom attach the
contents list with no `ResizeObserver` or `IntersectionObserver` stub. Where an element has no
`checkVisibility`, as under jsdom, the controls now read it as the browser does when its own
`display` is `contents` or its document has no window. The controls read the DOM's own properties
through its getters in more places, so a form's control or a document's element named after one of
them answers for it in fewer. Upgrading names what changes for a unit test that gives
`checkVisibility` to one element, for a footer written by hand and for a page that sets a stepper's
value after a press's events. No public token is added or renamed. The public API adds `Callout`'s
`detail`, the stepper's `dk-step` event with its `StepperStep` type, and the `dk-callout-detail` and
`dk-footer-links` classes. The theme script is unchanged, so `themeScriptHash` is the same.
size-limit holds the budgets 0.9.13 held but for two entries, whose limits rise a quarter of a
kilobyte each as record 13 gives, and adds none. Every function of the controls is within 22.5 KB,
at 21,588 bytes, up from 21,065, and `attachForm` alone within 8 KB, at 7,330, up from 7,286.
`useFocusAfterDraw` with `moveFocus` is within 3 KB, at 2,769 bytes, up from 2,717,
`useArrivalFocus` alone within 4.5 KB, at 4,334, up from 4,301, and `focusOnArrival` alone within
4.25 KB, at 3,959, up from 3,922. `keepFocus` alone is within 3.25 KB, at 3,241 bytes, up from
2,932, and `useKeptFocus` alone within 3.75 KB, up from 3.5 KB, at 3,739, up from 3,178. The presses
imported bare from the `./arrival-presses` entry are within 2 KB, at 1,892 bytes, up from 1,861. The
status hooks with `useFocusAfterDraw` and `moveFocus` are within 4.5 KB, at 4,451 bytes, up from
4,402, and the store page's set, those with `useArrivalFocus` and `useKeptFocus`, within 7.75 KB, at
7,711, up from 7,150. `Callout` alone is within 1.25 KB, up from 1 KB, at 1,046 bytes, up from
1,018, and `components.css` within 53.5 KB, at 54,774, up from 54,595. Every other figure is the one
0.9.13 gives.

- **Upgrading.** A page's unit test under jsdom that gives `checkVisibility` to one element gives it
  to `Element.prototype` instead, which every element then reads, and deletes it after, since the
  controls now read the method only there. A footer written by hand adds `dk-footer-links` to its
  links paragraph. One drawn by `DemoFooter` needs no change, and one left as it was spaces its
  wrapped rows as before. A page that sets a stepper's value after the press's events, in a
  transition or by a timer, says the value itself as it sets it, since the stepper no longer says
  it.
- **Sheets.** `.dk-callout-detail` after `.dk-callout-body` stacks under the message at the
  message's own step and holds a block of code to the callout's width, and a callout with an empty
  message and a detail stays drawn. `dk-footer-links` sets the footer's links on lines at least 24
  pixels tall, and gives back the extra half leading in a negative margin, so a single line keeps
  its height.
- **Controls.** Where watched parts nest, focus a part loses walks out through the target and
  fallbacks of each part around it before the homes, and a control focused before an inner part is
  watched is kept by that part alone, so it moves focus once. A stepper press the page puts back
  during its events, as a controlled React field refusing a change does, is not said, and as the
  press's events end the buttons follow the value kept and the stepper's error stays as it was
  before the press. One put back while the words of a press the page took still wait says the value
  taken, once. A value the page takes after the press's events is not said, and the page says it
  itself as it takes it. Before a press changes the value its field fires `dk-step`, bubbling and
  cancelable, with `detail.value`, the value the press would step to, and `detail.raise`, and a
  canceled press changes nothing, fires nothing more and says nothing, while the words of a press
  taken before it that still wait are said, unless the page says its own through the same `say`,
  and letters left in the field show and say their error. The field's own keys fire none.
  `StepperStep` types the detail, and `HTMLElementEventMap` names the event on elements. The
  contents list attaches where the window has no `ResizeObserver` or no `IntersectionObserver`, as
  under jsdom. With no `ResizeObserver` it watches no size, and with no `IntersectionObserver` it
  marks no section from scrolling, since jsdom lays nothing out. Every browser the kit supports
  marks the section in view as before. Where an element has no `checkVisibility`, an element whose
  own `display` is `contents`, a slot among them, reads as out of sight, as the browser reads an
  element with no box, while its children still read as drawn. An element of a document with no
  window reads as out of sight, as an element off the page does, since nothing of it is drawn. A
  form with a control named `ownerDocument` or `isConnected`, or a page with an element named
  `defaultView`, no longer changes what is read, since the element's document, its window and
  whether it is on the page are read through the DOM's own getters. The controls read
  `checkVisibility` from `Element`'s prototype, so a form holding a control named
  `checkVisibility` no longer makes a focus walk throw. A form whose control is named `nodeType`,
  slotted into a piece, counts as inside it, and a frame whose document names an element
  `defaultView` has its window's blur heard.
- **React.** `useKeptFocus` lands focus as its component unmounts, or Suspense or `Activity` hides
  it, with focus inside, on its target and fallbacks, then those of each watched part around it.
  `Callout` takes `detail`, drawn under the message and before the actions, outside the live region,
  held back with the words while a live callout waits, and a detail that changes alone starts no
  wait. `DemoFooter` writes `dk-footer-links` on its links paragraph.
- **Docs.** The reference and records 20, 22, 23 and 48 say where focus moves as a held part
  unmounts with focus inside. The Callouts section gives the detail, with a live callout holding a
  disclosure as its example, and record 7 gives the detail's place outside the live region. The
  reference's footer markup writes `dk-footer-links`. The Stepper section says a refused press is
  silent, gives the limit, and tells a page that refuses a press to say why on its own line or
  through its `say`, with disabling the field allowed only while focus is not in it. It gives the
  `dk-step` event, with examples for a plain page and React, and its advice for a page that refuses
  presses opens with canceling `dk-step` and saying why. Record 51 holds the event's design. The
  reference lists the contents list with the controls that attach without a `ResizeObserver`, says
  it marks nothing under jsdom, and no longer says a unit test of it stubs both observers. The
  reference's list of what the controls read with no `checkVisibility` names a closed popover,
  `display: contents` and a document with no window, and says the controls look for
  `checkVisibility` on `Element`'s prototype. Record 13 gives the raises of the two limits that rose
  and the figures as 0.9.14-rc.0 releases them.

## 0.9.13

The code, styles and types of `0.9.13-rc.0`, so a page on that prerelease changes nothing. Two
public tokens are added since 0.9.12, `--dk-button-block`, a button's padding above and below its
words, and `--dk-target-small`, a small text button's least width, and none is renamed. The theme
script is unchanged since 0.9.12, so `themeScriptHash` is the same. size-limit holds the budgets
`0.9.13-rc.0` held, and every figure is the one it gives.

For a page coming from 0.9.12, the release lets a page's unit tests under jsdom run the kit's focus
code with no `checkVisibility` shim, and attach the roving group, the toast, the site header and
the pages list with no `ResizeObserver` stub. A breadcrumb or an eyebrow keeps its step above a
title row that starts with the heading it names. A widget that writes the kit's tokens again in em
keeps its buttons' padding and a small text button's least width whatever its host page's root
size, and a small text button is at least 24 by 24 pixels whatever the root. The footer draws a
line of links, then a line holding the demo's notice and a link to its privacy notice. A page with
a form, image or embed named `host` or `assignedSlot` no longer hangs as a dialog opens or a part
is watched, and on a page with a frame named `host` a dialog whose title takes focus opens where it
threw. A walk up the page from a control inside a form whose controls are named for what the walk
climbs by, such as `parentNode`, no longer hangs. A page with an iframe named `defaultView`, or a
form whose control is named `nextElementSibling`, no longer hangs as a dialog opens, focus is kept
or the contents list attaches. `keepFocus` no longer throws as a part it watches changes, a form's
refusal as it hands a field focus, or a late `useFocusAfterDraw` request as it lands.

- **Upgrading.** A page on 0.9.12 that draws `DemoFooter` changes the props it passes, since
  `name` and `children` are gone and TypeScript refuses a footer that passes them. The footer now
  draws a line of links, then a line holding the demo's notice and a Privacy link, in place of its
  paragraph. Drop `name`, and move what `children` held into `links`, the demo's own links after
  the license, or into `notice`, what the demo counts of a visit, which takes `privacy`, the address
  of the demo's privacy notice. The footer no longer links the author's name or more work on
  GitHub, and the strip still carries the link to the portfolio. A footer written by hand changes
  its markup to the reference's.
- **React.** `DemoFooter` takes `links`, `privacy` and `notice`, and `current` takes `'privacy'` as
  well as `'about'` where `privacy` is given. `DemoFooterLink` types a link of the demo's own, which
  its `current` marks as the current page, and one whose words draw nothing is left out.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.12` tag and over this release,
  gives every function of the controls at 21,065 bytes, up from 20,734, and `attachForm` alone at
  7,286, up from 6,951. `useFocusAfterDraw` with `moveFocus` is at 2,717 bytes, up from 2,352,
  `useArrivalFocus` alone at 4,301, up from 4,171, and `focusOnArrival` alone at 3,922, up from
  3,791. `keepFocus` alone is at 2,932 bytes, up from 2,582, and `useKeptFocus` alone at 3,178, up
  from 2,827. The presses imported bare from the `./arrival-presses` entry are at 1,861 bytes, up
  from 1,780. The status hooks with `useFocusAfterDraw` and `moveFocus` are at 4,402 bytes, up from
  4,042, and the store page's set, those with `useArrivalFocus` and `useKeptFocus`, at 7,150, up
  from 6,815. `tokens.css` is at 8,749 bytes, up from 8,703, and `components.css` at 54,595, up
  from 54,281. Every other figure is the one 0.9.12 gives. Since 0.9.12 the limit of every function
  of the controls rose from 20.25 KB to 22.5 KB, of `useFocusAfterDraw` with `moveFocus` from 2.5
  KB to 3 KB, of `focusOnArrival` alone from 3.75 KB to 4.25 KB, of `keepFocus` alone from 2.75 KB
  to 3.25 KB, of `useKeptFocus` alone from 3 KB to 3.5 KB, of the status hooks with
  `useFocusAfterDraw` and `moveFocus` from 4 KB to 4.5 KB, of the store page's set from 6.75 KB to
  7.75 KB, of `tokens.css` from 8.5 KB to 8.75 KB, and of `components.css` from 53.25 KB to 53.5
  KB, each as record 13 gives.
- **Docs.** The package README's links pinned to a tag, and the reference's own link to the
  accessibility statement, point at the `design-kit-v0.9.13` tag. Record 13 gives the figures as
  0.9.13 released them.

## 0.9.13-rc.0

A page's unit tests under jsdom run design-kit's focus code with no `checkVisibility` shim. A
breadcrumb or an eyebrow keeps its step above a title row that starts with the heading it names. A
widget that writes the kit's tokens again in em keeps its buttons' padding and a small text
button's least width whatever its host page's root size. A page's unit tests under jsdom attach
the roving group, the toast, the site header and the pages list with no `ResizeObserver` stub. The
footer draws a line of links, then a line holding the demo's notice and a link to its privacy
notice. A page with a form, image or embed named `host` or `assignedSlot` no longer hangs as a
dialog opens or a part is watched. A walk up the page from a control inside a form whose controls
are named for what the walk climbs by no longer hangs. A page with an iframe named `defaultView`,
or a form whose control is named `nextElementSibling`, no longer hangs as a dialog opens, focus is
kept or the contents list attaches, and a small text button is at least 24 by 24 pixels whatever
the root. Upgrading names what a page that draws `DemoFooter` changes. Two public tokens are
added, `--dk-button-block` and `--dk-target-small`, and none is renamed. The theme script is
unchanged, so `themeScriptHash` is the same. size-limit holds the budgets 0.9.12 held but for nine
entries, whose limits rise to the sizes record 13 gives for this release's rules, and adds none.
Every function of the controls is within 22.5 KB, up from 20.25 KB, at 21,065 bytes, up from
20,734, and `attachForm` alone within 8 KB, at 7,286, up from 6,951. `useFocusAfterDraw` with
`moveFocus` is within 3 KB, up from 2.5 KB, at 2,717 bytes, up from 2,352, `useArrivalFocus` alone
within 4.5 KB, at 4,301, up from 4,171, and `focusOnArrival` alone within 4.25 KB, up from 3.75
KB, at 3,922, up from 3,791. `keepFocus` alone is within 3.25 KB, up from 2.75 KB, at 2,932 bytes,
up from 2,582, and `useKeptFocus` alone within 3.5 KB, up from 3 KB, at 3,178, up from 2,827. The
presses imported bare from the `./arrival-presses` entry are within 2 KB, at 1,861 bytes, up from
1,780. The status hooks with `useFocusAfterDraw` and `moveFocus` are within 4.5 KB, up from 4 KB,
at 4,402 bytes, up from 4,042, and the store page's set, those with `useArrivalFocus` and
`useKeptFocus`, within 7.75 KB, up from 6.75 KB, at 7,150, up from 6,815. `tokens.css` is within
8.75 KB, up from 8.5 KB, at 8,749 bytes, up from 8,703, and `components.css` within 53.5 KB, up
from 53.25 KB, at 54,595, up from 54,281. Every other figure is the one 0.9.12 gives.

- **Upgrading.** `DemoFooter` draws a line of links, then a line holding the demo's notice and a
  Privacy link, in place of its paragraph. `name` and `children` are gone, so TypeScript refuses a
  footer that passes them. Drop `name`, pass the demo's own links in `links`, and its notice in
  `notice` with `privacy`. The footer no longer links the author's name or more work on GitHub, and
  the strip still carries the link to the portfolio. A footer written by hand follows the
  reference's markup.
- **Tokens.** `--dk-button-block` and `--dk-target-small`, a button's padding above and below its
  words and a small text button's least width.
- **Sheets.** A breadcrumb or an eyebrow keeps its step above a title row, a `header`, a `dk-split`
  or a `dk-stack` whose first child in sight is the heading, such as a row of a title and its
  actions. The row takes `--dk-space-1` from the trail, inside a flow container or outside one,
  while a section, an article, an aside, a panel, a band, any other `div` and a row that opens with
  anything else keep their own step. A button's padding above and below its words, a current
  button's foot, a busy button's dots and a small text button's least width read the two tokens. A
  small text button is never under 24 pixels wide or tall, so under a 10 pixel root on a wide screen
  it keeps its 24 pixel target, and a busy button's dots never shrink under a floor in pixels.
- **Controls.** Where `checkVisibility` is missing, as under jsdom, the focus code reads whether an
  element is in sight with no layout, by whether it is on the page, its display and its
  `content-visibility` and those around it through slots and shadow hosts, a closed details, a
  host's child no slot takes and, where asked, its visibility, so a page's unit tests need no shim.
  `keepFocus` no longer throws as a part it watches changes, a form's refusal as it hands a field
  focus, or a late `useFocusAfterDraw` request as it lands. The roving group, the toast, the site
  header and the pages list attach where the window has no `ResizeObserver`, as under jsdom, and
  watch no size there, since nothing is laid out. Every browser the kit supports watches their size
  as before. The walks out through slots and shadow hosts read a slot from an element alone and a
  host from a shadow root alone, as finding a piece's main content already did. A document answers a
  name it has no property for with an element it names so, and `keepFocus`, a dialog opening and the
  other pieces that ask whether focus is inside them climbed from that element back to the document
  without end. A frame named `host` made a dialog whose title takes focus throw as it opened, and
  opens it now. A form control named after a property of the DOM, such as `children`, `matches`,
  `elements` or `parentNode`, takes the place of the form's own property, as the HTML standard
  warns. The walks up the page read what they climb by, `parentNode`, `parentElement`,
  `assignedSlot` and `shadowRoot`, through the DOM's own getters, so `keepFocus` no longer climbs
  without end as a control inside such a form goes. The kit does not otherwise support such a form.
  The walks out through frames read a document's window and a node's type through the DOM's own
  getters, so an iframe named `defaultView`, which a document gives in place of its own window, no
  longer holds a dialog opening or focus read inside a frame of the page's origin. The contents list
  reads each element after the page the same way, so a hidden form whose control named
  `nextElementSibling` stands before it no longer holds `attachContents`.
- **React.** `DemoFooter` takes `links`, `privacy` and `notice`, and `current` takes `'privacy'` as
  well as `'about'` where `privacy` is given. `DemoFooterLink` types a link of the demo's own, which
  its `current` marks as the current page, and one whose words draw nothing is left out.
- **Docs.** The reference says, under where focus can be, what the controls read where an element
  has no `checkVisibility`. The reference's Breadcrumb and Eyebrows sections say where the step
  holds. The reference and record 50 give the two tokens. The reference says, under where focus can
  be, which controls attach without a `ResizeObserver`, what they cannot hear under jsdom, and that
  a unit test of the contents list stubs `IntersectionObserver` as well. The reference's footer
  section says what the two lines hold, how to write them by hand and how to mark the current page,
  with the props of the new form. The reference says the kit does not support a form control named
  after a property of the DOM, except that no walk up the page hangs. The reference says an element
  the document names after one of its own properties can still make the kit throw or misplace focus
  but never hang, and that under jsdom Tab passes over a roving group attached out of sight until a
  cell is clicked or focused. Record 13 gives the raises of every limit that rose and the figures as
  0.9.13-rc.0 releases them.

## 0.9.12

The code, styles and types of `0.9.12-rc.1`, so a page on that prerelease changes nothing. One
public token is added since 0.9.11, `--dk-sticky-top`, and none is renamed. The theme script is
unchanged since 0.9.11, so `themeScriptHash` is the same. size-limit holds the budgets
`0.9.12-rc.1` held, and every figure is the one it gives.

For a page coming from 0.9.11, the release adds a list of a long content page's sections, in the
page's flow on a phone and in a sticky gutter on a wide screen with the section in view marked, and
a link back to it that a wide screen keeps out of sight until it has focus. A site header can
stay at the top of the screen as a long page scrolls, with what the keyboard or a link in the page
scrolls into view landing clear of it, and on paper a site header prints its brand without its
pages. A breadcrumb draws the trail of pages above a page's title, a hero of words alone gives them
its whole width, and a card that is not a link can hold a large faint mark, such as a game's
number. An inert picture draws a dialog open in its place and the controls that wait for a script
as attached, with no page rule or script. A page can say its content is on the way from its first
HTML, before any script loads, and can name where focus goes when a later change takes away the
control that had it. The kit's tokens and sheets work inside a shadow root, so a widget on another
site's page draws kit pieces there, with a container class that keeps the host page's values out.
An explainer that is the page ends on a band's room before the footer, as a content page does, a
strip's collapsed theme switch stays on screen in a wide font at twice the text size, and the space
between hidden words and the words they lead sits outside the hidden span. A page can newly set
`--dk-eyebrow-font`, `--dk-eyebrow-color`, `--dk-band-heading-size` and `--dk-breadcrumb-font`. The
controls gain `attachContents`, `attachSiteHeader` and `keepFocus`, with its `KeptFocusOptions`
type, and React gains `useKeptFocus`. After the reset of a form that holds the switch,
`attachThemeSwitch` checks again the choice the page draws, in place of the System its markup
checks.

- **Upgrading.** A page on 0.9.11 changes these where they apply.
    - A page that added its own room at an explainer's end can drop its rule, since the kit now
      keeps the band's room there.
    - An eyebrow now takes the face around it unless a page sets `--dk-eyebrow-font`, so a page's
      own layer declared before the kit's that sets a paragraph's face no longer reaches a
      `dk-eyebrow`, as it stopped reaching a pill in 0.9.11, and an eyebrow written on an element
      with a face of its own, such as `code` or `kbd`, no longer draws in the mono face. Such a page
      sets the property instead.
    - A page that copied markup with a space inside a `dk-visually-hidden` span, such as
      `<span class="dk-visually-hidden">Success: </span>Saved.`, moves the space outside it, as
      `<span class="dk-visually-hidden">Success:</span> Saved.`, so a test that reads names in jsdom
      reads the words apart. Screen readers in browsers read it the same either way.
    - Under 20rem in a strip, at twice the text size with the wider text spacing in a wide font, a
      collapsed theme switch's button now drops under its name, where the switch pushed the page
      sideways before. There, a strip whose room holds no copy of the switch grows as the switch
      comes. A page that wants the strip to keep its height copies the switch into the room, a
      `dk-theme-switch` with its name and a button holding the word that draws widest, such as
      System. React takes the copy in `toolsRoom`, and markup writes it in the `dk-strip-room`,
      which adds `dk-strip-room-copy`, `aria-hidden="true"` and `inert`.
- **React.** `ThemeSwitch` checks System by default, so a switch no script attaches shows a choice.
  The attach function still checks the stored choice before the switch shows.
  `useKeptFocus(target, options)` returns a ref for the part over `keepFocus`. `toolsRoom` says a
  collapsed theme switch whose button drops under its name needs a copy of its name and button in
  the room. A field's error, a stepper's range error, a choice's figure and gloss, a copy button's
  name and a callout's tone word write their space outside the hidden span, and a callout's `prefix`
  is trimmed and given its space the same way.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.11` tag and over this release,
  gives `components.css` at 54,281 bytes, up from 50,551, and `tokens.css` at 8,703, up from 8,003.
  Every function of the controls is at 20,734 bytes, up from 19,055, `attachTable` alone at 1,312,
  up from 1,298, `attachForm` alone at 6,951, up from 6,946, and `Callout` alone at 1,018, up from
  1,003. The set a store page uses, the status hooks with the focus pair and `useArrivalFocus`, now
  measures `useKeptFocus` as well, at 6,815 bytes, up from 6,167. `keepFocus` alone and
  `useKeptFocus` alone, entries 0.9.11 did not have, send 2,582 bytes within 2.75 KB and 2,827
  within 3 KB. Every other figure is the one 0.9.11 gives. Since 0.9.11 the limit of
  `components.css` rose from 49.5 KB to 53.25 KB, and of `tokens.css` from 8 KB to 8.5 KB, each as
  record 13 gives.
- **Docs.** The package README's links pinned to a tag, and the reference's own link to the
  accessibility statement, point at the `design-kit-v0.9.12` tag. Record 13 gives the figures as
  0.9.12 released them.

## 0.9.12-rc.1

Adding a node to a long page with a contents list no longer restyles the whole page. Nothing a page
writes changes. No public token is added or renamed, and no property a page sets is added. The
theme script is unchanged, so `themeScriptHash` is the same. size-limit holds the budgets
0.9.12-rc.0 held but for one sheet, whose limit rises. `components.css` rises from 53 KB to
53.25 KB and is within it, at 54,281 bytes, up from 54,207. Every other figure is the one
0.9.12-rc.0 gives.

- **Sheets.** From 64rem the link back to the contents waits out of sight by a rule on what follows
  the list, in a section or in the page itself, in place of a `:has()` on the page, which made
  Chromium restyle every node in the page each time one was added.
- **Package.** `components.css` grows by 74 bytes, from 54,207 to 54,281, so its limit rises one
  step, from 53 KB to 53.25 KB, to hold it.
- **Docs.** The reference says a link back follows the list.

## 0.9.12-rc.0

A long content page can list its sections in the page's flow on a phone and in a sticky gutter on a
wide screen, with the section in view marked. An inert picture draws a dialog open in its place and
the controls that wait for a script as attached, with no page rule or script. A page can name where
focus goes when a later change takes away the control that had it, and can say its content is on the
way from its first HTML, before any script loads. The kit's sheets and tokens work inside a shadow
root, so a widget on another site's page draws kit pieces there, with a container class that keeps
the host page's values out. An explainer that is the page ends on a band's room before the footer,
as a content page does. A strip's collapsed theme switch stays on screen in a wide font at twice the
text size with the wider text spacing. A page can set an eyebrow's face and color, such as the mono
face and the accent, and the size of a band's heading, as it sets a page title's. The space between
hidden words and the words they lead sits outside the hidden span, so a name read without layout, as
in jsdom, reads "Remove brand Acme" rather than "Remove brandAcme". A card that is not a link can
hold a large faint mark, such as a game's number, over its words. A site header can stay at the top
of the screen as a long page scrolls, with what the keyboard or a link in the page scrolls into view
landing clear of it, and it prints its brand without its pages, since a link on paper leads nowhere.
A hero of words alone, with no picture, gives its words the hero's whole width. A breadcrumb draws
the trail of pages above a page's title. Upgrading names the rule a page can drop at an explainer's
end, what a page that set an eyebrow's face changes, and the space a page moves outside a hidden
span. One public token is added, `--dk-sticky-top`, and none is renamed. The properties a page can
newly set are `--dk-eyebrow-font`, `--dk-eyebrow-color`, `--dk-band-heading-size` and
`--dk-breadcrumb-font`. The theme script is unchanged, so `themeScriptHash` is the same. size-limit
holds the budgets 0.9.11 held but for two sheets, whose limits rise, `components.css` from 49.5 KB
to 53 KB and `tokens.css` from 8 KB to 8.5 KB, the sizes record 13 gives for this release's rules,
and adds two entries. `components.css` is within 53 KB, at 54,207 bytes, up from 50,551, and
`tokens.css` within 8.5 KB, at 8,703, up from 8,003. Every function of the controls is within 20.25
KB, at 20,734 bytes, up from 19,055, `attachTable` alone within 2.25 KB, at 1,312, up from 1,298,
`attachForm` alone within 8 KB, at 6,951, up from 6,946, and `Callout` alone within 1 KB, at 1,018,
up from 1,003. The store page's set, the status hooks with the focus pair and `useArrivalFocus`, now
measures `useKeptFocus` as well under the same limit, and is within 6.75 KB, at 6,815 bytes, up from
6,167. The new entries hold `keepFocus` alone within 2.75 KB, at 2,582 bytes, and `useKeptFocus`
alone within 3 KB, at 2,827. Every other figure is the one 0.9.11 gives.

- **Upgrading.** A page that added its own room at an explainer's end can drop its rule, since the
  kit now keeps the band's room there. An eyebrow now takes the face around it unless a page sets
  `--dk-eyebrow-font`, so a page's own layer declared before the kit's that sets a paragraph's face
  no longer reaches a `dk-eyebrow`, as it stopped reaching a pill in 0.9.11, and an eyebrow written
  on an element with a face of its own, such as `code` or `kbd`, no longer draws in the mono face.
  Such a page sets the property instead. A page that copied markup with a space inside a
  `dk-visually-hidden` span, such as `<span class="dk-visually-hidden">Success: </span>Saved.`,
  moves the space outside it, as `<span class="dk-visually-hidden">Success:</span> Saved.`, so a
  test that reads names in jsdom reads the words apart. Screen readers in browsers read it the same
  either way.
- **Tokens.** Every token is set on a shadow root's host and on `dk-widget` as well as on the root,
  and the values worked out from them on both as on a look. The color scheme stays on the root
  alone, so a widget draws in its host page's scheme. `dk-widget` sets every property a page sets to
  `initial`, so each piece in a widget draws the kit's default until the widget sets its own.
  `--dk-sticky-top`, registered as a length, is 0px, and on a page with a pinned site header the
  header's height in px, `--dk-safe-top` included, so a part that sticks under it knows where to
  stop. On that page the root's `scroll-padding-block-start` keeps the header's height and the focus
  ring.
- **Sheets.** `dk-contents` on a `nav` after a content page's lead draws a list of the page's
  sections, named by its eyebrow, in the page's flow on a phone with links the target tall. From
  64rem on a screen a `dk-page` that holds it takes a gutter at its start, outside a picture, an
  app's frame and a tab bar page, where `dk-contents-list` stays in sight `--dk-space-4` under
  `--dk-sticky-top` and scrolls within itself on a short window. The marked link is drawn in the
  page's text at the medium weight, and on `Highlight` in forced colors. `dk-contents-back` on the
  paragraph of a link back to the list is in sight on a narrow screen, out of sight until it has
  focus from 64rem, and gone on paper. A `dk-dialog`, a sheet or a side dialog inside an inert
  `dk-picture` is drawn open in its place, with no `open` written, at the top of what holds it or
  the step of what holds it under a piece before it, a dialog and a sheet in the middle and a side
  dialog at its start. There, a theme switch, a copy button, with or without `data-waits`, and a
  stepper's buttons show at their own displays, a read-only stepper shows its value alone, and the
  switch's line for a visitor without script is left out. A picture without `inert` and every live
  control keep them hidden and their dialogs closed as before. A dialog drawn there counts as a
  piece in sight, so its actions grow to fill their row in a pictured app's frame and a frame's room
  for a shown toast falls under it where it is last. A `.dk-loading` line in a `dk-waiting` status
  waits `--dk-wait` before it shows and joins the tree, as one in a busy part does, so a screen
  reader hears it as it shows. A later status waits longer by a class of the page's that sets
  `--dk-wait`. With script off every `dk-waiting` status goes. `dk-widget` starts again the text a
  host page hands down, its style, weight, caps, spacing, alignment, indent, case, shadow and white
  space, and keeps the host's direction. An explainer that is a page's `main`, or the last piece in
  sight in `main`, ends on `--dk-band-room` and the footer's step, in block flow, in a footer page
  and with no footer after it, as a content page does. An explainer with a piece after it in `main`,
  one wrapped in an element of the page's own and one drawn inside another piece still end at their
  last piece. Under 20rem in a strip, the theme switch's name sits closer to its button, so the two
  fit one row at twice the text size in a wide font, and the button drops under the name where they
  still do not, as with the wider text spacing, rather than pushing the page sideways. The open list
  hangs from the button in a strip as it does in a site's header. `dk-eyebrow` draws in
  `--dk-eyebrow-font` and `--dk-eyebrow-color` where a page sets them, and in the face around it and
  the muted text otherwise. A band's heading and a split band's heading draw at
  `--dk-band-heading-size` where a page sets it, and at the heading size otherwise. A
  `span.dk-row-mark` written first in a `div.dk-row` of a list of tiles that holds no button stands
  on a line of its own over the words at the tile's end, in `--dk-display-font`, faint, and left out
  of a selection. The glyphs or drawing it holds are at 7rem or half the width inside the tile where
  that is less, so one or two glyphs never cross the words or are cut off from 320px to wide at
  twice the text size. The mark measures its own width and adds nothing to the tile's, so a tile as
  wide as its words stays so, and the words fill the line under it, with a figure beside them. A
  drawing, an inline `svg` 1em square, sits on its line's top, so its tile stands as tall as a
  glyph's. A link tile, a tile with actions or a button and a row in a plain list take no mark.
  `dk-site-header-pinned` on a `dk-site-header` makes it sticky on the page's ground, under the skip
  link. Without the script it scrolls with the page under 20rem wide and under 24rem tall, in a
  picture it stays where it is drawn, and on paper it prints where it is written. From 48rem a
  `dk-band-hero` whose only part in sight is its words' stack sets them across both of its columns,
  where they took a little over half the row beside an empty one. A link hidden until focused is
  never counted, so focusing it does not narrow the words. The lead stays held to the measure, and a
  hero with a picture, or of a picture alone, draws as before. `nav.dk-breadcrumb` around an ordered
  list of links draws a wrapping row, muted at the small size, with a slash drawn between each pair
  in sight as an edge with no words, so a screen reader never hears it and forced colors draw it.
  The current page, marked `aria-current="page"` on a link or a `span`, takes the page's text and no
  underline, and each link or item is at least 24 pixels square. A heading after the trail, or after
  a piece out of sight between them, stands `--dk-space-1` under it, as under an eyebrow. The trail
  draws in the face around it, or in `--dk-breadcrumb-font` where a page sets one. On paper a
  `dk-site-header` leaves out the nav that holds its pages' list, the pills marked `popover`, at any
  depth, its Pages button and an open list with it, as it already left out its tools, so its brand
  and its rule print alone. A nav of the page's own in the header still prints, pills of its own
  with no `popover` included.
- **Controls.** `attachContents(element)` marks the link to the last section whose top passed a line
  a third of the way down what the window shows under the root's scroll padding, which it follows as
  a pinned header changes it, with `aria-current="location"`, the last link once the page's end is
  in sight, and nothing above the first section or while the list is in the flow. It takes a
  `signal` and returns the function that takes it down. `attachThemeSwitch` checks the choice the
  page draws again after the reset of a form that holds the switch, which puts back the System its
  markup checks. `keepFocus(part, target, { fallbacks, preventScroll, signal })` watches a part of
  the page and, once its focused control is removed, hidden, made inert or disabled while the part
  stays, moves focus to the target, then its fallbacks, then the app frame's body or the main
  content in the part's own root. It lands a task after the second frame and only where focus is
  still on the page's body, so a page's own request or a view's arrival for the same change lands
  first, and the focus it lands stands in for a later request until the visitor's next key or
  pointer press, or for one second. A control focused before the part is watched counts, a part in a
  frame of the page's own origin lands there, and a control a click leaves unfocused counts for
  nothing. It is taken down by its signal or the function it returns, and a part watched again joins
  its watch. `KeptFocusOptions` types its options. The form error the kit draws writes its hidden
  "Error:" with the space after it, outside the span. `attachSiteHeader(header)` writes the header's
  drawn height to the root as it changes, lets the header scroll with the page where it would cover
  more than a third of the screen with its bars put away, and scrolls a part the address names clear
  of it once, where the browser's jump left it under the header. It takes a `signal` and returns the
  function that takes it down, which leaves the kit's estimate of the reference header's room.
- **React.** `ThemeSwitch` checks System by default, so a switch no script attaches shows a choice.
  The attach function still checks the stored choice before the switch shows.
  `useKeptFocus(target, options)` returns a ref for the part over `keepFocus`, which reads its
  target and options as the control goes. `toolsRoom` says a collapsed theme switch whose button
  drops under its name needs a copy of its name and button in the room. A field's error, a stepper's
  range error, a choice's figure and gloss, a copy button's name and a callout's tone word write
  their space outside the hidden span. A callout's `prefix` is trimmed and given its space the same
  way.
- **Docs.** The reference's Content pages section shows a page's contents, its script, its React use
  and its limits, and no longer says the kit draws no table of contents. Decision records 42 to 47
  set out the piece, its 64rem line, its link back, its top-level marks, why it has no hook and why
  it measures in rem, and record 17 notes the gutter. The reference's App frame section says what a
  picture draws, that a button's panel outside a container that spaces what it holds stands in a
  `dk-stack`, that a picture of a page, a band or a sheet gets no room from what holds it on the
  sides it runs to, and how to name an inert picture, with a stepper at its limit and a waiting
  control as a bare child of a flow as limits. The theme switch's markup checks System. Decision
  records 39 to 41 set out the switch's markup, a panel beside its button and the room around a
  picture. The reference sets out `keepFocus` under Moving focus after a change, with its support
  limits, and counts a watched part's landing among the places a request finds focus free. Decision
  record 48 holds its design, record 20 notes the hook, and the accessibility statement adds the
  steps that check it on the phones by hand. The reference sets out a waiting line drawn with the
  first HTML under A part of the page that is loading: a status per line, a last line that says to
  reload, a `<noscript>` line after them, and a page that keeps the element until its content draws
  and hydrates rather than drawing it again. Decision record 38 holds that rule, and the
  accessibility statement adds the steps that check what a screen reader says of it by hand. The
  reference's new section, A widget in a shadow root, shows how a widget loads the sheets into its
  root, writes its container `dk-widget dk-look` and sets its own values, how a host page themes a
  widget whose container leaves the class out, and the parts of the kit that stay the page's.
  Decision records 49 and 50 set out the tokens on the host and the container, and a widget's
  lengths following the host page's root size. The reference sets out the explainer's end room
  beside the content page's, and says an explainer that keeps the room folds a hidden link's step
  into it. It says an empty room holds one row, so only a room handed a copy of the switch's name
  and button keeps the strip's height when the button drops under the name. It lists
  `--dk-eyebrow-font`, `--dk-eyebrow-color`, `--dk-band-heading-size` and `--dk-breadcrumb-font`
  among the properties a page sets. Its Eyebrows section says where a page sets an eyebrow's face
  and color and which colors hold their contrast, and the display face's example sets
  `--dk-band-heading-size` to the page title's size. Its removable chips, field errors, callouts,
  rows, numerals, table details and copy buttons write the space outside the hidden span. Its card
  that leads nowhere holds a mark, and says it is hidden from a screen reader with
  `aria-hidden="true"`, holds its glyphs in a `span` or a drawing in `currentColor`, gives that
  `span` `dir="ltr"` where its glyphs read left to right in a tile written right to left, and is
  given to every card in a list or none. Its Site header section shows the pinned header, its
  script, its React use, where it lets go and what a page drops when it takes the class, and says
  what the header prints, and it lists `--dk-sticky-top` among the tokens. Decision record 37 sets
  out why the header is measured. The reference's hero section shows a hero with no picture, and
  says that a hero with no picture writes a command or a note in its words' stack. It has a
  Breadcrumb section with the markup. Record 13 gives the raises of `components.css` and
  `tokens.css`, and the entries of `keepFocus` alone and `useKeptFocus` alone.

## 0.9.11

The code, styles and types of `0.9.11-rc.6`, so a page on that prerelease changes nothing. No public
token is added or renamed since 0.9.10. The theme script is unchanged since 0.9.10, so
`themeScriptHash` is the same. size-limit holds the budgets `0.9.11-rc.6` held, and every figure is
the one it gives.

For a page coming from 0.9.10, the release adds a small text button, a button that fills its
container, and a label inside a button, a pill or a tab so a long word breaks inside it on a phone.
Every text button stands at its words' width, a plain button centers words that wrap, and a button
for the current page or step, and a selected tab or one for the current page or step, show the
default arrow. A row can be a button, a list of options acts at once, choices can be cards with a
figure, a file field and a drop zone are drawn from the kit's classes, and a field takes a short or
full measure. A tile can lead nowhere, hold actions or carry a picture across its top, and a card
can be covered by one link, rounded with `--dk-covered-radius`. A page gains a description list,
figures of one width, muted words, an eyebrow kept as written, removable filter chips, tab rows on a
column's edges or a padded container's rule, a detail under a table's header, a one-line command
with its copy button, tabs in a code block's head, a band's heading with its action, a hero's third
part, such as an install command, a display face, weight and title sizes, a face for pills, and a
picture shown in one theme alone. A site's header holds its tools, such as the theme switch, on the
brand's row and its pages behind a button at a large text size on a phone, a footer can stand at the
foot of a short screen, a page can hold the room of a part a script draws after it, and an `img` or
a `video` fits its column. Every tab row fits more tabs to a line on a phone. The theme switch's
collapsed button keeps one size whatever the choice and rests as a quiet button does, and a screen
reader hears a collapsed switch as its button alone. A page can newly set `--dk-tabs-rule-inset`,
`--dk-tile-picture-height`, `--dk-display-font`, `--dk-display-weight`, `--dk-page-title-size`,
`--dk-hero-title-size`, `--dk-pill-font` and `--dk-covered-radius`. The controls gain
`attachSitePages`, React gains `useSaid`, polite words that settle wait out their settle behind firm
words, and a new `./arrival-presses` entry starts the presses for focus on arrival. The kit's site
has moved to its own address, https://design-kit.dev.

- **Upgrading.** A page on 0.9.10 changes these where they apply.
    - The advice 0.9.9 gave, to import `focusOnArrival` or `useArrivalFocus` in the entry chunk, is
      dropped by a production build that shakes out unused imports, such as Vite, Rollup, webpack or
      esbuild. The import goes with the listeners that note a visitor's presses, so the press that
      loads the first lazy view brings no focus. Write
      `import '@jasonsdevspace/design-kit/arrival-presses';` in the entry in its place, in markup
      and in React alike.
    - A `dk-button-text` is now as wide as its words and stands at its column's start, rather than
      stretching across a grid or flex column with its words in the middle, and sets words that wrap
      at its start. A plain button centers words that wrap on each line. A `dk-button` with
      `aria-current="page"` or `"step"` takes `cursor: default` and drops the cues of a press, as an
      off button does, and a tab with `aria-selected="true"`, `aria-current="page"` or `"step"`
      takes the arrow too.
    - A `dk-page`'s last piece in sight gains a band's room and the footer's step as its margin, so
      a page that added its own room at a content page's end can drop that rule.
    - A page that wrote its own effect to say a line from state, saying nothing for empty words and
      dropping words still waiting, can drop it for `useSaid`. A page that wrapped a field to set
      the measure for a short answer can drop the wrapper and its rule for `dk-field-short`, or
      `measure="short"` in React.
    - A summary with no padding of its own grows from one line to the target, every summary is at
      least the target wide, and a heading that is a summary's child draws inline, on the marker's
      line. Padding a page sets for its summary in rules outside any layer, or in a layer after the
      kit's, keeps it.
    - A page that wrote its own `max-width` rule, or sized its pictures down, to fit a phone can
      drop it. Once its file arrives, an `img` or a `video` with a `width` and a `height` takes the
      file's shape, so a box of another shape, such as a square avatar of a 4:3 photo with
      `object-fit: cover`, sets its height in CSS. A picture given a `height` alone keeps it, so one
      wider than its column narrows out of shape, and takes a `width` as well. A picture inside a
      flex item or a table cell sized by its content now shrinks with it rather than overflowing,
      and a page that wants it held gives it a `min-width`.
    - A heading or a paragraph among a row's words keeps no margin or line height of its own.
    - A button, a link drawn as a button, a pill or a tab whose words may hold a word too long for a
      phone, such as a name from a file, writes its words in a `dk-button-label`, `dk-pill-label` or
      `dk-tab-label` span, so the word breaks inside the piece. The React `Button` writes it around
      words alone. A button with an icon, a fragment or another element among its words writes the
      span around the words itself. Markup without the span draws as before, but a pill that wraps
      onto several lines, with the span or without, keeps corners of half the target. A test that
      reads a React button's inner markup, or a page rule on a button's first child or on
      `.dk-button > *`, now finds the span.
    - On a phone every tab pads its sides by `--dk-space-2`, and each still keeps the target.
    - A theme switch written by hand adds `aria-hidden="true"` to its `.dk-theme-switch-name` and
      moves its note inside `.dk-theme-switch-choices`, after the choices. One drawn by
      `ThemeSwitch` needs no change.
    - The theme switch's collapsed button rests on the control's edge with no ground and takes the
      pressed look only while its list is open. A hero's `h1` written outside a stack now takes the
      display size on a phone, where it kept the browser's own size, and a title's lines are
      balanced.
    - A site's header written with its tools in a `dk-site-header-tools` section before the nav, and
      its pages' list as a popover of a `dk-site-pages-button`, stays short at a large text size on
      a phone. One left as it was draws as before.
- **React.** `Button` takes `small` on a text button that is not quiet, and `full` on a button that
  is not a text button. `ChoiceField` takes `cards`, and a choice in cards takes `figure`.
  `CopyButton` takes `waits`, so the button keeps its room while it waits. Every field takes
  `measure`, `'short'` or `'full'`. `useSaid(words, options)` says its words on the nearest
  `StatusProvider`'s line each time they change. `Button` writes words alone in a `dk-button-label`,
  and `ThemeSwitch` hides its visible name from a screen reader and puts its note inside the group,
  after the choices.
- **Package.** size-limit, run over a build at the `design-kit-v0.9.10` tag and over this release,
  gives `components.css` at 50,551 bytes, up from 42,850, `tokens.css` at 8,003, up from 7,628, and
  `base.css` at 3,810, up from 3,470. Every function of the controls is at 19,055 bytes, up from
  18,627, `attachTable` alone at 1,298, up from 1,263, `attachForm` alone at 6,946, up from 6,896,
  the status hooks alone at 2,249, up from 2,185, the status hooks with the focus pair at 4,042, up
  from 3,974, and the same with `useArrivalFocus` at 6,167, up from 6,106. The presses imported
  bare, an entry 0.9.10 did not have, send 1,780 bytes within 2 KB. Every other figure is the one
  0.9.10 gives. Since 0.9.10 the limit of `components.css` rose from 42.25 KB to 49.5 KB, of
  `tokens.css` from 7.75 KB to 8 KB, of `base.css` from 3.5 KB to 3.75 KB, of every function of the
  controls from 18.25 KB to 20.25 KB, and of the status hooks with the focus pair and
  `useArrivalFocus` from 6 KB to 6.75 KB, each as record 13 gives.
- **Docs.** The package README's links pinned to a tag, and the reference's own link to the
  accessibility statement, point at the `design-kit-v0.9.11` tag. Record 13 gives the figures as
  0.9.11 released them.

## 0.9.11-rc.6

A covered card's press area stops at the card's rounded corners. A page rounds a covered card with
`--dk-covered-radius`, which sets the corners of the card and of its press area together, and no box
between the card and its link changes. Upgrading names what a page on 0.9.11-rc.5 that rounded a
covered card with `border-radius` changes. The footer page's example writes a site's header as the
reference now has it. No public token is added or renamed. The one property a page can newly set is
`--dk-covered-radius`. The theme script is unchanged, so `themeScriptHash` is the same. size-limit
holds the budgets 0.9.11-rc.5 held. `components.css` is within 49.5 KB, at 50,551 bytes, up from
50,492. `tokens.css` is within 8 KB, at 8,003 bytes, up from 7,886. Every other figure is the one
0.9.11-rc.5 gives.

- **Upgrading.** A page on 0.9.11-rc.5 that rounded a covered card with `border-radius` sets
  `--dk-covered-radius` to one length in its place, and drops any radius it set on the link. A
  tile's link now keeps square corners, so its own ring, which shows where a browser has no
  `:has()`, is square.
- **Tokens.** `--dk-covered-radius` is registered as one length, so a value in em is worked out on
  the card and the cover takes the card's size beside smaller words.
- **Sheets.** `--dk-covered-radius` sets a `dk-covered` card's `border-radius` and its cover's, so a
  press past a rounded corner follows nothing outside a tiles list too. It defaults to square
  corners. A piece that rounds itself, such as a tile, keeps its own radius, a covered card set
  deeper inside a tile takes the property, and no box between the card and its link changes. The
  link stays square.
- **Docs.** The reference lists `--dk-covered-radius` among the properties a page sets, says it
  takes one length in place of a covered card's `border-radius`, and says that on a card with an
  edge the press area follows the card's outer curve inside the edge. The footer page's example
  writes its header's pages behind the Pages button, the list its popover.

## 0.9.11-rc.5

A page can set the height of a picture across a tile's top. A link can cover a card, so a press
anywhere on the card follows it, with the ring drawn around the card and the card's other links
above it. A code block's head can hold tabs between its title and its copy button. A hero can hold a
third part, such as an install command. A page can set a display face and weight for its titles, the
sizes of a page's and a hero's title, and a pill's face, such as the mono face for chips that name
code. The theme switch's collapsed button rests as a quiet button does, and a screen reader hears a
collapsed switch as its button alone. A site's header keeps most of a phone's screen for the page at
a large text size, with its pages behind a button and its tools on the brand's row, and the controls
gain `attachSitePages`, which closes those pages. Upgrading names what a theme switch written by
hand changes, and how a site's header is written to stay short. No public token is added or renamed.
The properties a page can newly set are `--dk-tile-picture-height`, `--dk-display-font`,
`--dk-display-weight`, `--dk-page-title-size`, `--dk-hero-title-size` and `--dk-pill-font`. The
theme script is unchanged, so `themeScriptHash` is the same. size-limit holds the budgets
0.9.11-rc.4 held but one, whose limit rises. `components.css` rises from 47.75 KB to 49.5 KB, the
step record 13 gives for this release's rules, and is within it, at 50,492 bytes, up from 48,824.
Every function of the controls is within 20.25 KB, at 19,055 bytes, up from 18,763. Every other
figure is the one 0.9.11-rc.4 gives.

- **Upgrading.** A theme switch written by hand adds `aria-hidden="true"` to its
  `.dk-theme-switch-name` and moves its note inside `.dk-theme-switch-choices`, after the choices.
  One drawn by `ThemeSwitch` needs no change. A site's header written with its tools before the nav
  and its pages' list as a popover of a pages button stays short at a large text size on a phone.
  One left as it was draws as before.
- **Sheets.** `--dk-tile-picture-height` sets a picture's height across a tile's top in tiles in
  columns, an `img` or a `video` filling it cropped. A card covered by one link takes `dk-covered`,
  its one main link `dk-cover` and each other link or button on it `dk-above-cover`. The link's box
  reaches over the card, the card draws the link's ring around itself where the browser knows
  `:has()`, and a raised link keeps its own press and ring. Tabs in a `dk-code-head` take the room
  its title and copy button leave, so their rule reaches the button, and a button wrapped under the
  rule keeps to the head's end. A head with a title alone is unchanged. A third part written after a
  hero's picture stands after the picture on a phone and, from 48rem, under the words beside the
  picture, the words and the part centered on the picture together, so the order read and reached by
  the keyboard is the order written. Only the parts in sight are counted, and a `script`, `style`,
  `template` or `link` is no part, so a visually hidden heading, a `hidden` child or a script leaves
  a hero of two parts as it was. A page's, an explainer's, a band's and a hero's title, an `h1` in a
  stack and a band's heading draw in `--dk-display-font` at `--dk-display-weight` where a page sets
  them, and in the face around them at the heading's weight otherwise. A page's, an explainer's and
  a band's title take `--dk-page-title-size`, and a hero's title `--dk-hero-title-size` at every
  width, where a page sets them. Both sizes take a length, or a `clamp()`, `min()` or `max()` of
  lengths. A title's lines are balanced. A hero's `h1` written outside a stack now takes the display
  size on a phone, as the reference already said a hero's title does, where it kept the browser's
  own size. A chip, a link pill and a removable chip draw in `--dk-pill-font` where a page sets it,
  and in the face around them otherwise. The collapsed theme button rests on the control's edge with
  no ground and takes the pressed look only while its list is open, in forced colors too. A site
  header's `dk-site-pages-button` shows under 20rem in place of the pills, with the pills' list as
  its popover, which opens under the button over the page and takes the pressed look on the button
  while it is open, in forced colors too.
- **Controls.** `attachSitePages`, which closes a site header's pages when focus leaves the button
  and the list, when the button goes out of sight and when a page is picked, a router's in-place
  pick included.
- **React.** `ThemeSwitch` hides its visible name from a screen reader, since the button and the
  group both take it through `aria-labelledby`, and puts its note inside the group, after the
  choices.
- **Docs.** The reference lists `--dk-tile-picture-height` under Properties a page sets and says
  under Tiles in columns when a page sets it. The reference's Tiles section gains A card covered by
  one link, with when a card should not be covered. The reference gains "A code block with tabs"
  under A copy button for a code block, with the panels sharing one container after the head, each
  block a region named by the title and its tab, and the copy button's source reading the chosen
  panel's block. A hero in the reference says where a third part stands and how it is read, with a
  `heroThird` example whose third part is a command with its copy button. The reference lists the
  display face, weight and title sizes among the properties a page sets, and A hero says where a
  page sets them. The reference lists `--dk-pill-font` among the properties a page sets, and the
  Pills section says where a page sets it. The reference's Theme switch section says where the note
  goes and why the name is hidden, so a switch written by hand puts them the same way. The
  reference's Site header section writes the tools before the nav and the pages behind a button, and
  the Page chrome section names the site header.

## 0.9.11-rc.4

A row can be a button, and a list of options draws rows that each act at once. A choice field
can draw its choices as cards, each with a figure a visitor compares. A file field draws the native
file input as a kit button, and a drop zone draws where a file can be dropped, so an upload page
draws both from the kit's classes alone. No public token is added or renamed, and nothing a page
already writes draws differently. The theme script is unchanged, so `themeScriptHash` is the same.
size-limit holds the budgets 0.9.11-rc.3 held but one, whose limit rises. `components.css` rises
from 46.25 KB to 47.75 KB, the step record 13 gives for this release's rules, and is within it, at
48,824 bytes, up from 47,229. Every other figure is the one 0.9.11-rc.3 gives.

- **Sheets.** A `button.dk-row` is a row across what holds it, as wide as a link row in a list or a
  table's cell, with its ring inside it, or outside as a tile, its title underlined under a pointer
  and while pressed, `LinkText` in forced colors, and drawn off when disabled or marked
  `aria-disabled`. `dk-rows-options` beside `dk-rows` draws a list of options, each row a link or a
  button in the accent at the small size, with no rule between rows, a count at the end in the muted
  color, and the title underlined after the keyboard too. `dk-choices-cards` beside `dk-choices`
  draws each choice as a card in columns that wrap, one on a phone, with its title, a figure in
  `dk-choice-figure` in the mono face with figures of one width, and its hint, one under another. A
  press anywhere on a card chooses it, the chosen card stands on the highlight with an edge twice as
  thick in the accent, or `Highlight` in forced colors, and the ring goes around the card in place
  of its control's. Checkboxes take the same cards. `label.dk-button.dk-file` holding an
  `input type="file"` lays the input over the whole button out of sight, so a click anywhere on the
  button opens the chooser, and draws the ring on the button when the keyboard reaches the input. A
  disabled input draws the button off, in GrayText in forced colors. In a field the button keeps its
  words' width. `dk-drop` is edged in a dashed line in the control color, inset as a panel is, with
  its words and its button in a row that wraps. A page marks it with `data-over` while a file is
  dragged over it, and its edge turns solid in the accent on the highlight, solid in Highlight in
  forced colors. A zone whose input is disabled is drawn off as a disabled field is, its edge in
  GrayText in forced colors, and keeps that look whatever the page marks.
- **React.** `ChoiceField` takes `cards`, which never goes with `row`, and a choice in cards takes
  `figure`, written after its word with a comma only a screen reader reads, before its hint.
- **Docs.** The reference gains "A list of options", on when it fits over a radio group, and the
  Rows section says a row may be a button, ending in a sign in a plain list. The reference gains
  "Choices as cards" under Choice fields, with when a plain list of choices fits better, and the
  `ChoiceField` table gains `cards` and a choice's `figure`. The reference adds a file field and a
  drop zone under Fields. A file field is named by the field's label and the button's words, the
  chosen file's name is read as the input's value, and a page that keeps the file shows its name
  beside the button and in no description or live region. A file field takes no busy state, so a
  page shows an upload's progress in its status line. A drop zone is written in a `dk-field`
  wherever it sits, always holds a file field, the way in for a visitor who cannot drag, takes no
  focus and no role, and its words come before the button. The reference gives the page's handler,
  which takes only a drag that holds a file while the zone's input is not disabled, and counts each
  `dragenter` and `dragleave` so the mark holds while a drag crosses the zone's words or its button.
  It gives the two lines that keep a file let go outside the zone from opening in the browser, and
  the page says what it did with a dropped file in its status line.

## 0.9.11-rc.3

A button, a pill and a tab can write their words in a label of their own, so a long word such as a
name from a file breaks inside the piece on a phone rather than widening the page. A pill can be a
removable chip, a button that takes a filter away, so a results page draws the filters that are on
from the kit's classes alone. A tab row can set its words on its column's edges, a row on a
container's rule reaches through the padding at the container's foot, and every tab row fits more
tabs to a line on a phone. The theme switch's collapsed button and its open list keep one size and
place as the choice moves, in a site's header and in a demo's strip. Upgrading names the label a
page writes where a word may be too long for a phone, and what changes for a test or a rule that
reads a button's inner markup. No public token is added or renamed, and a page can set a new
property, `--dk-tabs-rule-inset`. The theme script is unchanged, so `themeScriptHash` is the same.
size-limit holds the budgets 0.9.11-rc.2 held but one, whose limit rises. `components.css` rises
from 45.5 KB to 46.25 KB, the step record 13 gives for this release's rules, and is within it, at
47,229 bytes, up from 46,378. Every function of the controls is within 20.25 KB, at 18,763 bytes, up
from 18,717. Every other figure is the one 0.9.11-rc.2 gives.

- **Upgrading.** A button, a link drawn as a button, a pill or a tab whose words may hold a word too
  long for a phone, such as a name from a file, writes its words in a `dk-button-label`,
  `dk-pill-label` or `dk-tab-label` span, so the word breaks inside the piece. The React `Button`
  writes it around words alone. A button with an icon, a fragment or another element among its words
  writes the span around the words itself. Markup without the span draws as before, but a pill that
  wraps onto several lines, with the span or without, keeps corners of half the target. A test that
  reads a React button's inner markup, or a page rule on a button's first child or on
  `.dk-button > *`, now finds the span.
- **Sheets.** `dk-button-label`, `dk-pill-label` and `dk-tab-label` break a word wider than the
  piece, and a piece that holds its label is never wider than what holds it, while a frame that
  sizes it by its content keeps a short word whole. A labeled chip or link pill wraps on a wide
  screen too. A pill's corners are at most the target's half, so a pill that wraps keeps its words
  clear of them, and a pill of one line stays round. A dock's main action beside a compact one
  breaks a word wider than the dock inside its label. A `button.dk-pill` stands on the highlight
  with an accent edge and a muted × after its words, the field height, and the target on a phone and
  in an app's frame, a tab bar's page and their dialogs. A pointer or a press underlines the words
  in its `dk-pill-label`, which forced colors keep. `dk-tabs-flush` beside `dk-tabs` reaches past
  its column by a tab's padding, held at 16px, so the first and last words of each line meet the
  column's edges in either direction of writing, a short first or last word on a phone keeps to the
  row's end, and a tab's focus ring is drawn inside it, above the chosen line, in the selection's
  text in forced colors. `--dk-tabs-rule-inset`, set to the padding a container keeps at its foot,
  lets a row with `dk-tabs-on-rule` reach down through it to the container's rule. On a phone every
  tab pads its sides by `--dk-space-2`, and each still keeps the target. The collapsed button, in a
  site's header and in a strip under 20rem, is an inline grid that sets its words one over another,
  hides the words not chosen and centers the chosen one, so it is as wide as the widest word
  whatever the choice. The button's text before the script, one word, still centers as the grid's
  one item.
- **Controls.** `attachThemeSwitch` writes every choice's word into the button, each as the switch
  writes it, and hides the words not chosen with `aria-hidden`, so the button is still heard as the
  switch's name and the choice. A switch that offers no radio for the choice saved keeps the word it
  last showed, or its first. Taking the switch down leaves the words in the button, and attaching it
  again writes them anew.
- **React.** `Button` writes its children in a `dk-button-label` when they are words alone, numbers
  and strings that are not all empty, and it is not an icon button. Its props do not change.
- **Docs.** The reference writes the label in its buttons, pills and tabs, says so under Buttons,
  Pills, Tabs, Icons and the dock's compact action, and states that a track a page makes narrower
  than a short word breaks it inside the button. Decision record 36 says why the label beat caps on
  each piece and a label that breaks anywhere. The reference adds removable chips under Pills: a
  `button` pill in a named `.dk-pills` list, its words in `dk-pill-label`, its name written out of
  sight before them, such as "Remove brand Acme", and its × hidden from a screen reader. It says
  where focus goes once a chip is gone, to the chip that takes its place, then the one before, then
  the heading, asked with `moveFocus` given a function that looks the list up again once the change
  is drawn. The reference adds "A tab row on its column's edges", names the inset in "A tab row on
  its container's rule" and in the properties a page sets, and says a tab pads by a smaller step on
  a phone. The reference's Site header and Keeping a part's room sections say the room copy's button
  holds the choice word that draws widest in the page's font, which is not always the word with the
  most letters. Theme switch says the collapsed button is as wide as the widest word with the chosen
  word in its middle, so it keeps one size and place as a native select does, and Page chrome says a
  theme switch in `toolsRoom` puts the widest word on its button. Theme switch also says a page with
  React attaches the switch in an effect, which runs after hydration.

## 0.9.11-rc.2

An `img` or a `video` in a page's flow fits its column. A list of tiles holds cards that lead
nowhere, each a heading over its details, and a tile with actions, its words selectable text beside
a mail link and a copy button. A command can stand on one line with its copy button at its end, in
one frame, the button keeping its room while it waits. A band's heading can hold its action at the
end of the row with `dk-band-split`. A site's header holds its tools, such as the theme switch,
after its pages. A link hidden until focus in a tab bar page shows at its words' width when it takes
focus. A table's header can hold a detail under its words, and a cell can step back. Polite words
that settle wait out their settle behind another part's firm words, and a part's polite words that
give way to firm words drop its own words held for the line. Upgrading names the rule a page can
drop, and what changes for a picture that sets its own size or sits in a flex item or a table cell.
No public token is added or renamed. The theme script is unchanged, so
`themeScriptHash` is the same. size-limit holds the budgets 0.9.11-rc.1 held but for three, whose
limits rise. `components.css` rises from 44.25 KB to 45.5 KB, so it keeps at least the median
piece's room over this release's rules, and every function of the controls rises from 18.25 KB to
20.25 KB and the status hooks with the focus pair and `useArrivalFocus` from 6 KB to 6.75 KB, each
the size and a tenth more rounded up to the next quarter of a kilobyte, as record 13 gives.
`components.css` is within 45.5 KB, at 46,378 bytes, up from 44,977, and `base.css` within 3.75 KB,
at 3,810, up from 3,610. Every function of the controls is within 20.25 KB, at 18,717 bytes, up from
18,656, `attachForm` alone within 8 KB, at 6,946, up from 6,896, the status hooks alone within 2.25
KB, at 2,249, up from 2,199, the status hooks with the focus pair within 4 KB, at 4,042, up from
3,993, and the same with `useArrivalFocus` within 6.75 KB, at 6,167, up from 6,123. Every other
figure is the one 0.9.11-rc.1 gives.

- **Upgrading.** A page that wrote its own `max-width` rule, or sized its pictures down, to fit a
  phone can drop it. Once its file arrives, an `img` or a `video` with a `width` and a `height`
  takes the file's shape, so a box of another shape, such as a square avatar of a 4:3 photo with
  `object-fit: cover`, sets its height in CSS. A picture given a `height` alone keeps it, so one
  wider than its column narrows out of shape, and takes a `width` as well. A picture inside a flex
  item or a table cell sized by its content now shrinks with it rather than overflowing, and a page
  that wants it held gives it a `min-width`.
- **Sheets.** The base caps an `img` or a `video` at its container's width, and one with a `width`
  attribute not in percent takes an automatic height, so it keeps its shape as it shrinks. The ratio
  its attributes give holds its room until the file arrives, and the file's own ratio holds after.
  One narrower than its column keeps its own size, and a `height` given alone or beside a `width` in
  percent is kept. A heading or a paragraph among a row's words keeps no margin or line height of
  its own, so in a `div.dk-row` in a list of tiles, its words an `h3.dk-row-title` and
  `p.dk-row-detail` in a `div.dk-row-text`, each line of a card stands as tall as a line of a link
  tile. A quote or any other piece a page puts among a row's words keeps its own spacing. A copy
  button marked `data-waits` keeps its room, out of sight, while it waits hidden for its script on a
  screen where script runs, so a tile or a row does not grow or move when the button shows. Without
  script and on paper it takes no room, and a copy button with no mark takes none, as before.
  `dk-command` holds one command in a code block with its copy button at the end of its line, in one
  frame on a code block's ground, the button wrapping under the command where the line has no room
  for both. The command scrolls inside its block rather than widen the page, with a code block's
  shade at the end it scrolls toward, and the block drops its own ground and edge, so forced colors
  draw one edge, the frame's. `dk-band-split` sets a heading's stack and its action on one line
  across what holds it, rather than held to the measure, the action at the end and centered on the
  stack, and puts the action under the heading at the step of what holds the row, a band's or a
  page's, a panel's or a dialog's, where the two do not fit. Its heading is at a band heading's
  size. It sits on an element inside a band, a content page, a panel or a dialog, or on the band
  itself, where it takes a band's step, and what it holds keeps no margin and breaks a word too long
  for the line. `dk-site-header-tools`, a section after the header's nav, holds a site's tools a
  target tall at the row's end, and under 40rem, as on a phone, takes a row of its own after the
  pages, at that row's start. At 40rem and wider the tools follow the pages and wrap with them. In
  the section the theme switch is collapsed at every width to its name and one button a target tall,
  which opens the choices as the strip's collapsed switch does, and the button drops under the name
  where the two do not fit side by side. A room copy of the switch beside it, its longest word on
  the button and no choices, shares its place and stays, so the section is one width before the
  script and after it, whatever choice the button names. In a header with tools `dk-site-brand`
  keeps the free room after it, so the pages and the tools pack at the row's end, and a header with
  no tools draws as before. The open list hangs from the button, so it stays under it when the
  button drops. The collapsed button's look moves into the switch's own rule and the open list's box
  into one rule the strip and the header share, so a group given a box elsewhere opens no popover,
  and the section does not print. A focused `dk-hidden-until-focus` written as a direct child of a
  `dk-tabbar-page` starts at the column's start at the width of its words and padding, as it does in
  a footer page, rather than stretching across the column.
- **Controls.** `attachCopyButton` clears `data-waits` as it shows the button, so a button taken
  down, or hidden again on purpose, takes no room. Polite words said with a settle while another
  part's firm words are on the line wait out their settle before they are said, rather than being
  read as soon as the line is free, so a count still changing is heard once, after it holds still.
  Where the line is still not free when the settle ends, they are held and said once it is. Polite
  words that settle, said while another part's firm words settle, are held and said after them
  rather than dropped. A polite notice given as a function with a settle waits out its settle the
  same way. A part's polite message that gives way to firm words said in the same moment or still
  settling drops the part's own words of its kind held for the line, whether said at once or with a
  settle, so a count is never read at a value it has moved on from. Another part's held words are
  left as they are. Polite words held behind firm words still settling are said once those firm
  words are taken back.
- **React.** `CopyButton` takes `waits`, which writes `data-waits` on the button so it keeps its
  room while it waits. `useStatus` and `useSaid` say polite words that settle, and drop held words,
  the same way.
- **Docs.** The reference's section The sheets says how a picture or a video fits its column and
  where that stops. Its Tiles section shows a card that leads nowhere, with no sign and no stop for
  the keyboard, kept in a list apart from link tiles, and a tile with actions beside a link tile, a
  `div.dk-row` with an address, a mail link and a copy button marked `data-waits`. Its Copy button
  section says what the mark does, shows `waits` in React, and shows a copy button beside a command,
  its block named by a hidden span, its button marked `data-waits` so nothing below moves when it
  shows. The code head's example marks its copy button `data-waits` too, so the head is as tall
  before the button shows as after. The reference gains A band's heading with its action after A
  hero, and Split rows says when to use `dk-band-split` over `dk-split`. Its Site header section
  shows the tools' markup and says how the room copy sizes the section, that it holds no choices so
  `attachThemeSwitch` leaves it unattached, and what a visitor meets where the page's script never
  runs. Theme switch and Keeping a part's room name the header too. Its tab bar section says a link
  hidden until focus shows at its words' width rather than the column's. Its section A pinned first
  column shows a player's total and a round not yet counted as a `dk-note` under the header's words,
  and a cell such as Out muted with `dk-muted`, in a new example. Its status line section says
  polite words that settle wait out their settle as well, and are held behind firm words settling.
  Record 13 gives the raises of `components.css`, of every function of the controls and of the
  status hooks with the focus pair and `useArrivalFocus`.

## 0.9.11-rc.1

A page can hold the room of any part a script draws after it, as the strip holds its switches'.
Words can take the muted color at the size around them, and an eyebrow can keep its words as
written. A page that ends in a footer can hold that footer at the foot of a short screen, and a
content page ends on a band's room before the footer. A description list has a piece of its own, and
a figure among words can take figures of one width. A picture drawn in a light and a dark version
can show each in its own theme alone. A React page says a line worked out from its state with a hook
of the kit's. A summary without padding of its own stands at least the target tall, and every
summary at least the target wide. A field takes a named measure, short or full, as a class or as a
React prop. The README opens with the kit's mark and gives the theme script a section of its own.
Upgrading names the rule, the effect and the wrapper a page can drop, and how a summary changes. No
public token is added or renamed. The theme script is unchanged, so `themeScriptHash` is the same.
size-limit holds the budgets 0.9.11-rc.0 held but for the three sheets, whose limits rise,
`tokens.css` from 7.75 KB to 8 KB, `base.css` from 3.5 KB to 3.75 KB and `components.css` from 42.5
KB to 44.25 KB, so each keeps at least the median piece's room over this release's rules, as record
13 gives. `tokens.css` is within 8 KB, at 7,886 bytes, up from 7,628, `base.css` within 3.75 KB, at
3,610, up from 3,470, and `components.css` within 44.25 KB, at 44,977, up from 43,436. Every
function of the controls is within 18.25 KB, at 18,656 bytes, up from 18,627, `attachTable` alone
within 2.25 KB, at 1,298, up from 1,263, the status hooks alone within 2.25 KB, at 2,199, up from
2,185, the status hooks with the focus pair within 4 KB, at 3,993, up from 3,974, and the same with
`useArrivalFocus` within 6 KB, at 6,123, up from 6,106. Every other figure is the one 0.9.11-rc.0
gives.

- **Upgrading.** A `dk-page`'s last piece in sight gains a band's room and the footer's step as its
  margin, so a page that added its own room at a content page's end can drop that rule. A page that
  wrote its own effect to say a line from state, saying nothing for empty words and dropping words
  still waiting, can drop it for `useSaid`. A page that wrapped a field to set the measure for a
  short answer can drop the wrapper and its rule for `dk-field-short`, or `measure="short"` in
  React. A summary with no padding of its own grows from one line to the target, every summary is at
  least the target wide, and a heading that is a summary's child draws inline, on the marker's line.
  Padding a page sets for its summary in rules outside any layer, or in a layer after the kit's,
  keeps it.
- **Sheets.** `dk-room-copy` on the wrapper of a part's copy holds the part's room unseen and out of
  reach until the part comes, by the strip's own room copy rules, whatever a page's own rules show.
  Without script the copy takes no room. `dk-muted` sets the muted color and nothing else, so a line
  at the body size, a lead as `dk-lead dk-muted` or a section's paragraph is muted with no rule of a
  page's own, and a link inside keeps the accent. `dk-eyebrow-as-written` on an eyebrow keeps its
  words' case and spaces them as the text the eyebrow sits in, so a version reads as npm writes it,
  at the eyebrow's size, color, weight and steps. `dk-footer-page`, on the `body` or a script's
  root, makes a column at least `100svh` tall whose `main` grows, so a short page's footer stands at
  the screen's foot and a long page's follows its content with nothing pinned. A link hidden until
  focus in the column shows at its words' width. In a picture and on paper the column is as long as
  what it holds. `dk-page` ends on `--dk-band-room`, `--dk-space-7` until a page sets it, before the
  footer, as a band does. The room is a margin under its last piece in sight, so the footer's step
  and a step out of sight fold into it, and a content page with no footer after it ends a footer's
  step further down than a band. A band last in the page keeps its own room and takes no more. A
  content page in a `dk-picture`, or one that is the picture, ends at its last piece, and one in a
  `dk-footer-page`, as its `main` or inside it, ends the same as anywhere else. `dk-terms` on a `dl`
  draws each term over its descriptions, the term at the medium weight and each description a small
  step under it with no indent, and rules its pairs apart in the line color, each pair in a `div`. A
  pair out of sight adds no rule and takes none away. The list carries no margin of its own and
  holds to the measure on a page, a band or a stack. `dk-figures` beside a note or a row's detail,
  or on a `span` around a figure, sets figures of one width, so a round that changes keeps the words
  after it in place and seats line up down a list. Nothing else changes, and a note, a detail or a
  field's mark without it keeps the font's own figures. `dk-only-light` and `dk-only-dark` hide an
  element in the other theme, read from the theme on the root, the system's scheme where the root
  names none, and the light theme on paper. The hidden one is out of the accessibility tree, the
  rule is important in the kit's layer, and the flow takes no step from a picture for the theme the
  root does not name. The base pads every `summary` above and below by half of what one line lacks
  of `--dk-target`, so it stands at least the target tall at any text size with its marker and words
  level. It gives every summary the target's width at least, and draws a heading that is a summary's
  child inline, on the marker's line. `dk-field-short` sets `--dk-field-measure` to 8rem and
  `dk-field-full` sets it to `none`, on a field's frame, or on each field inside what holds them, so
  a page that wrapped a field to set the measure for a short answer can drop the wrapper and its
  rule. A class on a field's frame wins over one on what holds it.
- **React.** `useSaid(words, options)` says its words on the nearest `StatusProvider`'s line each
  time they change, nothing for empty words, and drops its words, on the line or still waiting to
  settle or to be put on it, once the words change or empty, or its component unmounts. It takes
  `settle` and `polite`, read as the words change, and with no provider above it throws. Every field
  takes `measure`, `'short'` or `'full'`, which puts the class on the field's frame and never on the
  control. A field without it draws the same markup as before.
- **Docs.** The reference gains Keeping a part's room under Page chrome, and the strip's room links
  to it. It names `dk-muted` beside `dk-note`, and `dk-lead dk-muted` as the muted lead. Its
  Eyebrows example shows a version written as npm writes it beside the caps label. Its Page chrome
  section says where `dk-footer-page` goes and how it draws, and its Content pages section says
  where a content page ends. It gains Description lists, after split rows, notes and numerals, with
  an example, and names `dk-figures` under split rows, notes and numerals, and beside a row's
  figure. Its Theme switch section says how to write a pair of `dk-only-light` and `dk-only-dark`,
  to give both the same `alt`, and when a lazy picture is fetched. It names as support limits a pair
  standing a step low with no theme on the root or in the dark theme on paper, and a pair beside
  another piece out of sight, each avoided by writing the pair inside an element of its own. The
  flow's list of pieces that add no step names the picture. Decision record 32 lists the two classes
  among the pieces out of sight, with the same limits. The reference's Status line section and its
  list of exports name `useSaid`. Decision record 20 says a hook may act on a value a page gives it
  rather than return a function. Record 13 gives the raises of `tokens.css`, `base.css` and
  `components.css`. The reference gains Disclosures, after Callouts, and the callout example holds
  one. It names `dk-field-short` and `dk-field-full` beside `--dk-field-measure`, and the `measure`
  prop in each field's table. The README shows the kit's mark above its title, reads its checks
  badge from shields.io beside the version and license badges, and opens with the install command in
  a code block. Setup now holds only the install, the peers and the stylesheets, and the Vite
  plugin, the marker and Lightning CSS move to a new section, The theme script, after A first
  example.

## 0.9.11-rc.0

A text button can be small, for an action under a list, and every text button stands at its words'
width. A button can fill its container, and a plain button centers words that wrap on each line. A
button for the current page or step, and a selected tab or one for the current page or step, show
the default arrow. A page whose arrival views load in a later chunk starts the presses in its entry
through a new `./arrival-presses` entry, which a production build keeps. The kit's site has moved to
its own address, https://design-kit.dev. Upgrading names the line that replaces the import 0.9.9
advised. No public token is added or renamed. The theme script is unchanged, so
`themeScriptHash` is the same. size-limit holds the budgets 0.9.10 held but one. `components.css` is
within 42.5 KB, up from 42.25 KB, at 43,436 bytes, up from 42,850. A new entry holds the presses
imported bare within 2 KB, at 1,780 bytes. Every other figure is the one 0.9.10 gives.

- **Upgrading.** The advice 0.9.9 gave, to import `focusOnArrival` or `useArrivalFocus` in the entry
  chunk, is dropped by a production build that shakes out unused imports, such as Vite, Rollup,
  webpack or esbuild. The import goes with the listeners that note a visitor's presses, so the
  press that loads the first lazy view brings no focus. Write
  `import '@jasonsdevspace/design-kit/arrival-presses';` in the entry in its place, in markup and in
  React alike.
- **Sheets.** A `dk-button` with `aria-current="page"` or `"step"` takes `cursor: default` and drops
  the cues of a press, as an off button does: it does not move or lose its shadow when held, and a
  current accent button takes no underline under a pointer. A busy one still shows the wait. A
  button marked `"date"`, `"time"`, `"location"` or `"true"` keeps the hand, since it can still be
  pressed. A tab with `aria-selected="true"`, `aria-current="page"` or `"step"` takes the arrow too,
  while a pressed tab keeps the hand, since a press turns it off. A text button is now as wide as
  its words and stands at its column's start, rather than stretching across a grid or flex column
  with its words in the middle. `dk-button-small` beside `dk-button-text` sets the small text size
  and a least width of 1.5rem, so a short word keeps a 24 pixel target. A quiet Close keeps its ×
  centered, and its square, small or not. A text button in the app's dock still spans it, or grows
  as its main action, with its words centered, and a small one keeps its least width in a button
  grid. `dk-button-full` makes a button a block as wide as its container, for the one action of a
  panel or a body, with the accent, large and tall or without. A text button with it keeps its
  link's width. A plain button now centers words that wrap on each line, as it centers a single
  line, a link drawn as one included. A text button now sets words that wrap at its start, where a
  browser centered the lines of a `<button>`'s words, since it reads as a link.
- **React.** `Button` takes `small` on a text button that is not quiet, and its type refuses it on
  any other. It takes `full` on a button that is not a text button, and its type refuses it with
  `text`.
- **Package.** `./arrival-presses` imports the presses bare and exports nothing, with a declaration
  file that declares nothing, and the manifest lists it in `sideEffects`. size-limit holds it to
  2 KB, and it sends 1,780 bytes. The package's homepage is the site at https://design-kit.dev.
- **Docs.** "A button for the current page" says which pieces and values take the arrow and which
  keep the browser's link pointer. The reference's Buttons section documents `dk-button-small`, a
  text button's width and `dk-button-full`, and says several full buttons go in a `dk-actions`. The
  `buttons` example shows a small text button, and a full button in a raised panel. The reference
  gives the line that starts the presses under Theme switch and copy button, and What the package
  exports lists the `./arrival-presses` entry with no values. The README and the reference link to
  the site's pages at design-kit.dev rather than jasonsdevspace.com/design-kit/, and the README says
  a choice of theme made on design-kit.dev does not carry over to your site.

## 0.9.10

The code, styles and types of `0.9.10-rc.0`, so a page on that prerelease changes nothing. The
reference names how TalkBack with Chrome on Android reads a dialog as it opens. No public token is
added or renamed. The theme script is unchanged, so `themeScriptHash` is the same. size-limit holds
the budgets `0.9.10-rc.0` held, and every figure is the one it gives.

- **Docs.** The reference says TalkBack 17.1 with Chrome 158 on Android 17 reads everything in a
  dialog three times as it opens, for a `<dialog>`, modal or modeless, and a `div` with the dialog
  role, wherever focus lands, a limit of that pairing a page cannot work around. The accessibility
  statement's known limitations list it as well. The package README's links to the reference and the
  accessibility statement, and the reference's own link to that statement, point at the
  `design-kit-v0.9.10` tag.

## 0.9.10-rc.0

A dialog closed and opened again in one task moves into place again in every engine, and a page's
unit test can press on a design-kit dialog whose element has no `getAnimations`, as in jsdom,
without the dialog throwing. The reference says a table reads the way its frame does and where the
frame of a table set the other way opens, that a table wider than the paper loses its last columns
when printed, and names the step a page's own wrapper around a hidden-until-focus link keeps at the
end of a section that starts a formatting context of its own. No public token is added or renamed.
The theme script is unchanged, so `themeScriptHash` is the same. size-limit holds the budgets 0.9.9
held. Every function of the controls is within 18.25 KB, at 18,627 bytes, and `components.css`
within 42.25 KB, at 42,850. Every other figure is the one 0.9.9 gives.

- **Controls.** `attachDialog`'s open function works out the dialog's style before it opens, so a
  sheet's rise, a side panel's slide and a page's own entrance on a dialog play again in WebKit and
  Firefox when the page closes the dialog and opens it again in one task. Its press listener reads
  the dialog's animations only where the element has them, as its open function does, so a press
  no longer throws where the element has no `getAnimations`. jsdom has no layout and gives every
  box as all zeros, so there a press on the dialog with any coordinates counts as outside its box
  and closes it, and opening it needs `showModal` stubbed, since jsdom's dialog has none.
- **Docs.** The Tables section says a page sets `dir` on a table's frame or above it, not on the
  table, its head or body, a row or a cell, since the frame's shades and the edge it opens at
  follow the frame, so a pinned table set the other way can hide the shade at the frame's end.
  Words in a cell that read the other way go in a `<bdi>` or a `<span>` with their own `dir`, and a
  table already set the other way keeps the drawing it has, unspecified and not extended. The
  Tables section and the theme's print paragraph say a table shows whole on paper up to the
  paper's width, and that a table still wider once its figures and code wrap loses its last
  columns, since the kit does not scale it down, so a page can suggest printing it landscape or
  leave it to be read on screen. The `dk-hidden-until-focus` entry says a section that starts a
  formatting context of its own, such as one with `container-type: inline-size`,
  `display: flow-root` or an overflow other than visible, keeps the wrapper's step at its end,
  since margins do not collapse through it, so the next section or the footer starts a step lower.

## 0.9.9

A link can stay out of sight until it takes focus and then show where it stands, a dialog can come
in from the side, full height, as a list of filters, a site's navigation or a cart is drawn, and a
button marked `aria-current` is drawn as the current place, so a row of page numbers shows the open
page with no rule of the page's own. A piece out of sight, a link hidden until focused among them,
no longer adds a step or moves one. A code block, the titles of a code block and a table, and a list
of steps carry no margin of their own. A section that opens with a subheading puts it where any
first piece sits, and a button grid counts only the keys in sight when it picks its columns. A field
is as wide as its longest word in a frame that sizes itself by its content, and a choice or a
callout with a long word no longer widens the page on a narrow screen. A page can mark its own
padded column `dk-padded`, so the rows, an empty state and a theme switch in it start on the
column's line. A row, an empty state, a theme switch and a focused tile's ring in a table's first or
last cell stay inside the table's frame in every padded container, and a table's outer cells, its
pinned column and its frame's room for that column follow the table's `dir`, so a cell that reads
the other way keeps its words on its header's line. A message said on a status line is no longer
dropped because another part of the page spoke, and a live callout mounted with its words is read. A
page that keeps only the status line, or moves focus only after a change, no longer sends the code
that hears presses. A view that loads after a press compares focus with where it was at the press, a
focus request can land without scrolling the page, and focus handed back scrolls into view in WebKit
too. A dialog whose title takes `tabindex="-1"` opens on its title in every engine, and a tap on the
scrim while a dialog moves into place closes nothing. The kit's browser floor is Baseline widely
available, read on 2026-12-04: Chrome and Edge 125, Firefox 126 and Safari 17.5. The reference says
when a part waiting for its content may be named by its loading line, and the site's tests over the
pinned kit run in a job of their own. Upgrading names what a page and its tests change. No public
token is added or renamed. The theme script is unchanged, so `themeScriptHash` is the same.
size-limit holds the budgets 0.9.8 held but for the controls imported bare, which send nothing now,
so `focusOnArrival` alone takes that entry's place, and entries for the status hooks alone,
`useFocusAfterDraw` with `moveFocus`, `useArrivalFocus` alone, the status hooks with the focus pair,
the same with `useArrivalFocus`, and `Callout` alone join them, each with React left out. The limits
of `tokens.css`, from 7.25 KB to 7.75 KB, and `components.css`, from 38.75 KB to 42.25 KB, rise,
since this release's rules take each past its old one. Every function of the controls is within
18.25 KB, at 18,621 bytes, `attachTable` alone within 2.25 KB, at 1,263, `attachForm` alone within 8
KB, at 6,896, and `focusOnArrival` alone within 3.75 KB, at 3,791. The status hooks alone are within
2.25 KB, at 2,185, `useFocusAfterDraw` with `moveFocus` within 2.5 KB, at 2,352, `useArrivalFocus`
alone within 4.5 KB, at 4,171, the status hooks with the focus pair within 4 KB, at 3,974, the same
with `useArrivalFocus` within 6 KB, at 6,106, and `Callout` alone within 1 KB, at 1,003.
`tokens.css` is within 7.75 KB, at 7,628 bytes, `base.css` within 3.5 KB, at 3,470, and
`components.css` within 42.25 KB, at 42,843. The theme script stays within 1 KB of its own, at 757.

- **Upgrading.** TypeScript now refuses `aria-current` on `Button`, and `current` is the prop to
  use, such as `current="page"`. A page whose own rule draws a current `dk-button` can drop that
  rule. `dk-code`, `dk-code-title`, `dk-table-title` and `dk-steps` written outside a container that
  spaces what it holds no longer keep the browser's room above and below them. Write them in a
  `dk-stack`, or another container that spaces what it holds, to keep a step. A page that set their
  margins to nothing, or set the step under a hidden code head to nothing, can drop that rule. A
  page that hides a piece with `hidden="until-found"` sees it take its step where the browser reads
  the value and draws it as a box. Firefox before 139 and Safari before 26.2 hide an element marked
  so that the kit gives no display, such as a paragraph, while the kit still counts it. Importing
  `./controls` bare, or attaching any piece, no longer adds the listeners that note a visitor's
  presses. They start once `focusOnArrival` or `useArrivalFocus` loads, and a press made before then
  is not heard, so a page whose arrival views load in a later chunk, as a lazy route's do, misses
  the press that loads them, and a bare import in the entry no longer starts them. Import
  `useArrivalFocus` or `focusOnArrival` in the entry chunk to hear the press that brings the first
  lazy view. A development server, and Parcel, which keeps every module an entry gathers, still load
  the listeners on any import, so test focus on arrival in a production build. A screen's status
  line written by hand changes from a `<p>` with `role="status"` to a `<div>` with `role="log"` and
  `aria-relevant="additions"`, and a test that finds it by the role `status` finds it by `log`. A
  line kept as a `<p>` with `role="status"` still works, since the kit puts each message in a
  `<span>` and sets `aria-atomic="false"` on a status line that has none, and a test that reads the
  line's attributes finds that one added. The toast's line written by hand changes the same way, and
  a stepper's line keeps its `<span>` and takes `role="log"` and `aria-relevant="additions"`. A test
  that reads the whole line's text may find two messages there at once. `StatusLine`'s `ref` takes
  an `HTMLDivElement` where it took an `HTMLParagraphElement`, so a page that types the ref it
  passes changes that type. A live `Callout` mounted on the client with a title, a message or
  actions shows them 100 ms later, drawn empty and marked `data-empty` until then, so a test that
  looks for them just after the mount waits for them, as `findByText` does. A page that held a live
  callout's words back itself, mounting it empty and filling it a moment later, can drop that wait.
  A callout the server drew keeps its words through hydration. A page that moves focus to a live
  callout as it mounts now focuses it while it is empty and out of sight, so a callout the page
  focuses is drawn without `live`, read as focus reaches it. Giving `live` to a callout that shows
  its words, or taking it away, keeps the same element and focus inside it, and the callout is not
  read again. Giving `live` with words it did not show, as a save's `Saving` becomes `Saved.`, waits
  as a mount does, its actions out of the page for the wait. A message drawn as part of the screen a
  client-side navigation shows takes no `live`, since a live callout mounted on the client with
  words is read. Every `Callout` now draws through a client component, so a page using React Server
  Components still renders `Callout` from a server component, with the client boundary at the `'use
client'` the kit's own module marks and nothing for the page to add. Focus stays where it is after
  any input since the press, and where a script moved it, for a key change as for a first draw.
  `changed` no longer lets a view take focus whatever the last input was. A key change takes focus
  only for a press still standing, which Back and Forward now count as, so a page whose key changes
  from a timer, a poll or only its own script, with no press standing, no longer moves focus, and
  neither does a key change more than five seconds after the press while focus is still on the
  control pressed. A loading view that took focus hands it to the view drawn in its place, at any
  delay, but one that stays on the page keeps it as the results arrive beside it, so draw the
  results in the loading view's place, or keep its heading and say the result on the status line.
  Focus fallen to the body is taken past five seconds only by a view drawn in place of the control
  pressed, one that began with it still on the page, so a control that leaves first, as a button a
  status line replaces at once, keeps the five-second limit, since a view a poll draws later looks
  the same to the kit. Draw the view in the control's place, give the status line a heading with
  `useArrivalFocus` so the view drawn in its place takes focus at any delay, or say the result on
  the status line. A page without React that calls `focusOnArrival` after removing the control
  passes it as `from`. Back and Forward no longer bring focus in browsers without the Navigation
  API, Safari before 26.2, every browser on iOS 18, and Firefox before 147, where 0.9.8 brought it.
  A Back control on the page that goes back more than a tenth of a second after its press brings no
  focus to a view drawn for the first time, so a page whose control goes back late moves focus
  itself. A field in a frame that sizes itself by its content, such as a table cell, a float, an
  inline block, a popover or a grid track sized to its content, is now as wide as its longest word,
  so a page gives the frame a width to narrow it. A page that set `min-width: 0` on a field in a row
  of its own can drop that rule. `CheckboxField` now holds its label in a `div.dk-choices`, and
  hand-written checkbox field markup wraps its label the same way. Markup without the list keeps
  working through 0.9.x, though a short word in it may break where a frame sizes the field by its
  content. `browserFloor()` gives `chrome125`, `edge125`, `firefox126` and `safari17.5`, and
  `lightningcssFloor()` the same versions packed, so a build that takes the floor from the kit now
  aims at those browsers. A page that names its own targets and supports Chrome or Edge before 125,
  or Firefox before 126, keeps its own floor and its own checks there. A page that turns a table by
  CSS `direction` alone, with no `dir` on the table or above it, puts `dir` on the table or the
  page, so its outer cells' padding, its pinned column and its frame's room for that column follow
  it.
- **Sheets.** `dk-hidden-until-focus` keeps a link out of sight, taking no room and scrolling
  nothing, until it takes focus from the keyboard or a script, and then shows it in its place on a
  line of its own, with the kit's ring, at a field's height and at a thumb's target on a phone and
  in an app. While hidden it shares the rule that hides `dk-visually-hidden`. `dk-dialog-side` opens
  a dialog full height at the start of the line and `dk-dialog-side-end` at its end, by the page's
  `dir`, and from the left or the right in a page written top to bottom. It is the app's column wide
  and leaves a strip of scrim, square, edged on its inner side alone, padded clear of the notch, the
  home indicator and the safe area at its screen edge, and slides in from its edge unless less
  motion is asked for. Its Close keeps clear of the same safe areas. Its actions follow what it
  holds, as a dialog's do, and where it holds more than a screen at least 30rem tall they stay at
  its foot over what scrolls, edged above, with the control in focus and its ring scrolled clear of
  them. A `dk-button` whose `aria-current` is set and is not `"false"` or empty takes the page's
  text at the strong weight on `--dk-highlight`, keeps its `--dk-control` edge and draws an accent
  line at its foot in place of its edge there, with its bottom padding a pixel less so it keeps its
  height. A current text button keeps its link look in the page's text at the strong weight, a
  current accent button drops its fill and an off one draws its line in `--dk-line`. In forced
  colors it stands with the other chosen things on `Highlight`, its foot line in `HighlightText`,
  ringed in `CanvasText`. A busy current button's dots keep their air above the foot line. A piece
  out of sight is one visually hidden, one hidden other than until found, an empty live callout
  marked so, a dialog, open or closed, or a link marked `dk-hidden-until-focus` while it has no
  focus, and every rule that passes over one names all five in one spelling. No step lands on a
  dialog, so a modal opens in the middle of the screen wherever it is written. The short step under
  a title or a code block's head, a section heading's step, the step under a field's intro, the
  smallest step under an eyebrow, a section's number or a subheading, and the flow's step for a
  group under a band's or a content page's heading and for a section under a band's, are taken from
  the piece in sight before, over one piece out of sight between. After two in a row a piece takes
  the step it would take after any other piece. A group of sections under a heading out of sight
  starts at the band's room, as a group with no heading does. The footer's text, a table's edge
  cells and pinned column, a dock's pair, the rule between rows and the room kept for a toast go by
  the first or last piece in sight. A link hidden until focused, once focused, takes its own line
  and steps the piece after it. `dk-code`, `dk-code-title`, `dk-table-title` and `dk-steps` set
  their margins to nothing, as the eyebrow, the tabs and the rows do. A section's `h3` in a content
  page, a band or an explainer stands `--dk-space-5` under a piece in sight before it and takes no
  room of its own as the section's first piece in sight, so it sits at the top of a page's or an
  explainer's section and the flow's step under a band's heading, as a paragraph opening the section
  does. The counts a button grid picks its columns by, in `tokens.css`, pass over the same list of
  what is out of sight as the rest of the kit, and still count a key hidden until found, which can
  come into sight. A field's column is `minmax(auto, 100%)`, so it reports its longest word to a
  frame that sizes by content and holds to the field's width everywhere else, and the field keeps
  `min-width: 0`, so a squeeze still narrows it. A stepper's field and an inline stepper's field
  keep their stepper's least width. The field sets `overflow-wrap: break-word` itself, so a page
  without the base sheet keeps a long code inside it. A set of choices' legend, an inline stepper's
  hint and its error keep a long code inside the field. A select in a field reports its widest
  option, beside a button too, where `dk-field-action` drops its own `min-width: 0` and a select too
  wide for both moves the button under it. A choice in a list takes the list's width up to its
  words' width, a row's too, a choice in a row keeping its own height, and a label written straight
  in a checkbox field does the same. A choice's words, the span after its control, give way to the
  choice's width and break a word too long for it, in a row of choices or a column, marked or not,
  and in a browser without `:has()`. They still report their longest word to a frame that sizes the
  field by its content, so a short word stays whole there, and a count a page adds after them keeps
  its size. A marked choice's words span its box's column in a grid of one column held to the
  choice's width, with room for the box, which sits over them inside the choice alone, so it passes
  under a table's pinned column. A choice with a count or another piece in sight after its words may
  break a short word in a frame that sizes the field by its content, while a piece out of sight
  there counts as nothing. A callout and its message keep their longest word as their least width,
  so a callout that content sizes keeps an ordinary word whole, but never more than the callout's
  own width, so a word too long for it breaks inside it. The title and the message break such a word
  themselves, on a page without the base sheet too. `dk-padded` joins the containers a row, an empty
  state and the theme switch reach past by the room they keep for a ring. The class draws nothing of
  its own, no padding, margin or ground. A table's first and last cells in sight drop their padding
  on the table's outer side whichever way the cell reads, and a pinned first cell sticks to the side
  of the frame the table starts from and draws its rule on its inner side whichever way it reads,
  each side found by the table's `dir`. A frame keeps its room for a pinned column at the table's
  start and a target's room at its end, by the table's `dir`, where it kept the column's room at its
  own start. In a framed table's first and last cells in sight a row, an empty state and a theme
  switch keep no reach on the side toward the frame's edge, whichever way the cell, the list, the
  row or the switch reads, so they no longer reach past the frame inside an explainer, a content
  page, a band, a panel, a callout, an app's body, a dialog or a column marked `dk-padded`, and a
  list of tiles keeps the room its tiles' rings take on that side, so the frame no longer cuts a
  ring off. The first cell's words, and a tile's edge there, stand in from the header's by the room
  the ring takes, and every other cell keeps its words on the column's line, as a theme switch in an
  inner cell keeps its name there by still reaching into the cell's padding. Any container that pads
  its content, such as a panel, a band, a callout, a dialog or anything marked `dk-padded`, loses
  its reach on the frame's side when written in an outer cell. The comments that named Firefox 120
  or a browser without `:has()` now give the reasons that hold at the new floor. No rule changes for
  it, and the fallbacks for a browser without `:has()` stay.
- **Controls.** The listeners for presses, the frames they hear and the shadow roots they read
  through sit in an internal module of their own, which only `focusOnArrival` and `useArrivalFocus`
  import, and the pieces' teardowns and the focus module write the frames and shadow roots they hold
  to a registry with no listener, which that module hears as it loads and after. Until then the
  registry keeps only a count for each frame's document and the shadow roots, held weakly, so a
  piece a page drops without a takedown is still let go. The shared state keeps only the listener
  for the page going out of sight. `./controls` only gathers the parts and runs nothing as it is
  imported, and the package's `sideEffects` names the state and the presses in its place. The kit
  keeps the visitor's last press with the control pressed, the button or the link a click on
  something inside it pressed, or for a submit the field focus is on in the form, but for a file
  field, else the button that sent it, where focus was as it was made and the count of inputs then,
  and a later input no longer clears it but counts on from it, letting go of the control and of
  where focus was, so a frame or a view gone from the page is not held, so a checkbox ticked while a
  view loads keeps focus in Safari too, where a click gives it none. `focusOnArrival` takes focus
  for a first draw or a key change only where no input has come since the press and focus is still
  on the control pressed, on the page's body or where the kit handed it back, by the check a request
  lands by. Focus on a control still stands for five seconds, and focus fallen to the body at any
  delay for a view drawn in place of the control pressed, one that began with it still on the page,
  which `useArrivalFocus` reads as it renders. A file chosen in a file field and a drop that carries
  files count as presses, unless the field or the zone is off, anywhere inside it, or the drop goes
  into a text field or an editable area, which is typing and counts as an input, on the page, in a
  closed shadow root the kit hears and, for a file chosen, in an open one, and a file chosen in a
  field that stays brings no focus, as a select's choice brings none. In a browser with the
  Navigation API, Back and Forward between the page's entries count as a press, for a view whose key
  changes, until the first views they bring ask, the next input or five seconds. A traversal less
  than a tenth of a second after a standing press with no input since keeps that press, as a Back
  control on the page that calls `history.back()` brings it, so a view it draws for the first time
  takes focus. Where a press's views land, the press goes on to the place focus landed, and stands
  again only where focus fell from there to the body, for a view that began with that place still on
  the page, by the same rule as the visitor's own press and never by the five seconds, so results
  drawn in place of a loading view take focus and a section that loads into a panel does not. A
  fragment a link or a button sets is no Back, so it leaves that press as it is and a hash router's
  view takes focus, and a fragment or an address a script sets with no input brings no focus. A view
  first drawn spends Back's press but never joins its views, and one called off before it lands
  hands the press back as any press is handed back. Focus fallen to the body is read in the press's
  own document, so a file field inside a frame that the view removes brings focus. `moveFocus` takes
  `preventScroll`: `true` focuses the target and every fallback without scrolling the page, and
  `'fallbacks'` spares the fallbacks and the walk to the app frame's body or the main content while
  the target still scrolls into view. The default still scrolls. Any other value that is true counts
  as `true`, as the browser reads its own option, and the request keeps the option and its fallbacks
  as they were when asked. An app frame's body is focused without scrolling either way, as before,
  and the toast's, the panel's, the dialog's and the stepper's handbacks scroll as they did.
  `focusOnArrival` takes no such option, and its types refuse one. Before a focus that scrolls, the
  walk every handback and focus request focuses by lays out the page, so WebKit's late scroll to the
  control is not dropped as the page moves to keep its place or gives back a toast's room. A status
  line puts each message in as a `<span>` of its own and takes it out after two seconds. Words that
  settle, and firm words, replace only words from the same part, so words still settling are said
  after another part's message rather than dropped, and two parts speaking in one moment are both
  said. Polite words still give way to firm words. `attachTable` finds the pinned cell as the sheet
  pins it, the first in sight in its row, so a link the keyboard reaches comes out from under it
  when the row's first cell is hidden. It measures from the side the table's `dir` gives, as the
  sheet pins the column, counts a pinned cell only where it stands at the frame's edge, and scrolls
  by whole pixels, so Safari leaves no part of a link under the column. In a frame whose table pins
  no column it now brings a link cut at the frame's start into view, where it left the link cut.
  `attachForm` counts a box as a checkbox field of its own whether its label stands in a
  `dk-choices` list or straight in the field, so two in a page's own fieldset are refused one by
  one. `attachDialog` focuses the dialog's own title as it opens where the title has `tabindex="-1"`
  and the page asked for focus nowhere else, judged by where focus landed, so `autofocus` the
  browser passed over, on a disabled field or inside a shadow root, does not count. A sheet with no
  Close in its corner opens on its title too. A title that borrowed a place in the order gives it
  back as the dialog closes and as it opens again, as well as on blur, so a dialog moved while open
  keeps no borrowed place, and a place the page gives the title later stays. `attachDialog` counts a
  press on the scrim as the start of a tap that closes the dialog only once the dialog is in place.
  The dialog's own running animations hold it off, not its children's, an animation that never ends
  does not, and of its transitions only those of `translate`, `transform` or `scale` do, so a page's
  hover rule under less motion still lets one tap close it. Against 0.9.8, `StatusProvider` and
  `useStatus` alone send 2,185 bytes where they sent 2,896, `useFocusAfterDraw` with `moveFocus`
  2,352 where they sent 2,970, `attachTable` alone 1,263 where it sent 2,090 and `attachForm` alone
  6,896 where it sent 7,312. `useArrivalFocus` alone sends 4,171 where it sent 3,549,
  `focusOnArrival` alone 3,791 where it sent 3,073, and every function 18,621 where it sent 17,422.
- **React.** `Button` takes `current`, written as `aria-current`, and TypeScript refuses it with
  `accent`, `pressed` or `quiet`. Each hook imports the modules it uses rather than `./controls`,
  and `useFocusAfterDraw` and `useArrivalFocus` sit in modules of their own, so a page that moves
  focus only after a change never reaches the presses. `StatusProvider`, `StatusLine`, `CopyStatus`
  and the toast draw the line as a `<div>` with `role="log"`, and a stepper's field draws its line
  with it too. `StatusLine`'s `ref` is an `HTMLDivElement`. `useStatus` returns a function of each
  component's own, and words said before the line is attached are kept for each part. `Callout` with
  `live` holds back its words and actions for 100 ms when it mounts on the client with them, after
  hydration, so a screen reader reads them, and a remount with the same words is read again. A live
  callout mounted empty and a callout without `live` draw as before, and a change of `live` changes
  only the role. `Callout` alone sends 1,003 bytes where it sent 643. `useArrivalFocus` reads where
  focus was against the press as before, and, in a browser with the Navigation API, a key that
  changes as Back or Forward goes to another entry takes focus as a press does, while a view they
  draw for the first time takes none. `useFocusAfterDraw` takes the same `preventScroll` as
  `moveFocus` and passes it on. `CheckboxField` draws its label inside `div.dk-choices`, which adds
  nothing to the accessible tree.
- **Docs.** The reference names `dk-hidden-until-focus` for a link shown where it stands and
  `dk-skip` for a skip link, names the link among the pieces out of sight that add no step, and
  writes the link between blocks, as one of its container's own pieces, and not in running text or
  as an item of a list. It says a block holding only the link is a piece in sight while the link is
  hidden, so the piece after it can stand a step lower and a panel, a dialog, a band, a hero or a
  group of sections it ends grows by a step. It allows such a wrapper only last in a section written
  straight in a content page or an explainer, not in a group's section or a band, with another
  section or the page's `dk-footer` after it, where its step folds into the room above them, and
  says the page can end a step lower with no footer. The accessibility notes list Safari 17's
  keyboard as a known limit, and record 31 says why the new class is hidden with no width. The
  reference shows the side panel, and says where focus lands, how it closes, where its actions
  stand, how many its foot holds, what a page written top to bottom keeps and where a status line
  said while it is open goes. It says the dialog closes on a tap on the scrim once it is in place,
  that a tap that starts while the dialog moves into place closes nothing, by a sheet's rise, a
  panel's slide, an animation of the page's own that ends or a transition of its translate,
  transform or scale, and that an animation of the page's own on the dialog that never ends does not
  hold off a close. It says `attachDialog` opens a dialog React draws in the browser on its title in
  every engine unless focus landed on an element the page marked with `autofocus`, that a dialog
  that asks a question gives its first answer `autofocus` and its title no `tabindex`, and that a
  dialog React draws in the browser and means to open on a field gives its title no `tabindex`. The
  reference shows a row of page numbers with the open one current and lists `current` among
  `Button`'s props. Decision record 6 adds the current place to a button's states, and the
  accessibility notes list a current button among the chosen things. The reference says what counts
  as out of sight, that a step passes over one piece out of sight between two pieces and after two
  in a row a piece takes the step it would take after any other piece, that a section's subheading
  takes its step only after a piece in sight, and that a code block, its title and a list of steps
  carry no margin of their own. Decision record 32 sets out why. The reference says when the
  listeners for presses start, what a page with lazy arrival views imports in its first chunk, and
  that focus on arrival is tested in a production build. Record 13 gives the split, the entry that
  only gathers the parts and the new size entries, and record 19 when the presses are heard. The
  reference's status line policy says how two parts' messages are both heard and asks each message
  to end in punctuation, record 15 gains a section on two parts on one line, record 20 says how
  `useStatus` and held words follow it, and the accessibility notes gain a step to check two parts
  on one line by hand. The reference says a React page may mount a live callout with its words, that
  a change of `live` keeps the callout and its focus, when a callout React draws again waits, and
  why a page never moves focus to a live callout. Records 7 and 20 say why `Callout` holds its words
  back, record 5 notes the client component it draws through, and record 13 sets the limit for
  `Callout` alone. The reference's Focus on arrival says how a view that loads after a press reads
  where focus was, what a loading view hands on, what a view that may take longer than five seconds
  says on the status line, what Back and Forward bring, and what a file chosen or dropped brings,
  with a drop zone that also offers a file field or a button. It also says what a Back control on
  the page brings. Decision record 19 gives the press record, the input count, Back and Forward,
  files and drops, the press handed on, and the options turned down, and record 20 says what
  `changed` now does. The accessibility notes give Back and Forward bringing focus only in browsers
  with the Navigation API, and a Back control that goes back late, as known limits. The reference's
  Moving focus after a change says when to spare the fallbacks and what that costs, when to pass
  `true`, and to name the nearer places first, the next item, then the previous, then the heading,
  with an example of results that hand focus back to a closed product's row or else to their
  heading. Decision record 19 gives the option, why the kit keeps scrolling by default and why an
  arrival has no such option, and states the cause of WebKit's dropped scroll, what does not share
  it and what the read cannot reach. The reference says how wide a field is in a frame that sizes by
  content and in a squeeze, gives the checkbox field's list, and says a choice with a count or an
  icon after its words is left out of the promise to keep a short word whole. It says where a long
  word breaks inside a choice and a callout, that a choice and a callout that content sizes keep an
  ordinary word whole, that a choice with a count or another piece after its words may break a short
  word there, and that a mark a page draws in a choice's `::after` leaves a word too long for the
  choice running past it. Decision record 33 gives the rule for a long word, with a cap on each
  piece, a label element and breaking anywhere turned down, and record 34 sets out the field's
  column. The reference says how a page marks its own padded column with `dk-padded`, that the page
  pads it by at least the ring's room, 4px, on each side, and that a box of the page's own between
  the column and the rows keeps that room at its sides. It brings its lists of the kit's containers
  that pad their content in line with the sheet. Decision record 16 says a page states a fact about
  where a piece sits through a class the kit names, a practice `dk-dialog-app` began in 0.9.4 and
  `dk-padded` extends, and that such a class hands the page a duty the reference states. The
  reference says a list in a table's cell keeps its rows inside it, whichever way it reads, says
  where the first cell's words stand, where a tile stands in a table's first and last cells and that
  a switch in a table's frame keeps inside its first and last cells on the frame's side, what loses
  its reach in an outer cell, and that a block of the page's own that scrolls sideways is the page's
  to pad. It says the outer cells, a pinned column and the frame's room for it follow the table's
  `dir`, not a cell's, and not CSS `direction` alone. Decision record 35 says why a side a logical
  property cannot follow comes from `dir`, `attachTable`'s included, and what a table turned by CSS
  `direction` alone costs. The reference's loading section says a part focus lands on while it waits
  is named, by a heading where the title is known, and otherwise, as an article or a band already
  named, by its loading line through `aria-labelledby`, with an example of an article named that way
  that takes `tabindex="-1"`. It says each part's line has an id of its own, and the part takes its
  new name in the change that takes the line out, with focus moved to the drawn heading where it was
  still on the part. It gives the Web Platform Tests every current engine passes for a name from a
  hidden element, keeps a heading first, and says a part takes an `aria-label` or `aria-labelledby`,
  never both. The accessibility notes give a page and the steps that check the name by hand in
  Firefox and Safari and with screen readers, and record the name read in Firefox, Safari and
  Chrome. Both READMEs and the accessibility statement state the new browser floor and the day it
  was read. The known limits that rested on Firefox 120 lacking `:has()` go, the one for a dialog
  attached to stay names Chrome 125 to 133, and a new one says how a piece marked
  `hidden="until-found"` draws in Firefox before 139 and Safari before 26.2. The reference drops its
  Firefox 120 mentions. Record 3's status line and consequence give the new floor, and records 13,
  17, 25, 27, 31 and 33 bring their consequences to it. Record 13 gives the raises of `tokens.css`,
  `components.css` and `useArrivalFocus` alone, and its rule lets a batch's design set a limit once.
  The package README's links to the reference and the accessibility statement, and the reference's
  own link to that statement, point at the `design-kit-v0.9.9` tag.
- **Tests.** Browser tests draw `dk-hidden-until-focus` in every setup of the hidden box grid in
  Chromium, Firefox and WebKit, and show it clear of its neighbors at 320 pixels wide, at twice the
  text size, under wider text spacing, in either direction and in forced colors. They write the link
  alone in a paragraph last in a section of a content page and an explainer, the last section
  included, and find the next section, the footer, the height of what holds the sections and the
  page's whole height where they stand with no paragraph there, at a phone's width and a desktop's.
  Focused, the link shows in its paragraph with its ring clear of the next section's heading or the
  footer, and what follows moves down by the paragraph's line and a step. A browser test draws every
  rule that steps a piece from the one before it or draws a first or last piece, with a piece out of
  sight before, between and after the pieces it spaces, and on each of them in turn, a hidden link
  among them, and finds every piece in sight where it stands with that piece left out, and each
  rule's own step with nothing out of sight, in Chromium, Firefox and WebKit. Others stand a focused
  hidden link where a link in sight of its box stands, in the flow of each container and under a
  title, a heading and an eyebrow, stand a group and a section at a band's and a content page's room
  under a heading out of sight and a step under one in sight, and read a code block, its title, a
  table's title and a list of steps at no margin outside a container that spaces what it holds. They
  step a piece hidden until found as one in sight, and open a modal written after each piece a step
  is taken from in the middle of the screen. A browser test draws a content page's, a band's and an
  explainer's section opening with a subheading, with and without a piece out of sight before it,
  and finds it where a paragraph opening the section stands, and a subheading after a paragraph
  `--dk-space-5` under it. A browser test draws button grids holding a hidden key, a visually hidden
  key, a closed dialog and an empty callout, first and last, across widths and columns asked, and
  finds each key in sight in the same row and column as in the same grid without it, in Chromium,
  Firefox and WebKit. A key drawn and then hidden, by its attribute or its class, and shown again,
  counts again each time. A key hidden until found has a box and counts as a key wherever the
  browser knows it. A unit test holds every place the sheets reach a neighbor or a first or last
  piece to a list, the subheading's step and the button grid's counts in `tokens.css` among them,
  every list of pieces out of sight in the components, the base and the tokens to one spelling,
  failing a grid's count with an entry dropped from its list, and no step to a target that could be
  a dialog. Browser tests open the side panel at its side, full height, at its width on a wide
  screen and at 320 wide at once and twice the text size, with focus on its title and Close next,
  inside it and never on its Close where its title has no `autofocus`, Tab held inside, and Escape,
  a tap and a touch on the scrim and its Close each handing focus back, and a drag out of it closing
  nothing, in Chromium, Firefox and WebKit. They find it flush right with its edge on its inline end
  read right to left, opening in place for less motion, square with its inner edge in forced colors,
  at its side in a page written top to bottom, its Close the target size and clear of the safe
  areas, no control in focus or its ring under its foot, a table frame in it never shrunk, links and
  a button written straight into it laid out as in a centered dialog, a status line inside it heard
  while the page behind is inert, and the page's line heard as it closes. Browser tests keep a sheet
  and a side panel, at either side, open on a tap by touch or mouse on the scrim during the motion
  where the panel has not yet reached, then close each by a tap on the scrim once in place and hand
  focus back. Others keep a sheet open on a press that starts in its rise and lifts after it, a
  dialog open during an entrance the page writes with starting styles, and a sheet opened again in
  the task that closed it open during its new rise, outside WebKit, which keeps it where it stood.
  Guards close a sheet on one tap with less motion past a page's hover rule, after a canceled rise
  and past an endless animation on what it holds or on itself, close a centered dialog on its first
  tap and a sheet on Escape during a long rise, and keep a sheet open on a click with no press
  before it. A dialog inside a frame closes on one tap with less motion past a hover rule of the
  frame's own. Browser tests open each dialog form React draws, in the browser, under `StrictMode`
  and from server markup, by a click and by Enter, after checking the page drew as it says: on a
  title given `tabIndex={-1}`, on the first field where the title has none, and on a question's
  first answer. A title given `tabIndex={-1}` takes focus before a field given `autoFocus` in a page
  React draws in the browser. Others open a sheet with no Close on its title, a dialog on its title
  past `autofocus` on a disabled field, and on its first field where its title cannot take focus,
  past a section heading with the title's class or past a nested dialog's title. They keep focus
  where `autofocus` in a shadow tree took it, take back a borrowed place in the order from a dialog
  moved while open, leave a place the page gives its title after that, and open on the first field
  of one closed and opened again in one task. Browser tests draw a current button in both themes and
  forced colors in Chromium, Firefox and WebKit, as the highlight over an accent line at its foot at
  a plain button's height, tell it from a pressed one by its foot line and its weight, draw its
  text, accent and off forms, and draw an `aria-current` of `"false"` or empty as a plain button. In
  forced colors its words show over the backplate and its ring takes the system's text. A busy one
  keeps the band above its dots. Unit tests hold `Button` to writing `aria-current`, an untyped
  page's included, and the types to refusing `current` with `accent` and with `pressed`, against the
  sources and the packed package. A build test finds no presses and no listener for the page going
  out of sight in a page that keeps only the status hooks, no presses in one that keeps
  `useFocusAfterDraw` and `moveFocus`, and the presses in one that keeps `useArrivalFocus` or
  `focusOnArrival`. A unit test attaches a piece in a frame before the presses load and finds a
  press there noted once they load, and another finds pieces on the page and in a frame, dropped
  with no takedown before the presses load, collected with the frame's document. The tests of the
  controls in parts find nothing sent on a bare import and the entry importing neither the state nor
  the presses, and the presses held once in a chunk two pages that ask for arrival focus share. The
  React modules reach the controls through the modules they use, and only the arrival hook and the
  barrels reach the presses. Size limits hold the status hooks alone, `useFocusAfterDraw` with
  `moveFocus`, `useArrivalFocus` alone, `focusOnArrival` alone in place of the bare import, the
  status hooks with the focus pair, the same with `useArrivalFocus`, and `Callout` alone. Browser
  tests say words from two parts with a settle and at once, in one moment, before the line is
  attached and under `StrictMode`, and find each said once on a `<span>` of its own, on a log and on
  a status line kept from before. Browser tests watch a live callout mounted with words commit empty
  before its words, hold them for 100 ms with no control that takes focus, show the latest words,
  show nothing after an unmount, fill again on a remount, keep a hydrated callout's words with no
  mismatch and hold one React draws again after a mismatch. They find a callout keeping its element
  and focus as `live` is given or taken away. The guard on markup modules names the callout's one
  import of its hold and holds every markup module to what React's server build exports. Browser
  tests in Chromium, Firefox and WebKit find focus left where the visitor moved it by click or by
  key, or a script moved it, while a view loaded, and the heading focused with no move and where the
  load removed the control pressed. They find no focus moved for a key that changes past five
  seconds after a press, from the body after a press on a control that stays, or from a timer with
  no press, the view a file brings focused only where it removes the field, past five seconds too,
  inside an open shadow root as on the page, files dropped focusing the view they bring, there too,
  and a select and radios bringing none. Results take focus in place of a loading view a second and
  six seconds after the press and drawn anew, and leave focus where the visitor moved it, on a
  panel's heading as a section loads, on a loading view that stays, and on the body long after an
  error replaced the loading view. A place kept in the address takes focus as Back and Forward
  change it, in a transition that commits after a frame too, and a data router's place drawn past
  five seconds after Back, whose drawing removes the link focus was on, takes focus. A view Back
  draws for the first time takes none, nor does a view first drawn above a heading Back changes, nor
  what Back fetches once the heading Back changed took focus or after a view Back drew for the first
  time. Where Back drew no view that asks, a key what Back fetches changes takes focus a second
  after and none six seconds after, and where Back's view was called off before it landed, a view
  asked a second later takes focus and one asked six seconds later none. Without the Navigation API,
  Back takes no focus and raises no error. A view a page's own Back control draws for the first time
  takes focus where it goes back by `history.back()` or `navigation.back()` as it is pressed, and
  none where it goes back 300 milliseconds later, and a view Back draws for the first time a second
  after a press that drew nothing takes none. A hash router's view takes focus by a link and by a
  button that sets the fragment, a slow one included, a fragment a page script sets with no input
  takes none, a press stands through a fragment a script sets as its view loads, a file field a view
  removes inside a frame brings that view focus, and a view first drawn within five seconds after a
  loading view left with nothing in its place takes none. Focus a page moves into a frame holding a
  piece stays there as the view arrives, and the view a file chosen in a frame brings as it removes
  the field takes focus from the frame's body. A view a poll draws long after a press by key or by
  click removed its control takes none from the body, and the view a press brings after its control
  left for a status line takes focus a second later and none six seconds later. Results take focus
  in place of a loading view that a Continue in an overlay frame drew as it removed the frame, and a
  file chosen in a field that is off, or files dropped on a drop zone that is off, bring no focus. A
  form sent by Enter from its text field and a press on the icon inside a button bring focus past
  five seconds to the view that replaces them, and files dropped on the words of a drop zone that is
  off, or a picture dropped into an editable area, bring none, leaving focus in that area, inside a
  closed shadow root too. A picture dropped into an editable area while the view a press asked for
  loads counts as an input, so neither view takes focus, and a form a file chosen in its field sends
  brings focus to the summary drawn beside it. In Chromium, a frame the page removes once the last
  piece in it is let go after a press there is collected. Tests whose view used to take focus with
  no press now press first. Browser tests in Chromium, Firefox and WebKit find a fallback and the
  main content focused far above the target with the page still, the same fallback scrolled into
  view without the option after the same wait, a target below the fold focused in place with `true`
  and scrolled into view with `'fallbacks'`, and scrolled into view without the option after the
  same wait, a value other than `true` that is true read as `true`, options changed after the ask
  leaving the request as asked, a row removed through `useFocusAfterDraw` handing focus to its
  list's heading in place, and an app frame's body focused without scrolling it or the page, asked
  or not. A panel test in Chromium and Firefox finds a closing panel still scrolling its button into
  view. Browser tests close a panel with the page scrolled past it, on a page that scrolls smoothly
  too, and let a toast leave a page scrolled to its end, in Chromium, Firefox and WebKit, finding
  the control focus goes back to in view. A dialog test finds its opener scrolled into view where
  the page's styled scrollbar takes room in WebKit. A browser test draws every field form in a table
  that scrolls, an inline block, a float, a popover and a min-content track and finds a short word
  whole, at once and twice the text size, in both directions, and in Chromium, Firefox and WebKit.
  It keeps a long code inside each at 320 wide with and without the base sheet, with no sideways
  scroll, finds every field but a stepper's giving way to a squeeze, sweeps the root size from 12 to
  24px with no word broken, finds each choice where it stood in both directions, a one-line choice
  in a row at its own height, a select beside a button moving the button under it where both cannot
  fit, the list adding nothing to the accessible tree, and a checkbox field written without the list
  never scrolling sideways. The checkbox test finds a refusal's error before the list and measures
  the words by their text, and a form test refuses two checkbox fields the kit draws in a page's own
  fieldset one by one. Browser tests draw a column of choices, a row of choices, a checkbox field, a
  choice that does not mark its words and a callout, each alone with a long word at 320 wide, at
  once and twice the text size, left to right and right to left, the choices without `:has()` as
  well and each piece on a page that loads the components without the base sheet, and find the words
  inside them and the page never pushed sideways. They keep a short word whole in a callout, at once
  and twice the text size and in both directions, in a table that scrolls, an inline block, a float,
  a popover, a track sized to its content and a row beside a wide picture, in a choice that does not
  mark its words in each frame that sizes it by content, and in a choice with words for a screen
  reader alone or a hidden input after its words. They keep a count after a long word its own size
  at 320 wide, and a choice with a count inside its field in each frame that sizes it by content.
  They find a table's pinned cell over a choice's box that scrolls under it, in every engine.
  Browser tests, in Chromium and WebKit, draw a row, a tile and an empty state in a page's own
  column marked `dk-padded`. At 320 and 1280 wide, left to right and right to left, at the default
  spacing and under the WCAG text spacing, and at 320 wide in both directions at twice the text
  size, they find the row's title, the empty state's words and its button on the column's start
  line, the row's sign on its end line with the figure before it, the tile's edges on both lines and
  the page never pushed sideways. At 390 wide, left to right, in forced colors and in a column that
  clips its overflow, a focused row, tile and button keep their whole ring inside the column's
  padding, and the row keeps its height, at least the target, and grows by the ring's room on each
  side. At 390 wide in both directions, a row in an unpadded box of the page's own inside a marked
  column reaches past the box's sides by the ring's room. A marked column computes the same padding
  and margin on each side and the same ground as an unmarked one. In Chromium, at 390 wide in both
  directions, the theme switch starts its name on the column's line in a marked column as it does in
  the kit's containers. Browser tests in Chromium, Firefox and WebKit put a row, an empty state and
  a theme switch in a framed table's outer cells, its spanning cells among them, inside each padded
  container, a modal dialog among them, in either direction, at 390 wide and at 320 wide at twice
  the text size, and with the cell, the list, the row or the switch, or its table, reading the other
  way, by its `dir` or by `dir="auto"` and its words, and find the frame scrolling no further, the
  switch not scrolling, and each piece, a row's ring and each choice's ring inside it. They keep
  inside the frame an empty state spanning the table, a row in a pinned first cell and the cell
  after it and a row in a header cell, start a row's words and a switch's name on their column's
  header line in a framed inner and last cell and in every cell of a frameless table, a switch's
  name in by the ring's room in a framed first cell, and start the words of a modal dialog's or a
  callout's row in an inner cell on that container's line either way the page reads. They focus a
  tile in a framed table's first, last, spanning and pinned first cells, at a bare edge and in each
  padded container, in either direction and with the cell or the list reading the other way, and
  find its ring inside the frame, and start a tile's edge on its column's header line in an inner
  cell. They turn a table's first cell, its last cell, a cell by `dir="auto"`, a row and a body,
  framed and frameless and with a pinned first column, in either direction, and find each cell's box
  on its header's and each row inside its cell, and keep a turned pinned cell at the frame's start
  with its rule on its inner side as the frame scrolls. They bring a link out from under a pinned
  column and in from the end in a table that reads the other way from its frame, with script and
  without, and under a turned pinned cell or row, keep no room for the column under 17.5rem wide,
  and bring a link cut at either edge into view in a frame with no column pinned, a table turned by
  CSS `direction` alone included. A table test brings a link out from under the pinned column of a
  row whose first cell is hidden. Browser tests read Chromium's own accessibility tree for an
  article and a band named by their loading line, and find each named by the line while the line
  waits out of the tree and once it shows, with no audit findings. They find a band whose line goes
  with no new name left unnamed and no region, and the example's article named by its heading, its
  role kept and focus on the heading in the change that takes the line out. The test that kept a
  callout marked empty out of sight in a browser without `:has()` now draws, over the full sheets,
  one whose message holds a space, which only the rule for the mark takes out of sight, and first
  finds the same callout drawn without the mark. The packed package's smoke test expects the new
  floor. The Chromium shards run the kit's browser tests alone, and the site's tests over the
  release of the kit it pins run in Chromium in a job of their own, outside the shards, with its own
  time limit and its report kept on a failure. The Browser tests gate waits on that job too.

## 0.9.8

Tiles in columns can keep a small square picture beside their words, a row's picture moves above its
text and a tile's figure under its words where a title would lose its room, and a quiet Close that
ends a row sets its mark on the content edge. A container wearing `dk-look` takes its ground, its
text and the kit's spacing from the tokens set on it, as the page does. The strip's room for
switches on their way can hold the switches themselves, unseen, so the page below holds still at any
width and text size. Text hidden with `dk-visually-hidden`, and an empty live callout, no longer
scroll a page or a frame by a pixel in any way of writing. The package README and description frame
the kit, and the examples and the reference word a few things, as the site does. The README lists
the pages that show the pieces by their titles, and the layouts example sets its band apart with the
kit's class. Upgrading names what a page that hides a link itself must change. A picture a test
takes of a row too narrow for its picture, its figure or its sign beside the text changes. No public
token is added or renamed. The theme script is unchanged, so `themeScriptHash` is the same.
size-limit holds the budgets 0.9.7 held but for the three sheets, whose limits rise, `tokens.css`
from 7 KB to 7.25 KB, `base.css` from 3.25 KB to 3.5 KB and `components.css` from 38.5 KB to
38.75 KB, since this release's rules take each past its old one. Every function of the controls is
within 18.25 KB, at 17,422 bytes, the module imported bare within 1.25 KB, at 1,077, `attachTable`
alone within 2.25 KB, at 2,090, and `attachForm` alone within 8 KB, at 7,312. `tokens.css` is within
7.25 KB, at 7,394 bytes, `base.css` within 3.5 KB, at 3,369, and `components.css` within 38.75 KB,
at 39,652. The theme script stays within 1 KB of its own, at 757.

- **Upgrading.** A page that hides a link itself with `dk-visually-hidden`, such as a skip link of
  its own shown on focus, moves it to `dk-skip`, since Safari 17 does not let Tab reach a link with
  no width. Hidden words inside a link or a button, and a checkbox or radio hidden behind a control
  of the page's own, are unaffected.
- **Tokens.** `--dk-ground` and `--dk-ground-step` on a look are its `--dk-bg` and its
  `--dk-surface`, worked out on it, so a code block or a tile in a look inside a panel or a dialog
  steps from the look's ground rather than the panel's. The held steps, `--dk-app-side`,
  `--dk-column-inset`, `--dk-app-inset`, `--dk-band-left`, `--dk-band-right`, `--dk-card-inset` and
  `--dk-dialog-inset` are worked out on the root and again on a container wearing `dk-look`, on a
  phone, in an app's frame or a tab bar's page, beside either and in a picture as well, so a band's
  sides and a panel's inset inside the look follow its steps while the page outside keeps its own. A
  value a page sets itself on its root, such as `--dk-band-left`, is worked out again inside a look,
  so a page that sets one sets it on the look too.
- **Sheets.** `dk-look` on a container draws its ground and the text it holds from the tokens set on
  it, as the body does for the page, so a link or a field that inherits its text follows them.
  `dk-rows-pictures-beside` beside `dk-rows-columns` keeps each tile's picture at its start at
  `--dk-row-picture-size`, its top level with the title's first line, as a row in one column does,
  with the sign or a group of buttons at its end, in either direction of writing. Without it the
  picture stays across the tile's top. A `dk-row-picture` stays beside the text where the text keeps
  room seven times its own size, or twelve characters beside a `dk-row-figure` or a group of
  buttons. Where the row has less, the picture moves above the text at the row's start, at its own
  size, in either direction of writing, and rows of one kind make the same choice at the same width.
  Before, the text gave up its room before the picture did. A figure in a tile in columns or in a
  row with a picture keeps twelve characters of the text beside it, and where the row has less it
  moves under the words to the row's end, with the sign after it on the same line. A sign alone that
  does not fit beside the text ends the row on the line under it. `dk-button-end` on a quiet button
  that shows the × alone, at the end of a row, sets the × on the content edge and lets the target
  reach into the padding at its size, by no more than keeps its ring inside a held padding of 16px
  at any text size. Its focus ring is a square centered on the ×, no larger than the field height,
  in the system's highlight in forced colors, and one with no hidden × keeps the ring around its
  box. On a button that is not quiet the class does nothing. `dk-strip-room-copy` holds the switches
  in the strip's room unseen and out of reach, drawing no box of its own, so they wrap as the ones
  that come will, and no rule of a page's shows them. The room's section keeps a control's height on
  a phone whatever the room holds, and without script the room holds nothing, so the line for that
  visitor no longer sits under an empty row. `dk-visually-hidden` stays where its words are, with no
  width, a pixel of height and no margin, so a section or a frame written right to left in a page
  written left to right, the other way round, or top to bottom, and a positioned span with no width
  at the end of a line that fills its frame, no longer scroll sideways or down. Each of the empty
  live callout's two forms carries the same declarations and no background.
- **React.** `PortfolioStrip` takes `toolsRoom`, the switches as they will be drawn, as plain markup
  with no state or effects, which a waiting strip holds in its room, `inert` and hidden from a
  screen reader.
- **Docs.** The reference sets out a look of its own beside the tokens, names the values a look
  works out again, and says a value the page sets on its root is worked out again inside a look. It
  shows tiles in columns with a small square picture beside their words, and says where a row's
  picture, a figure and a sign go when the row is narrow, in a row with several buttons, a row with
  a picture and tiles in columns, and for `--dk-row-picture-size`. It shows a page's own sheet
  ending its head row with a quiet Close marked `dk-button-end`, says the row ends at its holder's
  padding edge and the holder pads that side by at least `--dk-space-4-held`, and says the class is
  for the × alone. It says how a demo whose switches wrap onto more rows keeps their room. It says
  where hidden text sits, that nothing a keyboard reaches goes inside it or wears it, and that a
  link out of sight until focused is `dk-skip`, and decision record 31 says why a box out of sight
  has no width and how its copies are held to it. A consent box's error says "Select if you agree to
  the terms." rather than pointing at where the terms sit, and the reference gives the reason. A
  stepper's own error in its example reads "Enter a whole number from 0 to 10.", a numeral is read
  from across a table, bands are full-width stripes, and the example player is Ana throughout. The
  example of bands and a hero draws its band set apart with `dk-band-apart`, as the reference's
  bands example does, and shows no CSS of the page's own beside its markup. The package README opens
  with colors, type and controls for a web page or a small app, with React or without it, used by
  the portfolio, ShelfLens and Game Table Tally, and the package's description says the same. An
  install line sits near the top, what the kit is built for gets a heading of its own, listed in the
  contents, and What is in it names Tokens and theme, Controls, App pieces, Layouts with its band
  set apart, Page chrome, Explainer pieces, Behavior and The pieces together by their titles on the
  site. Foundations names the hero title's size, the theme entry names its storage key, and a few
  sentences on the pin, a saved theme and a page's own palette read plainly. The package README's
  links, and the reference's link to the accessibility statement, point at the `design-kit-v0.9.8`
  tag.
- **Tests.** Browser tests set the tokens on a container wearing the look and find its text, its
  fields and its ground follow them in both themes while the page outside keeps its own, and set the
  scale and the columns on a look and find each value worked out from them follow inside it and keep
  the kit's outside, on a wide page, on a phone, in an app's frame, on a tab bar's page, beside a
  frame, in a dialog beside one and in a picture. A unit test reads a token from the rule the root
  shares with a look. A browser test measures the picture of each tile in columns, small or at a
  larger size the page sets, at its start beside the title or above it, and the tile's height, on a
  phone and a wide screen, in both directions of writing.
  Browser tests draw rows, tiles in one column and tiles in columns with a picture and a sign, a
  figure or a group of buttons, from a phone to a wide screen at the usual text size and at twice
  it, bare, in a page and right to left. They find each picture beside the text at its floor or
  above it at its start, the same in every row of a list, the figure and the sign inside the row and
  on one line, and no word of a title broken, and under the wider text spacing nothing sideways,
  nothing cut off and no word broken that would fit whole. Browser tests set a quiet Close's mark on
  the content edge and its ring centered on it in both directions of writing, at 320, 390 and 1280
  wide, at the usual and twice the text size, in a sheet that clips and in a panel, with the target
  at its size and the ring inside, ring a Close with no × around its box and its × in the highlight
  in forced colors, and leave a quiet button with no class, a corner Close, a toast's close and a
  button that is not quiet where they were. Browser tests hold the strip as tall while its switches
  wait as once they come, the kit's buttons and its theme switch, at 320, 375, 768 and 1280 wide, at
  the usual text size and at twice it, and the room's switches out of sight against a page's own
  rules. A browser test in each engine draws each rule that clips a box away on pages read either
  way, in holders written each way, in sections, a table frame, frames of a page's own, a dialog and
  a positioned span at the end of a full line, first and last, and finds no scroll on the page or
  the frame. It draws a callout marked empty the same way as a browser without `:has()` reads the
  sheets, and reads a row's name, an error's "Error: " and a callout's status as before. Browser
  tests draw hidden words in a table frame's caption and cells written the other way. A unit test
  holds every rule whose `clip-path` or `clip` takes the whole box away to a fixed list, and the
  callout's two rules to the source's declarations.
  Browser tests that read where the keyboard's focus scrolled, a tile's whole ring in an app's body,
  a link clear of the tab bar, a link a table's frame brings in without script and a link in a short
  app body under a toast, read the focused element's place again until it meets the same bounds,
  since WebKit scrolls a focused element into view in a task after the focus. The bounds, the ring
  and the slack are as before.

## 0.9.7

A section's subheading on a content page or a band reads as an explainer's, a band can stand on a
ground of its own, and a hero's title grows on a wide screen. Words hidden in a table's cell or a
code block no longer widen the page, a figure column's header wraps, and a code block that scrolls
shows the table frame's edge shade. The strip keeps its switches beside its links on a tablet, the
focused skip link sits within the strip's first row, and `dk-app-body` on a page that ends in a tab
bar scrolls with the page. The reference says how to name a row of toggles that is one choice, which
bands a page names as landmarks and where a panel's title is a heading, the examples give each piece
a lead and name their states in plain words, and the site's pages of states set each state's copies
by the card's width and lead back to their contents from every section. No page has to change
anything, though a picture a test takes of a piece this release redraws changes, such as a
subheading in a content page or a band, a hero's title from 48rem, the strip at 48rem or less, a
figure column's header, a code block that scrolls or the focused skip link. One public token is
added, `--dk-text-hero`, and none is renamed. The theme script is unchanged, so
`themeScriptHash` is the same. size-limit holds the budgets 0.9.6 set but for `components.css`,
whose limit rises from 38.25 KB to 38.5 KB, since this release's rules take the sheet past the old
one. Every function of the controls is within 18.25 KB, at 17,422 bytes, the module imported bare
within 1.25 KB, at 1,077, `attachTable` alone within 2.25 KB, at 2,090, and `attachForm` alone
within 8 KB, at 7,312. `tokens.css` is within 7 KB, at 7,102 bytes, `base.css` within 3.25 KB, at
3,203, and `components.css` within 38.5 KB, at 39,240. The theme script stays within 1 KB of its
own, at 757.

- **Tokens.** `--dk-text-hero`, 2.25rem, sizes a hero's title from 48rem, larger than the display
  size. A band set apart takes the card's ground as its own and the page's as the one a piece in it
  steps to, as a panel does.
- **Sheets.** An `h3` in a section of a `dk-page` or a `dk-band` takes the body size, with
  `--dk-space-5` above it and `--dk-space-1` over its text, matching the explainer's.
  `dk-band-apart` paints a band on the card's ground. A `dk-band-hero` sets its `h1` at
  `--dk-text-hero` from 48rem and keeps the display size below it. `dk-visually-hidden` sits at the
  inline start of what holds it, so words hidden late in a wide table or a long line of code are no
  longer placed past the page's edge, and the table frame still takes no position, so a page's piece
  placed absolutely in a cell hangs over the page as before. Only a figure cell of
  `.dk-table-number` keeps to one line, not a column's header, whether the header sits in the
  table's head or in a row of `th scope="col"`, so a table of a word and two figures under headers
  of two words fits a 320px phone. A `dk-code` block that scrolls further shows the table frame's
  shade at each edge it scrolls toward, either way it reads, over its own ground, which it now sets
  with `background-color` so the shade's images are kept. In either frame the end's shade is gone a
  pixel before the scroll ends, so a frame that reads right to left and stops short of its last
  fraction of a pixel shows no faint shade there, and halfway along in a frame that scrolls less
  than two pixels, so its start shows none. `dk-app-body` as the content of a page that ends in a
  tab bar is no scroll container of its own, so the page scrolls whole and sticky content in it
  sticks to the screen. The strip moves its switches to a row of their own under 40rem rather than
  at 48rem or less, and still wherever its links leave them no room, so a tablet keeps the strip one
  row tall. A row of switches that wraps stands a step below the links at every width, by the
  strip's row gap, where a phone kept that step under them. The focused skip link stands in the
  strip's first row, its ring clear of the rule, and wraps within the strip's inset where its row is
  too narrow, so it stays within the screen at 320 wide and twice the text size. Its lines are never
  closer than its words at a larger font a page sets on it.
- **Docs.** The reference gives a content page's subheading its size and steps, shows
  `dk-band-apart` in the bands example and lists the hero's size among the tokens. Its table section
  says a figure column's header wraps, hidden words never widen the page and a page's absolute piece
  in a cell is not cut by the frame, its code block section says a block that scrolls shows the
  frame's shade and keeps hidden words from widening the page, and it says where the strip's
  switches move to a row of their own and where the focused skip link shows. A row of toggles in
  `.dk-tabs` that is one choice is named with `role="group"` and an `aria-label`, the page releasing
  the other toggles as one is pressed, with tabs for a choice that changes a panel and radios for a
  value a form sends. Decision record 30 names a band a visitor would jump to by its heading and
  leaves the hero and a section inside a group of sections unnamed, and the reference's bands and
  the site's group of sections follow it. A panel that starts a part of the page titles it with a
  heading one level under its section's, an `h3` in an explainer's section, and a raised panel with
  a heading at the screen's next level, an `h2` under its `h1`. A page that ends in a tab bar writes
  its content in a `main` with `dk-app-body`, padded as a frame's body is. Each control, app piece,
  layout, piece of page chrome and explainer piece the examples hold carries a lead of a sentence or
  two, which the site's pages of states show under its heading. The examples name their states in
  plain words, the busy button, the text button, the required checkbox, the failure with Try again,
  the tab bar, the tiles, the hero band, the content page and the panel among them, name the strip,
  the footer and the layout of a How it works page by that page rather than the kit's word
  explainer, and curl the apostrophes in state names as the leads do. The app pieces run in the
  order a screen reads: the frame, the tab bar, the raised panel, the tiles, the rows, the pinned
  table and the button grid. The bands example's hero holds the content page's one action, the
  accent button, after its lead, the band picture's heading reads Pass it around, and the stacks
  example's label is a `dk-note` over its value. The steps example writes a space between each
  step's title and its note, so the text a reader copies from the React output reads them as two
  sentences, as the markup does, and laid out markup drops a line that holds nothing but the spaces
  kept between two elements. The explainer's layout example adds a third level heading and its text
  to its first section. The strip example holds the theme switch in a section named Settings in
  place of a Tour button in a section named Tour, and its React attaches the switch. The skip link,
  the strip, the footer and the site header are drawn from one source in the reference and on the
  site, so the two never differ, and the pad of keys draws its Delete key as the kit's icon in an
  icon button, its hidden name kept, in both. The package README's What is in it lists the controls,
  the app pieces, the layouts, the page chrome and the explainer pieces by the page of the site that
  shows them, the toast, the stepper and the dialog among the controls. The package README's links,
  and the reference's link to the accessibility statement, point at the `design-kit-v0.9.7` tag. On
  the site, each section of a page of states, the tokens page among them, ends with a Back to
  contents link after its tests, which moves focus to the list of contents so the keyboard goes on
  from its first link. On a screen wide enough to hold the list beside the content, the link waits
  out of sight as a skip link does and shows when the keyboard reaches it, over the room before the
  next section, so nothing moves, and on a narrower screen it shows as tall as a link in the list, a
  thumb's size on a phone. Up to 48rem wide each list of contents runs in two columns where two hold
  its words. Each state's card sets its two copies side by side where each keeps the 18rem a phone
  draws it at, measuring its own width through a container query, and a card picturing an app's
  screen or its tab bar stacks its copies until each keeps the 20rem of the kit's narrowest phone.
  Stacked, the live copy comes first, and in forced colors the copy in the other theme is left out.
  A copy ends under what it holds, so a live dialog's copy ends under its button and the sheet's
  preview stands on its frame's floor. The chip beside a state's name breaks a line only between
  words and names every other kit class the state uses, so find in page reaches each one. A tap on a
  button or a link in a picture, on a page of states or the landing page, brings a note that it is
  only a picture, as a tap on a preview does. The tokens page opens with what tokens are and that a
  page's own styles can use them, shows one in use as `padding: var(--dk-space-4)`, and its leads
  say what each group is for in plain words, shorter, with no fact lost. It draws each spacing step
  as a bar the step long on a line of its own, with square ends, and shows contrast as a grid for
  each theme in place of its bars, the drawn colors across the top and the grounds down the side,
  pinned as the figures scroll on a phone, each cell holding a pairing's figure rounded down or a
  dash a screen reader hears as no pairing. The own palette page draws its contrast the same way.
  The Scale section is now Sizes, type and motion and keeps its id, each of its groups has an entry
  under it in the list of contents, and its sizes worked out from other tokens or the screen sit in
  a closed disclosure under the sizes set directly. Beside the content on a short window, the list
  of contents scrolls within the window, so every link stays in reach. With scripts off, the theme
  section says the page follows the system's setting, and the strip on every site page says a Theme
  switch sits there with scripts on. The controls page runs Buttons, Fields, Checkbox field, Stepper
  and Dialog, then Callouts, Toast and Loading and progress, then Theme switch and Copy button, then
  Pills, Tabs and Eyebrows. Pressing a toggle in its row of tabs turns it on and the others off. Its
  links among pages under Pills and its links in a row under Tabs are pictures, so its main holds no
  navigation but its list of contents, and notes under Fields and Checkbox field lead to the refused
  form on the behavior page, where the kit clears an error. The toast is one state card, its live
  copy holding the button that shows it. The React the page shows for the theme switch, the copy
  button, each stepper and the toast attaches the piece with `attachThemeSwitch`, `attachCopyButton`
  beside a `StatusLine`, `attachStepper` and `attachToast`, so a page that copies it draws what the
  live copy draws. From 360 wide the app pieces page draws its screens at least at the 20rem of the
  kit's narrowest phone, with the toast's buttons on its message's row. Its tall rows hold titles
  alone at the larger target, and its tiles carry `ground-peach`, `ground-sky` and `ground-leaf`
  with the rules that draw them shown beside their markup. A state can carry `says`, a sentence of
  what a screen reader finds in it, shown under each picture's name, and on the page Remove and Add
  a player act, each change said on the status line, the pad of keys writes into labeled outputs,
  and the raised panel leads to The pieces together. The layouts page prints each pictured page in
  the `main` a page writes it in, sets a band apart with a `band-apart` rule shown beside its
  markup, starts the content page's words at the page's inset with its list in discs, and names each
  stack with its step. The page chrome page pictures a site's header between the strip and the
  footer, on a wide screen and at the 20rem of a phone, the strip's theme switch in a section named
  Settings in each picture's own theme, and the skip link's markup and React with the main content
  it leads to, and says to press Tab, or Option Tab in Safari. On a phone a card picturing chrome or
  a page runs to the screen's sides, so a strip picture's links fit one row at 390 as the live
  strip's do, and says the skip link's target takes `tabindex="-1"`. A card's title is lighter than
  its section's heading, and a wide card keeps one copy to a row. The tokens page's group of
  shadows, stack order and grounds is Shadows, stacking and grounds, and each tests disclosure names
  its section for a screen reader. The app pieces page no longer pictures a screen with a raised
  panel above tiles, and its pictured toast's Undo carries `aria-keyshortcuts="F8"`, as the kit's
  toast gives a shown action.
- **Tests.** Browser tests read a subheading's size, weight and steps on a content page and a band
  in both themes, find a band set apart painted on the card's ground with its words in contrast in
  both themes, and read a hero's title at the display size below 48rem and at its own from 48rem.
  Browser tests in Chromium, Firefox and WebKit find no sideways scroll on a 320px page with hidden
  words in a wide table's last cell or late in a code block's line, either way it reads, no scroll
  down in a frame from a piece placed absolutely in a cell, fit a table of a word and two figures
  under two-word headers in a 288px frame with its headers in its head or its body, shade a code
  block's edges as it scrolls, either way it reads, over a ground that differs from the page's, and
  shade a code block that scrolls by a single pixel only once it scrolls, reading the drawn shade
  from a screenshot taken at CSS pixels. Browser tests keep the strip's switches beside the links on
  a tablet and below them under 40rem, below them wherever they do not fit at any width and text
  size, and a wrapped row of them spaced the same at every width. They keep the focused skip link
  within the strip's first row with its ring clear of the rule and its contrast held in both themes,
  within the screen and above the page's heading at 320 wide and twice the text size, long words
  included, and its lines apart at a larger font. They find the reference's bands and the site's
  naming only the band a visitor would jump to, a page that ends in a tab bar padded by the kit's
  class with sticky content in it sticking to the screen and nothing scrolling inside it, and the
  steps example's first step read as its title, a space and its note. Unit tests find every row of
  toggles in the reference and on the site named as a group, hold every piece the examples hold to a
  lead of a sentence or two, each sentence opening with a capital and ending with a stop, and lay
  out two elements with one space or two between them on two lines with no line of spaces between.
  The reference's own test writes a raised panel's title as an `h2` and a panel's as an `h3`. The
  kit's rows test stands a tall row of a title alone at the larger target, and one with a detail and
  a button at least as tall with its button in the middle, and the kit's grid test draws the Delete
  key as an icon larger than its neighbors' text, the key as large as they are. The kit's tests and
  the site's hold every React block shown to attach each piece it draws that the kit keeps hidden
  until attached, read from the kit's sources, and hold a state's React that is a module to
  type-check, against the sources and against the pinned version. The token tests check that each
  drawn color needs one ratio on every ground it sits on. The site's browser tests check what its
  pages now draw at a phone's width, a tablet's and a wide screen's, and its audit of each page of
  states with axe runs again with every disclosure open, each tab list in them giving one tab the
  tab stop, and names each finding with the elements it was found on. The site's audit holds each
  page's sheets to 15 KB, up from 14 KB, and the own palette page's to 15.25 KB, up from 14.25 KB,
  by the budget's rule of the larger measure over the pinned kit and the kit on main with a
  twentieth more, rounded up to a quarter of a kilobyte. In the repository's tooling,
  `npm run node-check` calls the `check-node` command from `@jasonsdevspace/repo-check` 0.7.0 in
  place of a copy kept here, which holds `engines.node`, `@types/node`, the workflows, the setup
  action the CI jobs share, any Dockerfile and the root README to the Node major in `.nvmrc`, and
  `npm run installs` holds only each package root's `.npmrc` and the oldest npm that reads its
  settings.

## 0.9.6

A choice whose words wrap keeps its box beside their first line, a line written just before a field,
such as one linking the terms a consent box agrees to, takes a field's steps, and a toast keeps a
control inside a frame scaled by zoom clear of it in Safari. The controls hear a frame of the page's
own origin only while a piece is attached in it, read no further into a frame of another origin than
the page can, and read a frame's element or a window's document only where the window is of the
page's origin, with no page error in Firefox or WebKit. Upgrading names what a page and its tests
must change. No public token is added or renamed. The theme script is unchanged, so
`themeScriptHash` is the same. size-limit now holds every budget but the theme script's, on the
built package, the controls minified as a site's production build sends them and every part gzipped,
and a limit rises only in a pull request that fails it, as record 13 gives. Every function of the
controls is within 18.25 KB, at 17,422 bytes, the module imported bare within 1.25 KB, at 1,077,
`attachTable` alone within 2.25 KB, at 2,090, and `attachForm` alone within 8 KB, at 7,312. Each
sheet is held as the package ships it, comments included, where the three were held together without
their comments: `tokens.css` within 7 KB, at 7,069 bytes, `base.css` within 3.25 KB, at 3,143, and
`components.css` within 38.25 KB, at 38,901. The theme script stays within 1 KB of its own, at 757.

- **Upgrading.** A choice a page writes by hand holds its words in `span.dk-choice-words` to have
  its box set beside their first line, as the kit's components now do, so a picture a test takes of
  a `CheckboxField` or a `ChoiceField` whose words wrap changes. A page sets no `display` of its own
  on a choice that marks its words and no content in its `::before`, which the kit draws its strut
  in, and the words of such a choice keep the label's font size. A press inside a frame of the
  page's origin that holds no piece, such as a click in an iframe editor's content, no longer counts
  as a press for a view on the page, so the view it brings leaves focus where the visitor is. Attach
  a piece in the frame, or draw a `useArrivalFocus` heading there, for its presses to count. Focus
  inside a frame of the page's origin held by a frame of another origin now reads as that outer
  frame, as the page reads it, so a toast or a dialog hands focus back to the outer frame rather
  than to the control inside, a press made there no longer counts, and a piece or a hook drawn in
  that inner frame reads focus as the outer frame, so it no longer works there as it does on the
  page. A page that moves an attached piece's element into another document, such as into a frame,
  takes the piece down and attaches it again, since the kit hears the documents the element sat in
  as it was attached.
- **Sheets.** A choice that holds its words in `.dk-choice-words` sets its box beside their first
  line. Its words and anything a page adds after them stand on the first line's baseline beside a
  strut, a space of no width the label's `::before` draws in the box's cell, and the box sits at the
  end of that first row with a margin making it a line tall, so its middle is the middle of the
  words' first line in any family and at any line height, while the words keep the label's font
  size. Words of one line still sit in the middle of the field's height, and of a thumb's on a
  phone, a mark taller than a line keeps the words and the box on its line, and a choice a field
  stretches keeps its parts a gap apart at its start. The control takes the label's type, so this
  holds on a page without the base sheet too. A choice that does not mark its words, and every
  choice in Firefox 120, which lacks `:has()`, draws as before, with the box in the middle of
  everything it holds. The strut's empty alternative keeps it out of the choice's name, though
  Firefox before 128 starts the name with it. `dk-field-intro` on a line written just before a field
  takes a plain form's step above it as a field does, or the flow's step in a page, a band, a stack,
  a panel, an app's body or a dialog, and stands its field the short step below it. The line holds
  to the field's measure.
- **Controls.** A toast reads what a frame of the page's own origin shows from the frame's visual
  viewport, since WebKit gives the document of a frame scaled by zoom a client size scaled by the
  zoom, which cut a control the toast covered to above the toast and left it covered. Every read of
  the frame that shows a document, and of the document a window shows, goes through one guarded read
  that gives null for a window of another origin. In Firefox, a document whose frame went on to a
  page of another origin still gives that frame's window, and a request to move focus asked inside
  such a frame no longer throws as it lands. In WebKit, which reports a page error on reading the
  frame of a window whose parent is of another origin, a frame is read only once its parent's
  document can be. A frame's document, and each around it out to the page, is heard while a piece is
  attached in it, as React Aria hears a window only once a component asks from it, and let go with
  the last piece's takedown. Focus entering a frame that holds no piece, a frame of another origin
  among them, clears a standing press, and so does focus going on from a frame holding a piece into
  a frame of another origin or one holding none, heard on that frame's document, or that frame going
  on to another page. A frame of the page's origin inside a frame of another origin is not heard,
  even with a piece attached in it. A frame inside a closed shadow root is heard while a piece is
  attached in it. A press made in a frame, or standing while focus is there, is cleared once the
  frame's last piece is taken down, a press in a frame the press itself takes from the page still
  counts, and a frame newly held has the open shadow roots around its focus heard. The walk of every
  frame of the page's origin from the page's load, at each frame's load and after each frame's next
  page begins, and the walk through frames of another origin, are gone, which takes the controls'
  budgets lower.
- **React.** `CheckboxField` and the choices of `ChoiceField` hold their words in
  `span.dk-choice-words`, so their boxes sit beside the first line of words that wrap.
  `useArrivalFocus` holds the frame its heading sits in while the heading is drawn, as an attached
  piece does, so a press there counts.
- **Docs.** The reference says how a choice marks its words and where its parts then sit, its HTML
  examples mark their words, and the known limitations name the strut in a marked choice's name
  before Firefox 128. The reference's consent box follows a line linking the terms, and the
  reference says why the link sits in neither the box's label nor its hint. The examples' refused
  consent box follows a line linking the kit's license, the terms the kit is offered under, and each
  box's error says where the terms are, since a refused submit moves focus to the box past them. The
  reference's "Where focus can be" and records 13, 19, 23 and 29 give the rule for the frames the
  controls hear, and record 19 the design it replaces. Record 13 gives the budgets' new rule,
  measured by size-limit with a fixed margin, and keeps the tables of the median rule it retires as
  a ledger. The root README gives the new limits, and no longer states the packed size, and the
  package record no longer tables what each piece and each function costs. No workflow writes the
  benchmark records any more, so the release no longer records the package or opens a pull request
  with the record, the release steps no longer review one, and `npm run bench:package` and
  `npm run bench:pages` write them when run by hand. The accessibility statement points at the
  Playwright config for the specs each engine runs. The package README's links, and the reference's
  link to the accessibility statement, point at the `design-kit-v0.9.6` tag.
- **Tests.** Browser tests wait on what each one asserts rather than on a fixed delay, so a focus
  grid square polls for a move and reads its answer again later, and the toast's two layouts of a
  frame scaled by zoom are tests of their own. Browser tests in every engine find a marked choice's
  box beside the first line of words that wrap and a choice that does not mark its words drawn as
  before, the consent box's link outside its label and reached by the keyboard just before it, and
  the frames the controls hear and let go as a piece is attached and taken down. A test's read of a
  control the keyboard reaches under a toast waits for WebKit's scroll to it, which comes in a task
  after focus moves, and a focus test pins down a first press in a held frame inside an open shadow
  root in Firefox. Firefox runs the tests of a coarse pointer it skipped. The site's keyboard test,
  in a file of its own, walks each page by Tab in both themes with the browser's own focus order.
  The site's tests run on every pull request, no longer pin its wording, and its panels on what the
  tests check link the spec files. In the repository's tooling, zizmor audits the workflows in place
  of the workflow test, size-limit holds the budgets in place of the budget tests, each engine's
  Playwright project lists the specs it runs and leaves out tests tagged `@no-webkit` or
  `@no-firefox`, lychee checks the Markdown's links and anchors, `tar` and `diff` check the packed
  kit, ESLint rules hold which modules read focus, the CI jobs share one setup action, Playwright's
  `github` reporter marks a failed browser test, and the jobs that release, pack the package or
  build the site to deploy set up Node without npm's cache.

## 0.9.5

Pieces inside shadow roots and frames hand focus back where a visitor expects it. A piece drawn
inside a closed shadow root reads focus there, a focus request asked from a closed root with its own
control as `from` lands, and views one press brings are ordered as the page draws them, so the first
in the page takes focus in every engine. A panel drawn beside its button inside an open shadow root
opens, closes and hands focus back there, one inside a closed root opens and closes, and a panel
whose buttons take no focus hands it to what follows the panel in the order the page draws it. A
dialog whose opener is gone hands focus to the frame the opener sat in, or to the main content
rather than the page's body, and a piece inside a widget in an app a component draws finds the app
frame's body. Focus inside a frame of the page's origin held by a frame of another origin is read
where it is, and a press there before the outer frame's load brings focus in Firefox as it does in
Chromium and WebKit. A press inside a closed shadow root the kit has read focus in, and a form
submitted inside an open shadow root, bring focus to the view they draw for the first time, and the
React hooks read where focus was inside a closed root through an element they hold. A page draws one
setting a visitor turns on or off as a checkbox field, `CheckboxField` in React, and a form's
refusal counts each such box as its own field. A narrow table fits a 320px phone, and a page that
draws only some of the React components and hooks sends only their code. Upgrading names what a page
and its tests change. No public token is added or renamed and the theme script is unchanged, so
`themeScriptHash` is the same. The budgets are set under record 13's rule and measured from the
package as npm ships it, with one median. The release measured whole left less room than a function
of the usual size under each budget of the controls, so each is set again: the controls within 26.75
KB as a bundler sends every function, at 26,537 bytes with a median function of 664, the module
imported bare within 2.75 KB, at 1,925 bytes, `attachTable` alone within 3.75 KB, at 3,175, and
`attachForm` alone within 11.5 KB, at 11,075. The sheets stay within 13.25 KB, at 13,253 bytes with
a median piece of 179, and the theme script within 1 KB of its own, at 757.

- **Upgrading.** A page's own `fieldset` of settings that holds checkbox fields, each a `.dk-field`
  holding its box's `label.dk-choice` itself, now has each box refused as its own field, so a test
  that found one error above the whole section finds it above the unchecked box, with that box alone
  marked and named. A checkbox field now hugs its words, starts its hint under them and takes a line
  of its own in a `dk-fields` row. At 48rem wide or less a table's cells keep a step closer to each
  other, so a picture a test takes of a table there changes. A dialog whose opener is gone, or that
  opened with nothing focused, hands focus to the frame the opener sat in while that frame is still
  on the page, and otherwise to the app frame's body or the main content, so the main content must
  take focus, as the skip link's markup lets it, and a test that found focus on the page's body
  there finds it on the frame or the main content. A dialog whose answer removes what opened it
  gives `returnTo` a nearer place. A panel whose buttons take no focus as it closes hands focus to
  the first stop after it in the order the page draws it, which may sit inside a following widget or
  frame, where focus passed over them to the next control in the page's own markup. A piece or a
  hook drawn inside a closed shadow root now keeps and hands focus back there, where it went to the
  main content or the page's body, and a view brought for the first time by a press inside a closed
  shadow root the kit has read focus in, or by a submit inside an open shadow root, now focuses its
  heading, where focus stayed where it was, so a test that read focus on the main content, the body
  or the pressed control there finds it inside the root or on the heading. A focus request that a
  widget in a closed shadow root asks with its own control as `from` now lands, so a page that moved
  focus itself to work around its drop can leave that to the request. `./react` gains
  `CheckboxField` and its props type, and exports nothing less. A panel the page draws after
  attaching its button, in a root other than the one its panel was found in as the button was
  attached, or the button's own where none was, is no longer found, so a page attaches the button
  once its panel is drawn.
- **Sheets.** At 48rem wide or less a table's cells keep a step closer to each other, so a table
  of a word and four short figures fits a 320px phone at the usual text size. A `.dk-field`
  holding a `label.dk-choice` itself is a checkbox field. Its label hugs its words, its hint
  starts under the words, past the box, and in a row of fields it takes a line of its own. In
  forced colors a choice that is off is drawn in `GrayText`.
- **Controls.** A piece reads focus through the element it holds, into each closed shadow root
  around that element, so a stepper going read only or taken down, a form's refusal, a panel, a
  dialog, a toast, a theme switch, `useFocusAfterDraw`, `useFormRefusal` and `useArrivalFocus`
  inside a closed root keep and hand focus back there, and a request asked with a control inside a
  closed root as `from` lands, a dialog's own button closing it included. Each place a request
  keeps is compared in the same view as focus read through its own element. Views brought by one
  press are ordered as the page draws them, through slots, shadow roots and frames of the page's
  origin, so the first in the page takes focus in every engine. A form's refusal takes a checkbox
  field, a field holding its box's label itself, as its own field even inside a page's own
  `fieldset` of settings, so one box left unchecked there draws its error above that box alone,
  marks it alone and names it, where the whole section was taken for one set of choices. Where the
  walk down from the page reaches a frame of another origin, it looks through the frames that
  frame holds, which the page reaches by their windows, for the frame of the page's origin that
  has focus, and reads on inside it. An element there is seen at the page's level as the frame of
  another origin that holds it, kept by its window as the reader goes through, so one inside a
  closed shadow root is found too, and a piece in a frame beside it lifts it the same way. While
  the browser's window itself has no focus, focus there reads as the frame of another origin. So a
  panel, a stepper, a toast and a dialog there hand focus back to the control that had it, and a
  request asked from there finds its id on the page. `attachPanel` looks for a button's panel by
  its id from the button's own root out through each host to the document, as a focus request
  finds an id, and keeps each panel's state by the root that holds it, so a widget's panel and the
  page's with the same id stay apart. The press, Escape and the corner Close are read inside an
  open shadow root, and on a closed one a button sits in, which the kit listens on. Where no
  button takes focus as the panel closes, focus goes on to what follows the panel, past the widget
  to the page where the widget holds nothing after it. A dialog keeps the frames its opener sits
  inside as it opens, and where the opener has gone and `returnTo` gives nothing that takes focus,
  hands focus to the innermost of them rather than leaving it on the page's body. Where a dialog's
  opener, `returnTo`, what the browser handed focus to and the frames around the opener all take
  no focus, or nothing had focus as it opened, the dialog hands focus to the app frame's body or
  the main content, as the other pieces do, the page's before the dialog's own where a dialog
  inside a frame was opened from the page. A page that opens a dialog with nothing focused now
  finds focus there as it closes. Where no button of a closing panel takes focus, focus goes to
  the first stop after the panel in the order the page draws it, through a slot to a control
  slotted into a widget after its panel, into a following widget's open shadow root, to a
  following frame and to a custom element whose closed shadow root takes focus, rather than past
  them to the page after the widget. The walk stops at the first stop that takes focus. Where
  nothing nearer takes focus, a piece tries the app frame's body and the main content from its own
  shadow root out through each slot and host to the document, each in order, so one that takes no
  focus is passed over, rather than looking in its own root and the document alone. The kit hears
  the presses and keys inside each closed shadow root it has read focus in, by listeners on the
  root itself, and a press keeps the control it was made on. Before, a press inside a closed root
  reached the page as a press on its host, so the view it brought took no focus. The kit hears a
  submit inside each open shadow root that focus enters, that a key or a click passes through, or
  that holds a node the kit reads focus through, by a listener on the root itself, since a submit
  never leaves the root its form is in. That covers an open root inside a closed one the kit
  hears, and one focus already sat in as the kit loaded, on the page or in a frame of the page's
  own origin, and a field that sends its own form once a phone fills in a code. Before, the page
  never heard such a submit, so the view a submit inside a widget's open root brought took no
  focus. A form a script submits inside an open root that focus has not entered since the kit
  loaded, that no key or click has passed through and that holds no node the kit reads focus
  through still counts for nothing, and so does one inside an open root within a closed root the
  kit has not read focus in. The helper that reads which options an attach was given returns
  nothing in plain words where no key of its own has a value, as the stricter check that every
  path returns asks, with no change to what any control does. `attachPanel` finds a button's panel
  root once, as the button is attached, and keeps it, so no read moves a panel's state between
  roots. The code that hears a closed shadow root sits in the module a piece that reads focus loads,
  not the one every page that imports the controls loads. The search for a frame across another
  origin keeps the frame it finds, a key press is checked once, and an input is kept for a closed
  root's listener only once one is heard.
- **React.** `CheckboxField` draws a checkbox field, its label wrapping the box and pointing at
  it, its error before the label and its hint after it, both describing the box. With `readOnly`
  it draws the box's state in words, "On" or "Off" unless `onWords` and `offWords` give others,
  with a hidden field carrying its value while it is checked. Each hook, or the few of one kind,
  and each component, or the few that share their parts, is a module of its own that `./react`
  gathers, so a site's bundler no longer puts every hook and every component's markup in a chunk
  all its pages load. A page that keeps a status line, a skip link and the theme switch beside
  screens that refuse a form, move through a group of cells and draw a stepper, a toast and a
  checkbox field sends none of their code. What `./react` exported before is unchanged.
  `useFocusAfterDraw` reads where focus was through its target where that is an element,
  `useFormRefusal` through the form a refusal is for, the newest for the page's own and each form
  for its own failed submit, and `useArrivalFocus` through its heading once it is drawn, so inside
  a closed shadow root a visitor who moves to another control there before a request lands is left
  there. `useArrivalFocus` reads where focus was through the control pressed as its view first
  draws, before its heading is there, so its heading takes focus, a visitor who moves on to
  another control in the root first is left there, and a field the view focuses as it draws keeps
  its focus. The first press in a widget the kit has not read focus in yet still brings no focus.
- **Docs.** The reference's sections on an id inside a shadow root, focus on arrival and where focus
  can be, and record 19, say what a piece inside a closed root reads. The reference's "Where focus
  can be" and record 19 say what each piece reads on the page, in shadow roots open and closed and
  in frames of the page's origin and of another, and where a page reads focus short of where it is.
  The reference says how narrow a table fits a 320px phone. The reference gains a section on the
  checkbox field, a `CheckboxField` props table, and a pointer from the choice fields and from the
  words a refusal uses for a box that stands alone. Record 20 says each hook, or the few of one
  kind, lives in a module of its own, that the markup components import no effect and no hook's
  module, and how the React entry is tested. The reference's section on where focus can be says
  focus in a frame of the page's origin held by a frame of another origin is read where it is. The
  reference and record 19 say a panel's state is kept by the root that holds it, that a screen
  reader follows `aria-controls` within one root only, so a panel belongs in its button's root, and
  that focus goes on past a widget as its panel closes. The reference's dialog section and its
  section on where focus can be say a dialog whose opener has gone hands focus to the frame the
  opener sat in. The reference's dialog section says where focus goes once nothing nearer takes it,
  that the main content must take focus, as the skip link's markup lets it, and that a dialog whose
  answer removes what opened it gives `returnTo` a nearer place. Its section on where focus can be
  says what a dialog and a toast do where the page takes a frame away or removes a dialog's opener.
  The reference's panel section says what follows a panel is read in the order the page draws it,
  and record 19 says the walk for it runs only where every button is off. The reference's section on
  handing focus back says where that last place is looked for. The reference's section on where
  focus can be says what each hook reads where focus was through inside a closed root, that a move
  into another closed root or a target given as an id or a function is read as no move. Its section
  on an id inside a shadow root says `useFocusAfterDraw` given an element target there finds its
  fallbacks' ids inside the root. Record 19 says the kit hears presses inside a closed shadow root
  once it has read focus there and names what was turned down, and the reference says so in its
  sections on where focus can be and focus on arrival. Record 19 says the read on a blur goes
  through a frame of another origin to the inner frame of the page's origin that has focus, so a
  press there stands before the outer frame's load. The reference says such a frame is heard as
  focus comes into it from the page. The package README and the reference link the accessibility
  statement at its new path. Record 19 says a form submitted inside an open shadow root counts as a
  press and names the cases it leaves, and the reference says so in its section on focus on arrival.
  The description in the package's manifest drops where the kit came from, which the README says, so
  npm shows it whole rather than cutting it mid-word. The reference's saved games example names its
  search's wait for typing to stop, which its tests read. The accessibility notes drop the limits of
  a focus request from a closed shadow root and of views in different trees, which this release
  lifts, name the first press in a closed root the kit has not read focus in and a form a script
  submits in an open root that focus never entered, and say a screen reader hears only the expanded
  state of a button whose panel sits in a root around its own. The package README's links, and the
  reference's link to the accessibility statement, point at the `design-kit-v0.9.5` tag. Record 19
  and the reference's panel section name a panel drawn later in another root as out of reach, and
  record 13 says why the module imported bare grew in this release.
- **Tests.** The focus grid's squares for a closed shadow root pass for every piece drawn there.
  Browser tests land a request a widget's button in a closed root asks with itself as `from`, and
  one a dialog's own button there asks as it closes the dialog, move focus off a dialog's corner
  Close to its first field there, land a page's request after a panel there hands focus back, focus
  the page's heading before a widget's and a slotted title before a widget's own heading brought by
  the same press, open a theme switch in a closed root by a press with focus on the chosen choice,
  and raise no error for a request whose where focus was sits in a fragment, in Chromium, Firefox
  and WebKit. A browser test in Chromium, WebKit and Firefox runs each place focus can be against
  each piece that reads it and names each square that fails with its cause and the answer it gives.
  A browser test draws a record table of a word and four short figures at 320px wide, on a content
  page and in an app's frame, and finds its frame does not scroll. A refused submit in a page's own
  section of two required boxes draws one error, above the unchecked box. Browser tests in Chromium,
  Firefox and WebKit find the box named by its label and described by its hint, the error above the
  box with focus on it, in a form written by hand and in one React draws, the label a target of the
  field's height and a thumb's on a phone, the hint starting under the words and never toggling the
  box, no audit failure in any state, and a long label wrapping at 320 wide and twice the text size.
  In forced colors an invalid box has a dashed line and one that is off is drawn in `GrayText`. A
  build test bundles a site of two pages from the package as npm ships it and holds a page that
  keeps a status line to none of the form's, the group's, the stepper's, the toast's, the checkbox
  field's or a plain field's code. It also holds a page alone that keeps a status line or a busy
  button to none of the other pieces, and a page that loads the toast and the stepper later through
  `import()` to keeping them out of its first chunk. The test that the React modules reach the kit
  only through the entry reads every module and holds the modules of markup components to importing
  no hook's module, and the lint that keeps effects out of the markup covers every module of
  components, a new one included. A browser test hands focus back to a panel's button in a closed
  shadow root that holds a frame of the page's origin inside one of another origin. The focus grid's
  squares for a frame of the page's origin inside one of another origin pass for every piece in
  Chromium, Firefox and WebKit, and none is listed as failing. The focus grid's panel squares for an
  open shadow root and an open shadow root inside a frame pass, and the closed shadow root's panel
  now opens, closes and hands focus back to its button. Browser tests close a widget's panel by its
  Close and by Escape apart from the page's panel with its id, hand focus on past the widget, open a
  widget's panel as its button's markup says once the button before it left, close by Escape a
  page's panel opened from a widget's button before the page drew it, keep the page's open panel its
  own as a widget draws a panel with its id, and open and close a panel inside a closed shadow root.
  The focus grid's dialog square for a frame that has loaded its next page finds focus on the frame
  in Chromium, Firefox and WebKit. The focus grid gains a row for a frame the page takes away while
  a piece is open and a column for a dialog whose opener the page removes, and the dialog's squares
  there find focus on the main content, or on the frame the opener sat in while that frame is still
  on the page. Browser tests find focus on the main content without the page scrolling where a long
  page removed a dialog's opener, on the app frame's body where a dialog opened with nothing
  focused, and on the page's main content where a dialog inside a frame was opened from a control of
  the page the page removed, in Chromium, Firefox and WebKit. Browser tests close a panel inside a
  widget with its button off and find focus on a page's button slotted after the panel, on the first
  control inside a following widget's open shadow root, on a following frame and on a following
  custom element whose closed shadow root takes focus, and past a panel slotted through two widgets,
  never to a control before it, in Chromium, Firefox and WebKit. A browser test closes a panel
  inside a widget in an app drawn by a component, with nothing nearer to take focus, and finds focus
  on the app frame's body in Chromium, Firefox and WebKit, written into the app, slotted into it, or
  past a widget's own main content that takes no focus. The engine lists name, for each spec run in
  WebKit or Firefox, the whole spec, the tests its reason covers, or every test but those it leaves
  out, and a check holds each list to the tests Playwright runs in that engine, failing on a name no
  spec holds. For a frame of the page's origin inside one of another origin, the focus grid waits
  for the outer frame's load as well as the inner frame's page before a square runs, since the kit
  hears the inner frame at the outer frame's load, so a press there is no longer made before it is
  heard. A browser test brings a view by a press in such a frame while the outer frame's load is
  held, and finds the view's heading focused in Chromium, Firefox and WebKit. The focus spec's test
  of a page left and gone back to goes back only once the page it went to has its document parsed,
  by which time Chromium has attached that page, rather than at the commit, where a goBack could
  fail with no active page. Browser tests land a `useFocusAfterDraw` request inside a closed shadow
  root, focus a `useArrivalFocus` heading there as its key changes and a `useFormRefusal` form's
  first field in error, and find focus left where it moved inside the root before any of them lands,
  still there some frames later, and a row that removes itself there finds the next, in Chromium,
  Firefox and WebKit. Browser tests bring a view by a press inside a closed shadow root in Chromium,
  Firefox and WebKit: its heading takes focus, a visitor who moves first is left there, a field the
  view focuses above or below its heading keeps focus, a Tab or a click on nothing after the press
  leaves focus where it is, and a widget the kit was never handed a node of takes no focus for its
  first press and takes it from the next. Browser tests submit a form inside an open shadow root in
  Chromium, Firefox and WebKit, by Enter in its field, by Enter or Space once focus is on its submit
  button, by a pointer on that button, by a script after a click in the root or after focus entered
  an open root inside a closed one, by its own field once a code is filled in, by a script where its
  field had focus before the kit loaded, on the page and in a frame, and by a script beside a
  heading the kit reads focus through, and find the view the submit draws for the first time taking
  focus. A form a script submits in a root focus never entered brings its view with no focus, and
  the next submit after a click there brings focus. The browser test of a control inside a frame
  scaled by zoom beside the toast reads where the button sits inside the frame once two reads in a
  row agree, and holds the toast to that layout, since WebKit lays the document of a frame scaled by
  zoom out larger than it draws it on some loads and at the size it draws it on others, where the
  test took the first for granted and failed when CI met the second. A test holds each published
  package's description under npm's cut. The browser tests name each key read through an index
  signature in brackets, as the stricter check on index signatures asks: data attributes, the record
  of controls a page draws by name and of the form errors it shows, and computed style properties
  outside TypeScript's own list. The package's install smoke test stays outside the lint, and so
  outside the rule that a disable comment says why, since it imports the package's build, which does
  not exist yet when the lint runs. The tests that type a search into the saved games type on a
  stopped clock and run it on purpose, so a pause between keys on a loaded machine never reads as
  typing that stopped. The test of a search that matches nothing finds a pause shorter than the wait
  saying nothing, since each key starts the wait again, and finds the line still empty a moment
  before the words are due after the last key. Browser tests give a checkbox field a line of its own
  in a row of fields, draw a refused box's error right before its label, order views brought by one
  press through a frame of the page's origin, refuse each of two forms in a closed shadow root for
  its own submit alone, read focus in a frame of the page's origin inside one of another origin as
  that frame while the browser's window has no focus, and stop the panel's walk at a closed details'
  summary. A unit test draws a read-only box that is off in the words given, the checkbox field's
  markup is checked by its parts, and the panel walk's cost is counted by its own selector against a
  tight bound. A button attached before the page puts it beside its panel, and one moved out of a
  widget, taken down and attached again, each find their panel.

## 0.9.4

Fields line up and hold together. A read-only stepper lines up with the read-only fields beside it,
a stepper is as tall as the fields beside it on a wide page, a field holds to the measure in a page,
a band or a stack, a `dk-fields` row sets fields side by side where they fit and each on its own
line where they do not, a field keeps its control at its own height beside a taller one, a stepper's
field keeps its stepper inside it in a page's own row, and `ValueField` draws a read-only value of
words that wraps and shows whole. A plain form spaces a row of actions and a callout as it spaces
its fields, a field's long words break inside its column, and an address in an error breaks after
its "@". A busy button shows three dots once its wait has passed, not only that it is off. A stepper
is wrong exactly where the browser's constraints say its field is and is the one owner of its error,
so a refused form shows one error for it and says one message. It shows its error for letters as
focus leaves them, names its field first in what it says of its error, holds the error back while a
press below it is down so the click lands, and hands focus to its value or its group as it is taken
down with a button focused. A dated field's range error gives its limit in words a visitor reads,
and the words for a limit and a step name them as the field reads them. A page can build an error
summary that lists a stepper showing its own error, from a second list `invalid` is handed. F8
reaches a shown toast's action from anywhere on the page and sends focus back, as record 29 has it.
The dialog, the panels, the toast, the stepper, the form, a grid of cells, a table and the focus
requests work inside a frame of the page's own origin that the page drives, a press or a key inside
such a frame counts for a view's arrival, and a focus request asked by id from a widget's shadow
root finds an id in the page's own markup. `focusOnArrival` honors its signal, every attach tells of
a missing part at its first attach, a page's function that throws as the status line reads it leaves
the line free, and a dialog puts back a page's own `closedby` as it is let go. In Chrome a change to
a page restyles only what it touches, in Safari a page that sets its root font size keeps the room
under a toast and over a tab bar, and a date or time field draws the kit's focus ring. The controls
ship in parts a page's bundler can split, so a site sends each piece's code only to the pages that
use it, and a page that imports a function of the controls bundles nothing of the theme script.
Upgrading names what a page and its tests change. No public token is added or renamed and the theme
script is unchanged, so `themeScriptHash` is the same. The budgets are set under record 13's rule
and measured from the package as npm ships it, with one median: the sheets within 13.25 KB, at
13,149 bytes with a median piece of 183, the controls within 24.25 KB as a bundler sends every
function, at 24,008 bytes with a median function of 671, the module imported bare within 2.25 KB, at
1,433 bytes, `attachTable` alone within 3.5 KB, at 2,699, `attachForm` alone within 10.5 KB, at
9,959, and the theme script within 1 KB of its own, at 757.

- **Upgrading.** A test that reads the kit's default error words expects the words 0.9.4 writes:
  "Enter an email address like name@example.com here." and "Enter the full web address, with
  https:// at the start." where 0.9.3 put punctuation against the value, a dated limit in words a
  visitor reads, ending on "or later" or "or earlier", as "Enter November 22, 2026 at 9:00 AM or
  later." where it showed the raw value and "or more" or "or less", a year under a thousand written
  to four digits, as "Enter January 1, 0050 or later.", a limit in the Gregorian calendar and Latin
  digits under a language tag that picks another, and step words counted from the browser's step
  base, as "Enter 2, or 2 plus a multiple of 5.". A test that reads a stepper's words as focus
  leaves a wrong value finds the field's name first, as "Bid: Error: Enter a whole number from 0 to
  10.", where it found the error alone, and a page whose `rangeError` already names the field drops
  the name from it, since the status line says the name before it. Words for a press, the value
  alone, stay as they were. A field's name the kit reads, in a stepper's words and in a refusal,
  leaves out what its label or legend hides from a screen reader, so a test that heard "Bid
  (required): Error: …" hears "Bid: Error: …". A required stepper submitted blank, or holding
  letters, shows its own range error at a submit, where the form drew "Enter a value." or "Enter a
  number." above it. A test that finds a stepper's value by its label, as Playwright's `getByLabel`
  or Testing Library's `getByLabelText` do, finds the stepper's box as well, since the box is a
  group named by the same label, so it finds the value by its `spinbutton` role and its name, as
  `getByRole('spinbutton', { name: 'Players' })`. A page that writes a stepper by hand gives its
  label an id, such as `id="players-label"`, and its `dk-stepper` box `role="group"` with
  `aria-labelledby` naming that id, so the box focus goes to has a name. A box without the role
  still takes focus, with no name. A page whose own element has the id of a React field followed by
  `-label` renames it, since `Field`'s label takes that id. A page that relied on a blank stepper
  showing its error without `required` adds `required` to the stepper, as
  `<StepperField required />` or on the input. A stepper left blank that is not required shows no
  error and its form saves, and `mark="required"` only says so in the label. A page's `errorWords`
  and a field's `data-error-*` do not reach an attached stepper with a range error, so a page that
  gave words for a stepper's failure there gives them as `rangeError` on `StepperField`, or in the
  range error's markup, written as an instruction, since it is shown for a blank required field and
  for letters as well as a value past the limits or between steps. On a page wider than 48rem,
  outside an app's frame, a page that ends in a tab bar and their dialogs, a stepper is
  `--dk-field-height` tall, 36 pixels, where it was 44, so what follows it sits 8 pixels higher, and
  a page that wants more gives it `dk-stepper-tall`, `tall` in React, 56 pixels, since nothing gives
  a stepper the earlier 44 pixels and its buttons keep their width, with `--dk-fields-least` at
  12rem in a `dk-fields` row. A page that sets fields side by side in a row of its own, a flex or
  grid row of `dk-field` elements, moves them into a `dk-fields` row, which wraps them onto lines of
  their own where they do not fit, stands their controls level, holds the row to the measure and
  spaces it in a plain form, and drops its own rules for the row, or sets `--dk-field-measure: none`
  on its own row. A field in a page, a band or a stack, in a form there too, and a callout in such a
  form, are no wider than `--dk-measure`, and a page that wants one to run its column's width sets
  `--dk-field-measure: none` on the field or on its form. A page that gives a field more height than
  its parts and wants the control to fill it sets `grid-template-rows` on the field with `1fr` for
  the control's row, as `auto 1fr` for a label and its control or `auto auto 1fr` with a hint. A
  form with no class attribute that a page lays out as a row, holding a row of actions or a callout
  after a field, has room above them, so give it a class. An empty callout written in a plain form
  without `data-empty` counts as one of the form's blocks, so first in the form it puts a step above
  the field after it, and a page marks it `data-empty`, as `Callout` does for a live callout with
  nothing to say yet. A read-only `InputField` is one line and cuts off words that run past its
  edge, so a page that shows a value of words read only draws it with `ValueField`, or writes
  `<textarea class="dk-textarea dk-value" rows="1" readonly>` in its field, and keeps a read-only
  `InputField` for a short figure or a field held read only for a moment while it saves. A read-only
  `SelectField` draws that textarea in place of an input, so Enter in it does not submit the form,
  and a page's own rule for its `dk-input` does not reach it. Every button keeps a band of 0.375rem
  above and below what it holds, so a button whose content is taller than one line of its words,
  words that wrap, an icon or a picture larger than the text or a page's own element inside it,
  stands up to 0.75rem taller than in 0.9.3, and a page that drew such a button at a height of its
  own checks it. A page that styles a kit button's own `::after` resets the properties a busy
  button's dots set there, and an element a page places absolutely inside a busy button sits against
  the button while it is busy. A React page that attaches `attachForm` to a form it still draws, as
  from an effect, moves to `useFormRefusal` and draws each error from its state, while a page that
  renders the React components to static HTML and attaches the form from plain script keeps
  `attachForm`. `invalid` is called with two arguments, `invalid(failures, shown)`, and can be
  handed an empty first list, where the only fields that fail are steppers showing their own error,
  with the refusal still following, so a page does not take an empty list for a pass nor read the
  first failure as present, and builds a summary from `shown`, which lists such a stepper with its
  error's words. A page that hands `invalid` a function with a second parameter of its own, such as
  a flag with a default, or that reads a rest parameter or `arguments.length`, gets the second list
  there, and wraps the function to take the first list alone. A second parameter typed as something
  else fails the type check. A dialog taken down puts back the `closedby` the page gave it before it
  was attached, so a page that counted on the takedown to leave none sets the attribute it wants
  after the takedown. A page that writes a shown toast into a live app's frame by hand, with
  `data-shown` and no `attachToast`, writes `data-toast-rows` on the frame too, with the value of
  the toast's `data-rows` or with no value for two rows. A dialog on a page with an app's frame, or
  one that ends in a tab bar, is written inside the frame, or before or after it as its sibling, and
  one a page writes apart from its frame, such as one it portals to the body beside a wrapper that
  holds the frame, takes the class `dk-dialog-app`. A page that sets `--dk-target`,
  `--dk-target-large`, `--dk-space-1`, `--dk-space-4` or `--dk-text-caption` on its root, and wants
  the room the root keeps under a toast or over a tab bar to follow, sets `scroll-padding-bottom` on
  its root in a rule of its own. A focus request from `moveFocus` or `focusOnArrival` that a long
  render holds past a second lands, so a page that relied on the drop to leave focus alone after a
  slow render calls the request off instead.
- **Sheets.** A read-only `dk-stepper-value` shown alone starts its figures at a field's inline
  padding, where a read-only field's words start, and stands at a field's height at each width,
  unless the stepper is tall, where its figures start at the same place and it keeps the larger
  target. An inline stepper's read-only value keeps its centered figures at its row's end, as tall
  as one that can be changed. While a button keeps focus as the field turns read only, the value
  keeps the editable stepper's place and the hidden button keeps its room out of sight, so nothing
  moves under the focused button. Both rest on `:has()`, and without it a read-only value keeps its
  centered figures and every hidden piece stays hidden. An editable stepper is unchanged. In a form
  with no class attribute, a field, a row of actions or a callout that is not empty stands
  `--dk-space-4` below what sits above it, once another of those has come before it, wherever a
  hidden input or a script sits between them, where before only a field after a field stood apart
  and the README's buttons sat flush under the select above them. Only the kit's own blocks are
  spaced, so a page's own markup in a plain form draws as it would in a form with a class, and a
  block out of sight or an empty callout counts as none. `.dk-field` gives its one column no least
  width, so a word with no place to break, such as the email address in the kit's own error, breaks
  inside the field at 320 wide and twice the text size rather than hanging past its edge, in a
  narrow form and beside a button in a page's own row. A busy button marked off, once `--dk-wait`
  has passed, draws three dots centered at its foot as its `::after`, a gradient repeated across a
  box exactly three dots wide, so every engine draws three at every text size. They are in `--dk-fg`
  and pulse no fainter than 3:1 on the kit's grounds, stand still under reduced motion, and keep the
  system's gray in forced colors, where they stand still too. A busy button not yet marked off draws
  none, so no dots sit on the accent's fill. They are centered whatever the button's own alignment,
  take no place in the row and hold no words, so the button keeps its size and its name. Every
  button keeps a band of 0.375rem above and below its words, inside the height of a button of one
  line, so the dots never meet words that wrap or grow. A text button keeps only what the leading
  around it leaves short of that band, so a line of it in ordinary text keeps the button's height. A
  busy button is `position: relative`, which the dots are placed against. A field anywhere in a
  page, a band or a stack, and a callout in a form there, take `--dk-field-measure` as their widest,
  `--dk-measure` until a page sets it, so a field for a short name never runs the width of a wide
  panel and a form's callout ends where its fields end. A page narrows one with a shorter length,
  for a short answer such as a ZIP code, or widens one with `none`. A field in a dialog or a popover
  keeps the width the dialog or popover gives it, which a page may widen. A `dk-stepper` draws the
  focus ring where the browser shows focus on it. A `dk-field` holding a `dk-stepper`, not inline,
  is never narrower than the stepper with its buttons at their least width, wherever the page's row
  leaves its items their own least width, so in a page's own flex row beside a text field the
  stepper stays inside its field. The stepper alone sets that width, so a long word, a picture or
  words that never wrap in the label, hint or error leave the field as wide as its stepper. A
  stepper's button is the target wide at most, its edge included, in place of a width, so it asks
  for the target where there is room and for its least width where there is not, and a thicker edge
  a page gives it no longer widens it. The field's least width rests on `:has()`, and without it the
  field keeps none. `.dk-field` sets `align-content: start`, so a field stretched to a taller row,
  as beside a field whose label wraps, keeps its label, hint, error and control at their own heights
  and leaves the spare room below them. Two text fields in a `1fr 1fr` row at 390 wide keep their
  inputs at 44px where the shorter one grew to about 55px, and a stepper's field in an `auto` column
  at 320 wide and twice the text size keeps its buttons at the target. An inline stepper in a taller
  cell keeps its label and stepper at the top, its label level with the labels beside it, where it
  sat lower before. A field drawn alone is drawn as before. `dk-fields` is a row of fields that
  wraps. Every field in it starts from `--dk-fields-least`, 10rem until a page sets it, a stepper's
  width rounded up, and shares what is left, so no label, hint or error moves the field beside it.
  Two fields share a line where the row is at least 21rem wide, two lengths and the gap, which in a
  page's column is a screen from 368 pixels, and a narrower row or a larger text size stacks them,
  every label whole. The fields stand `--dk-space-4` apart both ways and line up along their foot,
  so their controls stand level where one label takes two lines or one field shows a hint or an
  error. An inline stepper and a choice field each take a line of their own. The row holds to
  `--dk-field-measure` as a field does, a field in it narrows by the same property, and in a form
  with no class attribute the row stands `--dk-space-4` from the fields around it. A `dk-fields` row
  written straight in a panel, a dialog, a stack or anything else that spaces what it holds by
  `--dk-flow-step` stands its lines that step apart, where it stood them `--dk-space-4` apart
  everywhere, wider than the step between the fields around it in a panel, a dialog or a stack
  inside one. A row in a plain form keeps the form's step. A text button's band is written from
  `--dk-leading-tight` rather than a length of its own, at the same size. No rule writes a `:has()`
  on the root, the body, an app's frame or a page that ends in a tab bar unless it draws that
  element, since Chromium restyles everything inside an element whose `:has()` draws something else.
  The body is the subject of its own rule for the padding under a page's toast, and a body that is
  itself the frame takes none. An app's frame keeps the room under its toast by `data-toast-rows` on
  the frame, and a pictured frame by the shown toast it holds. A dialog takes an app's sizes where
  it sits inside a frame or a page that ends in a tab bar, beside one, or carries `dk-dialog-app`.
  On a page of about 2,300 elements in Chromium 158, an element added restyles 10 elements in 0.14
  ms where it restyled every one in 12 ms, and words said on a status line take 0.06 ms where they
  took 6 ms. Showing a toast restyles the whole page once where it did twice. The room in a frame
  under a floating toast, and a dialog inside or after a frame, hold in a browser with no `:has()`,
  where a toast that takes its row above the dock still floats with no room kept. A picture of a
  frame with a shown toast inside a live frame leaves the live frame's body as it is. The root's
  `scroll-padding-bottom` under a shown toast on a page with no frame, and over a tab bar that ends
  a page, is written in em through working values in the tokens sheet that hold each token's number,
  where it was written in the tokens' rem. Safari draws a rem in a property of the root itself from
  16px whatever size the page sets there, so with `html { font-size: 200% }` it kept 114px under a
  toast 186px tall and 73px over a bar 113px tall, and Tab set a link wholly under each. It keeps
  226px and 146px, as Chromium and Firefox do. A page at the usual root size, and every other
  browser, draws as before. A `dk-stepper`'s buttons and its `dk-stepper-value` set no height of
  their own, so each takes the height every button and field takes: `--dk-field-height` above 48rem,
  and `--dk-target` at 48rem or less, in an app's frame, on a page that ends in a tab bar and in a
  dialog on either. In a `dk-fields` row a stepper's label and control stand level with those of the
  fields beside it at every width, where the label stood 8 pixels higher on a wide page. A read-only
  stepper and an inline one are as tall as any other, so a stepper turned read only keeps its
  height. A stepper's button keeps no padding, so its figure stands inside a field's height.
  `dk-stepper-tall` keeps the larger target at every width. An input for a date, a time, a date and
  time, a month or a week draws the focus ring whenever it holds focus. Safari hands focus to a part
  inside such a field and never counts the field itself as focused by the keyboard, so there only
  its own highlight on the part showed, by Tab, by a press and after a refusal. Chromium and Firefox
  already show focus on these fields however it came, as on any field a visitor types in, so they
  draw the same one ring as before. In a page, a band or a stack, a callout written before or after
  a field or a row of fields in what holds them holds to `--dk-field-measure` as they do, so a page
  that draws its fields with no form keeps one right edge, where only a callout inside a form did. A
  callout with no field beside it there runs the column as before. `dk-value` on a `dk-textarea`
  takes `field-sizing: content` with no resize handle where the browser has it, and takes the block
  padding that centers one line in a field's height, the target's on a phone and in an app's frame,
  so a value of one line stands as tall as a read-only field beside it with its words level. A value
  in a `dk-field-action` row keeps the room the button leaves, as an input does, and stands in the
  row's middle, so its line stays level with a button whose words take two lines. The plain form's
  spacing rule tells a block out of sight by `hidden`, `data-empty` and `dk-visually-hidden` alone,
  with no `:has()` on the callout before the block it spaces, which Chromium answered by restyling
  every later block for a change inside any one of them.
- **Controls.** The kit's email and web address errors no longer put punctuation against the value
  they show, reading "Enter an email address like name@example.com here." and "Enter the full web
  address, with https:// at the start.", and an error the form draws allows a break after each "@",
  so a long address breaks there rather than at whichever letter or stop the line runs out on. Its
  words, its description and the status line read the address whole. `attachStepper`'s takedown, by
  its signal or its detach, hands focus from a focused button to the value where the value is read
  only and enabled, and otherwise, or where the value refuses focus, to the stepper's box, since an
  editable value would open a phone's keyboard and a disabled one refuses focus. A box focus goes to
  with no tabindex is given one of -1, which stays, and a page's own tabindex is kept. Where the box
  refuses focus too, the tabindex it was given goes again at once, and focus goes on to the app
  frame's body or the page's main content. Focus moves before the buttons hide and only where a
  button has focus, so focus the page moves in the abort's task stays and a `moveFocus` asked in
  that task still lands, and a page that attaches the stepper afresh as focus comes to it keeps its
  buttons. `attachForm`'s words for a date, a date and time, a time, a month or a week before its
  least or past its most give the limit as a visitor reads it and end on "or later" or "or earlier",
  as "Enter November 22, 2026 at 9:00 AM or later.", "Enter November 2026 or later." and "Enter the
  week of November 23, 2026 or later.", counted from the week's Monday. No raw value such as
  "2026-11-22T09:00" or "2026-W48" is shown, and no period sits against the limit. The limit is in
  the nearest `lang` around the field, past any shadow root it sits in, where that language is
  English, and in US English otherwise, since the words around it are English. It is the wall time
  written, so a limit in a spring-forward gap keeps its hour, a year under 100 stays as written, and
  a limit past any date a script can hold is shown as written. A limit with a fraction of a second
  shows it to its own digits, so the limit shown is one the field takes. A date and its time are
  joined by "at" in every engine. A time whose limits both parse with its most before its least is a
  window overnight, and a time in its gap takes "Enter a time between 10:00 PM and 6:00 AM the next
  day." `attachForm` leaves a stepper whose own range error shows out of the failures it hands
  `invalid`, so a page refused through `useFormRefusal` shows and describes the stepper's error
  alone, where it drew the form's "Enter 10 or less." above it and the refusal said both. The
  refusal still counts the stepper and names it. As it refuses, the form takes back a failing
  stepper's own words not yet said, on the stepper's own line, on a page's line and through a page's
  `say`, so a value typed past its range and submitted by Enter or a press on the button is said by
  the refusal alone, or not at all where focus moves to a summary, where the stepper's line and the
  page's line both changed in one moment. `attachStepper` reads the field's `validity` to decide
  whether its own error shows: a value outside the limits, between steps or that is no number, and
  none at all only in a field that is required, where a blank showed the error in any stepper while
  its form saved. An error that shows follows `required` and `step` as a script changes them, as it
  does its limits. `focusOnArrival(view, { signal })` asks for nothing under a signal already
  aborted, and leaves the press for another view, and an abort calls off a request not yet landed,
  as the function it returns does and as `moveFocus` has it. Before, the signal was taken and never
  read. A request that lands lets go of its signal. A panel that closes tries the place its last
  link went to and its buttons first, and looks through the page for what follows it only where each
  of those refuses focus, in the same walk, so a page's own listener that moves focus still ends it.
  Since 0.9.3 every close that handed focus back queried every element of the page that takes focus
  first, which a page of many links paid for on each close. An element among the places focus is
  handed to is never called, though an object or an embed is a function to some browsers. A key that
  is not Escape reads nothing of where it was pressed. `attachStepper` and `attachPanel` throw for a
  missing part, a stepper's value or buttons and a panel button's `aria-controls`, under a signal
  already aborted too, as `attachToast` and `attachTable` do. Before, each returned a function that
  does nothing, so markup missing a part said nothing. A stepper, a panel's button or a toast
  already attached is handed back as it is by a repeat attach, though its markup has since lost a
  part, where a toast threw before. A message given as a function that throws as it is put on a
  status line, such as a stepper's `words`, is left unsaid, the line is freed for the polite words
  that wait for it, and the error is reported through `reportError`. Before, the line stayed claimed
  by words never written, and every later polite message waited until firm words replaced them. A
  dialog taken down puts back the page's own `closedby`, whether it was attached to stay or not,
  before it hands focus back, so a page that attaches it again as focus goes back keeps what that
  attach sets. A `closedby` the page set while it was attached without `stay` stays, while one that
  options given since took away gives way to the page's own. The teardown can hand an attach options
  with keys missing, and its type says so. The rest is tidied with no change in behavior: a dead arm
  of the stepper's marking, a comment from when there were two maps, `AttachOptions` declared once,
  a type parameter that hid the DOM's `Element`, one loop that follows focus into shadow roots, the
  document position named, ids read through one helper, a name that hid the panels' list of buttons,
  an unreachable guard in the status line and a record named as the records beside it are. The
  panels keep the visitor's last place once the last button is let go, since a page that draws its
  only button again lets the old one go before the new one is attached, and a comment says so.
  `attachToast` writes `data-toast-rows` on the app's frame its toast sits in while the toast floats
  over the frame's body, with the rows it measured or with an empty value for a toast it could not
  measure, and takes it off where the toast takes its row above the dock, as the toast is dismissed
  or taken down, and from a frame the toast has left. A dismiss also takes off a mark the page wrote
  on the frame for a toast it drew shown. The mark is on the frame, so it lasts through a body the
  page draws afresh. A toast in a frame whose body is not the frame's own child, inside a form for
  one, takes its row above the dock. It writes each attribute only where its value changes, so
  measuring a floating toast that has not changed writes nothing. The theme module writes its two
  themes as plain strings, so the theme script's text calls nothing as the module loads and a
  bundler drops it from a page that imports the controls or the theme's names alone. The theme
  script is unchanged, and so is its hash. The words for each failure, the dated limits among them,
  and the lookups they share with the controls move into two internal modules behind the controls
  entry, which no entry exports. No words change. Every function a page bundles comes to 93 bytes
  more and `attachForm` alone to 27 more, gzipped, since a bundler puts an imported module's code
  ahead of the controls, beyond gzip's window from the form code the words share text with. The
  module imported bare and `attachTable` alone are unchanged. `attachToast` moves focus to a shown
  action on F8 pressed with no modifier and not held, and on F8 pressed in the toast sends focus
  back where it came from by the walk a dismiss hands it back by, with the toast still shown. Enter,
  Space and Escape on the action do what they did, and focus goes back to the control F8 was pressed
  on. Focus still never moves as a message shows. The action carries `aria-keyshortcuts="F8"` while
  it is shown. The toast listens for the key on the document only while a message with an action is
  shown, takes the listener off as the toast hides, as a message with no action replaces it or as it
  is taken down, and keeps the key's default wherever it moves no focus, for an F8 that converts
  text in an input method too. With focus in one of two toasts, that toast hears the key. A page's
  own F8 handler on an element below the document runs first and wins where it prevents the default,
  while one on the window or the document may run after the toast's, so it checks
  `defaultPrevented`. A page needs nothing to get F8. Behind the same `./controls` entry, each
  piece's code is an internal module of its own, and the state two pieces share, the presses, the
  focus the kit hands back and the checked forms, sits in one module that adds the listeners as it
  loads, so every part on a page reads one copy. No export, type, option or behavior changes. The
  package names `dist/state.js` beside `dist/controls.js` in its `sideEffects`, so a bare import
  keeps the listeners. Record 13 gives the sizes before and after. `attachForm` calls `invalid` with
  a second list, `invalid(failures, shown)`, which holds every failure in the form's order, each
  with its field, its control and the words its field shows: the form's words for a failure in the
  first list, and a stepper's own range error's words for one left out of it. The first list stays
  as it was, so a page that draws every failure it is handed never draws a second error on a
  stepper, and a page that takes one argument is unchanged. A summary that already has focus as a
  form is refused has the first field's name and error said, with the count where more are wrong, as
  a field that already has focus does, where the summary's text was said run together, or its own
  text where no field is marked, and a summary that cannot take focus, hidden, inert, out of sight
  or not focusable, is passed over for the first field in error. An attached stepper holds back the
  error of a change, or of letters as focus leaves them, while a press on a control anywhere outside
  the stepper is down, as a Save button below it, one tied to the form from outside it or a button
  beside a stepper in no form, until the press ends, however long it is held, so the error drawn
  above never moves the control from under the pointer and the click and the submit it makes land. A
  submit the form refuses then shows the stepper's error and says one message, a press dragged off
  and let go without a click shows the error once it ends, a press that turns into a drag shows it
  as the drag starts, and focus leaving by the keyboard shows it at once. `attachForm` has each
  attached stepper that fails a submit show its own error, for a blank or letters as for a value
  past its range, and never draws an error on the stepper nor marks it, so a value typed past the
  range after a refused submit shows one error and one description, where it showed both, and an
  error the form drew on a stepper for a page's own refusal stays beside a range error typed after
  it until the next submit. A stepper in which the page shows an error of its own leaves its failure
  to the form, as any field's, and one that fails a page's `setCustomValidity` and its range at once
  shows its range error alone, with the page's words at the next submit once the value is in range.
  A stepper whose error clears sets `aria-invalid="false"` where the kit checks its form, as the
  form marks every field not in error, where it took the mark away and could leave a stepper the
  form had marked first at "true" with no error shown. A reset that goes through after a refusal
  says "Form cleared.", whoever drew the errors, so a form refused through `useFormRefusal` is
  heard, and a reset with no refusal standing says nothing. `attachStepper` shows its error, marks
  the field invalid and says the error once as focus leaves letters typed into a blank field, which
  leave the value blank and fire no `change`, where it showed nothing until a submit. A blank that
  focus only passes through stays quiet, as do letters in a field that is disabled or read only or
  shows an error of the page's, and focus that stays on the value as the window is switched. A press
  of the stepper's own button straight after the letters is left to the press, so no error is drawn
  above the field as the pointer goes down and the press lands. The words it says of its own error
  as focus leaves a wrong value start with the field's name, taken as a refused form takes it,
  without a mark the label hides, so a screen reader user whose focus has moved on hears which field
  the error is about. A refusal from `attachForm` names its field the same way, without what the
  label or legend hides from a screen reader, where it said a required mark as part of the name.
  `moveFocus` and `focusOnArrival` drop a request made while the page is out of sight, or before it
  goes, as a listener the module adds for the page going out of sight or coming back tells, and one
  whose frame comes more than ten seconds late, as a frame the browser holds back out of view can,
  rather than any request still waiting a second later. A view asked of `focusOnArrival` once the
  page is back in sight lands without the views asked before it went. An attached stepper taken down
  once its field has left the page has every form the kit checks that held the field let go of it,
  and takes its `aria-invalid="false"` away, whoever set it, so a stepper drawn again and again in
  one long-lived form, as one keyed by a round, leaves no field held. A field still in the page
  keeps its mark until its form is let go, so a stepper taken down and attached again keeps it, and
  one taken down before its form loses it with the form. A dated limit keeps the Gregorian calendar
  and Latin digits the field takes, while the language's own words and order still apply, so
  `lang="en-u-ca-buddhist"` gives "Enter November 22, 2026 or earlier." where it gave "Enter
  November 22, 2569 BE or earlier.", and `lang="en-u-nu-arab"` gives Latin digits for a date, a time
  and a week. A year is written to four digits, as the field writes it, so
  `<input type=month min=0001-01>` is told "Enter January 0001 or later." where it was told "Enter
  January 1 or later.", which read as a day of the month. A number field's step words count from the
  browser's step base, its `min` where that parses, else its `value` attribute where that parses,
  else 0, so `<input type=number step=5 value=2>` is told "Enter 2, or 2 plus a multiple of 5."
  where it was told "Enter a multiple of 5.". The step and its base are written as their attributes
  write them, as a range failure's words write its limit, so `min="1.50" step="0.25"` gives "Enter
  1.50, or 1.50 plus a multiple of 0.25." beside "Enter 1.50 or more.", and `step="05"` gives "Enter
  a multiple of 05.". A `min` that does not parse is left out of the words, a step equal to 1, such
  as `1.0` or `01`, reads "Enter a whole number." where the step base is a whole number, and a step
  that does not parse or is not above 0 is read as the default step of 1, as the browser reads it.
  `attachToast` on an element inside a frame of the page's own origin listens for F8 and follows
  focus in that frame's document, so F8 pressed in the frame reaches the action and a dismiss hands
  focus back to the control in the frame, where it reached nothing and handed focus back to the
  frame. It listens to the frame's window for its size and scrolls the frame's window, not the
  page's, as it takes its row above the dock. A toast stays in the document it was attached in, so a
  page that moves it into another takes it down and attaches it again. Only the toast changes, and a
  toast on the page works as it did. The dialog and the toast keep where focus was as one reader
  gives it, followed from the page into each frame of its own origin that has it, and the dialog,
  the panels and the toast compare and judge it through one view of the document the piece sits in,
  a focus request asking as the page. `activeOf()` reads as before, into shadow roots only, so a
  request asked with focus in a frame looks its id up on the page. A body no one can type in counts
  as nothing only in the asker's own document, as itself in a document around it and as its frame in
  any other, and an editor's body counts as focus, so focus a visitor put in a frame's blank space
  or editor stays theirs. `attachDialog` on a dialog inside such a frame hands focus back as it
  closes to the control in the frame that opened it, or to the page's own button that opened it,
  where it went to the frame or nowhere. `attachPanel` on a button inside such a frame listens in
  the frame's document, so the button opens and closes its panel and focus goes back to it, where a
  press there did nothing, and a panel in the frame and one of the page with the same id stay apart.
  A dialog or a panel the page closes in a frame while the visitor is on the page leaves focus where
  they put it. A button the page made and moved into the frame works alike. A toast hands focus back
  to the control inside a frame within a frame, where it went to the inner frame. Each stays in the
  document it was attached in, so a page that moves one into another takes it down and attaches it
  again. A dialog in a frame makes only that frame inert, so a page that needs the whole view held
  opens the dialog on the page. `attachForm` on a form inside such a frame checks and refuses it,
  where it let the submit through with nothing checked, and focus moves to the summary or the field
  in error in the frame. `attachStepper` there keeps a button that has focus shown as its value
  turns read only and hands focus to its value or its box in the frame as it is taken down, where
  the button hid and focus fell to the frame's body. `attachRoving` there gives the grid its one
  stop and moves by its arrows, where it found none of the frame's cells, and hands focus on to the
  next cell where the one with focus is taken out, on a page whose body a visitor can type in too.
  `attachTable` there brings a link out from under a pinned column as the keyboard reaches it. The
  form, the grid and the table tell the frame's controls by their names and node types rather than
  the page's classes. A focus request reads where focus was once, as it is asked, and compares where
  focus is as the frame's document sees it, so a visitor's move between two of its controls counts
  as a move, and a body no one can type in, the frame's or the page's around it, still counts as
  free. Its id and the home it falls back to are looked for on the page, whether or not the page
  passes `from`, and one asked from a frame that loads another page before it lands compares as the
  page sees it. A field's language is read past a shadow root inside a frame as it is past one on
  the page, and a frame with no language of its own reads in the page's. The controls hear keys,
  clicks and submits on the document of each frame of the page's own origin, at any depth through
  such frames, as well as on the page's, an object showing such a page and a frame the page writes
  among them. They hear the frames they find as they load, and a frame's page as it loads, so a
  frame added later and the next page of a frame that goes on are heard from their load. A press on
  a control inside such a frame brings focus to the heading of the view it opens through
  `focusOnArrival`, where it took none, and a key that moves or types inside one leaves no press
  made on the page standing, where a view that arrived after took focus from the frame's control the
  visitor had moved to. A frame of another origin, a frame of the page's origin inside one and a
  frame inside a shadow root stay unheard. A keydown with no key, as autofill sends, counts for no
  input. The controls find frames by a walk of the window tree, which reaches an object in every
  engine, a frame element and a frame of the page's origin held inside one of another origin. A
  frame is heard as focus enters it, before the click that focused it, a frame inside an open shadow
  root and one whose page is still loading among them, and a frame's next page of the page's origin
  is heard as it begins, before its load, so a press there brings focus to the view it opens where
  it brought none. Where focus enters a frame of another origin, a sandboxed one or one inside a
  closed shadow root from the page after a press there, or a heard frame goes on to a page of
  another origin with focus inside, the press is cleared, so a view that arrives leaves focus in the
  field the visitor moved to inside it, where it took focus from that field. A press in a frame
  inside a shadow root that was heard before stands, however quickly it follows focus in. Two gaps
  leave a press standing: a frame inside a closed shadow root entered from a heard frame, or from
  the page where a frame of the page's origin holds that root, and a frame being written with
  `open()`, which is heard only from its `close()`. In Firefox a page script that moves focus to the
  page just after focus enters a frame clears a press that should stand. `moveFocus` and
  `focusOnArrival` look an id up in the root where focus was, then in each root around it out
  through the hosts to the page, so a widget's button in a shadow root that asks for a heading in
  the page's markup focuses that heading, where focus fell to the page's main content, and a
  widget's own id still wins over the same id on the page. A request asked with focus in a frame
  inside a shadow root finds its id on the page too.
- **React.** An error given to a field as words allows the same break after each "@". The doc
  comment on `Button`'s `busy` describes the dots. `Field`'s label, and so the label of every field
  the React components draw, has an id, the field's id followed by `-label`. `StepperField`'s box is
  a group named by it. `useArrivalFocus` reads where focus was through `activeOf()`, as
  `focusOnArrival` and `useFocusAfterDraw` do, so a view whose key changes on a press of a button
  inside a shadow root takes focus on its heading. Before, it read the root's host, and the request
  was dropped as though the visitor had moved. A request `useFocusAfterDraw` makes late, once its
  component has gone, finds an id, its target's or a fallback's, in the root where focus was when it
  was asked, as `moveFocus` does, so one inside a shadow root is found in sight and lands where the
  page passes `from` in that root or focus is still in it. `useFormRefusal` hands its `invalid` the
  same second list. `ValueField`, with `ValueFieldProps`, draws the textarea with its label, hint,
  error and action, one row and read only, its `ref` the textarea. A read-only `SelectField` draws
  the chosen option's words in it. `useFormRefusal` hands `invalid` nothing for a stepper showing
  its own error, a blank or letters among its failures, and says "Form cleared." on a reset after a
  refusal. `useFocusAfterDraw`, `useArrivalFocus` and `useFormRefusal` take where focus was as a
  request does, so a request or a refusal asked from inside a frame leaves a visitor's move in it
  alone. `useArrivalFocus` hears presses and keys inside such a frame as `focusOnArrival` does.
  `useArrivalFocus` follows the same frames as `focusOnArrival` does. A late request from
  `useFocusAfterDraw`, asked by a component in a shadow root once it has gone, finds an id only the
  page holds by the same walk, where it was held and never landed. `useArrivalFocus` finds an id as
  `focusOnArrival` does.
- **Docs.** The README's list of what is in the kit names the layouts page for a content page, bands
  and a hero, which the page chrome page no longer holds. The README links the site's behavior page
  for the kit's waits, focus, arrow keys and refused form, each working, the site's own palette page
  for a page's palette, column, layers and the properties it sets, and the controls page for
  progress, beside the reference's sections on them. The reference's busy button says gray, as the
  rest of the kit spells it. The reference says a read-only stepper keeps the edge of a column of
  read-only values, that an inline one keeps its centered figures, that a stepper is read only for
  the page, and that nothing moves under a button holding focus. The README's checkout and the
  reference's hold their two buttons in a row of actions. The reference says which blocks a plain
  form spaces and that a field holds to its column, and record 24 gives the choice and the options
  turned down. "A busy button" in the reference describes the dots, the properties they set and the
  relative position, and no longer says there is no spinner. How a button is drawn names the band.
  Records 2, 5 and 6 let a busy button follow its `:where()` with `::after`, under record 2's rule
  for a mark a component draws of its own state. The reference's fields say a field holds to the
  measure, how a page narrows or widens one and that a dialog or a popover sizes its own fields, its
  content page counts fields among what holds to the measure, and its table of properties a page
  sets lists `--dk-field-measure`. The reference's sections on taking a control down and on
  `moveFocus` list the stepper among the pieces that hand focus back, its section on the stepper
  says the box is a group named by the label, where focus goes and the tabindex the box is given,
  and the markup of every field `Field` draws shows its label's id. Record 23 says the same, why an
  editable value is skipped and what it costs. The reference says a stepper's field with its label
  above is never narrower than the stepper at its least width where the page's row allows it, that
  the stepper alone sets that width, that a row whose items have no least width can still squeeze
  it, that one with its label to the left keeps its least width too, and that in a row that cannot
  wrap the fields beside it take what is left. The accessibility notes add the stepper's field to
  what Firefox 120 draws without `:has()`. The reference's failure words give a date and time's
  range error, how each kind of dated limit reads and the words for an overnight window. The
  reference's section on a refused form says `attachForm` draws errors only in markup nothing will
  draw again, a page written by hand or the React components rendered to static HTML and attached
  from plain script, that a form React still draws refuses through `useFormRefusal`, and that
  `attachForm` drawing its own errors in a form React still draws is not supported. Record 20 and
  the decisions index say why each node and attribute of a field keeps one owner, and why a mark on
  every React field and an observer that repairs React's markup were turned down. The reference's
  field section says a field shorter than the tallest beside it keeps its control at its own height,
  with the spare room below it, that an inline stepper there keeps its label level with the labels
  beside it, and how a page makes a control fill a field it stretches. The reference documents the
  row and `--dk-fields-least`, with its markup and the React a page writes around the fields, lists
  the property among those a page sets, and names the row under `--dk-field-measure`. It gives the
  length that holds a wider stepper at its full size, 10.5rem for three figures, 12rem for a tall
  stepper and 13.25rem for a tall one of three, and asks a page that hides every field in a row to
  hide the row itself. The field and stepper sections point a page that sets fields side by side to
  the row, and keep a sentence for a page that writes its own. Record 25 gives why each field starts
  from a length rather than its content, with the options turned down, and record 24 counts the row
  among a plain form's spaced blocks. The accessibility notes say how far a stepper wider than 10rem
  runs past its field without `:has()` on a screen from 368 pixels, where a page leaves the length
  as it is. The reference's status line section says a field's error is not live and a refused form
  says one message, where it said a field's error is never said on the line. Its refused form and
  stepper sections, and records 20 and 21, say which error is drawn, whose words it takes and who
  says it. The reference's stepper section says when a stepper is wrong, that one whose blank has no
  meaning takes `required`, that a stepper that fails untouched shows its own error, and its lead
  stepper example is required. Record 21 says the stepper's own error follows the same constraints.
  The reference and record 25 say which step a wrapped row's lines stand apart. The comment at the
  head of `tokens.css` names every part of a browser's own element a component reaches, a progress
  bar's track and fill and the `::after` a busy button draws its dots in among them. The reference's
  sections on taking a control down and on a view's arrival, and record 22's list of what keeps its
  contract, name `focusOnArrival`. The reference's section on moving focus says a late request finds
  an id in the root where focus was as it was asked. Record 19 says the search for what follows the
  panel is made only once the buttons have refused focus. The reference's section on taking a
  control down, record 22 and record 13 say a missing part is told at the first attach, before the
  signal is read, and that an attached control is handed back as it is. The reference's section on
  the status line says what a function that throws leaves. The reference says a dialog taken down
  puts back the page's own `closedby`, and which `closedby` the page set while it was attached
  stays. The reference's sections on the app's frame, the toast and the dialog say what marks the
  frame, what a page that writes a shown toast by hand writes, with its markup, and where a dialog
  is written on an app's page and when it takes `dk-dialog-app`. Record 27 gives the measurements,
  the rule and the options turned down, and records 13, 15 and 22 name the mark. The reference says
  where a stepper is the field's height and where the target's, that its buttons are the target wide
  at both, and that a row of fields stands a stepper's label level with the labels beside it. Record
  26 gives why the stepper takes the height every control takes, with leaving it the target tall, a
  row that lines its fields up by their labels, a height of the stepper's own and buttons as wide as
  they are tall turned down. The accessibility notes give the buttons' width. Record 23 names the
  spec that holds a stepper's tests of a takedown with a button focused. Record 13 gives budgets for
  the controls imported bare, `attachTable` alone and `attachForm` alone, with their first figures,
  measures every budget of the controls from the package as npm ships it with one median, and lets a
  release that leaves more than two medians of room under a budget lower it by the same rule. Record
  21 names the unit tests. A contents list under the reference's introduction links every heading.
  Fields is broken at its topics, with a field's width, a field's height and a plain form each under
  a heading of its own, and a row of buttons, fields side by side and a live callout link the plain
  form. A stepper's width in a row is said once, under a stepper in a row, which fields side by side
  and how a stepper is drawn link. A refused form reads in this order: the browser's constraints,
  who draws the errors, the words, focus and speech, and then taking the form down. The properties a
  page sets list `--dk-field-measure` and `--dk-fields-least` together. The package README's install
  line saves one exact version, since a patch before 1.0.0 can still carry Upgrading notes.
  `attachForm`'s doc comment says it draws errors only in markup nothing draws again. Record 20
  names an attached stepper's observer as the one exception to one owner for each node and attribute
  of a field, and why it is safe. Record 21 says how a dated limit and a step are named, and records
  13, 15, 19, 20, 21, 22 and 23 name their 0.9.4 amendments. Record 23's rule for handing focus back
  names the toast, the dialog and the panels, and records 24 and 25 state the options weighed. The
  accessibility notes point to the list of specs that run in WebKit and Firefox. The accessibility
  notes say a dated field draws the ring whenever it holds focus, and why. The reference's field
  section says which callouts end where the fields end, and that a callout reads
  `--dk-field-measure` from what holds it. The accessibility notes say a callout before the first
  field runs the column without `:has()`. In Chromium, which draws a picker's icon at the end of a
  dated field, a 320 pixel screen at twice the text size leaves the field less room than its words
  take. The accessibility notes say which words fit there and which do not, why the field stays
  padded as every other field is, and what a page that must show a whole month on that screen asks
  for it with. Record 29 gives the key, the options turned down and the spoken hint that waits for a
  walk with NVDA and VoiceOver. The reference names the key, record 19 names the walk back, and
  record 13 gives the controls' size with the key. Record 13 gives the controls' module layout, its
  `sideEffects` and the controls' size before and after the move. The reference's refused form
  section builds its summary from the second list, and record 21 says why the second list was chosen
  over marking the stepper's failure as drawn. The reference gives `ValueField` a section of its
  own, with its markup and its props, and says a read-only `InputField` is for a short figure or a
  field held read only for a moment. Its example of read-only fields draws the round as a value, a
  score as a read-only field and a game whose chosen option's words are long. The accessibility
  notes say why a read-only text field can be cut off, what a screen reader may call a value, and
  how a browser that cannot size a field to its content draws one. Record 28 gives the reasons and
  the options turned down. The reference's stepper section and record 21 say when a stepper holds
  back its error for a press outside it, and why it reads the press from what is active rather than
  from a listener. The reference says a plain form counts an empty callout written without its mark
  as a block. Record 24 gives the reason and the cost it removes, and record 27 says its rule's last
  `:has()` of that shape is gone. The reference's stepper and refused form sections, and records 20
  and 21, say an attached stepper owns its error at a submit and a reset, how its mark clears, and
  when a reset says the form is cleared. The reference's stepper section says when letters show
  their error and what the stepper says then, and its refused form section and record 21 say a
  field's name leaves out a mark its label hides, and record 21 says the same of the stepper under
  its rule. The reference says which request is dropped, and record 13 names the listener. The
  reference's stepper section and record 21 say when a stepper taken down has its form let go of its
  field and take its mark away. The reference gives the step words and the calendar, digits and year
  a limit is named in, record 13 gives the controls' size with the words, and record 21 names what
  the unit tests find. The reference's toast section says a toast works inside a frame the page
  drives, and record 29 says how. The reference's sections on taking a control down and on moving
  focus after a change are broken at their topics, each under a heading in the contents list, their
  sentences moved, with a word changed only where a break left a sentence opening a section: a
  signal already aborted, the signals that hold a control, handing focus back, whose options apply
  and a page that draws its own screens, then when a request to move focus lands, an id inside a
  shadow root, moving focus in React, a request as its component unmounts and focus on arrival. The
  reference's dialog, panel, toast and focus sections say how each reads focus inside a frame the
  page drives, and records 19 and 29 say how. The reference's form, stepper, grid, table, theme
  switch and focus request sections say how each works inside a frame the page drives, and record
  19's decision covers the stepper, the form, the grid and a request asked from a frame. The
  reference and record 19 say which documents' presses and keys a focus request hears, what a page
  with a frame that is not heard does instead, and records 13 and 29 follow record 19. Record 19
  says which frames are heard, what clears a press, which gaps fail safe and which two do not, with
  the reference and records 13 and 29 following it, and the reference points a page whose views
  arrive while focus is in a frame to the status line. The reference's "An id inside a shadow root"
  and "Moving focus in React" and record 19 say where an id is looked for, from an open, a nested
  and a closed shadow root and from a frame inside one. Records 17, 19 and 29 are each written as
  one record, with record 17 amended for the fields and callouts held to the measure, and the
  reference and the accessibility notes name the known limits of a focus request from a closed
  shadow root, of views in different trees, of a dialog in a frame and of the presses in frames a
  view's arrival cannot hear.
- **Tests.** The test that each state draws the attribute printed under it finds an attribute with
  no value only where an attribute's name stands in a tag, never in the text or inside another
  attribute's value, in the case HTML writes it or the one React writes. A state's picture takes its
  address from the page that draws it, so the code a reader copies names the file alone. A browser
  test draws a read-only stepper beside a read-only text field and finds their values starting at
  the same place and the two standing the same height, at a phone's width and a laptop's, in an
  app's frame, and on a phone at twice the text size, and an inline read-only value centered and as
  tall as an editable one. Others find a tall read-only stepper at the larger target with its
  figures at a field's padding, the value and a focused button where they stood as the field turns
  read only, and hidden pieces kept hidden with the sheets read as a browser without `:has()` reads
  them. Browser tests stand the README's checkout row and a filled callout `--dk-space-4` under what
  is above them, with an empty or hidden callout adding no room, stand each of the kit's blocks a
  step apart in a plain form and inside a dialog, draw a page's own markup in a plain form as in a
  form with a class, keep a field with the kit's email error inside a narrow form and beside a
  button in a page's own row at twice the text size, break the address in the kit's error and in
  React's only after its "@" there, and leave the error a refusal adds to bare markup at its own
  margins. Browser tests in Chromium, WebKit and Firefox find a busy button past the wait drawing
  the dots, which an off button beside it lacks, with its name kept and neither button's box changed
  by them, the dots centered on a button aligned to its start, three across at larger text sizes,
  clear of words that wrap, of a text button's underline and of an icon at larger text sizes, with
  every button of one line at its least height, text buttons in a lead and in loose leading among
  them, out of sight during the wait, no fainter than the pulse's floor, still under reduced motion,
  still and in the system's gray in forced colors, and absent from a busy button not yet marked off.
  A save that ends just after the wait lets real time pass for React's redraw, which WebKit needs. A
  unit test holds the dots at 3:1 on every ground at the faintest of the pulse, and the scope test
  allows the busy button's `::after` alone and holds it to a mark with no words that takes no place.
  A browser test finds a field in a wide stack, a page and a band at 1280 no wider than the measure,
  a form's and one with a button beside its control too, a callout in the form at the measure and
  ending where its fields end, a callout outside a form at the column's width, a field a page widens
  at the stack's width, and a field in a kit dialog, a native dialog and a popover a page widens at
  their width. A browser test focuses a button of a read-only, an editable and a disabled stepper by
  the keyboard, takes each down by its signal and by its detach, and finds focus on the read-only
  value or on the group named by the label, never on the body or an editable value, both buttons
  hidden and the ring drawn. Others find the box's attributes as drawn, but for the tabindex,
  through takedowns and attaches, a page's own attributes kept, older markup given a tabindex, a box
  that refuses focus left as drawn with focus sent on to the main content, the group's name kept as
  the value changes, a stepper attached again left out of the tab order, the buttons kept where the
  page attaches the stepper afresh as focus comes to it, and focus the page moves or asks for in the
  abort's task landing. The leak test takes the stepper down with a button focused. Browser tests
  draw a stepper field beside a text field in a page's own flex row at 320 wide, at the usual and
  twice the text size, and find the stepper and both its buttons inside the field, at least 44 wide
  and the target tall. Another gives the field a hint with words that never wrap and finds the field
  no wider than its stepper's least width, with the stepper and its buttons inside it. Browser tests
  in Chromium, WebKit and Firefox submit a date, a date and time, a time, a month and a week field
  below and above their limits and find each error ending on "or later" or "or earlier" with its
  limit in words and no period against it, a page in British English given its own order, a page in
  French given US English with an English part of it given its own, a field in a shadow root given
  the language of the page around it, a limit in a spring-forward gap in New York keeping its hour,
  a year under 100 kept, a limit past any date shown as written, a fraction of a second shown, and
  an overnight window for a time, never for limits that are equal or one that does not parse. WebKit
  and Firefox draw a month and a week as text fields with no limits. A browser test in Chromium,
  WebKit and Firefox refuses a field through `useFormRefusal`, draws its error again with new words,
  plain and with an address, while the refusal stands, and finds no exception, one error with the
  field's id, shown, described and marked, focus on the field and the refusal said once on the
  status line. The form tests run in Firefox as well. A browser test in Chromium, WebKit and Firefox
  draws two text fields in a page's own `1fr 1fr` row at 390 wide, one label wrapping, a text field
  with a wrapping label beside an inline stepper in the same row, and a stepper's field in an `auto`
  column at 320 wide and twice the text size, and finds each input and each stepper's buttons and
  value at the height of the same field drawn alone, and the inline stepper's label level with the
  text field's. A browser test in Chromium, WebKit and Firefox finds a stepper's field and a text
  field at equal widths a step apart with their controls level at 390 and 1280 wide, and each on its
  own line at 320 wide and at twice the text size, every label on one line, every part inside its
  field and no sideways scroll. It finds a stepper no wider than 10rem, the same boxes drawn without
  `:has()`, neither field moved by a range error or a long label, a long address breaking inside its
  field, an inline stepper and choices each on a line of their own, two text fields sharing a line
  only where twice the length and the gap fit, three at 1280, both controls level beside a hint, and
  a row in a plain form a step from the fields around it, ending at their edge, with a field in it
  narrowed by `--dk-field-measure`. It finds a tall stepper, a tall one of three figures and one of
  three, at the lengths the reference gives, inside their fields with their buttons at full size
  beside a text field, with and without `:has()`. A sheet test fails a rule that names the row with
  anything after it unless it only sets how a field the row holds flexes, from a basis no content
  sets. CI runs the browser tests in WebKit and Firefox in three shards each, where two came close
  to a job's time limit, and a unit test holds each to more shards than Chromium, counted from its
  matrix alone. Chromium keeps two. Firefox's shards run on Ubuntu, as Chromium's do, so WebKit's
  are the only jobs on a Mac and none waits for a runner another holds. Browser tests in Chromium,
  WebKit and Firefox type a value past a stepper's range and submit by Enter and by a press on the
  button, in a form attached with `attachForm` and one refused through `useFormRefusal`, and find
  one error drawn, one in the field's description and one message on one line, with the stepper
  named, with another field named, with a summary taking focus and with a stepper that speaks
  through a `say` of its own. They find the stepper's own words left said in a form the kit does not
  check and on a stepper the check passes over. Browser tests in Chromium, WebKit and Firefox, in a
  form attached with `attachForm` and one refused through `useFormRefusal`, save a blank stepper
  that is not required with no error, refuse a required one emptied and one holding 2.5 with the
  stepper's own error, refuse one holding a letter with one error, and give a required stepper drawn
  blank and never touched its own error. A stepper's own tests find a shown error gone as a script
  makes the field optional, and gone with its buttons marked again as a script changes the step. A
  browser test in Chromium, WebKit and Firefox wraps a row between two fields in a page, a panel, a
  dialog, a stack, a stack in a panel, a pair's stack, a plain form, a plain form in a panel and a
  stack nothing holds, and finds every step between the fields equal. Browser tests in Chromium,
  WebKit and Firefox find no focus moved and no press spent under a signal already aborted, a
  request called off by an abort with its press handed back, a landed request holding nothing on its
  signal, and the views left landing where one of several asking for the same press is aborted.
  Browser tests in Chromium, WebKit and Firefox press a button inside a shadow root that changes a
  view's key and find focus on the view's heading, and ask late, from a component since gone, for an
  id inside a shadow root and find focus there. Browser tests in Chromium, WebKit and Firefox find
  no search of the page as a panel's button takes focus and one where both buttons are off, and find
  a key that is not Escape reading its path no more often with panels attached than with none. A
  unit test calls every attach that throws for a missing part with markup missing it under a signal
  already aborted and finds each throw, and another finds every error the controls throw, of any
  kind, among those cases. Browser tests in Chromium, WebKit and Firefox take a part from an
  attached stepper, panel's button and toast, and find a repeat attach returning the control and a
  fresh attach refused by name. A unit test says firm words that throw, then polite words after them
  and behind them, and finds the polite words said and the error reported. Browser tests put back a
  page's own `closedby` as a dialog attached to stay, and one attached without it, is taken down,
  keep one the page set while the dialog was attached without `stay`, and leave a dialog attached
  again from its own takedown with the `closedby` that attach set. A browser bench in Chromium reads
  the elements each recalculation restyled from the browser's trace on a content page, a frame and a
  page that ends in a tab bar, and holds an element added, words on a status line and a field marked
  in error to a twentieth of what a change to the root's font size restyles, and showing a toast to
  no more than one restyle of the whole page. Browser tests in Chromium, WebKit and Firefox find the
  frame marked while a toast floats over its body and unmarked in its row above the dock, after each
  way of dismissing it, after a takedown and on a frame the toast has left, the room kept through a
  body replaced by a new element and inside a body that is itself the frame, a toast in its row
  where the body sits inside a form, and a dialog beside a wrapper that holds a frame at an app's
  sizes with `dk-dialog-app`. In Chromium and WebKit they find a dialog at an app's sizes after,
  before and inside a frame and at a content page's set apart from one, and in Chromium and Firefox
  the room in a frame kept with every selector that asks for a `:has()` taken out. A sheet test
  fails a `:has()` on an element that holds the page in a rule that draws something else, and holds
  every list of an app's places to one form. Browser tests in Chromium, WebKit and Firefox double
  the root size in the page's own sheet, Tab to a link under a shown toast and under a tab bar at
  390 and 320 wide, and find the link clear of each and the room kept no less than what covers it. A
  sheet test finds no rem, written or read through a token, in a property of the root's own, and
  each twin in em holding its token's number and read by the root alone. The tab bar's browser tests
  run in Firefox as well as Chromium and WebKit. A browser test in Chromium, WebKit and Firefox
  draws a stepper beside a text field in a `dk-fields` row at 1280 wide, on a page, in a panel and
  in a dialog, and finds their labels and controls level, the stepper's buttons and value at the
  field's height and the buttons the target wide. It finds the same pair level at the target's
  height on a phone, at 48rem, in an app's frame, on a page that ends in a tab bar and in a dialog
  on either, a tall stepper at the larger target at both widths, an inline stepper and a read-only
  one at the field's height at each, and a stepper as tall as a select and a field with an action
  beside it. The stepper's tests that nothing is said as it is attached past its limit, or as a
  form's reset brings such a value back, and the form's test that nothing more is said as a page
  draws a field's error again, stop the clock, keep every set of words the line is given by a watch
  on the line itself, the same words twice included, and run the clock past the moment a line waits
  before reading it as silent. The stepper's tests of its buttons at twice the text size name the
  steppers they measure and find both buttons of each. The read-only fields are drawn once at 320
  wide with twice the text size and wider text spacing together, and their labels, their controls
  and the page's sideways scroll are measured there, each control held to the height its line needs.
  The test that guards a row of fields searches the sheets for every place the row is named and
  holds the rules found to a list written in the test, so a rule that names the row in any form
  fails until it is added on purpose, and holds the rules for what the row holds directly to how a
  field flexes from a length. A test reads the controls' exports and finds every attach and
  `moveFocus` in the table the teardown and leak tests share, and every hook the React entry exports
  in the page the leak tests draw. Browser tests hold a tall stepper's buttons the target wide or
  more and inside its field in a row left at 10rem, hold how far a stepper runs past its field
  without `:has()` to what the accessibility notes say and find none a pixel past each end they
  give, and draw the row under wider text spacing at 320 and 390 wide. The tests of the step between
  pieces run in WebKit and Firefox, and those of the hero, the split row and the dock's pair of
  actions in Firefox. The page helpers hold the one recorder of every set of words a status line is
  given, each write kept so the same words said again are kept again and a line put in already
  holding words heard as it arrives, and the one swap of the kit's sheets for the same sheets as a
  browser without `:has()` reads them, which fails unless the kit's part of the sheet the page then
  reads keeps no rule naming `:has()`. Every spec and page that heard a line or swapped the sheets
  uses them, and a browser test of the recorder hears a line put in already holding words. A
  stepper's tests of a takedown with a button focused have a spec of their own, run in Chromium,
  WebKit and Firefox. The tests that lined a read-only stepper's figures up with a field's words
  measure where the words start from the boxes and the alignment rather than from the first dark
  pixel of each face, so a font a runner swaps in moves nothing, and a value drawn 2px off its place
  fails them. The budget tests measure the controls from the package laid out as npm ships it, hold
  the controls imported bare, `attachTable` alone and `attachForm` alone to budgets of their own,
  and find nothing of the theme script in a bundle of the theme names the controls import. A unit
  test finds each theme word written in quotes as JSON writes it. Unit tests give the kit's words
  for every failure and every dated limit the browser tests read, and an ISO week, a year under a
  hundred, a fraction of a second, an overnight window and a malformed language. A check finds every
  link into the reference, from the READMEs, the records, the change files, the site, the code's
  comments and the sheets, and from the reference itself, landing on a heading it has, and holds the
  contents list to the headings in their order. A browser test in Chromium, WebKit and Firefox Tabs
  to each kind of dated field and finds the outline a text field draws and no other ring, and
  presses each and finds what a pressed text field draws. A browser test in Chromium and WebKit
  finds a callout before the first field of a stack, one between two fields and one after a row of
  fields ending at their right edge, one after a field and a table ending at the measure as the
  prose there does, one with no field beside it running the column, one in a dialog as wide as the
  dialog's field, and every one but the callout before the first field held the same without
  `:has()`. Browser tests in Chromium, WebKit and Firefox, on a page of many controls, find F8
  moving focus to the action, Enter running it and Escape dismissing the toast with focus back where
  F8 was pressed, F8 in the toast sending focus back with the toast still shown, F8 with no toast,
  with no action, with a modifier, as a repeat or after a dismiss moving nothing and keeping its
  default, as does an F8 that converts text in an input method, F8 in the toast going on down the
  walk where its control is gone, following a frame of the page's own origin and heard by the toast
  that holds focus, and `aria-keyshortcuts` on the action while shown and not after. The leak tests
  count the document listener only while a message with an action is shown, and the teardown table's
  toast shows one, so its takedown is found to take the listener off. A unit test builds pages
  together and finds each page's chunks without another's piece: the form beside the table, the busy
  button beside the toast, and a focus request beside the dialog. Others find the shared state kept
  on a bare import, nothing sent for any other internal module imported bare, no part importing
  another and no cycle among the modules, every part that keeps a registry attached in the teardown
  table, and the React modules reaching the controls only through the entry. The browser tests serve
  every module of the controls. Browser tests in Chromium, WebKit and Firefox refuse a React form
  with an empty required field and a stepper typed past its range, build a summary from the second
  list, and find the stepper listed with its own words and focus on the summary, and say the first
  field's name and error with the count once the summary already has focus. They find a plain form
  attached with `invalid` handed both lists, with the stepper's words read past a hidden start
  nested in its error and its lines joined, and a summary hidden by an ancestor or a style, made
  inert or not focusable, passed over, and a focused summary's own line said where no field is
  marked. A set's failure in a summary is keyed and linked by its field. The package's type check
  types the second list, with a page that takes one argument still compiling. Browser tests in
  Chromium, WebKit and Firefox stand a value of one line at a read-only field's height with its
  first line level with the field's words at 1280 and 390 wide and in an app's frame, at the usual
  and twice the text size, grow a long value and a long option to show whole at 320 wide with twice
  the text size and wider spacing, draw a value one field tall where the browser cannot size it,
  fill a value's field and keep a button's place beside a read-only select as beside an input, keep
  the select's line level with a button whose words take two lines, submit nothing for Enter in a
  read-only select, keep a note's height as it turns read only, and draw the read-only look on a
  value and a field alike. Browser tests in Chromium, WebKit and Firefox, in a form attached with
  `attachForm` and one refused through `useFormRefusal`, type a value past the range above a Save
  button, press and let go of Save with the pointer, and find the form refused on that one click
  with one message, as for a Save button outside the form tied to it, and in Chromium and WebKit for
  one tap. They keep the click of a button that submits nothing below the stepper and of one beside
  a stepper in no form, show the error at once as Tab leaves the stepper, once a press on Save is
  dragged off and let go and once a press on a link turns into a drag, and save on a press after an
  error is put right. The restyle bench shows a stepper's button in a plain form and holds the
  elements restyled to a tenth of the form. Browser tests stand a field a step below an empty
  callout written without its mark and none below a marked one, in Chromium, WebKit and Firefox. The
  still clock the browser tests share starts at a fixed moment and stops a day after it, so a runner
  slow between the two calls never fails a test with "Cannot fast-forward to the past" before its
  first step. A test in Chromium, WebKit and Firefox waits seconds between the two calls and finds
  the clock stopped. The checked form's spec says why its React page's radio is chosen by the
  keyboard, with what is known of a click in Firefox that once left it unchanged. Browser tests in
  Chromium, WebKit and Firefox, in a form attached with `attachForm` and one refused through
  `useFormRefusal`, submit a required stepper blank and find its own error alone with the page
  handed nothing for it, then type a value past the range and find one error drawn and one
  described, find `aria-invalid="false"` once the error clears by a value put right, after a submit
  and by a reset, find no mark on a stepper outside any checked form, and hear "Form cleared." once
  on a reset that takes a stepper's error away and nothing on one with none showing. They keep a
  stepper's error through a reset the page calls off, take away the form's error on a stepper once
  its own shows, and hear "Form cleared." after a refusal for a field tied to the form from outside,
  for one the page marked invalid, for a page whose own reset listener clears its errors first, for
  a page that clears its errors with a stepper drawn past its range, and for a stepper put right
  since, and nothing after a stepper showed its error as focus left it with no submit or after a
  submit that passed. They leave a required stepper's failure to the form where the page shows an
  error of its own, show a stepper's range error on a reset that brings back a value past its range
  over the kit's error, take away the mark a stepper put back once its form's attach is taken down,
  and show a stepper's range error alone where it fails the page's own refusal too, with the page's
  words once it is in range. Browser tests in Chromium, WebKit and Firefox leave letters typed into
  a blank stepper by Tab and find its error drawn, the field marked invalid and the error said once,
  pass a blank required stepper by Tab and find nothing, press the stepper's own button straight
  after letters and find the press landed with no error drawn, find no error for letters as focus
  stays, as the field turns read only or beside the page's own error, leave a hidden required mark
  out of the name said by a stepper and by a refusal, and find the field's name before the error on
  the status line, with a press saying the value alone. In a form attached with `attachForm` and one
  refused through `useFormRefusal`, they hear the letters' error after the field's name as focus
  leaves, then the refusal alone, and submit right after the letters by Enter and by a press on the
  button and find one error and one message. The test that each piece of a dialog stands one step
  after the one before it waits for a sheet's rise to end before it measures, since WebKit reads
  each piece where it stands at the moment it is asked, and a measure taken during the rise read the
  gaps short. Browser tests in Chromium, WebKit and Firefox hold the thread past a second after a
  request on a page in sight and find it landed, find a request dropped where it was asked out of
  sight, where the page went out of sight before its frame, told of its return or not, where its
  frame runs out of sight and where its frame comes more than ten seconds late, and find a view
  landed that joins views asked before the page went out of sight and came back. Browser tests in
  Chromium, WebKit and Firefox take a stepper down and then its form and find no mark on it, keep
  the mark of a stepper taken down and attached again on the same field, draw a stepper again and
  again in one form, each leaving the page, and find the form's teardown reaches none of them, let
  go of a field the form marked itself and of one moved between two checked forms once it leaves the
  page, and leave the mark a later check of a form sets on a stepper that outlived the first.
  Firefox kept the words each test sent from a form for every later test in the same browser, and
  listed them under a field filled with the same words again. A press on the page made as the list
  opened never reached it, so a checked form's stepper test that filled a name and then pressed Send
  at times found the form never sent and waited for a refusal that never came. The Firefox project
  turns that list off, and a browser test finds a field offered none of the words a test before it
  sent. Unit tests find a date, a time and a week limit named in the Gregorian calendar and Latin
  digits under a calendar and a numbering extension, a month in year 1 written so it cannot be read
  as a day, and the step words for a base taken from the value attribute, for a `min` that does not
  parse, for a step of `1.0` and for a step and a base written as their attributes write them.
  Browser tests find the calendar and the digits kept, and the step words counted from the value
  attribute pointing to a value the browser takes. Browser tests attach a toast inside a frame from
  the page and find F8 reaching its action, a dismiss handing focus back to the control in the
  frame, one the page made and moved there among them, and the frame's listeners coming off at
  takedown. Browser tests attach a dialog, a panel and a toast inside a frame from the page and find
  focus handed back to the control in the frame or the page's own opener as each closes, focus left
  where a visitor moved it as the page closes one, panels of the same id kept apart, a toast's hand
  back into a frame within a frame, and the frame's listeners coming off at takedown and once the
  frame has left the page. Browser tests attach a form, a stepper, a grid and a table inside a frame
  from the page and find a refused submit moving focus to the field in error with the kit's error
  and the page's status line, a stepper's focused button kept as its value turns read only and focus
  handed to its value or its box as it is taken down, the grid's stop and arrows and focus handed on
  from a cell taken out, and a link brought clear of a pinned column. Browser tests find a request
  asked from one control of a frame, through `moveFocus` and through the React hooks, leaving focus
  on another the visitor moved to, a request given a control in a frame as `from` finding its id on
  the page, and a request landing after its frame loads another page or the page hides the frame.
  Unit tests read a field's language past a shadow root of a frame's, from the frame's own document
  and then the page's, and find no part of the kit but the focus module calling `activeOf`. Browser
  tests find focus left in a frame where the visitor tabbed, or clicked a field and typed, after a
  press on the page that brought a view, and a view's heading taking focus as it arrives for a press
  inside a frame, a frame that loaded another page, a frame added inside a frame, a frame still
  loading, a frame the page wrote and an object. They find a keydown with no key throwing nothing
  and counting for nothing, and a frame's document heard once however often it is reached. Browser
  tests find focus left in a frame inside an open or a closed shadow root, a frame of another origin
  and a frame whose form went on to another origin after a press on the page, and a view's heading
  taking focus for a press in a frame added after its load while its page loads, in a frame's next
  page before its load, in a frame inside a shadow root whether focus is read before its click or
  after it, and in an object, one loaded before the controls among them. A test in Chromium and
  WebKit finds a press standing through a mousedown on a frame's scrollbar. They find no page error
  as a frame is taken away while its next page is read, as a frame goes on to another origin, or as
  the page is left and gone back to. Browser tests find a heading on the page focused from a
  widget's button in an open shadow root and in a nested one, a widget's own id found before the
  page's, the page's element of an id a closed shadow root shares found from that root, an id on the
  page found with focus in a frame inside a shadow root and by a late request from a component in a
  shadow root since gone, and a page with a form or a frame named `host` finding its id with no page
  error. A check finds no module of the controls asking `'host' in` a root.

## 0.9.3

Every attach takes an `AbortSignal` as `signal`, and aborting it takes the piece down under the
teardown contract record 22 writes down, with a request to `moveFocus` called off the same way. A
control outlives an abort and an attach of its element in the same task, as record 23 has it, so a
hook's ref made afresh on every render, a ref that merges two hooks and an element passed from one
hook's ref to another's keep their control and its state. Options count as given only where a key
other than `signal` has a value, so an attach called again with `{}`, or with its other keys left
undefined, keeps the options it had. The React hooks take their controls down through ref cleanups,
and under `StrictMode` in development each control is kept with nothing doubled or dropped, and a
focus request asked as its component unmounts still lands. The toast, the dialog and the panels hand
focus back by one rule, so focus a page or a visitor moves elsewhere stays, during a handback too.
That handback can land on any HTML or SVG element that takes focus, such as a link in an inline
chart, and each piece counts focus inside a shadow tree within it, or on a control slotted into it,
as focus in it. A toast sends focus back to the control the visitor came into it from, on into a
frame of the page's own origin where focus was inside one, and to the page's body in every engine
where nothing else takes it. As a message shows, it now keeps the control that has focus inside a
frame of the page's own origin clear of itself, as it did a control on the page. A focus request
asked in the task that closes a dialog lands where the page asked rather than on the opener. A
stepper drawn past its limits shows its error at once, a group the arrow keys move through places
its Tab stop as it comes into sight from no size, and Escape closes an open panel once the button
that opened it is let go, while an Escape that clears a search field or closes a list inside a
page's own component in the panel is left to the component. Upgrading names the code a page can now
take away for the stepper and the group, and how a page now puts a piece's options back to their
defaults. Browser tests in Chromium, WebKit and Firefox count the listeners, observers, timers and
frames on a page and find every attach and hook leaves none of its own once it is taken down, and
the tests on a stand-in clock move time only by their own steps, so a slow runner no longer makes a
message leave early. Each teardown behavior is tested in one place, with no test that passes with
the code it guards taken out, and no kit spec waits on real time for what a still clock can step. No
token is added or renamed and the theme script is unchanged, so `themeScriptHash` is the same. The
sheets stay within their budget, and the controls' budget is set at 20 KB under record 13's rule.

- **Upgrading.** A page that draws a stepper's error itself when the stepper is attached with a
  value past its limits can take that code away, since the attach now shows it, and a refusal the
  page sets with `setCustomValidity` no longer shows the stepper's error once the value is changed.
  A page that waits for a closed `details`, a hidden panel or a dialog to show before it attaches a
  group the arrow keys move through can attach the group at once. A piece attached again with `{}`,
  or with every key but `signal` undefined, now keeps the options it had, where 0.9.2 put them back
  to their defaults. A page that did that to put them back gives one option the value it has by
  default instead, as `{ stay: false }` for a dialog attached to stay, and since the options it
  gives replace the last whole, every key it leaves out goes back to its default too.
- **Controls.** `attachThemeSwitch(element, { signal })` and
  `attachCopyButton(button, { source, status, signal })` take an `AbortSignal`, and aborting it
  takes the control down as the function they return does, a microtask later and once no other
  signal holds it, the switch's listener on the document taken off with it even where the page has
  marked its choices closed. A signal already aborted does nothing, so the control stays hidden, and
  a control already attached keeps the options it had. A press the clipboard answers after the
  teardown says nothing, and a control attached again returns what its first attach returned, the
  later call's signal holding it too. The theme's listeners on the window stay, so `chooseTheme`
  still follows another tab with no switch on the page. The type `AttachOptions` carries the option.
  Both take themselves down through one internal helper, which no entry exports. It runs every undo
  even where one throws, and reports the error. `attachStatus(line, { signal })` lets the line go
  when its signal takes it down, as `StatusProvider` does when it unmounts: its timers are cleared,
  its words dropped and it is emptied, no piece says anything on it until it is attached again, and
  the function the attach returned says nothing after. A line let go of and attached afresh takes
  its old attach down, so its signal holds nothing, while a piece given the line itself speaks on
  its next attach. `attachToast(element, { signal })`, taken down by its signal, dismisses its
  message as its Close does, focus in it going back where a dismiss sends it, takes off its
  listeners, its observer, its listener on the window's size and its timer, takes away a tabindex it
  added that the page has not changed since, and lets its line go, and the function it returned, and
  what that returned, do nothing after. A signal already aborted returns a function that says or
  shows nothing, though a toast missing a part is still refused, and a piece attached again returns
  its first attach's function, the later call's signal holding it too. The form, a busy button and
  progress now speak on a page's line without attaching it, as the stepper and the copy button
  already did, so none of them holds a line a page attaches with a signal. A toast listens to the
  window's size once however many messages it shows. `attachForm(form, { signal })`, taken down by
  its signal, takes its listeners off, calls off a refusal not yet landed and a reset's timer still
  waiting, and takes away the errors it drew, so nothing is said after, not even "Form cleared.",
  and a refusal asked for after does nothing. The form's check, its `noValidate` and its marks on
  fields not in error stay while any attach in the form is attached, and go with the last, so the
  browser checks the form again. `attachPanel(button, { signal })` lets the button go when its
  signal takes it down, as `detach` does. A signal already aborted attaches nothing to either. An
  open panel stays the kit's while an attached button names it, so once the button that opened it is
  let go, Escape closes it as its Close does, with focus going back to the first attached button in
  the page that names it, where before only the Close did, and the button let go takes
  `aria-expanded="false"`. A button drawn again while its panel is open, the only one among them
  too, keeps the panel open and closes it by Escape. A panel's buttons are kept apart from the page,
  so one in a shadow root takes the panel too. A reset, and a submit the form's own attach checks,
  take away errors a part's attach drew before it, and a reset calls off a refusal still due, which
  would otherwise say the errors it took away in place of "Form cleared." The theme switch's
  listener on the document comes off however its choices close. `attachStepper`, `attachTable`,
  `attachRoving`, `attachBusy`, `attachProgress` and `attachDialog` take an `AbortSignal` as
  `signal`, and aborting it takes the piece down as the function they return does, a microtask later
  and once no other signal holds it. `attachTable` takes its options as a new second argument, and
  still refuses an element outside a table's frame when its signal is already aborted. A signal
  already aborted attaches nothing and leaves a piece already attached with the options it had. The
  dialog, whose attach returns what opens it, is taken down by its signal alone: an open dialog
  closes, handing focus back to what opened it by the rule below, as does one closed in the same
  moment, a close still to come never reaches a later attach, its listeners come off with the
  `closedby` its `stay` set, and its open function does nothing. A busy wait still running is
  cleared, so its words are never said, a stepper's error not yet said through a page's `say` is
  left unsaid, and a progress step not yet heard on its status line is taken back, even one waiting
  behind firm words. `moveFocus` takes a `signal` that calls off a request not yet landed, as the
  function it returns does, and a request that lands lets go of the signal. A request asked as its
  component unmounts still lands when it is given no signal that unmount aborts. Each takes itself
  down through the internal helper in place of its own guard against a second detach.
  `attachStepper` shows the stepper's error as it attaches, and again when a form's reset brings the
  value back, when the value is outside the limits or between steps, describes the field by it and
  marks it invalid, and says nothing on the status line, so a page that draws that state, as the
  kit's site does, writes no code of its own for it. A field drawn blank, a field that is disabled
  or read only, and a field showing the page's own error show no error as the page loads, and the
  error is cleared as before once the value is right or the stepper is taken away. The error now
  names only a value outside the limits, between steps or missing, so a refusal a page sets with
  `setCustomValidity` no longer shows the stepper's error, as it attaches or once the value is
  changed. `attachRoving`, and `useRoving` in React, place the group's stop again as the group's
  size changes, so a group attached in a closed `details`, under `hidden` or `display: none`, or in
  a dialog not yet open has its stop once it shows. Such a row of tabs used to leave every cell at
  `tabindex="-1"` once it showed, so a keyboard user tabbed past it. A cell a media query or a
  page's rule hides as it resizes the group hands the stop on to the next cell, as a cell taken out
  does. A group under `inert`, or hidden in a way that keeps its size, is placed again only as its
  cells change or are reached. The group's detach stops watching its size. The internal module that
  keeps each status line's state now holds the code that says, holds and hushes words on it too, and
  letting a line go hushes it through that code. The internal teardown helper, given a signal
  already aborted, gives a teardown already stopped, whose undos run at once, in place of null, so
  each attach keeps one early check and the form's shared check uses the helper rather than building
  its own. Each signal an attach of an element is given holds its control, and the control is taken
  down a microtask after the last of them aborts, unless the element is attached again by then,
  which joins it and keeps its state and the parts it found first. Until then the control is whole,
  so a call in the abort's own task, such as a panel's `set` or a dialog's opener, still acts, and a
  page that means to start afresh within the task calls the function the attach returned, which
  takes the control down at once, or attaches after a microtask. A call with no signal holds the
  control for the page's life where nothing else holds it, an attach in the abort's own task among
  them, and an attach made from inside a control's own takedown gets a control of its own. A control
  attached again returns what its first attach returned and runs on the options of its newest
  holder, or of the holder whose options apply where that one gives new ones, and when the holder
  whose options apply lets go, the newest one left that gave options takes over with them a
  microtask later, unless a newer holder has given its own by then. Options count as given only
  where a key of their own other than `signal` has a value, `null` and `false` among values, so a
  dialog attached again with only its `signal`, as through a ref made afresh, or with props that
  leave `stay` undefined, keeps `stay`, a call that gives no options keeps its holder's last ones, a
  control whose holders left gave no options goes back to its defaults, a copy button keeping its
  source and status line, and a call with no signal is kept under the page's own hold where it has
  one, so a hook sharing the element takes nothing of the page's update with it as it goes. The
  toast, the dialog and the panels hand focus back by one rule, only where focus is in the piece, or
  where it is on the body or nowhere and the piece had it as it left, and a dialog also where focus
  is still on what the browser handed it to as it closed, so focus a page sets in the abort's own
  task stays, and `moveFocus` treats focus the kit handed back after a request was asked as free, so
  a request asked as a dialog or a toast with focus in it is taken down still lands. A toast taken
  from the page with focus in it hands focus back in every engine, though Chromium fires focusout as
  it goes and WebKit and Firefox fire none, and forgets it had focus once the visitor moves focus
  outside it or presses while it is off the page. A toast reads whether focus is in it a microtask
  after focus leaves, so focus that leaves and comes back in one task keeps it shown, and in
  Chromium one moved in the page with focus in it starts its wait again. A copy button joined with a
  source that gives the element its last press copied keeps the word it shows, reads the source only
  while a word is shown and takes one that throws for another element, and progress counts its steps
  again only where their count changes. `attachToast` hands focus to the first of these that takes
  it: the control focus last came into the toast from, then the control outside the toast that had
  focus as the latest message came, then the body of the app's frame or the page's main content. A
  keyboard user who moved on from where they were as the message came lands where they left off.
  Focus that last came into the toast from nowhere passes over the first, and focus goes back to a
  control inside an open shadow root rather than to its host. A dialog attached by `attachDialog`
  keeps what had focus as it opened, which the browser hands focus back to as the dialog closes. A
  `moveFocus` request treats focus there as free while the dialog is closed and its close not yet
  handled. A request that lands while focus is there takes that place from the dialog. The dialog's
  close event and its takedown hand focus back by one test, where focus is still on that element or
  by the rule every piece hands it back by. So a request asked in the task that closes the dialog,
  takes it from the page or takes it down lands on its target, whenever the close event comes. This
  holds when an answer's form closes the dialog, when the pressed control is taken away as it is
  pressed and when the opener is not what had focus. Focus the page moves elsewhere in that task
  stays. A dialog closed and taken down in one task hands focus to its opener as a plain close does.
  `attachStatus` joins a later attach the way every other attach does, and a status line behaves as
  it did. The handback the toast, the dialog and the panels share focuses an SVG element as it does
  an HTML one. Focus that came into a toast from a link inside an inline svg, or was on one as the
  message came, goes back there, a dialog opened from one returns focus to it, and a closing panel
  can hand focus to one that follows it, its address written with `href` or `xlink:href`, or to the
  place on the page that one pressed inside the panel goes to. The panel tells an SVG link by its
  name rather than its class, so a page's unit tests in jsdom, which has no class for an SVG link,
  close a panel without an error. A press on a link written with `xlink:href` counts as a press for
  `focusOnArrival`. A dialog's `returnTo` may give any HTML or SVG element that takes focus.
  `moveFocus` and `focusOnArrival` land through the same helper, so an SVG target or fallback takes
  focus too. `attachToast` takes off a message's shown state, then hands focus back, then hides its
  buttons, so the control focus goes to is not scrolled clear of a toast that is leaving, and where
  nothing it tries takes focus, it moves focus off the toast, so focus falls to the page's body in
  WebKit and Firefox as it does in Chromium, rather than staying on the toast's hidden button. Where
  a page's own listener moves focus elsewhere as the toast, a dialog or a panel hands it back, the
  handback goes no further down its list and that focus stays, and a `moveFocus` asked before a
  handback that focused nothing leaves the page's focus alone. Focus a place hands on to its shadow
  tree, as a host that delegates focus does, counts as handed back, while a place that refuses focus
  is passed over though focus is inside it, so a `moveFocus` whose target is a section with no
  tabindex goes on to its fallbacks. A dialog tries what the browser handed focus to as it closed
  after its opener and `returnTo`, so where its opener has gone, a `moveFocus` asked in the task
  that closed it still lands. Where the handback focuses a frame of the page's own origin that had
  focus as the latest message came, it goes on to the control inside that had focus there then, and
  stays on the frame where that control is gone, marked off, or on a page the frame has since
  replaced. A frame of another origin keeps focus itself, as near as a page can reach, though
  Firefox does not focus such a frame while a key is being pressed, so a dismiss by keyboard there
  goes on to the body of the app's frame or the main content. The rule the toast, the dialog and the
  panels share for handing focus back counts focus inside a shadow tree within a piece or on a
  control slotted into it as focus in it, by walking out through each slot a node is drawn in and
  each shadow root's host, so focus on a page's own button component in a dialog's form, a panel or
  among a toast's buttons is handed back as the piece closes or leaves. The toast reads focus there
  as focus in it too, so its wait holds while focus is there and a message shown then keeps where
  focus was before. A panel reads an Escape where the key was pressed, inside a page's own component
  where the component's shadow root is open, so an Escape that clears a search field or closes a
  list there, or on a component whose host is marked as an open combobox, is left to the component
  and the panel stays open. A closed root's nodes are not on the event's path, so there the panel
  still takes the Escape. An element inside a component's shadow tree that shares a panel's id
  closes nothing, and an open dialog or an open popover inside such a tree keeps its Escape from the
  panel, as one in the panel's own markup does. As a message shows with focus inside a frame of the
  page's own origin, the toast measures the control that has focus there, read as the message comes,
  where the frame places it on the page, past the frame's border and padding and scaled across and
  down as the frame is drawn, rather than the whole frame. Where the toast would cover that control,
  it scrolls the control into view through the frame and the page, by the room the sheet keeps under
  a shown toast, so a tall frame no longer hides it. A control there that the toast does not cover
  stays where it is, though the frame reaches under the toast, and so does one the frame has
  scrolled out of its own sight or behind its scrollbars, or one taller than the room above the
  toast. A frame of another origin is measured whole, as before. For a control on the page or in a
  frame, the toast is now measured where it comes to rest rather than where its entrance starts, so
  a control it covers by a few pixels is scrolled clear too, and a control counts as covered only
  where it meets the toast across as well as down, so one beside a narrow toast on a wide screen no
  longer scrolls.
- **React.** Each hook's ref makes an `AbortController` as its element arrives, hands its attach the
  `signal` and returns the cleanup that aborts it, which React 19 calls in place of calling the ref
  with null, so a row of cells, a busy button, progress, a form's check and a provider's line are
  each taken down by their attach's own teardown. A hook keeps every element its ref is on, so one
  ref on two forms, rows of cells or bars keeps the one left refusing or taking new options as the
  other goes, each form refuses a failed submit through itself, and a ref called with null by a
  helper that merges refs and drops the cleanup takes every element down, since it does not say
  which left, while an element it is called with again in the same task keeps its control. Under
  `StrictMode` in development, the second run keeps each control as it was, with nothing doubled or
  dropped, so words said on `StatusProvider`'s line in a first effect stay through that run, held
  words are said on whichever line is attached as they come, and the function `useStatus` returns
  keeps speaking, and says nothing once its provider has gone. `useFocusAfterDraw` waits for the
  render of a request asked as its component first draws, from a ref on its own markup too. A
  request still waiting when its component unmounts, or when an `Activity` hides it, is made then,
  with where focus was read as it was asked, so a row that asks for focus on the next one as its
  press removes it moves focus there, at once, after an await, from a timer or in a transition.
  Nothing at unmount calls a focus request off, and `moveFocus` lands it only where focus is still
  where it was or has fallen to the page's body, so a visitor who moved on keeps their place. A
  request in a transition an urgent update overtook lands before the transition draws, on its
  fallbacks where the transition draws its target. A request asked after the component has gone, as
  a panel that closes and then asks after an await, waits a frame and is made then, taking focus
  only from the page's body, whatever `from` it was given, and only where its target is in sight, so
  one whose target an `Activity` hides with the component is held until it shows. A refusal still
  waiting as its form's component unmounts is called off, a microtask later so a refusal asked as
  the form first draws lands through React's second run in development. `useFormRefusal`, `useBusy`
  and `useProgress` speak through one private helper that keeps the page's `say` or the provider's
  line current, so a busy button and progress now speak through the `say` of the render that changed
  them, as the form's refusal already did. `useRoving` and `useProgress` pass their new options with
  the element's own signal, so where two hooks share an element each one's options apply to its own
  hold. A request `useFocusAfterDraw` makes late, once its component has gone, lands on an SVG
  target in sight rather than waiting for it.
- **Docs.** Record 22 states the teardown contract, with the research and the options weighed, and
  record 13 is amended for it. The reference says how a control is taken down, with a screen's
  controller aborted before the next screen attaches, and gives the two attaches their `signal`.
  Record 15 is amended for the status line's and the toast's signal. The reference gives
  `attachStatus` and `attachToast` their `signal` and says how the signal alone takes each down. The
  reference gives `attachForm` and `attachPanel` their `signal` and the panel's rule, and its
  section on taking a control down names the form and the panels. Record 19 is amended for the
  panel's rule and record 21 for the form's `noValidate` given back. The reference names `signal` on
  the stepper, the table, the group, a busy button, progress, the dialog and `moveFocus`, and says
  how the dialog is taken down and how a focus request asked at unmount still lands. Record 22 names
  every attach and `moveFocus` among the pieces that keep its contract. Record 20 is amended for the
  hooks' ref cleanups and the focus requests around an unmount, and names the ways of telling a
  stale request apart that were rejected. Record 22 says a focus request lands when its component
  unmounts before the request is drawn. The reference says how a hook takes its control down and
  when a focus request asked around an unmount lands. Record 22 names the new tests and the
  counters, and records 15 and 22 say the teardown tests count listeners in each engine they run in.
  The reference and the attach function's comment say when a value drawn past the limits shows the
  error and when it does not. The reference's sections on tabs and on a grid of buttons, and
  `attachRoving`'s comment, say the stop is placed as the group comes into sight from no size.
  Record 22 says what the helper gives for a signal already aborted. Record 23 states the rule and
  why deferring the takedown in the hooks was turned down, and records 13, 15, 19, 20 and 22 say
  what it changes. Record 13 sets the controls' budget at 20 KB, from 17.25 KB. The helper with
  every attach moved onto it, record 23's holders, the one rule for handing focus back, a handback
  that takes SVG elements and a toast that hands focus to the page's body or into a frame, pieces
  that count focus inside a shadow tree within them, and a toast that keeps the control inside a
  frame clear of itself took the controls to 19,609 bytes, with a median function of 633 bytes, and
  record 23 gives the weight at each step. The reference's section on taking a control down names
  `moveFocus`, says when a takedown lands, how options follow the newest holder and when the kit
  hands focus back, and each attach's section links it. The doc comments on `./controls` and the
  hooks say what the code does now. A panel's button taken from the page without being taken down is
  said to stay held until it is. The reference, the toast's doc comment and record 23 give the order
  a toast hands focus back in. The reference's dialog, its section on taking a control down and
  record 23 say that a `moveFocus` request asked in the task that closes a dialog sends focus to its
  target rather than to the opener, whether that task closes the dialog, takes it from the page or
  takes it down. One asked in an earlier task lands only where its frame comes after the dialog
  closes, so a page that awaits before closing asks again just before it closes. The reference's
  section on taking a control down and its section on the dialog, the dialog's doc comment and
  record 23 say which options count as given. Records 15, 19, 21, 22 and 23 name the one teardown
  spec and say what each spec now counts, record 3 says the browser tests run in WebKit and Firefox
  too for the specs `e2e/engines.ts` names, and the README describes the browser jobs and where the
  engine lists live. The reference's sections on taking a control down, on moving focus after a
  change and on the toast, and record 23, say a handback can land on any HTML or SVG element that
  takes focus, such as a link in an inline chart. Record 19 says the panel spec runs in Firefox too,
  where the case that goes back into the panel after a press outside reaches the link by focusing
  it, since Firefox sends Shift and Tab from a panel a press focused to the page's body. The
  reference's toast section and its section on taking a control down say where focus goes where
  nothing takes it, where a page moves it during a handback and where it goes back to a frame, of
  the page's own origin or another. The reference says the main content takes focus by the
  `tabindex="-1"` the skip link's markup puts on it. The reference's sections on taking a control
  down, the toast, the dialog and the panel, and record 23, say focus inside a shadow tree within a
  piece counts as focus in it. The reference says a control slotted into a piece drawn inside a
  shadow root counts as in it, and its panel section says the panel reads an Escape where the key
  was pressed, inside a page's own component where the component's shadow root is open. The toast's
  doc comment, the reference's section on the toast and record 23 say how the toast keeps the
  control inside a frame of the page's own origin clear of itself, and that it measures the toast at
  rest and across as well as down.
- **Tests.** Browser tests in Chromium, WebKit and Firefox attach the theme switch and the copy
  button with a signal already aborted and find nothing attached and a repeat attach's new source
  not taken, abort a signal and find both hidden, find a late clipboard answer and a theme chosen
  after the teardown change nothing, find an old detach called twice and its signal aborted leave a
  newer attach alone, and find the piece kept until every signal holding it has aborted. Unit tests
  hold the helper to running once, whichever of the abort and the detach comes first, to running
  every undo where one throws, and to taking its listener off the page's signal. Browser tests in
  Chromium, WebKit and Firefox attach a status line and a toast with a signal already aborted and
  find nothing said or shown, abort a signal and find the line emptied and silent for the page's
  function, a stepper and progress, find a line those spoke on first let go of by the page's signal,
  find a piece given the line speak again once it is attached again, find a toast taken down with
  focus on its Close send focus back where it came from and a later message unshown, the tabindex it
  added taken away and one the page set since kept, and find a line and a toast kept until every
  signal holding them has aborted. They find the window's size listened to once for two messages
  shown. Unit tests find a line let go of and attached afresh take its old attach down, leaving
  nothing on that attach's signal, and a toast missing a part refused whatever its signal. Browser
  tests in Chromium, WebKit and Firefox take a form's check down with a refusal and a reset still
  due and find its timers and frames as before the attach, nothing said and the form as its markup
  drew it, find the check kept until the last attach in the form is taken down, and find a signal
  already aborted attaching nothing. Another finds a reset clears the errors a part's attach drew
  before the form's own attach came, and calls off a refusal still due, on a clock held still.
  Others let a panel's button go by its signal, close a panel by Escape and by its Close alike once
  its opener is let go, by Escape once its button is drawn again, the only one among them too, and
  hand a panel to a button in a shadow root. They count the listeners on the form, the panels'
  buttons and the document and find them as before after an abort, and the theme switch's listener
  on the document off after each way its choices close. Browser tests in Chromium, WebKit and
  Firefox attach each with a signal already aborted and find nothing attached and a repeat attach's
  options not taken, abort a signal and find each taken down and an open dialog closed with focus
  back on its opener, find a detach, an open, a press, a step of progress and the arrow keys doing
  nothing after the teardown, find a busy wait, a pending focus request, a stepper's error and a
  progress step called off by an abort, find focus back on the opener of a dialog closed and taken
  down in one task, and kept there when the dialog is attached again a microtask after its takedown,
  find a `closedby` the page set left alone and a table outside its frame still refused, find an old
  detach called twice and its signal aborted leave a newer attach alone, and find each piece kept
  until every signal holding it has aborted. They find a focus request that landed holds nothing on
  the page's signal. Browser tests in Chromium, WebKit and Firefox find focus on the next row as a
  row asking for it is removed at once, after an await, from a timer and in a transition, a request
  whose transition was overtaken landing where focus fell, leaving a field the visitor moved to and
  going to its fallback where the transition draws the target, a request whose component an
  `Activity` hides landing unless focus moved, a request made in one commit landing as the next
  takes its component away, a field a view asks for from its own ref focused, a request whose target
  an `Activity` hides with its component held until it shows, a request asked after an await by a
  panel that has gone moving focus to its opener, and focus left on the next screen for a late
  request whatever place it names. Browser tests draw the hooks under `StrictMode` in React's
  development build and find words said in a first effect kept on the provider's line, its function
  speaking after that run and a new provider's after it is drawn afresh while the old one stays
  silent, one arrow key moving one cell, a busy notice, the end of a progress and a refusal each
  said once, nothing said once the pieces leave, a ref called with null taking each piece down, a
  form given back, its `noValidate`, marks and listeners gone, as the ref moves to another form,
  only the second of two requests a part makes as it first draws taking focus, a refusal still
  waiting as its form leaves saying nothing, a refusal asked as its form first draws landing, and,
  with one ref on two forms or two rows of cells, the one left still refusing or taking new options
  whichever is taken away, a failed submit refused through the form submitted, and a form behind a
  ref made afresh on every render keeping its refusal through a failed submit. The focus tests run
  in WebKit and Firefox as well as Chromium. A script loaded before each test page counts the
  listeners on elements, the document, the window and signals, the ResizeObservers and
  MutationObservers watching, and the timers and frames still to come, in Chromium, WebKit and
  Firefox, and in Chromium finds its count of the listeners on the window, the document and its
  elements equal to the engine's own. Each attach and `moveFocus` is attached, used, taken down and
  called after, twice in a row, with every count back where it started each time, and each given a
  signal already aborted starts nothing. A page drawn by React that uses every hook is drawn, used
  and taken away twice, in production and under `StrictMode`, with every count but React's own
  listeners on elements back where it was before. The teardown spec counts only what the leak spec
  does not, through the same script in every engine, which in Chromium is still held to the engine's
  own count. Browser tests attach a stepper past its limit and find the error shown, the field
  described by it and marked invalid, and its status line empty, then find the error cleared by a
  right value, by taking the stepper away and by a form's reset, and find a field attached blank
  with no error. Others find the error back once a reset brings back a value drawn past the limit,
  none on a disabled or read-only field, none for a refusal the page sets, and the page's own error
  alone where it shows one. Browser tests attach a row of tabs in a closed `details`, open it and
  reach the chosen tab by Tab, attach a grid in a hidden panel whose first cell is hidden on its
  own, show the panel and reach the first cell in sight by Tab, and attach a row of tabs in a
  dialog, open it with `showModal()` and reach the chosen tab by Tab, each finding the stop placed
  before Tab is pressed. Another hides a cell that had focus by a class outside its group and finds
  the stop on the next cell, and a React test opens a details around a row given `useRoving` and
  reaches its chosen tab by Tab. Every kit browser test that steps a stand-in clock installs it
  stopped, through one helper, since a clock left running keeps pace with real time between steps as
  well. The helper's unit test finds a signal already aborted gives a teardown already stopped,
  whose `add` runs at once. The helper's unit tests find an abort's takedown waits a microtask, a
  signal held before then keeps the control, a call with no signal holding only where nothing else
  does and joining as the page's own hold in the abort's task, the detach taking it down at once
  with no listener left on any signal, the options of the newest holder that gave any applied as
  holders come and go, a newer holder joined in the same task keeping its own, an older holder's
  options kept through a call from it that gives none, no options applied after the detach, defaults
  applied once the only holder that gave options lets go, a first attach's options that give only a
  signal taken for none, and an attach from inside a takedown getting a control of its own. Browser
  tests in Chromium, WebKit and Firefox abort and attach every piece in one task and find each kept
  with its state, attach after a microtask and find each afresh, join a piece attached with no
  signal in its holder's task and keep its state, hand focus back from a toast taken from the page
  and taken down in that task or a later one, leave focus on a control outside the toast that focus
  moved to, and on the body where a visitor moved it after a toast left the page, land a focus
  request asked as a dialog or a toast with focus in it is taken down, leave focus a page sets as a
  dialog taken from the page is taken down, keep a dialog staying through an attach that gives only
  a signal, keep a toast shown while focus leaves and comes back in one task, open and close a panel
  through `set` in the task its signal aborts, go back to a form's and a stepper's defaults once the
  only holder that gave options lets go, and drop a dialog's `stay` with the holder that gave it,
  put a copy button's word back where a source reading the page's state gives another block or
  throws and read its source on a join only while a word is shown, keep a progress step heard
  through a join with the same count, and join each piece twice with nothing growing and nothing
  left once it is taken down. In Chromium a toast moved in the page with focus in it starts its wait
  again. Under `StrictMode`, a form, a row of cells and a busy button behind refs made afresh keep
  their check, their observer and their wait, a busy wait and a shared row keep through a merged
  ref, a form and a row passed between hooks take the new hook's options, and either of two form
  hooks dropped leaves the other's check and refusal. Browser tests move from a field to a second
  control and into a shown toast, dismiss it by its action and by Escape and find focus on the
  second control, there too where the page stops its focusout, and find focus sent back to where it
  was as the message came where that control is disabled first, where focus last came in from
  nowhere and where it only ever came in from nowhere. Another finds focus sent back to a control
  inside an open shadow root. The toast's own browser tests now run in Firefox as well as Chromium
  and WebKit. Browser tests open a dialog from an opener with focus on it and ask `moveFocus` from
  inside it. They close it and take it down, take it from the page and take it down, close it with
  its close event coming after the request's frame, press an answer whose form closes it, or take
  away the pressed control as it is pressed and close it, and find focus on the element asked for.
  Focus the page sets in the closing task stays. Others open the dialog from an opener that is not
  what had focus, and find a request for what had focus landing there through a late close event,
  and focus going to the opener from a dialog closed and taken down in one task. Another asks as a
  toast with focus in it is taken down for the control the toast hands focus back to and then for
  another place, and finds focus on the later one. These tests of a focus request all run in
  Chromium, WebKit and Firefox. A unit test finds an empty object, keys left undefined and keys only
  inherited taken for no options, and `null` and `false` taken for options given, and a browser test
  finds a dialog attached to stay still staying once attached again with `{}`, and no longer staying
  once attached again with `{ stay: false }` or with options that leave `stay` out. The teardown
  tests are one spec, `e2e/teardown.spec.tsx`, whose rules run over a table of pieces the leak spec
  opens too, with each piece's own cases in a block of its own. The second round of each leak loop
  holds what the attach sets running to the first round's, so a re-attach that attaches nothing
  fails. A progress step and a stepper error taken down before they are said each have a test of
  their own beside a twin left attached. The kit specs step a still clock or wait for frames where
  they waited a fixed time. The engine lists live in `e2e/engines.ts` with a reason beside each
  spec, and a unit test matches them through the pattern the config builds. The browser tests in
  Chromium, WebKit and Firefox run in two shards each, and a gate named Browser tests passes only
  where the Chromium shards and the site's tests over the commit's kit pass. Browser tests in
  Chromium, WebKit and Firefox find focus back on a link inside an inline svg that focus came into a
  toast from once Escape on its Close dismisses it, on one that had focus as the message came where
  focus then came into the toast from nowhere, and on one that opened a dialog once the dialog
  closes. They find focus sent to one that follows a panel whose buttons are gone, one written with
  `xlink:href` among them, and to the place on the page that one pressed inside a panel goes to, a
  panel closing without an error in a window with no class for an SVG link, and a late
  `useFocusAfterDraw` request landing on one. The dialog and panel specs run in Firefox too. Browser
  tests in Chromium, WebKit and Firefox find focus on the page's body as a press on a toast's action
  is handled where nothing it would hand focus to takes it, and focus left where a page's listener
  moves it as focus leaves the action, with the main content able to take focus or not, and a focus
  request asked before the dismiss leaving it there. They find a host that delegates focus taken as
  handed back, so a request asked before the dismiss lands, and the scroll left where it was as
  focus goes back to a control in view, on a page and in an app's frame. They find focus sent on to
  the button inside a frame of the page's own origin that had focus as the message came, there too
  after a click on the frame's empty space, focus left on the frame where that control is marked
  off, gone, or on a page the frame has since loaded, and focus on a frame of another origin after a
  press by pointer. In Firefox, tests find a dismiss by Enter sending focus to the main content
  where that frame cannot take it, and focus left on the frame's other button where a page's
  listener moves it there during the handback. In every engine, a focus request goes on to its
  fallback where its target holds focus but refuses it, and one asked in the task that closes a
  dialog lands where its opener has gone and the browser handed focus elsewhere. Browser tests in
  Chromium, WebKit and Firefox find focus back on the opener once a dialog is taken down and once a
  panel is closed by Escape with focus on a button inside a shadow tree within them, and focus taken
  out of a toast dismissed from one where nothing on its list takes focus. They find a toast with no
  action held past its wait while focus is on such a button, focus sent back to where it was before
  the first message where a second comes while focus is there, focus taken out of a toast drawn
  inside a shadow root dismissed from a button slotted into it from the light DOM, and a panel left
  open by an Escape that clears a search field inside a shadow tree within it, by one in a component
  whose shadow tree shares the panel's id, and by one in a component in the panel that marks its
  host as an open combobox. Browser tests in Chromium, WebKit and Firefox find a button near the
  foot of a tall frame of the page's own origin, with a border and padding, focused where the toast
  draws, ending clear of the toast once a message shows, on a page and in an app's frame. They find
  kept clear a button the frame's padding puts a few pixels under the toast's edge, in a frame drawn
  smaller too, one in a frame drawn wider than laid out, a link on the page the toast covers by less
  than the rise it enters on, and one in a frame scaled by `zoom` in Chromium and Firefox. They find
  the page and the frame left where they are where the button inside a frame is clear of the toast
  though the frame reaches under it, where a short frame above the toast has scrolled its button out
  of sight, where WebKit lays the button of a frame scaled by `zoom` past what the frame shows,
  where a control inside a frame is taller than the room above the toast, and in WebKit where the
  button sits behind the frame's scrollbar, and the page left where it is where a control on the
  page or inside a frame sits beside a toast narrower than the screen.

## 0.9.2

A screen's status line is let go of as `StatusProvider` unmounts, so nothing set for it keeps
running and no piece speaks on it until it is attached again, a detach called again no longer undoes
a newer attach of the same element, a button or a link given the arrival focus ref keeps its place
in the Tab order, and `CopyOptions` is exported. The package README, which npm shows, is a short
front door that sends deeper questions to the site and the reference, whose new "What the package
exports" section names everything each entry holds. No token is added or renamed and the theme
script is unchanged, so `themeScriptHash` is the same, and the sheets and the controls stay within
their budgets.

- **Controls.** A status line let go of, as `StatusProvider` does when it unmounts, has its timers
  cleared, the timers that end each moment words were said in among them, and the words said or held
  for it dropped, and is emptied. The function `attachStatus` returned, a busy button, a form's
  refusal, progress, a copy button and a toast given the line then say nothing there and set no
  timer until the line is attached again, and attaching it again gives a fresh function that takes
  polite words at once. A line attached before it is put on the page still speaks there, as before.
  The state of each status line and the release `StatusProvider` uses live in a module of the kit's
  own, which the package's exports do not name, so a page lets a line go only through
  `StatusProvider`. The detaches of the theme switch, the copy button, the stepper, the table, a
  group the arrow keys move through, a busy button and progress do their work once and nothing when
  called again. Called late, after the page attached the same element again, one of them used to
  take the newer attach's entry and, for the switch, the copy button and the stepper, hide the
  controls it had shown, so the next attach built a second instance with every listener twice. The
  panel's detach already kept to its own attach. `CopyOptions`, what `attachCopyButton` takes, is
  exported from `./controls`, so a TypeScript page can build a copy button's options apart from the
  call, as it can a stepper's or a form's.
- **React.** The ref `useArrivalFocus` returns gives `tabindex="-1"` only to an element that cannot
  take focus by itself, such as a heading or a link with no address, so a button, a link or a field
  given it, as a scores screen's "Change round" button is, stays in the order the Tab key moves in,
  where before it left it for as long as the view was drawn. `StatusProvider` lets its line go once
  its commit is done, unless the same line comes straight back, as React's second run in development
  brings it, which keeps its words, and it calls off the moments it set to say words held before its
  line landed if the line goes for good before they come. A screen taken away a moment after its
  parts spoke leaves no timer of the kit's running.
- **Docs.** The comment on `useArrivalFocus` says which elements take the tabindex. The reference's
  status line section says `StatusProvider` lets its line go as it unmounts and that a piece's own
  timers, such as a busy button's wait, come due saying nothing, and record 15 is amended for it.
  The reference's list of what `./controls` exports names `CopyOptions`. The package README opens
  with what the kit is, a line of contents and why to pick it, lists what is in it in a line for
  each group with the site page that shows it, and keeps the setup, one example, the foundations,
  the theme script's hash under a strict policy and the browser floor. "What it exports" is a table
  of a line for each entry, and the reference's new "What the package exports" section names every
  function, hook, component and type each entry holds. The paragraph on a release's changes, the
  other examples and the sections the reference holds word for word give way to links.
- **Tests.** A browser test gives the arrival focus ref to a button, finds it with no tabindex,
  focuses it as its key changes from another button, and tabs away from it and back, and finds a
  link with no address given the ref a tabindex as a heading is. Browser tests say words at once,
  words that settle and words after the line is let go of, and hear nothing with no timer left to
  run, let a line go while words are on it with polite words waiting and hear nothing more until it
  is attached again, and hear a line attached before it is on the page. Another lets a line go under
  a busy button, finds its wait saying nothing, then attaches the line again and hears the busy
  words. Another says words on a `StatusProvider`'s line and unmounts it before they are put in, and
  finds the line never given them. The browser tests' pages serve the kit's own status line module
  beside the controls. A browser test attaches the theme switch, the copy button, the stepper, the
  table, a group the arrow keys move through, a busy button and progress, detaches each, attaches it
  again and calls the first detach again, and finds the newer attach still in place, its switch and
  copy button shown, its stepper stepping and its busy button marked off as it goes busy. The type
  smoke test, compiled against the packed package, imports `CopyOptions` and types a copy button's
  options with it. A test points every link within the README at one of its own headings, so the
  contents line keeps up with them. The smoke test that every value a module exports is named reads
  it from the module's heading in the reference, the components' module among them, where it read
  the README's row and passed the components over.

## 0.9.1

Focus and a refusal a React page asks for after a save now wait for React to draw the save's change,
so they land on the control or the field rather than the main content, and `activeOf` is exported
and a refusal takes `{ from }` for a page that refuses later than it asked. A refused form says the
name and error of the field it focuses, which VoiceOver on iOS otherwise reads late or not at all,
and a reset that takes away the kit's errors says the form is cleared. A note is drawn at the normal
weight wherever it sits, beside a label's words or in a heading, and a hero, a group of sections and
a split row written on a band, a content page or a stack keep their own spacing. No token is added
or renamed and the theme script is unchanged, so `themeScriptHash` is the same, and the sheets and
the controls stay within their budgets. Upgrading names the one rule a page can now take away.

- **Upgrading.** A `dk-note` is drawn at the normal weight wherever it sits, so a note inside a
  heading, a strong title or a button no longer takes their weight, and a page that set a note
  inside a label back to the normal weight can take its own rule away.
- **Sheets.** `dk-note` shares the field's mark's rule for the muted text at the normal weight, so a
  note inside a field's label reads as a note rather than at the label's medium weight, with no page
  CSS. What a `dk-band-hero`, a `dk-sections` or a `dk-split` holds takes no step from the flow, by
  a rule after the flow's, since each spaces its pieces by its own gaps. A hero written on the same
  element as `dk-band` or `dk-page`, rather than inside one, no longer stands its picture the flow's
  step lower than its words, on a phone a step further from them and on a wider screen off center
  beside them. A group of sections written on a band no longer stands each section after the first a
  section's step lower, and a split row written on a stack keeps its ends on one line.
- **Controls.** `activeOf` is exported, which returns what has focus followed into each shadow root
  that holds it, and the function `attachForm` returns takes `{ from }`, where focus was when the
  refusal was asked for, as `moveFocus` does, for a page that refuses later than it asked. A refusal
  that moves focus to a field, or finds focus already on it, says the field's name and its error,
  such as "Player name: Error: Enter a value.", with how many fields need attention where more are
  wrong. VoiceOver on iOS reads a field's error only as a hint, after a pause, which other speech
  cuts off and which a visitor who turns hints off never hears, and focus moved by script may not
  land, so the error is always said. A screen reader that reads the error as focus lands hears it
  twice. A refusal that moves focus to a summary still says nothing over it. A reset that goes
  through and takes away errors the kit drew says "Form cleared.", since focus stays on the button
  and the errors go out of hearing, and a reset with none of the kit's errors to take away, as after
  a save, says nothing, since errors a page drew are its own to clear.
- **React.** The function `useFocusAfterDraw` returns, and the refusal `useFormRefusal` returns,
  each make their request once the render they were asked in commits, in a layout effect, so it
  lands in the frame that paints the change. A page that sets its state after an await, such as a
  save to the browser's storage, and then asks for focus or a refusal finds the control drawn and
  on, or the field in error, though React draws that state in a task of its own and a frame can come
  before it, and so does a page whose change another component draws. Where focus was is read as the
  request is asked, inside a shadow root too, so a visitor who moves focus before the change is
  drawn is not pulled back. What each request returns calls off that request alone, and the refusal
  a submit that fails the browser's constraints makes waits the same way, in place of a frame. A
  request asked for once the component has unmounted is made at once, as before. Each hook is called
  in a handler or in an effect with dependencies, never as the component renders nor in an effect
  that runs on every render, since asking renders the component again, inside the same
  `startTransition` as a transition's change, and a change drawn in another React root is not waited
  for.
- **Docs.** The comments of both hooks, the reference's "Moving focus after a change" and "A refused
  form", and record 20 say when a request is made, where to call the hooks from, and the transition
  and other-root limits. Record 20 is amended for the request a hook keeps owed until its commit,
  and the README's row for the controls names `activeOf`. "A refused form" also says what a refusal
  and a reset say and why, the comments of `attachForm` and `useFormRefusal` say what a refusal
  says, `attachForm`'s comment also says what a reset says, and record 21 is amended with the device
  check behind it. The reference's split row, note and numeral section says a note is any that is
  not a field's hint or error, such as a word beside a label's, and that it is at the normal weight.
  The reference's band section says a hero can sit on an element inside a band, or on the band or
  the content page itself, and the sheet's comments on the flow and the hero say the same.
- **Tests.** Browser tests run frames before React draws and find focus on a control a save turns on
  after an await, in the hook's component and in a sibling, and on a field whose error is set after
  an await, with the count said. They press a save inside a shadow root and find focus moved, ask
  from a component that has since unmounted and find focus moved, call off the first of two refusals
  and find the second lands, and move focus before the error is drawn and find it left there. The
  test that drops a hook's options waits for them to be passed on before it presses a key, since the
  page's draw comes after the call that drops them returns. Browser tests in a page without React,
  through `useFormRefusal` and inside a shadow root, hear the field's name and error, with the count
  where more are wrong, for a field focus moves to, one already focused, a set the kit draws, a set
  described on its fieldset alone, a field marked in error with no error drawn and a box alone in a
  section, and hear "Form cleared." after a reset that takes away the kit's errors and nothing after
  one with none to take away. Browser tests find a note inside a field's label at the normal weight
  and muted while the label keeps its medium weight, with no audit findings, in both themes. Browser
  tests draw the hero on a band and on a content page and find no step above its picture, the band's
  own padding kept, the picture `--dk-space-6` under the words on a phone and centered beside them
  at 1280px, and nothing pushed sideways or cut off at 320px and twice the text size with no audit
  findings. Others draw a group of sections on a band with its first row lined up, and a split row
  on a stack with no step above its end.

## 0.9.0

The controls take on work each app wrote for itself. The pieces of a screen share one status line
and take turns on it, so words a visitor must hear are not lost. A page can move focus to a control
once a change is drawn, and to a view's heading when a visitor's press brings it. A grid of buttons
and a row of tabs move by the arrow keys with one stop for the Tab key. A form checks the browser's
constraints itself and, where a field fails, refuses the submit, draws the kit's errors and moves
focus to the first. A button can be busy, progress is said at a pace a screen reader can follow, and
a stepper says its range and its limits. Every control here but the stepper has a React hook that
wraps its attach function. The stepper speaks on a React screen's status line through its `say`, and
`StatusProvider` draws that line. The sheets add a compact action beside the dock's main one, a
field's required or optional mark, read-only fields, a busy button's look, a loading line, a
progress bar, an empty state, a hero band, stack steps for a label over its value and a heading over
what it heads, a split row, a note and a large numeral. In every supported browser, an empty live
callout now takes no room. The controls also work inside a shadow root, though a panel and its
button are still found from the page's document. Importing `./controls` now notes keys, clicks and
submits on the document, so the package marks it as having side effects. `--dk-wait` is added and no
token is renamed, and the theme script is unchanged, so `themeScriptHash` is the same. A page that
states a stepper's range, puts `dk-stack` on a list or writes a live callout by hand has a change to
make, under Upgrading. The sheets' budget rises from 11.5 KB to 12.25 KB and the controls' from 7.5
KB to 17.25 KB, set again by record 13's rule.

- **Upgrading.** A page that states a stepper's range in its hint or a description of its own takes
  it out, since the attached stepper says its range in words and would have it read twice. A stepper
  written by hand gains the `dk-stepper-limits` span, out of sight and with an id, for the range
  words to go in, as the reference draws it, and `StepperField` draws it itself. A `ul` or an `ol`
  marked `dk-stack` loses its markers, its indent and the space above and below it, so a page that
  keeps them puts the stack around the list rather than on it, and one that leaves them off adds
  `role="list"`, since VoiceOver in Safari drops the list's role with its markers. A page that
  writes a live callout by hand marks it `data-empty` while it is empty and has no actions, and
  takes the mark away as its words or actions come, so it takes no space while empty. `Callout` does
  this itself.
- **Tokens.** `--dk-wait`, 400ms, in `tokens.css` and, as a duration, in `tokens.resolver.json`, is
  how long a wait goes unremarked before a loading line shows.
- **Sheets.** A `.dk-button[data-busy]` takes the look of an off button, one marked `aria-disabled`,
  only once the wait outlasts `--dk-wait`, by a transition delay that reduced motion and forced
  colors keep, and shows `cursor: progress` at once. `dk-progress` draws the native `progress`
  element as a short track in the line color, filled in the accent. The track's ends are rounded
  like a pill and the fill's leading edge is square in every engine, styled through each engine's
  own parts of the bar. A bar with no value draws as an empty track rather than the browser's
  looping motion. In forced colors the fill takes the highlight on an edged canvas track.
  `.dk-input[readonly]` and `.dk-textarea[readonly]` keep their edge's width, drawn clear on a clear
  ground with the text in the page's color. A read-only field with an error still shows the error's
  edge, and a disabled one is drawn disabled. The edge takes the ground's color in forced colors. A
  `.dk-loading` line inside a region marked `aria-busy="true"` stays out of sight until the wait
  outlasts `--dk-wait`, by a delay that stands under reduced motion and in forced colors, then shows
  in the muted text. `dk-app-dock-inline` lays out a compact action at its own width and the main
  action taking the rest of the row, never under the target or its own longest word, the two
  stretched to one height. Each button keeps the target as its least width with a step less side
  padding, a text button keeps its own look, a link drawn as a button centers its words, and two
  that cannot share a row take two rather than scroll the page sideways, with no page CSS. The tall
  button's comment names the row as the one place that brings its least width down. `.dk-field-mark`
  draws the mark in the muted text at the normal weight. Written beside `dk-stack`, `dk-stack-pair`
  spaces what the stack holds at `--dk-space-2`, for a label over its value or a header's lines, and
  `dk-stack-heading` at `--dk-space-3`, for a heading over what it heads, each by a rule in
  `tokens.css` that sets `--dk-flow-step` on what the stack holds. A named step holds between
  everything the stack holds, under a title and a page section's heading too, a stack inside one
  takes its step unless it names its own, and a hidden piece adds no step. A stack on a `ul` or an
  `ol` drops the markers, the indent and the space above and below the list, and a list nested in it
  keeps its own. `dk-split` sets a title at the start and a figure or a control at the end on one
  line, on their baseline, and the end under the start a small step apart where they do not fit,
  with no room of their own, each piece breaking a word too long for the line, and holds to the
  measure with the prose around it. `dk-note` is the muted text at the small size. `dk-numeral` is
  `--dk-text-numeral` in the mono face with tabular figures, at the strong weight on a line no
  taller than the figure, never broken, and no wider on a phone at a large text size than five
  figures fit. `--dk-sections-least` sets the least width of a section in `dk-sections`, 20rem until
  a page sets it. `dk-band-hero` holds the words' stack and then the picture, one over the other
  `--dk-space-6` apart on a phone, the picture no taller than `--dk-band-hero-picture`, and side by
  side, centered on each other, from 48rem, the picture that wide, 28rem until a page sets it, and
  never past 45% of the row, so the words keep room for a display heading. An `img`, a `video` or a
  `picture` in it fills its cell and keeps its proportions, cropped rather than stretched, and one
  in a `figure` keeps its own shape with its caption under it. `dk-empty` draws a message in the
  muted text at the body size and an action under it, `--dk-space-3` apart and with `--dk-space-3`
  above and below, with no ground and no edge, so it never reads as a callout. It takes a row's
  sides, so its words start where a row's title would, on the column's line in what pads its content
  and inside a bare edge. A callout marked `data-empty` is hidden as visually hidden text is, by a
  rule that needs no `:has()`, which Firefox 120 lacks. The flow's step, the short step under a
  heading and the room kept for a toast pass over it, so a list after one starts where it would with
  none.
- **Controls.** The `Say` function that `attachStatus` returns takes `{ settle }`, a wait in
  milliseconds for words to stop changing before they are said, and `{ polite }`, for words such as
  a progress's steps that must not cut off a page's own result. Words said without `polite` are
  firm, and firm words said on the line drop words still settling. Polite words said while firm
  words are being said wait for them to leave and are said then, the last of them alone, however
  many firm words follow, and polite words not yet on the line when firm words come wait for those
  in turn. Polite words are left unsaid only where firm words are said in the same moment or still
  settle, so a result said with them is heard in their place. Polite words given as a function,
  called a notice here, wait for any words on the line and are read as they are put on it. Waiting
  polite words and a waiting notice are held apart, so neither cuts off the other, and the words are
  said before the notice. A busy button's notice is said that way, so it waits out a failure still
  on the line, is dropped where the work ended or another run began while it waited, and never cuts
  off the end of a progress, which takes its place. A stepper's press words and its range error on a
  page's line leave after a while as any message there does, and typing in its field frees the line
  at once, clearing only the message the stepper gave it. Words still settling count as firm
  whatever leaves the line meanwhile, and the form, the busy button, progress and the stepper say
  their words through one path. `moveFocus(target, { fallbacks })` focuses an element or an id a
  frame after the request. Where the target is gone, hidden, inert, disabled or off, focus goes to
  the first fallback that takes it, then to the app frame's body or the page's main content, by the
  same walk a closing panel hands focus back by. It leaves focus a visitor has moved since the
  request, drops a request a second old, and returns what calls it off.
  `focusOnArrival(heading, { from })` moves focus to a view's heading as it is first drawn, as
  `moveFocus` does, only where the visitor's last input was a press on a button or a link, or a
  submit, in the last five seconds that no view has taken focus for. Nothing takes focus on a page's
  first draw, after a key that moves or types, such as Tab or an arrow along a row of tabs, or after
  a press on nothing, on a control that is off or in a row of tabs. Enter on a page's own control
  that is a button or a link by its role counts as a press, and so does Space, except on a link. A
  script's click counts as a press. A view already drawn that changed on a press asks with
  `changed`, so it takes focus whatever the last input was, lands with views first drawn for that
  press and spends the press. Views first drawn for one press land together and the first in the
  page takes focus, and where none has a heading to take it, the first goes by its fallbacks. As it
  loads in a page, the module notes keys, clicks and submits on the document, where it did nothing
  on import before, so the press that brings a page's first view is heard, and a request called off
  before it lands hands its press back. The package marks `./controls` as having side effects, so a
  bundler keeps a page's import of it for that listener alone.
  `attachRoving(group, { orientation, current, onMove })` gives a group of cells one Tab stop, the
  page's current cell, a tablist's chosen tab or the cell focus last reached, and moves focus by the
  arrows, Home and End: up and down to the nearest cell as drawn in a grid, left and right in
  reading order, a horizontal row ignoring up and down, and an arrow held with a modifier left to
  the browser. A cell marked off keeps its place, focus taken out with a cell goes to the cell in
  its place, a grid of buttons with no role or a `group` role takes the `toolbar` role, and the page
  chooses in `onMove`. `attachForm(form, { status, say, summary })` returns a function that refuses
  a submit once the page has drawn its errors. A frame later, focus moves to the summary, else to
  the first field in error that can take focus, or in a set to its checked radio or first control.
  One message is said: nothing where focus moves to the summary, how many fields need attention
  where focus moves to a field, and the error's own words, with the count where more are wrong,
  where the field already had focus. A set counts once, a refusal with nothing wrong leaves focus
  where it is, and each refusal returns what calls it off. A focus target can be a function, read as
  focus moves. `attachForm` sets `noValidate` on a form it attaches, or on the form around an
  attached part of one, so a page without script keeps the browser's check. On a submit it reads the
  `validity` of each of the form's fields, the whole form even where a part is attached and fields
  tied to it by `form` among them, passing over a field marked off, counting a set once and a group
  of radios with no set once too. Where any fails it stops the submit, draws each error as the kit's
  field draws one, after its hint and marked as its set of choices marks one, and refuses, or hands
  the failures to `invalid`. An error the page already drew for a field takes the kit's words until
  the field passes, and a stepper's range error is left as the one error. Errors the kit drew go
  once their fields pass on a later checked submit, or the form is reset, with what they changed put
  back. A button marked `formnovalidate` submits unchecked and clears the kit's errors, and a reset
  the page calls off keeps them. A form's own attach takes over the check from a part attached
  first. Each failure takes the field's own words, as `data-error-value-missing` on the control or
  its set, else the page's `errorWords`, else the kit's, which say what to do. Fields not in error
  are marked `aria-invalid="false"` as the form is attached. A refusal passes over a control marked
  off, itself or by its set, and where no field in error can take focus it leaves focus where it is
  and names the first field with its error. New types `Failure`, `FailureWords` and `FieldFailure`
  describe the failures. `attachBusy(button, { status, say })` marks a busy button `aria-disabled`
  where the page has not, stops a press by pointer, Enter, Space or a form's Enter before the
  button's own handlers, says the button's `data-busy` words, or "Saving.", once on the status line
  after `--dk-wait`, the wait the sheet holds its look back by, drops words not yet said when the
  work is done, and starts a wait of its own for a busy that starts again at once. A `Say` takes
  words as a function, read as they are put on the line, so words no longer true are not said.
  `attachProgress(bar, { status, say, steps, done })` says the bar's name and the words that
  describe it on a status line, read as each step is crossed, at the steps a page sets, each quarter
  until it sets others, at least three seconds apart, and once at the end, or the `done` words in
  its place, which never waits out the three seconds. The amount a bar first shows is not said, new
  steps are counted afresh, and the end is said once, until the amount goes back for another run.
  Progress is said politely, so a page's own result or failure is never cut off by it. Once
  attached, a stepper describes its field by its range in words, such as "From 0 to 10." or "Only
  3.", after the page's own description and from a `dk-stepper-limits` span it fills, and follows
  the limits as they change, with the error in their place while it shows, whoever showed it. A
  press that lands on a limit, or on the last value a step reaches short of the greatest, says so
  with the value, as "10, the most", and that button goes off. `attachStepper` takes `words`, a
  function of the value read as the message is put on the line, and `status`, a page's own line to
  say each press on in place of the stepper's. Typing over the value, resetting the form or taking
  the stepper away clears only what the stepper said on a status line and leaves a waiting message
  unsaid. `attachStepper` takes `say`, as the form, the busy button and progress do, so a React page
  puts a stepper's words on the screen's line through `useStatus`. `status` and `words` accept
  undefined, as every other attach's options do. A stepper detached and attached again from a page's
  own focusout handler keeps its buttons, since the timers its own focusout and a reset start are
  cleared as it is detached, and do nothing after that. A stepper moved from a page's line to `say`
  takes its words back from the line, and `say` is the one used where both are given. Words said
  through `say` leave in their time, since the stepper cannot take them back from a function, and a
  press's words not yet said are dropped once the value is typed over. `attachStepper` hides a
  stepper's buttons while its field is read only, keeping a focused button, marked off, until focus
  leaves it, follows a field that turns read only or disabled as it changes, and brings the buttons
  back when it can change again. A stepper drawn by hand with no buttons and a read-only value is
  left as it is. `moveFocus` and `focusOnArrival` given an id look for it in the root where focus
  was when they were asked, and fall back to the main content of that root before the page's. The
  form's refusal, its errors and hints, a stepper's range and progress's label look for the ids they
  read in their own element's root, so a widget never reaches an element of the page around it that
  shares an id. What has focus is followed into a shadow root that holds it wherever the controls
  read it, so a dialog, a toast, the theme switch and a group of rows inside one hand focus back and
  on as in a page, and a press inside a shadow root counts toward an arrival. A panel and its button
  are still found from the page's document, which the panel listens on.
- **React.** `StatusProvider` draws a screen's status line and attaches it, and `useStatus()`
  returns the function that says a message on it from any part under the provider, the same across
  renders, holding words said before the line is attached. A provider inside another takes the calls
  under it on a line of its own. `StatusProvider` holds the last firm and the last polite words said
  before its line is attached and says them in order once it is, each after the first in a moment of
  its own, as each was said apart, so polite words wait behind firm words rather than being left
  unsaid. `useFocusAfterDraw()` returns a function that moves focus as `moveFocus` does, the same
  across renders, the last request taking the place of one not yet landed and a request not yet
  landed called off when the component unmounts. `useArrivalFocus(key)` returns a ref for a view's
  heading, which takes focus as its key changes, whatever the visitor's last input was, and as the
  view is first drawn only where a recent press brought it, as `focusOnArrival` decides.
  `useArrivalFocus` decides a first draw through `focusOnArrival`, so it takes no focus after a
  press in a row of tabs, after the visitor only tabbed or typed, or long after a press, and adds no
  listener as it draws again. A key that changes still takes focus, through `changed`, so the view's
  own heading wins over a section first drawn for the same press. It calls its request off as its
  view leaves, and React's second run in development still counts as a first draw. `useRoving()`
  returns a ref that attaches a group, reading the page's `current` and `onMove` as the keys land.
  `useFormRefusal(options)` returns a ref for the form and what refuses it, speaking on the screen's
  `StatusProvider`, calling a refusal off on unmount, and throwing with no provider or `say`.
  `useFormRefusal` requires `invalid`, which sets the page's errors from the failures it is handed,
  while the page's own submit handler clears them. It also takes `errorWords`, read as each failure
  is put in words, and refuses after the render that draws the failures it handed the page. `Button`
  takes `busy`, true or the words to say, which writes `aria-disabled` and `data-busy` and runs no
  `onClick`, and `useBusy()` attaches a busy button, speaking on the screen's `StatusProvider`.
  `Progress` draws the label, the bar and the words under it from `label`, `value`, `max` and
  `words`, and asks for the words whenever it has a value, since the track is too faint to tell how
  much is left by color alone. `useProgress()` attaches the bar to the nearest `StatusProvider`'s
  line, passing new steps or `done` words only when they change. `StepperField` draws the
  `dk-stepper-limits` span. `SelectField` takes `readOnly`, drawing a read-only field with the
  chosen option's words, found inside groups too, and a hidden field for each value, passing its
  `disabled`, `form`, `title` and `autoFocus` on. The field, select, textarea, stepper and set of
  choices take `mark`, `'required'` or `'optional'`, apart from the native `required`, and
  `markWords` for a page's own words. A required field's mark is hidden from a screen reader and the
  control carries `aria-required`, an optional mark stays in the label's name, a set of choices
  keeps its words in its legend's name, and a set of radios carries `aria-required` as well. An
  `aria-required` the page gives a field with no mark is kept. `Callout` marks itself `data-empty`
  while it is live with no title, message or actions, unless the page marks it.
- **Docs.** The reference's Status line section states the policy every speaking piece follows and
  shows the provider and the hook, and record 15 notes the `settle` option. The status line's policy
  says when polite words are left unsaid, wait and go, the busy button and progress sections say the
  same, and record 15 is amended for polite words. The reference has a section on moving focus after
  a change, record 19 notes the walk the panels and `moveFocus` share, record 20 covers hooks over a
  function that acts once, and the README names the hooks. The reference says a first draw takes
  focus for a recent press, as a tab bar's view does, that a row of tabs' panels leave the hook out,
  and names `focusOnArrival` for a page without React. Record 20 says the hook keeps only its key
  and whether it was a first draw, and leaves the decision to `./controls`. The reference's Tabs and
  Button grid sections show the helper in place of leaving the keys to the page, and say how a page
  chooses as focus moves. Record 14 notes the keys the kit now runs. The reference's Fields section
  shows the refused form with the helper. Record 21 says why the kit checks the browser's
  constraints itself, with the research and the options weighed. The reference shows the check, the
  words and how a field, a set or a page replaces them, keys a React page's errors by each failure's
  field, and says a form is attached as it is drawn and why `required` stays. The reference's
  Buttons section shows the busy button, drawn from a new example, and says when a button is
  pressed, off or busy. The reference has a Progress section, drawn from a new example of an import,
  with a React part written from a file in the examples module. The section says how a run that
  fails partway is shown and said. The README names the new exports. Records 2, 5 and 6 are amended
  for a progress bar's track and fill. The reference's Stepper section describes the range words,
  the limit words and both options, and says a page no longer states the range in its hint. The
  reference names `say`, shows it from React, and says a stepper's words on a page's line leave as
  any message there does. The reference's Fields section shows read-only fields, drawn from a new
  example, and says when a field is read only, off, busy or disabled, in place of telling a field a
  visitor cannot change to be disabled. The reference says an id is looked for in the root where
  focus was, and that a panel is found from the document. The reference has a section on a part of
  the page that is loading, drawn from a new example: the page puts the line in with the mark, takes
  both away in one change, puts a danger callout in the line's place where the wait fails, and says
  the wait on the status line where it follows a visitor's own action. The section names
  `--dk-wait`. The reference's App frame section shows the dock row, drawn from a new example, says
  the main action goes last, nearest the thumb, and says how narrow the main action can be at twice
  the text size and when the pair takes two rows. The reference's Fields section shows a required
  and an optional field, drawn from a new example. The reference has a Stacks section, drawn from a
  new example of a label over its value and a round's heading over its scores. It says a stack on a
  list carries `role="list"`, since VoiceOver in Safari drops the role with the markers, an `ol`
  whose numbers matter puts them in its words, a group with a heading needs no named section, scores
  compared across rounds are a table, and the step between a page's sections stays the page's. The
  token table names the two steps. The reference has a section for the split row, the note and the
  numeral, drawn from a new example of a player's score. It says a numeral carries its unit for a
  screen reader, a numeral that changes is said on the status line rather than made live, and a
  number in a row stays a `dk-row-figure`. The properties table names `--dk-sections-least`, and the
  numeral token's comment names the class that sets its face. The reference's band example uses the
  hero in place of the grid it wrote by hand, with its mood picture sized and given an empty `alt`.
  Its band section says how the hero lays out, why the words come first, how a picture that informs
  keeps its subject in frame, that a picture with words in it is not cropped, and that a hero video
  can be stopped. The properties table names `--dk-band-hero-picture`. The reference's Rows section
  has an empty state, drawn from a new example of an empty list of players with a first step, and a
  React part of saved games, written from a file in the examples module, whose search that matches
  nothing draws the empty state and says so, naming the search, on the status line once the visitor
  stops typing, and sends focus back to the search when it is cleared. The action is a plain button,
  since the accent action is the dock's, and is left out where the screen's add control is already
  in view, and the empty state is not live. The reference's live callout steps mark the empty
  callout, take the mark away as words or actions come, and mark it again once emptied. The
  reference's Callouts section shows the danger callout a page mounts empty with `role="alert"`,
  drawn from a new example, and a React part that loads its products and fills the callout when the
  load fails. Try again sits in the actions, so the alert reads the failure and never the button.
  Pressing Try again empties the callout and puts the loading line back, outside the callout, while
  the load runs again, and `useFocusAfterDraw` sends focus to the part's heading. A failure is put
  in a moment after the callout empties, so one that comes back at once is still heard, and it moves
  no focus, since focus moved as an alert is read would cut it short or read it twice. A block of
  TSX in the reference can be written from a file in the examples module, marked by
  `<!-- source: name -->`, so the React part a page copies is the one the type check and the browser
  tests run. Record 20 says each hook attaches a function from `./controls` through a callback ref,
  keeps only its handle, sets its options again only when one changes and returns what the function
  returns, amending records 5, 13 and 14, and the reference's React section names the rule. Record
  13 gives the measures behind the new budget, 12 KB from a prototype of the pieces and then 12.25
  KB once they landed at 12,225 bytes with a median piece of 144 bytes, and the kit beside other
  systems, measured the comparison table's way. The README's tables name the pieces the release adds
  and the types `./react` exports, and the npm description says what the kit is and that it works by
  keyboard, screen reader and forced colors. The header comments of the controls and of `react.tsx`
  name the behaviors and `Progress`. The reference says a failed import's live callout reads the
  failure, so the status line says nothing of it, and shows a loading line's words said as a
  function once the wait has passed. Record 13 sets the controls' budget at 17.25 KB, from 7.5 KB at
  0.8.7, with the measure behind each raise.
- **Tests.** Browser tests find words that settle said once they stop changing, words still settling
  dropped by firm words said after them, the same words twice heard twice, words said before a
  provider's line is attached held and said, the hook's function the same across renders, and a
  nested provider's own line. Unit tests find the provider's line drawn as the status line's markup
  and a part with no provider refused. Browser tests share one line between a busy button, a stepper
  and progress, and hear the end of a run while the busy words are on the line, once a stepper's
  words leave and at once after the field is typed in, a busy notice once a failure leaves and none
  where the work ended while it waited, firm words still settling kept over polite words after
  earlier words leave or come to nothing, the end kept through a second press or firm words said
  again and when said as a press is put in, a busy notice said after a step took its place, the end
  and a notice both waiting, the end left unsaid where a result follows it in the same moment, no
  notice from a run that ended, and a range error cleared by typing. Browser tests find an id drawn
  after the request focused, a target gone, hidden, inert or off passed over for a fallback or the
  main content, focus a visitor moved left alone, a request called off, a control asked for twice
  focused twice, the last of two requests in one frame focused, a removed control's focus moved to
  the next or to a heading, and a heading focused when its key changes or a press draws its view,
  but not as the page first draws or over a field the view focuses. Browser tests arrow along a row
  of tabs after a press that brought no view, choose a tab by a press and by Enter, draw a view late
  after a Tab press, after typing in a field, after a press on an off control and long after a
  press, send a view away in its first frame, bring a view and a section of it with one press,
  change a key by a press that also draws a section of the view, change a key by a script's click,
  and count the document's listeners before and after many draws. Browser tests in Chromium and
  WebKit move about a grid as drawn and in a right to left page, keep a tab row's stop on the chosen
  tab and ignore up and down, let the page choose, reach a cell marked off, hand focus on from a
  cell taken out, let the group go, and keep one stop through the renders a choice brings in React.
  Browser tests refuse with focus elsewhere and hear the count, refuse with focus on the field and
  hear its error, with the count where more are wrong, pass over a disabled field, count a set of
  checkboxes once, leave focus where it is with nothing wrong, focus a radio set's checked radio and
  a named summary with nothing said over it, and refuse a React form through the screen's status
  line. Browser tests in Chromium, WebKit and Firefox refuse a form that fails its constraints
  before the page's handler, draw errors after their hints, name a field no one can reach, let a
  field marked off pass, count a group of radios with no set and a box alone in a section each as
  one field, give the page's own error the kit's words and put it back, give fields with no id
  errors of their own, check the whole form from an attached part, clear errors on a reset, leave a
  stepper's range error alone, take each failure's words in turn, and hand a React page the failures
  of a field and a set. Other browser tests refuse a form written without `noValidate` and sets
  marked off. Browser tests press a busy button again by pointer, Enter, Space and a form's Enter
  and find one save, find the attach's mark and the pointer's wait, the look held and nothing said
  for a fast save, words dropped for work done just after the wait, the look changed and the words
  said once after it with motion reduced or not, words said again for a busy that starts again, the
  look held in forced colors, and in React a double press saving once and a save done just after the
  wait saying nothing late. The scope test lets the components reach a progress bar's track and
  fill, and no other part. Browser tests in Chromium, WebKit and Firefox find the track, the fill
  and the empty track as drawn, the highlight in forced colors, the label, amount and words read,
  each quarter and the end said once, three seconds between steps and none before the end, the end
  of a run that never pauses said, a jump said once, a page's own words said just before kept over
  progress, the done words, a run that starts again said again, the first amount once known left
  unsaid, new steps counted afresh, a bar named by its own label with hundredths for words, one
  taken away saying nothing, the same through `useProgress`, the whole on a 320px phone at twice the
  text size and under wider spacing, and no audit findings in both themes and in forced colors.
  Browser tests find the range in the field's description after a hint and following a new range,
  the limit words on a press and at a step short of the greatest, an error the page shows kept, a
  page's words said after the value on the page's own line, and only the stepper's words cleared
  from it. The site's markup test reads the range words as the markup draws them. Browser tests in
  Chromium, WebKit and Firefox hear a press through a page's own `say`, keep a stepper's buttons
  after a focusout handler or a reset is followed by attaching it again, and take a stepper's words
  back from a line it no longer speaks on. The type smoke test passes a line and words that may be
  undefined. Browser tests find the read-only look against a field that can be changed and one that
  is disabled in both themes, the edge in forced colors, a read-only select's words and the value
  its form sends, a read-only stepper with no buttons, a stepper whose field turns read only keeping
  its focused button, no audit findings, and every field whole at 320px with twice the text size and
  under wider text spacing. Browser tests in Chromium, WebKit and Firefox refuse a form inside a
  shadow root and hear its field's error, move focus by an id there past a host element sharing it,
  name progress by a label there, focus a view's heading named by an id there on an arrival a press
  brought, and fall back to the widget's own main content. Browser tests find the line out of sight
  during the wait and shown after it, with motion reduced or not and in forced colors, in the muted
  text with no audit findings in both themes, and whole under wider text spacing and at 320px with
  twice the text size. Browser tests in Chromium and WebKit find Scores beside a main action on one
  row on a 320px phone, compact first, one height and at least the target, at twice the text size in
  Chromium too, two rows rather than a page scrolled sideways or a word cut for labels too long to
  share one, Scoreboard among them, every word whole under wider spacing, and no audit findings in
  both themes and in forced colors. Unit tests hold the marks' markup, and browser tests find a
  required field named without its words and marked required, an optional field named with them,
  every kind of field marked, sets of choices saying it in their legends with only radios marked, a
  page's own `aria-required` and words kept, the mark muted at the normal weight with no audit
  findings in both themes, drawn apart from the ground in forced colors, and whole at 320px with
  twice the text size and under wider text spacing. Browser tests in Chromium and WebKit find each
  step between the pieces, a plain stack at the step of what holds it, a named step kept under a
  title and a section heading, a step class alone doing nothing, no step for a hidden or visually
  hidden piece, a list with no marker, indent or room and a nested list keeping its markers, the
  example's role written, the example with a long name whole on a 320px phone at twice the text size
  with its wrapped pair at its step and under wider spacing, and no audit findings in both themes
  and in forced colors. Browser tests in Chromium and WebKit find the split row's ends on one line
  and one baseline, held to the measure on a wide page, the end a small step under a start too long
  to share it, a long word at either end broken with no page pushed sideways on a 320px phone at
  twice the text size, the note's color and size, the numeral's size, face, figures, weight, line
  and unit, a score of five figures on one line on a phone at twice the text size, the numeral
  running into nothing around it, both whole under wider spacing, more sections to a row at a
  smaller least width and one on a phone, and no audit findings in both themes and in forced colors.
  Browser tests in Chromium and WebKit find the words beside the picture from 48rem, centered and a
  step apart, the picture at 28rem, at the width a page names and held to 45% of the row, a display
  heading at 48rem broken between words only, the words over the picture on a phone with the picture
  in its own proportions and held to its named height on a wider one, the picture cropped to fill
  beside taller words, a picture in a `picture` or a `figure` fitting its cell, the reference's
  example laid out, nothing pushed sideways on a 320px phone at twice the text size or under wider
  spacing, and no audit findings in both themes and in forced colors. Browser tests in Chromium and
  WebKit find no ground or edge, the words at a row title's start in a page and at a bare edge, no
  live region, the words muted at the body size, a plain button a step under them, the empty state
  whole on a 320px phone at twice the text size and under wider spacing, the status line waiting for
  typing to stop and naming a search that matches nothing, a count for one that matches some, Clear
  by Enter and by a pointer and an emptied field each bringing the list back with focus on the
  search, and no audit findings in both themes, in forced colors and with the empty state drawn. A
  browser test, with every `:has()` rule taken out as a browser without it drops them, finds an
  empty live callout out of sight, a list after it in an app's body where it starts with none, and
  the room for a toast kept under the list. Browser tests in Chromium and WebKit mount the
  reference's own part and find the callout empty and out of sight, the first failure filled with no
  focus moved, no button words in the alert, the same failure heard twice with focus left on the
  heading and the next Tab on Try again, a failure that comes back at once put in after a pause, and
  the list drawn with the callout emptied when the load works. The filled failure stays whole on a
  320px phone at twice the text size in Chromium and under wider spacing, with no audit findings in
  both themes and in forced colors. The lint holds `react.tsx` to importing no effect from React, so
  the markup components stay free of effects and hooks go in their own module. The sheets are held
  to 12.25 KB gzipped together, set by record 13's rule. Browser tests swap each element a hook
  attaches to and find the new one attached, draw again with the same options and find nothing set
  again, drop an option and find it cleared, and take the hooks away with nothing left that throws,
  as record 20 promises. The type smoke test types every hook, `StatusProvider` and the types the
  release exports, and rejects `useFormRefusal` with no `invalid` and a group laid out on a
  diagonal. The controls are held to 17.25 KB. The panel tests' page logs each pointerdown,
  mousedown, pointerup, mouseup, click and focusin it hears, with the element each landed on, and
  any panel test that fails attaches that log, with where the tips' button sits, to its report.

## 0.8.7

The properties design-kit works out for itself are named with `--_dk-`, so a page and the site's
tokens page can tell them from tokens, and the site's tokens page reads the tokens as the root sets
them, without the properties a page sets. No token is added or renamed and the theme script is
unchanged, so `themeScriptHash` is the same, and nothing asks anything of a page.

- **Sheets.** The widths a grid of buttons works its columns out with are renamed from
  `--dk-button-grid-*` to `--_dk-button-grid-*`. They came in 0.8.6 as the grid's own working
  values and were never in the reference, so a page has nothing to change, and the columns a grid
  draws are unchanged. `--dk-button-grid-columns` and `--dk-button-grid-least`, which a page sets,
  keep their names.
- **Docs.** The reference says a `--_dk-` property is the kit's own and never for a page, record 16
  names the convention, and record 2 and the package README give the prefix beside `--dk-`. The
  site, which the package does not ship, changed with this version and deploys from main whatever
  version it pins: its explainer gives the prefix too, and its tokens page reads the three sheets of
  the version it pins. That page shows each token's value from the root rule, where a piece's or a
  picture's value for it showed before, such as `0px` for the safe area, and a token only pieces
  set, such as a container's ground, with every value they give it. It leaves out the `--_dk-`
  properties and every property a page sets, such as `--dk-button-grid-least`, which it listed since
  0.6.0 because a tall grid of buttons sets its own default in the tokens sheet.
- **Tests.** A rule for a piece in the tokens sheet declares only a property the reference names or
  one whose name starts with `--_dk-`, and the reference names no `--_dk-` property. The reader of
  the tokens takes a token's value from the root before any piece's and leaves out the kit's
  working values and the properties a page sets, every name the sheets read with a fallback but the
  containers' grounds, on a sheet of the test's own and on the kit's three, and the scope test and
  the reader share the containers' grounds as one list.

## 0.8.6

A row can hold a group of buttons at its end, which moves under its text where the row has no room
for both, and a grid of buttons whose columns asked for do not fit draws the most that fit and
divide its cells evenly, so six cells asked for in six columns draw as two rows of three on a
phone, never five and one. No token is added or renamed and the theme script is unchanged, so
`themeScriptHash` is the same. The grid's rules take the sheets' budget from 10.75 KB to 11.5 KB,
set again by the size audit's rule.

- **Sheets.** `dk-row-actions` groups a row's buttons at its end, in order and a step apart. The
  text keeps room for about twelve characters of its own size beside the group, and where the row
  has less, the group moves under the text to the row's end, so a name reads across at twice the
  text size on a phone. A group wider than the row wraps inside itself, and a row with a picture
  keeps it beside the text. Where the columns a grid of buttons asks for do not fit, a grid of
  four, six, eight, nine, ten or twelve cells draws the most columns that fit and divide its cells,
  two where none larger does, and one where not even two do, and a grid of fewer cells than the
  columns asked for stays in one row wherever they all fit. The grid counts its cells again as a
  page adds or takes one away. A grid of any other count draws as many as fit, as before, and
  where the columns asked for fit, the grid draws them. These rules take the sheets past
  10.75 KB, so their budget rises to 11.5 KB.
- **Docs.** The reference shows a list of seats with icon buttons in a group, the first seat's Move
  up off, says when to use a group and how to name its buttons, and the README lists it. The
  reference also says which counts of cells a grid of buttons evens out and how.
- **Tests.** Browser tests in a padded page keep a row's title on one line with its group under it
  on a 320px and a 390px phone at twice the text size, the group beside twelve characters of text
  at the default size, every button inside the row with the wider text spacing on the narrowest
  phone, a picture beside its title with a group, and the buttons reached in order by name at both
  sizes, with the audit in both themes. Browser tests in Chromium, WebKit and Firefox check the
  columns a grid of buttons of each count draws from 120px to 640px against the rule, in a grid, a
  tall grid and at twice the text size, with each cell at its track's share and none wider than the
  grid, one column where one is asked for, the count taken again as a cell is taken away and added,
  six asked for in six drawn as three on a 320px phone and at twice the text size on a 390px phone,
  and four cells in one row.

## 0.8.5

A panel hands focus back to its button by one rule, decided by where focus is as it closes, in
Safari and on iOS as in Chromium and Firefox, Escape closes a panel, and a toast hands focus back
from a press of its buttons in Safari. No token is added or renamed and the theme script is
unchanged, so `themeScriptHash` is the same.

- **Upgrading.** The kit writes `tabindex="0"` on a panel's button, its corner Close and a toast's
  Close and action, and `tabindex="-1"` on an attached panel, each where the page set none, and on
  the place a link in a panel sends focus to where that place takes no focus of its own. It keeps a
  tabindex the page set. A press on a panel's text now puts focus on the panel, with no ring, so a
  page's own `[tabindex]`, `:focus` and `:focus-within` rules match these, and in Safari these
  buttons become stops for Tab. Escape in a panel or on its button now closes the panel and marks
  the press handled, so a dialog around it stays open on that press, and a piece of the page's own
  in a panel that takes Escape for itself calls `preventDefault` on the press. A panel the page
  closes from its code while nothing has focus, after the visitor's last focus or press was in it,
  now moves focus to its button and scrolls to it, as it did where focus was in the panel. A page
  closes a panel from a press's `click`, since a close from its `pointerdown` comes before the
  browser moves focus for the press.
- **Controls.** However a panel closes, by its button, its Close, Escape, a Done of the page's own
  or `set`, focus goes to its button where focus is in the panel, or where nothing has focus and the
  visitor's last place, the last focus that moved or their last press, was in it, and stays anywhere
  else, so a page that moves focus to what it shows as a panel closes keeps it there, before or
  after the close. A Done that waits on a save, or that the page turns off or draws away, still
  hands focus back. Where focus goes back and the visitor's last press was a link in the panel to a
  place on the same page outside it, one that opens no new tab and downloads nothing, focus goes to
  that place. Safari focuses a pressed button only where it has a tabindex, which is why the kit
  writes them, and a panel the page draws again while it is open takes them as a press in it begins.
  Escape with focus in a panel or on its button closes the innermost such panel and marks the press
  handled, so a dialog around it stays open, unless the page has handled it, it ends typing in a
  script such as Japanese, in Safari too, it is in a dialog or a popover inside the panel, or focus
  is on a search with words in it, on a combobox or a button whose list or menu is open, or on a
  panel's button that is off, where Escape goes on to a panel around the button. Where no button
  takes focus, the first thing after the panel that focus goes to is one the keyboard reaches by
  Tab, so another open panel does not take it. A dialog opened by a press inside an element with a
  tabindex of -1, a panel among them, no longer takes that element for what opened it, so focus goes
  back to the nearest control around the press or to the element whose listener heard it. A toast's
  Close and action carry a tabindex as a panel's do, so a press of either in Safari leaves focus in
  the toast and it goes back as the toast leaves.
- **React.** `Toast` draws its Close and its action with `tabIndex={0}`.
- **Docs.** Record 19 states the panel's rule, the research into React Aria, Radix, Headless UI,
  Ariakit and WebKit behind it, and the options turned down, and record 13 measures the controls
  with it in place, within the 7.5 KB they hold. Record 15 adds the toast's tabindex. The
  reference's corner Close and toast, and the accessibility statement, say what the kit writes and
  why.
- **Tests.** The panel's browser tests run each case of the rule in Chromium and WebKit with real
  presses, Escape as Safari ends typing and on a button that is off among them, and a WebKit test
  holds that a pressed button with no tabindex stays unfocused there, so the tests of Safari's way
  keep testing it. A toast's Close and action pressed by pointer, and its Close tapped in WebKit,
  find focus back where it was, and the tests hold that the kit writes the tabindexes on a panel's
  and a toast's buttons and keeps those a page set. The theme switch, the copy button and the pieces
  are tested in WebKit too, where the switch's choices open by pointer and close on a pick or a tap
  beside them, as in Chromium.

## 0.8.4

A landing page draws its bands, a column of pieces in a grid and a group of sections from
design-kit, a panel a button opens is attached by its button so its corner Close needs no script of
the page's own, an icon-only button draws its icon large enough to read and a tab bar's icons are
stroked no heavier than their labels, an app's frame keeps its sides at no more than 16px at any
text size, and a row's detail wraps pretty. `--dk-app-side` and `--dk-icon-size` are added and no
token is renamed, and the theme script is unchanged, so `themeScriptHash` is the same. The controls'
budget rises from 6.25 KB to 7.5 KB, set again by the size audit's rule.

- **Upgrading.** A page that lines its own content up with an app frame's sides, or with a toast's
  words, by `--dk-space-4` moves to `--dk-app-side`, which matches them at any text size. A page
  that set `--dk-space-4` or its root font size above 16px finds a frame's sides, its dock's, a
  toast's and the band insets on an app's page held at 16px. A button whose face is an icon alone
  adds `dk-button-icon`, or takes `icon` on `Button`, to draw its icon at 1.25rem. Without it the
  icon stays at the button's text size, as before.
- **Tokens.** `--dk-app-side` is how far an app frame's words stand in from its sides, the held
  step, and on a page with an app's frame or a tab bar `--dk-band-left` and `--dk-band-right` step
  in by it, so the skip link and a demo's strip start where the frame's words do. `--dk-icon-size`
  is the size of an icon drawn larger than its text, set by the kit on those icons, 1.25rem in an
  icon-only button and 1.5rem in a tab bar.
- **Sheets.** `dk-band` lines a band the width of the screen up with the column, spaces it by the
  flow, with `--dk-band-room` above and below it, `--dk-space-7` until a page sets it, and holds its
  prose to the measure, and a row and a switch in a band reach past its column by their ring.
  `dk-stack` is the flow with no room of its own, for a column in a grid's cell, its prose held to
  the measure too. `dk-sections` sets sections side by side, each with a page section's heading and
  steps, a section's step from what comes before it, or the flow's step under the heading that
  names it. A content page's sections keep their room under its headings. An app's bar, body, toast
  place and dock pad their sides by `--dk-app-side`, 16px at the default text size as before, and a
  toast stands that far from a page's sides and pads its words by it. `dk-button-icon` draws its
  `dk-icon` at 1.25rem, and an icon-only button's icon and a tab bar's `dk-icon` are stroked by one
  rule, two in twenty four of `--dk-icon-size` and never under 1.5px, so a tab's, 3px before at the
  default text size, is now 2px, no heavier than its label. `dk-row-detail` sets
  `text-wrap-style: pretty`, the style alone, so a row a page keeps from wrapping stays on its line,
  and a browser that cannot wrap pretty drops the rule. The corner Close's rules check their
  container before they look ahead for the Close, so a page with a long list restyles in less time
  in Chromium.
- **Controls.** `attachPanel(button)` opens and closes the panel the button names in
  `aria-controls`, every attached button that names it following, closes it by its corner Close with
  focus back on the button that opened it, and returns a `PanelControl`, whose `set`, a `SetPanel`,
  opens or closes it from the page's own code and whose `detach` lets the button go. The first
  button attached for a panel starts it as its `aria-expanded` says, and a button attached for it
  later, one drawn again among them, marks itself as the panel is and leaves the panel alone. A
  press of a button that is off, with `aria-disabled="true"`, does nothing, as a stepper's off
  button does, and focus never goes back to one as the panel closes. Where no button takes focus, it
  goes to what follows the panel, else to the app frame's body or the page's main content. One
  listener on the page serves every panel and comes off once every button is let go. A button with
  no `aria-controls` is refused, and a Close in later content that reuses a panel's id leaves the
  panel alone.
- **React.** `Button` takes `icon`, which adds `dk-button-icon`, with an action or a toggle.
- **Docs.** The reference shows a landing page in bands drawn from its example, lists
  `--dk-band-room` among the properties a page sets and `--dk-app-side` and `--dk-icon-size` among
  the tokens, shows the star toggle with `dk-button-icon` and says when to add it, says the frame's
  sides are held, and draws its tab bar's icons with `dk-icon`, so they take the kit's stroke. Its
  corner Close attaches its panel with `attachPanel`, and says the page's script that hides a panel
  no button opens moves focus to what comes after it, or to the heading before it where nothing
  follows. The README lists the new pieces, `attachPanel`, `PanelControl` and `SetPanel`. Record 13
  sets the controls' budget and records the sheets' weight against the median piece, record 15 is
  amended for `attachPanel` and record 17 for the bands.
- **Tests.** Browser tests cover the bands, the stack and the group of sections on a wide page, a
  phone and a 320px phone at twice the text size, a row and a switch reaching past a band's column,
  the frame's held sides, an icon-only button's icon and its stroke at both text sizes, a row's
  pretty detail, and the panel by button, Close, keyboard and pointer, with focus, detach, a redrawn
  panel, a reused id, an off button and a button attached later, audited open and closed. The specs
  share their measures of a container's foot, the lines of text, a token's length and a page that
  loads the controls, compare with tokens where a relation is meant, double the text size only once
  the page is drawn, and keep one list of the package's exports, which the README is checked
  against. The token tests read their lists by what they hold rather than by order.

## 0.8.3

A picture of an app's frame ends its body at what it holds, and a panel and every tile hold their
inset on a phone at any text size. `--dk-app-body` is added and no token is renamed, and the theme
script is unchanged, so `themeScriptHash` is the same.

- **Upgrading.** A pictured frame that is as tall as what it holds, with a body that holds less than
  8rem, is drawn shorter, ending at its words, so a page that wants it as tall as before sets
  `--dk-app-body: 8rem` through a class of its own on the frame. A pictured frame the page gives a
  height of its own keeps it. On a phone a panel and a tile, in a panel or on the page, are padded
  no more than 16px at any text size, since the card's inset there is now the held step. A page that
  set `--dk-space-4` or its root font size above 16px, or that wants that inset to grow with the
  text as it did, sets `--dk-card-inset` in a query of its own.
- **Tokens.** `--dk-app-body` is the least height of an app's body, 8rem, a few lines it can scroll,
  and none on an element with `dk-picture` and inside it, since a picture cannot scroll.
  `--dk-card-inset` is `--dk-space-4-held` at 48rem wide or less, 1rem and no more than 16px at any
  text size, where it grew with the text, as a dialog's and an app column's insets already hold. On
  a page wider than 48rem it is `--dk-space-5` as before, and at the default text size nothing
  moves. A panel's corner Close, placed from the card's inset, keeps its ring inside the panel where
  the held inset leaves no room above it at a large text size, and sits a little below the title's
  first line.
- **Sheets.** A frame's body keeps `--dk-app-body`, so a pictured frame's body ends at what it
  holds, where it kept 8rem and left an empty band under a few words, and a pictured frame drawn
  taller than what it holds still gives the room to its body, its bars at its foot. The rule that
  held a tile's inset inside a panel on a phone is gone, since the card's inset now holds it for a
  panel and every tile alike.
- **Docs.** The reference's tokens name `--dk-app-body` and say the card inset is held on a phone,
  its app frame says the body keeps `--dk-app-body`, and its panels say a panel and its tiles hold
  their inset on a phone. Its corner Close says it sits a little below the title's first line where
  a held padding leaves no room above it, and now says, as 0.8.2 already does, that `attachDialog`
  moves focus to the first field or answer after it.
- **Tests.** Browser tests find a pictured frame's body ending one padding below its last child at
  390 and 1280 wide, and a pictured frame drawn taller than what it holds keeping its bars at its
  foot. A new test holds what the kit already drew, a dialog that ends in a list or a paragraph
  standing the same room at its foot as at its top, at 390 and 1280 wide. A browser test draws tiles
  in a plain and a raised panel and on the page at 320 wide and twice the text size, finds no word
  drawn across two lines or cut off, and holds a panel, the first tile in each panel and a tile on
  the page to 16px.

## 0.8.2

A tile in a panel keeps every word whole on a phone at twice the text size, a quiet Close has a
place in the top corner of a dialog and a panel, and a picture of a frame or of a page that ends in
a tab bar is as tall as what it holds. No token is renamed and the theme script is unchanged, so
`themeScriptHash` is the same. The sheets' budget rises from 10.25 KB to 10.75 KB, set again by the
size audit's rule.

- **Upgrading.** A frame or a page that ends in a tab bar pictured with `dk-picture` is drawn as
  tall as what it holds, where it was the screen's height, so a page that set only an edge or
  corners on one and wants it taller sets a least height of its own. A page's own rule for a
  picture's height or its tab bar's place still holds, and can go. A page's own rule that reads
  `--dk-safe-top`, `--dk-safe-right`, `--dk-safe-bottom` or `--dk-safe-left` inside a picture now
  reads zero there.
- **Tokens.** `--dk-safe-top`, `--dk-safe-right`, `--dk-safe-bottom` and `--dk-safe-left` are zero
  on an element with `dk-picture` and inside it, since a picture touches no edge of the visitor's
  screen. `--dk-dialog-inset` is new, how far a dialog's content stands in: `--dk-space-5-held`, and
  `--dk-space-4-held` at 48rem wide or less and in a dialog on a page with an app's frame or a tab
  bar's page. A dialog pads by it, as it did by those steps before, and its corner Close is placed
  from it.
- **Sheets.** A tile inside a panel on a screen 48rem wide or less stands its words in
  `--dk-space-4-held`, 1rem and no more than 16px at any text size, so the panel's padding and its
  own leave its words room on a phone at twice the text size, where they broke inside themselves. A
  panel and a tile on the page keep the card's inset, and at the default text size nothing moves.
  `dk-close` right after a dialog's or a panel's title places a quiet Close in the top corner
  without laying out what else the dialog or panel holds, so an eyebrow stays above the title and a
  button keeps its own width. Where the title comes first the Close is centered on its first line,
  wherever the padding leaves it room, and it never comes nearer the edge than its own ring. What
  comes before the Close keeps free the room it takes, so the title wraps beside it, and the title
  is never shorter than keeps the Close's ring clear of what follows. The Close is the target at
  every width and text size, and a dialog's `dk-close` is a `form method="dialog"`, so it closes the
  dialog with no script. A frame or a page that ends in a tab bar that carries `dk-picture` or sits
  inside an element with it is as tall as what it holds, where it was the screen's height, and its
  tab bar sits at its foot in its place rather than held to the visitor's screen or raised over the
  page, so a page draws a picture of a screen with no rule of its own for its size.
- **Controls.** Where a dialog would open with focus on its corner Close, as when React's
  `autoFocus` writes no attribute, `attachDialog` moves focus to the first field or answer after the
  Close that takes focus, a radio group's checked radio where it has one. It passes over one that
  cannot, such as a disabled answer, and a link or button among the dialog's words, so a long dialog
  opens at its top. Where nothing can, the title takes focus, and a title the page gave no place in
  the order gives back the one it borrows as focus leaves it.
- **Docs.** The reference's tokens name `--dk-dialog-inset`, and its panels say a tile in a panel
  holds its inset on a phone. Its dialog shows a Close in the corner of a dialog and a panel: it
  comes after the title, never takes focus as a dialog opens, one Close to a dialog and none in one
  that must be answered, and a panel's names what it closes. Its app frame and tab bar say a
  pictured frame or page is as tall as what it holds, its bar in its place, and the page draws its
  edge, corners and room. Decision record 13 records the sheets' new budget.
- **Tests.** A browser test draws tiles in a plain and a raised panel on a content page at 320 wide
  and twice the text size, finds no word drawn across two lines or cut off, and holds a lone panel
  and a tile on the page to the card's inset. Browser tests set a Close in the corner of a dialog
  and a panel at 320 and 1280 wide, in Chromium and WebKit and again at twice the text size in
  Chromium, and hold it to the target, clear of the title, which wraps, its ring inside the dialog
  and clear of what follows, an eyebrow above the title and a button at its own width, and at the
  default text size centered on the title's first line. They hold a hidden panel hidden, forced
  colors and the audit in both browsers. A dialog on a page with an app keeps a phone's padding at
  1280 wide. Dialogs open with focus on their first answer, a field before the answers, a group's
  checked radio, or the title where the answer is disabled or there is none, with no `autofocus`
  written, a borrowed place in the order given back, and a Close that closes with no script. A
  browser test draws a pictured frame with its dock and tab row and a pictured page that ends in a
  tab bar on a page with safe areas, on a phone and a wide screen, and holds each to what it holds,
  its tab bar to its foot in its place and none of the room a phone keeps at its edges. The specs
  wait for a piece's entrance through one helper they share, so the app frame's tests read a shown
  toast once it has risen into place and a browser's timing no longer fails them.

## 0.8.1

A page that pictures an app's screen with `dk-picture` no longer draws as an app's page, a tile in
columns keeps its title and picture level with a taller tile beside it, and every tab in a row
stands on a line when the row wraps, in forced colors and on paper too. The reference says how a
page fits more of its tiles in columns on one line, and the package README names what 0.8.0 ships
and the class for a picture. No token is renamed and the theme script is unchanged, so
`themeScriptHash` is the same.

- **Upgrading.** A page that shows a picture of an app's frame, of a page that ends in a tab bar or
  of a shown toast gives `dk-picture` to the picture's wrapper or to the piece itself and makes it
  `inert`, since without the class the page around it still draws as an app's. A row of tabs that
  draws its own rule is a pixel shorter for each line it takes, so a page that lines something up
  with its height checks it. A container that holds a row with `dk-tabs-on-rule` beside something
  that can wrap under it, such as a copy button on a phone, takes the class off the row, draws no
  rule of its own and gives the row the room the rest leaves, so the row's own rule runs under the
  tabs.
- **Tokens.** `--dk-band-left` and `--dk-band-right` on the page, and `--dk-card-inset` on a
  dialog, take an app's values only when the page's own frame or tab bar is live, so a page that
  holds only a picture of one keeps the column's bands and a page's card inset in its dialogs.
- **Sheets.** A frame, a page that ends in a tab bar or a shown toast that carries `dk-picture` or
  sits inside an element with the class, such as a picture of a screen on a content page, is not the
  page's own. The page around it keeps the column's bands for its strip, header, content and footer,
  a dialog keeps a page's card inset and targets, pull to refresh stays on, and the page keeps no
  room at its foot for the pictured toast, which sits in its place as a toast in a frame does. A
  page whose own frame is live draws as it did. A tile in columns starts what it holds at its top,
  where a row centers its lines in its height, so a tile stretched to a taller one on its line keeps
  its title and picture level with that one's and the room it gains falls under its text, with a
  picture or without. A resting tab draws the rule along its foot as an edge, as the chosen tab
  draws its accent line, and a row's tabs stand a pixel lower on the row's rule, so a row too wide
  for its place wraps onto more lines with every tab on a line. On one line a resting tab's edge and
  the row's rule are one, the chosen tab's line lies over the rule as it does on a container's rule,
  and a row that draws its own rule is a pixel shorter for each line it takes.
- **Docs.** The reference's app frame says `dk-picture` goes on a picture's wrapper or on the piece
  itself, made `inert` so the keyboard and a screen reader pass it by, and that a pictured toast
  sits in its place, and the toast and the dialog say a frame or a tab bar of the page's own. The
  reference's tiles in columns say where a short tile's title, picture and extra room go beside a
  tall one, that a lone last tile stays at the start of its line and in the list's order and why the
  kit does not stretch, center or move it, and how a page works out a `--dk-tile-least` for its
  count of tiles, the room to leave under it, and what a lower value asks of the tiles' names. The
  reference's tabs say a row that wraps keeps every tab on a line, and that `dk-tabs-on-rule` suits
  a container whose rule sits right under the row, so a bar where something can wrap under the row
  lets the row draw its own rule. The package README's opening and its exports, and the description
  in `package.json`, name the pieces 0.8.0 ships, and the README says which tokens a page sets on
  `:root`, that a strict `style-src` refuses a style attribute, and that a picture of a screen takes
  `dk-picture`.
- **Tests.** A browser test draws a content page plain and with pictures of a frame, a page that
  ends in a tab bar and a shown toast, the class on a wrapper and on each piece itself, and holds
  the strip, the content, the footer, the dialog and its controls, and the page's foot the same,
  with a live toast too, the pictured toast in its place, and a page with its own frame beside the
  pictures still drawn as an app's. A scope test holds every rule that draws a page as an app's to
  leaving out an element with `dk-picture` and one inside it, on every frame it names. A browser
  test draws a short tile beside a tall one, with pictures and without, and holds their titles and
  pictures level. A browser test wraps a row of tabs at twice the text size and finds a line at the
  foot of each tab on every line, against the page's ground, in both themes and forced colors, and
  the tabs' test holds a resting tab to the rule's line. A test holds every tagged link in the
  package README to the package's version.

## 0.8.0

design-kit's chrome keeps clear of a phone's edges on a page that reaches under them, a panel gains
a raised form with a soft shadow for the one thing to pick up again above a list, a list of link
rows gains a tile form that can flow into columns, a row can hold a picture at its start, an icon
takes one class, a content page is spaced by one class, and a site draws its header with design-kit
classes. A tab row can sit on its container's rule, a text button gains a quiet form for a Close,
which draws the toast's close too, a React field can hold a button beside its control, and a page's
own status line can speak. A panel and a tile share one inset, the paddings that stop growing at a
size read one token each, and the tokens also ship in the Design Tokens Community Group's format,
for a tool that reads it. In forced colors what is chosen shows its words again. The reference's
examples run as written and ask a page for nothing a strict policy refuses. The theme script is
unchanged, so `themeScriptHash` is the same. The sheets' budget rises from 9.25 KB to 10.25 KB, set
again by the size audit's rule, and the controls' stays at 6.25 KB.

- **Upgrading.** The strip, the footer, an explainer and its header, and the skip link start their
  content at `--dk-band-left` and `--dk-band-right`, worked out on the root from `--dk-column` and
  `--dk-space-4`, and an app's frame and a page that ends in a tab bar pad their sides by
  `--dk-app-inset`, worked out there from `--dk-app-column`. A dialog's padding and its gap from the
  screen's edges read `--dk-space-4-held` and `--dk-space-5-held`, a stepper's inline padding reads
  `--dk-field-inline-held`, and a panel's padding reads `--dk-card-inset`, each worked out on the
  root too. So a page that sets `--dk-column`, `--dk-app-column`, `--dk-space-4`, `--dk-space-5` or
  `--dk-field-inline` anywhere but `:root` sets it there to keep its column and those paddings in
  step. A page that already uses a name the kit now declares, each listed under Tokens, for
  something of its own gets the kit's meaning for it. In an app's frame, on a page that ends in a
  tab bar and in a dialog on either, a panel keeps a phone's padding at every width and text size,
  where it padded wider above 48rem. The footer pads its foot past what a phone keeps there unless a
  tab bar in sight follows it, and a page's own rule for the footer's padding still wins. A toast's
  close says Close, where it said Dismiss, and is drawn by `dk-button-quiet` alone, so a toast
  written by hand changes the words out of sight in its close button and gives it that class beside
  `dk-toast-close`, as the reference's markup and the React `Toast` do. `dk-explainer-lead` is held
  to the measure wherever it sits, so a lead with it outside an explainer is no wider than
  `--dk-measure`.

- **Tokens.** `--dk-column-inset` is how far the column stands in from each side of a band the width
  of the page, and `--dk-band-left` and `--dk-band-right` are where a band's content starts: the
  column's inset or what a phone keeps at that side, where that is more, then `--dk-space-4`. A
  page's own full-width band pads its sides with them to line up with the strip. Inside an app's
  frame and a page that ends in a tab bar they leave out the phone's sides, which the column clears
  already, and `--dk-app-inset` is how far an app's column stands in from the screen's sides.
  `--dk-space-4-held` is a panel's padding in an app's frame, a dialog's on a phone and in an app,
  and a dialog's gap from the screen's edges, `--dk-space-4` stopping at 16px, `--dk-space-5-held`
  is a wide dialog's padding, `--dk-space-5` stopping at 24px, and `--dk-field-inline-held` is a
  stepper's inline padding held the same way, so each copy reads one value. `--dk-card-inset` is how
  far a panel's and a tile's words stand in. `--dk-ground` and `--dk-ground-step` carry the ground
  of what holds a piece and the ground a piece steps to on it, set by a dialog, a panel and a raised
  panel and worked out on each, so a piece takes the nearest container's however they nest, and a
  palette a page sets on a container reaches it. `--dk-shadow-resting` is the soft lift of a raised
  panel, deeper in the dark theme. `tokens.resolver.json`, exported beside the sheets, holds the
  tokens in the Design Tokens Community Group format's 2025.10 edition as one resolver document: a
  base set with every token the two themes share, and a theme modifier with each color and shadow in
  a light and a dark context, light by default. A length in `em`, a keyword and a value the browser
  works out as it draws, by `min()`, `max()`, `calc()` or `env()`, stay in `tokens.css` alone. A
  token renamed in the file is a breaking change, as a custom property renamed in the sheet is.

- **Sheets.** On a page that says `viewport-fit=cover`, the strip starts its links below what a
  phone held upright keeps at its top, and the strip, the footer, an explainer and its header start
  their content past what a phone on its side keeps at each side. On a page with an app's frame or a
  tab bar, the skip link starts where the app's column starts its content, past what a phone keeps
  at its side, as the strip's links there do. `dk-panel-raised` sets a panel on `--dk-raised`, with
  a pinned column and a code block inside it on grounds of their own, and casts the resting shadow
  where a page sets no shadow of its own by `--dk-panel-shadow`. `dk-rows-tiles` beside `dk-rows`
  draws each link row as a tile, an edge and large corners apart from the next by a gap, on the
  ground a page sets by `--dk-tile-ground` or, where it sets none, the ground its container steps
  to, `--dk-ground-step`: the page's in a plain panel and the card's in a raised panel or on the
  page. A tile casts no shadow unless a page sets one by `--dk-tile-shadow`, so the raised panel
  above a list stays the one thing lifted. A tile keeps the row's sign and its press, draws its
  focus ring outside it, and stops short of the edge by its ring when the keyboard brings it into
  view, so a tile's ground holds its words and sign alone. It is at least the larger target tall,
  sets its title at the lead size, or the body size in an explainer, starts its words on a raised
  panel's line at every width, and an empty list of tiles is not drawn. `dk-rows-columns` beside
  `dk-rows-tiles` flows the tiles into as many columns as fit, each at least `--dk-tile-least` wide,
  15rem unless the page sets it, falling to one column on a phone, the tiles on one line ending
  together, with each title at the body size and a picture across the tile's top. `dk-row-picture`
  as a row's first child sits at its start in a column of its own, `--dk-target` square or the size
  a page sets by `--dk-row-picture-size` up to a quarter of the screen's width, so every title in a
  list starts on one line. `dk-icon` draws an inline svg one em square, stroked in the text's color
  at `max(1.5px, 0.125em)` that does not scale with the drawing, with round caps and joins and no
  fill, a path drawn in fill with no outline, and a tab bar's icons at their own size with the
  stroke that size takes. `dk-page` on a content page's main content spaces what it holds by the
  flow and its sections `--dk-space-7` apart with no rule between them, leaves `--dk-space-6` above
  its title under the header's rule, as an explainer does, sets its `h1` at the display size and a
  section's `h2` at the title size, starts its text at the strip's inset by the band insets, and
  holds its prose to the measure. `dk-lead` is the lead under a name of its own, held to the
  measure, with `dk-explainer-lead` the same rule, and a content page's lead stands the short step
  under its title. `dk-button-quiet` beside `dk-button-text` draws a quiet button for a Close, muted
  with no underline and in the text color under a pointer and while held, as wide as a button is
  tall, open or off alike, and in `ButtonText` in forced colors, underlined under a pointer and
  while held. `dk-site-header` draws a site's header under the strip, at the strip's inset and over
  a rule, with a `dk-site-brand` link holding a `dk-site-mark` and the site's name and its pages as
  pills, the brand and each page the target tall and the pages wrapping under the brand on a phone.
  The brand underlines under a pointer and a press. `dk-tabs-on-rule` beside `dk-tabs` lays a tab
  row on the rule of the container at whose foot it sits, drawing no rule of its own and standing a
  pixel lower, so the chosen tab's line lies over the container's rule, and keeping to the foot of a
  bar that centers what it holds. A resting pill and tab take the text color under a press, and
  underline under a press and a pointer in forced colors. A link in the strip or the footer marked
  current by any value of `aria-current` but false or empty, such as `true` on a page beneath the
  one it names, stands in the text color at the heading's weight, as one marked `page` does, and an
  empty value marks nothing anywhere in the kit. In forced colors what is chosen keeps the
  selection's colors, drawn by one rule after every piece's own: a toggle that is on, a button whose
  panel is open, a pressed cell, the theme switch's chosen word, the current pill, the chosen tab
  and the current place in a tab bar, with an edge and a ring in system colors and no shadow, so a
  browser that paints a backplate behind their words no longer draws the words unseen.

- **Controls.** `attachStatus` makes a page's own status line speak, for a screen that says a change
  without moving focus, and returns the function that says a message on it, so the same words said
  twice are heard twice, and each message leaves two seconds later. It speaks through the same
  function as the copy button and the stepper, so a line handed to a copy button too keeps one timer
  and a later message replaces an earlier one. A line attached again returns the function it
  returned first, as decision 0013 has every attach function do.

- **React.** `InputField` and `SelectField` take an `action`, drawn after the control in a
  `dk-field-action` row, so a page draws a field with a button, such as a search and the button that
  runs it, with its label, hint and error wired as always. A field with no action draws as it did.
  `StatusLine` draws a status line out of sight, in the page from the start, and `CopyStatus` is the
  same component under its first name. `Button` takes `quiet` beside `text`, and with no children
  draws a × hidden from a screen reader beside Close out of sight. TypeScript refuses `quiet` with
  `off`, since a Close always closes.

- **Docs.** The reference lists every property a page sets in a table of its own, each with its
  default and, for a ground, the contrast what sits on it must hold, and `--dk-focus` moves there
  from the token table. It says a tile's ground holds the title and the muted detail at 4.5 to 1,
  and the muted sign at 3 to 1, in both themes, and sets a tile's ground by a class, never a style
  attribute, which a strict `style-src` refuses. Decision 0016 records why a page changes how a
  piece draws only through those properties. The reference shows a site's header and names its nav
  Site, a row with a picture and tiles in columns, an icon's markup, its attributes and its words,
  with a warning against an svg `title`, and a content page and its lead, and names a content page
  among what spaces by the flow. Decision 0017 says why a content page is a container of its own and
  that it leaves `--dk-space-6` above its title. The reference says a link in running text keeps the
  browser's underline, since the accent stands too close to the text to mark it by color alone and a
  footer's link takes the footer's muted color, that a text button puts it back, and that each other
  piece that is a link takes it off in its own class. The status line's example finds its line with
  `querySelector('.screen-status')`, as the other examples do, where the old line, TypeScript in a
  JavaScript example, found nothing and never spoke. Decision 0015 is amended for `attachStatus`.
  The reference says what the tokens file holds and which tokens it leaves to the sheet, the package
  README lists it with the other exports, and decision 0018 says the file is written by hand, held
  to the sheet by a test, and that renaming or dropping a token in it or moving it to a later
  edition is a breaking change.

- **Tests.** Browser tests hold each new piece and each change above as drawn, in both themes, in
  forced colors, on a phone where nothing hovers, at 320 wide, at twice the text size and under the
  wider text spacing, and in Firefox or WebKit too where that engine draws a piece its own way, an
  icon in both and the rows and tiles in WebKit. Each reads what it names as drawn, so it fails when
  that is gone, and CI fails a test that passes only on its retry. A test holds
  `tokens.resolver.json` to `tokens.css`, and the smoke test loads it from the packed package. Scope
  tests hold the table of properties a page sets to what the sheets read and fail when the reference
  or the README asks for a style attribute. The package record gzips the sheets together, in the
  order a page loads them, as the budget's test does, where it summed each sheet gzipped on its own
  and printed more than the budget measured.

## 0.7.0

A toast keeps its action and close button together, and a table's frame shows where it scrolls
further, on a phone above all, where a scroll bar is hidden. The theme script is unchanged, so
`themeScriptHash` is the same. The sheets' budget rises from 9 KB to 9.25 KB, set again by the size
audit's rule, and the controls' stays at 6.25 KB.

- **Upgrading.** A toast's action and close button sit in a `dk-toast-buttons` group, which the
  React `Toast` draws. A page that writes the toast's markup by hand wraps the two buttons, in
  place inside the toast, in a `div class="dk-toast-buttons"` to keep them together at the toast's
  end wherever they wrap. A toast without the group keeps the layout it had, which puts its buttons
  together on the row under the message only on a screen under 20rem wide. A table's frame now
  draws its shade as its background, so a page that sets `background` on `.dk-table-scroll` keeps
  its own and shows no shade, and one that sets an image there also sets `animation: none` on the
  frame, since the shade's animation sizes the frame's images.
- **Sheets.** `.dk-toast-buttons` keeps the action and the close button together, beside the
  message where both fit and on the row under it, at the toast's end, where they do not, whatever
  the toast's width or the action's length, until even the two do not fit beside each other and
  each takes the end of a row of its own. A toast with the group pads its end as its start. A
  table's frame, in an app or on any page, shows a shade at each edge it scrolls toward and none at
  an end in view, grown by an animation tied to the frame's own scroll, on any ground and either
  way a table reads. A browser that cannot tie an animation to a scroll, forced colors and paper
  show none.
- **React.** `Toast` draws its two buttons in the group.
- **Tests.** Browser tests hold a toast's buttons together in a narrow frame and with a long
  action, and read a table frame's shade at each edge as it scrolls. A table's frame is now tested
  in Firefox too.

## 0.6.0

Every piece the design-kit review found is fixed or finished as a drop-in, so a page places
design-kit's pieces and writes no CSS of its own to make them align, fit or work, at every width and
text size and with a screen reader. The theme script is unchanged, so `themeScriptHash` is the same.
The controls' budget rises from 5 KB to 6.25 KB, set from a size audit and measured as a bundler
sends every function, with the theme script held to 1 KB of its own, and the sheets' stays at 9 KB.

- **Upgrading.** A page can no longer show a kit piece it marks `hidden`, or anything marked hidden
  inside one, through CSS of its own, since one rule now hides it with `!important`, so a page that
  drew a hidden kit piece takes the attribute away instead. A shown toast is drawn from its
  `data-shown` attribute, and the `dk-toast-shown` class is still set beside it, so markup that
  marks a toast shown by the class alone sets the attribute instead. A picked cell in a button grid
  is filled in the text color rather than the accent. In an app's frame, on a page that ends in a
  tab bar and in a dialog on either, buttons, fields, choices, the theme switch, pill links and tabs
  are the target tall at every width, not only at 48rem or less, and so are a toast's buttons. An
  explainer, an app's body, a panel and a dialog now set the step above each piece after the first,
  so a page that spaced them with a gap of its own drops it. A page that already used
  `--dk-flow-step`, `--dk-dialog-width`, `--dk-indicator-width`, `--dk-button-grid-least`,
  `.dk-actions`, `.dk-field-action` or `.dk-code-head` gets the kit's meaning for it.
- **Tokens.** `--dk-indicator-width` is the line under a chosen tab and over a tab bar's current
  place, `--dk-dialog-width` the widest a dialog grows, `--dk-button-grid-least` the least width of
  a grid's cell, and `--dk-flow-step` the step between pieces in what holds a column of them, set
  on the pieces an explainer, a panel, an app's body and a dialog hold.
- **Sheets.** `.dk-actions` lays out a row of buttons, `.dk-field-action` a field's control with a
  button beside it, and `.dk-code-head` a code block's title with its copy button. A container's
  step between pieces sits near the end of the components sheet, so no piece's own margin cancels
  it, and an app's body, a dialog and a panel now space what they hold, and a plain form spaces its
  fields. An app's frame keeps the body a few lines tall and lets the page scroll whole where the
  rows around it come to more than the screen, a toast floats over the body's foot and never moves
  the dock, and the room it keeps follows the toast's own height. A stepper's value shows every
  figure under the wider spacing a reader may set and the stepper fits a phone at twice the text
  size, level with its buttons and with a field beside it. A pinned column scrolls with its table
  under 17.5rem wide, and takes a dialog's ground inside one. A table's frame keeps a target's room
  at its end, so a link the keyboard reaches is brought into view. A row's words, the theme switch's
  name and an eyebrow over its heading sit on the column, a dialog pads as a panel does on a phone
  and its stacked actions fill their row, and the toast's close button is muted until pointed at.
  The tab bar's current place stands on the highlight in forced colors, the explainer's link back is
  the target tall, and a tap on a button acts at once.
- **Controls.** `attachTable` brings what the keyboard reaches in a table's frame fully into view,
  clear of a pinned column. Every attach function attaches an element once, options given again
  replace the last and none leaves them, and a part a control cannot work without throws an error
  that names it, as decision record 13 sets out, so a dialog attached to stay keeps staying and a
  copy button attached again copies from its new source. Focus goes back where a page says after
  a dialog and a toast, `chooseTheme` keeps a choice true with no switch on the page, the theme
  switch stays open through a swipe, a stepper keeps its own error through a React page's
  re-render, and a toast is measured as it shows and while it stays.
- **React.** `StepperField`'s own error asks for a whole number between its limits, or names its
  step where that is not 1, so a value between steps is told what is wrong with it.
- **Records, docs and tests.** The package record measures what each piece of the sheets and each
  function of the controls costs a page, and the stepper, controls and pieces specs run in Firefox
  as well. Decision record 13 records the size audit, and records 2, 5 and 6 the selector rule's
  pseudo-elements. The reference's dialog example gives the button its script opens the dialog
  from, and the reference and the 0.5.0 entry name `Button`'s `tall`.

## 0.5.0

design-kit carries a phone app: a frame of a bar, a body that scrolls and a dock, clear of a phone's
safe areas, with a tab bar, a toast that can carry Undo, a grid of buttons, a list of ruled rows, a
table that pins its first column, a stepper for a small whole number, and a dialog with a sheet
form. It adds a larger target, a numeral size, a medium duration, the safe areas and the order
things stack in as tokens, a tall button, and a shadow and a press a page can give any button. No
token or class is renamed, and the theme script is unchanged, so `themeScriptHash` is the same. The
sheets' budget rises to 9 KB and the controls' to 5 KB, to hold the app's pieces beside the rest.

- **Upgrading.** Nothing is renamed and no token's value moves, so a page that draws only what 0.4.0
  drew changes nothing to take 0.5.0, but for these. The theme switch's open list now sits at
  `--dk-stack-raised`, which is 2, where it sat at 1, so a page that stacks something of its own
  beside it checks the order. The skip link's top and side now add `--dk-safe-top` and
  `--dk-safe-left`, which are nothing unless the viewport meta says `viewport-fit=cover`, and its
  stacking reads `--dk-stack-skip`, still 10. A button now reads `--dk-button-shadow` at rest and
  `--dk-button-press` while held, and a pressed toggle or a button whose panel is open rests at the
  press, so a page that gave buttons a shadow of its own in a layer below the kit's sets it through
  those two instead. A page that already used a name the kit now takes, a `.dk-app`, `.dk-toast` or
  `.dk-row` class or a `--dk-safe-`, `--dk-stack-` or `--dk-app-` property among them, gets the
  kit's meaning for it.
- **Tokens.** `--dk-target-large`, 3.5rem, is a target pressed at arm's length, and
  `--dk-text-numeral`, 3.5rem, a number read from across a table. `--dk-duration-medium`, 250ms, is
  a surface arriving. `--dk-safe-top`, `--dk-safe-right`, `--dk-safe-bottom` and `--dk-safe-left`
  are what a phone keeps at each edge, nothing unless the viewport meta says `viewport-fit=cover`.
  `--dk-stack-pinned`, `--dk-stack-raised`, `--dk-stack-bar`, `--dk-stack-toast` and
  `--dk-stack-skip` name the order things sit over one another, and `--dk-app-column` and
  `--dk-app-bar` the width of an app's frame and the height of its bar. A page sets
  `--dk-button-shadow` and `--dk-button-press` for a button with an edge under it, and
  `--dk-button-grid-columns`, `--dk-stepper-digits`, `--dk-table-ground` and
  `--dk-table-pinned-size` for the pieces below.
- **Sheets.** `.dk-button-tall` takes the larger target. `.dk-app` is a frame as tall as the screen
  with `.dk-app-bar`, its heading `.dk-app-title`, `.dk-app-body`, `.dk-app-toast`, `.dk-app-dock`
  and `.dk-app-tabs`, only the body scrolling and the page scrolling whole on a screen too short for
  both. `.dk-tabbar` is a phone's places as links at its bottom, and `.dk-tabbar-page` a page that
  ends in one. `.dk-toast` says what just happened over the page or above the frame's dock.
  `.dk-button-grid` lays out toggles or keys in the columns a page asks for and fewer where a cell
  would be under the target. `.dk-rows` is a list of ruled rows, each a link or holding a button.
  `.dk-table-pinned` keeps a table's first column in view as the rest scrolls. `.dk-stepper` is a
  number field between a lower and a raise button, and `.dk-stepper-inline` puts its label on its
  left. `.dk-dialog` and `.dk-dialog-sheet` style the native dialog, centered or at the bottom edge,
  with `.dk-dialog-title` and `.dk-dialog-actions` for its heading and its row of buttons.
  `.dk-button-grid-tall`, `.dk-rows-tall` and `.dk-stepper-tall` take the larger target. The
  reference gives each piece's parts, the toast's `.dk-toast-message`, `.dk-toast-status`,
  `.dk-toast-action` and `.dk-toast-close` and a row's `.dk-row-title`, `.dk-row-detail`,
  `.dk-row-figure` and `.dk-row-sign` among them. On paper a tab bar and a toast do not print, and
  an app's frame, or a page that ends in a tab bar, prints as long as what it holds.
- **Controls.** `attachToast` returns a `ShowToast`, which shows a message with one `ToastAction` or
  none, says it on the toast's status line with the action's name, and returns what dismisses that
  message. A toast with an action stays until it is dismissed or replaced, and one without leaves
  after five seconds unless it is pointed at or has focus. `attachDialog` takes `DialogOptions`,
  `stay` for a dialog that must be answered and `returnTo` for where focus goes once its opener is
  gone, and returns an `OpenDialog`, which takes a `DialogOpener` and opens the dialog as a modal,
  closing it on a tap on the scrim and returning focus to what opened it. `attachStepper` makes a
  stepper's buttons step the value, said on its status line, and shows its error for a value outside
  the limits. Decision record 15 says why the toast's and the dialog's functions return what shows
  or opens them rather than what takes them away. In Chrome before 134 a dialog attached to stay
  closes on a second Escape or Back, and in Firefox 120, without `:has()`, a page that scrolls whole
  keeps no room for a tab bar or a shown toast, as ACCESSIBILITY.md lists.
- **React.** `Button` takes `tall`, which adds `dk-button-tall`. `Toast` draws a toast's markup, and
  `StepperField` a stepper in the kit's field, with `tall`, `inline`, a `subject` that names its
  buttons and a `rangeError` among its props, and the types `ToastProps` and `StepperFieldProps`.

## 0.4.0

design-kit adds tabs, a choice field, a textarea field, a large button and a text button, an
eyebrow, a warning tone and two spacing steps, draws selected text on the accent, collapses the
theme switch to one button in a demo's strip on a screen narrower than 20rem, and paints the
browser's bar from the theme script. No token is renamed, though `--dk-field-inline` and
`--dk-shadow-raised` changed their values. The theme script's text changed, so `themeScriptHash`
changed too. This changelog no longer ships in the package: it lives on GitHub, linked from the
package README, and each release carries its entry as the notes.

- **Upgrading.** A page that copies `themeScriptHash` into its policy rather than reading it from
  the package takes the new hash. A page that wants the browser's bar to follow the theme names two
  `theme-color` metas before the script, each with `content` and a `media` of exactly
  `(prefers-color-scheme: light)` or `(prefers-color-scheme: dark)`. `PortfolioStrip`'s types refuse
  `tools` without `toolsLabel`, and a page that passes them without a name draws their section
  unnamed and so no landmark, so such a page names them. A switch, and a strip waiting for its
  switches, now draw a line inside `noscript` unless a page empties `noscript` or `toolsNoscript`,
  so a test that counts their children allows for it. The theme switch's markup changed: the group's
  role, name and note moved from `.dk-theme-switch` onto a `.dk-theme-switch-choices` div around the
  radios, and a `.dk-theme-switch-button` sits between the name and the choices, so a page that
  writes the switch by hand adds both as the reference gives them, while a page that draws it with
  `ThemeSwitch` or finds the group by its role changes nothing, and the new `ref` holds the switch
  itself. In a demo's strip the kit no longer keeps the switch on one row by itself, so a page that
  set a scroll allowance on the strip's section for it can drop that rule. `--dk-field-inline` moved
  from 0.5rem to 0.75rem, the step a button is padded by, so a page that lined something up to a
  field's padding checks it. `--dk-shadow-raised` is deeper on a dark page, in one `light-dark()`,
  so a page that copied its value as one color writes the light value as a fallback and the pair
  where `light-dark()` is supported. Under reduced motion the kit keeps a page's delays and cuts
  only the motion, so a page that staggers entrances by delay zeroes its own delays under the same
  query if it wants them together. A holder a page added to hide a waiting live callout can go, and
  a page with a selection rule of its own can drop it.
- **Theme script.** Where the page names a `theme-color` meta for each scheme before the script, it
  points both at the ground of the theme it draws, on the first paint and on every change of the
  root's theme, so the browser's bar follows the theme too.
- **Controls.** `attachThemeSwitch` wires the switch's new button. In a demo's strip on a screen
  narrower than 20rem, a media query in rem that follows the browser's text size, the sheet shows
  the switch as its name and one button naming the choice, which opens the three radios under itself
  one to a row at a thumb's target, with focus on the chosen one so the arrow keys move the choice
  without closing them. A pick by pointer and Escape close them with focus back on the button, and a
  press elsewhere or focus leaving the switch closes them where they are. At 20rem and wider, and
  outside a strip, the switch is the row it was.
- **React.** `ChoiceField` draws radios or checkboxes in a fieldset with its legend, hint and error
  wired as the other fields are, each control described by the error while one shows, with the type
  `Choice` for each choice. `TextareaField` draws a textarea as tall as its rows, three unless
  given. `Callout` takes `tone="warning"`, read as "Warning: " before its message. `Button` takes
  `large` and `text`, and refuses `text` with `accent`, a toggle or `large`. `ThemeSwitch`,
  `CopyButton` and `CopyStatus` take `ref` and `className`. `ThemeSwitch` draws a line inside
  `noscript` after the switch, and `PortfolioStrip` one in the room `toolsWaiting` keeps, each for a
  visitor without script, worded by `noscript` and `toolsNoscript` or turned off, and a blank
  `toolsLabel` draws no landmark. Every component has a props type named after it, `SkipLinkProps`,
  `PortfolioStripProps`, `DemoFooterProps`, `ThemeSwitchProps`, `CopyButtonProps` and
  `CopyStatusProps` among them.
- **Tokens.** `--dk-warning` and `--dk-warning-bg` are new, for a callout about something that needs
  care. `--dk-space-7` and `--dk-space-8` are new, for the space between a page's own sections, and
  `--dk-tracking-caps` is the tracking of a label in caps. A test holds `--dk-raised`, which is
  unchanged, lighter than the surface in the dark theme and no darker than the page in the light
  one.
- **Sheets.** `.dk-tabs` and `.dk-tab` draw a row of muted words with the chosen one, marked by
  `aria-selected`, `aria-current` or `aria-pressed`, in the page's text over an accent line, the
  page owning the roles and keys. `.dk-choice-field`, `.dk-choices`, `.dk-choices-row`, `.dk-choice`
  and `.dk-choice-hint` draw the choice field, and the theme switch's choice is the same label under
  its own class, drawn as it was. `.dk-textarea` joins the field's rules and resizes in height
  alone. `.dk-button-large` draws a button at the target with wider padding and the body text, and
  `.dk-button-text` draws one as a link, which keeps its link look when its panel is open.
  `.dk-eyebrow` draws a caps label in the muted text at the caption size. `.dk-callout-warning`
  draws the warning tone. The base draws selected text on the accent in the text the accent carries,
  with the pair swapped on the accent button. The skip link takes an edge, so forced colors draw it.
  An empty live callout waits a pixel out of the flow. The focus ring stays on a control a roving
  widget gives a tabindex of -1. On paper a callout and a code block keep an edge, a code block and
  a scrolling table show whole, and the controls that do nothing there do not print. The reference's
  layers section shows what a page with a reset in a layer writes.
- **Package.** `CHANGELOG.md` is no longer in the package, and the record of the package's size that
  the release takes shows each sheet gzipped without its comments, with a test holding the three
  together to a budget.

## 0.3.1

Outside a demo's strip, the theme switch's choices wrap where its column is too narrow for one row,
rather than scroll out of sight. No token is renamed and the theme script is unchanged, so
`themeScriptHash` is the same.

- **Upgrading.** A theme switch outside a demo's strip can now take more than one row, so a page
  that holds it in a box of fixed height, or keeps one row of room for it, checks it at a large text
  size on a phone. A page that sets `flex-wrap` on such a switch itself, so every choice stays in
  sight, can drop that rule. In a demo's strip the kit still keeps the switch on one row, so a rule
  a page sets there still does what it did.
- **Sheets.** The switch keeps one row wherever it fits, and wraps its name and choices onto as many
  rows as they need where it does not, as at a large text size on a phone. Its rows are spaced as
  its choices are, where 0.3.0 set no gap between rows. Only a word wider than the column on its own
  still scrolls. In a demo's strip, which keeps one row of room for switches on their way, the
  switch keeps one row and scrolls as before, so nothing below the strip moves as it comes.

## 0.3.0

design-kit ships a theme switch, a copy button, a pill and a focus color of its own, and the theme
script draws the saved theme on a page restored by Back. No token is renamed. The theme script's
text changed, so `themeScriptHash` changed too.

- **Upgrading.** A page that copies `themeScriptHash` into its policy rather than reading it from
  the package takes the new hash. A page that sets `color-scheme` outside a layer, on its root or
  its own elements, sets it back to `light` in print, as the kit now prints light, and a page that
  sets its own colors for each theme rather than in `light-dark()` sets the light ones for print
  too.
- **Theme script.** It sets the theme again when the browser restores a page from its back and
  forward cache, where a page hears no storage event, so a choice made on another page reaches a
  page reached by Back. `THEME_CHOICES` and the type `ThemeChoice` are new in `./theme`, the values
  a theme switch saves.
- **Controls.** `@jasonsdevspace/design-kit/controls` is new, with `attachThemeSwitch`,
  `attachCopyButton` and `chooseTheme`, which make the theme switch and the copy button work on the
  markup a page draws. Nothing runs when it is imported, and it sets no style, so a page's policy
  can refuse every style it did not serve.
- **React.** `ThemeSwitch` and `CopyButton` draw that markup, hidden until a page attaches it, and
  `CopyStatus` draws the status line a copy button speaks on.
- **Tokens.** `--dk-focus` is new and unset, so the focus ring and a button's hover edge stay in the
  accent until a page sets it, and are held to 3 to 1 against what they sit on. Print draws the
  light values whatever the theme, since paper is light and the browser drops backgrounds.
- **Sheets.** `.dk-pill` draws a chip, with a faint edge and no states, and `a.dk-pill` in a
  `.dk-pills` list draws a link among others, the one marked `aria-current` on the highlight at the
  heading's weight. The theme switch's chosen word draws as a pressed button does, on the highlight
  with an edge twice as thick in the accent, and a copy button's words share one cell so it keeps
  its width. A `.dk-theme-switch` or `.dk-copy` with `hidden` stays hidden until a page attaches it,
  so a page that writes either by hand writes it with `hidden`. The reference gives the markup and
  the classes of each.

## 0.2.1

The footer's text is now whole sentences, and names the license for the demo's source alone. No
token is renamed and the theme script is unchanged, so `themeScriptHash` is the same.

- **Upgrading.** A page that writes the footer by hand changes its words to "… is a portfolio
  project by Jason Poteet, who has more work on GitHub. How it works is explained in plain words.
  The source is on GitHub under the MIT license.", with the link to more work now second. A demo's
  own sentences now follow one about the source, so one that says "it" for the demo may need to name
  it.
- **Page chrome.** `DemoFooter` reads as whole sentences, where it read "How it works, in plain
  words." and "The source and more work are on GitHub, under the MIT license.", which put the
  author's other work under the demo's license. Every link keeps its words.

## 0.2.0

The footer takes a line of a demo's own beside its sentence, and the scale names a pill radius. No
token is renamed and the theme script is unchanged, so `themeScriptHash` is the same.

- **Upgrading.** The footer is now a row that wraps. A footer drawn by `DemoFooter`, or written by
  hand as its one sentence, draws as it did. Anything else a page writes after the sentence stacks
  under it with a small gap above, held to the measure. Check a footer written by hand with more
  than its sentence, or one the page styles itself, at a phone's width and a wide one.
- **Page chrome.** `DemoFooter` takes an `aside`, such as the version and commit a page was built
  from, drawn as a second paragraph, `.dk-footer-aside`, at the end of the sentence's row on a wide
  screen and under it on a phone or wherever the row has no room. A page without React writes
  `<p class="dk-footer-aside">` after the sentence's paragraph. A long unbroken name in either
  paragraph still wraps on a phone.
- **Tokens.** `--dk-radius-pill` is new, at 999px, and gives a tab or a tag round ends at any text
  size.

## 0.1.2

The README is cut to what someone on npm needs first, and the full reference moves to
`REFERENCE.md`. Nothing a page installs changed in its code or types, and the styles change in one
comment only.

- **Docs.** The README keeps setup, every export, short React examples, the theme and browser
  support, and links the site page and the section of `REFERENCE.md` behind each part. The reference
  holds the token table, each component's markup and props, and the theme contract in full. The
  README links it at this version's tag, so it matches what a page installs.

## 0.1.1

The README is reorganized for someone installing the package from npm. Nothing in the code, the
styles or the types changed.

- **Docs.** The README opens with a picture of the controls in both themes and a link to the live
  site. Setup shows the browser floor in a Vite config and points a page that uses Lightning CSS to
  the step it adds. The exports, tokens and props are tables, and the theme contract shows how a
  Content Security Policy names the script by `themeScriptHash`.

## 0.1.0

design-kit's first stable version, with the code, styles and types of `0.1.0-next.6`, so a page on
that prerelease changes nothing.

- **Tokens.** The scale and the color roles, every name under the `--dk-` prefix, each color holding
  its light and its dark value in one `light-dark()`.
- **Sheets.** `tokens.css`, `base.css` and `components.css`, every rule in the kit's own cascade
  layers, so a page's own styles win over the kit's.
- **Theme script.** `@jasonsdevspace/design-kit/theme` gives the script that sets the theme a
  visitor saved before the page paints, the one every demo on jasonsdevspace.com shares.
- **React.** `@jasonsdevspace/design-kit/react` gives the page chrome, the skip link, the strip and
  the footer, and the buttons, fields and callouts, with React `^19.3.0` as an optional peer.
- **Explainer pages.** The layout, steps, panels, tables and code blocks of the page that says how a
  demo works, written as markup the sheets style.
- **Vite.** `@jasonsdevspace/design-kit/vite` gives `themeScriptPlugin()`, `themeScriptHash`,
  `browserFloor()` and `lightningcssFloor()`, with Vite 8 or later as an optional peer.

## 0.1.0-next.6

design-kit's Vite entry hands its browser floor to a page's build.

- **Vite.** `@jasonsdevspace/design-kit/vite` exports `browserFloor()` for `build.target` and
  `lightningcssFloor()` for `css.lightningcss.targets`. Both give the kit's floor of Chrome and Edge
  123, Firefox 120 and Safari 17.5. A page that uses them keeps each `light-dark()` as written and
  follows the kit when it raises the floor, where a floor written out by hand goes stale without any
  error. Each call returns a new value, so a page can change its copy.

## 0.1.0-next.5

The strip's first link is the author's name and leads to the portfolio. A demo can name its
switches' width, so the strip wraps the same before they arrive as after, and on a wide screen the
switches keep to the strip's right edge.

- **Upgrading.** A page that writes the strip by hand changes its first link's words to "Jason
  Poteet" and its address to `PORTFOLIO_URL` itself.
- **Page chrome.** The strip's first link reads "Jason Poteet" and leads to the portfolio's home
  page, `PORTFOLIO_URL`, rather than "More work by Jason Poteet" and the list of work, so it matches
  the footer's "Jason Poteet" link. `PORTFOLIO_WORK_URL` is still exported. On a wide screen the
  switches keep to the strip's right edge, on the links' row or on a row of their own, and where
  they wrap within their section its last row sits at the right too. On a phone they still start at
  the left. A page that writes the strip by hand gets this from the sheet.
- **Tokens.** `--dk-strip-tools` is new and sets the width of a demo's switches in the strip, in the
  strip's text size, such as `:root { --dk-strip-tools: 20em; }`. It defaults to `auto`, so a demo
  that leaves it alone sees no change. A demo whose switches load after the page sets it at least as
  wide as they are, so the strip wraps the same before they arrive as after. On a phone the switches
  keep a full-width row of their own.

## 0.1.0-next.4

Every optional prop takes `undefined`, `Callout` takes a `<div>`'s props and a `ref`, and the
footer's sentence holds to the measure.

- **Upgrading.** A page that writes the strip by hand changes its first link's words to "More work
  by Jason Poteet" itself.
- **Page chrome.** The strip's first link reads "More work by Jason Poteet", where it read "A demo
  by Jason Poteet", which fits a demo and the kit's own site alike and says where the link goes. The
  footer's sentence holds to the measure, while its rule still runs the page's width.
- **Types.** Every optional prop of every component takes `undefined`, as if it were left out, so a
  wrapper that passes on a prop it may not have been given compiles under
  `exactOptionalPropertyTypes`. Only the types widen, so nothing that compiled before breaks.
- **Callouts.** `Callout` takes the props of a `<div>`, among them an `id`, a class after the kit's,
  and a `ref` to the callout drawn, so a page can link to an error summary, focus it after a form
  fails, or lay it out. It still refuses `style`, `role`, `title`, inner HTML and the live
  attributes, and takes its role from `live` alone. Its props are exported as `CalloutProps`. An
  unknown tone or heading level, which plain JavaScript can pass, falls back to the info tone and a
  paragraph. A callout is now padded 0.75rem by 1rem, from 0.5rem by 0.75rem, to match steps and
  code blocks.
- **React.** Every component treats an empty string, or a list or fragment holding only `false`,
  `null` or empty strings, as an empty slot. The strip's switches and the footer's additions now
  pass over an empty string too. A field's hint and error, and a callout's title, message and
  actions, used to draw an empty paragraph for such a list or fragment, and a hint or error was also
  listed in `aria-describedby`.
- **Base.** `base.css` shows a pointer on a disclosure's summary and on a checkbox or a radio with
  the label that holds it, and the arrow on one that is unavailable. The label's pointer reads
  `:has()`, so in Firefox 120 only the box or the dot shows it.
- **Fields.** In forced colors, where an invalid control's red edge is gone, it gains a dashed line
  around its edge in the system's text color, `CanvasText`, which moves nothing as the error comes
  and goes. With focus, the ring takes its place.
- **Explainer pages.** Code in a table cell within its frame stays on one line, so a token's name
  never breaks after `--dk-`, and a long expression scrolls the frame as a wide table does.
- **Docs.** The README shows the strip's switch as a kit button and an unavailable button with the
  text that says why, says why a field uses `disabled` where a button stays in the tab order, and
  says the strip's and the footer's link props take only URLs the demo's author writes.

## 0.1.0-next.3

The page chrome holds still and shows where a reader is, the controls a page moves focus to take a
`ref`, and an empty live callout draws nothing. The strip keeps room for a demo's switches before
they arrive, the footer marks the current page as the strip does, the link to the current page
stands out by more than its color, and the skip link stays hidden wherever it sits.

- **Page chrome.** `PortfolioStrip` takes `toolsWaiting`, which keeps room for one row of the kit's
  controls while a demo's switches are on their way, so nothing below the strip moves when they
  arrive. The section that holds the room is left unnamed, so it is no landmark until the switches
  fill it. A page without React writes `.dk-strip-room` in the unnamed section, and names the
  section when it fills it.
- **Page chrome.** `DemoFooter` takes `current`, as `PortfolioStrip` does, and set to `about` marks
  the link to how it works as the current page, for the footer on a demo's explainer. In the strip
  or the footer, the link marked as the current page stands in the page's text at the heading's
  weight, so a sighted reader sees that "How it works" leads where they already are. It keeps its
  underline, and the weight holds in forced colors, where the color does not.
- **Page chrome.** The skip link waits in its own place as the visually hidden class does, one pixel
  clipped to nothing, rather than 10rem above it, so one inside a positioned box lower on the page
  no longer shows over what is above the box or takes its clicks. It shows where it did when a
  keyboard focuses it.
- **Buttons.** `Button`'s props take a `ref`, which holds the `<button>` drawn, so a page that
  moves focus to a button, such as the one that opened a panel when the panel closes, uses the
  kit's component. React 19 already passed the ref through, and only the type refused it.
- **Fields.** `InputField` and `SelectField` take a `ref` in the same way, which holds the
  `<input>` or the `<select>` drawn, so a page that moves focus to a field, such as a form that
  fails, uses the kit's component rather than finding the control by its id.
- **Callouts.** A live callout whose message holds nothing at all, with no actions, draws nothing,
  no ground, padding or edge, and stays in the page so a screen reader reads what fills it. A page
  no longer needs a holder of its own to hide one it mounts before it has words. The rule uses
  `:has()`, which Firefox has from 121, so in Firefox 120 such a callout still draws its ground.

## 0.1.0-next.2

The page chrome every demo draws, and buttons, text fields, selects and callouts, styled by
`components.css` and drawn by the components in `./react`, with the state of each control carried by
a native or ARIA attribute. The explainer page, with its steps, panels, tables and code blocks, is
styled too, as markup a page writes by hand.

- **Upgrading.** `--dk-measure` changes from 42rem to 34rem, so a page that holds its text to it
  draws narrower lines. A `::before` or `::after` that sets a width or height beside padding or a
  border now draws that size including them, so one sized for the content box draws smaller.
- **React.** `./react` is new, and takes React `^19.3.0` as an optional peer, which a page that
  writes the markup itself never needs.
- **Page chrome.** `SkipLink`, `PortfolioStrip` and `DemoFooter` draw the skip link, the strip above
  the page that says whose demo it is, and the footer below it, and `PORTFOLIO_URL`,
  `PORTFOLIO_WORK_URL` and `GITHUB_PROFILE_URL` are the links they share. The components draw markup
  alone, so a page loads `components.css` itself.
- **Buttons.** `Button` draws `.dk-button`, a plain `type="button"` unless a page gives another
  type, with `.dk-button-accent` for the one action a view leads with. A toggle carries
  `aria-pressed`, and a button whose panel is open `aria-expanded`, drawn alike. `off` marks a
  button `aria-disabled` rather than `disabled`, so it keeps its place in the tab order, and a press
  of it runs no click handler of the page's and submits no form. A button and a field's control
  stand 2.25rem tall, and 2.75rem at 48rem wide or less.
- **Fields.** `InputField` and `SelectField` draw `.dk-field`, its label, a hint and an error when
  given, and the control, `.dk-input` or a native `.dk-select`. The error sits above the control,
  starts with a hidden "Error: " and marks the control `aria-invalid`. A control's text is never
  under 16px.
- **Callouts.** `Callout` draws `.dk-callout` in the info tone on the highlight, or
  `.dk-callout-success` or `.dk-callout-danger`, which start with a hidden word that says the tone.
  It takes a role only when the page passes `live`.
- **Explainer pages.** `.dk-explainer-header` and `.dk-explainer` lay out the page that says how a
  demo works, its text starting where the strip's links start and held to the measure, in plain
  sections that open on a rule, a number and a heading a jump leaves in sight. `.dk-steps` draws
  steps one after another, and `.dk-panel` sets a part of a page apart on the card ground, with no
  tone and no role. A table in `.dk-table-scroll` and a block of `.dk-code` scroll inside
  themselves, each a region named by the title above it that the keyboard reaches at every width, so
  the page never scrolls sideways. `./react` draws none of it.
- **Base.** `base.css` sets `code` at `--dk-text-code`, a step under the text around it, breaks a
  long name where it must, and gives a block's code the block's size. The border box now reaches a
  page's `::before` and `::after`, which it missed before. The cut to motion reaches those too, and
  a dialog's `::backdrop` and each part of a view transition.
- **Sheets.** Every rule for these pieces, the resting look and the explainer's layout included,
  sits in one `:where()`, so a state wins over the resting look by its order in the sheet, and a
  page's own rule outside a layer wins over both.
- **Tokens.** `--dk-measure` is 34rem so a line of body text stays at 80 characters or fewer, as
  WCAG 1.4.8 suggests. `--dk-text-code` is new, at 0.9em, so code sizes to the text around it. The
  dark value of `--dk-control` is `#7d7d7d`, from `#7a7a7a`, so a control's edge inside an info
  callout reaches 3 to 1 in the dark theme.

## 0.1.0-next.1

Nothing in the code, the styles or the types changed. This is the first version the release workflow
stages, through npm's trusted publishing with provenance. `0.1.0-next.0` was published by hand,
since npm adds a trusted publisher only to a package that already exists.

## 0.1.0-next.0

The kit's first prerelease: the tokens, the base and the theme script the demos on
jasonsdevspace.com share.

- **Tokens.** The scale and the color roles, every name under the `--dk-` prefix, each color holding
  its light and its dark value in one `light-dark()`. The default palette passes 4.5 to 1 for each
  text pairing it is measured on, in both themes, and 3 to 1 for a control's edge.
- **Base.** The page's type and colors, one focus ring in the accent for everything the keyboard
  reaches, `.dk-visually-hidden`, and less motion for a visitor who asks for it.
- **Sheets.** Every rule sits in the kit's cascade layers, `dk.tokens` and `dk.base`, declared with
  `dk.components` after them, so a page's own rule outside a layer wins over the kit's.
- **Theme script.** `THEME_KEY`, `THEMES` and `themeScript`, which sets the theme the portfolio
  saved before a page paints, or the system's, and follows a change made in another tab.
- **Vite.** `themeScriptPlugin` writes the script where a page holds `<!-- theme-script -->` and
  fails the build of a page without it or with two, and `themeScriptHash` names the script for a
  Content Security Policy.
- **Node.** The theme module and the plugin run on Node 22.12 or later, the lowest Node 22 release
  Vite 8 supports and the lowest the package is tested on.
