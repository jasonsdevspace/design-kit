# Accessibility

The design kit and its site at [design-kit.dev](https://design-kit.dev/) are built to meet the Web
Content Accessibility Guidelines, WCAG 2.2, at level AA, in the light theme and the dark one alike,
and are tested to that level. EN 301 549, the European standard the European Accessibility Act
relies on for services such as e-commerce, holds web content to the WCAG success criteria in its
clause 9: V4.1.1, published in September 2026, to WCAG 2.2, and V3.2.1, the version cited in the
EU's Official Journal when this was written, to WCAG 2.1. A page built with the kit answers for its
own conformance. This statement was last checked on November 16, 2026, against
the kit on its main branch.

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

The tests here run no screen reader, real phone or Windows contrast theme, so these were checked by
hand on the system and browser versions current on the day each was walked, and each worked.

- **Screen readers.** On November 16, 2026, the toast, the copy button, the stepper, the status
  line, the dialog and the sheet, the tabs, the field with a button and the tiles were walked with
  NVDA 2026.3 in Firefox and in Chrome on Windows, VoiceOver on macOS, on an iPhone 18 Pro and on a
  14-inch iPad Pro, and TalkBack on a Pixel 10. The status line spoke the same words twice when they
  were put in twice, in NVDA and in VoiceOver on iOS.
- **Phones.** That day, on the iPhone and the Pixel, each held on its side, a page kept clear of the
  notch, the on-screen keyboard left a field with a button and a sheet usable, and at twice the text
  size nothing was cut off.
- **A Windows contrast theme.** That day, a tile's edge, a quiet Close's focus ring and a tab row's
  rule each showed.
- **Screen readers on phones with 0.9.4.** On November 25, 2026, every component and control on
  the site was walked with VoiceOver on an iPhone and TalkBack on a Pixel phone.
- **A part named by its loading line.** On December 3, 2026, the page under [A part named by its
  loading line](#a-part-named-by-its-loading-line) was walked on macOS 26.6.2 in Firefox 161.0.1,
  Safari 27.0 and Chrome 158. Before the press, the article was named `Loading the product.` in
  each. Five seconds after it, the article was named `Ceramic mug` and focus was on the heading. No
  screen reader was walked on it.
- **A part that keeps focus.** On December 13, 2026, the steps under [A part that keeps
  focus](#a-part-that-keeps-focus) were walked on the live ShelfLens store rather than the page
  those steps build, with every answer held 3 seconds. The versions were not recorded. In VoiceOver
  in Safari on macOS, with focus following the VoiceOver cursor and without it, a category link that
  held focus was taken away, the reader was not pulled back from where the visitor had read on to,
  and where the visitor stayed put focus landed on the results heading. VoiceOver in Safari on an
  iPhone and TalkBack in Chrome on a Pixel were walked in the store's Filters drawer, which opens
  with focus on its title, the kit's target there, so those walks did not show whether the kit moved
  focus late at all.

## Steps to check by hand

These steps are walked by hand, and a walk is recorded under [Checked by hand](#checked-by-hand)
with the system and browser versions and the date.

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

- **Firefox.** Before the press, Firefox's Accessibility Inspector names the article `Loading the
product.` while the line waits. With `--dk-wait` at 0s and the page loaded again, it keeps that
  name once the line shows.
- **Safari.** Xcode's Accessibility Inspector, pointed at Safari, reads the same name while the line
  waits and once it shows.
- **JAWS.** Walk JAWS first. In Chrome on Windows, press Open the product. JAWS says the article's
  name, then the heading's once the content is drawn.
- **NVDA, VoiceOver and TalkBack.** Walk the JAWS step with NVDA in Firefox and in Chrome on
  Windows, VoiceOver in Safari on macOS and on an iPhone, and TalkBack in Chrome on a Pixel.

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

- **JAWS.** Walk JAWS first. In Chrome on Windows, press Sort. JAWS says `Copied.`, then
  `26 results.`, each once, with a pause between them, and nothing is said again as they leave.
  Press Long first. The long message is said whole, then `Copied.`. Press Say twice. `Saved.` is
  said twice.
- **NVDA, VoiceOver and TalkBack.** Walk the JAWS step with NVDA in Firefox and in Chrome on
  Windows, VoiceOver in Safari on macOS and on an iPhone, and TalkBack in Chrome on a Pixel.

Run the step again with the screen's line written as `<p class="dk-visually-hidden" role="status">`.
Each message is said once, and `Copied.` is not followed by the first message said again.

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

- **Each line heard as it shows.** With TalkBack in Chrome on a Pixel, VoiceOver in Safari on an
  iPhone and VoiceOver in Safari on macOS, load the page and leave the reader where it lands. Each
  line is said once as it shows, at 400ms, 5 seconds and 20, and nothing is said as the product
  draws.
- **The first line not said again.** On both phones, as the second line shows, only its words are
  said, and the first line is not said again with them. The same as the third shows.
- **Heard or read once while the page loads.** On both phones and on macOS, throttle the network to
  the slowest preset in the browser's developer tools, turn the cache off and load the page again,
  reading it as it loads. Each line is said as it shows or read in place, never both.
- **Script off.** In each browser, with JavaScript turned off, no waiting line shows or is read,
  and the `<noscript>` line shows and is read.
- **NVDA and JAWS.** Not walked. They read a page into a view of their own once it has loaded, so
  a line may be read there rather than said as it shows.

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

- **A double tap gives the filter focus.** On the Pixel, with TalkBack in Chrome and the page
  inspected from a computer through `chrome://inspect`, double tap Blue and read
  `document.activeElement` in the console before the answer lands. It is the Blue button. On the
  iPhone, with VoiceOver in Safari and Safari's Web Inspector on a Mac, do the same, then clear
  every filter and note where VoiceOver's cursor goes and what it says as the last one goes. If a
  double tap leaves focus off the button, the kit moves nothing for that reader, and the fix is to
  count a control pressed but never focused, as an arrival counts a press, landing with
  `preventScroll` forced on so a sighted tap never scrolls the page. In the walk, both phones said
  the drawer's title once the tapped link went, which is also where the drawer puts focus as it
  opens, so the walk settled neither this step nor whether the kit moved focus.
- **The status and the move both heard.** On both phones, double tap a filter. Once the answer
  lands, the reader says the results heading and `14 results.`, each once. If the status is dropped,
  nothing is lost, since the heading's name carries the count, as the reference has a target's name
  carry what changed. In the walk, VoiceOver on macOS said the status line after the move, and
  whether the phones said a status was not recorded.
- **The heading said as focus lands.** On both phones, the reader says `Results, 14 found` as focus
  lands on it. If it says nothing, the target is one a reader cannot hear, which the page fixes by
  its naming, with no change to the kit. In the walk, both phones said `Filters`, the drawer's
  title, after the link went, which shows the title is heard but not that the kit moved to it, and
  VoiceOver on macOS said the results heading.
- **NVDA.** Not walked. Whether a slow answer pulls NVDA's browse mode cursor back to the heading
  after the visitor has arrowed on into the results needs a walk on Windows.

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

- **The widget read as a page reads.** With TalkBack in Chrome on a Pixel and VoiceOver in Safari
  on an iPhone, swipe through the widget from the page's heading. The reader says the eyebrow, the
  heading, the field by its label with `3 products` after it, and the button as `Clear`, never as
  the sign it shows. Nothing of the hidden text shows on the screen.
- **NVDA.** Not walked. The hidden text is the kit's own rule, as on a page, so a widget is expected
  to read as a page does there, and no walk has confirmed it.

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
- No test runs a screen reader. What one would announce is checked through the names, roles and
  states the browser gives it, and a status line through each message added to it, the same words
  said twice put in twice. The screen readers themselves were walked by hand, as [Checked by
  hand](#checked-by-hand) records.
- The criteria a tool cannot judge, such as whether a heading describes its section or a link's
  words say where it leads, are held by no test here.
- A page that sets its own palette answers for the contrast of its own pairings.

## Reporting a barrier

If something in the kit or its site is hard or impossible to use, open an issue with the
[bug template](https://github.com/jasonsdevspace/design-kit/issues/new?template=3-bug.md). Say what
you were trying to do, on which page or with which component, and the browser and any assistive
technology you use. The acceptance criteria and the size are for whoever fixes it, and can be left
empty. It is handled as a bug. A barrier that is also a security issue goes to the
[security policy](../.github/SECURITY.md) instead.
