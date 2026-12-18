<p><a href="https://design-kit.dev/"><picture>
<source media="(prefers-color-scheme: dark)" srcset=".github/readme/mark-dark.svg">
<img src=".github/readme/mark-light.svg" alt="The design-kit site" width="48" height="48">
</picture></a></p>

# design-kit

**A design system for a web page or a small app, with React or without it.**

It draws the portfolio at [jasonsdevspace.com](https://jasonsdevspace.com), and ShelfLens and Game
Table Tally are built on it. You get colors and type, a light and dark theme that follows the
visitor's choice, and ready-made pieces such as buttons, form fields, callouts, dialogs, a tab bar
and page layouts. It also carries behavior a page attaches with a plain function or a React hook,
such as checking a form before it sends and showing what is wrong in each field, a status line
several parts share, focus moved after a change or kept when the focused control is removed, and
arrow keys through a grid. Each piece is built to work by keyboard and screen reader, and in forced
colors. It ships on npm as `@jasonsdevspace/design-kit`.

**[See every piece live](https://design-kit.dev/)** ·
[Read how it works](https://design-kit.dev/how-it-works/) ·
[Install it from npm](https://www.npmjs.com/package/@jasonsdevspace/design-kit) ·
[Read the reference](packages/design-kit/REFERENCE.md) ·
[Read the accessibility statement](docs/ACCESSIBILITY.md)

<a href="https://design-kit.dev/"><img src=".github/readme/both-themes.png" alt="The design-kit site, showing its buttons, an email field and a callout in the light and dark themes side by side" width="543"></a>

## Why I built it

My demos each carried their own copy of the same things. ShelfLens and inventory-reservations
shipped the same script to set the visitor's theme, line for line, and each named its colors its own
way. A change to how a theme is chosen had to be made in every repository, and every new demo would
have copied it again.

I wanted one package a demo could load beside its own styles, with neither side overruling the
other. ShelfLens now draws from the published package, pinned to one version. The package makes
these promises, and since a style that quietly loses to another one shows no error, a test holds
each.

- **A page's own styles win.** The design-kit styles never fight the page they sit in, so a demo
  can load them beside the ones it already has. The one rule that holds over a page is reduced
  motion, for a visitor who asks for less.
- **The theme never flashes.** A visitor's light or dark choice on the portfolio is set before a
  demo draws anything.
- **The colors are measured.** The default colors are measured for contrast in both themes, and
  every page of the site is checked for accessibility and speed on each change.

## A path through the site

Start at [the home page](https://design-kit.dev/). The theme switch at the top of each page saves
your choice for every page of the site. The site's [privacy page](https://design-kit.dev/privacy/)
says what it counts of a visit, and how a browser turns the count off.

- **[Tokens and theme](https://design-kit.dev/tokens/)** shows every color role in
  both themes and the contrast of each pairing it is meant for.
- **[Controls](https://design-kit.dev/controls/)** shows buttons, fields, steppers,
  callouts and dialogs in every state, with the code that draws each.
- **[App pieces](https://design-kit.dev/app-pieces/)** shows the frame, dock, tab
  bar, grids, rows and tables of a phone app.
- **[Layouts](https://design-kit.dev/layouts/)** shows the content page, bands with a
  hero, groups of sections, stacks and split rows a page is laid out with.
- **[Page chrome](https://design-kit.dev/page-chrome/)** shows the skip link, strip, site header and
  footer around a demo.
- **[Explainer pieces](https://design-kit.dev/explainer-pieces/)** shows the layout,
  steps, panels, tables and code blocks of a page that explains how a demo works.
- **[How it works](https://design-kit.dev/how-it-works/)** is that kind of page,
  written about design-kit itself.
- **[The pieces together](https://design-kit.dev/together/)** stacks the newer pieces
  as an app's home page stacks them, each set apart from the one it sits on.
- **[Behavior](https://design-kit.dev/behavior/)** shows a refused form, a busy
  button, the arrow keys through a grid, focus moved after a change and a part of the page that
  loads, each saying what happened on its status line.
- **[A page's own palette](https://design-kit.dev/own-palette/)** shows a page drawn
  in its own colors and column, with its rules in a layer after the design-kit one.

The rest of this page is for engineers.

## Using it

[![Version on npm](https://img.shields.io/npm/v/@jasonsdevspace/design-kit?color=0969da)](https://www.npmjs.com/package/@jasonsdevspace/design-kit)

```sh
npm install --save-exact @jasonsdevspace/design-kit
```

> [!IMPORTANT]
> Before 1.0.0 a patch can carry Upgrading notes, so the install pins one exact version and a site
> moves to a new one once those notes are read.

A page loads the sheets, tokens first, through a bundler that resolves package exports, such as
Vite. A Vite build takes the theme script from the plugin, which puts it inline where the page's
head holds `<!-- theme-script -->`, and its browser target from `browserFloor()`.

```css
@import '@jasonsdevspace/design-kit/tokens.css';
@import '@jasonsdevspace/design-kit/base.css';
@import '@jasonsdevspace/design-kit/components.css';
```

```ts
import { browserFloor, themeScriptPlugin } from '@jasonsdevspace/design-kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [themeScriptPlugin()],
    build: { target: browserFloor() },
});
```

[Setup in the package README](packages/design-kit/README.md#setup) gives the Node version and
peers, [the theme script](packages/design-kit/README.md#the-theme-script) covers the rest, a page
without Vite included, and [what each entry exports](packages/design-kit/README.md#what-it-exports)
lists the entries.
[The reference](packages/design-kit/REFERENCE.md) gives the markup, rules and React props for every
piece, with [layers and palettes](packages/design-kit/REFERENCE.md#layers-and-palettes) for a page
with layers of its own, and [the theme
contract](packages/design-kit/REFERENCE.md#the-theme-contract).

## Browser support

Baseline widely available, read on 2026-12-04, sets the floor: Chrome and Edge 125, Firefox 126 and
Safari 17.5. It covers the `light-dark()` the color roles are written with and `:has()`, and cascade
layers and `:where()` are older than either. A build that takes the floor from design-kit,
`browserFloor()` as Vite's target and `lightningcssFloor()` for Lightning CSS, which Vite would
otherwise give lower targets, keeps each `light-dark()` as written, as [the package
README](packages/design-kit/README.md#browser-support) shows. What falls short at the floor, and
what no test here covers, is under [known limitations](docs/ACCESSIBILITY.md#known-limitations).

## The gotchas, and the test behind each

Each promise design-kit makes is held by a test. These are the ones a page leans on most, and the
rest follow by area. Each test links to its file, and a path that does not start with
`packages/site/` is under `packages/design-kit/`.

| Gotcha                                                                                                           | Where it is tested                                                   |
| ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| A page's own rule outside a layer wins, however little it weighs, and a design-kit piece marked `hidden` is gone | [`e2e/sheets.spec.ts`](packages/design-kit/e2e/sheets.spec.ts)       |
| Every measured pairing passes its WCAG ratio in both themes                                                      | [`src/tokens.test.ts`](packages/design-kit/src/tokens.test.ts)       |
| The theme is set before the body is parsed                                                                       | [`e2e/theme.spec.ts`](packages/design-kit/e2e/theme.spec.ts)         |
| A button and a field stand level, at the field height wide and the target on a phone                             | [`e2e/controls.spec.tsx`](packages/design-kit/e2e/controls.spec.tsx) |
| A build that takes the design-kit floor keeps each `light-dark()` as written, with either CSS transformer        | [`src/vite.test.ts`](packages/design-kit/src/vite.test.ts)           |
| Every page of the site meets the Lighthouse gates ShelfLens is held to                                           | `packages/site/bench/lighthouse.ts`                                  |

<details>
<summary>Cascade layers, weight and contrast</summary>

| Gotcha                                                                                                    | Where it is tested                                                               |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| A page's layers placed before the `dk` layer lose to it unless they name `dk` first                       | [`e2e/sheets.spec.ts`](packages/design-kit/e2e/sheets.spec.ts)                   |
| Each rule is in its own dk layer, and only a class, a focus rule or an allowed pseudo-element adds weight | [`src/scope.test.ts`](packages/design-kit/src/scope.test.ts)                     |
| Every rule past the page chrome sits in a `:where()`, the explainer's layout included                     | [`src/scope.test.ts`](packages/design-kit/src/scope.test.ts)                     |
| A page's `::before` and `::after` take the border box                                                     | [`e2e/sheets.spec.ts`](packages/design-kit/e2e/sheets.spec.ts)                   |
| Reduced motion reaches `::before`, `::after`, `::backdrop` and a view transition                          | [`e2e/sheets.spec.ts`](packages/design-kit/e2e/sheets.spec.ts)                   |
| Reduced motion cuts a page's important transition, unlayered or layered after `dk`                        | [`e2e/sheets.spec.ts`](packages/design-kit/e2e/sheets.spec.ts)                   |
| A palette set on a container restyles only what is inside it                                              | [`e2e/sheets.spec.ts`](packages/design-kit/e2e/sheets.spec.ts)                   |
| The focus ring is drawn in the accent, and not on a section a skip link moves focus to                    | [`e2e/sheets.spec.ts`](packages/design-kit/e2e/sheets.spec.ts)                   |
| A label hidden from the eye is still read by a screen reader                                              | [`e2e/sheets.spec.ts`](packages/design-kit/e2e/sheets.spec.ts)                   |
| A link in running text is underlined in both themes and forced colors, and a linked piece is not          | [`e2e/links.spec.ts`](packages/design-kit/e2e/links.spec.ts)                     |
| Text, the accent and a control's edge pass on the highlight and each callout's ground                     | [`src/tokens.test.ts`](packages/design-kit/src/tokens.test.ts)                   |
| Each root token is in the design tokens file in both themes, or named with why the format cannot hold it  | [`src/tokens.resolver.test.ts`](packages/design-kit/src/tokens.resolver.test.ts) |
| A rule on the root reads its lengths in em, since Safari draws a root's own rem from 16px at any size     | [`src/scope.test.ts`](packages/design-kit/src/scope.test.ts)                     |

</details>

<details>
<summary>The theme script and the Vite plugin</summary>

| Gotcha                                                                                                                | Where it is tested                                               |
| --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Nothing saved, `system`, an unknown value and refused storage follow the system                                       | [`e2e/theme.spec.ts`](packages/design-kit/e2e/theme.spec.ts)     |
| A browser that cannot report its scheme draws light or the saved theme, and hears other tabs                          | [`e2e/theme.spec.ts`](packages/design-kit/e2e/theme.spec.ts)     |
| The theme follows the system as it changes, while nothing is saved                                                    | [`e2e/theme.spec.ts`](packages/design-kit/e2e/theme.spec.ts)     |
| A choice saved in another tab, or storage cleared there, reaches the page                                             | [`e2e/theme.spec.ts`](packages/design-kit/e2e/theme.spec.ts)     |
| A page restored by Back draws the theme saved while it was away                                                       | [`e2e/theme.spec.ts`](packages/design-kit/e2e/theme.spec.ts)     |
| A page in the dark theme prints the light values                                                                      | [`e2e/chrome.spec.tsx`](packages/design-kit/e2e/chrome.spec.tsx) |
| The key and themes are the portfolio's, and the tokens have a rule for each                                           | [`src/theme.test.ts`](packages/design-kit/src/theme.test.ts)     |
| The script holds nothing that would end its element, and compiles                                                     | [`src/theme.test.ts`](packages/design-kit/src/theme.test.ts)     |
| A page with no placeholder, or with two, fails the build                                                              | [`src/vite.test.ts`](packages/design-kit/src/vite.test.ts)       |
| The hash is of the script exactly as the plugin writes it                                                             | [`src/vite.test.ts`](packages/design-kit/src/vite.test.ts)       |
| The floor both READMEs, the accessibility statement and the site's explainer give is the one design-kit gives a build | [`src/vite.test.ts`](packages/design-kit/src/vite.test.ts)       |

</details>

<details>
<summary>The React components</summary>

| Gotcha                                                                                        | Where it is tested                                             |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| The chrome draws the markup a page without React writes, and opens no link in a new tab       | [`src/react.test.tsx`](packages/design-kit/src/react.test.tsx) |
| A button never submits unless a page says so, and an off one runs no click handler            | [`src/react.test.tsx`](packages/design-kit/src/react.test.tsx) |
| A toggle has `aria-pressed` whether on or off, and an action has none                         | [`src/react.test.tsx`](packages/design-kit/src/react.test.tsx) |
| A button hands its ref on to the `<button>` it draws                                          | [`src/react.test.tsx`](packages/design-kit/src/react.test.tsx) |
| Focus moved through a button's ref lands on the design-kit button                             | [`e2e/ref.spec.ts`](packages/design-kit/e2e/ref.spec.ts)       |
| A field's ref is typed as the `<input>` or `<select>` it draws, and one of another is refused | [`src/react.test.tsx`](packages/design-kit/src/react.test.tsx) |
| Focus moved through a field's ref, after the field is drawn again, lands on its control       | [`e2e/ref.spec.ts`](packages/design-kit/e2e/ref.spec.ts)       |
| A field lists only what it draws in `aria-describedby`, and is invalid only with an error     | [`src/react.test.tsx`](packages/design-kit/src/react.test.tsx) |
| A callout has a role only when the page asks, and its actions sit outside the message         | [`src/react.test.tsx`](packages/design-kit/src/react.test.tsx) |
| A live callout is drawn empty, and success, warning and danger say their tone in words        | [`src/react.test.tsx`](packages/design-kit/src/react.test.tsx) |

</details>

<details>
<summary>The page chrome in the browser</summary>

| Gotcha                                                                                             | Where it is tested                                               |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| The strip is one row over its rule on a wide screen, and rows of links on a phone                  | [`e2e/chrome.spec.tsx`](packages/design-kit/e2e/chrome.spec.tsx) |
| A demo's switches sit beside the links on a wide screen, and on a row below them on a phone        | [`e2e/chrome.spec.tsx`](packages/design-kit/e2e/chrome.spec.tsx) |
| The strip keeps the room of switches on their way, at the height they give it at every width       | [`e2e/chrome.spec.tsx`](packages/design-kit/e2e/chrome.spec.tsx) |
| The skip link is out of sight until the keyboard reaches it, and lands on the content              | [`e2e/chrome.spec.tsx`](packages/design-kit/e2e/chrome.spec.tsx) |
| A skip link inside a positioned box stays out of sight and out of the way of a click until focused | [`e2e/chrome.spec.tsx`](packages/design-kit/e2e/chrome.spec.tsx) |
| The focused skip link is a box in forced colors, by an edge in the link's color                    | [`e2e/chrome.spec.tsx`](packages/design-kit/e2e/chrome.spec.tsx) |
| The footer's rule spans the page, and its text and the strip's links line up in the column         | [`e2e/chrome.spec.tsx`](packages/design-kit/e2e/chrome.spec.tsx) |
| The chrome's link to the current page stands apart by its weight, in each theme and forced colors  | [`e2e/chrome.spec.tsx`](packages/design-kit/e2e/chrome.spec.tsx) |
| The chrome has no axe findings in either theme, at both widths, on a demo and its explainer        | [`e2e/chrome.spec.tsx`](packages/design-kit/e2e/chrome.spec.tsx) |
| The chrome draws with no inline style, under a policy that allows styles only from its origin      | [`e2e/chrome.spec.tsx`](packages/design-kit/e2e/chrome.spec.tsx) |

</details>

<details>
<summary>Buttons, fields and callouts in the browser</summary>

| Gotcha                                                                                                | Where it is tested                                                   |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Field text is 16px or more on a phone, and every control fits 320px wide                              | [`e2e/controls.spec.tsx`](packages/design-kit/e2e/controls.spec.tsx) |
| An off button stays in the tab order, and is drawn as a disabled one is                               | [`e2e/controls.spec.tsx`](packages/design-kit/e2e/controls.spec.tsx) |
| A pressed toggle has a thicker edge as well as a ground, and keeps its name                           | [`e2e/controls.spec.tsx`](packages/design-kit/e2e/controls.spec.tsx) |
| A field is named by its label, and described by its hint and then its error                           | [`e2e/controls.spec.tsx`](packages/design-kit/e2e/controls.spec.tsx) |
| The focus ring follows the keyboard, on the accent button and inside every callout                    | [`e2e/controls.spec.tsx`](packages/design-kit/e2e/controls.spec.tsx) |
| Pressed and off stay apart in forced colors, a callout keeps its edge, and the select's arrow returns | [`e2e/controls.spec.tsx`](packages/design-kit/e2e/controls.spec.tsx) |
| An empty live callout draws nothing, and takes the callout's look once it is filled                   | [`e2e/controls.spec.tsx`](packages/design-kit/e2e/controls.spec.tsx) |
| Fields side by side share a line where they fit and stack where they do not, every label whole        | [`e2e/fields.spec.tsx`](packages/design-kit/e2e/fields.spec.tsx)     |
| The controls have no axe findings in any state, in either theme, wide and on a phone                  | [`e2e/controls.spec.tsx`](packages/design-kit/e2e/controls.spec.tsx) |

</details>

<details>
<summary>The controls and hooks in the browser</summary>

| Gotcha                                                                                                                                                              | Where it is tested                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| A form that fails its constraints is refused before the page's handler, with design-kit's errors and no bubble                                                      | [`e2e/checked.spec.tsx`](packages/design-kit/e2e/checked.spec.tsx)         |
| Words a visitor must hear are not lost on a shared status line                                                                                                      | [`e2e/shared-line.spec.tsx`](packages/design-kit/e2e/shared-line.spec.tsx) |
| A view's heading takes focus only for a recent press, never for Tab or typing                                                                                       | [`e2e/focus.spec.tsx`](packages/design-kit/e2e/focus.spec.tsx)             |
| A grid and a tab row are one Tab stop moved by the arrows                                                                                                           | [`e2e/roving.spec.tsx`](packages/design-kit/e2e/roving.spec.tsx)           |
| A busy button saves once however often it is pressed                                                                                                                | [`e2e/busy.spec.tsx`](packages/design-kit/e2e/busy.spec.tsx)               |
| Each hook attaches a swapped element and sets nothing again on a redraw                                                                                             | [`e2e/hooks.spec.tsx`](packages/design-kit/e2e/hooks.spec.tsx)             |
| A piece taken down leaves no listener, observer, timer or animation frame running                                                                                   | [`e2e/leaks.spec.tsx`](packages/design-kit/e2e/leaks.spec.tsx)             |
| When the page removes the focused control, focus lands where the page names, even with the window in the background, and nothing moves once focus has left the part | [`e2e/kept-focus.spec.tsx`](packages/design-kit/e2e/kept-focus.spec.tsx)   |

</details>

<details>
<summary>Explainer pages</summary>

| Gotcha                                                                                        | Where it is tested                                                     |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| An explainer marks its link to how it works as the current page in the strip and the footer   | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |
| An explainer's text starts where the strip's links do, and holds to the measure               | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |
| A line of the lead and of body text runs to 80 characters or fewer on a wide screen           | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |
| A section opens with its rule, its number, its heading and then its text                      | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |
| The page never scrolls sideways at any width or text size, and only the frames do             | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |
| Nothing clips text spaced out as far as WCAG asks, on a phone                                 | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |
| Each frame is named by its title, and the keyboard reaches and scrolls it                     | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |
| A table reads by its column and row headers, with its figures set to the right                | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |
| Code keeps its lines whole, and inline code is a step under the text and breaks where it must | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |
| The skip link lands on the content, and an in-page link keeps its section's number in sight   | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |
| No section is a landmark, each frame is, and the steps stay a list                            | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |
| A panel sits on the card ground, with an edge that stays in forced colors                     | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |
| An explainer page has no axe findings in either theme, wide and on a phone                    | [`e2e/explainer.spec.tsx`](packages/design-kit/e2e/explainer.spec.tsx) |

</details>

<details>
<summary>The packed package and the markup the docs print</summary>

| Gotcha                                                                                                                                                       | Where it is tested                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Each sheet resolves and each module loads from the packed package, on the oldest Node                                                                        | [`smoke/consumer.mjs`](packages/design-kit/smoke/consumer.mjs)             |
| The strip draws its markup from the packed package, with the React a page has                                                                                | [`smoke/consumer.mjs`](packages/design-kit/smoke/consumer.mjs)             |
| A field makes its ids with `useId` in a server render of the packed package                                                                                  | [`smoke/consumer.mjs`](packages/design-kit/smoke/consumer.mjs)             |
| Each block of a piece's markup in the reference is what its example draws                                                                                    | [`examples/readme.test.ts`](packages/design-kit/examples/readme.test.ts)   |
| Each state the site shows draws the attribute printed under it                                                                                               | [`examples/states.test.tsx`](packages/design-kit/examples/states.test.tsx) |
| Each state's React draws the state's own markup, laid out as the repository lays out code                                                                    | [`examples/states.test.tsx`](packages/design-kit/examples/states.test.tsx) |
| Each state's React draws what the version the site pins draws for the state                                                                                  | `packages/site/src/code.test.ts`                                           |
| The package exports what the smoke test loads and nothing else, has a changelog entry for its version, and packs its build, its README and its license alone | [`smoke/package.test.ts`](packages/design-kit/smoke/package.test.ts)       |

</details>

<details>
<summary>The showcase site</summary>

| Gotcha                                                                                                                                          | Where it is tested                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Every page of the site has no axe findings in either theme, on a phone and a wide screen                                                        | `packages/site/e2e/site.spec.ts`      |
| No page of the site scrolls sideways at any width or at twice the text size, or cuts off text under wider spacing                               | `packages/site/e2e/site.spec.ts`      |
| The site draws under `style-src 'self'`, its scripts the theme script by its hash and its own path                                              | `packages/site/e2e/site.spec.ts`      |
| The site pins one exact release of design-kit, and the modules it imports from `packages/design-kit` take only types from the package's sources | `packages/site/src/published.test.ts` |
| The deployed policy allows scripts from the site's own path and the theme script's hash, never the whole origin                                 | `packages/site/src/policy.test.ts`    |
| A copy of a state in the other theme draws in that theme                                                                                        | `packages/site/e2e/site.spec.ts`      |
| Tab reaches every stop on each page of the site in either theme and never stops inside a copy in the other theme                                | `packages/site/e2e/keyboard.spec.ts`  |
| The tokens page draws each swatch in the value printed beside it, and lists every pairing tightest first                                        | `packages/site/e2e/site.spec.ts`      |
| The page chrome page draws each state as a picture, around the live design-kit chrome                                                           | `packages/site/e2e/site.spec.ts`      |
| The app pieces page draws the frame and the tab bar as pictures, and the grids, rows and table live                                             | `packages/site/e2e/site.spec.ts`      |
| The explainer pieces page draws each piece live, and the explainer's layout as a picture                                                        | `packages/site/e2e/site.spec.ts`      |
| The site's explainer marks itself the current page, and every other page's strip and footer lead to it                                          | `packages/site/e2e/site.spec.ts`      |
| Every link within the site leads to one of its pages, and to the id it names, where it names one                                                | `packages/site/e2e/site.spec.ts`      |
| The theme switch shows and saves the portfolio's choice, follows another tab, and works without storage                                         | `packages/site/e2e/site.spec.ts`      |
| Each live state's code shows the markup its copy draws, and copies or selects it with the status saying which                                   | `packages/site/e2e/site.spec.ts`      |
| Each state's copies fill the column, both named, and its live toggle and panel change when pressed                                              | `packages/site/e2e/site.spec.ts`      |

</details>

## What was measured

**What design-kit costs a page.** Each sheet, the controls, the React hooks a page pays for and
`Callout` are held to a gzipped limit in [`.size-limit.json`](.size-limit.json), and the theme
script to 1 KB by `scripts/controls.test.ts`. [Record
13](docs/decisions/0013-controls-attach-to-markup.md#the-budgets) sets each budget and says why.

A page that attaches a control loads the controls as well, and they ship in parts, so a bundler
sends a page only what it imports. The package npm publishes holds the sheets and modules a page
loads, and the README, the types and the tokens in the design tokens format, which a page never
loads. [The record](docs/benchmarks/package-size.md) lists every file, raw and gzipped.

**The site's pages.** On a first visit as Lighthouse makes one, a phone on a slow network with its
processor slowed, every page scores 100 for accessibility and for performance. Each shows its main
content in under a second with nothing jumping as it loads, and downloads 36.9 to 55.7 KB in four or
five requests. CI fails any page that scores under 100 for accessibility or 90 for performance,
takes longer than 2.5 seconds to show its main content, shifts its layout by more than 0.1, or sends
script or sheets, gzipped, over the budgets in `packages/site/src/budgets.ts`. [The
record](docs/benchmarks/site-pages.md) gives each page.

**What kept focus costs a page.** In Chromium with its processor slowed as Lighthouse slows a phone,
a part that keeps focus costs a page at most 0.250 ms of design-kit's own time per key as React
draws a thousand result rows afresh on each key, and 0.142 ms per Tab through twenty fields nested
deep in a kept part. [The record](docs/benchmarks/kept-focus.md) gives each scene beside design-kit
before the change.

## Decisions

Each choice with a real alternative is a record in [docs/decisions](docs/decisions), with the
options rejected, what the choice costs, and the test behind it. These five shape most pages that
load design-kit.

- [The kit's rules sit in dk layers, with a prefix and no weight](docs/decisions/0002-rules-sit-in-dk-layers.md).
  A page's own rule wins however plain it is, at the cost of a load order a page with layers of
  its own has to get right.
- [Each color holds both themes in one light-dark()](docs/decisions/0003-one-light-dark-per-color.md).
  A palette is set in one place for both themes, at the cost of a browser floor and of anything
  but a color varying by theme.
- [One theme contract with the portfolio, set before the first paint](docs/decisions/0004-one-theme-contract.md).
  The key, the themes and the script live in design-kit, and a page that forgets the script fails
  its build, at the cost of a contract that holds only on the portfolio's origin.
- [A control's state is an attribute, and its rules weigh nothing](docs/decisions/0006-a-control-state-is-an-attribute.md).
  What a visitor sees and what a screen reader hears come from one attribute, and an off button
  keeps its focus, at the cost of a click handler a page without React has to write itself.
- [design-kit's controls ship their behavior as a module a page attaches to their markup](docs/decisions/0013-controls-attach-to-markup.md).
  The controls, from the theme switch to the table, and the behaviors added since, a refused form, a
  busy button, progress, moving focus and a group's keys, work the same on a page with React and one
  without, from one copy of their behavior, at the cost of a second script in the browser, held to a
  budget.

[The index of decisions](docs/decisions/README.md) lists every record.

## Dev setup

How to contribute is in [CONTRIBUTING.md](.github/CONTRIBUTING.md), and what design-kit holds itself
to for accessibility, and how to report a barrier, is in [ACCESSIBILITY.md](docs/ACCESSIBILITY.md).

You need [Node.js 24](https://nodejs.org/) and Git. The version is in `.nvmrc`, so `nvm use`
picks it.

```bash
git clone https://github.com/jasonsdevspace/design-kit.git
cd design-kit
npm ci
npm run prepare
npm run verify
```

- `npm run verify` runs the type-check, lint, the format, prose, Node and install checks, the unit
  tests, the build and the size limits.
- `npm run e2e` runs the browser tests in Chromium, and in WebKit and Firefox the specs each
  engine's project in `playwright.config.ts` lists, each with the reason it runs there, and each
  engine's tests held out of its blocking run while they are flaky there, in a project of their
  own.
- `npm run lighthouse` builds the site and audits every page against the gates CI holds it to.
- `npm run build` compiles the theme module, the controls, the plugin and the components into the
  package's `dist`, beside a copy of each sheet, and builds the site.
- `npm run prepare` sets up the hooks, which lint and format what is staged and check each commit
  message. It runs by name, since the `.npmrc` turns npm's install scripts off and npm skips
  `prepare` with them.

Nothing needs building first, since the package's tests read the sources and the site's tests build
and serve the site themselves.

```bash
npx playwright install chromium webkit firefox
npm run e2e
npm run lighthouse
```

The lint, format and TypeScript settings come from
[`@jasonsdevspace/config`](https://www.npmjs.com/package/@jasonsdevspace/config), which every
project repository takes, and `eslint.config.js` adds only the rules that name this repository's
folders. The writing rules the repository's comments, docs and pages follow come from
[`@jasonsdevspace/prose-check`](https://www.npmjs.com/package/@jasonsdevspace/prose-check),
installed at an exact pin. Its first version was published from this repository, and the package
now lives in [jasonsdevspace/tooling](https://github.com/jasonsdevspace/tooling), where a fix to its
rules goes.

The site in `packages/site` is built with `npm run site` and served at the root of design-kit.dev,
as GitHub Pages serves it. It draws design-kit as npm publishes it, at the version
`packages/site/package.json` pins, so a change to the package reaches the site once it is released
and the pin moves. A build to be served from anywhere but design-kit.dev names that origin in
`SITE_ORIGIN`, or its policy refuses the theme switch.

<details>
<summary>What CI checks on every pull request</summary>

CI audits the workflows, then runs the checks `npm run verify` runs, the build among them, a check
that the lockfile matches the manifests and an offline check of the links between the repository's
files and every heading anchor in the Markdown, in one job. Another packs the package, checks its
manifest with publint, and installs it into an empty project on the lowest Node its engines field
admits, with install scripts off and no Vite, where each sheet must resolve and each module load by
the name a demo imports it by, then type-checks a page's use of it as Node and as a bundler resolve
it. The package's browser tests run in Chromium in jobs that split them, and the site's tests run
over the pinned release in a job of their own. The browser tests run in WebKit, on a Mac, and in
Firefox in more jobs that split them, as many as each job's matrix lists. The site's tests run
again, in another job, over the package packed from each commit, so a change that would break the
site fails before it is released. A gate named Browser tests, the check the ruleset requires, passes
only where every engine's jobs and both runs of the site's tests all passed. [A flaky
test](.github/CONTRIBUTING.md#a-flaky-test) in CONTRIBUTING says how a flaky test is quarantined,
and where it still runs. A VoiceOver workflow of its own hears two pages in VoiceOver on a Mac on
each push to main, and reports without blocking. The Lighthouse audit runs in a job of its own. A
push to main runs the same checks from a deploy workflow of its own, and once every job passes, a
job with read access alone builds the site, and a job that runs only GitHub's Pages actions deploys
it, so a release that runs CI grants its checks read access alone. Each job runs on a named image,
Ubuntu but for the WebKit jobs, within a time limit. Playwright's own reporter marks each failed
browser test on the run's page on GitHub, and the package's size and the Lighthouse scores go to its
summary from `scripts/summary.mjs`.

</details>

<details>
<summary>How a release reaches npm</summary>

A release is a tag on main named for the package's version, such as `design-kit-v0.1.0`. The tag,
the version in `packages/design-kit/package.json` and a heading for it in the package's
`CHANGELOG.md` have to agree, with no `## Unreleased` heading left, and nothing but its README may
be left in `packages/design-kit/changes`, or the release workflow stops. It runs every check CI
runs, then stages on npm, with provenance, the tarball the oldest Node job proved, and only if its
checksum is the one that job reported. Trusted publishing means no npm token is stored anywhere, and
a staged version goes live only when it is promoted on the package page. The job that stages
installs nothing but a pinned npm, checked against the checksum npm's registry gives for it, and
fetches nothing else. A version with a hyphen is staged under npm's `next` tag and marked as a
prerelease on GitHub, and each release has a GitHub release with its changelog entry as the notes.
The steps a maintainer takes around a release are in
[CONTRIBUTING.md](.github/CONTRIBUTING.md#releasing).

</details>

<details>
<summary>Recording the benchmarks</summary>

`npm run bench:package` records what the package weighs, and `npm run bench:pages` records how each
page scores through the same audit `npm run lighthouse` runs, writing only when every page passes.
`npm run bench:kept` measures what kept focus costs a page per key, the working tree against
`origin/main`, so it is run on a change's branch. A recording run measures every scene, on a branch
with an open pull request, and the record names that pull request. With `KEPT_SCENES` set, it
measures only the scenes named and writes nothing. Each record sits in `docs/benchmarks` beside its
raw results, with the date, commit, machine and Node it ran on, and a recording run refuses a
working tree with uncommitted changes, so the commit it names is the code it measured. Each is run
by hand, and no workflow writes them. To measure a change before it ships, run `npm run lighthouse`,
which audits the same pages and writes no record.

```bash
npm run bench:package
npm run bench:pages
```

</details>

## Project layout

<details>
<summary>What each folder holds</summary>

- `packages/design-kit/` holds the package, its npm README and the reference.
    - `src/` holds the sheets and a JSON of the tokens, the scripts, the React components and their
      tests.
    - `examples/` holds the markup the reference prints and the site shows, and its tests.
    - `e2e/` holds the browser tests.
    - `smoke/` installs the packed package as a page would install it.
    - `changes/` holds each pull request's changelog text until a release folds it in.
    - `bench/` measures what kept focus costs a page per key.
    - `voiceover/` holds the trial that hears two pages in VoiceOver.
- `packages/site/` holds the site at design-kit.dev, its browser tests and audit.
- `scripts/` holds the writer of each GitHub release, the run summaries, the benchmark writer, the
  build of the controls in parts their tests read, and the tests that read the whole repository.
- `docs/` holds the accessibility statement in `ACCESSIBILITY.md`, the guide to walking by hand in
  `hand-checks/` with the walks kept there, a file for each piece walked and one for the whole
  site, the benchmarks in `benchmarks/`, which say what the package weighs, how the site's pages
  score and what kept focus costs a page per key, and the decision records in `decisions/`.
- `.github/` holds the contributing guide, the security policy, the templates, Dependabot and the
  workflows.

</details>

## License

MIT. See [LICENSE](LICENSE).
