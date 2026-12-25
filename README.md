<p><a href="https://design-kit.dev/"><picture>
<source media="(prefers-color-scheme: dark)" srcset=".github/readme/mark-dark.svg">
<img src=".github/readme/mark-light.svg" alt="The design-kit site" width="48" height="48">
</picture></a></p>

# design-kit

**A design system for a web page or a small app, with React or without it.**

It draws the portfolio at [jasonsdevspace.com](https://jasonsdevspace.com), and ShelfLens, Game
Table Tally and the inventory-reservations demo are built on it. You get colors and type, a light
and dark theme that follows the visitor's choice, and ready-made pieces such as buttons, form
fields, callouts, dialogs, a tab bar and page layouts. A plain function or a React hook adds the
behavior, such as checking a form before it sends or moving through a grid with the arrow keys. Each
piece is built to work by keyboard and screen reader, and in forced colors. It ships on npm as
`@jasonsdevspace/design-kit`.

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
other. Both demos now draw from the published package, each pinned to one version. The package
makes these promises, and since a style that quietly loses to another one shows no error, a test
holds each.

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
  callouts, dialogs, badges and the panel that opens under its button in every state, with the
  code that draws each.
- **[App pieces](https://design-kit.dev/app-pieces/)** shows the frame, dock, tab
  bar, grids, rows and tables of a phone app.
- **[Layouts](https://design-kit.dev/layouts/)** shows the content page, a picture
  beside its facts, bands with a hero, a part that stays dark on a light page, groups of sections,
  stacks and split rows a page is laid out with.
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

Each promise design-kit makes is held by a test. These are the ones a page leans on most, each
linked to its file, and [what each test holds](docs/tests.md) lists more by area. A path that
does not start with `packages/site/` is under `packages/design-kit/`.

| Gotcha                                                                                                           | Where it is tested                                                       |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| A page's own rule outside a layer wins, however little it weighs, and a design-kit piece marked `hidden` is gone | [`e2e/sheets.spec.ts`](packages/design-kit/e2e/sheets.spec.ts)           |
| Every measured pairing passes its WCAG ratio in both themes                                                      | [`src/tokens.test.ts`](packages/design-kit/src/tokens.test.ts)           |
| The theme is set before the body is parsed                                                                       | [`e2e/theme.spec.ts`](packages/design-kit/e2e/theme.spec.ts)             |
| A button and a field stand level, at the field height wide and the target on a phone                             | [`e2e/controls.spec.tsx`](packages/design-kit/e2e/controls.spec.tsx)     |
| A build that takes the design-kit floor keeps each `light-dark()` as written, with either CSS transformer        | [`src/vite.test.ts`](packages/design-kit/src/vite.test.ts)               |
| Every page of the site meets the Lighthouse gates ShelfLens is held to                                           | [`packages/site/bench/lighthouse.ts`](packages/site/bench/lighthouse.ts) |

## What was measured

**What design-kit costs a page.** Each sheet, the controls, the React hooks a page pays for and
`Callout` are held to a gzipped limit in [`.size-limit.json`](.size-limit.json), and the theme
script to 1 KB by `scripts/controls.test.ts`. [Record
13](docs/decisions/0013-controls-attach-to-markup.md#the-budgets) sets each budget and says why.

A page that attaches a control loads the controls as well, and they ship in parts, so a bundler
sends a page only what it imports. The sheets ship compact, with their selectors opened so a browser
passes over more of the rules a page does not use ([record
58](docs/decisions/0058-the-build-opens-the-sheets-selectors.md)), and the modules without comments,
which stay in their [source](packages/design-kit/src). The package npm publishes holds the sheets
and modules a page loads, and the README, the types and the tokens in the design tokens format,
which a page never loads. [The record](docs/benchmarks/package-size.md) lists every file, raw and
gzipped.

**The site's pages.** On a first visit as Lighthouse makes one, a phone on a slow network with its
processor slowed, every page scores 100 for accessibility and for performance. Each shows its main
content within a second with nothing jumping as it loads, and downloads 37.8 to 72.7 KB in four to
seven requests. CI fails any page that scores under 100 for accessibility or 90 for performance,
takes longer than 2.5 seconds to show its main content, shifts its layout by more than 0.1, or sends
script or sheets, gzipped, over the budgets in `packages/site/src/budgets.ts`. [The
record](docs/benchmarks/site-pages.md) gives each page.

**What kept focus costs a page.** In Chromium with its processor slowed as Lighthouse slows a phone,
a part that keeps focus costs a page at most 0.283 ms of design-kit's own time per key as React
draws a thousand result rows afresh on each key, and 0.140 ms per Tab through twenty fields nested
deep in a kept part. [The record](docs/benchmarks/kept-focus.md) gives each scene beside design-kit
before the change.

**What the sheets cost as a page is styled.** In Chromium with its processor slowed as Lighthouse
slows a phone, a page holding every example in the reference takes 24.7 ms to style with the sheets
as they ship and 65.5 ms with the same rules as the source writes them. A page saves that once, as
its elements are first styled, and not on each press or key. [The record](docs/benchmarks/sheets.md)
gives the spread.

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
  own. Its web server takes port 4180, or the port `E2E_PORT` names, a whole number from 1024 to
  65535, and any other value stops the run with an error that names it.
- A run of the unit tests or the browser tests takes two workers on your own machine. Left alone,
  `npm run test:run` would take every core but one and the browser tests half of them, which can be
  more than the machine has to spare. `--maxWorkers` for the unit tests and `--workers` for the
  browser tests change that for one run, as in `npm run e2e -- --workers=4`.
- `npm run e2e:free-port` runs the same tests on the first port from 4190 to 4289 that nothing
  holds, so a run in one worktree does not stop a run in another.
- `npm run lighthouse` builds the site and audits every page against the gates CI holds it to.
- `npm run build` compiles the theme module, the controls, the plugin and the components into the
  package's `dist`, writes each sheet there in the compact form it ships in, and builds the site.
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
over the pinned release in jobs of their own. The browser tests run in WebKit, on a Mac, and in
Firefox in more jobs that split them. The site's tests run again, in more jobs, over the package
packed from each commit, so a change that would break the site fails before it is released. Each set
of tests is split among as many jobs as its matrix lists. A gate named Browser tests, the check the
ruleset requires, passes only where every engine's jobs and both runs of the site's tests all
passed, or where a merge left all of them out. [A flaky test](.github/CONTRIBUTING.md#a-flaky-test)
in CONTRIBUTING says how a flaky test is quarantined, and where it still runs. A VoiceOver workflow
of its own hears two pages in VoiceOver on a Mac on each push to main. A failure turns that run red
and blocks nothing. The Lighthouse audit runs in a job of its own. A push to main runs the same
checks from a deploy workflow of its own. It leaves out the browser and Lighthouse jobs where a run
on a pull request from this repository, a draft included, passed every check over exactly the files
the merge puts on main, and runs every job where it finds none or cannot tell. Once they pass, a job
with read access alone builds the site, and a job that runs only GitHub's Pages actions deploys it,
so a release that runs CI grants its checks read access alone. A release runs every job. Each job
runs on a named image, Ubuntu but for the WebKit jobs, within a time limit. Playwright's own
reporter marks each failed browser test on the run's page on GitHub, and a failed browser job's
report is linked in the run's summary with the command that opens it. The package's size, what the
size check measured beside each limit, and the Lighthouse scores go to the same summary from
`scripts/summary.mjs`.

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
measures only the scenes named and writes nothing. `npm run bench:sheets` times how long Chromium
takes to style every example with the sheets as they ship and as their source writes them, on a
branch with an open pull request, which its record names too. Each record sits
in `docs/benchmarks` beside its raw results, with the date, commit, machine and Node it ran on, and
a recording run refuses a working tree with uncommitted changes, so the commit it names is the code
it measured. Each is run by hand, and no workflow writes them. To measure a change before it ships,
run `npm run lighthouse`, which audits the same pages and writes no record.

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
    - `scripts/` holds the reader of the source sheets and the writer of the compact ones the package
      ships.
    - `lint/` holds reads the lint must refuse and reads it must pass, so a rule that stops firing
      fails the lint.
    - `bench/` measures what kept focus costs a page per key and what the form the sheets ship in
      saves as a page is styled.
    - `voiceover/` holds the tests that hear two pages in VoiceOver.
- `packages/site/` holds the site at design-kit.dev, its browser tests and audit.
- `scripts/` holds the writer of each GitHub release, the run summaries, the benchmark writer, the
  build of the controls in parts their tests read, and the tests that read the whole repository.
- `docs/` holds the accessibility statement in `ACCESSIBILITY.md`, what each test holds in
  `tests.md`, the guide to walking by hand in
  `hand-checks/` with the walks kept there, a file for each piece walked and one for the whole
  site, the benchmarks in `benchmarks/`, which say what the package weighs, how the site's pages
  score, what kept focus costs a page per key and what the form of the sheets saves, and the
  decision records in `decisions/`.
- `.github/` holds the contributing guide, the security policy, the templates, Dependabot and the
  workflows.

</details>

## License

MIT. See [LICENSE](LICENSE).
