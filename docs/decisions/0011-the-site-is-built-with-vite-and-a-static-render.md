# 11. The site is built with Vite and React's static render, with no script of React's

**Status:** accepted, amended in 0.9.19

## Context

The kit needs a site that says what it is and draws it as a demo draws it, served from GitHub Pages
as the demos are, first at jasonsdevspace.com/design-kit/ and now at design-kit.dev. Whatever builds
it has to draw the kit from its own sheets, under a policy that allows styles only from the page's
origin, with the theme script inline and named by its hash, and held to the same audits. GitHub
Pages sends no headers a project sets, so the policy has to travel in each page. The site's pages
are drawn from the kit's own React components, which draw markup alone, so nothing on a page needs
React in the browser.

## Options

**A. Storybook.** The usual home for a component library's examples, with a page for each story
and controls to change its props. Rejected, since every story is drawn in the browser by a client
app of Storybook's, so React and Storybook's own script would reach every page and the policy would
have to allow them beside the theme script, and the site exists to show a page with no runtime of a
framework's.

**B. A documentation or static site framework, such as Astro, Eleventy or Docusaurus.** Each builds
static pages well. Rejected, since Astro and Eleventy write pages in templating languages of their
own beside the React the components are written in, Docusaurus draws every page as a React app in
the browser, and each adds its own conventions for where pages, styles and assets live, for a site
this small.

**C. Pages written by hand.** HTML files with the kit's markup typed in. Rejected, since the markup
would be a third copy beside the README and the tests, which record 10 removes, and nothing would
hold it to what the components draw.

**D. Vite and React's static render.** Vite builds each page from an HTML file, bundles the kit's
sheets into one file served from the site's origin, and puts the theme script inline with the kit's
own plugin. A plugin of the site's draws each page's body with `renderToStaticMarkup` as the page is
built, and writes its policy. No script of React's reaches the browser.

## Decision

Option D. `packages/site` is a private workspace, served at the root of its own domain in the build,
the preview and the audits alike, so every link the tests follow is the one a visitor follows. It
installs the kit from npm at one exact version, as ShelfLens does, under the alias
`design-kit-release`, so npm fetches the published package rather than linking the workspace beside
it, and its sheets, components and theme plugin all come from that version. What a visitor sees is
then what a demo installs, and the site's tests and audit hold what ships. Each page has a meta
element for its policy: nothing by default, scripts only by the theme script's hash or from the
site's own path, as record 12 sets out, styles and images only from the site's origin, no base
element and no form posts. The footer names only the version of the kit a page is drawn from, linked
to its release on GitHub, so it never names a version npm cannot give. The strip's and the footer's
link to how the kit works leads to the site's own explainer, drawn in the kit's explainer layout as
a demo's is. The site's navigation leaves it out, as a demo's pages leave out theirs. The explainer
links the README and the decision records at the commit the site was built at. A deploy workflow of
its own runs CI on each push to main, builds and uploads the site from a job with read access alone
once every check has passed, and a job that runs only GitHub's Pages actions deploys it.

The Releases pages list the kit's versions from the pinned one down to `0.1.0-next.1`, ten to a
page, each with the first sentence of its entry's opening in the kit's `CHANGELOG.md` and a link to
its release on GitHub. The package ships no changelog, so the site reads the workspace's, as text,
at the commit it is built at. The first page is a route like any other. The pages after it have no
file of their own: the site's plugin resolves each, such as `releases/2/index.html`, and loads it
from the first page's file, so each carries the first page's head but for its own title and
description, and a release that fills a new page adds no file to the site's source. One function,
`releasePages`, pages the versions, and the build, the tests and the audit all read the pages from
it. The pages after the first stay out of the sitemap, which lists the routes, and a crawler
reaches them by the row of page numbers on each.

An address the site has no page for shows a page of the site's own, `404.html` at the top of the
build, which GitHub Pages serves with status 404 at whatever address was asked for. It is a route
like any other, so every check holds it, but the sitemap leaves it out, it asks search engines not to
list it, and no page links to it. It says the page isn't there and links to the front page and the
main parts of design-kit, and never sends the visitor on by itself, which would hide that the
link was wrong. Its words and its button come before its drawing of a tile out of its place, so on a
phone the answer is on the first screen. Each address on it starts from the site's root, since a
relative one would lead nowhere from a folder the site does not have.

## Consequences

- A change to the kit reaches the site only once it is released and a pull request moves the pin,
  as it reaches a demo, so the site never shows a piece a demo cannot yet install.
- The site's browser tests also run over each commit's own kit, packed and installed under the
  alias without saving it, so a change that breaks the site's audits or its policy fails its own
  pull request rather than the one that later moves the pin, after the version is on npm.
- A policy in a meta element cannot say which pages may frame the site, which only a header can, and
  GitHub Pages sends none, so the site can be framed. A page that frames it gains little, since the
  policy lets the site send nothing but the count of a visit, form posts refused too, and the only
  choice it keeps is the theme.
- An inline script the site adds is refused until the policy names it, and the browser tests fail
  on anything the policy refuses.
- The build, the browser tests and the Lighthouse audit read one list of the site's pages, so a
  page added to it is built, tested and audited alike. The Releases pages after the first are the
  paging function's, beside that list, so their number grows with the changelog and no list names
  them.
- The site reaches the kit's workspace for one file beside the example modules, its `CHANGELOG.md`,
  read as text, since the package ships none. `src/published.test.ts` lets that file through and
  still refuses the workspace's others. A version heading above the pin is left out, so the pages
  never name a version npm cannot give, and an opening that holds markdown other than code spans
  fails the build by its version.
- Lighthouse is a dependency of the repository's own, for development alone, and the package gains
  nothing.
- The build's CSS target is the kit's own browser floor. With Vite's wider default, the minifier
  rewrites each `light-dark()` into variables the root sets, so a copy of a piece drawn in the other
  scheme, as the controls, page chrome and explainer pieces pages draw each state and the tokens
  page each swatch, would keep the page's colors.

## How it is tested

The paths are in `packages/site`.

- `e2e/site.spec.ts` opens every page in the site's routes, from the preview the Playwright config
  serves, and finds no axe findings in either theme on a phone or a wide screen, no sideways scroll
  at any width or at twice the text size, no text cut off under the spacing a reader may set, one
  main, one footer and one portfolio navigation outside the inert copies, one banner, no id twice,
  and nothing the page's policy refuses, with the theme script setting the theme only because its
  hash lets it run. It also finds each copy drawn in the other theme inert and drawn in a ground and
  text that differ from the page's, and each state's copy in the visitor's theme carrying the
  attribute printed under it. On the controls page `e2e/controls.spec.ts` finds a live copy of every
  state. On the tokens page `e2e/tokens.spec.ts` finds each swatch drawn in the value printed beside
  it, in both themes, and every pairing at or above what it needs, listed tightest first. On the
  page chrome page `e2e/page-chrome.spec.ts` finds the page's own skip link, strip and footer live
  and every copy of a state inert, and on the explainer pieces page `e2e/explainer-pieces.spec.ts`
  finds each piece live in the visitor's theme and the explainer's layout drawn only as a picture.
  `e2e/how-it-works.spec.ts` finds the explainer marked as the current page in its strip and footer,
  with a header that leads back to the site, every other page's strip and footer leading to it,
  and an id on each of its section headings. `e2e/site.spec.ts` finds every link within the site
  leading to one of its pages and to the id it names, where it names one, outside the inert copies.
  `e2e/state-code.spec.ts` finds each state's code showing the markup the copy beside it draws,
  every space of a sentence kept where its markup is as written, React for each state a component
  draws and none where none does, the code opening with no script, and no page widened with every
  block of code open, at any width or at twice the text size.
- `e2e/keyboard.spec.ts` finds every copy in the other theme inert, and walks every page by Tab in
  either theme until focus comes back round or leaves the page, finding focus moving on each press
  and never landing inside a copy. It also finds the walk stopping once at every control in sight,
  found by what the element is and never by its `tabindex`, with a set of radios or a group the
  arrow keys move in counted as one stop.
- `e2e/site.spec.ts` also finds as many cards and copies in the other theme on each page of states
  as the modules it is drawn from give, and `e2e/state-code.spec.ts` as many blocks of code before
  it opens them, so a page that loses one fails. `e2e/site.spec.ts` finds no card and no disclosure
  on a page not listed as holding them.
- `e2e/state-copies.spec.ts` finds each state's two copies filling the column on a wide screen, both
  named, a picture named as a picture, the live copy a group named by its state's name, a copy
  button one width whatever it says, and each disclosure, theme choice and site link with a pointer
  cursor and a target of the size the kit holds to, at a laptop's width and a phone's.
- `src/code.test.ts` builds the React each state shows with the pinned version's components, and
  finds it drawing what that version draws for the state.
- The deploy and release workflows grant CI read access alone, and GitHub holds a called workflow
  to its caller's grants, so no job in CI can hold the token that can deploy when they call it. The
  Pages environment deploys from main alone, so a pull request's run cannot deploy either. zizmor,
  in CI's lint, test and build job, finds a workflow or a job granted `write-all`.
- `src/published.test.ts` finds the kit pinned to one exact version of the npm package, installed
  from the registry, and no file the site is built, tested or audited from naming the kit by any
  other name or path, but for the changelog, read as text. The kit's examples and the test helper
  the site may import bring in the kit's source or its package by `import type` or `export type`
  alone.
- `src/releases.test.tsx` finds the versions read from the pin down, the first sentence of each
  opening, every opening plain words and code spans alone, and the versions paged ten to a page with
  every one on one page. `e2e/releases.spec.ts` opens every page of releases by its address and
  finds its versions, its row with its own number current, and its head the first page's but for its
  title and description.
- `e2e/not-found.spec.ts` serves the built `404.html` with status 404 at an address one folder down
  and at one several folders down, and finds its sheet, its script and its icon loaded, every
  address on it from the site's root, and its links working by keyboard with script off. The
  preview answers an unknown address its own way, so the test serves the file itself.
- `bench/lighthouse.ts` audits every page in the site's routes and the last page of releases, held
  to the gates ShelfLens is held to: accessibility at a hundred, and on a first visit, performance
  at ninety or more, the largest paint within two and a half seconds and a layout shift of no more
  than a tenth. It holds each page's script and its sheets, gzipped, to the byte budgets in
  `src/budgets.ts` too.

## Amendments

- 0.9.15: for the Releases pages, read from the kit's changelog, with the site on 0.9.15.
- 0.9.19: for the page GitHub Pages serves for an address the site does not have.
