import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import kit from 'design-kit-release/package.json' with { type: 'json' };
import * as components from 'design-kit-release/react';
import { browserFloor, themeScriptPlugin } from 'design-kit-release/vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { type BuildOptions, type CSSOptions, defineConfig, type Plugin } from 'vite';

import { laidOut } from '../design-kit/examples/format.js';
import { colorOf, declaredIn } from '../design-kit/examples/palette.js';
import { APP, CHROME, EXPLAINER, LAYOUTS, SKIP_LINK } from '../design-kit/examples/pieces.js';
import { CONTROLS } from '../design-kit/examples/states.js';
import { behaviorKey, BEHAVIORS } from './src/behavior.js';
import { escaped } from './src/escaped.js';
import { livePages } from './src/live-pages.js';
import { OWN_PIECES } from './src/own-palette.js';
import { type Build, codeKey, PAGES, Releases } from './src/pages.js';
import { policyFor, SITE_ORIGIN } from './src/policy.js';
import { readChangelog, releasePages } from './src/releases.js';
import { BASE, RELEASES, ROUTES } from './src/routes.js';
import { PAGE_ADDRESSES, robotsTxt, SITEMAP, sitemapXml } from './src/sitemap.js';

const SITE = fileURLToPath(new URL('.', import.meta.url));

/** Where a page asks for its body, title, description and icons, and its policy's element. */
const PAGE = '<!-- page -->';
const TITLE = '<!-- title -->';
const DESCRIPTION = '<!-- description -->';
const ICONS = '<!-- icons -->';
const THEME_COLORS = '<!-- theme-colors -->';

/**
 * The browser's bar in the page's own ground for each scheme, from the tokens the site pins rather
 * than a copy of their values, which would go stale when the pin moves. They come before the theme
 * script, since it reads them as it runs and points both at the theme it draws.
 *
 * @param sheets the pinned version's three sheets, which the reader of its tokens is given whole
 */
let metas: string | undefined;
const themeColorMetas = (sheets: string) => {
    const declared = declaredIn(sheets);
    return (['light', 'dark'] as const)
        .map(
            (theme) =>
                `<meta name="theme-color" media="(prefers-color-scheme: ${theme})" content="${colorOf(declared, 'bg', theme)}" />`
        )
        .join('\n        ');
};

/**
 * The kit's icon, the same on every page: a 32px `.ico` for a browser that takes no SVG icon, the
 * SVG, which follows the system's scheme, and a full square a phone rounds for its home screen.
 * Each path is the site's own, which Vite gives the site's base.
 */
const ICON_LINKS = [
    '<link rel="icon" href="/favicon.ico" sizes="32x32" />',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml" />',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
].join('\n        ');
const POLICY_META = /<meta http-equiv="Content-Security-Policy" content="<!-- policy -->" \/>/;

/**
 * Markup without the preload React writes for each image it draws, which is React's hint rather
 * than the kit's markup, and on the site would fetch a picture far down a page before it is needed.
 */
const withoutImageHints = (markup: string) =>
    markup.replaceAll(/<link rel="preload" as="image"[^>]*\/>/g, '');

/**
 * Each state's markup by `codeKey`, and each behavior's by `behaviorKey`, laid out. A state is
 * drawn by the pinned version's components where one draws it, and laid out as the repository lays
 * out HTML: each element on a line of its own where its control is laid out, and otherwise broken
 * only where a space already is. A behavior is laid out an element to a line. Two with one key
 * would show one's markup under the other, so the build refuses them, and one that cannot be laid
 * out fails the build by name.
 */
const markupOf = async (): Promise<Build['markup']> => {
    /** One piece of markup laid out, or a build that fails by its key. */
    const layOut = async (key: string, markup: () => string, free: boolean) => {
        try {
            return [key, await laidOut(withoutImageHints(markup()), free)] as const;
        } catch (error) {
            throw new Error(`the markup of ${key} could not be laid out`, { cause: error });
        }
    };
    const entries = await Promise.all([
        ...[
            ...CONTROLS,
            ...APP,
            ...LAYOUTS,
            ...CHROME,
            SKIP_LINK,
            ...EXPLAINER,
            OWN_PIECES,
        ].flatMap((control) =>
            control.states.map((state) =>
                layOut(
                    codeKey(control, state),
                    () => renderToStaticMarkup(state.draw(components, (name) => name)),
                    control.laidOut === true
                )
            )
        ),
        // Each behavior as a page writes it, each element on a line of its own.
        ...BEHAVIORS.map((behavior) =>
            layOut(behaviorKey(behavior), () => renderToStaticMarkup(behavior.draw(false)), true)
        ),
    ]);
    const keys = entries.map(([key]) => key);
    const twice = keys.find((key, index) => keys.indexOf(key) !== index);
    if (twice !== undefined) throw new Error(`two states are both ${twice}`);
    return Object.fromEntries(entries);
};

/** A sheet of the version the site pins, as the package ships it. */
const released = (name: string): string =>
    readFileSync(createRequire(import.meta.url).resolve(`design-kit-release/${name}`), 'utf8');

/**
 * The pages of releases, from the kit's changelog at this commit, from the version the site pins
 * down. The build reads them before it starts, since the pages after the first are entries of
 * their own.
 */
const RELEASE_PAGES = releasePages(readChangelog(), kit.version, RELEASES);

/** The pages of releases after the first, which no file of the site's holds. */
const LATER_RELEASES = RELEASE_PAGES.slice(1);

/** The file every page of releases is built from. */
const RELEASES_FILE = 'releases/index.html';

/**
 * The version of the kit the site installed from npm, its tokens sheet and its three sheets
 * together, the sheet the own palette page sets its palette and column in, the commit the site is
 * built at, each state's and each behavior's markup, and the pages of releases, read once, when the
 * first page is built.
 */
let built: Promise<Build> | undefined;
const build = (): Promise<Build> =>
    (built ??= markupOf().then((markup) => ({
        markup,
        version: kit.version,
        tokens: released('tokens.css'),
        ownPalette: readFileSync(new URL('src/own-palette.css', import.meta.url), 'utf8'),
        sheets: ['tokens.css', 'base.css', 'components.css'].map(released).join('\n'),
        commit:
            process.env['GITHUB_SHA'] ??
            execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
        releases: RELEASE_PAGES,
    })));

/**
 * The policy every page carries, for the origin the site is served from. The tests and the audit
 * serve the build from a local origin, and name it in SITE_ORIGIN, so the policy they load is the
 * one the site ships with only the origin changed.
 */
const originOf = (value: string) => {
    if (URL.canParse(value) && new URL(value).origin === value) return value;
    throw new Error(`SITE_ORIGIN must be an origin alone, such as ${SITE_ORIGIN}: ${value}`);
};
const POLICY = policyFor(originOf(process.env['SITE_ORIGIN'] ?? SITE_ORIGIN));

const isPage = (file: string): file is keyof typeof PAGES => Object.hasOwn(PAGES, file);

/** A page of releases after the first, by the path of the file it is built to. */
const laterRelease = (id: string) =>
    LATER_RELEASES.find(({ file }) => fileURLToPath(new URL(file, import.meta.url)) === id);

/**
 * Draws each page's body with React's static render, by the HTML file it is built from, and
 * writes its title, its description and its policy, as the page is built. The pages carry no
 * script of React's, so what a visitor gets is the markup and the kit's sheets. The dev server's
 * own script and styles are not the site's, so a page it serves carries no policy, and the preview
 * the tests open serves the build. Each page of releases after the first is an entry whose file
 * exists on no disk, which this plugin loads from the first page's file, so a release that adds a
 * page adds no file to the site, and every page of releases carries the head of the first but for
 * its title and description, which are each page's own.
 */
const pagesPlugin = (): Plugin => ({
    name: 'design-kit-site-pages',
    enforce: 'pre',
    resolveId(id) {
        return laterRelease(id) === undefined ? null : id;
    },
    load(id) {
        return laterRelease(id) === undefined
            ? null
            : readFileSync(new URL(RELEASES_FILE, import.meta.url), 'utf8');
    },
    transformIndexHtml: {
        order: 'pre',
        handler: async (html, context) => {
            const file = relative(SITE, context.filename).split('\\').join('/');
            const later = LATER_RELEASES.find((each) => each.file === file);
            const route = ROUTES.find(
                (each) => each.file === (later === undefined ? file : RELEASES_FILE)
            );
            if (route === undefined || !isPage(route.file)) {
                throw new Error(`the site has no page drawn from ${file}`);
            }
            const listing = RELEASE_PAGES.find((each) => each.file === file);
            if (
                ![PAGE, TITLE, DESCRIPTION, ICONS, THEME_COLORS].every((place) =>
                    html.includes(place)
                ) ||
                !POLICY_META.test(html)
            ) {
                throw new Error(`${file} needs a place for each part of its page`);
            }
            const made = await build();
            const body = withoutImageHints(
                renderToStaticMarkup(
                    later === undefined
                        ? PAGES[route.file](made)
                        : createElement(Releases, { build: made, number: later.number })
                )
            );
            const policy =
                context.server === undefined
                    ? `<meta http-equiv="Content-Security-Policy" content="${POLICY}" />`
                    : '';
            return html
                .replace(POLICY_META, () => policy)
                .replace(TITLE, () => escaped(listing?.title ?? route.title))
                .replace(DESCRIPTION, () => escaped(listing?.description ?? route.description))
                .replace(ICONS, () => ICON_LINKS)
                .replace(THEME_COLORS, () => (metas ??= themeColorMetas(made.sheets)))
                .replace(PAGE, () => body);
        },
    },
});

/**
 * Writes the sitemap and robots.txt at the site's root, from the routes, so a page added to them is
 * in the sitemap by itself, all but the page for an address the site does not have. Both
 * name the deployed origin, whatever origin a local build's policy is written for, since a crawler
 * reads them only there.
 */
const crawlerFilesPlugin = (): Plugin => ({
    name: 'design-kit-site-crawler-files',
    apply: 'build',
    generateBundle() {
        this.emitFile({
            type: 'asset',
            fileName: 'sitemap.xml',
            source: sitemapXml(PAGE_ADDRESSES),
        });
        this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(SITEMAP) });
    },
});

/**
 * The target and the CSS options the build minifies with. The target is design-kit's browser floor,
 * as the pinned version gives it, for the script and the sheets alike, so each light-dark() is kept
 * as written, as record 11 and design-kit's README say. It moves when the pin does. The site's
 * audit builds design-kit's sheets alone with these same settings, so their text comes out as the
 * site's shared sheet holds it and can be cut out of it. The target and the `css` options set here
 * reach both builds, and an option set elsewhere in `build`, such as `cssTarget` or `cssMinify`,
 * reaches only the site's.
 */
export const SHEET_SETTINGS = {
    target: browserFloor(),
    css: {},
} satisfies { target: BuildOptions['target']; css: CSSOptions };

/** How many pages load the live script. */
const LIVE_PAGES = livePages().length;

/**
 * The site, served at the root of its own domain, as GitHub Pages serves it, here and in the
 * preview the tests and the audits run against, so every link is the one a visitor
 * follows. Each page in the routes is an entry of the build.
 */
export default defineConfig({
    base: BASE,
    plugins: [pagesPlugin(), crawlerFilesPlugin(), themeScriptPlugin()],
    css: SHEET_SETTINGS.css,
    build: {
        emptyOutDir: true,
        target: SHEET_SETTINGS.target,
        rollupOptions: {
            // Left alone, the bundler gives the modules two of the site's scripts share a file of
            // their own, one more request on every page that loads both. So a module that more
            // pages reach than load the live script goes in the file every page loads. The count is
            // read from the pages, since a fixed one is wrong once another page loads the live
            // script, and puts all of that script in every page's file. Choosing modules by name
            // leaves a small file over that every page asks for.
            output: {
                codeSplitting: { groups: [{ name: 'script', minShareCount: LIVE_PAGES + 1 }] },
            },
            input: Object.fromEntries(
                [...ROUTES, ...LATER_RELEASES].map(({ file }) => [
                    file,
                    fileURLToPath(new URL(file, import.meta.url)),
                ])
            ),
        },
    },
});
