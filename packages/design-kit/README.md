<img src="https://design-kit.dev/readme-mark.svg" width="64" height="64" alt="">

# @jasonsdevspace/design-kit

[![npm version](https://img.shields.io/npm/v/@jasonsdevspace/design-kit)](https://www.npmjs.com/package/@jasonsdevspace/design-kit)
[![Checks](https://img.shields.io/github/actions/workflow/status/jasonsdevspace/design-kit/deploy.yml?branch=main&label=checks)](https://github.com/jasonsdevspace/design-kit/actions/workflows/deploy.yml)
[![MIT license](https://img.shields.io/npm/l/@jasonsdevspace/design-kit)](https://github.com/jasonsdevspace/design-kit/blob/main/LICENSE)

Colors, type and controls for a web page or a small app, with React or without it. You get light and
dark themes and ready-made pieces such as buttons, fields, dialogs and page layouts, each built to
work by keyboard and screen reader. Three stylesheets draw the pieces, plain JavaScript functions
add the behavior, with React hooks for some of it, and React components write the markup. The
portfolio at [jasonsdevspace.com](https://jasonsdevspace.com), ShelfLens and Game Table Tally are
built with it.

**[See the pieces live, in both themes, with their code](https://design-kit.dev/)** ·
[Reference](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/REFERENCE.md) ·
[Changelog](https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/CHANGELOG.md) ·
[Source](https://github.com/jasonsdevspace/design-kit)

```sh
npm install --save-exact @jasonsdevspace/design-kit
```

[Setup](#setup) says why the version is pinned and what to load.

<img src="https://design-kit.dev/light-and-dark.png" alt="Controls from design-kit, in the light theme on the left and the dark theme on the right: four buttons, one of them pressed and one off, an email field showing an error, a sort select, and a success callout and an error callout" width="720">

**Contents:** [What it is built for](#what-it-is-built-for) · [Setup](#setup) ·
[A first example](#a-first-example) · [The theme script](#the-theme-script) ·
[What is in it](#what-is-in-it) · [Foundations](#foundations) ·
[What it exports](#what-it-exports) ·
[The theme and a strict policy](#the-theme-and-a-strict-policy) ·
[Browser support](#browser-support) · [Going further](#going-further) ·
[Versions and license](#versions-and-license)

## What it is built for

- **Focus and announcements handled.** After a change, focus moves to where a visitor needs it
  next, and announcements take turns on one status line, so one does not cut off another.
- **Measured contrast.** Every color pairing the palette is meant for passes WCAG AA in both themes,
  and a test keeps it that way.
- **Works under a strict security policy.** The components add no inline styles, and a strict
  `script-src` allows the theme script by a hash the package exports.
- **No flash of the wrong theme.** A small script in the head sets the theme before the page draws.
- **Tested where layouts break.** Browser tests draw the pieces in both themes, 320 pixels wide, at
  twice the text size, under wider text spacing and in forced colors.

[Built for strict security, contrast and screen readers](https://design-kit.dev/#built-for)
on the site says more about the security policy and the contrast.

## Setup

Every entry loads on Node 22.12 or later. Vite 8 or later and React `^19.3.0` are optional peers,
needed only for the `vite` entry and the `react` entry.

Before 1.0.0 a patch can carry Upgrading notes in the changelog, so the install command in the
opening pins one exact version and a site moves to a new one once those notes are read.

Load the sheets in this order through a bundler that resolves package exports, such as Vite. If
`components.css` loads before `tokens.css`, the words on an accent button turn dark.

```css
@import '@jasonsdevspace/design-kit/tokens.css';
@import '@jasonsdevspace/design-kit/base.css';
@import '@jasonsdevspace/design-kit/components.css';
```

A new Vite project comes with a sheet of its own, `src/style.css`, or `src/index.css` with React.
Replace everything in it with these lines, since a page's own rules win over design-kit's. The
starter's `color-scheme: light dark` keeps the page on the system's theme, whatever a visitor picks.
If you keep part of that sheet, take out that line and the sheet's colors, which follow the system
too.

[The theme script](#the-theme-script) sets up the Vite plugin that writes it into the head.

<details>
<summary>A page with no build tool</summary>

In the folder that holds your page, run `npm init -y` if it has no `package.json`, so npm installs
there and not in a folder above. Then run the install command, and print the theme script.

```sh
node --input-type=module -e "import { themeScript } from '@jasonsdevspace/design-kit/theme'; console.log('<script>' + themeScript + '</script>')"
```

Save this as `index.html` in the same folder, with the printed script where the comment is. It draws
a theme switch that works.

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>My first page</title>
        <!-- Paste the printed theme script here -->
        <link rel="stylesheet" href="./node_modules/@jasonsdevspace/design-kit/dist/tokens.css" />
        <link rel="stylesheet" href="./node_modules/@jasonsdevspace/design-kit/dist/base.css" />
        <link
            rel="stylesheet"
            href="./node_modules/@jasonsdevspace/design-kit/dist/components.css"
        />
        <script type="importmap">
            {
                "imports": {
                    "@jasonsdevspace/design-kit/controls": "./node_modules/@jasonsdevspace/design-kit/dist/controls.js"
                }
            }
        </script>
        <script type="module">
            import { attachThemeSwitch } from '@jasonsdevspace/design-kit/controls';

            attachThemeSwitch(document.querySelector('.dk-theme-switch'));
        </script>
    </head>
    <body>
        <main class="dk-page">
            <h1>My first page</h1>
            <div class="dk-theme-switch" hidden>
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
                        <input type="radio" name="theme" value="system" checked />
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
        </main>
    </body>
</html>
```

Open the page through a static server, such as the one `python3 -m http.server` starts in that
folder, since a browser refuses to load a module from a page opened as a file. Serve the package's
`dist` folder whole, because the modules in it import each other. If your host leaves out
`node_modules`, copy `dist` into your site and change the four paths.

Those four files, the three sheets and `controls.js`, stay side by side in `dist`. Before 1.0.0, the
changelog's Upgrading notes say so if that changes. Import no other file by its path. With a new
version, print the theme script again.

</details>

## A first example

Buttons and fields take their state from the attribute a screen reader already reads, such as
`aria-pressed` or `aria-invalid`, rather than a class. With React, the components write it.

In a new React app, save this as `src/Checkout.tsx`. In `src/main.tsx`, import `Checkout` in place
of `App`, and draw `<Checkout />` in place of `<App />`.

```tsx
import { useState } from 'react';

import { Button, Callout, InputField, SelectField } from '@jasonsdevspace/design-kit/react';

type Props = { readonly error?: string; readonly saved?: string };

export const Checkout = ({ error, saved }: Props) => {
    const [gift, setGift] = useState(false);
    return (
        <main className="dk-page">
            <form>
                <InputField
                    label="Email"
                    name="email"
                    hint="Where the receipt goes"
                    error={error}
                    type="email"
                />
                <SelectField label="Delivery" name="delivery">
                    <option value="standard">Standard</option>
                    <option value="express">Express</option>
                </SelectField>
                <div className="dk-actions">
                    <Button pressed={gift} onClick={() => setGift(!gift)}>
                        Gift wrap
                    </Button>
                    <Button type="submit" accent>
                        Place order
                    </Button>
                </div>
                <Callout tone="success" live="status">
                    {saved}
                </Callout>
            </form>
        </main>
    );
};
```

Without React, write the same markup by hand and `components.css` styles it. A piece with behavior,
such as the copy button or the dialog, works through an attach function from the `controls` entry.

The page with no build tool under [Setup](#setup) attaches a theme switch, and a Vite page can start
from the same markup. Copy its `<main>` element into `index.html` in place of
`<div id="app"></div>`, and keep the script tag under it. Then replace everything in `src/main.ts`
with this, where the `!` tells TypeScript the switch is on the page.

```ts
import { attachThemeSwitch } from '@jasonsdevspace/design-kit/controls';

import './style.css';

attachThemeSwitch(document.querySelector('.dk-theme-switch')!);
```

React has a hook for a form, a busy button, a panel under its button, progress and a group of cells.
You attach any other piece that has an attach function yourself, in an effect. `CopyButton` and
`ThemeSwitch` are two of these, and both stay hidden until you do.

In the effect, make an `AbortController`, pass its `signal` to the attach function, and abort the
controller in the cleanup. That works for every piece. Return what the attach function returns only
where that takes the piece down, as the copy button's does. React calls it as the cleanup, and the
dialog's opens the dialog instead.
[Taking a control down](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/REFERENCE.md#taking-a-control-down)
in the reference says what each returns.

Wrap a screen in `StatusProvider` and the hooks share one status line, as
[the behavior page](https://design-kit.dev/behavior/) shows. Every control, in each state, with its
markup and its React, is on [the controls page](https://design-kit.dev/controls/).

## The theme script

A page loads the theme script in its head, where it sets the theme before the page draws. With Vite,
`themeScriptPlugin()` writes the script into the head where the marker comment sits, and
`browserFloor()` sets a build target that keeps design-kit's colors as written. Put the first block
in `vite.config.ts`, adding the file if there is none and keeping any plugin already there. Put the
marker in the head of `index.html`.

```ts
import { browserFloor, themeScriptPlugin } from '@jasonsdevspace/design-kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [themeScriptPlugin()],
    build: { target: browserFloor() },
});
```

```html
<head>
    <!-- theme-script -->
</head>
```

The build fails if the marker is missing or appears twice, since without the script the page would
show the system's theme rather than the visitor's choice. On a server without Vite, write the script
into the head yourself, before the body.

```ts
import { themeScript } from '@jasonsdevspace/design-kit/theme';

const head = `<script>${themeScript}</script>`;
```

<details>
<summary>With Lightning CSS as the transformer</summary>

A page whose `css.transformer` is `'lightningcss'` passes the floor to Lightning CSS too, since Vite
gives that transformer lower targets of its own, and the transformer rewrites each `light-dark()`
before the build target applies.

```ts
import {
    browserFloor,
    lightningcssFloor,
    themeScriptPlugin,
} from '@jasonsdevspace/design-kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [themeScriptPlugin()],
    css: { transformer: 'lightningcss', lightningcss: { targets: lightningcssFloor() } },
    build: { target: browserFloor() },
});
```

</details>

## What is in it

- **Tokens and theme.** Colors, contrast, type, sizes, waits and the theme, on
  [Tokens and theme](https://design-kit.dev/tokens/).
- **Controls.** Buttons, fields, a field for code, choice fields, a checkbox field, a stepper, a
  dialog, a panel that opens under its button, callouts, a toast, a loading line and progress, a
  theme switch, a copy button, pills, badges, tabs and eyebrows, on
  [Controls](https://design-kit.dev/controls/).
- **App pieces.** For a page that works like a phone app, a frame that fills the screen with its
  bar, body and dock, a tab bar, a raised panel, tiles, rows with an empty state, a pinned table
  and grids of buttons, on [App pieces](https://design-kit.dev/app-pieces/).
- **Layouts.** A page of words, a landing page in bands with a hero and a band set apart on a ground
  of its own, a part that stays dark on a light page, a picture beside its facts, sections side by
  side, stacks, and split rows with notes and numerals, on
  [Layouts](https://design-kit.dev/layouts/).
- **Page chrome.** A skip link, the portfolio strip, a site header that can put its pages behind a
  button on a phone, and the demo footer, on [Page chrome](https://design-kit.dev/page-chrome/).
- **Explainer pieces.** The layout, steps, panels, tables and code blocks of a "How it works" page,
  on [Explainer pieces](https://design-kit.dev/explainer-pieces/).
- **Behavior.** A refused form, a busy button, the arrow keys through a grid, focus moved after a
  change, and a load that can fail and offer Try again, each saying what happened on one status
  line, on [Behavior](https://design-kit.dev/behavior/).
- **The pieces together.** Tabs, a raised panel and tiles stacked as an app's home page stacks
  them, on [The pieces together](https://design-kit.dev/together/).

The portfolio strip links to the author's portfolio, and the strip and the demo footer are meant
for its demos. Everything else works on any page, and your own styles win over design-kit's without
extra specificity.

## Foundations

- **Color.** Backgrounds, text, an accent, a highlight, and success, warning and danger, each with
  its light and dark value in one `light-dark()`.
- **Type.** The system's sans and mono, from a 0.85rem caption to a 1.75rem display heading, a
  2.25rem hero title on a wide screen, a 3.5rem numeral, and weights of 400, 500 and 600.
- **Space.** Eight steps from 0.25rem to 4rem.
- **Radius.** Small, the default, large and a pill.
- **Motion.** 150ms for a change of state and 250ms for a surface arriving, both cut under reduced
  motion, and a 400ms delay, `--dk-wait`, before a wait shows.

[Tokens and theme](https://design-kit.dev/tokens/) shows every value in both themes.

## What it exports

| Entry                  | What it gives a page                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `tokens.css`           | Every named value as a `--dk-` custom property, and the layer order                               |
| `base.css`             | Type, colors, the focus ring and the reduced-motion rule                                          |
| `components.css`       | The classes every piece is drawn with                                                             |
| `tokens.resolver.json` | The tokens in the Design Tokens Community Group format, for a tool that reads it                  |
| `theme`                | The theme script, the storage key it reads and the names of the themes                            |
| `controls`             | Plain JavaScript functions that make the pieces work and move focus                               |
| `react`                | The components, a props type for each, and the hooks                                              |
| `vite`                 | The plugin that writes the theme script into the head, the script's hash, and the browser floors  |
| `arrival-presses`      | Exports nothing. Imported bare, it starts listening for the presses that focus on arrival answers |

Import each entry by the package name and the entry's own, such as
`@jasonsdevspace/design-kit/controls`. [What the package
exports](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/REFERENCE.md#what-the-package-exports)
in the reference names every function, hook, component and type each entry holds.

The modules ship readable but without comments, for your bundler to minify, and the types keep each
function's docs for your editor. The sheets ship compact, with a line for each rule. Their selectors
ship in a form browsers match faster, so one copied from a browser's tools reads differently from
the source, and you search the source for the class names of the piece it styles instead. To read a
sheet with the comments that explain it, open its source:
[`tokens.css`](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/src/tokens.css),
[`base.css`](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/src/base.css)
or
[`components.css`](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/src/components.css).
There, `:--out-of-sight` stands for the list of hidden pieces in
[`out-of-sight.ts`](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/src/out-of-sight.ts),
which the build puts in its place. If you copy a rule that holds the name, put the list in too, or
the rule loses each selector that holds the name, with no error.

## The theme and a strict policy

The theme script sets `data-theme` on the root from the theme saved in `localStorage` under `theme`,
or follows the system where nothing is saved. Storage belongs to an origin, so your site keeps its
own saved choice, and a choice made on design-kit.dev does not carry over to it. If your
Content Security Policy allows inline script only by its hash, add `themeScriptHash` to
`script-src`. The hash matches only while nothing after the plugin rewrites the script, as an HTML
minifier would.

```ts
import { themeScriptHash } from '@jasonsdevspace/design-kit/vite';

const policy = `script-src 'self' ${themeScriptHash}`;
```

The page with no build tool has two more inline scripts, the import map and the module. Under such a
policy, move the module's code to a file of its own, load it with
`<script type="module" src="...">`, and have it import `controls.js` by its path from that file.
Leave out the import map. Paste the theme script exactly as printed, since a space added to it
changes its hash. `themeScriptHash` can be imported in Node with no Vite installed.

A strict `style-src` also refuses a `style` attribute, so set a property design-kit names, such as
`--dk-tile-ground`, from a class of your own. The portfolio strip puts its `about` and `source`
values into links unchecked, and the demo footer puts those and its `license` and `privacy` values
and each of its links' `href` into links unchecked too. Pass a URL you wrote yourself, never one
taken from the page's address or a visitor's input, since that could send a visitor anywhere.

## Browser support

Baseline widely available, read on 2026-12-04, sets the floor: Chrome and Edge 125, Firefox 126 and
Safari 17.5. It covers the `light-dark()` the colors are written with. With `browserFloor()` as the
build target, each `light-dark()` color stays as written, and the target rises when design-kit
raises its floor. A lower target rewrites each one into custom properties set once on the root, so a
part of the page set to the other scheme keeps the page's colors. What falls short at the floor,
such as finding in the page opening what `hidden="until-found"` hides, is listed under [known
limitations](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/docs/ACCESSIBILITY.md#known-limitations).

## Going further

- [A page's own palette](https://design-kit.dev/own-palette/) shows a page in its
  own colors, column and layers. [Layers and
  palettes](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/REFERENCE.md#layers-and-palettes)
  and [Properties a page
  sets](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/REFERENCE.md#properties-a-page-sets)
  give the rules and what each property must hold.
- [The theme
  contract](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/REFERENCE.md#the-theme-contract),
  for what the theme script sets for each saved value.
- [React
  components](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/REFERENCE.md#react-components),
  for the rule on a prop given `undefined` and how a hook attaches its control. Each component's
  props sit under its piece in the reference.
- [A refused form](https://design-kit.dev/behavior/#a-refused-form) works on the
  site, and [its
  reference](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/REFERENCE.md#a-refused-form)
  gives the words for each failure.
- [App
  frame](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/REFERENCE.md#app-frame),
  [Page
  chrome](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/REFERENCE.md#page-chrome)
  and [Explainer
  pages](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/REFERENCE.md#explainer-pages),
  for each piece's markup and rules.
- [Status, focus, waits and progress](https://github.com/jasonsdevspace/design-kit/blob/design-kit-v0.9.22-rc.0/packages/design-kit/REFERENCE.md#status-focus-waits-and-progress),
  for the rules behind the behavior page.

## Versions and license

Releases follow semantic versioning. Until 1.0.0, a minor version can rename a token or change what
the theme script reads, and a patch changes neither. A patch can still ask a page to change its
markup or its types, so the
[changelog](https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/CHANGELOG.md)
lists each version's changes, and its Upgrading notes say what a page must change. Prereleases go
out under npm's `next` tag, so install `@jasonsdevspace/design-kit@next` to try one. The tests and
the decisions behind design-kit are in [the
repository](https://github.com/jasonsdevspace/design-kit). The package is MIT licensed, and the
terms are in [LICENSE](https://github.com/jasonsdevspace/design-kit/blob/main/LICENSE).
