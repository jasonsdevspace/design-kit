/**
 * The site's pages, each the HTML file Vite builds it from, relative to the site, the path a
 * visitor asks for under the base GitHub Pages serves the site from, the page's title, the name the
 * site's navigation gives it, or none for a page the navigation leaves out, the short line its tile
 * on the landing page gives it, or its row in the list under the tiles, for a page that has one, and
 * the description a search result shows for it. The navigation leaves out the landing page, which
 * the brand leads to, the explainer, which the landing page and the footer lead to, the privacy
 * page and the first page of releases, which the footer leads to, and the pages that show the
 * pieces at work, which the landing page's rows and the pages beside them lead to. The releases
 * after the first page are not routes: the build writes them from the same file, as many as the
 * kit's changelog fills. Every page of releases takes its title and description from its place
 * among them, and the ones written here name the list as a whole.
 * The build, the browser tests and the Lighthouse audit all read this one list.
 */
export const BASE = '/';

/** The explainer, which the footer on every page leads to. */
export const ABOUT = `${BASE}how-it-works/`;

/** What the site counts of a visit, which the footer on every page leads to. */
export const PRIVACY = `${BASE}privacy/`;

/** The first page of the kit's releases, which the footer on every page leads to. */
export const RELEASES = `${BASE}releases/`;

/** The kit's repository, which the footer links as the site's source. */
export const SOURCE = 'https://github.com/jasonsdevspace/design-kit';

/**
 * The kit's license at the commit the site was built at, which the footer links, as the README and
 * the decision records the explainer links are at that commit.
 */
export const licenseAt = (commit: string) => `${SOURCE}/blob/${commit}/LICENSE`;

/** The package on npm. */
export const NPM = 'https://www.npmjs.com/package/@jasonsdevspace/design-kit';

export const ROUTES = [
    {
        file: 'index.html',
        path: BASE,
        title: 'The design kit',
        nav: null,
        description:
            'Colors, type, buttons, fields and page layouts for a web page or a small app, with React or without it, in light and dark themes. ShelfLens and Game Table Tally are built on it.',
    },
    {
        file: 'tokens/index.html',
        path: `${BASE}tokens/`,
        title: 'Tokens and theme · The design kit',
        nav: 'Tokens',
        card: 'Colors, contrast, type, sizes, waits and the theme.',
        description:
            'The design kit’s color roles in both themes, the contrast of every pairing they are meant for, its type drawn at each size, its radius, motion, waits and sizes, and how the theme is chosen.',
    },
    {
        file: 'controls/index.html',
        path: `${BASE}controls/`,
        title: 'Controls · The design kit',
        nav: 'Controls',
        card: 'Buttons, fields, checkboxes, steppers, dialogs, callouts, toasts, loading, progress, the theme switch, copy button, pills, tabs and eyebrows.',
        description:
            'The design kit’s buttons, fields, checkbox fields, steppers, dialogs, callouts, toasts, loading lines, progress, the theme switch, the copy button, pills, tabs and eyebrows in every state, with the code behind each.',
    },
    {
        file: 'app-pieces/index.html',
        path: `${BASE}app-pieces/`,
        title: 'App pieces · The design kit',
        nav: 'App pieces',
        card: 'The frame, tab bar, raised panel, tiles, rows, pinned table and button grid of a page that works like a phone app.',
        description:
            'The design kit’s pieces for a page that works like a phone app: a frame that fills the screen, a tab bar, a raised panel, tiles, rows, a pinned table and button grids, in both themes, with the code behind each.',
    },
    {
        file: 'layouts/index.html',
        path: `${BASE}layouts/`,
        title: 'Layouts · The design kit',
        nav: 'Layouts',
        card: 'Pages of words, landing pages in bands with a hero, sections side by side, stacks, and split rows with notes and numerals.',
        description:
            'How the design kit lays out a page of words, a landing page in bands with a hero, groups of sections side by side, and the stacks, split rows, notes and numerals inside them, in both themes, with the code behind each.',
    },
    {
        file: 'page-chrome/index.html',
        path: `${BASE}page-chrome/`,
        title: 'Page chrome · The design kit',
        nav: 'Page chrome',
        card: 'The skip link, top strip, site header and footer around a demo.',
        description:
            'The skip link, strip, site header and footer the design kit puts around a demo and its site, with the code behind each and the strip, header and footer in both themes.',
    },
    {
        file: 'explainer-pieces/index.html',
        path: `${BASE}explainer-pieces/`,
        title: 'Explainer pieces · The design kit',
        nav: 'Explainer pieces',
        card: 'The layout, steps, panels, tables and code blocks of a “How it works” page.',
        description:
            'The layout, steps, panels, tables and code blocks the design kit gives a demo’s “How it works” page, in both themes, with the code behind each.',
    },
    {
        file: 'behavior/index.html',
        path: `${BASE}behavior/`,
        title: 'Behavior · The design kit',
        nav: null,
        row: 'A refused form, a busy button, a grid of keys, focus and a load, each working.',
        description:
            'The design kit’s refused form, busy button, arrow keys through a grid, focus moved after a change and a part of the page that loads, each working, with what it says on its status line and the code behind it.',
    },
    {
        file: 'together/index.html',
        path: `${BASE}together/`,
        title: 'The pieces together · The design kit',
        nav: null,
        row: 'Tabs, a raised panel and tiles stacked as an app’s home page stacks them.',
        description:
            'The design kit’s tabs, raised panel, tiles, icons and dialog stacked as an app’s home page stacks them, each set apart from what it sits on, in both themes.',
    },
    {
        file: 'own-palette/index.html',
        path: `${BASE}own-palette/`,
        title: 'A page’s own palette · The design kit',
        nav: null,
        row: 'A page in its own colors and column, with the contrast of each pairing.',
        description:
            'A page drawn by the design kit in its own colors and its own column, its rules in a layer after the kit’s, with the contrast of each pairing in its palette and the properties a page sets.',
    },
    {
        file: 'how-it-works/index.html',
        path: ABOUT,
        title: 'How it works · The design kit',
        nav: null,
        description:
            'How to set up the design kit, what happens as a page that uses it loads, the mistakes shared styles often make and how it avoids them, and who made it.',
    },
    {
        file: 'privacy/index.html',
        path: PRIVACY,
        title: 'Privacy · The design kit',
        nav: null,
        description:
            'What design-kit.dev counts when you visit, using Plausible without a cookie. It never counts a browser that sends Global Privacy Control.',
    },
    {
        file: 'releases/index.html',
        path: RELEASES,
        title: 'Releases · The design kit',
        nav: null,
        description:
            'The first sentence of what changed in each version of the design kit, with a link to its full notes on GitHub, newest first.',
    },
] as const;

export type Route = (typeof ROUTES)[number];
