# Checking by hand

A hand walk is written to the checklist below, walked by its piece's steps and kept in this folder,
in the piece's file. The [accessibility statement](../ACCESSIBILITY.md#checked-by-hand) says what
is walked by hand and why.

## How a hand walk is written

A hand walk takes the shape of the W3C's [ARIA-AT](https://aria-at.w3.org/) tests, kept small, so a
second walker can repeat it and a later walk can be compared with it. Each piece under [Steps to
check by hand](#steps-to-check-by-hand) is written as walks, each a question and the steps that
answer it, and each time a walk is walked it is kept as a block in the piece's file.

### Which readers walk

Each release walks the steps of every piece it changes with VoiceOver in Safari on an iPhone or an
iPad, TalkBack in Chrome on an Android phone and VoiceOver in Safari on macOS. These follow WebAIM's
2026 survey of screen reader users, where VoiceOver and TalkBack carry nearly all use on phones, and
VoiceOver with Safari is the pairing that walks WebKit. JAWS in Chrome, NVDA in Chrome, NVDA in
Firefox and a walk of every piece on both phones are walked from time to time, as the project's
owner decided on December 13, 2026, and a JAWS or NVDA walk kept as untestable never holds a
release. A dialog and a sheet, a side panel with its Clear, a toast with Undo, a copy button on a
provider's line, a row of tabs and a theme switch in a footer are each walked once with NVDA in
Chrome, so a later walk has a first block to be compared with, and from time to time after it.

### The checklist

Before the first step:

- **The question.** The walk names the one question it answers. A walk's name is kept as written,
  and a reworded question is a new walk.
- **The build.** A walk for a release installs a pack of the commit under review in the page's
  folder, as [the steps](#steps-to-check-by-hand) show, and the block's Kit and Commit name the
  version that pack holds and the commit it was packed from, since a pack's version alone does not
  tell unreleased code from the version npm published. A walk on a published version, such as on a
  site that installs design-kit from npm, names the version and the commit its tag names. The block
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
  Android and Safari's Web Inspector for an iPhone, an iPad or a Mac, the focus logger below, the
  reader's own words, or a delay long enough to see on screen, such as links that stay 3 seconds
  after a press.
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

A piece's file in this folder is named for the piece's heading here, and the whole site's walks are
kept in `every-piece.md`. A file holds a section for each walk, under the walk's name as written
here or, for the whole site's walks, a name of their own, with a block for each time it was walked,
oldest first. A block's heading gives the date, the reader, the browser, the system and the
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
            const region = node?.closest('[role=status], [role=alert], [role=log], [aria-live]');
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

Each page loads design-kit from the `node_modules` of the folder it is served from. For a release
walk that is a pack of the commit under review, not the version npm last published, built and packed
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
read. It is served from a folder with design-kit installed, such as with `npx vite --host`, so the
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

Its walks are kept in [its file](a-part-named-by-its-loading-line.md).

- **The name in the browser's tree before and after the answer.** It answers whether the article is
  named by its loading line while it waits and by its heading once the content is drawn. It is
  walked with no reader, in Firefox's Accessibility Inspector and in Xcode's Accessibility Inspector
  pointed at Safari. A browser test reads the same names from Chrome's own tree.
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
page's function twice, three seconds apart. It is served from a folder with design-kit installed,
such as with `npx vite --host`, so the phones reach it too.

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

### A copy button on a provider's line

The page is a React screen under `StatusProvider`, which draws the page's one status line. It holds
two commands, each with a copy button that speaks through a `useStatus` call of its own, as the
reference shows it. It is served from a folder that also has React installed, with
`npm install react react-dom`, such as with `npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Commands</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main id="main-content" tabindex="-1" class="dk-page"></main>
        <script type="module">
            import { attachCopyButton } from '@jasonsdevspace/design-kit/controls';
            import {
                CopyButton,
                StatusProvider,
                useStatus,
            } from '@jasonsdevspace/design-kit/react';
            import { createElement as h, Fragment, useEffect, useRef } from 'react';
            import { createRoot } from 'react-dom/client';

            // A page served over plain http, as the phones reach it, has no clipboard, so one that
            // takes the words stands in and the button says Copied there too.
            if (!navigator.clipboard) {
                Object.defineProperty(navigator, 'clipboard', {
                    value: { writeText: () => Promise.resolve() },
                });
            }

            const Command = ({ name, words, after }) => {
                const block = useRef(null);
                const button = useRef(null);
                const say = useStatus();
                useEffect(
                    () => attachCopyButton(button.current, { source: () => block.current, say }),
                    [say]
                );
                return h(
                    Fragment,
                    null,
                    h('p', null, h('code', { ref: block }, words)),
                    h(CopyButton, { name, ref: button }),
                    h('p', null, after)
                );
            };

            createRoot(document.querySelector('main')).render(
                h(
                    StatusProvider,
                    null,
                    h('h1', null, 'Commands'),
                    h(Command, {
                        name: 'install command',
                        words: 'npm install',
                        after: 'Run it once.',
                    }),
                    h(Command, {
                        name: 'build command',
                        words: 'npm run build',
                        after: 'Run it after each change.',
                    })
                )
            );
        </script>
    </body>
</html>
```

Browser tests hold the words put on the line and what each takes the place of, so these walks ask
only what the reader says and where its cursor stands. The reader's words are written down as they
are heard, and the walks need no focus logger and no inspector. The button's own name reads Copied
in place of Copy for 2 seconds after a press. A reader that says `Copied install command`, or the
name again as it goes back to Copy, is no fault, and that is noted under side effects. Only the
line's own `Copied.` is counted.

- **A copy heard once.** It answers whether a copy is heard once on the provider's line, and leaves
  the reader where it was.
    - **Before.** The page loaded, NVDA's screen layout off, by NVDA+V, and the reader on the first
      copy button, heard as `Copy install command, button`.
    - **Press Copy install command.** Logged: the reader's words. MUST: the button shows Copied.
      MUST: the reader says `Copied.` once.
    - **Wait 5 seconds.** Logged: the reader's words. MUST: `Copied.` is not said again, and the
      button shows Copy.
    - **Move on once.** Logged: the reader's words. MUST: the reader says `Run it once.`, so its
      cursor stayed on the button.
    - **After.** The words written down hold `Copied.`, where they held none, and the reader is on
      `Run it once.`, where it was on the button.
- **Another button heard on the same line.** It answers whether a second copy button on the line is
  heard with the same words as the first.
    - **Before.** After the walk above, the reader on the second copy button, heard as
      `Copy build command, button`.
    - **Press Copy build command.** Logged: the reader's words. MUST: that button shows Copied, and
      the first still shows Copy. MUST: the reader says `Copied.` once.
    - **After.** The words written down hold `Copied.` twice, where they held it once.

### An answer to a press

The page is the reference's answer to a press in plain script: a button, and under it a callout
with no role that each press fills with the store's answer, `Only 2 are left.`, while the page says
`Error: Only 2 are left.` on the screen's status line from the press. The answer is the same for
every press. Loaded with `?described` after its address, it names the callout as the button's
description from the first answer on. It is served from a folder with design-kit installed, such as with
`npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <title>Reserve</title>
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main>
            <h1>Ceramic mug</h1>
            <button type="button" class="dk-button" id="reserve">
                <span class="dk-button-label">Reserve one</span>
            </button>
            <div class="dk-callout dk-callout-danger" id="answer" hidden>
                <div class="dk-callout-body">
                    <span class="dk-visually-hidden">Error:</span>
                    <span id="shown"></span>
                </div>
            </div>
            <p>Ships in two days.</p>
            <div
                class="dk-visually-hidden screen-status"
                role="log"
                aria-relevant="additions"
            ></div>
        </main>
        <script type="module">
            import { attachStatus } from '@jasonsdevspace/design-kit/controls';

            const say = attachStatus(document.querySelector('.screen-status'));
            const button = document.querySelector('#reserve');
            const callout = document.querySelector('#answer');
            const shown = document.querySelector('#shown');
            const described = new URLSearchParams(location.search).has('described');
            // The store's answer, the same for every press.
            const ask = () => Promise.resolve({ taken: false, words: 'Only 2 are left.' });
            button.addEventListener('click', async () => {
                const answer = await ask();
                callout.hidden = false;
                // Described only once the callout shows, as a page that draws it with the answer.
                if (described) button.setAttribute('aria-describedby', 'answer');
                shown.textContent = answer.words;
                say(`${answer.taken ? 'Success:' : 'Error:'} ${answer.words}`);
            });
        </script>
    </body>
</html>
```

- **The same answer heard for each press.** It answers whether the same answer to a second press is
  heard again, once for each press.
    - **Before.** The page loaded with the focus logger pasted, no callout in sight, and the reader
      on Reserve one, heard as `Reserve one, button`.
    - **Press Reserve one,** with VO-Space on macOS, a double tap on a phone or Enter in NVDA or
      JAWS. Logged: a `log "Error: Only 2 are left."` line and the reader's words. MUST: the answer
      is said once, starting with `Error`.
    - **Wait 3 seconds.** Logged: the reader's words. MUST: nothing is said again.
    - **Press Reserve one.** Logged: a second `log "Error: Only 2 are left."` line and the reader's
      words. MUST: the answer is said once more, in the same words, and never twice for the one
      press.
    - **After.** The focus log holds two `log "Error: Only 2 are left."` lines, where it held none,
      and the callout is in sight, where it was not.
- **Two presses within a second.** It answers whether an answer is heard whole where a second press
  follows the first at once.
    - **Before.** As in the walk above, the reader on Reserve one.
    - **Press Reserve one twice within a second.** Logged: each `log "Error: Only 2 are left."`
      line and the reader's words. MUST: the answer is said once or twice, never cut off and never
      more than twice.
    - **After.** The focus log holds one or two more `log` lines than before.
- **The callout read in its place.** It answers whether the callout is read once, with its tone's
  word, as a visitor reads on from the button.
    - **Before.** After the first walk, the reader on Reserve one.
    - **Move to the next item,** with VO-Right on macOS, a swipe right on a phone or the down arrow
      in NVDA. Logged: the reader's words and how many moves they took. MUST: the reader says
      `Error:` and then `Only 2 are left.`, each once, in one move or two.
    - **After.** The reader's place is the callout, where it was the button.
- **Nothing but the answer on a press.** It answers whether a press says the answer alone and leaves
  the reader on the button.
    - **Before.** After the walk above, the reader on the callout.
    - **Move back to Reserve one,** with VO-Left on macOS, a swipe left on a phone or the up arrow
      in NVDA. Logged: the reader's words, `Reserve one, button`.
    - **Press Reserve one.** Logged: a `log "Error: Only 2 are left."` line and the reader's words.
      MUST: nothing but the answer is said, once. MUST: the reader's cursor stays on the button.
    - **After.** The focus log holds one more `log` line than before.
- **A button the callout describes.** It answers whether a button described by the callout says the
  answer a second time for a press, as its description, which is why the reference names no callout
  as its button's description. The first walk is walked again on the page loaded with `?described`,
  the description kept as the setting the walk varies, with the same Before and After. It is walked
  in NVDA in Firefox beside the readers above, since NVDA reads a changed description of the control
  that has focus and Firefox tells it of one. Logged: how many times the answer is said for each
  press, in each reader.

### A live callout that arrives with its words

The page ends a race on a press and draws the result in a live callout that arrives with its words,
with a button in its actions, above a Start over button that takes the result away again. For a
tenth of a second the words are on the screen and the callout's live region is empty, and then the
region takes them. Loaded with `?alert` after its address, the callout is an alert and not a status.
Loaded with `?focus`, the press also sends focus to Start over, and `?alert&focus` does both. Loaded
with `?detail` or `?actions`, the callout holds only a detail or only the button, with no message.
No page of design-kit.dev draws a live callout this way, so the steps are walked on this page, on a
pack or on a version from npm. It is served from a folder that also has React installed, with
`npm install react react-dom`, such as with `npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <title>The race</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main id="root"></main>
        <script type="module">
            import { Button, Callout, useFocusAfterDraw } from '@jasonsdevspace/design-kit/react';
            import { createElement as h, useState } from 'react';
            import { createRoot } from 'react-dom/client';

            const asked = new URLSearchParams(location.search);
            const live = asked.has('alert') ? 'alert' : 'status';
            const part = ['detail', 'actions'].find((name) => asked.has(name));
            const actions = h(Button, null, 'Show the log');
            const result = {
                detail: { detail: h('p', null, 'The store kept three.') },
                actions: { actions },
                message: { actions, children: 'One buyer got the last unit.' },
            }[part ?? 'message'];

            const Race = () => {
                const [ended, setEnded] = useState(false);
                const focusNext = useFocusAfterDraw();
                const end = () => {
                    setEnded(true);
                    if (asked.has('focus')) focusNext('over');
                };
                return h(
                    'div',
                    { className: 'dk-stack' },
                    h('h1', null, 'The race'),
                    h(Button, { onClick: end }, 'End the race'),
                    ended && h(Callout, { tone: 'success', live, ...result }),
                    h(Button, { id: 'over', onClick: () => setEnded(false) }, 'Start over')
                );
            };

            createRoot(document.querySelector('#root')).render(h(Race));
        </script>
    </body>
</html>
```

These walks are walked in NVDA in Firefox and in Chrome beside the readers above, since each browser
tells a reader of words added to a region in its own way. The live callout's role is kept as the
setting the walk varies, first as a status and then with `?alert`. Where a step expects a `status`
line in the log, the page loaded with `?alert` logs an `alert` line.

- **The words heard once as the callout arrives.** It answers whether the result is read once, and
  not a second time as the painted words give way to the region's.
    - **Before.** The page loaded with the focus logger pasted, no callout in sight, and the reader
      on End the race, heard as `End the race, button`.
    - **Press End the race,** with VO-Space on macOS, a double tap on a phone or Enter in NVDA or
      JAWS. Logged: the lines `status "Success:"` and `status "One buyer got the last unit."`, and
      the reader's words. MUST: the reader says `Success:` and then `One buyer got the last unit.`,
      each once.
    - **Wait 3 seconds.** Logged: the reader's words. MUST: nothing is said again.
    - **After.** The callout is in sight, where it was not, and the focus log holds each `status`
      line once, where it held none. MUST: Start over moved down once as the callout arrived, and
      did not move again.
- **The callout read in its place.** It answers whether the words are met once by a visitor who
  reads on, and whether the button in the actions can be used once they are read.
    - **Before.** After the walk above, the reader on End the race.
    - **Move to the next item,** with VO-Right on macOS, a swipe right on a phone or the down arrow
      in NVDA. Logged: the reader's words and how many moves they took. MUST: the reader says
      `Success:` and then `One buyer got the last unit.`, each once, in one move or two.
    - **Move on once.** Logged: the reader's words. MUST: the reader says `Show the log` as a
      button.
    - **Move on once.** Logged: the reader's words. MUST: the reader says `Start over` as a button.
    - **After.** The reader's place is Start over, where it was End the race.
- **Focus on a control below as the callout arrives.** It answers whether the words are still heard
  where the same press moves focus, and whether the control below stays where focus put it. The page
  is loaded with `?focus`.
    - **Before.** The page loaded with the focus logger pasted, no callout in sight, the reader on
      End the race, and DOM focus on End the race or on nothing.
    - **Press End the race.** Logged: a `button "End the race"` line first in some readers, a
      `button#over "Start over"` line, then the two `status` lines, and the reader's words. MUST:
      the reader says Start over once. MUST: `One buyer got the last unit.` is said no more than
      once. SHOULD: it is said, before Start over or after it.
    - **Wait 3 seconds.** Logged: the reader's words. MUST: nothing is said again.
    - **Press Shift+Tab, where there is a keyboard,** with Option held in Safari. MUST: DOM focus is
      on Show the log.
    - **After.** DOM focus is on Start over after the press, where it was on End the race or on
      nothing, and where there is a keyboard it is on Show the log after Shift+Tab. MUST: Start over
      stayed in sight and still from the moment it took focus.
- **A callout with only a detail or only actions.** It answers whether a live callout with no message
  is still read in its place, and says nothing as it arrives. It is walked twice, with the page
  loaded with `?detail` and then with `?actions`.
    - **Before.** The page loaded with the focus logger pasted, no callout in sight, and the reader
      on End the race.
    - **Press End the race.** Logged: the reader's words, and no `status` line. MUST: the reader says
      none of the callout's words, since it has no message to announce.
    - **Move to the next item,** with VO-Right on macOS, a swipe right on a phone or the down arrow
      in NVDA. Logged: the reader's words and how many moves they took. MUST: the reader says
      `The store kept three.` once with `?detail`, and `Show the log` as a button with `?actions`. A
      stop on the empty region before it is noted under side effects.
    - **Move on once.** Logged: the reader's words. MUST: the reader says `Start over` as a button.
    - **After.** The callout is in sight, where it was not, and the reader's place is Start over,
      where it was End the race. MUST: the room over the detail or the button is no larger than the
      room under it.

### A stepper after a wrong value

The page is one stepper with a hint, which holds 5 and takes 1 to 10, attached with `attachStepper`.
A value past its limit has its error drawn between the hint and the stepper, which moves the
stepper's buttons down. It is served from a folder with design-kit installed, such as with
`npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Seats</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main class="dk-page">
            <h1>Seats</h1>
            <div class="dk-field">
                <label class="dk-field-label" for="players" id="players-label">Players</label>
                <p class="dk-field-hint" id="players-hint">
                    Everyone at the table, the dealer too.
                </p>
                <p class="dk-field-error dk-stepper-range" id="players-range" hidden="">
                    <span class="dk-visually-hidden">Error:</span>
                    Enter a whole number from 1 to 10.
                </p>
                <div class="dk-stepper" role="group" aria-labelledby="players-label">
                    <button
                        type="button"
                        class="dk-button dk-stepper-down"
                        aria-controls="players"
                        hidden=""
                    >
                        <span aria-hidden="true">−</span>
                        <span class="dk-visually-hidden">Lower Players</span>
                    </button>
                    <input
                        class="dk-input dk-stepper-value"
                        type="number"
                        inputmode="numeric"
                        min="1"
                        max="10"
                        step="1"
                        id="players"
                        aria-describedby="players-hint"
                        value="5"
                    />
                    <button
                        type="button"
                        class="dk-button dk-stepper-up"
                        aria-controls="players"
                        hidden=""
                    >
                        <span aria-hidden="true">+</span>
                        <span class="dk-visually-hidden">Raise Players</span>
                    </button>
                    <span class="dk-visually-hidden dk-stepper-limits" id="players-limits"></span>
                    <span
                        class="dk-visually-hidden dk-stepper-status"
                        role="log"
                        aria-relevant="additions"
                    ></span>
                </div>
            </div>
        </main>
        <script type="module">
            import { attachStepper } from './node_modules/@jasonsdevspace/design-kit/dist/controls.js';
            attachStepper(document.querySelector('.dk-stepper'));
        </script>
    </body>
</html>
```

The first walk and the last are walked with no reader, in Safari on an iPhone or an iPad and in
Chrome on an Android phone, and the second with VoiceOver and with TalkBack there. The stepper's own
line is a `log`, so the focus logger writes its words as `log` lines.

Each walk also pastes these lines after the focus logger, once after each load. They log when the
browser tells the page that the value typed was changed, and that Players lost focus, which each
phone does at a time of its own. `attachStepper` fires a `change` of its own on a press, before the
press's words are put in, so the lines log only the events the browser fired itself, whose
`isTrusted` is true:

```js
for (const type of ['change', 'blur']) {
    document.querySelector('#players').addEventListener(type, (event) => {
        if (!event.isTrusted) return;
        window.focusLog.push(type);
        console.log(type);
    });
}
```

- **A tap on a step button after a value past the limit.** It answers whether the first tap lands
  where the value typed before it was wrong.
    - **Before.** The page loaded with the focus logger and the lines above pasted, 5 in Players and
      no error on the screen.
    - **Tap Players, delete the 5 and type 99.** Logged: an `input#players` line. MUST: no error is
      drawn yet, and the keyboard is still open.
    - **Tap the button for less once,** with the keyboard still open. Logged: whether a `change`
      line comes before the press's words, whether the keyboard closes, and `log "10, the most"`.
      MUST: Players holds 10 after that one tap. MUST: no error is drawn, during the tap or after
      it, and no `Error:` line is logged. Where no `change` line comes first, the tap met no waiting
      error, and the block says so under side effects.
    - **After.** Players holds 10, where it held 5, and the button for more is drawn off.
- **The same press by a reader.** It answers whether the new value is heard, and heard alone.
    - **Before.** The page loaded again with the focus logger and the lines above pasted, the reader
      on Players, 5 in it and no error on the screen.
    - **Double tap Players, delete the 5 and type 99.** Logged: the reader's words. MUST: no error is
      drawn yet.
    - **Move to Lower Players,** by touching the button with the keyboard left open, since swipes
      after typing move along the keyboard's keys. Logged: the reader's words, whether the keyboard
      closes, and whether a `change` line comes. Where one comes here, Players lost focus before any
      press, so an error drawn and said now is right.
    - **Double tap once.** Logged: `log "10, the most"` and the reader's words. MUST: Players holds
      10 after that one double tap. MUST: the reader says `10, the most`, once. SHOULD, where no
      `change` line came as the reader moved: the reader says no error, before it or after it.
    - **After.** Players holds 10, where it held 5, and no error is on the screen.
- **A long press on the hint after a value past the limit.** It answers whether the error waits for
  the press to end, and is then shown and said once.
    - **Before.** The page loaded again with the focus logger and the lines above pasted, 5 in
      Players and no error on the screen.
    - **Tap Players, delete the 5 and type 99.** Logged: an `input#players` line. MUST: no error is
      drawn yet.
    - **Long press the hint,** Everyone at the table, the dealer too, until the browser selects a
      word or opens its menu, and let go. Logged: whether the error is drawn while the finger is
      down.
    - **Dismiss what opened,** with a tap on the empty page under the stepper, and where the
      keyboard is still open, close it with its Done or check key, or with Back on Android. Logged:
      whether a `change` and a `blur` line came, and at which step. By now the log holds a `log`
      line with `Players: Error:` and `Enter a whole number from 1 to 10.` MUST, where a `change`
      line was logged: the error is on the screen, drawn once. Where none was logged, the browser
      never told the page, so this MUST and the next are untestable, and the block says so.
    - **Wait 3 seconds.** MUST: the log holds the error's line once, and the error stands as it did.
    - **After.** Players holds 99 with its error over it, where it held 5 with none.

### A failure with Try again

The page is the reference's products, drawn under a `StatusProvider`. Its first load fails after a
second, and `?retry=quick` after its address sets the retry's load to work after 200ms, where it
otherwise works after 2 seconds. A load that works finds 3 products. It is served, such as with
`npx vite --host` so the phones reach it too, from a folder with design-kit installed, React added
with `npm install react react-dom`, and `products.tsx` copied from the reference beside the page:

```html
<!doctype html>
<html lang="en">
    <head>
        <title>Shop</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main>
            <h1>Shop</h1>
            <div id="root"></div>
        </main>
        <script type="module" src="/products-page.tsx"></script>
    </body>
</html>
```

The module entry, `products-page.tsx`:

```tsx
import { StatusProvider } from '@jasonsdevspace/design-kit/react';
import { createRoot } from 'react-dom/client';

import { Products } from './products';

const quick = new URLSearchParams(location.search).get('retry') === 'quick';
let first = true;

const load = () =>
    new Promise<readonly string[]>((resolve, reject) => {
        const failing = first;
        first = false;
        if (failing) setTimeout(reject, 1000);
        else setTimeout(() => resolve(['Tea', 'Coffee', 'Cocoa']), quick ? 200 : 2000);
    });

const root = document.querySelector('#root');
if (root)
    createRoot(root).render(
        <StatusProvider>
            <Products load={load} />
        </StatusProvider>
    );
```

Each walk is on VoiceOver with Safari on macOS and on an iPad, and TalkBack with Chrome on a Pixel.

- **A retry that loads.** It answers whether a retry that loads is heard as the heading and then the
  result, each once. The page is loaded with no `?retry`.
    - **Before.** The page loaded with the focus logger pasted, the failure shown, and the reader on
      Try again.
    - **Press Try again.** Logged: the reader's words. MUST: the log shows one `h2` line and no
      second, and one `log "3 products are shown."` line. MUST: the heading is said once. MUST:
      `3 products are shown.` is said once and in full, after the heading.
    - **After.** The 3 products drawn, where the failure was shown, and DOM focus on the heading,
      where it was on Try again.
- **A quick retry.** It answers whether a retry that loads while the heading is still being said
  leaves both heard whole. The page is loaded with `?retry=quick`.
    - **Before.** As above.
    - **Press Try again.** Logged: the reader's words. MUST: the log shows one `h2` line and no
      second, and one `log "3 products are shown."` line. MUST: the heading is said once and in
      full, then `3 products are shown.` once and in full.
    - **After.** As above.

### A waiting line drawn with the first HTML

The page is the reference's three waiting lines, each a status of its own, at its waits of 400ms, 5
seconds and 20, under a heading. Its script takes the statuses out and draws a product 30 seconds
after it starts, in one change. It is served from a folder with design-kit installed, such as with
`npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <title>Store</title>
        <meta name="viewport" content="width=device-width" />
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
- **The page's own line with script off.** It answers whether the `<noscript>` line shows and is
  read with script off. It is walked in each browser. That no waiting line shows or is read there is
  held by a browser test.
    - **Before.** JavaScript turned off, seen in the browser's settings, and the page not loaded.
    - **Load the page.** MUST: the `<noscript>` line shows.
    - **Move on to the line after the heading,** with the reader's next item command. Logged: the
      reader's words. MUST: the reader says `The store needs JavaScript.`.
    - **After.** The `<noscript>` line shown, where nothing showed before.

NVDA and JAWS read a page into a view of their own once it has loaded, so there a line may be read
in place rather than said as it shows, which the second walk allows.

#### Try again after a first load fails

The page is the reference's basket, hydrated over the first HTML the server drew for it: an HTML
file holding the basket's `renderToString` output, with the `useId` ids the client draws, and a
module entry that calls `hydrateRoot` on `Basket`. Its first load fails after a second, and
`?retry=slow`, `?retry=quick` or `?retry=fail` after its address sets how the retry's load ends:
working after about 2 seconds, working after 200ms, before the first line's 400ms wait, or failing.
A load that works finds 3 items in the basket. It is served, such as with `npx vite --host` so the
phones reach it too, from a folder with design-kit installed, React added with
`npm install react@19.3.1 react-dom@19.3.1` (the version the markup was taken from), and
`basket.tsx` copied from the reference beside the page. The markup inside the root is kept on one
line as the server wrote it, since hydration meets every space and line break a formatter adds as
text the client did not draw, and React then draws the root again, so the statuses would be new ones
that wait from the start:

<!-- prettier-ignore -->
```html
<!doctype html>
<html lang="en">
    <head>
        <title>Store</title>
        <meta name="viewport" content="width=device-width" />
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
            <div id="root"><div class="dk-visually-hidden" role="log" aria-relevant="additions"></div><section aria-labelledby="_R_2_"><h2 id="_R_2_" tabindex="-1">Basket</h2><div data-empty="" class="dk-callout dk-callout-danger"><div class="dk-callout-body" role="alert"></div></div><div class="dk-waiting" role="status"><p class="dk-loading">Preparing the store.</p></div><div class="dk-waiting first-visit" role="status"><p class="dk-loading">A first visit takes longer, while the store is set up in this browser.</p></div><div class="dk-waiting stalled" role="status"><p class="dk-loading">This is taking longer than it should. Reload the page to try again.</p></div><noscript><p class="dk-muted">The store needs JavaScript. Turn it on in this browser and reload the page.</p></noscript></section></div>
        </main>
        <script type="module" src="/basket-page.tsx"></script>
    </body>
</html>
```

The module entry, `basket-page.tsx`:

```tsx
import { StatusProvider } from '@jasonsdevspace/design-kit/react';
import { hydrateRoot } from 'react-dom/client';

import { Basket } from './basket';

const retry = new URLSearchParams(location.search).get('retry');
let first = true;

const load = () =>
    new Promise<number>((resolve, reject) => {
        const failing = first || retry === 'fail';
        first = false;
        if (failing) setTimeout(reject, 1000);
        else setTimeout(() => resolve(3), retry === 'quick' ? 200 : 2000);
    });

const root = document.querySelector('#root');
if (root)
    hydrateRoot(
        root,
        <StatusProvider>
            <Basket load={load} />
        </StatusProvider>
    );
```

Each walk is on VoiceOver with Safari on macOS and on an iPad, and TalkBack with Chrome on a Pixel.

- **A retry that waits.** It answers whether a retry that waits is heard as the heading, the first
  waiting line and the result, each once. The page is loaded with `?retry=slow`.
    - **Before.** The page loaded with the focus logger pasted, the failure shown, and the reader on
      Try again. The console shows no hydration warning, and the `h2`'s id in the inspector matches
      the markup's.
    - **Press Try again.** Logged: the reader's words. MUST: the log shows one `h2` line and no
      second, and one `log "Your basket has 3 items."` line. MUST: the heading is said once. MUST:
      `Preparing the store.` is said once. MUST: `Your basket has 3 items.` is said once and in
      full. MUST: no waiting words are said after it. A waiting line cut off by the result passes.
    - **After.** The basket drawn and every line gone, where the failure was shown.
- **A quick retry.** It answers whether a retry that ends before any line shows is heard as the
  heading and the result, with no waiting line. The page is loaded with `?retry=quick`.
    - **Before.** As above.
    - **Press Try again.** Logged: the reader's words. MUST: the log shows one `h2` line and no
      second, and one `log "Your basket has 3 items."` line. MUST: the heading is said once, then
      the result once and in full. MUST: no waiting line is said.
    - **After.** As above.
- **A retry that fails.** It answers whether a retry that fails reads the failure once, and leaves
  Try again one move from the heading. The page is loaded with `?retry=fail`.
    - **Before.** As above.
    - **Press Try again.** Logged: the reader's words. MUST: the log shows one `h2` line and no
      second, one `alert` line and no `log` line. MUST: the failure is read once and in full. A
      heading cut off by the alert passes. MUST: no waiting words and nothing on the status line
      are said after the failure.
    - **Move on from the heading,** with Tab on the Mac and a swipe right on the iPad and the Pixel.
      Logged: the reader's words. MUST: Tab reaches Try again. MUST: on the phones the reader says
      the failure's title, then `Check your connection.`, then Try again as a button, one swipe
      each.
    - **After.** The failure shown again, a second `alert` line in the log, and DOM focus on the
      heading after the press, where it was on Try again, and on Try again after Tab on the Mac.

### A waiting line in a kept room

The page is the one above with the three waiting lines in a `dk-room` after a copy of the basket the
script draws, in a part with no `aria-busy`, and the `<noscript>` line after the room. Each status
is out of flow until its wait, then comes into flow and takes the earlier one's place in sight. Its
script puts the basket in the room in place of the copy and the statuses 60 seconds after it
starts, in one change, so a walk on a phone ends before it comes. Each pairing walks the page above,
without a room, in the same sitting, as the baseline the room is judged against. It is served as
the page above is:

```html
<!doctype html>
<html lang="en">
    <head>
        <title>Store</title>
        <meta name="viewport" content="width=device-width" />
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
            <section aria-labelledby="store-basket">
                <h2 id="store-basket">Basket</h2>
                <div class="dk-room">
                    <div class="dk-room-copy" aria-hidden="true" inert>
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
                </div>
                <noscript>
                    <p class="dk-muted">
                        The store needs JavaScript. Turn it on in this browser and reload the page.
                    </p>
                </noscript>
            </section>
        </main>
        <script type="module">
            setTimeout(() => {
                const room = document.querySelector('.dk-room');
                room.innerHTML =
                    '<dl class="dk-terms"><div><dt>Items</dt><dd>One mug</dd></div>' +
                    '<div><dt>Delivery</dt><dd>Free on orders over $40</dd></div></dl>';
            }, 60000);
        </script>
    </body>
</html>
```

- **Each line heard once as it shows.** It answers whether each waiting line in the room is said
  once as it shows, and never again as the next one takes its place or the basket draws. It is
  walked with NVDA in Firefox and in Chrome, JAWS in Chrome, VoiceOver in Safari on macOS and on an
  iPhone, and TalkBack in Chrome on a Pixel. NVDA with Firefox is the most at risk, since a frame
  rebuilt as a status comes into flow may make a reader say a line twice or not at all.
    - **Before.** The reader on the browser's address bar, the page not loaded, and for NVDA its
      Automatic Say All on page load off, seen in its Browse Mode settings.
    - **Load the page,** and leave the reader where it lands.
    - **Wait 65 seconds.** Logged: the reader's words. MUST: the first line is said once, as it
      shows or read in place, never both. MUST: the second and the third line are each said once as
      they show, at 5 seconds and 20. MUST: as each shows, only the new line's words are said, never
      an earlier line's again. MUST: nothing is said as the basket draws.
    - **After.** The basket drawn in the room and every line gone, where none showed before.
- **A line under the reader's place as the next one shows.** It answers, on a phone, what a reader
  resting on a waiting line does as the next line takes its place. It is walked with VoiceOver on
  an iPhone and TalkBack on a Pixel.
    - **Before.** The page not loaded.
    - **Load the page.**
    - **Swipe right until the reader says `Preparing the store.`,** before 5 seconds. Logged: the
      reader's words at each swipe.
    - **Wait until 25 seconds after the load.** Logged: the reader's words, and where its highlight
      stands as each later line shows. MUST: each new line is said once. Logged: whether the earlier
      line is said again, and whether the highlight leaves the screen.
    - **Swipe right until the reader says `This is taking longer than it should.`** Logged: the
      reader's words at each swipe. MUST: the line is reached, with the second line passed on the
      way.
    - **After.** The third line in sight, where the first was.
- **The page's own line with script off.** It answers whether the `<noscript>` line after the room
  shows and is read with script off. It is walked in each browser. That no copy and no waiting line
  shows or is read there is held by a browser test.
    - **Before.** JavaScript turned off, seen in the browser's settings, and the page not loaded.
    - **Load the page.** MUST: the `<noscript>` line shows.
    - **Move on to the line after the Basket heading,** with the reader's next item command.
      Logged: the reader's words. MUST: the reader says `The store needs JavaScript.`.
    - **After.** The `<noscript>` line shown, where nothing showed before.

### A room that keeps its copy

The page is the reference's kept room, a Device section whose `dk-room` is marked
`dk-room-keep-copy`, with its copy and its loading line, and a Power section after it. Three seconds
after Load the device is pressed, its script puts the part in place of the loading line and takes
the section's `aria-busy` away, in one change, and leaves the copy where it is. The part's words are
shorter than the copy's, so a room that gave its height back to the part would raise Power. Load
the device stands after Power, so both are in sight at once on a narrow page. It is
served from a folder with design-kit installed, such as with `npx vite --host`, so the phones reach
it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Overview</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main id="main-content" tabindex="-1" class="dk-page">
            <h1>Overview</h1>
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
            <section aria-labelledby="power">
                <h2 id="power">Power</h2>
                <p>The device restarts at two each night.</p>
            </section>
            <p><button type="button" class="dk-button" id="load">Load the device</button></p>
        </main>
        <script type="module">
            document.querySelector('#load').addEventListener('click', () => {
                setTimeout(() => {
                    const part = document.createElement('div');
                    part.className = 'dk-stack';
                    part.id = 'device-part';
                    part.innerHTML =
                        '<p>Connected to the local network.</p><dl class="dk-terms">' +
                        '<div><dt>Host</dt><dd>kvm.example.net</dd></div>' +
                        '<div><dt>Model</dt><dd>V4 Mini</dd></div></dl>';
                    document.querySelector('.dk-room .dk-loading').replaceWith(part);
                    document.querySelector('[aria-busy]').removeAttribute('aria-busy');
                }, 3000);
            });
        </script>
    </body>
</html>
```

It is walked with no reader, in Safari on macOS, Safari on an iPhone and Chrome on a Pixel. A page
320 pixels wide at twice the text size is 10rem wide, since design-kit's text and its media queries
are in rem, so the walk reads the page's width in rem and asks for 10 or less. The browser's zoom
stands in for the text size on every device, since Dynamic Type and Android's font size leave a page
sized in rem as it was. The walk's zoom is the least step that brings the page to 10rem or less,
such as 250 percent on an iPhone 390 pixels wide. Zoom is set in Safari's View menu on macOS, where
the window is then dragged in until the page reads 10rem or less, in the page menu in the address
bar on an iPhone, and in Chrome's Settings, then Accessibility, then Zoom on a Pixel. Each step that
reads the page pastes this line into the console, through the remote inspector on a phone, and logs
what it gives: the page's width in CSS pixels and in rem, the room's height and the distance from
the page's top to the Power heading:

```js
[
    innerWidth,
    innerWidth / parseFloat(getComputedStyle(document.documentElement).fontSize),
    document.querySelector('.dk-room').getBoundingClientRect().height,
    document.querySelector('#power').getBoundingClientRect().top + scrollY,
];
```

- **The height kept as the part comes.** It answers whether a room marked to keep its copy stays as
  tall once its part comes, at 320 pixels wide and twice the text size, so nothing below it moves.
    - **Before.** The page loaded at the walk's zoom and scrolled until Power and Load the device
      are both in sight. Logged: the zoom the browser's control shows, the line's four numbers and
      a screenshot. MUST: the width in rem is 10 or less.
    - **Press Load the device.**
    - **Wait 5 seconds,** with no scroll and no touch. MUST: the Power heading does not move as the
      part comes, about 3 seconds after the press.
    - **Read the page again.** Logged: the line's four numbers and a screenshot. MUST: the room's
      height and the Power heading's distance are each the same as before.
    - **Scroll up to the Device heading.** Logged: a screenshot. MUST: the part shows where the
      loading line was.
    - **After.** The part in the room, where the loading line was. The zoom is set back to 100
      percent once the walk is kept.

### A busy button's wait

The page is two of the reference's busy buttons in a row of actions, attached with `attachBusy` and
speaking on the screen's status line through the page's own function. A press marks its button
`data-busy` with its words as the save starts, and the save ends after its own time, when the page
takes the mark away and says `Saved.` on the line. Save the note's save ends after 200
milliseconds, inside the 400 milliseconds `--dk-wait` holds by default, and Save the rule's after 1
second, past it. It is served from a folder with design-kit installed, such as with
`npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Rules</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main id="main-content" tabindex="-1" class="dk-page">
            <h1>Rules</h1>
            <div class="dk-actions">
                <button type="button" class="dk-button dk-button-accent" id="note">
                    <span class="dk-button-label">Save the note</span>
                </button>
                <button type="button" class="dk-button dk-button-accent" id="rule">
                    <span class="dk-button-label">Save the rule</span>
                </button>
            </div>
            <div
                class="dk-visually-hidden screen-status"
                role="log"
                aria-relevant="additions"
            ></div>
        </main>
        <script type="module">
            import { attachBusy, attachStatus } from '@jasonsdevspace/design-kit/controls';

            const say = attachStatus(document.querySelector('.screen-status'));
            // Each save ends after a time of its own, one inside the wait and one past it.
            for (const [id, words, time] of [
                ['note', 'Saving the note.', 200],
                ['rule', 'Saving the rule.', 1000],
            ]) {
                const button = document.querySelector(`#${id}`);
                attachBusy(button, { say });
                button.addEventListener('click', () => {
                    button.dataset.busy = words;
                    setTimeout(() => {
                        delete button.dataset.busy;
                        say('Saved.');
                    }, time);
                });
            }
        </script>
    </body>
</html>
```

Browser tests hold when the words are put on the line, so these walks ask what the reader says and
what the button shows as it says it. They are walked with NVDA in Chrome, VoiceOver in Safari on
macOS and on an iPhone, and TalkBack in Chrome on a Pixel. Reduced motion is kept as the setting the
walk varies, each walk walked with it off and then on: Reduce motion in macOS's Accessibility
settings, under Display, Reduce Motion in the iPhone's, under Motion, Remove animations in the
Pixel's Accessibility settings, and Animation effects off in Windows' Accessibility settings, under
Visual effects. The setting is seen in the system's settings before the page is loaded, and
`matchMedia('(prefers-reduced-motion: reduce)').matches` in the console gives `true` with it on and
`false` with it off. A busy button is off at once, so a reader that says the button is unavailable
as it is pressed, and available again, is no fault, since the reference has the off state heard at
once, and its words are logged with the rest. The `Saved.` line is what tells a silent reader from
one that says nothing busy. Each press is logged as a screen recording with VoiceOver's caption
panel or NVDA's Speech Viewer in sight, so the words can be set beside the button's look. TalkBack's
timing comes from the stamps on its lines in `adb logcat`.

- **A quick save with nothing busy said.** It answers whether a save that ends before the wait says
  nothing busy, and shows nothing busy.
    - **Before.** The page loaded with the focus logger pasted, and the reader on Save the note,
      heard as `Save the note, button`.
    - **Press Save the note,** with VO-Space on macOS, a double tap on a phone or Enter in NVDA.
      Logged: a `log "Saved."` line, the reader's words and a screen recording with VoiceOver's
      caption panel or NVDA's Speech Viewer in sight. MUST: the reader says `Saved.` once. MUST: the
      reader never says `Saving the note.`, and the log holds no line of it. MUST: the button is
      never drawn off, gray with its three dots. SHOULD: `Saved.` is said whole, not cut off by the
      button's off state.
    - **Wait 3 seconds.** Logged: the reader's words. MUST: nothing more is said.
    - **After.** The focus log holds a `log "Saved."` line, where it held none.
- **A slow save heard as its look shows.** It answers whether a save that runs past the wait says
  its busy words once, as the button is drawn off.
    - **Before.** The page loaded again with the focus logger pasted, and the reader on Save the
      rule, heard as `Save the rule, button`.
    - **Press Save the rule.** Logged: a `log "Saving the rule."` line, a `log "Saved."` line about
      half a second after it, the reader's words and a screen recording with VoiceOver's caption
      panel or NVDA's Speech Viewer in sight. MUST: the reader says `Saving the rule.` once,
      as the button turns gray with its three dots, and never before. MUST: the reader then says
      `Saved.` once. SHOULD: `Saving the rule.` is said whole, not cut off by `Saved.`.
    - **Wait 3 seconds.** Logged: the reader's words. MUST: nothing more is said, and the button is
      drawn as it was before the press.
    - **After.** The focus log holds a `log "Saving the rule."` line and a `log "Saved."` line,
      where it held none.

### A part that keeps focus

The page draws three filters in a part `keepFocus` watches, and a results heading named by the
count. A press on a filter starts an answer that lands two seconds later, takes that filter away,
names the heading by the new count and says it on the status line, all in one change, as a search
answer does. Focus then goes to the results heading. It is served from a folder with design-kit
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

Its walks are kept in [its file](a-part-that-keeps-focus.md). Beside the readers each release
walks, the first two walks are walked with NVDA in Chrome, on the owner's call of December 21, 2026,
since no walk had covered NVDA.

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
      checks](../decisions/0048-focus-a-part-loses-goes-to-the-pages-nearest-place-and-stands-in-until-the-visitors-next-press.md#how-it-is-tested)
      give what follows, design-kit counting a control pressed but never focused.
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
    - **Wait 5 seconds.** Logged: an `h2#results-heading` line about 2 seconds after Blue's.
      design-kit moved focus, and the question is whether the reader followed it.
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
  where a late answer takes the focused filter away while the browser window lacks focus, and lands
  as the window comes back. It is walked with a keyboard and no reader in Firefox and Safari on
  macOS, and with NVDA in Chrome on Windows and VoiceOver in Safari on macOS. In Chrome with no
  reader a browser test blurs a real window. Another app's window, such as Notes, stands beside the
  browser window so the page stays partly in view. A window covered whole may count as out of sight,
  and then nothing lands, as for a page out of sight. Phones are left out, since a phone browser has
  no second window beside the page. Each walk comes back to the browser twice, once by Alt-Tab on
  Windows or Cmd-Tab on macOS and once by a click on the browser window's title bar.
    - **Before.** The page loaded again with the focus logger pasted, and Blue focused by Tab.
      Logged: a `button "Blue"` line.
    - **Press Blue** with Enter, then within the two seconds the answer waits, go to the other
      window. Logged: nothing new.
    - **Wait 5 seconds,** then come back to the browser window. MUST: the heading reads
      `Results, 14 found` and DOM focus is on it, as the log's last focus line shows, an
      `h2#results-heading` line logged as the window came back and not before. MUST, with a reader:
      the reader says `Results, 14 found` once, after the window's title. Press Shift-Tab. MUST:
      focus goes to Under $20, the control before the heading.
    - **With no answer pending,** the page loaded again and Ceramic focused by Tab, go to the other
      window, wait 5 seconds, then come back to the browser window. MUST: DOM focus is on Ceramic.
      Press Enter and wait 5 seconds. MUST: the last focus line is an `h2#results-heading` line.
    - **After.** DOM focus on the results heading in each browser.

### A panel under its button

The page draws a filter whose panel holds a long list of boxes, Clear and Done, a count on its
button that follows the boxes, a status line that says how many products show, and a link after the
panel. It is served from a folder with design-kit installed, such as with `npx vite --host`, so the
phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <title>Mugs</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main id="main-content" tabindex="-1" class="dk-page">
            <h1>Mugs</h1>
            <div>
                <button type="button" class="dk-button" id="color-button" popovertarget="color">
                    <span class="dk-button-label"
                        >Color<span class="dk-visually-hidden" id="on"></span>
                        <span aria-hidden="true" id="count"></span
                    ></span>
                </button>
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
                        <div class="dk-choices"></div>
                    </fieldset>
                    <div class="dk-dialog-actions">
                        <button type="button" class="dk-button dk-button-text" id="clear">
                            Clear
                        </button>
                        <button
                            type="button"
                            class="dk-button"
                            popovertarget="color"
                            popovertargetaction="hide"
                        >
                            Done
                        </button>
                    </div>
                </div>
            </div>
            <p><a href="#results">Go to the results</a></p>
            <h2 id="results" tabindex="-1">Results</h2>
            <p>The mugs of the colors you chose.</p>
            <div
                class="dk-visually-hidden screen-status"
                role="log"
                aria-relevant="additions"
            ></div>
        </main>
        <script type="module">
            import {
                attachPopover,
                attachStatus,
            } from './node_modules/@jasonsdevspace/design-kit/dist/controls.js';
            const $ = (selector) => document.querySelector(selector);
            const choices = $('.dk-choices');
            const colors =
                'Rust, Blue, Sand, Moss, Ink, Clay, Slate, Plum, Olive, Cream, Teal, Coral';
            for (const color of colors.split(', ')) {
                const choice = document.createElement('label');
                choice.className = 'dk-choice';
                choice.innerHTML =
                    '<input type="checkbox" name="color" /><span class="dk-choice-words"></span>';
                choice.querySelector('span').textContent = color;
                choices.append(choice);
            }
            const say = attachStatus($('.screen-status'));
            const draw = () => {
                const on = choices.querySelectorAll(':checked').length;
                $('#on').textContent = on ? `${on} on` : '';
                $('#count').textContent = on || '';
                say(`${on ? on * 4 : 48} products`);
            };
            choices.addEventListener('change', draw);
            $('#clear').addEventListener('click', () => {
                for (const box of choices.querySelectorAll(':checked')) box.checked = false;
                draw();
            });
            attachPopover($('#color-button'));
        </script>
    </body>
</html>
```

- **The state heard, and the way in.** It answers whether a reader says the panel is open and goes
  into it next.
    - **Before.** The page loaded, the panel closed, and the reader on Color. MUST: the reader says
      it is collapsed.
    - **Press Color.** MUST: the reader says it is expanded.
    - **Move on once.** MUST: the reader is in the panel, at its name, its legend or its first box,
      and the panel is not read as one stop.
    - **Move on to Done.** MUST: Done is not said to be expanded.
    - **After.** The reader on Done, where it was on Color before.
- **A box pressed, then the next.** It answers whether a press that focuses a box leaves the
  reader's place in the list.
    - **Before.** The panel open and the reader on Sand, the third box, off.
    - **Press Sand.** MUST: the reader says it is on, and then `4 products` once.
    - **Move on once.** MUST: the reader is on Moss, the fourth box.
    - **After.** The reader on Moss, where it was on Sand before.
- **Done, and the link past the panel.** It answers where the reader stands once the panel closes,
  and whether an open panel lets the reader go.
    - **Before.** The panel open and the reader on Done.
    - **Press Done.** MUST: the panel closes and the reader is on Color, said to be collapsed.
    - **Press Color, then move on past Done to Go to the results.** MUST: the reader reaches it.
    - **Press Go to the results.** Logged: whether the panel closed. MUST: the reader is on the
      Results heading.
    - **After.** The reader on Results, where it was on Done before.
- **Another app, and back.** It answers whether the panel stays open while the visitor is in another
  app. It is walked with a keyboard and no reader in Safari on macOS.
    - **Before.** The panel open, Sand pressed and off again, and DOM focus on Sand.
    - **Press Command+Tab to another app.** Logged: whether the panel still shows.
    - **Press Command+Tab to come back.** MUST: the panel is open and DOM focus is on Sand.
    - **Press Tab.** MUST: DOM focus is on Moss, the fourth box.
    - **After.** DOM focus on Moss, where it was on Sand before.

### A widget in a shadow root

The page is a host page that loads no design-kit sheet, with a search widget drawn by its script
inside an open shadow root that links design-kit's three sheets. The widget's eyebrow, heading,
field and Clear button are design-kit's, the button named by design-kit's hidden text, and a count
of results in hidden text under the field. It is served from a folder with design-kit installed,
such as with `npx vite --host`, so the phones reach it too:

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
  design-kit's pieces as it would on a page, the hidden text included.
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

### A refused form

The page holds three small forms, each attached with `attachForm` and each with room around it
taller than a screen. The account form has a required Username, whose id is `username`, far above
its Contact field and its Save account button. The team form has a Notes field far above a required
Team name and its Save team button. Edit the table opens a `dk-dialog` whose form has a required
Table name far above its House rule field and its Save table button. The dialog holds a status line
of its own, since the page behind an open dialog is inert and a line there is not heard. Opened with
`?pinned` after its address, the page pins its site header. It is served from a folder with
design-kit installed, such as with `npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <title>Table</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <header class="dk-site-header">
            <a class="dk-site-brand" href="?">Scorekeeper</a>
            <nav aria-label="Site">
                <button
                    type="button"
                    class="dk-button dk-site-pages-button"
                    popovertarget="site-pages"
                >
                    Pages
                </button>
                <ul class="dk-pills" role="list" id="site-pages" popover>
                    <li><a class="dk-pill" href="?" aria-current="page">Plain header</a></li>
                    <li><a class="dk-pill" href="?pinned">Pinned header</a></li>
                </ul>
            </nav>
        </header>
        <main id="main-content" tabindex="-1" class="dk-page">
            <h1>Table</h1>
            <div class="lines"></div>
            <form id="account">
                <div class="dk-field">
                    <label class="dk-field-label" for="username">Username</label>
                    <input class="dk-input" id="username" name="username" required />
                </div>
                <div class="lines"></div>
                <div class="dk-field">
                    <label class="dk-field-label" for="contact">Contact</label>
                    <input class="dk-input" id="contact" name="contact" />
                </div>
                <button type="submit" class="dk-button">Save account</button>
            </form>
            <div class="lines"></div>
            <form id="team-form">
                <div class="dk-field">
                    <label class="dk-field-label" for="notes">Notes</label>
                    <input class="dk-input" id="notes" name="notes" />
                </div>
                <div class="lines"></div>
                <div class="dk-field">
                    <label class="dk-field-label" for="team">Team name</label>
                    <p class="dk-field-hint" id="team-hint">As it reads on the score sheet.</p>
                    <input
                        class="dk-input"
                        id="team"
                        name="team"
                        aria-describedby="team-hint"
                        required
                    />
                </div>
                <button type="submit" class="dk-button">Save team</button>
            </form>
            <div class="lines"></div>
            <button type="button" class="dk-button" id="edit">Edit the table</button>
            <div class="lines"></div>
            <div
                class="dk-visually-hidden screen-status"
                role="log"
                aria-relevant="additions"
            ></div>
        </main>
        <dialog class="dk-dialog" id="table" aria-labelledby="table-title">
            <h2 class="dk-dialog-title" id="table-title">The table</h2>
            <form id="table-form">
                <div class="dk-field">
                    <label class="dk-field-label" for="table-name">Table name</label>
                    <input class="dk-input" id="table-name" name="table" required />
                </div>
                <div class="lines"></div>
                <div class="dk-field">
                    <label class="dk-field-label" for="rule">House rule</label>
                    <input class="dk-input" id="rule" name="rule" />
                </div>
                <button type="submit" class="dk-button">Save table</button>
            </form>
            <div class="dk-visually-hidden" role="log" aria-relevant="additions"></div>
        </dialog>
        <script type="module">
            import {
                attachDialog,
                attachForm,
                attachSiteHeader,
            } from './node_modules/@jasonsdevspace/design-kit/dist/controls.js';
            const $ = (selector) => document.querySelector(selector);
            for (const lines of document.querySelectorAll('.lines'))
                for (let round = 1; round <= 30; round += 1) {
                    const line = document.createElement('p');
                    line.textContent = `Round ${round} of the game so far.`;
                    lines.append(line);
                }
            for (const form of document.querySelectorAll('form')) {
                // A form in the dialog speaks on the dialog's own line.
                const line = form.closest('dialog')?.querySelector('[role="log"]');
                attachForm(form, { status: line ?? $('.screen-status') });
                form.addEventListener('submit', (event) => {
                    event.preventDefault();
                });
            }
            const open = attachDialog($('#table'));
            $('#edit').addEventListener('click', () => open());
            if (location.search === '?pinned') {
                $('.dk-site-header').classList.add('dk-site-header-pinned');
                attachSiteHeader($('.dk-site-header'));
            }
        </script>
    </body>
</html>
```

A refused field's words on the status line are its name, `Error:` and its error, such as
`Username: Error: Enter a value.`. The first three walks are walked with no reader in Safari on an
iPhone or an iPad and in Chrome on an Android phone, and the three after them with no reader in
Safari on an iPhone or an iPad. The on-screen keyboard is part of these walks, so they are walked
with no hardware keyboard attached. A field the top edge cuts, a set of choices longer than the
screen and a pinned header with the keyboard closed are held by browser tests in Chromium, Firefox
and WebKit. JAWS and NVDA take no new walk for this piece, since nothing they are told changes: the
words on the status line and where focus lands are as they were, and only the scroll is new.

- **A field wholly off the screen.** It answers whether a refused field with none of it on the
  screen comes onto the screen with its label and its error, with the keyboard closed and with it
  open. Its field has the id `username`, which Safari takes for a login field, the case of WebKit's
  [bug 267051](https://bugs.webkit.org/show_bug.cgi?id=267051).
    - **Before.** The page loaded with the focus logger pasted, the keyboard closed, and the page
      scrolled until Save account is on the screen and Username is wholly above it. Logged: no focus
      line yet.
    - **Tap Save account.** Logged: an `input#username` line, a
      `log "Username: Error: Enter a value."` line, whether the keyboard opens, and where on the
      screen the field stands, at its top edge or in its middle. MUST: Username's label, its error
      and its control are all on the screen, and above the keyboard where it opened.
    - **Scroll until Contact is on the screen** and Username is wholly above it.
    - **Tap Contact.** Logged: an `input#contact` line. The precondition is seen on the screen, the
      keyboard open and Username not in sight.
    - **Press Go on the keyboard.** Logged: an `input#username` line, whether Safari shows a
      password or AutoFill bar, and whether the page moves again after it settles. MUST: once the
      page settles, Username's label, its error and its control are all between the address bar and
      the keyboard.
    - **After.** DOM focus on Username, where it started on nothing.
- **A field that comes in from below.** It answers whether a refused field below the screen comes
  into the part of the screen the keyboard leaves.
    - **Before.** The page loaded with the focus logger pasted, and scrolled until Notes is on the
      screen and Team name is below it.
    - **Tap Notes.** Logged: an `input#notes` line. The precondition is seen on the screen, the
      keyboard open and Team name not in sight.
    - **Press Go on the keyboard.** Logged: an `input#team` line, a
      `log "Team name: Error: Enter a value."` line, and whether the label is in sight. MUST: once
      the page settles, Team name's error and its control are both between the address bar and the
      keyboard.
    - **After.** DOM focus on Team name, where it was on Notes before.
- **Enter in the field in error.** It answers whether a field that already has focus stays in sight
  as its new error pushes it down. It is walked with no reader, then with VoiceOver in Safari on an
  iPhone or an iPad and TalkBack in Chrome on an Android phone, where a tap is a double tap.
    - **Before.** The page loaded with the focus logger pasted, and Team name empty with no error
      under its label.
    - **Tap Team name.** Logged: an `input#team` line. The keyboard opens.
    - **Scroll until Team name's control stands just above the keyboard.**
    - **Press Go on the keyboard.** Logged: a `log "Team name: Error: Enter a value."` line with no
      focus line after it, and with a reader, the reader's words. MUST: the error shows, and Team
      name's control is still above the keyboard.
    - **After.** The error shown under Team name's label, where none was before, and DOM focus still
      on Team name.
- **Under a pinned header with the keyboard open.** It answers whether a refused field's label stops
  below a pinned header while the keyboard is open. It is walked on the page opened with `?pinned`.
    - **Before.** The page loaded with the focus logger pasted and the keyboard closed. The header
      stays at the top of the screen as the page scrolls.
    - **Scroll until Contact is on the screen** and Username is above the screen.
    - **Tap Contact.** Logged: an `input#contact` line. The keyboard opens.
    - **Press Go on the keyboard.** Logged: an `input#username` line, and whether the header is
      still pinned with the keyboard open. MUST: once the page settles, Username's label is below
      the header and its control is above the keyboard.
    - **After.** DOM focus on Username, where it started on nothing.
- **In a dialog with the keyboard open.** It answers whether a refusal inside a dialog scrolls the
  dialog's own box, and shows the field above the keyboard.
    - **Before.** The page loaded with the focus logger pasted, and Edit the table tapped, so the
      dialog shows its title, The table.
    - **Scroll the dialog until House rule is on the screen** and Table name is above the dialog's
      top edge.
    - **Tap House rule.** Logged: an `input#rule` line. The keyboard opens.
    - **Press Go on the keyboard.** Logged: an `input#table-name` line, a
      `log "Table name: Error: Enter a value."` line, and whether the page behind the dialog moved.
      MUST: once the dialog settles, Table name's label, its error and its control are all inside
      the dialog and above the keyboard.
    - **After.** DOM focus on Table name, where it was on House rule before.
- **A page zoomed by a pinch.** It answers whether a refused field comes into the part of the page a
  pinch leaves on the screen.
    - **Before.** The page loaded with the focus logger pasted, the keyboard closed, the page
      pinched to about twice its size, and moved until the top edge of the screen cuts Team name's
      control with Save team on the screen. Logged: no focus line yet.
    - **Tap Save team.** Logged: an `input#team` line, whether the label and the error are on the
      screen, and whether the zoom changed. MUST: Team name's control is on the screen.
    - **After.** DOM focus on Team name, where it started on nothing.
- **The refusal heard once.** It answers whether a reader hears a refused field's name and error
  once, and where it stands after. It is walked with VoiceOver in Safari on an iPhone or an iPad,
  TalkBack in Chrome on an Android phone and VoiceOver in Safari on macOS, in a window short enough
  on macOS for the precondition to hold.
    - **Before.** The page loaded with the focus logger pasted, the reader on Save account, and
      Username off the screen above it. Logged: a `button "Save account"` line, or none where the
      reader does not focus the button.
    - **Press Save account,** with a double tap or VO-Space. Logged: an `input#username` line, the
      `log` lines, the reader's words, what the reader says beside the status line's words, such as
      the field read again with its error as focus lands, how often the page moves, and where the
      reader's cursor ends. MUST: the focus log holds one `log "Username: Error: Enter a value."`
      line. MUST: the reader says `Username` and `Enter a value`. MUST: Username's label, its error
      and its control are all on the screen.
    - **After.** DOM focus on Username, where it was on Save account or on nothing before, and the
      reader's place recorded beside it.

### An error summary

The page holds an invitation form with an error summary, a Name, a Game that is a set of radios, a
closed section named More with an Email address in it, and Send the invitation, with room between
the fields taller than a screen. All three are required. Open the short form opens a `dk-dialog`
whose form has a summary of its own over a required Table name and a required House rule. Opened
with `?pinned` after its address, the page pins its site header. It is served from a folder with
design-kit installed, such as with `npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Invite a player</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <header class="dk-site-header">
            <a class="dk-site-brand" href="?">Scorekeeper</a>
            <nav aria-label="Site">
                <button
                    type="button"
                    class="dk-button dk-site-pages-button"
                    popovertarget="site-pages"
                >
                    Pages
                </button>
                <ul class="dk-pills" role="list" id="site-pages" popover>
                    <li><a class="dk-pill" href="?" aria-current="page">Plain header</a></li>
                    <li><a class="dk-pill" href="?pinned">Pinned header</a></li>
                </ul>
            </nav>
        </header>
        <main id="main-content" tabindex="-1" class="dk-page">
            <h1>Invite a player</h1>
            <form id="invite">
                <div class="dk-callout dk-callout-danger dk-error-summary" id="problems" hidden>
                    <div class="dk-callout-body">
                        <h2 class="dk-callout-title" tabindex="-1"></h2>
                        <ul class="dk-stack dk-stack-pair" role="list"></ul>
                    </div>
                </div>
                <div class="dk-field">
                    <label class="dk-field-label" for="name">Name</label>
                    <input class="dk-input" id="name" name="name" required />
                </div>
                <div class="lines"></div>
                <fieldset class="dk-field dk-choice-field" id="game" role="radiogroup">
                    <legend class="dk-field-label">Game</legend>
                    <div class="dk-choices">
                        <label class="dk-choice">
                            <input type="radio" id="chess" name="game" value="chess" required />
                            <span class="dk-choice-words">Chess</span>
                        </label>
                        <label class="dk-choice">
                            <input type="radio" id="go" name="game" value="go" required />
                            <span class="dk-choice-words">Go</span>
                        </label>
                    </div>
                </fieldset>
                <div class="lines"></div>
                <details>
                    <summary>More</summary>
                    <div class="dk-field">
                        <label class="dk-field-label" for="email">Email address</label>
                        <input class="dk-input" id="email" name="email" type="email" required />
                    </div>
                </details>
                <div class="dk-actions">
                    <button type="submit" class="dk-button">Send the invitation</button>
                </div>
            </form>
            <button type="button" class="dk-button" id="edit">Open the short form</button>
            <div class="lines"></div>
            <div
                class="dk-visually-hidden screen-status"
                role="log"
                aria-relevant="additions"
            ></div>
        </main>
        <dialog class="dk-dialog" id="table" aria-labelledby="table-title">
            <h2 class="dk-dialog-title" id="table-title">The table</h2>
            <form id="table-form">
                <div
                    class="dk-callout dk-callout-danger dk-error-summary"
                    id="table-problems"
                    hidden
                >
                    <div class="dk-callout-body">
                        <h3 class="dk-callout-title" tabindex="-1"></h3>
                        <ul class="dk-stack dk-stack-pair" role="list"></ul>
                    </div>
                </div>
                <div class="dk-field">
                    <label class="dk-field-label" for="table-name">Table name</label>
                    <input class="dk-input" id="table-name" name="table" required />
                </div>
                <div class="lines"></div>
                <div class="dk-field">
                    <label class="dk-field-label" for="rule">House rule</label>
                    <input class="dk-input" id="rule" name="rule" required />
                </div>
                <button type="submit" class="dk-button">Save table</button>
            </form>
            <div class="dk-visually-hidden" role="log" aria-relevant="additions"></div>
        </dialog>
        <script type="module">
            import {
                attachDialog,
                attachForm,
                attachSiteHeader,
            } from './node_modules/@jasonsdevspace/design-kit/dist/controls.js';
            const $ = (selector) => document.querySelector(selector);
            for (const lines of document.querySelectorAll('.lines'))
                for (let round = 1; round <= 30; round += 1) {
                    const line = document.createElement('p');
                    line.textContent = `Round ${round} of the game so far.`;
                    lines.append(line);
                }
            for (const form of document.querySelectorAll('form')) {
                // A form in the dialog speaks on the dialog's own line.
                const line = form.closest('dialog')?.querySelector('[role="log"]');
                attachForm(form, {
                    status: line ?? $('.screen-status'),
                    summary: () => form.querySelector('.dk-error-summary'),
                });
                form.addEventListener('submit', (event) => {
                    event.preventDefault();
                });
            }
            const open = attachDialog($('#table'));
            $('#edit').addEventListener('click', () => open());
            if (location.search === '?pinned') {
                $('.dk-site-header').classList.add('dk-site-header-pinned');
                attachSiteHeader($('.dk-site-header'));
            }
        </script>
    </body>
</html>
```

The room between the fields is shorter than a tall screen, so hold an iPad sideways and use a short
window on a Mac. The first three walks are walked with VoiceOver in Safari on an iPhone or an iPad,
TalkBack in Chrome on an Android phone and VoiceOver in Safari on macOS, and the first with NVDA in
Chrome too, since what a reader says changes. The next two are walked with no reader in Safari on an
iPhone or an iPad and in Chrome on an Android phone, with no hardware keyboard attached, since the
on-screen keyboard is part of them.

- **The heading heard once.** It answers whether a refusal with three fields in error is heard once,
  at the summary's heading, and whether reading on reaches the links.
    - **Before.** The page loaded with the focus logger pasted, every field empty, and the reader on
      Send the invitation. Logged: no `log` line yet.
    - **Press Send the invitation,** with a double tap, VO-Space or Enter. Logged: an
      `h2 "Error: 3 fields need attention"` line, any `log` lines and the reader's words. MUST: the
      reader says `Error: 3 fields need attention` once, as a heading. MUST: the focus log holds no
      `log` line.
    - **Move on once.** Logged: the reader's words. MUST: the reader says `Name: Enter a value.` as
      a link. SHOULD: it says a list of three.
    - **Move on twice more.** Logged: the reader's words. MUST: the reader says
      `Game: Choose an option.`, then `Email address: Enter a value.`, each as a link.
    - **Move to Send the invitation and press it again,** with nothing changed. Logged: any `h2` and
      `log` lines and the reader's words. MUST: the reader says `3 fields need attention` once, from
      the heading or from the status line.
    - **After.** Where the reader stands and DOM focus, both recorded, and the summary still shown
      with its three lines.
- **Following a line.** It answers whether a link in the summary moves the reader to its field with
  its error, in a text field, a set of radios and a closed section.
    - **Before.** The page loaded with the focus logger pasted, Send the invitation pressed with
      every field empty, and the reader on `Name: Enter a value.`.
    - **Press the link.** Logged: an `input#name` line and the reader's words. MUST: the reader says
      `Name` as a text field. SHOULD: it says `Enter a value` with it or after a pause. MUST: the
      label, the error and the field are on the screen, above the keyboard where it opened.
    - **Move back to the summary by its heading, and press `Game: Choose an option.`** Logged: an
      `input#chess` line and the reader's words. MUST: the reader says `Chess` as a radio button in
      a group named `Game`.
    - **Move back to the summary by its heading, and press `Email address: Enter a value.`** Logged:
      an `input#email` line and the reader's words. MUST: More is open, and the reader says
      `Email address` as a text field.
    - **After.** DOM focus on Email address, where it was on the summary's heading before, and the
      page's address as it was as the page loaded.
- **All but one put right.** It answers whether a submit with one field left in error goes to that
  field and says it, with the summary gone.
    - **Before.** As at the end of the walk above, the summary shown with three lines.
    - **Fill in Name and Email address, and leave Game with nothing chosen.** Logged: whether the
      summary still holds three lines. MUST: it does.
    - **Press Send the invitation.** Logged: an `input#chess` line, a
      `log "Game: Error: Choose an option."` line and the reader's words. MUST: the reader says
      `Game` and `Choose an option`. MUST: the summary is gone from the screen.
    - **After.** DOM focus on Chess, where it was on Send the invitation or on nothing before.
- **With the keyboard open, under a pinned header.** It answers whether the summary's heading, and
  then a field a line leads to, stand between a pinned header and the keyboard. It is walked on the
  page opened with `?pinned`.
    - **Before.** The page loaded with the focus logger pasted, More opened by hand, and every field
      empty.
    - **Tap Email address.** Logged: an `input#email` line. The keyboard opens.
    - **Press Go on the keyboard.** Logged: an `h2 "Error: 3 fields need attention"` line, and
      whether the keyboard closes. MUST: once the page settles, the heading is below the header.
    - **Tap `Name: Enter a value.`** Logged: an `input#name` line, and whether the keyboard opens.
      MUST: once the page settles, Name's label is below the header, and its error and its control
      are above the keyboard.
    - **After.** DOM focus on Name, where it was on nothing before.
- **In a dialog.** It answers whether the summary of a form in a dialog takes focus inside it, and
  whether a line scrolls the dialog's own box.
    - **Before.** The page loaded with the focus logger pasted, and Open the short form tapped, so
      the dialog shows its title, The table.
    - **Scroll to Save table and tap it.** Logged: an `h3 "Error: 2 fields need attention"` line,
      and whether the page behind the dialog moved. MUST: the heading is on the screen, inside the
      dialog.
    - **Tap `House rule: Enter a value.`** Logged: an `input#rule` line. MUST: once the dialog
      settles, House rule's label, its error and its control are inside the dialog and above the
      keyboard.
    - **After.** DOM focus on House rule, where it was on nothing or on the dialog's title before.
- **In a Windows contrast theme.** It answers whether the summary stands apart from the form, and
  its heading and its links from each other, in a theme's own colors. It is walked with no reader in
  Edge on Windows, in one dark contrast theme and one light one.
    - **Before.** The page loaded in the theme, with no summary shown.
    - **Press Enter in the empty Name field.** MUST: an edge shows around the summary, the heading
      reads apart from the lines, and each line is drawn in the theme's link color.
    - **Press Tab.** MUST: the ring is on the first link, and whole.
    - **After.** The summary shown, where it was hidden before.

### Headings on a zoomed phone

The page is a site header, a content page whose title is set at 3rem, a column the page pads itself
and marks `dk-padded`, and a footer. Its four headings are, from the highest level down, Tournament
reservations, the page's title, then Registration, a section's heading, then Garden tables, a
panel's title, then Leaderboard, an `h3` with no class. A browser's zoom leaves the page a narrower
window, and each heading gives way to that window's width. It is served from a folder with
design-kit installed, such as with `npx vite --host`, so the phone and the iPad reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Tournament reservations</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
        <style>
            :root,
            .dk-look {
                --dk-page-title-size: 3rem;
            }
            .results {
                max-width: var(--dk-column);
                margin-inline: auto;
                padding-inline: var(--dk-space-4-held);
            }
        </style>
    </head>
    <body>
        <header class="dk-site-header">
            <a class="dk-site-brand" href="?">Scores</a>
        </header>
        <main id="main-content" tabindex="-1">
            <div class="dk-page">
                <h1>Tournament reservations</h1>
                <p>
                    Book a table for the spring games. Each one seats six and is kept for an hour.
                </p>
                <section>
                    <h2>Registration</h2>
                    <p>The doors open at nine, and the first cards are dealt at ten.</p>
                    <div class="dk-panel">
                        <h3 class="dk-panel-title">Garden tables</h3>
                        <p>The tables outside use a deck that can get wet.</p>
                    </div>
                </section>
            </div>
            <div class="results dk-padded">
                <h3>Leaderboard</h3>
                <p>The four best scores of the day play one more round for the cup.</p>
            </div>
        </main>
        <footer class="dk-footer">
            <p>Scores are kept on this phone alone.</p>
        </footer>
    </body>
</html>
```

Both walks are walked with no reader. The first raises Chrome's own Zoom, since a phone's system
text size does not change a page in Chrome. Zoom is in Chrome's own menu, under the three dots, or
in Chrome's Settings, then Accessibility, where the menu does not show it. The second is walked with
Page Zoom, from the page menu in the address bar, in the narrowest window the iPad gives Safari,
made by dragging the window's corner in, or the divider where two apps share the screen.

At each zoom the page is read from its header to its footer. These are faults, each a fail:

- a heading larger than the one before it in the order above
- a heading smaller than the body's text, such as the paragraph under the title
- a word split where it would fit on a line of its own
- text cut off, or a page that slides sideways
- the header, the text and the footer starting at different distances from the screen's left edge,
  but for the panel's words, which stand further in, inside its edge

These are not. Registration and Garden tables can be the same size at any zoom. The title can be a
little smaller at 150 or 200 percent than at 100. At 300 the headings can all be the size of the
body's text, told from it by their weight. A word wider than the line it stands on has to split. At
300 on a narrow screen that can be Tournament, reservations, Registration or Leaderboard, and in the
panel, whose lines are shorter, Garden, tables or outside.

- **Headings in order as Chrome zooms.** It answers whether the headings keep their order, their
  words and the page's one starting line as the page is zoomed on a phone.
    - **Before.** The page loaded in Chrome on a Pixel, with Chrome's zoom at 100 percent as its
      control shows it. Logged: a screenshot. MUST: the page has none of the faults above.
    - **Set the zoom to 150 percent.** Logged: the zoom its control shows, and a screenshot. MUST:
      the body's text is larger than it was. MUST: the page has none of the faults above.
    - **Set the zoom to 200 percent.** Logged: the zoom its control shows, and a screenshot. MUST:
      the body's text is larger than it was. MUST: the page has none of the faults above.
    - **Set the zoom to 300 percent.** Logged: the zoom its control shows, and a screenshot. MUST:
      the body's text is larger than it was. MUST: the page has none of the faults above.
    - **After.** The zoom is at 300 percent and the body's text about 3 times the size it had, where
      the zoom was at 100. It is set back to 100 once the walk is kept.
- **Headings in order as Safari zooms.** It answers the same in Safari on an iPad, whose window can
  be as narrow as a phone's.
    - **Before.** The page loaded in Safari on an iPad, in the narrowest window it gives, with Page
      Zoom at 100 percent. Logged: a screenshot. MUST: the page has none of the faults above.
    - **Set Page Zoom to 200 percent.** Logged: the zoom the page menu shows, and a screenshot.
      MUST: the body's text is larger than it was. MUST: the page has none of the faults above.
    - **Set Page Zoom to its largest.** Logged: the zoom the page menu shows, and a screenshot.
      MUST: the body's text is larger than it was. MUST: the page has none of the faults above.
    - **After.** Page Zoom is at its largest and the body's text larger to match, where it was at
      100 percent. It is set back to 100 once the walk is kept.

### A dialog and a sheet

The page has a button that opens a question in a dialog and one that opens a sheet, both the
reference's, each with a Close in its corner. A line at the top says whether the device asks for
less motion. It is served from a folder with design-kit installed, such as with `npx vite --host`,
so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Game</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main id="main-content" tabindex="-1" class="dk-page">
            <h1>Game</h1>
            <p id="motion"></p>
            <button type="button" class="dk-button" id="leave">Leave</button>
            <button type="button" class="dk-button" id="options">Options</button>
            <p>Ana deals the next round.</p>
        </main>
        <dialog
            class="dk-dialog"
            id="leave-game"
            aria-labelledby="leave-game-title"
            aria-describedby="leave-game-text"
        >
            <h2 class="dk-dialog-title" id="leave-game-title">Leave the game for now?</h2>
            <form class="dk-close" method="dialog">
                <button type="submit" class="dk-button dk-button-text dk-button-quiet">
                    <span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span>
                </button>
            </form>
            <p id="leave-game-text">The scores are kept.</p>
            <form class="dk-dialog-actions" method="dialog">
                <button type="submit" class="dk-button" autofocus>Keep playing</button>
                <button type="submit" class="dk-button dk-button-accent">Leave the game</button>
            </form>
        </dialog>
        <dialog
            class="dk-dialog dk-dialog-sheet"
            id="round-options"
            aria-labelledby="round-options-title"
        >
            <h2 class="dk-dialog-title" id="round-options-title" tabindex="-1" autofocus>
                Round options
            </h2>
            <form class="dk-close" method="dialog">
                <button type="submit" class="dk-button dk-button-text dk-button-quiet">
                    <span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span>
                </button>
            </form>
            <div class="dk-field">
                <label class="dk-field-label" for="dealt">Cards dealt</label>
                <select class="dk-select" id="dealt">
                    <option>Ten each</option>
                    <option>Seven each</option>
                </select>
            </div>
        </dialog>
        <script type="module">
            import { attachDialog } from './node_modules/@jasonsdevspace/design-kit/dist/controls.js';
            const $ = (selector) => document.querySelector(selector);
            $('#leave').addEventListener('click', attachDialog($('#leave-game')));
            $('#options').addEventListener('click', attachDialog($('#round-options')));
            const less = matchMedia('(prefers-reduced-motion: reduce)').matches;
            $('#motion').textContent = less ? 'Motion is off.' : 'Motion is on.';
            // Slows a close, so the page can be touched while the sheet is still leaving.
            if (location.search === '?slow')
                document.documentElement.style.setProperty('--dk-duration-short', '3s');
        </script>
    </body>
</html>
```

Browser tests hold where DOM focus goes in each engine, so these walks ask only what the reader says
and where its cursor stands. The reader's words are written down as they are heard, and the walks
need no focus logger and no inspector. These are no fault:

- TalkBack reading all a dialog holds three times as it opens, which the [known
  limitations](../ACCESSIBILITY.md#known-limitations) name
- a phone's reader going on to the browser's own controls past the last item of a dialog
- a first Escape in NVDA that only leaves focus mode, which is pressed again and noted

The reader's own way to close is a scrub on an iPhone or an iPad, two fingers moved quickly right,
left and right, a swipe down then left in TalkBack, and Escape on a keyboard.

- **A question, opened and closed.** It answers whether a reader says the question as it opens, is
  kept inside it, and is back on the button that opened it once it closes.
    - **Before.** The page loaded, no dialog in sight, NVDA's screen layout off, by NVDA+V, and the
      reader on Leave, heard as `Leave, button`.
    - **Press Leave.** Logged: the reader's words. MUST: the reader says `Leave the game for now?`.
      MUST: it says `Keep playing` as a button. SHOULD: it says a dialog opened, and
      `The scores are kept.`.
    - **Move on past Leave the game,** the last thing in the dialog, with the reader's next item
      command, until the reader stops, starts the dialog again or reaches the browser's own
      controls. MUST: it never says `Ana deals the next round.` or anything else of the page behind.
    - **Press Leave the game,** where the reader stopped, or going back to it. Logged: the reader's
      words. MUST: the dialog is gone, and the reader says `Leave, button`.
    - **Move on once.** MUST: the reader says `Options, button`, so its cursor stood on Leave and
      not at the top of the page.
    - **After.** The reader is on Options, where it was on Leave.
- **A sheet, opened and closed.** It answers whether a reader says the sheet's name as it opens, and
  is back on its button once the reader's own command closes it. It is walked with motion on. A
  release that changes the sheet's motion or where its focus lands walks it again with motion off,
  on the two phones alone, the motion setting the one the walk varies. Reduce Motion is in
  Accessibility, then Motion, in the settings of an iPhone or an iPad, and Remove animations is in
  Android's Accessibility settings.
    - **Before.** The page loaded, `Motion is on.` on the screen, or `Motion is off.` where motion
      is off, NVDA's screen layout off, and the reader on Options, heard as `Options, button`.
    - **Press Options.** Logged: the reader's words. MUST: the sheet rises from the bottom edge, or
      with motion off is there at once. MUST: the reader says `Round options`.
    - **Move on once.** MUST: the reader says `Close` as a button, the × in the corner, so its
      cursor came into the sheet with focus.
    - **Close the sheet with the reader's own command.** Logged: the reader's words. MUST: the sheet
      is gone, the page is still this one, and the reader says `Options, button`.
    - **After.** The words written down hold `Round options`, where they held none, and the sheet is
      gone again. The motion setting is put back where it was changed.
- **The page touched as the sheet leaves.** It answers whether TalkBack has the page back as soon as
  the sheet closes. It is walked with TalkBack in Chrome on an Android phone alone, with motion on,
  since Safari closes the sheet at once. The page is loaded with `?slow` at the end of its address,
  which makes the closing last three seconds, since it is over too soon to touch the page otherwise.
    - **Before.** The page loaded with `?slow`, `Motion is on.` on the screen, the sheet opened from
      Options, and the reader on `Round options`.
    - **Press the phone's Back,** by its button or a swipe in from the side with two fingers. MUST:
      the sheet drops back below the screen, with its scrim, and the page is still this one.
    - **Touch `Ana deals the next round.`** with one finger while the sheet is still leaving.
      Logged: the reader's words. MUST: the reader says `Ana deals the next round.`, and nothing the
      sheet holds.
    - **After.** The sheet is gone, and the reader is on `Ana deals the next round.`.

### A side panel with its Clear

The page has a button that opens the reference's side panel of filters, whose Clear puts its choices
back, says so on a status line inside the panel and leaves the panel open. It is served from a
folder with design-kit installed, such as with `npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Mugs</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main id="main-content" tabindex="-1" class="dk-page">
            <h1>Mugs</h1>
            <button
                type="button"
                class="dk-button"
                id="show-filters"
                aria-haspopup="dialog"
                aria-controls="filters"
            >
                Filters
            </button>
            <p>The shop has twelve mugs.</p>
        </main>
        <dialog class="dk-dialog dk-dialog-side" id="filters" aria-labelledby="filters-title">
            <h2 class="dk-dialog-title" id="filters-title" tabindex="-1" autofocus>Filters</h2>
            <form class="dk-close" method="dialog">
                <button
                    type="submit"
                    class="dk-button dk-button-text dk-button-quiet"
                    value="close"
                >
                    <span aria-hidden="true">×</span>
                    <span class="dk-visually-hidden">Close</span>
                </button>
            </form>
            <div class="dk-visually-hidden" role="log" aria-relevant="additions"></div>
            <div class="dk-field">
                <label class="dk-field-label" for="filter-sort">Sort by</label>
                <select class="dk-select" id="filter-sort">
                    <option value="relevance">Relevance</option>
                    <option value="price">Price, low to high</option>
                </select>
            </div>
            <div class="dk-field">
                <div class="dk-choices">
                    <label class="dk-choice" for="filter-in-stock">
                        <input type="checkbox" id="filter-in-stock" name="in-stock" />
                        <span class="dk-choice-words">In stock only</span>
                    </label>
                </div>
            </div>
            <form class="dk-dialog-actions" method="dialog">
                <button type="button" class="dk-button">Clear</button>
                <button type="submit" class="dk-button dk-button-accent" value="show">
                    Show results
                </button>
            </form>
        </dialog>
        <script type="module">
            import {
                attachDialog,
                attachStatus,
            } from './node_modules/@jasonsdevspace/design-kit/dist/controls.js';
            const $ = (selector) => document.querySelector(selector);
            $('#show-filters').addEventListener('click', attachDialog($('#filters')));
            const say = attachStatus($('#filters [role="log"]'));
            $('#filters .dk-dialog-actions [type="button"]').addEventListener('click', () => {
                $('#filter-sort').selectedIndex = 0;
                $('#filter-in-stock').checked = false;
                say('Filters cleared.');
            });
            // Slows a close, so the page can be touched while the panel is still leaving.
            if (location.search === '?slow')
                document.documentElement.style.setProperty('--dk-duration-short', '3s');
        </script>
    </body>
</html>
```

Browser tests hold where DOM focus goes in each engine, so these walks ask only what the reader says
and where its cursor stands. The reader's words are written down as they are heard, and the walks
need no focus logger and no inspector. What is no fault in [a dialog and a
sheet](#a-dialog-and-a-sheet) is none here.

- **The panel opened, and Show results.** It answers whether a reader says the panel's name as it
  opens, goes into it, and is back on its button once Show results closes it.
    - **Before.** The page loaded, no panel in sight, NVDA's screen layout off, by NVDA+V, and the
      reader on Filters, heard as a button by that name. It opens a dialog, so a reader may call it
      a pop-up button or say `opens dialog`, here and as the panel closes.
    - **Press Filters.** Logged: the reader's words. MUST: the panel opens at the left edge, as tall
      as the window. MUST: the reader says `Filters`, and not as the button. SHOULD: it says it as a
      heading, and says a dialog opened.
    - **Move on once.** MUST: the reader says `Close` as a button, the × in the corner, so its
      cursor came into the panel with focus.
    - **Move on to Show results,** with the reader's next item command. MUST: the reader says it as
      a button.
    - **Press Show results.** Logged: the reader's words. MUST: the panel is gone, and the reader
      says `Filters` as a button, in the words it used before.
    - **Move on once.** MUST: the reader says `The shop has twelve mugs.`, so its cursor stood on
      Filters and not at the top of the page.
    - **After.** The reader is on `The shop has twelve mugs.`, where it was on Filters.
- **The page touched as the panel leaves.** It answers whether TalkBack has the page back as soon as
  the panel closes, where the panel still stands over it. It is walked with TalkBack in Chrome on an
  Android phone alone, with motion on, since Safari closes the panel at once. The page is loaded
  with `?slow` at the end of its address, which makes the closing last three seconds, since it is
  over too soon to touch the page otherwise.
    - **Before.** The page loaded with `?slow`, the place of `The shop has twelve mugs.` on the
      screen noted, since the panel covers it, the panel opened from Filters, and the reader on
      `Filters` as its heading.
    - **Press the phone's Back,** by its button or a swipe in from the side with two fingers. MUST:
      the panel slides out by the left edge, with its scrim, and the page is still this one.
    - **Touch the place of `The shop has twelve mugs.`** with one finger while the panel is still
      leaving, though it still covers the words. Logged: the reader's words. MUST: the reader says
      `The shop has twelve mugs.`, and nothing the panel holds.
    - **After.** The panel is gone, and the reader is on the page's words, where it was in the panel.
- **The choices cleared.** It answers whether Clear is heard from inside the open panel, and leaves
  the reader on it with the choices put back.
    - **Before.** The panel opened again, Sort by set to its second option and In stock only ticked,
      both seen on the screen, and the reader on Clear, in browse mode in NVDA, heard as
      `Clear, button`.
    - **Press Clear.** Logged: the reader's words. MUST: the reader says `Filters cleared.` once.
      MUST: the panel is still open, Sort by shows Relevance and In stock only is not ticked.
    - **Move on once.** Logged: the reader's words. MUST: the reader says `Show results` as a
      button, and does not say `Filters cleared.` again, so its cursor stayed on Clear.
    - **Move back to the In stock only checkbox.** MUST: the reader says it is a checkbox and not
      checked, in its own words and order, such as `unchecked`.
    - **After.** The two choices as the page drew them, where both had been changed.

### A toast with Undo

The page saves a round on a press and shows the reference's toast with Undo, which takes the round
away again. A line says how many rounds are saved. It is served from a folder with design-kit
installed, such as with `npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Rounds</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main id="main-content" tabindex="-1" class="dk-page">
            <h1>Rounds</h1>
            <button type="button" class="dk-button" id="save">Save the round</button>
            <p id="saved">Rounds saved: 2</p>
        </main>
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
        <script type="module">
            import { attachToast } from './node_modules/@jasonsdevspace/design-kit/dist/controls.js';
            const $ = (selector) => document.querySelector(selector);
            const show = attachToast($('.dk-toast'));
            let saved = 2;
            const count = (change) => {
                saved += change;
                $('#saved').textContent = `Rounds saved: ${saved}`;
            };
            $('#save').addEventListener('click', () => {
                count(1);
                show('Round saved.', { label: 'Undo', onAction: () => count(-1) });
            });
        </script>
    </body>
</html>
```

Browser tests hold where DOM focus goes and how long the toast stays, so these walks ask only what
the reader says and where its cursor stands. The reader's words are written down as they are heard,
and the walks need no focus logger and no inspector. As the toast leaves, the reader can stand on
Save the round or at the start of the main content, since some readers press a button without
focusing it, and neither is a fault. The last walk is for readers used with a keyboard, VoiceOver on
macOS and NVDA.

- **The message heard once.** It answers whether a toast is heard once, with its Undo named, and
  leaves the reader where it was.
    - **Before.** The page loaded, no toast in sight, NVDA's screen layout off, by NVDA+V, and the
      reader on Save the round, heard as `Save the round, button`.
    - **Press Save the round.** Logged: the reader's words. MUST: the reader says
      `Round saved. Undo is available.` once.
    - **Move on once.** Logged: the reader's words. MUST: the message is not said again, and the
      reader says `Rounds saved: 3`, so its cursor stayed on the button.
    - **After.** The toast in sight and the count at 3, where there was no toast and it read 2.
- **Undo reached and pressed.** It answers whether a reader finds Undo and stands somewhere useful
  once the toast is gone.
    - **Before.** After the walk above, the reader on `Rounds saved: 3` and the toast in sight.
    - **Move on to Undo,** with the reader's next item command. Logged: the reader's words. MUST:
      the message is met once on the way, never twice, and the reader says `Undo` as a button.
    - **Press Undo.** Logged: the reader's words. MUST: the toast is gone and the count reads 2.
      MUST: the reader is on Save the round or at the start of the main content.
    - **After.** The count at 2 and no toast, where it read 3 with one.
- **The toast dismissed by the keyboard.** It answers whether a reader can go to the toast and put
  it away, and keep what it said was done.
    - **Before.** Save the round pressed again, the toast in sight and the count at 3.
    - **Press F8,** with Fn on a Mac. Logged: the reader's words. MUST: the reader says `Undo` as a
      button. SHOULD, in NVDA: it says F8 as the button's key.
    - **Press Escape.** Logged: the reader's words. Where the first Escape in NVDA only leaves focus
      mode, it is pressed again, and that is noted. MUST: the toast is gone, the count still reads
      3, and the message is not said again. MUST: the reader is on Save the round or at the start of
      the main content.
    - **After.** No toast, where one was in sight.

### A row of tabs

The page is a row of three tabs named Game, each with a panel of one sentence, chosen by a press or
as the arrow keys reach it. It is served from a folder with design-kit installed, such as with
`npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Backgammon</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main id="main-content" tabindex="-1" class="dk-page">
            <h1>Backgammon</h1>
            <div class="dk-tabs" role="tablist" aria-label="Game">
                <button
                    type="button"
                    class="dk-tab"
                    role="tab"
                    id="scores-tab"
                    aria-selected="true"
                    aria-controls="scores"
                >
                    <span class="dk-tab-label">Scores</span>
                </button>
                <button
                    type="button"
                    class="dk-tab"
                    role="tab"
                    id="players-tab"
                    aria-selected="false"
                    aria-controls="players"
                    tabindex="-1"
                >
                    <span class="dk-tab-label">Players</span>
                </button>
                <button
                    type="button"
                    class="dk-tab"
                    role="tab"
                    id="rules-tab"
                    aria-selected="false"
                    aria-controls="rules"
                    tabindex="-1"
                >
                    <span class="dk-tab-label">Rules</span>
                </button>
            </div>
            <div id="scores" role="tabpanel" aria-labelledby="scores-tab">
                <p>Ana leads by four points.</p>
            </div>
            <div id="players" role="tabpanel" aria-labelledby="players-tab" hidden="">
                <p>Ana and Ben are at the table.</p>
            </div>
            <div id="rules" role="tabpanel" aria-labelledby="rules-tab" hidden="">
                <p>The first to seven points wins.</p>
            </div>
        </main>
        <script type="module">
            import { attachRoving } from './node_modules/@jasonsdevspace/design-kit/dist/controls.js';
            const row = document.querySelector('[role="tablist"]');
            const choose = (chosen) => {
                for (const tab of row.querySelectorAll('[role="tab"]')) {
                    tab.setAttribute('aria-selected', String(tab === chosen));
                    document.getElementById(tab.getAttribute('aria-controls')).hidden =
                        tab !== chosen;
                }
            };
            row.addEventListener('click', (event) => {
                const tab = event.target.closest('[role="tab"]');
                if (tab) choose(tab);
            });
            attachRoving(row, { onMove: choose });
        </script>
    </body>
</html>
```

Browser tests hold which tab a key moves to, so these walks ask only what the reader says. The
reader's words are written down as they are heard, and the walks need no focus logger and no
inspector. A stop on the row's own name, Game, or on a panel's name is no fault, and is passed with
one more move.

- **A tab, its state and its panel.** It answers whether a reader says which tab is chosen, says so
  again as another is pressed, and goes on to that tab's panel.
    - **Before.** The page loaded, NVDA's screen layout off, by NVDA+V, and the reader on the
      heading, Backgammon.
    - **Move on once.** Logged: the reader's words. MUST: the reader says `Scores`, that it is a tab
      and that it is selected. SHOULD: it says `Game`, and that the tab is the first of three.
    - **Move on once.** Logged: the reader's words. MUST: the reader says `Players` as a tab, and
      does not say it is selected.
    - **Press Players.** Logged: the reader's words. In NVDA, press Escape next where the press
      turned focus mode on, before moving off the tab. MUST: the reader is still on Players, and
      says it is selected, at once or as it is moved off and back on.
    - **Move on twice.** Logged: the reader's words. MUST: the reader says `Rules` as a tab, and
      then `Ana and Ben are at the table.`, with nothing of the other panels between them.
    - **After.** The reader in the panel of Players, where Scores was chosen before.
- **The arrow keys heard.** It answers whether a tab chosen by an arrow key is said with its state.
  It is walked with VoiceOver in Safari on macOS and with NVDA in Chrome.
    - **Before.** The page loaded again, Quick Nav off in VoiceOver, and DOM focus on Scores, by
      Tab, with Option held in Safari, and heard as the reader lands on it. In NVDA, Enter is then
      pressed to turn focus mode on.
    - **Press Right Arrow once.** Logged: the reader's words. MUST: the reader says `Players` as a
      tab, and that it is selected.
    - **After.** The panel of Players on the screen, where the panel of Scores was.

### A theme switch in a footer

The page is short, so its footer stands at the foot of the screen, and the footer holds the
reference's theme switch, marked `data-waits` to keep its room. The switch stays hidden until 10
seconds after Show the switch is pressed, which leaves time to put the reader on the footer's last
link first. It is served from a folder with design-kit installed, such as with `npx vite --host`, so
the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Rounds</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body class="dk-footer-page">
        <main id="main-content" tabindex="-1" class="dk-page">
            <h1>Rounds</h1>
            <button type="button" class="dk-button" id="show">Show the switch</button>
        </main>
        <footer class="dk-footer">
            <p class="dk-footer-links">
                <a href="#how">How it works</a><span aria-hidden="true">&nbsp;· </span
                ><a href="#license">MIT license</a>
            </p>
            <div class="dk-theme-switch" hidden data-waits>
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
                    <label class="dk-theme-switch-choice"
                        ><input type="radio" name="theme" value="system" checked /><span
                            >System</span
                        ></label
                    >
                    <label class="dk-theme-switch-choice"
                        ><input type="radio" name="theme" value="light" /><span>Light</span></label
                    >
                    <label class="dk-theme-switch-choice"
                        ><input type="radio" name="theme" value="dark" /><span>Dark</span></label
                    >
                    <span class="dk-visually-hidden" id="theme-note"
                        >Your choice is saved for every page of this site.</span
                    >
                </div>
            </div>
        </footer>
        <script type="module">
            import { attachThemeSwitch } from './node_modules/@jasonsdevspace/design-kit/dist/controls.js';
            document.querySelector('#show').addEventListener('click', () => {
                setTimeout(() => attachThemeSwitch(document.querySelector('.dk-footer')), 10000);
            });
        </script>
    </body>
</html>
```

Browser tests hold that nothing moves as the switch shows, in each engine, so these walks ask what
the reader says and where its cursor stands, with a look at the footer as the switch shows. The
reader's words are written down as they are heard, and the walks need no focus logger and no
inspector. The device is set to its light theme. A reader may stop at the group, by the name Theme,
before its first choice, and that stop is passed with one more move. It may say a choice's word and
its radio button in one stop or in two, one after the other, and the two are then judged together,
with one more move. It may say the line about the saved choice with the group, after Dark or both.
None of these is a fault, and each is noted under side effects.

- **The switch as it shows.** It answers whether a reader passes over the switch while it waits,
  keeps its place as it shows, and finds it after the footer's last link.
    - **Before.** The page loaded, no switch in sight and an empty row under the links, NVDA's
      screen layout off, by NVDA+V, and the reader on MIT license, heard as a link. No theme is
      saved from an earlier walk. A saved one shows only with the switch, as a page that turns dark
      or a choice other than System. System is then chosen, the page loaded again and the walk
      started over.
    - **Move on once.** Logged: the reader's words. MUST: the reader says none of Theme, System,
      Light and Dark. It may say the page ends, say nothing, say MIT license again or go on to the
      browser's own controls.
    - **Move back to Show the switch.** MUST: the reader says it as a button.
    - **Press Show the switch.** Logged: the reader's words, if any. The switch shows 10 seconds
      later.
    - **Move on to MIT license** before it does, with the reader's next item command or, on a phone
      or an iPad, a touch on the link. MUST: the reader says `MIT license` as a link. Where the
      switch shows first, the page is loaded again and the walk taken again.
    - **Wait until the switch shows,** with no scroll and no touch. MUST: the switch fills the row
      that was empty, and the links over it do not jump up as it shows. Where the browser's own bar
      grows or shrinks meanwhile, the footer can move with it. That is no fault, and the page is
      loaded again and the walk taken again.
    - **Move on once,** and once more where the reader stops at the group or says the choice in two
      stops. Logged: the reader's words. MUST: the reader says `System` as a radio button and as
      chosen, in its own words, with nothing before it but `Theme`, so its cursor stayed on MIT
      license. SHOULD: it says `Theme`.
    - **After.** The reader is on System, where it was on MIT license.
- **A theme chosen.** It answers whether a choice is heard as chosen once the page is drawn in it.
    - **Before.** After the walk above, the reader on System, heard as chosen, and the page light.
    - **Move on to Dark,** with the reader's next item command. Logged: the reader's words. MUST:
      the reader says `Light`, then `Dark`, each as a radio button, and says neither is chosen. It
      may say that each is not chosen, or give no state.
    - **Press Dark.** Logged: the reader's words. In NVDA, press Escape next where the press turned
      focus mode on, before moving off Dark, since the arrow keys choose a theme in focus mode.
      MUST: the page turns dark.
    - **Move back to Light.** MUST: the reader says `Light` as a radio button and does not say it is
      chosen, and the page stays dark.
    - **Move on to Dark.** Logged: the reader's words. MUST: the reader says `Dark` as a radio
      button and as chosen.
    - **After.** The page dark with Dark chosen, where it was light with System chosen. System is
      chosen again before the page is left, since the choice is saved.

### A row, a checkbox and a radio that are off

The page is the reference's list of brands, whose Bolt row is an off link row, and a plain form
under it that React draws. The form holds a `ChoiceField` of radios whose Next day choice is `off`
and a `CheckboxField` that is `off`, each with its reason in its words, as the reference writes
them, and a live Crux row after Bolt. Bolt keeps an `href` to this page with `?brand=bolt`, so a
press that got through would load the page with that query, and the page's listener on the document
stops it, as the reference's does. The page's last line shows the address's query, `Query: none`
when it has none, for a phone whose address bar hides it. `off` stops a press on either control
before React reads it. It is served from a folder that also has React installed, with
`npm install react react-dom`, such as with `npx vite --host`, so the phones reach it too:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Order</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main id="main-content" tabindex="-1" class="dk-page">
            <h1>Order</h1>
            <ul class="dk-rows" role="list" aria-label="Brands">
                <li>
                    <a class="dk-row" href="./acme/">
                        <span class="dk-row-text"><span class="dk-row-title">Acme</span></span>
                        <span class="dk-row-sign" aria-hidden="true">›</span>
                    </a>
                </li>
                <li>
                    <a class="dk-row" href="?brand=bolt" aria-disabled="true">
                        <span class="dk-row-text">
                            <span class="dk-row-title">Bolt</span>
                            <span class="dk-visually-hidden">,</span>
                            <span class="dk-row-detail">None with Acme</span>
                        </span>
                        <span class="dk-row-sign" aria-hidden="true">›</span>
                    </a>
                </li>
                <li>
                    <a class="dk-row" href="./crux/">
                        <span class="dk-row-text"><span class="dk-row-title">Crux</span></span>
                        <span class="dk-row-sign" aria-hidden="true">›</span>
                    </a>
                </li>
            </ul>
            <form id="order"></form>
            <p id="query"></p>
        </main>
        <script type="module">
            import { CheckboxField, ChoiceField } from '@jasonsdevspace/design-kit/react';
            import { createElement as h, Fragment } from 'react';
            import { createRoot } from 'react-dom/client';

            // Each press is logged once it has run its course, with the choices it leaves checked,
            // so a press that changes nothing is still seen to have reached the page.
            addEventListener(
                'click',
                (event) => {
                    const target = event.target;
                    setTimeout(() => {
                        const words = target.value ?? target.textContent.trim();
                        const checked = [...document.querySelectorAll('input:checked')]
                            .map((control) => control.value)
                            .join(', ');
                        console.log(
                            `click ${target.localName} "${words}", checked: ${checked || 'none'}`
                        );
                    });
                },
                true
            );

            document.querySelector('#query').textContent = `Query: ${location.search || 'none'}`;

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

            createRoot(document.querySelector('#order')).render(
                h(
                    Fragment,
                    null,
                    h(ChoiceField, {
                        label: 'Delivery',
                        name: 'delivery',
                        choices: [
                            { value: 'standard', label: 'Standard', defaultChecked: true },
                            {
                                value: 'next-day',
                                label: 'Next day',
                                hint: 'None to this address',
                                off: true,
                            },
                        ],
                    }),
                    h(CheckboxField, {
                        label: 'Gift wrap',
                        name: 'gift-wrap',
                        value: 'gift-wrap',
                        hint: 'None for an order this large',
                        off: true,
                    })
                )
            );
        </script>
    </body>
</html>
```

Browser tests hold how each is drawn and that a press changes nothing, so these walks ask what the
reader says and what the page shows after a press. The page logs each press in the console with the
choices it leaves checked, read through the remote inspector on a phone. They are walked with NVDA
in Firefox and in Chrome, JAWS in Chrome, VoiceOver in Safari on macOS and on an iPhone, and
TalkBack in Chrome on a Pixel. Each reader has its own word for off, unavailable in NVDA and JAWS,
dimmed in VoiceOver and disabled in TalkBack, and any of them counts as unavailable. A choice that
is not on is said as not checked in NVDA, JAWS and TalkBack and as unchecked in VoiceOver, which may
say nothing of a radio that is not chosen, and any of these counts as not checked. A reader may stop
at the Delivery group by its name before its first choice, and may read a choice's or the checkbox
field's reason after a pause, as its name or its description. Each is passed with one more move,
and none is a fault. The choices are drawn by React, since the plain markup's control takes the same
attribute and is drawn by the same rule, so it is said and drawn as React's is, and its press is
stopped by the page's own handler, which browser tests hold.

- **An off link row said and pressed.** It answers whether an off link row is said as unavailable,
  and whether a press on it opens nothing and leaves the reader on it.
    - **Before.** The page loaded, and the reader on Acme, heard as Acme and as a link.
    - **Move to the next item,** with VO-Right on macOS, a swipe right on a phone or the down arrow
      in NVDA or JAWS. Logged: the reader's words and how many moves they took. MUST: the reader
      says `Bolt` and `None with Acme` as a link, and says it is unavailable.
    - **Press Bolt,** with VO-Space on macOS, a double tap on a phone or Enter in NVDA or JAWS.
      Logged: the console's click line, the reader's words and the address the browser shows. MUST:
      no page opens, and the address has no `?brand=bolt`. MUST: on a phone, where the address bar
      hides the query, the page's last line says `Query: none`.
    - **Move on once.** Logged: the reader's words. MUST: the reader says `Crux`, so its cursor
      stayed on Bolt.
    - **After.** The console holds a click line for Bolt, where it held none, the address has no
      `?brand=bolt`, and the reader is past Bolt.
- **An off link row by Safari's Tab to each item.** It answers whether Tab stops on an off link row
  as it stops on the live rows beside it, once Safari is set to reach each item. It is walked in
  Safari on macOS by the keyboard alone, with no reader, and with "Press Tab to highlight each item
  on a webpage" on in Safari's Advanced settings.
    - **Before.** The page loaded, and focus in the address bar.
    - **Press Tab until focus is past Crux.** Logged: each place focus stops. MUST: focus stops on
      Acme, Bolt and Crux in turn, and Bolt is ringed as Acme and Crux are.
    - **Press Shift+Tab back to Bolt, then Enter.** Logged: the page's last line. MUST: it says
      `Query: none`.
    - **After.** Focus on Bolt, and the page's last line says `Query: none`, as it did.
- **An off link row tapped.** It answers whether a tap on an off link row goes nowhere. It is
  walked on each phone with no reader.
    - **Before.** The page loaded, with no reader on, and its last line says `Query: none`.
    - **Tap Bolt.** Logged: whether Bolt flashes a tap highlight. MUST: the page's last line says
      `Query: none`.
    - **After.** The page as it was, with its last line saying `Query: none`.
- **An off radio said and pressed.** It answers whether an off radio is said as unavailable and not
  chosen, and whether a press on it leaves the chosen radio as it was.
    - **Before.** The page loaded again, and the reader on Standard, heard as a radio button and as
      checked, or selected in VoiceOver.
    - **Move to the next item.** Logged: the reader's words. MUST: the reader says `Next day` and
      `None to this address` as a radio button, not checked, and says it is unavailable.
    - **Press Next day.** Logged: the console's click line and the reader's words. MUST: the reader
      says nothing of Next day being checked. MUST: Next day is drawn not chosen, and Standard
      chosen.
    - **After.** The console holds a click line for `next-day` or its words, ending
      `checked: standard`, where it held none.
- **An arrow key onto an off radio.** It answers whether the arrow key that chooses the next radio
  moves onto an off one without choosing it. It is walked where there is a keyboard, with NVDA and
  JAWS in focus mode and with VoiceOver on macOS with Quick Nav off.
    - **Before.** The page loaded again, and Standard focused by Tab, or Option-Tab in Safari, heard
      as a radio button and as checked, or selected in VoiceOver, and `document.activeElement.value`
      in the inspector gives `standard`.
    - **Press the down arrow.** Logged: the reader's words. MUST: the reader says `Next day` as a
      radio button, not checked, and says it is unavailable. MUST: Next day is drawn not chosen,
      with its focus ring, and Standard chosen.
    - **After.** `document.activeElement.value` in the inspector gives `next-day`, where it gave
      `standard`, and Standard is still chosen.
- **An off checkbox said and pressed.** It answers whether an off checkbox field is said as
  unavailable, and whether a press on it leaves it unchecked.
    - **Before.** The page loaded again, and the reader on Next day, heard as `Next day`.
    - **Move on to Gift wrap,** with the reader's next item command. Logged: the reader's words and
      how many moves they took. MUST: the reader says `Gift wrap` as a checkbox, not checked, and
      says it is unavailable. SHOULD: it says `None for an order this large`.
    - **Press Gift wrap.** Logged: the console's click line and the reader's words. MUST: the reader
      says nothing of Gift wrap being checked. MUST: the box is drawn unchecked.
    - **After.** The console holds a click line for Gift wrap, ending `checked: standard`, where it
      held none, and the box is unchecked.
- **Off in a contrast theme.** It answers whether the row, the radio and the checkbox that are off
  are drawn as off in Windows' own colors. It is walked with no reader, in Chrome on Windows, with
  the two themes [a Windows contrast theme](#a-windows-contrast-theme) names, chosen as it says.
    - **Before.** The page loaded in Chrome with no contrast theme on, in design-kit's own colors.
    - **Turn on Night sky,** press Apply and come back to Chrome. Logged: a screenshot. MUST: Bolt,
      Next day and Gift wrap are drawn in the theme's color for disabled text, and Acme and Standard
      are not. MUST: the boxes of Next day and Gift wrap are fainter than Standard's. MUST: every
      word can be read on what it stands on.
    - **Turn on Desert,** press Apply and come back to Chrome. Logged: a screenshot. MUST: the same
      as in Night sky.
    - **After.** The page in Desert's colors, where it was in design-kit's. The theme is put back to
      None, with Apply, once the look is kept.

### A Windows contrast theme

This look is for a release that changes a color, an edge, a focus ring or a state's mark. Browser
tests draw each piece in the one set of system colors a browser stands in for a theme, and Windows'
own themes pair their colors in ways of their own. The page holds the pieces that tell their state
by a color or an edge. It is served from a folder with design-kit installed, such as with
`npx vite --host`, so the Windows machine reaches it:

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>Edges</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link rel="stylesheet" href="node_modules/@jasonsdevspace/design-kit/dist/components.css" />
    </head>
    <body>
        <main id="main-content" tabindex="-1" class="dk-page">
            <h1>Edges</h1>
            <p>
                <button type="button" class="dk-button">Resting</button>
                <button type="button" class="dk-button" aria-pressed="true">Pressed</button>
                <button type="button" class="dk-button" aria-disabled="true">Off</button>
                <button type="button" class="dk-button dk-button-accent">Accent</button>
            </p>
            <div class="dk-tabs" role="group" aria-label="Show">
                <button type="button" class="dk-tab" aria-pressed="true">
                    <span class="dk-tab-label">Chosen tab</span>
                </button>
                <button type="button" class="dk-tab" aria-pressed="false">
                    <span class="dk-tab-label">Other tab</span>
                </button>
            </div>
            <nav aria-label="Pages">
                <ul class="dk-pills" role="list">
                    <li>
                        <a class="dk-pill" href="?" aria-current="page">
                            <span class="dk-pill-label">Current page</span>
                        </a>
                    </li>
                    <li>
                        <a class="dk-pill" href="?other"
                            ><span class="dk-pill-label">Other page</span></a
                        >
                    </li>
                </ul>
            </nav>
            <div class="dk-field">
                <label class="dk-field-label" for="right">A right field</label>
                <input class="dk-input" id="right" />
            </div>
            <div class="dk-field">
                <label class="dk-field-label" for="wrong">A wrong field</label>
                <p class="dk-field-error" id="wrong-error">
                    <span class="dk-visually-hidden">Error:</span> Enter a value.
                </p>
                <input
                    class="dk-input"
                    id="wrong"
                    aria-invalid="true"
                    aria-describedby="wrong-error"
                />
            </div>
            <div class="dk-callout dk-callout-danger">
                <div class="dk-callout-body">
                    <span class="dk-visually-hidden">Error:</span> A callout with an edge.
                </div>
            </div>
            <div class="dk-panel">
                <h2 class="dk-panel-title">A panel with an edge</h2>
                <div class="dk-close">
                    <button type="button" class="dk-button dk-button-text dk-button-quiet">
                        <span aria-hidden="true">×</span
                        ><span class="dk-visually-hidden">Close the panel</span>
                    </button>
                </div>
                <p>Its Close is in the corner.</p>
            </div>
        </main>
    </body>
</html>
```

It is walked with no reader, in Chrome on Windows. These are faults, each a fail:

- words that cannot be read on what they stand on
- Pressed, Chosen tab or Current page drawn the same as the one beside it
- Off drawn the same as Resting
- the wrong field drawn the same as the right one but for its words
- no edge around a button, a field, the callout or the panel, except the panel's ×, a quiet button,
  which has none in any colors

Two themes stand for the four, one dark and one light. A theme is chosen in Windows' Settings, under
Accessibility and then Contrast themes, where Apply turns it on.

- **States and edges in a contrast theme.** It answers whether each state, edge and focus ring still
  shows in Windows' own colors.
    - **Before.** The page loaded in Chrome with no contrast theme on, in design-kit's own colors.
    - **Turn on Night sky,** press Apply and come back to Chrome. Logged: a screenshot. MUST: the
      page's colors changed, and it has none of the faults above.
    - **Press Tab from Resting to the panel's ×.** MUST: each stop has a ring, the × among them.
    - **Turn on Desert,** press Apply and come back to Chrome. Logged: a screenshot. MUST: the page
      has none of the faults above.
    - **Press Tab through the page again,** from Resting to the panel's ×. MUST: each stop has a
      ring, the × among them.
    - **After.** The page in Desert's colors, where it was in design-kit's. The theme is put back to
      None, with Apply, once the look is kept.
