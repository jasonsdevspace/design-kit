# Accessibility

The design kit and its site at [design-kit.dev](https://design-kit.dev/) are built to meet the Web
Content Accessibility Guidelines, WCAG 2.2, at level AA, in the light theme and the dark one alike,
and are tested to that level. EN 301 549, the European standard the European Accessibility Act
relies on for services such as e-commerce, holds web content to the WCAG success criteria in its
clause 9: V4.1.1, published in September 2026, to WCAG 2.2, and V3.2.1, the version cited in the
EU's Official Journal when this was written, to WCAG 2.1. A page built with the kit answers for its
own conformance. This statement was last checked on December 15, 2026, against the kit at 0.9.15.

## How it is checked

Each of these runs in CI on every pull request, and a finding fails the pull request.

- **Automated audits.** axe audits every page of the site in both themes, on a phone and a wide
  screen. In the kit's browser tests it audits the page chrome, every state of the controls, an
  explainer page and a site's header in both themes on a phone and a wide screen, and a list of
  tiles on grounds a page sets, a raised panel, a quiet Close and an icon in both themes.
- **Contrast.** Every pairing of colors the kit is meant for is measured in both themes: text at 4.5
  to 1 against every ground it sits on, and the edge of a control at 3 to 1. The focus ring is drawn
  in the accent, so it meets the ratio a link does. A control keeps it whatever its tabindex, a
  native one or an element with a tabindex and a widget role such as tab, option, menu item, grid
  cell, row, slider or text box, so a tab the arrow keys move focus to is ringed as a link is. A
  field for a date or a time draws it whenever it holds focus, since Safari hands focus to a part
  inside the field and never counts the field itself as focused by the keyboard, so there a press
  draws it too, as it does on any field a visitor types in. A tile's title and detail are measured
  at 4.5 to 1 and its sign at 3 to 1, as drawn, on the grounds a page sets, on the kit's own surface
  and on the grounds a tile steps to in a panel, and its ring, drawn outside it, at 3 to 1 on what
  the list sits on.
- **Links.** A link in running text keeps its underline, in a color that shows, in every place it
  sits from the strip to the footer, a dialog, a table and a toast among them, in both themes and in
  forced colors, since the accent stands too close to the text to mark a link by color alone. In the
  footer a link takes the footer's muted color, so there the underline is the only cue. A piece that
  is a link, such as a button, a pill, a tab, a row, a tab bar's link or a site's brand, draws none.
- **Targets.** The kit's buttons and fields are 36 pixels tall on a wide screen, and 44 on a phone
  and at every width in an app, and tab bar links 56, as are an app's buttons, grid cells, rows and
  steppers where a page asks for the tall size. A stepper's buttons are 44 wide whether it stands 36
  tall or 44, and 56 wide where it is tall. A quiet Close is as wide as it is tall, 36 pixels on a
  wide screen and 44 on a phone, and a site header's brand and each of its pages are 44 tall at
  every width.
- **Reflow and spacing.** No page of the site scrolls sideways at 320, 390, 768 or 1280 pixels wide,
  at the browser's text size or at twice it, and no text is cut off under the wider spacing WCAG
  asks a page to allow. The kit's site header, a content page and its lead, rows with a picture and
  tiles in columns scroll nothing sideways and cut nothing off at 320 pixels wide, at twice the text
  size and under that spacing. A field with a button scrolls nothing sideways at 320, 390 or 1280
  pixels wide at either text size, its button moving under the control where both do not fit.
- **A phone's edges.** On a page that reaches under a phone's notch and rounded corners, the strip
  and an app's bar start what they hold below what the phone keeps at its top, the strip, the
  footer, an explainer and its header and a site's header keep their content clear of what it keeps
  at its sides, and the footer, a tab bar and an app's dock end above what it keeps at its foot. A
  page's own full-width band does the same at its sides when it pads them by `--dk-band-left` and
  `--dk-band-right`.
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
workflow below hears two pages on each push to main and never blocks, so these are walked by hand to
[the checklist](#the-checklist). Each walk is kept as a block in its piece's file, with the
versions, the reader's settings and what the reader said, so a walk is compared with the one before
it, and one that could not be set up is kept as untestable rather than read as a pass.

- [A part named by its loading line](hand-checks/a-part-named-by-its-loading-line.md)
- [A part that keeps focus](hand-checks/a-part-that-keeps-focus.md)
- [Every piece](hand-checks/every-piece.md), the walks of the whole site, those made before the
  steps below among them

A piece's file is made with its first walk, so a piece below that links to no file has no walk kept.

A trial job, the VoiceOver workflow, hears two of the pages below in VoiceOver in WebKit on a Mac
runner through Guidepup, on each push to main, and reports without blocking. It asserts the results
heading said on the focus page with no status words and the count said once on the status page. On
the focus page with its status words it asserts no speech, as the kit's owner decided, only that
focus moved once to the heading and VoiceOver's cursor ends on it, or stays where the reader moved
it before the answer. Guidepup reads only VoiceOver's last phrase, and there the heading's phrase
and the status words come about 67 ms apart, so the two cannot both be logged. A count said twice
back to back is logged once, since Guidepup keeps a phrase only when it differs from the last, so a
repeat is caught by the browser tests that record what the page says. Hearing both together stays a
hand walk.

## How a hand walk is written

A hand walk takes the shape of the W3C's [ARIA-AT](https://aria-at.w3.org/) tests, kept small, so a
second walker can repeat it and a later walk can be compared with it. Each piece under [Steps to
check by hand](#steps-to-check-by-hand) is written as walks, each a question and the steps that
answer it, and each time a walk is walked it is kept as a block in the piece's file.

### Which readers walk

Each release walks the steps of every piece it changes with VoiceOver in Safari on an iPhone,
TalkBack in Chrome on an Android phone and VoiceOver in Safari on macOS. These follow WebAIM's 2026
survey of screen reader users, where VoiceOver and TalkBack carry nearly all use on phones, and
VoiceOver with Safari is the pairing that walks WebKit. JAWS in Chrome, NVDA in Chrome, NVDA in
Firefox and a walk of every piece on both phones are walked from time to time, as the kit's owner
decided on December 13, 2026, and a JAWS or NVDA walk kept as untestable never holds a release.

### The checklist

Before the first step:

- **The question.** The walk names the one question it answers. A walk's name is kept as written,
  and a reworded question is a new walk.
- **The build.** A walk for a release installs a pack of the commit under review in the page's
  folder, as [the steps](#steps-to-check-by-hand) show, and the block's Kit and Commit name the
  version that pack holds and the commit it was packed from, since a pack's version alone does not
  tell unreleased code from the version npm published. A walk on a published version, such as on a
  site that installs the kit from npm, names the version and the commit its tag names. The block
  names the page walked where it is not the piece's own page under its steps.
- **The device and the reader's settings.** The block names the device, the system, the reader and
  the browser, each with its version, and the reader's settings that bear on the walk: VoiceOver's
  "Keyboard focus follows VoiceOver cursor", NVDA's browse or focus mode and its "Automatically set
  system focus to focusable elements", the verbosity and the text size.
- **Nothing left blank.** Every field above is filled before the first step. A walk with a blank
  field is not started.
- **An end that differs from the start.** A walk about a focus move compares DOM focus, as the focus
  log shows it, before the first step and after the last, and records the reader's place beside it.
  Both are written down, and DOM focus is the one that must differ. A walk about anything else names
  what its steps change, such as a line shown or the words on a status line, and that must differ. A
  walk whose end would match its start cannot tell a change from none, and is rewritten.
- **Each precondition seen.** What a step needs is proven by something that can be seen, never
  assumed: `document.activeElement` read in the remote inspector, `chrome://inspect` for Chrome on
  Android and Safari's Web Inspector for an iPhone or a Mac, the focus logger below, the reader's
  own words, or a delay long enough to see on screen, such as links that stay 3 seconds after a
  press.
- **One action per step,** in the reader's own command, such as VO-Space, a double tap, a swipe
  right, Tab or B for the next button in NVDA's browse mode, or a wait of a stated length. NVDA's
  down arrow moves by line, so it passes over every control that shares a line with the one it
  leaves. A label's text or a line break the steps do not name may be passed with one more move of
  the same command, noted under side effects. Any other item counts as reached, a control, a
  heading, a status line or anything the steps name among them, so a walk about where the reader
  stands still fails where the reader lands somewhere else.

What the walk expects, in two parts:

- **Logged, compared as text.** The focus log, which holds the status line's words too, the name an
  inspector reads, and the reader's words, kept as the reader said them and never as the step
  expected them. VoiceOver's words are read from its caption panel on macOS and iOS, NVDA's from its
  Speech Viewer, JAWS's from its speech history and TalkBack's from `adb logcat` with TalkBack's
  verbose logging on. These logs hold what was sent to speech, not whether it finished, so cut off
  speech is judged by ear and noted under side effects.
- **Judged, with a verdict each.** Assertions at MUST and SHOULD of what the reader conveys, each
  given a verdict in the walk's order: pass, fail or untestable. Untestable never counts as a pass,
  and the block says why, such as a phone's service worker the inspector could not reach. What the
  walker heard that the walk does not assert goes under side effects.
- **Side effects.** Anything else the reader said or did, such as a dialog read three times, kept
  even where every assertion passes.

### Keeping a walk

A piece's file under `docs/hand-checks` is named for the piece's heading here, and the whole site's
walks are kept in `every-piece.md`. A file holds a section for each walk, under the walk's name as
written here or, for the whole site's walks, a name of their own, with a block for each time it was
walked, oldest first. A block's heading gives the date, the reader, the browser, the system and the
setting the walk varies, and its fields come in this order: Page, Kit, Commit, Device, System,
Reader, Browser, Settings, Precondition seen, Logged, Verdicts, Side effects and Against the last
block. A block is compared with the last one of the same walk, page, reader, browser, device and
varied setting, and says `First block`, `Same` or `Changed`, with what changed. A field the walk did
not record says `Not recorded`, and so does a verdict a walk kept from before the checklist did not
record. A walk kept from before its piece had steps gives what it kept in place of verdicts.

### The focus logger

Pasted into the page's console through the remote inspector after each load, it prints each element
that takes focus and each text added to a status line or live region, with the time on the device's
clock. A move shows in the log even where it lands where focus started. TalkBack's lines in
`adb logcat` are stamped by the same clock, so the two logs line up. `copy(focusLog.join('\n'))` in
the same console copies the log for the block.

```js
if (!window.focusLog) {
    window.focusLog = [];
    const write = (line) => {
        const time = new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hourCycle: 'h23',
            fractionalSecondDigits: 3,
        });
        window.focusLog.push(`${time} ${line}`);
        console.log(`${time} ${line}`);
    };
    document.addEventListener(
        'focusin',
        (event) => {
            const target = event.composedPath()[0];
            const name =
                target.getAttribute('aria-label') ?? target.textContent.trim().slice(0, 40);
            write(`${target.localName}${target.id ? `#${target.id}` : ''} "${name}"`);
        },
        true
    );
    new MutationObserver((changes) => {
        for (const change of changes) {
            const node =
                change.target instanceof Element ? change.target : change.target.parentElement;
            const region = node?.closest('[role=status], [role=log], [aria-live]');
            const words =
                change.type === 'characterData'
                    ? change.target.data
                    : [...change.addedNodes].map((added) => added.textContent).join(' ');
            if (region && words.trim()) {
                write(`${region.getAttribute('role') ?? 'aria-live'} "${words.trim()}"`);
            }
        }
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
}
```

- Chrome and Firefox refuse a paste into the console until `allow pasting` is typed there once.
- Pasted again, it logs nothing twice, since it starts only where no log is kept.
- A line that repeats the one before with no action between is the page's window taking focus back,
  such as from the inspector, and not a move.
- Safari focuses no button on a click or a tap, so a press with the pointer there logs no line for
  the button. Whether a reader's press does is what a walk's log shows.
- A press on the element that already has focus logs nothing, since focus does not move. Where a
  reader focuses a button as its cursor reaches it, the button's line is logged then, before the
  press.
- It was run in Chromium, Firefox and WebKit as the browser tests drive them. A phone's inspector
  that will not run it makes the walk untestable, and the block says why.

## Steps to check by hand

These steps are walked by hand to [the checklist](#the-checklist), by the readers [each release
walks](#which-readers-walk), and each walk is kept as a block in the piece's file.

Each page loads the kit from the `node_modules` of the folder it is served from. For a release walk
that is a pack of the commit under review, not the version npm last published, built and packed
from the repository's root and installed in the folder that holds the pages:

```sh
npm run build --workspace @jasonsdevspace/design-kit
npm pack --workspace @jasonsdevspace/design-kit --pack-destination path/to/pages
cd path/to/pages && npm install ./jasonsdevspace-design-kit-*.tgz
```

### A part named by its loading line

The page is the reference's article named by its loading line, with a button before it that moves
focus to it, as a link that opens a view does. Five seconds after the press, its script takes the
line out, names the article by the heading it draws, takes the mark away and moves focus to the
heading, all in one change. `--dk-wait` is 60s, so the line stays out of sight while the tree is
read. It is served from a folder with the kit installed, such as with `npx vite --host`, so the
phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <title>Loading</title>
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
        <style>
            :root {
                --dk-wait: 60s;
            }
        </style>
    </head>
    <body>
        <main>
            <h1>Shop</h1>
            <button type="button" id="open">Open the product</button>
            <article aria-labelledby="product-loading" aria-busy="true" tabindex="-1">
                <p id="product-loading" class="dk-loading">Loading the product.</p>
            </article>
        </main>
        <script>
            const part = document.querySelector('article');
            document.querySelector('#open').addEventListener('click', () => {
                part.focus();
                setTimeout(() => {
                    const heading = document.createElement('h2');
                    heading.id = 'product';
                    heading.tabIndex = -1;
                    heading.textContent = 'Ceramic mug';
                    part.querySelector('.dk-loading').replaceWith(heading);
                    part.setAttribute('aria-labelledby', 'product');
                    part.removeAttribute('aria-busy');
                    heading.focus();
                }, 5000);
            });
        </script>
    </body>
</html>
```

Its walks are kept in [its file](hand-checks/a-part-named-by-its-loading-line.md).

- **The name in the browser's tree before and after the answer.** It answers whether the article is
  named by its loading line while it waits and by its heading once the content is drawn. It is
  walked with no reader, in Firefox's Accessibility Inspector, in Xcode's Accessibility Inspector
  pointed at Safari and in the Accessibility pane of Chrome's developer tools.
    - **Before.** The page loaded, the line out of sight, and the focus logger pasted, with no focus
      line logged.
    - **Read the article's name** in the inspector. Logged: the name. MUST: it is
      `Loading the product.`.
    - **Press Open the product.** Logged: an `article "Loading the product."` line.
    - **Wait 5 seconds.** Logged: an `h2#product "Ceramic mug"` line.
    - **Read the article's name.** Logged: the name. MUST: it is `Ceramic mug`.
    - **After.** DOM focus on the heading, where none was logged before.
- **The name kept once the line shows.** It answers whether the article keeps its loading line's
  name once the line shows. It is walked with no reader, in Firefox's Accessibility Inspector and in
  Xcode's Accessibility Inspector pointed at Safari.
    - **Before.** The page loaded, the line out of sight.
    - **Read the article's name.** Logged: the name. MUST: it is `Loading the product.`.
    - **Load the page again with `--dk-wait` at 0s.** The line shows on screen.
    - **Read the article's name.** Logged: the name. MUST: it is still `Loading the product.`.
    - **After.** The line shown, where it was out of sight before.
- **The name, then the heading, heard.** It answers whether a reader says the article's loading name
  as focus lands on it and the heading once the content is drawn.
    - **Before.** The page loaded with the focus logger pasted, and the reader on Open the product,
      heard as `Open the product, button`.
    - **Press Open the product,** with VO-Space on macOS, a double tap on a phone or Enter in NVDA
      or JAWS. Logged: an `article "Loading the product."` line and the reader's words. MUST: the
      reader says `Loading the product.` as focus lands.
    - **Wait 5 seconds.** Logged: an `h2#product "Ceramic mug"` line and the reader's words. MUST:
      the reader says `Ceramic mug`.
    - **After.** DOM focus on the heading, where it was on the button or on nothing before.

### Two parts on one status line

The page draws a screen's status line, a copy button that speaks on it, and three buttons. Sort
says `26 results.` through the page's own function with `{ settle: 750 }` and presses the copy
button in the same handler, so two parts speak in one moment and one settles. Long first says a
message of about forty words through the page's function and presses the copy button in the same
handler, so `Copied.` waits more than two seconds behind it. Say twice says `Saved.` through the
page's function twice, three seconds apart. It is served from a folder with the kit installed, such
as with `npx vite --host`, so the phones reach it too.

```html
<!doctype html>
<html lang="en">
    <head>
        <title>Two parts</title>
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main>
            <h1>Results</h1>
            <pre id="code">npm install @jasonsdevspace/design-kit</pre>
            <button type="button" class="dk-button dk-copy" hidden>
                <span class="dk-copy-words">
                    <span>Copy</span>
                    <span aria-hidden="true">Copied</span>
                    <span aria-hidden="true">Selected</span>
                </span>
                <span class="dk-visually-hidden">install command</span>
            </button>
            <button type="button" id="sort">Sort</button>
            <button type="button" id="long">Long first</button>
            <button type="button" id="twice">Say twice</button>
            <div
                class="dk-visually-hidden screen-status"
                role="log"
                aria-relevant="additions"
            ></div>
        </main>
        <script type="module">
            import { attachCopyButton, attachStatus } from '@jasonsdevspace/design-kit/controls';

            // A page served over plain http, as the phones reach it, has no clipboard, so one that
            // takes the words stands in and the button says Copied there too.
            if (!navigator.clipboard) {
                Object.defineProperty(navigator, 'clipboard', {
                    value: { writeText: () => Promise.resolve() },
                });
            }
            const line = document.querySelector('.screen-status');
            const copy = document.querySelector('.dk-copy');
            const say = attachStatus(line);
            attachCopyButton(copy, { source: () => document.querySelector('#code'), status: line });
            document.querySelector('#sort').addEventListener('click', () => {
                say('26 results.', { settle: 750 });
                copy.click();
            });
            document.querySelector('#long').addEventListener('click', () => {
                say(
                    'Your order of three ceramic mugs, two linen napkins and a walnut ' +
                        'serving board is confirmed. It ships from the warehouse on Monday, ' +
                        'and a tracking link will arrive by email as soon as the carrier ' +
                        'scans the parcel.'
                );
                copy.click();
            });
            document.querySelector('#twice').addEventListener('click', () => {
                say('Saved.');
                setTimeout(() => say('Saved.'), 3000);
            });
        </script>
    </body>
</html>
```

- **Two parts in one moment.** It answers whether a status said with `settle` and a copy button's
  word said in the same handler are each heard once.
    - **Before.** The page loaded with the focus logger pasted, and the reader on Sort, heard as
      `Sort, button`.
    - **Press Sort.** Logged: a `log "Copied."` line, a `log "26 results."` line and the reader's
      words. MUST: the reader says `Copied.`, then `26 results.`, each once. SHOULD: a pause between
      them.
    - **Wait 5 seconds.** Logged: the reader's words. MUST: nothing is said again as they leave.
    - **After.** The focus log holds a `log "Copied."` and a `log "26 results."` line, where it held
      none, and the status line is empty again, since a message leaves it 2 seconds after it is put
      in.
- **A long message first.** It answers whether a long message is said whole before a copy button's
  word that waits behind it.
    - **Before.** As in the walk above, the reader on Long first.
    - **Press Long first.** Logged: the long message's line, a `log "Copied."` line and the reader's
      words. MUST: the long message is said whole, then `Copied.`.
    - **After.** The focus log holds the long message's line and a `log "Copied."` line, where it
      held none.
- **The same words twice.** It answers whether the same words put in twice are said twice.
    - **Before.** As in the first walk, the reader on Say twice.
    - **Press Say twice.** Logged: a `log "Saved."` line, another 3 seconds later, and the reader's
      words. MUST: `Saved.` is said twice.
    - **After.** The focus log holds two `log "Saved."` lines, where it held none.
- **Each message once on a status.** It answers whether a line written as a status says each message
  once. Each walk above is walked again with the screen's line written as
  `<p class="dk-visually-hidden screen-status" role="status">`, the line's role kept as the setting
  the walk varies, so its logged lines read `status` where they read `log`, with the same Before and
  After. MUST: each message is said once, and `Copied.` is not followed by the first message said
  again.

### A waiting line drawn with the first HTML

The page is the reference's three waiting lines, each a status of its own, at its waits of 400ms, 5
seconds and 20, under a heading. Its script takes the statuses out and draws a product 30 seconds
after it starts, in one change. It is served from a folder with the kit installed, such as with
`npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <title>Store</title>
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
        <style>
            .first-visit {
                --dk-wait: 5s;
            }

            .stalled {
                --dk-wait: 20s;
            }
        </style>
    </head>
    <body>
        <main>
            <h1>Store</h1>
            <div class="dk-waiting" role="status">
                <p class="dk-loading">Preparing the store.</p>
            </div>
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
            <noscript>
                <p class="dk-muted">
                    The store needs JavaScript. Turn it on in this browser and reload the page.
                </p>
            </noscript>
        </main>
        <script type="module">
            setTimeout(() => {
                const main = document.querySelector('main');
                const product = document.createElement('h2');
                product.textContent = 'Ceramic mug';
                main.querySelectorAll('.dk-waiting').forEach((status) => status.remove());
                main.append(product);
            }, 30000);
        </script>
    </body>
</html>
```

- **Each line heard once as it shows.** It answers whether each waiting line is said once as it
  shows, and never again as the next one shows or the product draws.
    - **Before.** The reader on the browser's address bar, the page not loaded.
    - **Load the page,** and leave the reader where it lands.
    - **Wait 35 seconds.** Logged: the reader's words. MUST: each line is said once as it shows, at
      400ms, 5 seconds and 20. MUST: as the second and the third line show, only the new line's
      words are said, never an earlier line's again. MUST: nothing is said as the product draws.
    - **After.** The product drawn and every line gone, where none showed before.
- **Heard or read once while the page loads.** It answers whether a line is said as it shows or read
  in place, never both, while a reader reads a page that is still loading.
    - **Before.** The slowest throttling preset and the cache turned off, seen in the network panel
      of the browser's developer tools, and the page not loaded.
    - **Load the page.**
    - **Move on once as each line shows,** with the reader's next item command. Logged: the reader's
      words. MUST: each line is said as it shows or read in place, never both.
    - **After.** The product drawn and every line gone, where none showed before.
- **Script off.** It answers whether, with script off, no waiting line is shown or read and the
  `<noscript>` line is. It is walked in each browser.
    - **Before.** JavaScript turned off, seen in the browser's settings, and the page not loaded.
    - **Load the page.**
    - **Move on through the page one item at a time** with the reader's next item command. Logged:
      the reader's words. MUST: no waiting line shows or is read. MUST: the `<noscript>` line shows
      and is read.
    - **After.** The `<noscript>` line shown, where nothing showed before.

NVDA and JAWS read a page into a view of their own once it has loaded, so there a line may be read
in place rather than said as it shows, which the second walk allows.

### A part that keeps focus

The page draws three filters in a part `keepFocus` watches, and a results heading named by the
count. A press on a filter starts an answer that lands two seconds later, takes that filter away,
names the heading by the new count and says it on the status line, all in one change, as a search
answer does. Focus then goes to the results heading. It is served from a folder with the kit
installed, such as with `npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <title>Filters</title>
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main>
            <h1>Mugs</h1>
            <section class="filters" aria-labelledby="filters-heading">
                <h2 id="filters-heading">Filters</h2>
                <button type="button" class="dk-button">Blue</button>
                <button type="button" class="dk-button">Ceramic</button>
                <button type="button" class="dk-button">Under $20</button>
            </section>
            <h2 id="results-heading" tabindex="-1">Results, 15 found</h2>
            <div
                class="dk-visually-hidden screen-status"
                role="log"
                aria-relevant="additions"
            ></div>
        </main>
        <script type="module">
            import { attachStatus, keepFocus } from '@jasonsdevspace/design-kit/controls';

            const say = attachStatus(document.querySelector('.screen-status'));
            const heading = document.querySelector('#results-heading');
            const filters = document.querySelector('.filters');
            keepFocus(filters, 'results-heading');
            let found = 15;
            filters.addEventListener('click', (event) => {
                const filter = event.target.closest('button');
                if (!filter) return;
                // The answer lands two seconds after the press and takes the filter away.
                setTimeout(() => {
                    found -= 1;
                    filter.remove();
                    heading.textContent = `Results, ${found} found`;
                    say(`${found} results.`);
                }, 2000);
            });
        </script>
    </body>
</html>
```

Its walks are kept in [its file](hand-checks/a-part-that-keeps-focus.md).

- **The late move heard where the visitor waits.** It answers whether the reader says the results
  heading when a late answer takes the focused filter away and focus lands there.
    - **Before.** The page loaded again with the focus logger pasted, and the reader on Blue, heard
      as `Blue, button`. DOM focus is on Blue or on nothing, as the log's last focus line shows. A
      `button "Blue"` line logged as the reader reached Blue, before the press, counts as the
      press's line, since a press on a focused button logs nothing new.
    - **Press Blue,** with VO-Space on macOS, a double tap on a phone or Enter in NVDA's browse
      mode. Logged: a `button "Blue"` line, or none where one was logged before the press. MUST:
      `button "Blue"` is the last focus line before the heading's. Where it is missing, this MUST
      fails for that reader, and [record 48's hand
      checks](decisions/0048-focus-a-part-loses-goes-to-the-pages-nearest-place-and-stands-in-until-the-visitors-next-press.md#how-it-is-tested)
      give what follows, the kit counting a control pressed but never focused.
    - **Wait 5 seconds.** Logged: an `h2#results-heading "Results, 14 found"` line about 2 seconds
      after Blue's, a `log "14 results."` line just after it, and the reader's words. MUST: the
      reader says `Results, 14 found` as focus lands. SHOULD: the reader says `14 results.` once,
      after the heading.
    - **After.** DOM focus on the results heading, where it did not start.
- **The reader not pulled back where the visitor read on.** It answers whether a late move leaves
  the reader where the visitor moved it during the wait. It is walked on macOS with "Keyboard focus
  follows VoiceOver cursor" off, on both phones and in NVDA's browse mode with "Automatically set
  system focus to focusable elements" off, where moving the reader leaves DOM focus on Blue.
    - **Before.** As in the walk above.
    - **Press Blue.** Logged: a `button "Blue"` line, or none where one was logged before the press.
      MUST: `button "Blue"` is the last focus line.
    - **Move on once,** with VO-Right, a swipe right or B in NVDA, before the answer lands.
      Logged: the reader's words. MUST: the reader says `Ceramic, button`. The precondition is seen
      in the reader's words, `Ceramic, button` heard before `14 results.`. Where the status came
      first, that try is untestable and is walked again. Where a `button "Ceramic"` line is logged,
      the reader moved DOM focus, and the try belongs to the walk below.
    - **Wait 5 seconds.** Logged: an `h2#results-heading` line about 2 seconds after Blue's. The kit
      moved focus, and the question is whether the reader followed it.
    - **Move on once more,** with the same command. Logged: the reader's words. MUST: the reader
      says `Under $20, button`.
    - **After.** DOM focus on the results heading, where it started on Blue or on nothing, and the
      reader on Under $20.
- **The kit leaves focus alone once it moved on.** It answers whether a late answer leaves DOM focus
  where a reader that moves it went. It is walked on macOS with "Keyboard focus follows VoiceOver
  cursor" on.
    - **Before.** As in the first walk.
    - **Press Blue.** Logged: a `button "Blue"` line, or none where one was logged before the press.
      MUST: `button "Blue"` is the last focus line.
    - **Move on once,** with VO-Right, before the answer lands. Logged: a `button "Ceramic"` line
      and the reader's words. The precondition is seen in the focus log, the `button "Ceramic"` line
      before the `log "14 results."` line. Where it comes after, the walker moved once the answer
      had landed, and that try is untestable and is walked again.
    - **Wait 5 seconds.** Logged: the `log "14 results."` line and the reader's words. MUST: no
      `h2#results-heading` line follows the `button "Ceramic"` line.
    - **After.** DOM focus on Ceramic, where it started on Blue or on nothing.
- **A filter taken away while the visitor is in another window.** It answers whether focus lands
  where a late answer takes the focused filter away while the browser window lacks focus. It is
  walked with a keyboard and no reader in Chrome, Firefox and Safari on macOS, with another app's
  window, such as Notes, beside the browser window so the page stays partly in view. A window
  covered whole may count as out of sight, and then nothing lands, as for a page out of sight.
  Phones are left out, since a phone browser has no second window beside the page.
    - **Before.** The page loaded again with the focus logger pasted, and Blue focused by Tab.
      Logged: a `button "Blue"` line.
    - **Press Blue** with Enter, then within the two seconds the answer waits, click the other
      window. Logged: nothing new.
    - **Wait 5 seconds,** then click the browser window's title bar to come back. MUST: the heading
      reads `Results, 14 found` and DOM focus is on it, as the log's last focus line shows, an
      `h2#results-heading` line. Press Shift-Tab. MUST: focus goes to Under $20, the control before
      the heading.
    - **With no answer pending,** the page loaded again and Ceramic focused by Tab, click the other
      window, wait 5 seconds, then click the browser window's title bar. MUST: DOM focus is on
      Ceramic. Press Enter and wait 5 seconds. MUST: the last focus line is an `h2#results-heading`
      line.
    - **After.** DOM focus on the results heading in each browser.

### A widget in a shadow root

The page is a host page that loads no kit sheet, with a search widget drawn by its script inside an
open shadow root that links the kit's three sheets. The widget's eyebrow, heading, field and Clear
button are the kit's, the button named by the kit's hidden text, and a count of results in hidden
text under the field. It is served from a folder with the kit installed, such as with
`npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <title>Shop</title>
    </head>
    <body>
        <main>
            <h1>Shop</h1>
            <div id="shelf"></div>
        </main>
        <script type="module">
            const kit = 'node_modules/@jasonsdevspace/design-kit/dist';
            const root = document.querySelector('#shelf').attachShadow({ mode: 'open' });
            root.innerHTML = `
                <link rel="stylesheet" href="${kit}/tokens.css" />
                <link rel="stylesheet" href="${kit}/base.css" />
                <link rel="stylesheet" href="${kit}/components.css" />
                <div class="dk-widget dk-look">
                    <p class="dk-eyebrow">Search</p>
                    <h2>Find a product</h2>
                    <div class="dk-field">
                        <label class="dk-field-label" for="q">Name or code</label>
                        <input class="dk-input" type="search" id="q" aria-describedby="count" />
                        <p class="dk-visually-hidden" id="count">3 products</p>
                    </div>
                    <button type="button" class="dk-button dk-button-text dk-button-quiet">
                        <span aria-hidden="true">×</span>
                        <span class="dk-visually-hidden">Clear</span>
                    </button>
                </div>`;
        </script>
    </body>
</html>
```

- **The widget read as a page reads.** It answers whether a reader moving through the widget hears
  the kit's pieces as it would on a page, the hidden text included.
    - **Before.** The reader on the page's heading, heard as `Shop, heading level 1`.
    - **Move on once,** with a swipe right on a phone or VO-Right on macOS. Logged: the reader's
      words. MUST: the reader says `Search`.
    - **Move on once.** Logged: the reader's words. MUST: the reader says `Find a product` as a
      heading.
    - **Move on once to the label, where the reader stops on it.** Logged: the reader's words.
      TalkBack in Chrome, and often VoiceOver on iOS, say the label alone as text, `Name or code`,
      with no role. A reader that goes straight to the field says the next step's words here, and
      the walker judges the next step's MUST on them without moving again.
    - **Move on once.** Logged: the reader's words. MUST: the reader says the field, `Name or code`
      as its name and a search or text field as its role, with `3 products` after it.
    - **Move on once.** Logged: the reader's words. MUST: the reader says `3 products`, the hidden
      line under the field.
    - **Move on once.** Logged: the reader's words. MUST: the reader says `Clear` as a button, never
      the sign it shows.
    - **After.** The reader on Clear, where it started on the page's heading. MUST: nothing of the
      hidden text shows on the screen.

## Where it works

Baseline widely available, read on 2026-12-04, sets the floor: Chrome and Edge 125, Firefox 126 and
Safari 17.5. It covers the `light-dark()` the colors are written with. A page built with Vite keeps
each color as written when it takes its build target from the kit's `browserFloor()`, and its
Lightning CSS targets from `lightningcssFloor()` where that is its CSS transformer, as the package
README shows.

## Known limitations

- In Firefox before 139 and Safari before 26.2, every browser on iOS and iPadOS before 26.2 among
  them, `hidden="until-found"` is read as `hidden`, so finding in the page cannot open what it
  hides. A kit piece that sets its own display, such as a panel, a callout, a list of rows or a
  button, is drawn there in full, as if the attribute were absent. An element the kit gives no
  display, such as a paragraph, is hidden, and the kit still counts it in sight, so the piece after
  it takes the step it would take after a drawn piece. A page that hides words this way also gives
  a control that shows them.
- Before Firefox 128, which reads no empty alternative for generated content, the name of a radio
  or a checkbox in a choice that marks its words, as the kit's components do, starts with the space
  of no width the choice draws to hold its box beside the words' first line.
- In Chromium, which draws a picker's icon at the end of a dated field and cuts the field's words
  short at it, a 320 pixel screen at twice the text size leaves a dated field less room than its
  words take. A date as typed fits there in the system typeface, and the empty date pattern, a
  month, a week and a date with a time do not, so a chosen month shows with its year cut short. A
  dated field in a panel on that screen cuts a typed date short as well, and a wider typeface cuts
  more. The words and the icon are the browser's own parts, drawn at the text size the visitor set,
  and no padding the field could give up makes room for a month or a date with a time, so the field
  stays padded as every other field is. A page that must show a whole month on that screen asks for
  it with a select or a text field.
- A read-only text field is one line, which cannot wrap, so at 320 pixels wide with twice the text
  size and the wider spacing even a short phrase can run past its edge and be cut off, by an amount
  that depends on the typeface. A value of words is a `ValueField`, a read-only textarea the kit
  sizes to its value, so it wraps and shows whole. A screen reader may call it a text area or a
  field of many lines where it calls a read-only text field a text field.
- In Firefox before 152 and Safari before 26.2, which cannot size a field to its content, a
  `ValueField` and a read-only select are one field tall, and a long value scrolls inside it, and
  on a desktop browser it can be dragged taller by its handle.
- On a page that scrolls whole and is 18rem wide or more, the room kept for a tab bar holds a label
  on two lines. A label that wraps further can leave what the keyboard reaches partly under the bar.
  CSS cannot read its height, so the reference asks for short labels. An app's frame keeps clear of
  its tab bar at any size, since the bar has a row of its own.
- The room kept for a toast is measured as it shows and while it stays, up to five rows, so a toast
  whose message runs past five rows can leave what the keyboard reaches partly under it. The
  reference asks for a short sentence.
- F8 moves focus from anywhere on the page to a shown toast's action and back, but the kit tells a
  visitor of the key only through the action's `aria-keyshortcuts`, which NVDA and JAWS in Chromium
  and Firefox are documented to announce once focus is on the action. Nothing elsewhere on the page
  says the key exists, and a sighted keyboard or magnifier user gets no hint of it from the kit, so
  a page that wants the key known says so itself.
- With TalkBack 17.1 and Chrome 158 on a Pixel running Android 17, opening a dialog reads
  everything in it three times before it says what has focus. It does so for a modal or modeless
  `<dialog>` and a `<div role="dialog" aria-modal="true">`, with or without the kit, wherever focus
  lands, while the same text without the dialog role is read once. The kit keeps the role, which
  tells a screen reader a dialog has opened, so the repeat is a limit of that pairing a page cannot
  work around.
- A dialog the page opens inside a frame of its own origin makes only that frame inert, so Tab past
  its last control and a screen reader's reading keys reach the page around it. A page that needs
  the whole view held opens the dialog on the page.
- A press on the page stays standing as focus enters a frame inside a closed shadow root from a
  heard frame, or a frame the page is writing with `open()`, so a view that arrives then can take
  focus from a field the visitor moved to inside that frame. A press inside a frame of another
  origin, or inside a frame in a closed shadow root, brings no focus to the view it opens, so the
  visitor stays where they were. The reference's Focus on arrival gives the frames the kit hears and
  those it cannot.
- The kit hears the presses inside a closed shadow root only once it has read focus there, so the
  first press in a widget whose closed root it has not read brings no focus to the view it opens,
  and the next press does. A form a script submits inside an open shadow root that focus has not
  entered, that no key or click has passed through and that holds no node the kit reads focus
  through counts as no press either, and so does one inside an open shadow root within a closed
  root the kit has not read focus in, so the view it brings takes no focus.
- Back and Forward bring focus to a view only in browsers with the Navigation API, which are Chrome
  and Edge 102 and later, Firefox 147 and later, and Safari 26.2 and later on macOS, iOS and iPadOS.
  Every browser on iOS and iPadOS uses the system's Safari engine, so on a phone kept on iOS 18 none
  of them brings focus on Back. There focus stays where the browser leaves it, which after a router
  swaps the view is usually the page's body, and a screen reader says nothing of the change. A page
  that serves those browsers can say the new view on its status line.
- A Back control on the page that goes back more than a tenth of a second after its press, as after
  a save or an animation, brings no focus to a view drawn for the first time, since the kit cannot
  tell that Back from the browser's own. There focus stays where the browser leaves it, so a page
  whose control goes back late moves focus itself, with `moveFocus` once the view is drawn.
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
- Without script, Chromium and Safari leave a link or a button in a table's frame where it is when
  the keyboard reaches it partly in view. The frame's room at its end brings in one with no more
  than a target's width showing, and `attachTable` brings in the rest.
- Safari focuses a pressed button only where it has a tabindex, so the kit gives an attached
  panel's button and its corner Close `tabindex="0"` where the page set none, and the panel
  `tabindex="-1"`, so a press anywhere in it leaves focus in it. In Safari's default settings those
  buttons are then stops for Tab where the page's other buttons are not, as with the libraries that
  give their buttons a tabindex. TalkBack and VoiceOver on iOS are walked on a device before a
  release that changes a panel, since a panel that takes focus may be read as one stop.
- Safari 17 does not let the keyboard reach a link with no width, so Option+Tab, or Tab with
  Safari's setting to reach each item, passes a `dk-hidden-until-focus` link while it is hidden. A
  screen reader still reads it in its place and follows it, and Safari 18 and later reach it by the
  keyboard. That leaves Macs kept on macOS 12, whose last Safari is 17.6, and iPads kept on
  iPadOS 17. The class is for a link that repeats a way the page already shows, so nothing on the
  page goes out of reach.
- Chrome 125 to 133 lets a page refuse a dialog's close only once, so a dialog attached to stay
  closes on a second Escape or Back there. Chrome 134 and later keep it open by its `closedby`
  attribute.
- The browser tests run in Chromium, and the specs listed in
  [`playwright.config.ts`](../playwright.config.ts) run in WebKit and the current Firefox as well,
  and the file gives the reason each runs there. What Firefox 126 lacks at the floor is known from
  its documented support rather than from a test here.
- No blocking test runs a screen reader. What one would announce is checked through the names, roles
  and states the browser gives it, and a status line through each message added to it, the same
  words said twice put in twice. A VoiceOver workflow of its own hears two pages on a Mac on each
  push to main and reports without blocking, and the screen readers themselves are walked by hand,
  as [Checked by hand](#checked-by-hand) records.
- The criteria a tool cannot judge, such as whether a heading describes its section or a link's
  words say where it leads, are held by no test here.
- A page that sets its own palette answers for the contrast of its own pairings.

## Reporting a barrier

If something in the kit or its site is hard or impossible to use, open an issue with the [bug
template](https://github.com/jasonsdevspace/design-kit/issues/new?template=3-bug.md). Say what you
were trying to do, on which page or with which component, and the browser and any assistive
technology you use. The acceptance criteria and the Effort field are for whoever fixes it, and can
be left empty. It is handled as a bug. A barrier that is also a security issue goes to the [security
policy](../.github/SECURITY.md) instead.
