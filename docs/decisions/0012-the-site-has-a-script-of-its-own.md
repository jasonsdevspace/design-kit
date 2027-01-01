# 12. The site has a script of its own, from its own path, beside the kit's theme script

**Status:** accepted, amended in 0.10.0

## Context

When this was decided, the only script the kit ran in a visitor's browser was the theme script,
which reads the theme a visitor saved and draws it before the first paint, and its components drew
markup alone. Choosing a theme was left to the page, as the portfolio does with a switch of its own.
The site is a page a visitor may reach directly, with no way back to the portfolio's switch but
leaving, so it needs a switch of its own that saves under the portfolio's key with the portfolio's
values, `system`, `light` and `dark`, and so holds on every page of jasonsdevspace.com. Record 11
keeps React's script out of the browser, and the policy allows no inline script but the theme
script, named by its hash.

## Options

**A. React in the browser.** Hydrate the strip, or the whole page, and draw the switch as a
component. Rejected, since it brings back the runtime record 11 keeps out, for three radios.

**B. A second inline script, named by its hash.** The switch's script inline in each page, as the
theme script is. Rejected, since it would be sent again in every page rather than fetched once and
cached, and the site would have to hash it into each page's policy itself, where the theme script's
hash comes from the kit.

**C. No switch.** Leave the choice to the portfolio. Rejected, since a visitor who reaches the site
from a search or a link could follow the system's theme and nothing else.

**D. A script of the site's own, a file from its own path.** A small module, built by Vite like the
pages, which the policy allows from the folder the build writes it to and nowhere else. It needs no
inline script or style.

## Decision

Option D. Since record 13 the switch is the kit's: each page draws the kit's `ThemeSwitch` in a
`dk-site-header-tools` section named Settings at the end of the site's header, hidden as the kit
draws it, and the script attaches it with the kit's `attachThemeSwitch`, which shows it. In the
section the switch is collapsed to its name and one button that opens the choices, and a room copy
beside it, holding the longest choice word, keeps the section one width before the script and
after it. Where the switch does not show once the script runs, the script takes the section away,
so no Settings region stays holding only the copy's empty room. An attach that throws leaves the
switch hidden. The script reports its error as the browser reports an uncaught one, so it still
reaches the console, and goes on to attach the page's other pieces. The explainer has no site
header, so it draws the switch at the end of its footer. Until the site moved to design-kit.dev
the switch sat in the strip, in the room the strip kept for it, and from then until 0.9.11 at the
end of every page's footer. It is three native radios, System, Light and Dark, in a radio group
named Theme by a visible name and described by a note that the choice is saved for every page on
design-kit.dev, so a screen reader hears both as the keyboard reaches the radios. The header is
the page's banner landmark, and the explainer's footer its content information landmark, so the
switch sits in a landmark. A keyboard reaches it after the links to the site's pages rather than
at the foot of a long page. With no script the switch stays hidden, and the kit's line in its
place says it needs scripts, so the page holds no switch that does nothing. The kit's function
shows the saved choice, saves a new one under the portfolio's key, and draws it at once, since the
theme script hears only a choice saved in another tab. It moves to a choice another tab saves, and
catches up with one saved while the page sat in the browser's back and forward cache. When the
system's theme changes it draws the choice again after the theme script draws, so a browser that
refuses the page its storage still draws a choice until the page is left, where the theme script,
which cannot know of it, draws the system's. A choice the browser refused to save is not read over
by what storage holds.

The same script puts a copy button beside the title of each block of code, or beside the tabs where
a state has Markup and React, in the markup the kit's `CopyButton` draws, and attaches it with the
kit's `attachCopyButton`, which copies the block the shown tab holds. It writes the block's text to
the clipboard, and where the browser refuses or has no clipboard it selects the text instead, so a
reader copies it with their own keys, or with the device's copy command on a touch screen. One
status line out of sight, in the page from load on a page with code, tells a screen reader which
happened, emptied first so a second copy is heard too, and the button says Copied or Selected for a
moment. With no script, the code still opens and its text can be selected by hand.

It also makes the live copies of the states a reader can change behave as they say. A toggle flips
`aria-pressed` when pressed, and a button that names a panel with `aria-controls` opens and closes
it, so what a control says it is stays true after a reader changes it. With no script, the copies
stay as they are drawn, as each state's name says they start. The panels, the panel under its
button, the steppers, the dialogs and the toast are attached by the second script below.

And it answers a tap on a preview, the copy of a state in the theme the page is not in. A preview is
inert, so a tap on it does nothing and a reader would be left to guess why. The script puts a note
under the state's two copies that says the copy is only a preview, points to the one marked Live,
and offers to switch to the other theme. Its button chooses that theme with the kit's `chooseTheme`,
as the page's own switch does, so it is saved the same way and the switch shows it. The status line
says the same to a screen reader, naming the live copy by its theme, since the Live mark is hidden
from it. The keyboard never reaches a preview, so the note adds nothing to its path until a tap
brings it. It closes on Escape, on a tap elsewhere and whenever the theme changes, however it
changed, and a drag that only ends on a preview is no tap on it. A browser gives a tap on an inert
copy to an element that holds it, the page's root in Chromium, so the script tells a tap on a
preview by where it starts and ends. Each copy's label names its theme with no script at all, since
the page's theme picks the label as it picks the colors.

The behavior page's examples are a script of their own, `src/behavior-script.ts`, which that page
alone loads beside the site's script, so no other page downloads the examples' own code. Since 0.9.4
the kit ships its controls in parts, as record 13 has it, a module for each piece and one module for
the state the pieces share. The bundler sends the kit's form, busy button and focus requests, which
only the examples use, to the behavior page alone, and every page reads one copy of the shared state
from the script they all load. Up to 0.9.3 the controls were one module, which a bundler keeps whole
in the file every page shares, so those functions came to every page. A second copy of the controls
for the behavior page alone would have moved them, and was rejected, since it would have doubled the
state the module kept, its record of what was attached and its listeners for focus requests, so a
request made through one copy would not have been seen by the other. The build writes the examples'
file under the assets folder, so the policy allows it as it allows the site's script.

Since 0.9.19 the live panels, the panel under its button, the steppers, the dialogs and the toast
are a script of their own too, `src/live-script.ts`, which Controls, Layouts and Together load
beside the site's script, so the other pages do not download the code of controls they never show. A
page's HTML names it, so the browser asks for both at once. The rows a visitor removes and the pads
of keys stay in the script every page loads. They use no control of design-kit's, and moving them
would send App pieces the code of controls it does not show. Both scripts speak on the page's one
status line through `src/status-line.ts`, so neither imports the other.

A module that two of the site's scripts share would get a file of its own from the bundler, and a
page that loads both would make one more request for it. So the build puts in the script every page
loads any module that more pages reach than load the live script, and reads that count from the
pages' HTML, since a fixed count puts the live script back in every page's file once another page
loads it. The preview note hears Escape on the window, after every listener on the document, so one
press closes a panel and leaves the note, whichever script attached first.

Two other splits were not taken. Asking for each control's code as its element is found, with
`import()`, saves a little more on two pages and makes an example wait on a second round trip. A
script for each control makes more than the one extra request. Layouts and Together still download
the code of controls they do not show, which is the cost of keeping to one.

The policy allows scripts from the site's assets folder at the origin GitHub Pages serves it from,
`https://design-kit.dev/assets/`, beside the theme script's hash. A policy can name a
path only with its origin, so the build writes it for that origin unless `SITE_ORIGIN` names
another, which the browser tests and the Lighthouse audit set to the local preview they open.

## Consequences

- The origin is design-kit.dev, which the site has to itself. Until the move it was
  jasonsdevspace.com, which the portfolio and every demo share, where allowing the whole origin,
  `'self'`, would have let a script file of theirs run on the site, and a page of theirs could
  reach into the site and shared its storage. Naming the site's own folder still allows only the
  files the site's build writes, so a file put at the origin by other means does not run.
- The deployed policy is written for one origin. Serving the build from any other, such as a preview
  opened without `SITE_ORIGIN`, refuses the site's script, and the page draws as it does when its
  own script fails to load. The build refuses a `SITE_ORIGIN` that is not an origin alone.
- A page whose own script fails to load or run still draws the theme the visitor saved, or the
  system's, from the theme script, and keeps the switch hidden rather than show one that does
  nothing. With scripts off, the page draws the system's theme, as before.
- The switch comes into room the header's copy of it already holds, or on the explainer at the end
  of the footer, under its text, so nothing on the page moves when it comes.
- The kit's switch saves the portfolio's values, System and the kit's two themes, so `system` is
  saved as the portfolio saves it, and the theme script reads it as nothing saved.
- Each page's script and the site's own styles have a budget in bytes, in `src/budgets.ts`, so a
  page that grows past one fails the audit until the bytes are given back or the owner raises the
  budget on the measured figure. A page's style budget holds the site's own part of its sheets: the
  shared sheet with design-kit's three sheets cut out, gzipped on its own, and any sheet the page
  links of its own, such as the own palette page's. design-kit's part is held by record 13's limits
  on its sheets, in the design-kit pull request that changes them, so a pin move that brings that
  growth asks for no raise here. No budget holds the whole sheet any more. What a visitor
  downloads of it is held only by record 13's three limits and the site's own budget together,
  about 3.7 KB above the sheet's size when this was decided. The audit still says the whole
  sheet's size.
- The switch and the copy buttons are the kit's since record 13, which the site bundles into its own
  script from the version it pins, so they reach the site a release after they change in the kit.
  The code's tabs, the live copies and the preview note stay the site's own.

## How it is tested

The paths are in `packages/site`.

- `src/policy.test.ts` finds the policy for the deployed origin allowing scripts from the site's
  assets folder and the theme script's hash alone, never the whole origin, with styles and images
  from the origin and nothing else by default.
- `e2e/site.spec.ts` finds the switch in every page under its policy, with scripts allowed from the
  site's own path alone, nothing the policy refuses and no style attribute.
  `e2e/theme-switch.spec.ts` finds the choice the portfolio saved checked and drawn, in the header's
  Settings section, the group named Theme and described as saved for design-kit.dev, and a new
  choice drawn at once, saved with the portfolio's value, and kept after a reload. Under System it
  finds the page following the system's theme as it changes. It finds a choice saved in another tab
  checked and drawn, and one saved while the page was away checked and drawn when the page is shown
  again as if from the back and forward cache, and the arrow keys moving between the choices as
  radios do. Where the browser refuses storage it finds a choice drawn, and still drawn once every
  listener has heard the system's theme change. It finds the header's parts, the main content and
  the footer's text in the same place with the script and without it, and the switch within the
  header, or the explainer's footer, from a small phone to a laptop and at twice the text size.
  `e2e/header.spec.ts` finds the header's open list inside the screen.
- `e2e/theme-switch.spec.ts` also finds the header's Settings section taken away where the switch
  fails to attach, the error reported, and the page's other pieces attached.
- `e2e/state-code.spec.ts` finds a block copied to the clipboard with the status saying so, and
  saying so again for a second block. Where the browser refuses to write to the clipboard, or has
  none, it finds the block's text selected, with the status saying how to copy it. It finds no copy
  button with no script.
- `e2e/state-copies.spec.ts` finds a live toggle flipped by a click and by Space, and the panel a
  live button names closed and opened again with it. It finds the status line in the page before
  anything is copied, only on a page with code, and the words for copying what was selected given
  for a touch screen on a phone.
- `e2e/state-copies.spec.ts` also finds each copy labeled by its theme, the live one marked Live, in
  both themes, the previews and pictures framed by a dashed edge, light on the left on a wide screen
  and the live copy first on a phone. It finds a tap on a preview answered by the note and the
  status line, the note closed by Escape, by a tap elsewhere and by the page's switch, its button
  switching the theme and the page's switch with it and leaving focus on the live copy, a drag that
  ends on a preview taken for no tap, and nothing added to the keyboard's path until a tap brings
  the note.
- `bench/lighthouse.ts` holds every page, with the switch in its header or the explainer's footer,
  to its layout shift gate.
- `e2e/site.spec.ts` also finds the words the behavior page's examples say, and the kit's default
  words for a refused form and a busy button, in the scripts the behavior page downloads and in no
  other page's. It finds the code of the dialog and the toast, and the words the panel under its
  button and the toast say, only on the pages that load the live script. It finds the kit's shared
  state once in the script every page loads, and not in the second file of the behavior page or of a
  page with live examples.
- `e2e/site.spec.ts` also reads each page as the build wrote it, with the selectors the live script
  attaches by, and finds the live script on every page that shows a live example and on no other. It
  finds two scripts on those pages and on the behavior page, and one on every other page.
  `e2e/state-copies.spec.ts` finds Escape closing an open panel and leaving the preview note.
- `bench/lighthouse.ts` also holds each page's script and the site's own styles, gzipped, to the
  budgets in `src/budgets.ts`, measured over the files the build wrote, and says the whole sheets'
  size beside them. It builds design-kit's three sheets alone, with the target and CSS options the
  site's build uses, which write them as the shared sheet holds them whatever order `site.css`
  imports them in, and cuts that text out of the shared sheet. `src/budgets.test.ts` finds the
  scripts a page loads or preloads and the sheets it links counted, however their tags are written,
  a file from outside the build's assets folder refused, and with it a built file the page names and
  does not count. It finds each page given its budget, a page past one, or with nothing found to
  measure, failed, and a page whose files cannot be read taken for a miss, with the audit carrying
  on. It finds a page's own styles the same whatever design-kit's part weighs, a page whose own
  styles go past their budget failed, a second sheet of the page's own counted whole, and a page
  whose sheets hold design-kit's text other than whole and once, or with one of its sheets left out,
  failed by name.

## Amendments

- 0.3.1: by record 13, from which the switch and the copy buttons come.
- 0.9.4: for the kit's controls in parts, which keep the code only the examples use on their page.
- 0.9.11: for the switch in the site's own footer when the site moved to design-kit.dev, and then
  for the switch in the tools section of the site's header.
- 0.9.19: for the live examples' code in a second script, loaded by the pages that show them, and
  then for a page's budget, which only the owner raises and no rule does.
- 0.10.0: for a page's style budget, which holds the site's own styles and leaves design-kit's
  part to record 13's limits on its sheets.
