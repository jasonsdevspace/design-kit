# What each test holds

Each promise design-kit makes is held by a test. This page lists some of them by area, each linked
to its file, and most of the browser specs are not on it. The ones a page leans on most are in [the
README](../README.md#the-gotchas-and-the-test-behind-each). The files that hold each group of pieces
the site shows are listed in [`examples/held.ts`](../packages/design-kit/examples/held.ts), and each
browser spec says what it holds in a comment near its top. A path that does not start with
`packages/site/` is under `packages/design-kit/`.

## Cascade layers, weight and contrast

| Gotcha                                                                                                    | Where it is tested                                                                  |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| A page's layers placed before the `dk` layer lose to it unless they name `dk` first                       | [`e2e/sheets.spec.ts`](../packages/design-kit/e2e/sheets.spec.ts)                   |
| A waiting copy button or theme switch keeps its room beside a reset's important rule for hidden           | [`e2e/sheets.spec.ts`](../packages/design-kit/e2e/sheets.spec.ts)                   |
| Each rule is in its own dk layer, and only a class, a focus rule or an allowed pseudo-element adds weight | [`src/scope.test.ts`](../packages/design-kit/src/scope.test.ts)                     |
| Every rule past the page chrome sits in a `:where()`, the explainer's layout included                     | [`src/scope.test.ts`](../packages/design-kit/src/scope.test.ts)                     |
| A page's `::before` and `::after` take the border box                                                     | [`e2e/sheets.spec.ts`](../packages/design-kit/e2e/sheets.spec.ts)                   |
| Reduced motion reaches `::before`, `::after`, `::backdrop` and a view transition                          | [`e2e/sheets.spec.ts`](../packages/design-kit/e2e/sheets.spec.ts)                   |
| Reduced motion cuts a page's important transition, unlayered or layered after `dk`                        | [`e2e/sheets.spec.ts`](../packages/design-kit/e2e/sheets.spec.ts)                   |
| A palette set on a container restyles only what is inside it                                              | [`e2e/sheets.spec.ts`](../packages/design-kit/e2e/sheets.spec.ts)                   |
| The focus ring is drawn in the accent, and not on a section a skip link moves focus to                    | [`e2e/sheets.spec.ts`](../packages/design-kit/e2e/sheets.spec.ts)                   |
| A label hidden from the eye is still read by a screen reader                                              | [`e2e/sheets.spec.ts`](../packages/design-kit/e2e/sheets.spec.ts)                   |
| A link in running text is underlined in both themes and forced colors, and a linked piece is not          | [`e2e/links.spec.ts`](../packages/design-kit/e2e/links.spec.ts)                     |
| Text, the accent and a control's edge pass on the highlight and each callout's ground                     | [`src/tokens.test.ts`](../packages/design-kit/src/tokens.test.ts)                   |
| Each root token is in the design tokens file in both themes, or named with why the format cannot hold it  | [`src/tokens.resolver.test.ts`](../packages/design-kit/src/tokens.resolver.test.ts) |
| A rule on the root reads its lengths in em, since Safari draws a root's own rem from 16px at any size     | [`src/scope.test.ts`](../packages/design-kit/src/scope.test.ts)                     |

## The theme script and the Vite plugin

| Gotcha                                                                                                                | Where it is tested                                                  |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Nothing saved, `system`, an unknown value and refused storage follow the system                                       | [`e2e/theme.spec.ts`](../packages/design-kit/e2e/theme.spec.ts)     |
| A browser that cannot report its scheme draws light or the saved theme, and hears other tabs                          | [`e2e/theme.spec.ts`](../packages/design-kit/e2e/theme.spec.ts)     |
| The theme follows the system as it changes, while nothing is saved                                                    | [`e2e/theme.spec.ts`](../packages/design-kit/e2e/theme.spec.ts)     |
| A choice saved in another tab, or storage cleared there, reaches the page                                             | [`e2e/theme.spec.ts`](../packages/design-kit/e2e/theme.spec.ts)     |
| A page restored by Back draws the theme saved while it was away                                                       | [`e2e/theme.spec.ts`](../packages/design-kit/e2e/theme.spec.ts)     |
| A page in the dark theme prints the light values                                                                      | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx) |
| The key and the themes a site saves are fixed, and the tokens have a rule for each                                    | [`src/theme.test.ts`](../packages/design-kit/src/theme.test.ts)     |
| The script holds nothing that would end its element, and compiles                                                     | [`src/theme.test.ts`](../packages/design-kit/src/theme.test.ts)     |
| A page with no placeholder, or with two, fails the build                                                              | [`src/vite.test.ts`](../packages/design-kit/src/vite.test.ts)       |
| The hash is of the script exactly as the plugin writes it                                                             | [`src/vite.test.ts`](../packages/design-kit/src/vite.test.ts)       |
| The floor both READMEs, the accessibility statement and the site's explainer give is the one design-kit gives a build | [`src/vite.test.ts`](../packages/design-kit/src/vite.test.ts)       |

## The React components

| Gotcha                                                                                                     | Where it is tested                                                                |
| ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| The chrome draws the markup a page without React writes, and opens no link in a new tab                    | [`src/react.test.tsx`](../packages/design-kit/src/react.test.tsx)                 |
| A button never submits unless a page says so, and an off one runs no click handler                         | [`src/react.test.tsx`](../packages/design-kit/src/react.test.tsx)                 |
| A toggle has `aria-pressed` whether on or off, and an action has none                                      | [`src/react.test.tsx`](../packages/design-kit/src/react.test.tsx)                 |
| A button hands its ref on to the `<button>` it draws                                                       | [`src/react.test.tsx`](../packages/design-kit/src/react.test.tsx)                 |
| Focus moved through a button's ref lands on the design-kit button                                          | [`e2e/ref.spec.ts`](../packages/design-kit/e2e/ref.spec.ts)                       |
| A field's ref is typed as the `<input>` or `<select>` it draws, and one of another is refused              | [`src/react.test.tsx`](../packages/design-kit/src/react.test.tsx)                 |
| Focus moved through a field's ref, after the field is drawn again, lands on its control                    | [`e2e/ref.spec.ts`](../packages/design-kit/e2e/ref.spec.ts)                       |
| A field lists only what it draws in `aria-describedby`, and is invalid only with an error                  | [`src/react.test.tsx`](../packages/design-kit/src/react.test.tsx)                 |
| A callout has a role only when the page asks, and its actions sit outside the message                      | [`src/react.test.tsx`](../packages/design-kit/src/react.test.tsx)                 |
| A live callout with nothing to say is still drawn, and success, warning and danger say their tone in words | [`src/react.test.tsx`](../packages/design-kit/src/react.test.tsx)                 |
| Markup in the words of a toast, a status line or a field's error is shown as text                          | [`src/words-as-text.test.tsx`](../packages/design-kit/src/words-as-text.test.tsx) |

## The page chrome in the browser

| Gotcha                                                                                                                           | Where it is tested                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| The strip is one row over its rule on a wide screen, and rows of links on a phone                                                | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |
| A demo's switches sit beside the links on a wide screen, and on a row below them on a phone                                      | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |
| A strip's switches keep clear of its edges on a phone, with a select as tall as their row                                        | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |
| The strip keeps the room of switches on their way, at the height they give it at every width                                     | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |
| The skip link is out of sight until the keyboard reaches it, and lands on the content                                            | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |
| A skip link inside a positioned box stays out of sight and out of the way of a click until focused                               | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |
| A page can answer the skip link itself, with its address and its history unchanged                                               | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |
| The focused skip link is a box in forced colors, by an edge in the link's color                                                  | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |
| The footer's rule spans the page, and its text and the strip's links line up in the column                                       | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |
| The chrome's link to the current page stands apart by its weight, in each theme and forced colors                                | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |
| A marked theme switch in a demo's footer moves nothing as it shows, on a short page and a long one                               | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |
| A site header that folds shows its button under 40rem and its pages from there, and one without the class folds only under 20rem | [`e2e/site-header-fold.spec.tsx`](../packages/design-kit/e2e/site-header-fold.spec.tsx)   |
| A site header's open list is inside the screen, each page a thumb tall, and closes with no script                                | [`e2e/site-header-fold.spec.tsx`](../packages/design-kit/e2e/site-header-fold.spec.tsx)   |
| The theme switch's list and a site header's pages are never open together                                                        | [`e2e/site-header-fold.spec.tsx`](../packages/design-kit/e2e/site-header-fold.spec.tsx)   |
| A pinned site header that folds keeps its open list under its button, and never covers focus                                     | [`e2e/site-header-pinned.spec.ts`](../packages/design-kit/e2e/site-header-pinned.spec.ts) |
| The chrome has no axe findings in either theme, at both widths, on a demo and its explainer                                      | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |
| The chrome draws with no inline style, under a policy that allows styles only from its origin                                    | [`e2e/chrome.spec.tsx`](../packages/design-kit/e2e/chrome.spec.tsx)                       |

## Buttons, fields and callouts in the browser

| Gotcha                                                                                                | Where it is tested                                                                |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Field text is 16px or more on a phone, and every control fits 320px wide                              | [`e2e/controls.spec.tsx`](../packages/design-kit/e2e/controls.spec.tsx)           |
| An off button stays in the tab order, and is drawn as a disabled one is                               | [`e2e/controls.spec.tsx`](../packages/design-kit/e2e/controls.spec.tsx)           |
| A pressed toggle has a thicker edge as well as a ground, and keeps its name                           | [`e2e/controls.spec.tsx`](../packages/design-kit/e2e/controls.spec.tsx)           |
| A field is named by its label, and described by its hint and then its error                           | [`e2e/controls.spec.tsx`](../packages/design-kit/e2e/controls.spec.tsx)           |
| The focus ring follows the keyboard, on the accent button and inside every callout                    | [`e2e/controls.spec.tsx`](../packages/design-kit/e2e/controls.spec.tsx)           |
| Pressed and off stay apart in forced colors, a callout keeps its edge, and the select's arrow returns | [`e2e/controls.spec.tsx`](../packages/design-kit/e2e/controls.spec.tsx)           |
| An empty live callout draws nothing, and takes the callout's look once it is filled                   | [`e2e/controls.spec.tsx`](../packages/design-kit/e2e/controls.spec.tsx)           |
| A control below a live callout stays where focus put it, in view, as the callout's words go in        | [`e2e/callout-room.spec.tsx`](../packages/design-kit/e2e/callout-room.spec.tsx)   |
| Fields side by side share a line where they fit and stack where they do not, every label whole        | [`e2e/fields.spec.tsx`](../packages/design-kit/e2e/fields.spec.tsx)               |
| A field's button stays beside its control in a row of fields where both fit, and moves no neighbor    | [`e2e/field-measure.spec.tsx`](../packages/design-kit/e2e/field-measure.spec.tsx) |
| A field's placeholder is read in both themes, in the page's own quiet text                            | [`e2e/fields.spec.tsx`](../packages/design-kit/e2e/fields.spec.tsx)               |
| The controls have no axe findings in any state, in either theme, wide and on a phone                  | [`e2e/controls.spec.tsx`](../packages/design-kit/e2e/controls.spec.tsx)           |

## The controls and hooks in the browser

| Gotcha                                                                                                                                                                                 | Where it is tested                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| A form that fails its constraints is refused before the page's handler, with design-kit's errors and no bubble                                                                         | [`e2e/checked.spec.tsx`](../packages/design-kit/e2e/checked.spec.tsx)             |
| An error summary takes focus from two fields in error up, and a line in it brings the field in with its label and its error, clear of a pinned header                                  | [`e2e/error-summary.spec.tsx`](../packages/design-kit/e2e/error-summary.spec.tsx) |
| Words a visitor must hear are not lost on a shared status line                                                                                                                         | [`e2e/shared-line.spec.tsx`](../packages/design-kit/e2e/shared-line.spec.tsx)     |
| A copy button says the same words through a page's own function as on a line, beside a message, a waiting progress and in a dialog                                                     | [`e2e/copy-says.spec.tsx`](../packages/design-kit/e2e/copy-says.spec.tsx)         |
| A view's heading takes focus only for a recent press, never for Tab or typing                                                                                                          | [`e2e/focus.spec.tsx`](../packages/design-kit/e2e/focus.spec.tsx)                 |
| A grid and a tab row are one Tab stop moved by the arrows                                                                                                                              | [`e2e/roving.spec.tsx`](../packages/design-kit/e2e/roving.spec.tsx)               |
| A busy button saves once however often it is pressed                                                                                                                                   | [`e2e/busy.spec.tsx`](../packages/design-kit/e2e/busy.spec.tsx)                   |
| Each hook attaches a swapped element and sets nothing again on a redraw                                                                                                                | [`e2e/hooks.spec.tsx`](../packages/design-kit/e2e/hooks.spec.tsx)                 |
| A piece taken down leaves no listener, observer, timer or animation frame running                                                                                                      | [`e2e/leaks.spec.tsx`](../packages/design-kit/e2e/leaks.spec.tsx)                 |
| When the page removes the focused control, focus lands where the page names, once the window comes back where it was in the background, and nothing moves once focus has left the part | [`e2e/kept-focus.spec.tsx`](../packages/design-kit/e2e/kept-focus.spec.tsx)       |
| A panel under its button closes as focus leaves it, for a frame too, and Safari's press on its button or a box in it keeps focus there                                                 | [`e2e/popover.spec.tsx`](../packages/design-kit/e2e/popover.spec.tsx)             |
| A dark part draws dark and what opens from it draws as the page does, closing too, in each theme, on paper and in forced colors                                                        | [`e2e/dark-part.spec.tsx`](../packages/design-kit/e2e/dark-part.spec.tsx)         |

## Explainer pages

| Gotcha                                                                                        | Where it is tested                                                        |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| An explainer marks its link to how it works as the current page in the strip and the footer   | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |
| An explainer's text starts where the strip's links do, and holds to the measure               | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |
| A line of the lead and of body text runs to 80 characters or fewer on a wide screen           | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |
| A section opens with its rule, its number, its heading and then its text                      | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |
| The page never scrolls sideways at any width or text size, and only the frames do             | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |
| Nothing clips text spaced out as far as WCAG asks, on a phone                                 | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |
| Each frame is named by its title, and the keyboard reaches and scrolls it                     | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |
| A table reads by its column and row headers, with its figures set to the right                | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |
| Code keeps its lines whole, and inline code is a step under the text and breaks where it must | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |
| The skip link lands on the content, and an in-page link keeps its section's number in sight   | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |
| No section is a landmark, each frame is, and the steps stay a list                            | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |
| A panel sits on the card ground, with an edge that stays in forced colors                     | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |
| An explainer page has no axe findings in either theme, wide and on a phone                    | [`e2e/explainer.spec.tsx`](../packages/design-kit/e2e/explainer.spec.tsx) |

## The packed package and the markup the docs print

| Gotcha                                                                                                                                                                        | Where it is tested                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Each sheet resolves and each module loads from the packed package, on the oldest Node                                                                                         | [`smoke/consumer.mjs`](../packages/design-kit/smoke/consumer.mjs)                         |
| A page with no build tool loads the sheets and the controls by the paths the README gives, and every module the controls import is in the package                             | [`smoke/consumer.mjs`](../packages/design-kit/smoke/consumer.mjs)                         |
| Each rule ships at the place, the values and the weight its source gives it, and matches the same, minified or not                                                            | [`smoke/sheets.test.ts`](../packages/design-kit/smoke/sheets.test.ts)                     |
| No name for the list of pieces out of sight ships unfilled, and the build stops on any other name that starts with `:--`                                                      | [`smoke/sheets.test.ts`](../packages/design-kit/smoke/sheets.test.ts)                     |
| No shipped rule ends on a part that counts neighbors or looks ahead to one with no class or element named to check first                                                      | [`smoke/sheets.test.ts`](../packages/design-kit/smoke/sheets.test.ts)                     |
| A selector the build opens matches what it did, whatever its lists, chains, quotes and unknown names                                                                          | [`smoke/open-selectors.test.ts`](../packages/design-kit/smoke/open-selectors.test.ts)     |
| Every example draws the same from the shipped sheets as from their source, at rest, in forced colors, hovered and focused                                                     | [`e2e/shipped.spec.ts`](../packages/design-kit/e2e/shipped.spec.ts)                       |
| The strip draws its markup from the packed package, with the React a page has                                                                                                 | [`smoke/consumer.mjs`](../packages/design-kit/smoke/consumer.mjs)                         |
| A field makes its ids with `useId` in a server render of the packed package                                                                                                   | [`smoke/consumer.mjs`](../packages/design-kit/smoke/consumer.mjs)                         |
| Each block of a piece's markup in the reference is what its example draws                                                                                                     | [`examples/readme.test.ts`](../packages/design-kit/examples/readme.test.ts)               |
| Each block of TypeScript, React and JavaScript in the reference and the READMEs compiles against the sources, and no block names an entry, class or property design-kit lacks | [`examples/fences.test.ts`](../packages/design-kit/examples/fences.test.ts)               |
| Each props table in the reference lists every prop design-kit gives its component and no other, and every component with props has a table                                    | [`smoke/props.test.ts`](../packages/design-kit/smoke/props.test.ts)                       |
| Each state the site shows draws the attribute printed under it                                                                                                                | [`examples/states.test.tsx`](../packages/design-kit/examples/states.test.tsx)             |
| Each state's React draws the state's own markup, laid out as the repository lays out code                                                                                     | [`examples/states.test.tsx`](../packages/design-kit/examples/states.test.tsx)             |
| The code copied for a dialog, a toast, tabs, a copy button, a table, a stepper that waits and a load said on the status line works as it is copied, in React and without it   | [`e2e/attached-examples.spec.tsx`](../packages/design-kit/e2e/attached-examples.spec.tsx) |
| Each state's React draws what the version the site pins draws for the state                                                                                                   | [`packages/site/src/code.test.ts`](../packages/site/src/code.test.ts)                     |
| The package exports what the smoke test loads and nothing else, has a changelog entry for this version, and packs only its README, its license and any build                  | [`smoke/package.test.ts`](../packages/design-kit/smoke/package.test.ts)                   |

## The showcase site

| Gotcha                                                                                                                                          | Where it is tested                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Every page of the site has no axe findings in either theme, on a phone and a wide screen                                                        | [`packages/site/e2e/site.spec.ts`](../packages/site/e2e/site.spec.ts)                         |
| No page of the site scrolls sideways at any width or at twice the text size, or cuts off text under wider spacing                               | [`packages/site/e2e/site.spec.ts`](../packages/site/e2e/site.spec.ts)                         |
| The site draws under `style-src 'self'`, its scripts the theme script by its hash and its own path                                              | [`packages/site/e2e/site.spec.ts`](../packages/site/e2e/site.spec.ts)                         |
| The site pins one exact release of design-kit, and the modules it imports from `packages/design-kit` take only types from the package's sources | [`packages/site/src/published.test.ts`](../packages/site/src/published.test.ts)               |
| The deployed policy allows scripts from the site's own path and the theme script's hash, never the whole origin                                 | [`packages/site/src/policy.test.ts`](../packages/site/src/policy.test.ts)                     |
| A counted visit leaves no cookie and nothing in the browser's storage                                                                           | [`packages/site/e2e/analytics.spec.ts`](../packages/site/e2e/analytics.spec.ts)               |
| A copy of a state in the other theme draws in that theme                                                                                        | [`packages/site/e2e/site.spec.ts`](../packages/site/e2e/site.spec.ts)                         |
| Tab reaches every stop on each page of the site in either theme and never stops inside a copy in the other theme                                | [`packages/site/e2e/keyboard.spec.ts`](../packages/site/e2e/keyboard.spec.ts)                 |
| The tokens page draws each swatch in the value printed beside it, and lists every pairing tightest first                                        | [`packages/site/e2e/tokens.spec.ts`](../packages/site/e2e/tokens.spec.ts)                     |
| The page chrome page draws each state as a picture, around the live design-kit chrome                                                           | [`packages/site/e2e/page-chrome.spec.ts`](../packages/site/e2e/page-chrome.spec.ts)           |
| The app pieces page draws the frame and the tab bar as pictures, and the grids, rows and table live                                             | [`packages/site/e2e/app-pieces.spec.ts`](../packages/site/e2e/app-pieces.spec.ts)             |
| The explainer pieces page draws each piece live, and the explainer's layout as a picture                                                        | [`packages/site/e2e/explainer-pieces.spec.ts`](../packages/site/e2e/explainer-pieces.spec.ts) |
| The site's explainer marks itself the current page, and every other page's footer leads to it                                                   | [`packages/site/e2e/how-it-works.spec.ts`](../packages/site/e2e/how-it-works.spec.ts)         |
| Every link within the site leads to one of its pages, and to the id it names, where it names one                                                | [`packages/site/e2e/site.spec.ts`](../packages/site/e2e/site.spec.ts)                         |
| The theme switch shows and saves the portfolio's choice, follows another tab, and works without storage                                         | [`packages/site/e2e/theme-switch.spec.ts`](../packages/site/e2e/theme-switch.spec.ts)         |
| Each live state's code shows the markup its copy draws, and copies or selects it with the status saying which                                   | [`packages/site/e2e/state-code.spec.ts`](../packages/site/e2e/state-code.spec.ts)             |
| Each state's copies fill the column, both named, and its live toggle and panel change when pressed                                              | [`packages/site/e2e/state-copies.spec.ts`](../packages/site/e2e/state-copies.spec.ts)         |
| A page loads the live examples' script only where it shows one, and no page loads more than two scripts                                         | [`packages/site/e2e/site.spec.ts`](../packages/site/e2e/site.spec.ts)                         |
