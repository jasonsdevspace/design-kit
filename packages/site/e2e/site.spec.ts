import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, type Response, test } from '@playwright/test';
import { pageWindow } from 'design-kit-release/controls';
import { parse } from 'yaml';

import { hear } from '../../design-kit/e2e/hear.js';
import { HELD } from '../../design-kit/examples/held.js';
import {
    colorOf,
    contrast,
    declaredIn,
    PAIRS,
    type Theme,
    THEMES,
} from '../../design-kit/examples/palette.js';
import { APP, CHROME, EXPLAINER, LAYOUTS, SKIP_LINK } from '../../design-kit/examples/pieces.js';
import { CONTROLS } from '../../design-kit/examples/states.js';
import { downloadsOf } from '../src/budgets.js';
import { listedIn, SECTIONS } from '../src/classes.js';
import { livePages } from '../src/live-pages.js';
import { LIVE_PARTS } from '../src/live-parts.js';
import { readChangelog, releasePages } from '../src/releases.js';
import { ABOUT, BASE, NOT_FOUND, PRIVACY, RELEASES, ROUTES, SOURCE } from '../src/routes.js';
import { rolesIn } from '../src/tokens.js';

/**
 * A copy of the kit's `footRoom` in `e2e/spacing.ts`, since the site reaches the kit only through
 * its pinned release and the shared examples. The room left between the last drawn child of the
 * element the locator finds and its padding edge at its foot, which is none where what it holds
 * ends at its padding. The child's own margin counts as room rather than being taken off, since the
 * kit sets a last child's margin to nothing, so a margin left under it shows. The one the kit keeps
 * there on purpose, for a toast floating over an app's body, is room a test names.
 */
const footRoom = (locator: Locator): Promise<number> =>
    locator.evaluate((container) => {
        const last = container.querySelector(
            ':scope > :nth-last-child(1 of :not(.dk-visually-hidden, [hidden]))'
        );
        if (!last) throw new Error('expected a drawn child to measure the foot from');
        const style = getComputedStyle(container);
        return (
            container.getBoundingClientRect().bottom -
            Number.parseFloat(style.borderBottomWidth) -
            Number.parseFloat(style.paddingBottom) -
            last.getBoundingClientRect().bottom
        );
    });

/*
 * The built site as a visitor gets it, from the preview the Playwright config serves under the path
 * GitHub Pages gives it: every page with no audit findings in either theme on a phone and a wide
 * screen, no sideways scroll at any width or at twice the text size, no text cut off under the
 * wider spacing a reader may set, one banner, one footer and one portfolio navigation outside the
 * inert copies, no id twice, and nothing the page's policy refuses, the theme script included.
 * Every page in the site's routes is checked, so a page added to them is held to all of it.
 */

/** The version of the kit the site pins, as the release it installs gives it. */
const PINNED = (
    JSON.parse(
        readFileSync(
            createRequire(import.meta.url).resolve('design-kit-release/package.json'),
            'utf8'
        )
    ) as { version: string }
).version;

/** The commit the site was built at, read as its build reads it. */
const BUILT_AT =
    process.env['GITHUB_SHA'] ??
    execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();

/** Each page, as the path a visitor asks for. */
const PAGES = ROUTES.map(({ path }) => path);

/**
 * The pages of releases, from the kit's changelog, paged as the build pages them, and the ones after
 * the first, which are not routes.
 */
const RELEASE_PAGES = releasePages(readChangelog(), PINNED, RELEASES);
const LATER_RELEASES = RELEASE_PAGES.slice(1).map(({ path }) => path);

/** The names of the pages the site's navigation leads to, in its order. */
const NAMED = ROUTES.flatMap(({ nav }) => (nav === null ? [] : [nav]));

/** The page that stacks the newer pieces together. */
const TOGETHER = ROUTES.find(({ file }) => file === 'together/index.html')?.path ?? BASE;

/** The pages whose HTML loads the script that attaches the live examples. */
const LIVE_FILES = livePages();
const LIVE_PATHS: readonly string[] = ROUTES.filter(({ file }) => LIVE_FILES.includes(file)).map(
    ({ path }) => path
);

/** The page's own theme switch, not one in a picture: the first in its site header's tools section. */
const ownSwitch = (page: Page) =>
    page.locator('body > .dk-site-header > .dk-site-header-tools > .dk-theme-switch');

/** The radio for a choice in the page's own switch, whether its list of choices is open or not. */
const ownChoice = (page: Page, name: 'System' | 'Light' | 'Dark') =>
    ownSwitch(page).locator(`input[value="${name.toLowerCase()}"]`);

/**
 * Chooses a theme on the page's own switch, opening its list first where it is collapsed to one
 * button, as it is in the site's header.
 */
const chooseOwn = async (page: Page, name: 'System' | 'Light' | 'Dark') => {
    const button = ownSwitch(page).locator('.dk-theme-switch-button');
    if (await button.isVisible()) await button.click();
    await ownSwitch(page).getByRole('radio', { name }).check();
};

/** The widths of a small phone, a phone, a tablet and a laptop. */
const WIDTHS = [320, 390, 768, 1280] as const;

/**
 * A status line by either role the kit draws it with: `log` from 0.9.9, and `status` before, so the
 * tests pass over the release the site pins and over the kit of this commit.
 */
const LINE = ':is([role="log"], [role="status"])';

/**
 * The site's own status line, which its script puts last in the main content, apart from the status
 * lines a stepper or a toast keeps for itself.
 */
const STATUS = `main > ${LINE}`;

/**
 * The visitor's own text size, as the browser's setting sets it, which every rem is drawn from.
 * The session stays open for the page's life, since closing it undoes the setting, and the size is
 * read back, so a setting the browser drops fails the test rather than leaving it at one size.
 */
const textSize = async (page: Page, scale: number) => {
    const session = await page.context().newCDPSession(page);
    await session.send('Page.setFontSizes', {
        fontSizes: { standard: Math.round(16 * scale), fixed: Math.round(13 * scale) },
    });
    const size = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
    expect(size, 'the text size the browser draws').toBe(`${String(Math.round(16 * scale))}px`);
};

/**
 * Turns forced colors on for the page, and fails where the page does not then match them, so a
 * test of forced colors never passes on a page drawn in the author's colors.
 */
const forceColors = async (page: Page) => {
    await page.emulateMedia({ forcedColors: 'active' });
    expect(
        await page.evaluate(() => matchMedia('(forced-colors: active)').matches),
        'whether the page draws in forced colors'
    ).toBe(true);
};

/** A system color as the page resolves it, from an element asked to take it. */
const systemColor = (page: Page, name: string) =>
    page.evaluate((color) => {
        const probe = document.createElement('span');
        probe.style.color = color;
        document.body.append(probe);
        const resolved = getComputedStyle(probe).color;
        probe.remove();
        return resolved;
    }, name);

/** How far the page itself scrolls sideways, which is nothing when it reflows. */
const sideways = (page: Page) =>
    page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );

/**
 * Fails where the Close in the corner of what the locator finds runs under its title or into it,
 * or stands off the title's first line, which the kit's own test measures by the line's middle, so
 * the Close reads beside the question it closes.
 */
const closeBesideTitle = async (holder: Locator, at: string) => {
    const drawn = await holder.evaluate((element) => {
        const title = element.querySelector(':scope > :has(+ .dk-close)');
        const close = element.querySelector(':scope > .dk-close button');
        if (!title || !close) throw new Error('no title or no Close');
        const words = title.getBoundingClientRect();
        const button = close.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(title);
        const first = range.getClientRects()[0] ?? words;
        return {
            besideTitle: button.left - words.right,
            belowTitle: button.top - words.bottom,
            offLine: button.top + button.height / 2 - (first.top + first.height / 2),
        };
    });
    expect(drawn.besideTitle, at).toBeGreaterThanOrEqual(-0.5);
    expect(drawn.belowTitle, at).toBeLessThan(0);
    expect(Math.abs(drawn.offLine), at).toBeLessThanOrEqual(1);
};

/**
 * The elements whose text runs past a box that hides what overflows, skipping a frame that scrolls
 * on purpose, which the keyboard reaches, and anything clipped to nothing until it takes focus.
 */
const clipped = (page: Page) =>
    page.evaluate(() =>
        [...document.body.querySelectorAll<HTMLElement>('*')]
            .filter((element) => {
                const style = getComputedStyle(element);
                const hides = [style.overflowX, style.overflowY].some(
                    (value) => value === 'hidden' || value === 'clip'
                );
                const frame = element.matches('[role="region"][tabindex="0"]');
                const hiddenOnPurpose = element.offsetWidth <= 1 || element.offsetHeight <= 1;
                return (
                    hides &&
                    !frame &&
                    !hiddenOnPurpose &&
                    (element.scrollWidth > element.clientWidth + 1 ||
                        element.scrollHeight > element.clientHeight + 1)
                );
            })
            .map((element) => element.outerHTML.slice(0, 80))
    );

for (const path of PAGES) {
    // Each theme and width is a test of its own, so each audit has its own time.
    for (const colorScheme of ['light', 'dark'] as const) {
        for (const width of [390, 1280]) {
            test(`${path} has no audit findings as it opens, in the ${colorScheme} theme at ${String(width)} wide`, async ({
                page,
            }) => {
                await page.emulateMedia({ colorScheme });
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
                const results = await new AxeBuilder({ page }).analyze();
                expect(
                    results.violations.map((violation) => violation.id),
                    `${colorScheme} at ${String(width)}`
                ).toEqual([]);
            });
        }
    }

    test(`${path} never scrolls sideways, at any width or at twice the text size`, async ({
        page,
    }) => {
        for (const scale of [1, 2]) {
            await textSize(page, scale);
            for (const width of WIDTHS) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                expect(await sideways(page), `${String(width)} at text ${String(scale)}`).toBe(0);
            }
        }
    });

    test.describe(() => {
        // The spacing a reader may set is a sheet of their own, which the page's policy would
        // refuse, so the policy is set aside for this test alone, as a reader's extension is.
        test.use({ bypassCSP: true });

        test(`${path} cuts no text off under the wider spacing a reader may set`, async ({
            page,
        }) => {
            for (const width of WIDTHS) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                await page.addStyleTag({
                    content:
                        '* { line-height: 1.5 !important; letter-spacing: 0.12em !important;' +
                        ' word-spacing: 0.16em !important; }' +
                        ' p { margin-bottom: 2em !important; }',
                });
                expect(await clipped(page), String(width)).toEqual([]);
                expect(await sideways(page), String(width)).toBe(0);
            }
        });
    });

    test(`${path} draws each copy in the other theme in the scheme the page is not in`, async ({
        page,
    }) => {
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.goto(path);
            // What is drawn, not only the scheme asked for: each copy's ground and text are the
            // other theme's, which differ from the page's own.
            const drawn = await page.evaluate(() => {
                const ground = getComputedStyle(document.body);
                return [...document.querySelectorAll('.site-other')].map((copy) => {
                    const style = getComputedStyle(copy);
                    return (
                        style.backgroundColor !== ground.backgroundColor &&
                        style.color !== ground.color
                    );
                });
            });
            expect(drawn.every(Boolean), colorScheme).toBe(true);
            const inert = await page
                .locator('.site-other')
                .evaluateAll((copies) => copies.every((copy) => copy.hasAttribute('inert')));
            expect(inert).toBe(true);
        }
    });

    test.describe(() => {
        // With no script, the theme script never sets a theme, and the page follows the system.
        test.use({ javaScriptEnabled: false });

        test(`${path} draws each copy in the other theme with no script too`, async ({ page }) => {
            for (const colorScheme of ['light', 'dark'] as const) {
                await page.emulateMedia({ colorScheme });
                await page.goto(path);
                await expect(page.locator('html')).not.toHaveAttribute('data-theme');
                const drawn = await page.evaluate(() => {
                    const ground = getComputedStyle(document.body).backgroundColor;
                    return [...document.querySelectorAll('.site-other')].every(
                        (copy) => getComputedStyle(copy).backgroundColor !== ground
                    );
                });
                expect(drawn, colorScheme).toBe(true);
            }
        });
    });

    test(`${path} draws each state with the attribute printed under it`, async ({ page }) => {
        await page.goto(path);
        const missing = await page.evaluate(() =>
            [...document.querySelectorAll('.site-state')].flatMap((state) => {
                const attribute =
                    state.querySelector('.site-state-attribute code')?.textContent ?? '';
                const live = state.querySelector('.site-copy:not(.site-other)');
                return live?.querySelector(`[${attribute}]`) ? [] : [attribute];
            })
        );
        expect(missing).toEqual([]);
    });

    test(`${path} has its banner and footer, and no id twice`, async ({ page }) => {
        await page.goto(path);
        // Playwright finds a role inside an inert copy, which the browser leaves out of what a
        // screen reader is given, so only the landmarks outside every copy are counted. The page
        // audits hold one main and no landmark twice, but not that these are there.
        const landmarks = (role: 'banner' | 'contentinfo' | 'navigation', name?: string) =>
            page
                .getByRole(role, name === undefined ? {} : { name })
                .evaluateAll(
                    (all) => all.filter((each) => each.closest('[inert]') === null).length
                );
        expect(await landmarks('contentinfo')).toBe(1);
        expect(await landmarks('banner')).toBe(1);
        const ids = await page.evaluate(() =>
            [...document.querySelectorAll('[id]')].map((element) => element.id)
        );
        expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
    });

    test(`${path} is framed as the kit's own site, with no portfolio strip, and ends with the site's own footer`, async ({
        page,
    }) => {
        await page.goto(path);
        // The frame is all the page draws outside its main content. The page chrome page
        // pictures a demo's strip and footer inside its main content, which are not the frame.
        const frame = await page.evaluate(() => {
            const outside = [...document.body.children].filter(
                (element) => element.localName !== 'main' && element.localName !== 'template'
            );
            return {
                strips: outside.filter((element) => element.matches('.dk-strip, :has(.dk-strip)'))
                    .length,
                portfolio: outside.flatMap((element) =>
                    [...element.querySelectorAll('a[href]')]
                        .map((link) => (link as HTMLAnchorElement).href)
                        .filter((href) => {
                            // The portfolio's own host and any host under it.
                            const host = new URL(href).hostname;
                            return (
                                host === 'jasonsdevspace.com' ||
                                host.endsWith('.jasonsdevspace.com')
                            );
                        })
                ),
                last: [...document.body.children]
                    .filter((element) => !['script', 'template'].includes(element.localName))
                    .at(-1)?.className,
            };
        });
        expect(frame).toEqual({ strips: 0, portfolio: [], last: 'dk-footer' });
        const footer = page.locator('body > .dk-footer');
        // A line of links first, with nothing between them but the dots a screen reader passes.
        const links = footer.locator('> p').first();
        await expect(links).toHaveText(
            'How it works · Source on GitHub · MIT license · Package on npm · Releases'
        );
        await expect(links.locator(':scope > :not(a, [aria-hidden="true"])')).toHaveCount(0);
        await expect(footer.getByRole('link', { name: 'Source on GitHub' })).toHaveAttribute(
            'href',
            SOURCE
        );
        // The license as it stood at the commit the page was built at.
        await expect(footer.getByRole('link', { name: 'MIT license' })).toHaveAttribute(
            'href',
            `${SOURCE}/blob/${BUILT_AT}/LICENSE`
        );
        await expect(footer.getByRole('link', { name: 'Package on npm' })).toHaveAttribute(
            'href',
            'https://www.npmjs.com/package/@jasonsdevspace/design-kit'
        );
        await expect(footer.getByRole('link', { name: 'How it works' })).toHaveAttribute(
            'href',
            ABOUT
        );
        await expect(footer.getByRole('link', { name: 'Privacy', exact: true })).toHaveAttribute(
            'href',
            PRIVACY
        );
        // The build line names the version alone, linked to its release, and no commit.
        const build = footer.locator('> p.dk-footer-aside');
        await expect(build).toHaveText(`This site uses design-kit ${PINNED}.`);
        await expect(build.getByRole('link')).toHaveCount(1);
        await expect(build.getByRole('link', { name: PINNED, exact: true })).toHaveAttribute(
            'href',
            `${SOURCE}/releases/tag/design-kit-v${PINNED}`
        );
    });

    test(`${path} loads with nothing its policy refuses, and the theme script runs`, async ({
        page,
    }) => {
        const refused: string[] = [];
        page.on('console', (message) => {
            if (/Content Security Policy/i.test(message.text())) refused.push(message.text());
        });
        await page.emulateMedia({ colorScheme: 'dark' });
        await page.goto(path);
        // The script sets the theme only when the policy lets it run, so the theme proves its hash.
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        // The site's own script shows the page's switch only when the policy lets it load.
        await expect(ownSwitch(page)).toBeVisible();
        await expect(ownChoice(page, 'System')).toBeChecked();
        const policy = await page
            .locator('meta[http-equiv="Content-Security-Policy"]')
            .getAttribute('content');
        expect(policy).toContain("style-src 'self'");
        // Scripts from the site's assets path, never the whole origin.
        expect(policy).toMatch(/script-src http:\/\/localhost:\d+\/assets\/ 'sha256-/);
        expect(policy).not.toMatch(/script-src[^;]*'self'/);
        expect(await page.locator('[style]').count()).toBe(0);
        expect(refused).toEqual([]);
    });

    test(`${path} downloads the code of the live examples and of the behavior page's only where it shows them`, async ({
        page,
    }) => {
        // Every script the page asks for, the files its own script imports among them, each read
        // once the page has loaded, when the browser has the whole of it to hand back.
        const scripts: Response[] = [];
        page.on('response', (response) => {
            if (response.request().resourceType() === 'script') scripts.push(response);
        });
        await page.goto(path, { waitUntil: 'networkidle' });
        const bodies = await Promise.all(
            scripts.map((response) =>
                response.text().catch((error: unknown) => {
                    throw new Error(`${response.url()} gave no body to read`, { cause: error });
                })
            )
        );
        const code = bodies.join('\n');
        expect(code).not.toBe('');
        // Words only the examples say, each from a different example, and the kit's default words
        // for a refused form and a busy button, whose code only the examples use.
        for (const mark of [
            'The rule was saved.',
            'The players are back.',
            'Product loaded.',
            'fields need attention.',
            'Saving.',
        ]) {
            expect(code.includes(mark), mark).toBe(path === `${BASE}behavior/`);
        }
        // The call that opens a dialog, the attribute a toast names its key by, and the words the
        // panel under its button and the toast say.
        for (const mark of [
            'showModal',
            'aria-keyshortcuts',
            'No colors chosen.',
            'Round 3 saved.',
        ]) {
            expect(code.includes(mark), mark).toBe(LIVE_PATHS.includes(path));
        }
    });
}

/**
 * Opens every disclosure on the page and waits for each to say so, which shows what axe skips while
 * it is hidden and has the page's script attach the arrow keys to each tab list inside. Then waits
 * for each of those lists to give one tab the tab stop, which the kit settles on a later frame, so
 * the audit sees what a reader reaches. Fails on a page with no disclosure, so the audit after it
 * never passes on a page it opened nothing on.
 */
const openEvery = async (page: Page) => {
    const opened = await page.evaluate(() =>
        Promise.all(
            [...document.querySelectorAll('details:not([open])')].map(
                (details) =>
                    new Promise<void>((resolve) => {
                        details.addEventListener('toggle', () => resolve(), { once: true });
                        (details as HTMLDetailsElement).open = true;
                    })
            )
        ).then((all) => all.length)
    );
    expect(opened, 'the disclosures opened').toBeGreaterThan(0);
    await expect(page.locator('details:not([open])')).toHaveCount(0);
    await expect
        .poll(
            () =>
                page
                    .locator('details [role="tablist"]')
                    .evaluateAll((lists) =>
                        lists
                            .filter(
                                (list) =>
                                    list.querySelectorAll('[role="tab"][tabindex="0"]').length !== 1
                            )
                            .map((list) => list.getAttribute('aria-label'))
                    ),
            { message: 'the opened tab lists with no single tab stop' }
        )
        .toEqual([]);
};

// Each theme and width is a test of its own, so each audit of a long page has its own time.
test.describe('each page of states, with every disclosure open', () => {
    for (const { path } of ROUTES.filter(({ nav }) => nav !== null)) {
        for (const colorScheme of ['light', 'dark'] as const) {
            for (const width of [390, 1280]) {
                test(`${path} has no audit findings in the ${colorScheme} theme at ${String(width)} wide`, async ({
                    page,
                }) => {
                    await page.emulateMedia({ colorScheme });
                    await page.setViewportSize({ width, height: 900 });
                    await page.goto(path);
                    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
                    await openEvery(page);
                    const results = await new AxeBuilder({ page }).analyze();
                    expect(
                        results.violations.map(({ id, nodes }) => ({
                            id,
                            at: nodes.map(({ target }) => target.join(' ')),
                        }))
                    ).toEqual([]);
                });
            }
        }
    }
});

// Read as the build wrote each page, with no script run, since a script changes what it attaches.
test.describe('the scripts each built page names', () => {
    test.use({ javaScriptEnabled: false });

    for (const path of [...PAGES, ...LATER_RELEASES]) {
        test(`${path} loads the live examples' script if it shows one, and otherwise does not`, async ({
            page,
        }) => {
            const html = (await (await page.goto(path))?.text()) ?? '';
            const { scripts } = downloadsOf(html, BASE, new URL(page.url()).origin);
            const shown: string[] = [];
            for (const [part, selector] of Object.entries(LIVE_PARTS)) {
                if ((await page.locator(selector).count()) > 0) shown.push(part);
            }
            const loads = scripts.some((script) => script.startsWith('assets/live-script-'));
            expect(loads, `live examples shown: ${shown.join(', ') || 'none'}`).toBe(
                shown.length > 0
            );
            // The one script every page loads, and a second on the pages with examples of their own.
            const second = loads || path === `${BASE}behavior/`;
            expect(scripts, scripts.join(', ')).toHaveLength(second ? 2 : 1);
        });
    }
});

for (const path of [`${BASE}behavior/`, ...LIVE_PATHS]) {
    test(`${path} reads the one copy of design-kit's shared state that every page's script holds`, async ({
        page,
    }) => {
        const scripts: Response[] = [];
        page.on('response', (response) => {
            if (response.request().resourceType() === 'script') scripts.push(response);
        });
        await page.goto(path, { waitUntil: 'networkidle' });
        const files = await Promise.all(
            scripts.map(async (response) => ({ url: response.url(), code: await response.text() }))
        );
        // The event design-kit's shared state counts the page going out of sight by, which no other
        // module of design-kit and nothing of the site's own names.
        const mark = 'visibilitychange';
        const copies = (code: string) => code.split(mark).length - 1;
        const shared = files.filter(({ url }) => url.includes('/assets/script-'));
        const own = files.filter(({ url }) => !url.includes('/assets/script-'));
        expect(own.length).toBeGreaterThan(0);
        expect(shared.length).toBeGreaterThan(0);
        expect(own.reduce((sum, { code }) => sum + copies(code), 0)).toBe(0);
        expect(shared.reduce((sum, { code }) => sum + copies(code), 0)).toBe(1);
    });
}

/** Text as a pattern that matches it word for word, whatever marks it holds. */
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The landing page's tiles, one for each page, in the list under what is in the kit. */
const landingTiles = (page: Page) =>
    page.locator('#in-the-kit ~ .dk-rows-tiles.dk-rows-columns > li');

test.describe('the landing page', () => {
    test("draws each rule mark in the system's text color in forced colors", async ({ page }) => {
        await page.goto('/');
        await forceColors(page);
        const marks = page.locator('.site-rule-mark');
        await expect(marks.first()).toBeAttached();
        const canvasText = await systemColor(page, 'CanvasText');
        const fills = await marks.evaluateAll((all) =>
            all.map((mark) => getComputedStyle(mark).fill)
        );
        expect(fills.length).toBeGreaterThan(0);
        expect(fills).toEqual(fills.map(() => canvasText));
    });

    test('opens with a heading, a lead, and links to the controls and to how design-kit works', async ({
        page,
    }) => {
        await page.goto(BASE);
        const main = page.getByRole('main');
        await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(main.locator('.dk-lead')).toBeVisible();
        await expect(main.getByRole('link', { name: 'See every control' })).toHaveAttribute(
            'href',
            `${BASE}controls/`
        );
        await expect(main.getByRole('link', { name: 'How design-kit works' })).toHaveAttribute(
            'href',
            ABOUT
        );
    });

    test('gives the install command for the version it draws, with a copy button after it', async ({
        page,
        context,
    }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto(BASE);
        const version = await page.locator('.site-hero .dk-eyebrow a').evaluate((link) => {
            const text = link.textContent;
            return {
                text,
                href: link.getAttribute('href') ?? '',
                shown: link instanceof HTMLElement ? link.innerText : '',
            };
        });
        const pinned = /Version (\S+) on npm/.exec(version.text)?.[1] ?? '';
        expect(pinned).toMatch(/^\d+\.\d+\.\d+/);
        // The version reads as npm writes it, and its link opens that version.
        expect(version.shown).toContain(pinned);
        expect(version.href).toMatch(new RegExp(`/v/${pinned.replaceAll('.', '\\.')}$`));
        // A prerelease is named by npm's `next` tag, which holds it while the page pins it.
        const command = `npm i -E @jasonsdevspace/design-kit@${pinned.includes('-') ? 'next' : pinned}`;
        const block = page.getByRole('region', { name: 'The install command' });
        await expect(block).toHaveText(command);
        // The keyboard reaches the command and then the button that copies it, as they are drawn.
        await block.focus();
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', { name: 'Copy install command' })).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator(STATUS)).toHaveText('Copied.');
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(command);
    });

    test("draws the version over the heading as the kit's eyebrow that keeps its words as written, its link underlined in both themes", async ({
        page,
    }) => {
        for (const scheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme: scheme });
            await page.goto(BASE);
            const line = page.locator('.site-hero-text > :first-child');
            await expect(line, scheme).toHaveClass('dk-eyebrow dk-eyebrow-as-written');
            const drawn = await line.evaluate((eyebrow) => {
                const own = getComputedStyle(eyebrow);
                const around = getComputedStyle(eyebrow.parentElement ?? eyebrow);
                const link = eyebrow.querySelector('a');
                const heading = eyebrow.nextElementSibling;
                // The kit's smallest step, read from a probe that takes it.
                const probe = document.createElement('div');
                probe.style.marginTop = 'var(--dk-space-1)';
                eyebrow.after(probe);
                const step = getComputedStyle(probe).marginTop;
                probe.remove();
                return {
                    transform: own.textTransform,
                    spacedAsAround: own.letterSpacing === around.letterSpacing,
                    underlined: link ? getComputedStyle(link).textDecorationLine : '',
                    heading: heading?.localName,
                    step: heading ? getComputedStyle(heading).marginTop === step : false,
                };
            });
            expect(drawn, scheme).toEqual({
                transform: 'none',
                spacedAsAround: true,
                underlined: 'underline',
                heading: 'h1',
                step: true,
            });
        }
    });

    test('selects the install command where the browser has no clipboard', async ({ page }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'clipboard', { value: undefined });
        });
        await page.goto(BASE);
        await page.getByRole('button', { name: 'Copy install command' }).click();
        expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
            await page.getByRole('region', { name: 'The install command' }).textContent()
        );
    });

    test("draws the kit's controls in the light and dark themes, beside the heading", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto(BASE);
        const demo = page.getByRole('figure', { name: /in the light and dark themes/ });
        await expect(demo).toBeVisible();
        // It says it is a picture, and where the controls can be tried.
        await expect(demo.locator('figcaption')).toBeVisible();
        await expect(demo.getByRole('link', { name: 'Controls' })).toHaveAttribute(
            'href',
            `${BASE}controls/`
        );
        const panels = await demo.locator('.site-hero-panel').evaluateAll((all) =>
            all.map((panel) => ({
                scheme: getComputedStyle(panel).colorScheme,
                inert: panel.closest('[inert]') !== null,
                accent: panel.querySelector('button.dk-button-accent') !== null,
                callout: panel.querySelector('.dk-callout') !== null,
            }))
        );
        expect(panels).toEqual([
            { scheme: 'light', inert: true, accent: true, callout: true },
            { scheme: 'dark', inert: true, accent: true, callout: true },
        ]);
        const [heading, drawn] = await Promise.all(
            [page.getByRole('heading', { level: 1 }), demo].map((each) => each.boundingBox())
        );
        expect(heading && drawn && heading.x + heading.width <= drawn.x).toBe(true);
    });

    test("shows the controls' buttons inside a phone's first screen, the field left out", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(BASE);
        const bottom = await page
            .locator('.site-hero-panel')
            .first()
            .locator('.dk-actions')
            .evaluate((buttons) => buttons.getBoundingClientRect().bottom);
        // Where each block above the buttons ends, so a failure says which one grew.
        const ends = await page.evaluate(() =>
            [
                '.dk-site-header',
                'h1',
                '.dk-lead',
                '.site-hero-text > :last-child',
                '.site-hero-panel',
            ]
                .map((selector) => {
                    const box = document.querySelector(selector)?.getBoundingClientRect();
                    return `${selector} ${String(box?.top)} to ${String(box?.bottom)}`;
                })
                .join(', ')
        );
        expect(bottom, ends).toBeLessThan(844);
        await expect(page.locator('.site-hero-field').first()).toBeHidden();
        // Wider than a phone there is room for the field.
        await page.setViewportSize({ width: 820, height: 1180 });
        await expect(page.locator('.site-hero-field').first()).toBeVisible();
    });

    test("gives each page a tile with a preview and a short line, the whole tile its link named by the page's name first", async ({
        page,
    }) => {
        await page.goto(BASE);
        const cards = landingTiles(page);
        const pages = ROUTES.filter(({ nav }) => nav !== null);
        await expect(cards).toHaveCount(pages.length);
        for (const [index, { title, path, description }] of pages.entries()) {
            // A tile is named by its page's own title, its full name, where the site's navigation
            // keeps a short label.
            const name = title.split(' · ')[0] ?? '';
            const card = cards.nth(index);
            const link = card.getByRole('link');
            await expect(link).toHaveCount(1);
            await expect(link).toHaveAttribute('href', path);
            await expect(link).toHaveClass(/\bdk-row\b/);
            await expect(link).toHaveAccessibleName(new RegExp(`^${escaped(name)}\\s*,`));
            await expect(card.locator('.dk-row-title')).toHaveText(name);
            await expect(card).not.toContainText(description);
            await expect(card.locator('.site-page-preview')).toHaveAttribute('aria-hidden', 'true');
            await expect(card.locator('.site-page-preview')).toHaveClass(/\bdk-row-picture\b/);
            await expect(card.locator('.site-page-preview')).toBeVisible();
            // The drawing shows no words, so the tile shows none but those its name holds.
            await expect(card.locator('.site-page-preview')).toHaveText('');
        }
    });

    test("stands the tiles in full rows on a laptop's screen, and in one column on a phone", async ({
        page,
    }) => {
        await page.goto(BASE);
        const cards = landingTiles(page);
        for (const [width, many] of [
            [1280, true],
            [375, false],
        ] as const) {
            await page.setViewportSize({ width, height: 900 });
            const lefts = new Set(
                await cards.evaluateAll((all) =>
                    all.map((card) => Math.round(card.getBoundingClientRect().left))
                )
            );
            // On a laptop's screen they stand in full rows of more than one, none left alone
            // under the rest.
            if (many) {
                expect(lefts.size, String(width)).toBeGreaterThan(1);
                expect((await cards.count()) % lefts.size, String(width)).toBe(0);
            } else expect(lefts.size, String(width)).toBe(1);
        }
        // On a wide screen, tiles on one line start their previews and titles level.
        await page.setViewportSize({ width: 1280, height: 900 });
        const lines = await cards.evaluateAll((all) => {
            const box = (card: Element, selector: string) => {
                const found = card.querySelector(selector);
                if (found === null) throw new Error(`a tile holds no ${selector}`);
                return found.getBoundingClientRect();
            };
            const byLine = new Map<number, Set<string>>();
            for (const card of all) {
                const line = Math.round(card.getBoundingClientRect().top);
                const starts = byLine.get(line) ?? new Set();
                starts.add(
                    `${String(Math.round(box(card, '.dk-row-picture').top))} ${String(Math.round(box(card, '.dk-row-title').top))}`
                );
                byLine.set(line, starts);
            }
            return [...byLine.values()].map((starts) => ({ starts: starts.size }));
        });
        for (const { starts } of lines) expect(starts).toBe(1);
    });

    test('lists the pages beside the pieces under the tiles, each a row with a short line and no drawing', async ({
        page,
    }) => {
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(BASE);
            const at = String(width);
            const section = page.locator('section:has(> #in-the-kit)');
            const rows = section.locator('.site-pages ~ ul.dk-rows > li');
            await expect(rows, at).toHaveCount(3);
            for (const [index, file] of [
                'behavior/index.html',
                'together/index.html',
                'own-palette/index.html',
            ].entries()) {
                const route = ROUTES.find((each) => each.file === file);
                if (route === undefined || !('row' in route)) throw new Error(`no row for ${file}`);
                const name = route.title.split(' · ')[0] ?? '';
                const row = rows.nth(index);
                const link = row.getByRole('link');
                await expect(link, at).toHaveCount(1);
                await expect(link, at).toHaveAttribute('href', route.path);
                await expect(link, at).toHaveClass(/\bdk-row\b/);
                await expect(link, at).toHaveAccessibleName(new RegExp(`^${escaped(name)}\\s*,`));
                await expect(row.locator('.dk-row-title'), at).toHaveText(name);
                await expect(row.locator('.dk-row-detail'), at).toHaveText(route.row);
                expect(route.row.trim(), file).not.toBe('');
                await expect(row.locator('.dk-row-picture'), at).toHaveCount(0);
            }
            // The rows stand under the tiles, below the six pages of pieces.
            const [tiles, list] = await Promise.all(
                [section.locator('.site-pages'), section.locator('.site-pages ~ ul.dk-rows')].map(
                    (each) => each.boundingBox()
                )
            );
            expect(tiles && list && list.y >= tiles.y + tiles.height, at).toBe(true);
        }
    });

    test('reaches every page of the kit from its tiles or the rows under them', async ({
        page,
    }) => {
        await page.goto(BASE);
        const section = page.locator('section:has(> #in-the-kit)');
        const reached = await section
            .locator(':is(.site-pages, .site-pages ~ ul.dk-rows) > li > a')
            .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
        // The landing page is where a reader stands, the explainer is the hero's own action, as it
        // is the footer's on every page, the privacy page and the releases are the footer's
        // alone, and nothing leads to the page for an address the site does not have.
        const pages = ROUTES.filter(
            ({ path }) => ![BASE, ABOUT, PRIVACY, RELEASES, NOT_FOUND].includes(path)
        ).map(({ path }) => path);
        expect(reached).toEqual(pages);
    });

    test('makes the whole picture beside the heading one link to the controls, its controls still inert', async ({
        page,
    }) => {
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(BASE);
            const at = String(width);
            const demo = page.getByRole('figure', { name: /in the light and dark themes/ });
            const link = demo.getByRole('link');
            await expect(link, at).toHaveCount(1);
            await expect(link, at).toHaveAttribute('href', `${BASE}controls/`);
            await expect(demo.locator('.site-hero-panels'), at).toHaveAttribute('inert', '');
            // A tap anywhere on the picture, on a drawn button too, lands on the link.
            await demo.scrollIntoViewIfNeeded();
            const panels = await demo.locator('.site-hero-panels').boundingBox();
            const button = await demo.locator('.site-hero-panels button').first().boundingBox();
            if (!panels || !button) throw new Error(`${at}: no picture`);
            for (const [x, y] of [
                [panels.x + panels.width / 2, panels.y + panels.height / 2],
                [panels.x + 4, panels.y + 4],
                [button.x + button.width / 2, button.y + button.height / 2],
            ] as const) {
                expect(
                    await page.evaluate(
                        ([px, py]) =>
                            document.elementFromPoint(px, py)?.closest('a')?.getAttribute('href') ??
                            null,
                        [x, y] as const
                    ),
                    `${at} at ${String(x)}, ${String(y)}`
                ).toBe(`${BASE}controls/`);
            }
            // A tap just past each of the picture's rounded corners, inside its square box,
            // follows nothing. The picture is wholly in view, and each point lands on the figure,
            // something in it or its parent, so a point off screen cannot pass for one that misses.
            const past = await demo.evaluate((figure) => {
                const box = figure.getBoundingClientRect();
                const inView =
                    box.left >= 0 &&
                    box.top >= 0 &&
                    box.right <= innerWidth &&
                    box.bottom <= innerHeight;
                return {
                    inView,
                    corners: [
                        [box.left + 1, box.top + 1],
                        [box.right - 2, box.top + 1],
                        [box.left + 1, box.bottom - 2],
                        [box.right - 2, box.bottom - 2],
                    ].map(([x = 0, y = 0]) => {
                        const hit = document.elementFromPoint(x, y);
                        if (!hit) return 'nothing';
                        if (!figure.contains(hit) && hit !== figure.parentElement) {
                            return 'outside the figure';
                        }
                        return hit.closest('a')?.getAttribute('href') ?? null;
                    }),
                };
            });
            expect(past, at).toEqual({ inView: true, corners: [null, null, null, null] });
        }
        // The keyboard reaches the link after the hero's own actions and before the install
        // command, and the kit draws its ring around the whole figure, on the panels' corners,
        // in place of the link's own.
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto(BASE);
        const demo = page.getByRole('figure', { name: /in the light and dark themes/ });
        await page.getByRole('main').getByRole('link', { name: 'How design-kit works' }).focus();
        await page.keyboard.press('Tab');
        await expect(demo.getByRole('link')).toBeFocused();
        const ring = await demo.getByRole('link').evaluate((link) => {
            const after = getComputedStyle(link, '::after');
            const figure = link.closest('figure');
            const panels = figure?.querySelector('.site-hero-panels');
            if (!figure || !panels) throw new Error('expected the link in the figure');
            const drawn = getComputedStyle(figure);
            const box = figure.getBoundingClientRect();
            return {
                style: drawn.outlineStyle,
                width: parseFloat(drawn.outlineWidth),
                corners: drawn.borderTopLeftRadius === getComputedStyle(panels).borderTopLeftRadius,
                own: getComputedStyle(link).outlineStyle,
                position: after.position,
                around:
                    parseFloat(after.width) >= box.width - 1 &&
                    parseFloat(after.height) >= box.height - 1,
            };
        });
        expect(ring).toEqual({
            style: 'solid',
            width: expect.any(Number),
            corners: true,
            own: 'none',
            position: 'absolute',
            around: true,
        });
        expect(ring.width).toBeGreaterThan(0);
        await page.keyboard.press('Tab');
        await expect(page.getByRole('region', { name: 'The install command' })).toBeFocused();
        // A tap on a drawn button opens the controls.
        const button = await demo.locator('.site-hero-panels button').first().boundingBox();
        if (!button) throw new Error('no button in the picture');
        await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
        await expect(page).toHaveURL(`${BASE}controls/`);
    });

    test("draws the Page chrome tile's preview as a page framed by a bar at its top and at its foot, the accent in the top bar", async ({
        page,
    }) => {
        await page.goto(BASE);
        const preview = landingTiles(page)
            .filter({ has: page.locator(`a[href="${BASE}page-chrome/"]`) })
            .locator('.site-page-preview');
        const drawn = await preview.evaluate((picture) => {
            const probe = document.createElement('span');
            probe.style.background = 'var(--dk-accent)';
            picture.append(probe);
            const accent = getComputedStyle(probe).backgroundColor;
            probe.remove();
            const frame = picture.firstElementChild;
            const top = frame?.firstElementChild;
            const foot = frame?.lastElementChild;
            if (!frame || !top || !foot || top === foot) return undefined;
            const [box, upper, lower] = [frame, top, foot].map((each) =>
                each.getBoundingClientRect()
            );
            if (!box || !upper || !lower) return undefined;
            return {
                bars: frame.childElementCount,
                topAtTop: upper.top - box.top <= 3,
                footAtFoot: box.bottom - lower.bottom <= 3,
                across: upper.width >= box.width - 6 && lower.width >= box.width - 6,
                blank: lower.top - upper.bottom,
                accented: [...top.querySelectorAll('*')].some(
                    (inside) => getComputedStyle(inside).backgroundColor === accent
                ),
            };
        });
        expect(drawn).toEqual({
            bars: 2,
            topAtTop: true,
            footAtFoot: true,
            across: true,
            blank: expect.any(Number),
            accented: true,
        });
        // The middle is a blank page between the bars.
        expect(drawn?.blank ?? 0).toBeGreaterThan(16);
    });

    test("puts the footer's links, its line on what is counted and the build line in that order, each under the one before it", async ({
        page,
    }) => {
        for (const width of [1280, 390, 320]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/');
            const footer = page.locator('body > .dk-footer');
            const lines = footer.locator('> p');
            await expect(lines).toHaveCount(3);
            const line = lines.nth(2);
            await expect(line).toHaveClass('dk-footer-aside');
            await expect(line.getByRole('link')).toHaveAttribute(
                'href',
                `${SOURCE}/releases/tag/design-kit-v${PINNED}`
            );
            const [links, notice, build] = await Promise.all(
                [0, 1, 2].map((index) => lines.nth(index).boundingBox())
            );
            if (!links || !notice || !build) throw new Error('expected the footer to be drawn');
            for (const [above, below] of [
                [links, notice],
                [notice, build],
            ] as const) {
                expect(below.y).toBeGreaterThanOrEqual(above.y + above.height);
                expect(Math.round(below.x)).toBe(Math.round(above.x));
            }
        }
    });

    test('fits the build line on one line on a 390 wide phone at the usual text size', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        await page.goto('/');
        // Each line the text sets on starts a new row of boxes, so the rows' bottoms count its lines.
        const rows = await page
            .locator('body > .dk-footer > p.dk-footer-aside')
            .evaluate((line) => {
                const range = document.createRange();
                range.selectNodeContents(line);
                return new Set([...range.getClientRects()].map(({ bottom }) => Math.round(bottom)))
                    .size;
            });
        expect(rows).toBe(1);
    });

    test("keeps each dot in the footer's links with the link before it, so no wrapped line starts with one", async ({
        page,
    }) => {
        await page.goto('/');
        // Every phone width from the narrowest up, since where the row wraps moves with the width.
        for (let width = 320; width <= 480; width += 2) {
            await page.setViewportSize({ width, height: 900 });
            const starting = await page.evaluate(() => {
                const row = document.querySelector('body > .dk-footer > p');
                if (row === null) throw new Error('expected the footer to be drawn');
                const start = row.getBoundingClientRect().left;
                return [...row.querySelectorAll('[aria-hidden="true"]')].filter((dot) => {
                    const text = dot.firstChild;
                    if (!(text instanceof Text)) throw new Error('expected a dot drawn as text');
                    const at = text.data.indexOf('·');
                    const range = document.createRange();
                    range.setStart(text, at);
                    range.setEnd(text, at + 1);
                    return range.getBoundingClientRect().left - start < 1;
                }).length;
            });
            expect(starting, `${String(width)} wide`).toBe(0);
        }
    });
});

/**
 * Whether the kit keeps each block out of sight, drawn a pixel or less in each direction, as it
 * keeps a link back to the contents while the list stays in sight beside the column.
 */
const outOfSight = (blocks: readonly Element[]) =>
    blocks.map((block) => {
        const { width, height } = block.getBoundingClientRect();
        return Math.max(width, height) <= 1;
    });

test("spaces every block of a page by the kit, none of the site's own rules taking its step away", async ({
    page,
}) => {
    for (const path of PAGES) {
        await page.goto(path);
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            // Each block with a block in sight anywhere before it, as the kit steps them, in the
            // page or a section, but the list of sections, which sits in the gutter on a wide
            // screen, and a link back to it, which the kit keeps out of sight there.
            const backs = await page.locator('main .dk-contents-back').evaluateAll(outOfSight);
            const flat = await page.evaluate((unseen) => {
                const away = new Set(
                    [...document.querySelectorAll('main .dk-contents-back')].filter(
                        (_back, at) => unseen[at]
                    )
                );
                const shown = (block: Element) =>
                    !block.matches('.dk-visually-hidden, [hidden]') && !away.has(block);
                return [...document.querySelectorAll('.dk-page > *, .dk-page > section > *')]
                    .filter((block) => {
                        const siblings = [...(block.parentElement?.children ?? [])];
                        return (
                            shown(block) &&
                            !block.matches('.dk-page > .dk-contents') &&
                            siblings.slice(0, siblings.indexOf(block)).some(shown)
                        );
                    })
                    .filter((block) => parseFloat(getComputedStyle(block).marginTop) === 0)
                    .map(
                        (block) =>
                            `${block.tagName.toLowerCase()}.${[...block.classList].join('.')}`
                    );
            }, backs);
            expect(flat, `${path} at ${String(width)}`).toEqual([]);
        }
    }
});

test.describe('the words each page opens with', () => {
    test('holds every lead to the measure at any width, between a phone and a wide screen too', async ({
        page,
    }) => {
        for (const path of PAGES) {
            await page.goto(path);
            for (const width of [...WIDTHS, 900, 1000]) {
                await page.setViewportSize({ width, height: 900 });
                const leads = await page.locator('.dk-lead').evaluateAll((all) => {
                    const probe = document.body.appendChild(document.createElement('div'));
                    probe.style.width = 'var(--dk-measure)';
                    const measure = probe.getBoundingClientRect().width;
                    probe.remove();
                    return all.map((lead) => ({
                        width: lead.getBoundingClientRect().width,
                        measure,
                    }));
                });
                for (const { width: wide, measure } of leads)
                    expect(wide, `${path} at ${String(width)}`).toBeLessThanOrEqual(measure + 0.5);
            }
        }
    });

    /** Every page with a landing card, each of which lists its sections. */
    const CARDED = ROUTES.filter(({ nav }) => nav !== null);
    /**
     * The pages that open the same way: every page with a landing card, the pieces together, the
     * behavior page and the own palette page.
     */
    const OPENED = [
        ...CARDED.map(({ path }) => path),
        TOGETHER,
        ...ROUTES.filter(({ file }) =>
            ['behavior/index.html', 'own-palette/index.html'].includes(file)
        ).map(({ path }) => path),
    ];

    test('says how to see the other theme, in the reading disclosure on each page of states and after the lead on each other page that needs it', async ({
        page,
    }) => {
        // Every page but the tokens page, whose colors show both themes whatever the page's theme.
        for (const path of OPENED.filter((each) => each !== '/tokens/')) {
            await page.goto(path);
            // On a page of states the instruction is one of how to read it, in its disclosure, and
            // on each other page it is in the paragraphs that follow the lead.
            const opening = await page
                .locator('main > p:not(.dk-lead), main > details.site-reading > p')
                .evaluateAll((paragraphs) =>
                    paragraphs
                        // A note for a visitor without script may follow the intro, as on the
                        // behavior page.
                        .filter(
                            (paragraph) =>
                                paragraph.parentElement?.matches('details') === true ||
                                paragraph.nextElementSibling?.matches('nav, p, section, noscript')
                        )
                        .map((paragraph) => paragraph.textContent)
                        .join(' ')
                );
            // Theme names the switch in the header's one button, so the words hold at any width
            // and text size.
            expect(opening.replaceAll(/\s+/g, ' '), path).toContain(
                'To see the other theme live, choose it from Theme at the top of the page.'
            );
        }
        // The tokens page says where the theme is chosen in its section on the theme, in words that
        // hold for both forms of the switch too.
        await page.goto('/tokens/');
        const theme = await page
            .locator('main > section:has(> h2#theme) > p')
            .first()
            .evaluate((paragraph) => paragraph.textContent.replaceAll(/\s+/g, ' '));
        expect(theme).toContain(
            'With scripts on, you choose Light, Dark or System from Theme at the top of the page.'
        );
    });

    test('gives each landing card its own line, and keeps each search description whole', async ({
        page,
    }) => {
        await page.goto(BASE);
        const lines = await landingTiles(page).locator('.dk-row-detail').allTextContents();
        expect(lines).toEqual(CARDED.map((route) => ('card' in route ? route.card : '')));
        for (const [index, { path }] of CARDED.entries()) expect(lines[index], path).not.toBe('');
        for (const { description, path } of CARDED) {
            await page.goto(path);
            await expect(page.locator('meta[name="description"]'), path).toHaveAttribute(
                'content',
                description
            );
        }
    });
});

test.describe('the links to each state of a section', () => {
    const STATES = ROUTES.filter(({ nav, file }) => nav !== null && file !== 'tokens/index.html');
    for (const { path } of STATES) {
        test(`${path} lists each state of a section after its lead, and none for a section of one`, async ({
            page,
        }) => {
            await page.goto(path);
            const sections = await page
                .locator('main section:has(> .site-states)')
                .evaluateAll((all) =>
                    all.map((section) => {
                        const heading = section.querySelector(':scope > h2')?.textContent ?? '';
                        const states = [
                            ...section.querySelectorAll(':scope > .site-states h3.site-state-name'),
                        ]
                            .filter((name) => name.closest('[inert]') === null)
                            .map((name) => ({
                                name: name.textContent,
                                href: `#${name.closest('.site-state')?.id ?? ''}`,
                            }));
                        const listed = [
                            ...section.querySelectorAll(
                                ':scope > .site-lead + div.dk-contents > ul.site-state-links > li > a'
                            ),
                        ].map((link) => ({
                            name: link.textContent,
                            href: link.getAttribute('href'),
                        }));
                        return {
                            heading,
                            states: states.length > 1 ? states : [],
                            listed,
                            lists: section.querySelectorAll('.site-state-links').length,
                            label:
                                section
                                    .querySelector('.site-state-links')
                                    ?.getAttribute('aria-label') ?? null,
                        };
                    })
                );
            expect(sections.length, path).toBeGreaterThan(0);
            for (const { heading, states, listed, lists, label } of sections) {
                expect(listed, `${path} ${heading}`).toEqual(states);
                expect(lists, `${path} ${heading}`).toBe(states.length > 1 ? 1 : 0);
                expect(label, `${path} ${heading}`).toBe(
                    states.length > 1 ? `States of ${heading}` : null
                );
            }
        });
    }

    test("insets each link as the page's list of contents does, at the text size as it is and at twice it", async ({
        page,
    }) => {
        /** The room each link that matches keeps at its start and end, each pair once. */
        const insets = (selector: string) =>
            page.locator(selector).evaluateAll((links) => [
                ...new Set(
                    links.map((link) => {
                        const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(link);
                        return `${paddingInlineStart} ${paddingInlineEnd}`;
                    })
                ),
            ]);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(`${BASE}controls/`);
        for (const scale of [1, 2]) {
            await textSize(page, scale);
            const contents = await insets('main > nav.dk-contents .dk-contents-list > ul > li > a');
            expect(contents, `the list of contents at ${String(scale)}`).toHaveLength(1);
            expect(await insets('main section .site-state-links a'), String(scale)).toEqual(
                contents
            );
        }
    });

    for (const width of [390, 1280]) {
        test(`brings each Buttons state's card to the top when the keyboard follows its link, at ${width} wide`, async ({
            page,
        }) => {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(`${BASE}controls/`);
            const links = page.locator('#buttons ~ .dk-contents > .site-state-links a');
            for (const link of await links.all()) {
                const target = (await link.getAttribute('href')) ?? '';
                await link.focus();
                await page.keyboard.press('Enter');
                await expect(page).toHaveURL(new RegExp(`${target}$`));
                // The card's top edge shows, a step below the window's top, wherever its name sits.
                const { top, step } = await page.locator(target).evaluate((card) => ({
                    top: card.getBoundingClientRect().top,
                    step: parseFloat(getComputedStyle(card).scrollMarginTop),
                }));
                expect(step, target).toBeGreaterThan(0);
                expect(top, target).toBeGreaterThanOrEqual(0);
                expect(top, target).toBeLessThanOrEqual(step + 1);
            }
        });
    }
});

test.describe('the built sheet', () => {
    test('keeps each light-dark() as written, so a copy in the other scheme draws its own colors', async ({
        page,
    }) => {
        await page.goto(BASE);
        // Read from outside the page, whose policy lets it fetch nothing.
        const href = await page.locator('link[rel="stylesheet"]').first().getAttribute('href');
        const sheet = await (await page.request.get(new URL(href ?? '', page.url()).href)).text();
        expect(sheet).toContain('light-dark(');
        expect(sheet).not.toContain('--lightningcss-light');
    });
});

test.describe("the files a crawler reads at the site's root", () => {
    /**
     * Each page in the routes at its address on the deployed site, written out here, but for the
     * page served for an address the site does not have.
     */
    const DEPLOYED = ROUTES.filter(({ path }) => path !== NOT_FOUND).map(
        ({ path }) => `https://design-kit.dev${path}`
    );

    test('the sitemap lists each route at its design-kit.dev address, leaves out the page for an address the site does not have, and lists nothing else', async ({
        request,
    }) => {
        const response = await request.get('/sitemap.xml');
        expect(response.status()).toBe(200);
        expect(response.headers()['content-type']).toMatch(/xml/);
        const xml = await response.text();
        const listed = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1] ?? '');
        expect(xml.match(/<url>/g) ?? []).toHaveLength(listed.length);
        expect(xml).not.toContain('404');
        // Every other route once, and no address the routes do not hold.
        expect(listed.toSorted()).toEqual(DEPLOYED.toSorted());
    });

    test('robots.txt lets every crawler read every page and names the sitemap', async ({
        request,
    }) => {
        const response = await request.get('/robots.txt');
        expect(response.status()).toBe(200);
        expect(await response.text()).toBe(
            'User-agent: *\nAllow: /\n\nSitemap: https://design-kit.dev/sitemap.xml\n'
        );
    });
});

/** The sheets of the version the site pins, joined as the site's build joins them. */
const RELEASED_SHEETS = ['tokens.css', 'base.css', 'components.css']
    .map((name) =>
        readFileSync(createRequire(import.meta.url).resolve(`design-kit-release/${name}`), 'utf8')
    )
    .join('\n');

/** The tokens of the version the site pins, as the tokens page reads them. */
const RELEASED = declaredIn(RELEASED_SHEETS);

/** The tokens the own palette page draws with, its own sheet's over the version's. */
const OWN_DECLARED = new Map([
    ...RELEASED,
    ...declaredIn(readFileSync(new URL('../src/own-palette.css', import.meta.url), 'utf8')),
]);

/**
 * Checks a contrast grid against the tokens given, as a reader meets it: a native table with its
 * corner naming the grounds, each drawn color a column and each ground a row by its full name,
 * which may break after its prefix, what each color needs in the first row, and in each cell the
 * figure for that pairing rounded down, at or above what its color needs, or a dash a screen reader
 * hears as no pairing. The colors and the grounds run from the least to spare to the most.
 */
const expectGrid = async (
    page: Page,
    name: string,
    declared: ReadonlyMap<string, string>,
    theme: Theme
) => {
    const read = await page.getByRole('table', { name, exact: true }).evaluate((table) => {
        const text = (cell: Element | null | undefined) => cell?.textContent.trim() ?? '';
        const header = (cell: Element | null | undefined) => ({
            name: text(cell),
            scope: cell?.getAttribute('scope') ?? '',
            breaks: cell?.querySelector(':scope > code > wbr') !== null,
        });
        const [corner, ...columns] = [...table.querySelectorAll('thead th')];
        const [needs, ...rows] = [...table.querySelectorAll('tbody tr')];
        return {
            role: table.getAttribute('role'),
            corner: { name: text(corner), scope: corner?.getAttribute('scope') ?? '' },
            columns: columns.map(header),
            needs: {
                name: text(needs?.querySelector('th')),
                scope: needs?.querySelector('th')?.getAttribute('scope') ?? '',
                cells: [...(needs?.querySelectorAll('td') ?? [])].map(text),
            },
            rows: rows.map((row) => ({
                ...header(row.querySelector('th')),
                cells: [...row.querySelectorAll('td')].map((cell) => {
                    const dash = cell.querySelector('[aria-hidden="true"]');
                    return dash === null
                        ? { figure: text(cell) }
                        : {
                              dash: text(dash),
                              said: text(cell.querySelector('.dk-visually-hidden')),
                              rest: [...cell.childNodes].length,
                          };
                }),
            })),
        };
    });
    // The pairings the page measures, picked by the page's own rule for a color role.
    const roles = new Set(rolesIn(declared).map(({ role }) => role));
    const pairs = PAIRS.filter(([front, back]) => roles.has(front) && roles.has(back));
    const figureOf = (front: string, back: string, each: Theme) =>
        Math.floor(contrast(colorOf(declared, front, each), colorOf(declared, back, each)) * 100) /
        100;
    const margin = (front: string, back: string, needs: number) =>
        Math.min(...THEMES.map((each) => figureOf(front, back, each))) / needs;
    const fronts = new Set(pairs.map(([front]) => front));
    const backs = new Set(pairs.map(([, back]) => back));
    const at = name;
    expect(read.role, at).toBeNull();
    expect(read.corner, at).toEqual({ name: 'Ground', scope: 'col' });
    expect(
        read.columns.map((column) => column.name),
        at
    ).toEqual(expect.arrayContaining([...fronts].map((front) => `--dk-${front}`)));
    expect(read.columns.length, at).toBe(fronts.size);
    expect(
        read.columns.filter(({ scope, breaks }) => scope !== 'col' || !breaks),
        at
    ).toEqual([]);
    expect({ name: read.needs.name, scope: read.needs.scope }, at).toEqual({
        name: 'Needs',
        scope: 'row',
    });
    expect(read.rows.length, at).toBe(backs.size);
    expect(
        read.rows.filter(
            ({ name: ground, scope, breaks }) =>
                scope !== 'row' || !breaks || !backs.has(ground.replace(/^--dk-/, ''))
        ),
        at
    ).toEqual([]);
    const columns = read.columns.map((column) => column.name.replace(/^--dk-/, ''));
    const wrong = read.rows.flatMap((row) => {
        const back = row.name.replace(/^--dk-/, '');
        return row.cells.flatMap((cell, index) => {
            const front = columns[index] ?? '';
            const pair = pairs.find(([one, other]) => one === front && other === back);
            const where = `--dk-${front} on ${row.name}`;
            if (!pair) {
                return 'figure' in cell ||
                    cell.dash !== '–' ||
                    cell.said !== 'Not a pairing' ||
                    cell.rest !== 2
                    ? [`${where}: ${JSON.stringify(cell)}, not a dash`]
                    : [];
            }
            const shown = figureOf(front, back, theme);
            if (!('figure' in cell) || cell.figure !== shown.toFixed(2)) {
                return [`${where}: ${JSON.stringify(cell)}, not ${shown.toFixed(2)}`];
            }
            const needs = read.needs.cells[index] ?? '';
            return needs === pair[2].toFixed(2) && shown >= pair[2]
                ? []
                : [`${where}: ${cell.figure} against ${needs}`];
        });
    });
    expect(wrong, at).toEqual([]);
    // Every pairing is in the grid once, so none is left out.
    expect(
        read.rows.flatMap((row) => row.cells).filter((cell) => 'figure' in cell).length,
        at
    ).toBe(pairs.length);
    // Each color's tightest pairing, and each ground's, in the order the grid gives them.
    const tightest = (of: (pair: (typeof pairs)[number]) => boolean) =>
        Math.min(...pairs.filter(of).map(([front, back, needs]) => margin(front, back, needs)));
    const across = columns.map((front) => tightest(([one]) => one === front));
    const down = read.rows.map((row) => tightest(([, back]) => `--dk-${back}` === row.name));
    expect(across, at).toEqual([...across].sort((a, b) => a - b));
    expect(down, at).toEqual([...down].sort((a, b) => a - b));
};

test.describe('the tokens page', () => {
    test('draws each color role as a card, its light and dark swatches in the values it prints, in forced colors too', async ({
        page,
    }) => {
        for (const [colorScheme, forced] of [
            ['light', false],
            ['dark', false],
            ['light', true],
            ['dark', true],
        ] as const) {
            await page.emulateMedia({ colorScheme, forcedColors: 'none' });
            if (forced) await forceColors(page);
            const at = `${colorScheme}${forced ? ', forced colors' : ''}`;
            await page.goto('/tokens/');
            const cards = await page.locator('.site-roles > li').evaluateAll((all) => {
                const hex = (rgb: string) =>
                    `#${(rgb.match(/\d+/g) ?? [])
                        .slice(0, 3)
                        .map((channel) => Number(channel).toString(16).padStart(2, '0'))
                        .join('')}`;
                return all.map((card) => {
                    const name = card.querySelector('code')?.textContent ?? '';
                    const drawn = ['light', 'dark'].map((theme) => {
                        const swatch = card.querySelector(`.site-swatch.site-${theme}`);
                        return swatch ? hex(getComputedStyle(swatch).backgroundColor) : 'none';
                    });
                    const printed = ['light', 'dark'].map(
                        (theme) =>
                            card
                                .querySelector(`.site-role-${theme} code`)
                                ?.textContent.toLowerCase() ?? 'none'
                    );
                    // The light swatch is on the left and the dark on the right.
                    const [left = 0, right = 0] = ['light', 'dark'].map(
                        (theme) =>
                            card
                                .querySelector(`.site-swatch.site-${theme}`)
                                ?.getBoundingClientRect().left ?? 0
                    );
                    return { name, drawn, printed, ordered: left < right };
                });
            });
            expect(cards.length, at).toBeGreaterThan(10);
            expect(
                cards.filter(
                    ({ drawn, printed, ordered }) =>
                        !ordered || drawn[0] !== printed[0] || drawn[1] !== printed[1]
                ),
                at
            ).toEqual([]);
            expect(cards.every(({ name }) => name.startsWith('--dk-'))).toBe(true);
        }
    });

    test('names each hex value by its theme, the dark value under the dark swatch, or on its side on a phone', async ({
        page,
    }) => {
        // On a phone the swatches run down the card's start, beside the words, so each value
        // stands on the side its swatch does rather than under it.
        for (const [width, scale, under] of [
            [1280, 1, true],
            [390, 1, false],
            [390, 2, false],
        ] as const) {
            await page.setViewportSize({ width, height: 900 });
            await textSize(page, scale);
            await page.goto('/tokens/');
            const wrong = await page.locator('.site-roles > li').evaluateAll(
                (cards, below) =>
                    cards.flatMap((card) => {
                        const name = card.querySelector('code')?.textContent ?? '';
                        // The light value and swatch on the left, the dark ones on the right.
                        const left = (selector: string) =>
                            card.querySelector(selector)?.getBoundingClientRect().left ?? 0;
                        const right = (selector: string) =>
                            card.querySelector(selector)?.getBoundingClientRect().right ?? 0;
                        const sided =
                            right('.site-role-light') <= left('.site-role-dark') + 0.5 &&
                            left('.site-role-light') < left('.site-role-dark') &&
                            left('.site-swatch.site-light') < left('.site-swatch.site-dark');
                        const label = (theme: string) => {
                            const value = card.querySelector<HTMLElement>(`.site-role-${theme}`);
                            const swatch = card.querySelector(`.site-swatch.site-${theme}`);
                            if (!value || !swatch) return 'missing';
                            const box = value.getBoundingClientRect();
                            const under = swatch.getBoundingClientRect();
                            // Named by a word that is drawn, not one only a screen reader hears.
                            const word = value.querySelector('.site-role-theme');
                            const named =
                                word?.textContent.trim() ===
                                    (theme === 'light' ? 'Light' : 'Dark') &&
                                word.getBoundingClientRect().width > 1;
                            const placed = below
                                ? box.left >= under.left - 1 && box.right <= under.right + 1
                                : sided;
                            if (named && placed) return '';
                            return `${theme}${named ? '' : ' unnamed'}${placed ? '' : ' misplaced'}`;
                        };
                        const found = ['light', 'dark'].map(label).filter(Boolean);
                        return found.length === 0 ? [] : [`${name}: ${found.join(', ')}`];
                    }),
                under
            );
            expect(wrong, `${String(width)} at ${String(scale)}`).toEqual([]);
        }
    });

    test('draws each step of the spacing scale to size beside its name and value', async ({
        page,
    }) => {
        await page.goto('/tokens/');
        const steps = await page.locator('.site-spaces > li').evaluateAll((all) =>
            all.map((step) => {
                const name = step.querySelector('code')?.textContent ?? '';
                const value = step.querySelector('.site-space-value')?.textContent ?? '';
                const drawn = step.querySelector('.site-space-drawn')?.getBoundingClientRect();
                const probe = document.createElement('div');
                probe.style.width = `var(${name})`;
                document.body.append(probe);
                const wanted = probe.getBoundingClientRect().width;
                probe.remove();
                return {
                    name,
                    value,
                    sized:
                        drawn !== undefined && wanted > 0 && Math.abs(drawn.width - wanted) < 0.5,
                };
            })
        );
        // Every step the pinned sheet declares, in order from the first, which the sheet is asked
        // for by probing each name until one draws nothing.
        const declared = await page.evaluate(() => {
            const names: string[] = [];
            // An inline block, so a name the sheet does not declare leaves it no width at all.
            const probe = document.createElement('span');
            probe.style.display = 'inline-block';
            document.body.append(probe);
            for (let step = 1; step < 100; step += 1) {
                probe.style.width = `var(--dk-space-${String(step)})`;
                if (probe.getBoundingClientRect().width === 0) break;
                names.push(`--dk-space-${String(step)}`);
            }
            probe.remove();
            return names;
        });
        expect(declared.length).toBeGreaterThanOrEqual(6);
        expect(steps.map(({ name }) => name)).toEqual(declared);
        expect(steps.filter(({ sized, value }) => !sized || !/rem$/.test(value))).toEqual([]);
    });

    test('draws each spacing step as a bar on a line of its own, its ends square, at every width and twice the text size', async ({
        page,
    }) => {
        for (const scale of [1, 2]) {
            await textSize(page, scale);
            for (const width of [340, 390, 768, 1280]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto('/tokens/');
                // Wider than a phone at this text size, each step sets its name, then its value, then
                // its bar, and on a phone its bar, then its name and value.
                const wide = width > 768 * scale;
                const steps = await page.locator('.site-spaces > li').evaluateAll(
                    (all, after) =>
                        all.map((step) => {
                            const bar = step.querySelector('.site-space-drawn');
                            const room = step.querySelector('.site-space-room');
                            const name = step.querySelector('code');
                            const value = step.querySelector('.site-space-value');
                            if (!bar || !room || !name || !value) return null;
                            const box = bar.getBoundingClientRect();
                            const words = name.getBoundingClientRect();
                            const figure = value.getBoundingClientRect();
                            const style = getComputedStyle(bar);
                            const gap = Number.parseFloat(getComputedStyle(step).columnGap);
                            return {
                                // Whether the line holds the longest bar's room and the name.
                                fits:
                                    room.getBoundingClientRect().width + gap + words.width <=
                                    step.getBoundingClientRect().width,
                                top: step.getBoundingClientRect().top,
                                bottom: step.getBoundingClientRect().bottom,
                                left: box.left,
                                height: box.height,
                                // Beside the name, on its line, rather than above or under it.
                                beside:
                                    (after
                                        ? box.left >= figure.right && words.right <= figure.left
                                        : box.right <= words.left) &&
                                    box.bottom > words.top &&
                                    box.top < words.bottom,
                                under:
                                    Math.abs(words.left - box.left) < 0.5 &&
                                    words.top >= box.bottom,
                                square: style.borderRadius === '0px',
                            };
                        }),
                    wide
                );
                const at = `${String(width)} at text ${String(scale)}`;
                expect(steps.length, at).toBeGreaterThanOrEqual(6);
                expect(steps.includes(null), at).toBe(false);
                const drawn = steps.flatMap((step) => (step === null ? [] : [step]));
                const [first] = drawn;
                // Where the longest bar and a name are wider than the line, each name wraps under
                // its bar, starting where the bar does. At twice the text size the narrowest phone
                // here is such a line, and every width at the usual size holds both.
                if (width === 340 && scale === 2)
                    expect(
                        drawn.filter(({ fits }) => fits),
                        at
                    ).toEqual([]);
                if (scale === 1)
                    expect(
                        drawn.filter(({ fits }) => !fits),
                        at
                    ).toEqual([]);
                // One step to a line, each bar starting where the first does and as thick.
                expect(
                    drawn.slice(1).filter((step, index) => step.top < (drawn[index]?.bottom ?? 0)),
                    at
                ).toEqual([]);
                expect(
                    drawn.filter(
                        (step) =>
                            Math.abs(step.left - (first?.left ?? 0)) > 0.5 ||
                            Math.abs(step.height - (first?.height ?? 0)) > 0.5 ||
                            (step.fits ? !step.beside : !step.under) ||
                            !step.square
                    ),
                    at
                ).toEqual([]);
            }
        }
    });

    test("gives each theme a grid of every pairing's figure, each at or above what its color needs", async ({
        page,
    }) => {
        await page.goto('/tokens/');
        for (const theme of THEMES) {
            await expectGrid(
                page,
                `Contrast in the ${theme} theme, each ratio to 1, the least to spare first`,
                RELEASED,
                theme
            );
        }
    });

    test(
        'pins the grounds on a phone while the figures scroll past them, on a solid ground',
        { tag: '@webkit' },
        async ({ page }) => {
            await page.setViewportSize({ width: 390, height: 900 });
            await page.goto('/tokens/');
            for (const theme of THEMES) {
                const table = page.getByRole('table', {
                    name: `Contrast in the ${theme} theme, each ratio to 1, the least to spare first`,
                    exact: true,
                });
                await expect(table, theme).toHaveClass(/\bdk-table-pinned\b/);
                const read = () =>
                    table.evaluate((element) => {
                        const frame = element.parentElement?.getBoundingClientRect();
                        if (!frame) throw new Error('no frame');
                        return [...element.querySelectorAll('tbody tr')].map((row) => {
                            const head = row.querySelector('th[scope="row"]');
                            const cells = [...row.querySelectorAll('td')].map((cell) =>
                                cell.getBoundingClientRect()
                            );
                            // A translucent ground would be written with its alpha, as rgba().
                            const solid = /^rgb\(/.test(
                                getComputedStyle(head ?? element).backgroundColor
                            );
                            return {
                                headLeft: Math.round(head?.getBoundingClientRect().left ?? -1),
                                frameLeft: Math.round(frame.left),
                                solid,
                                firstShown: (cells[0]?.right ?? Infinity) <= frame.right + 0.5,
                                lastShown: (cells.at(-1)?.right ?? Infinity) <= frame.right + 0.5,
                            };
                        });
                    });
                const before = await read();
                expect(before.length, theme).toBeGreaterThan(1);
                expect(
                    before.filter(({ solid, firstShown }) => !solid || !firstShown),
                    theme
                ).toEqual([]);
                // The frame keeps room at its start for the widest pinned cell, so what it scrolls
                // into view stops clear of the pinned column.
                const room = await table.evaluate((element) => {
                    const frame = element.parentElement;
                    if (!frame) throw new Error('no frame');
                    const widest = Math.max(
                        ...[...element.querySelectorAll('tr > th:first-child')].map(
                            (cell) => cell.getBoundingClientRect().width
                        )
                    );
                    return (
                        Number.parseFloat(getComputedStyle(frame).scrollPaddingInlineStart) - widest
                    );
                });
                expect(room, theme).toBeGreaterThanOrEqual(0);
                // The frame holds more than it shows, so it scrolls, and scrolled to its far end the
                // last figures show while each row's ground still starts at the frame's edge.
                const scrolled = await table.evaluate((element) => {
                    const frame = element.parentElement;
                    if (!frame) throw new Error('no frame');
                    const overflows = frame.scrollWidth > frame.clientWidth;
                    frame.scrollLeft = frame.scrollWidth;
                    return { overflows, moved: frame.scrollLeft > 0 };
                });
                expect(scrolled, theme).toEqual({ overflows: true, moved: true });
                expect(
                    (await read()).filter(
                        ({ headLeft, frameLeft, lastShown }) => headLeft !== frameLeft || !lastShown
                    ),
                    theme
                ).toEqual([]);
            }
        }
    );

    test('fits each contrast grid to the column at 1280, with no scroll', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/tokens/');
        const frames = await page
            .locator('.dk-table-scroll:has(> .site-contrast-table)')
            .evaluateAll((all) => all.map((frame) => frame.scrollWidth - frame.clientWidth));
        expect(frames).toEqual([0, 0]);
    });

    test("holds each contrast grid's row heads to one line past a phone, its rows even, and lets a phone's and paper's wrap", async ({
        page,
    }) => {
        for (const path of ['/tokens/', OWN_PALETTE]) {
            for (const [width, media] of [
                [390, 'screen'],
                [768, 'screen'],
                [1024, 'screen'],
                [1280, 'screen'],
                [1280, 'print'],
            ] as const) {
                const wide = width > 768 && media === 'screen';
                await page.emulateMedia({ media });
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                const grids = await page
                    .locator('.dk-table-scroll:has(> .site-contrast-table)')
                    .evaluateAll((all) =>
                        all.map((frame) => {
                            const heads = [...frame.querySelectorAll('tbody th[scope="row"] code')];
                            return {
                                pinned: getComputedStyle(frame)
                                    .getPropertyValue('--dk-table-pinned-size')
                                    .trim(),
                                wrap: [
                                    ...new Set(
                                        heads.map((code) => getComputedStyle(code).whiteSpace)
                                    ),
                                ],
                                breaks: [
                                    ...new Set(
                                        heads.map((code) => {
                                            const wbr = code.querySelector('wbr');
                                            return wbr ? getComputedStyle(wbr).display : 'none';
                                        })
                                    ),
                                ],
                                // The lines each row head runs to, by the tops of its words.
                                lines: Math.max(
                                    ...heads.map((code) => {
                                        const range = document.createRange();
                                        range.selectNodeContents(code);
                                        return new Set(
                                            [...range.getClientRects()].map((rect) =>
                                                Math.round(rect.top)
                                            )
                                        ).size;
                                    })
                                ),
                                // The height of each row a ground heads, past the row of what
                                // each color needs, whose head is a word.
                                heights: [
                                    ...new Set(
                                        heads.map((code) =>
                                            Math.round(
                                                code.closest('tr')?.getBoundingClientRect()
                                                    .height ?? 0
                                            )
                                        )
                                    ),
                                ],
                            };
                        })
                    );
                expect(grids, path).toHaveLength(2);
                for (const { pinned, wrap, breaks, lines, heights } of grids) {
                    const where = `${path} at ${String(width)} on ${media}`;
                    if (wide) {
                        expect(lines, where).toBe(1);
                        expect(heights, where).toHaveLength(1);
                    } else {
                        expect(pinned, where).toBe('7.5rem');
                        expect(wrap, where).toEqual(['normal']);
                        expect(breaks, where).not.toContain('none');
                    }
                }
            }
        }
    });

    test.describe(() => {
        // The spacing a reader may set is a sheet of their own, which the page's policy would
        // refuse, so the policy is set aside for this test alone, as a reader's extension is.
        test.use({ bypassCSP: true });

        test(
            "keeps room at each contrast grid's start for its widest pinned ground on a phone and past it, under the spacing a reader may set too",
            { tag: '@webkit' },
            async ({ page }) => {
                const cases = ['/tokens/', OWN_PALETTE].flatMap((path) =>
                    [false, true].flatMap((spaced) =>
                        [320, 390, 768, 769, 1024, 1279, 1280].map((width) => ({
                            path,
                            spaced,
                            width,
                        }))
                    )
                );
                for (const { path, spaced, width } of cases) {
                    await page.setViewportSize({ width, height: 900 });
                    await page.goto(path);
                    if (spaced)
                        await page.addStyleTag({
                            content:
                                '* { line-height: 1.5 !important; letter-spacing: 0.12em !important;' +
                                ' word-spacing: 0.16em !important; }',
                        });
                    await page.evaluate(() => document.fonts.ready);
                    const rooms = await page
                        .locator('.dk-table-scroll:has(> .site-contrast-table)')
                        .evaluateAll((all) =>
                            all.map(
                                (frame) =>
                                    Number.parseFloat(
                                        getComputedStyle(frame).scrollPaddingInlineStart
                                    ) -
                                    Math.max(
                                        ...[...frame.querySelectorAll('tr > th:first-child')].map(
                                            (cell) => cell.getBoundingClientRect().width
                                        )
                                    )
                            )
                        );
                    expect(rooms, path).toHaveLength(2);
                    for (const room of rooms)
                        expect(
                            room,
                            `${path} at ${String(width)}${spaced ? ', spaced' : ''}`
                        ).toBeGreaterThanOrEqual(0);
                }
            }
        );
    });

    test("keeps each contrast grid's focus ring in view and clear of its pinned grounds at 320, in forced colors too", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 800 });
        for (const forcedColors of ['none', 'active'] as const) {
            await page.emulateMedia({ forcedColors });
            await page.goto('/tokens/');
            const frames = page.locator('.dk-table-scroll:has(> .site-contrast-table)');
            await expect(frames).toHaveCount(2);
            for (const frame of await frames.all()) {
                await frame.focus();
                const ring = await frame.evaluate((element) => {
                    const style = getComputedStyle(element);
                    const width = Number.parseFloat(style.outlineWidth);
                    const offset = Number.parseFloat(style.outlineOffset);
                    const box = element.getBoundingClientRect();
                    const outer = {
                        left: box.left - offset - width,
                        right: box.right + offset + width,
                    };
                    // A point on the ring at each side, which nothing of the frame's may cover.
                    const middle = box.top + box.height / 2;
                    const covered = [outer.left + width / 2, outer.right - width / 2].some((x) => {
                        const hit = document.elementFromPoint(x, middle);
                        return hit !== null && element.contains(hit);
                    });
                    return {
                        visible:
                            element.matches(':focus-visible') &&
                            style.outlineStyle !== 'none' &&
                            width > 0,
                        outside: offset >= 0,
                        inView: outer.left >= 0 && outer.right <= window.innerWidth,
                        covered,
                    };
                });
                expect(ring, forcedColors).toEqual({
                    visible: true,
                    outside: true,
                    inView: true,
                    covered: false,
                });
            }
        }
    });

    test("ends its tables at the column's edge on a wide screen, the scale's values starting at one place", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/tokens/');
        const edges = await page
            .locator('main section')
            .evaluateAll((sections) =>
                sections.flatMap((section) =>
                    [...section.querySelectorAll(':scope > .dk-table-scroll')].map(
                        (frame) =>
                            Math.round(section.getBoundingClientRect().right) -
                            Math.round(frame.getBoundingClientRect().right)
                    )
                )
            );
        expect(edges.length).toBeGreaterThan(1);
        expect(edges.filter((gap) => gap !== 0)).toEqual([]);
        const starts = await page
            .locator('.site-scale-table tbody tr > td:first-of-type')
            .evaluateAll((cells) =>
                cells.map((cell) => Math.round(cell.getBoundingClientRect().left))
            );
        expect(starts.length).toBeGreaterThan(1);
        expect(new Set(starts).size).toBe(1);
    });

    test('names the section of sizes, type and motion for what it holds, in its heading, its list entry and its tests', async ({
        page,
    }) => {
        await page.goto('/tokens/');
        await expect(page.locator('h2#scale')).toHaveText('Sizes, type and motion');
        await expect(
            page
                .getByRole('navigation', { name: 'On this page' })
                .locator('.dk-contents-list > ul > li > a[href="#scale"]')
        ).toHaveText('Sizes, type and motion');
        await expect(
            page.locator('section:has(> #scale) > .site-held > summary .dk-visually-hidden')
        ).toHaveText('What the tests check for Sizes, type and motion');
        await expect(page.locator('h3#layers')).toHaveText('Shadows, stacking and grounds');
        await expect(
            page.getByRole('table', { name: 'Every shadow, stack and ground', exact: true })
        ).toHaveCount(1);
    });

    test('starts the value of each spacing step, type step and table row at one place on a wide screen, its drawing after it', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/tokens/');
        // Every disclosure of the section open, so the rows inside one are laid out too.
        await page
            .locator('section:has(> #scale) details')
            .evaluateAll((all) => all.forEach((each) => each.toggleAttribute('open', true)));
        const placed = await page.locator('section:has(> #scale)').evaluate((section) => {
            const left = (element: Element | null) =>
                element === null ? -1 : Math.round(element.getBoundingClientRect().left);
            const right = (element: Element | null) =>
                element === null ? -1 : Math.round(element.getBoundingClientRect().right);
            const steps = [...section.querySelectorAll('.site-spaces > li, .site-type > li')].map(
                (step) => {
                    const name = step.querySelector(':scope > code');
                    const value = step.querySelector('.site-space-value, .site-type-value');
                    const drawn = step.querySelector('.site-space-room, .site-type-room');
                    return {
                        name: name?.textContent ?? '',
                        nameAt: left(name),
                        valueAt: left(value),
                        // The drawing starts after the value, on its line.
                        after: right(value) <= left(drawn),
                    };
                }
            );
            const rows = [...section.querySelectorAll('.site-scale-table tbody tr')].map((row) => {
                const name = row.querySelector('th code');
                return {
                    name: name?.textContent ?? '',
                    nameAt: left(name),
                    valueAt: left(row.querySelector('td code')),
                    after: true,
                };
            });
            return [...steps, ...rows];
        });
        expect(placed.length).toBeGreaterThan(20);
        const [first] = placed;
        expect(
            placed.filter(
                ({ nameAt, valueAt, after }) =>
                    nameAt !== first?.nameAt || valueAt !== first.valueAt || !after
            )
        ).toEqual([]);
    });

    test('shows the sizes set directly in their table and those worked out in a closed disclosure under it, with every token in the sheet on the page once', async ({
        page,
    }) => {
        await page.goto('/tokens/');
        // A size set directly is written in plain lengths, times and keywords alone, one per
        // theme or setting, with no function, no other token and no part of the screen.
        const PLAIN = /^(?:-?[\d.]+(?:rem|em|px|ms|s)?|auto|or)$/;
        const plain = (value: string) => value.split(' ').every((word) => PLAIN.test(word));
        const rowsOf = (table: Locator) =>
            table.locator('tbody tr').evaluateAll((rows) =>
                rows.map((row) => ({
                    name: row.querySelector('th code')?.textContent ?? '',
                    value: row.querySelector('td code')?.textContent ?? '',
                }))
            );
        const set = await rowsOf(
            page.getByRole('table', { name: 'Every other size', exact: true })
        );
        expect(set.length).toBeGreaterThan(5);
        expect(set.filter(({ value }) => !plain(value))).toEqual([]);
        expect(set.map(({ name }) => name)).toEqual(
            expect.arrayContaining(['--dk-field-height', '--dk-target', '--dk-measure'])
        );
        const disclosure = page.locator('section:has(> #scale) details.site-worked');
        await expect(disclosure).toHaveCount(1);
        await expect(disclosure).not.toHaveAttribute('open');
        await expect(disclosure.locator(':scope > summary')).toHaveText(
            'Sizes worked out from other tokens or the screen'
        );
        // Right under the table of sizes set directly.
        expect(
            await disclosure.evaluate(
                (details) =>
                    details.previousElementSibling
                        ?.querySelector(':scope > table')
                        ?.getAttribute('aria-labelledby') ?? ''
            )
        ).toBe('sizes-title');
        const worked = await rowsOf(
            disclosure.getByRole('table', {
                name: 'Every size worked out from other tokens or the screen',
                exact: true,
                includeHidden: true,
            })
        );
        expect(worked.length).toBeGreaterThan(5);
        expect(worked.filter(({ value }) => plain(value))).toEqual([]);
        expect(worked.map(({ name }) => name)).toEqual(
            expect.arrayContaining(['--dk-space-4-held', '--dk-safe-top', '--dk-band-right'])
        );
        // Every token the version's tokens sheet declares is on the page, and once.
        const sheet = readFileSync(
            createRequire(import.meta.url).resolve('design-kit-release/tokens.css'),
            'utf8'
        );
        const inSheet = [...RELEASED.keys()].filter((name) => sheet.includes(`${name}:`)).sort();
        const shown = (
            await page
                .locator(
                    [
                        '.site-role-name',
                        '.site-spaces > li > code',
                        '.site-type > li > code',
                        '.site-scale-table th[scope="row"] code',
                    ].join(', ')
                )
                .allTextContents()
        ).sort();
        expect(inSheet.length).toBeGreaterThan(50);
        expect(shown).toEqual(inSheet);
    });

    test('prints each value of the scale on one tidy line, with no run of spaces and none just inside its parentheses', async ({
        page,
    }) => {
        await page.goto('/tokens/');
        const values = await page
            .locator(
                'section:has(> #scale) :is(.site-space-value, .site-type-value, .site-scale-table td code)'
            )
            .allTextContents();
        expect(values.length).toBeGreaterThan(20);
        expect(values.filter((value) => /\s{2}|\n|\(\s|\s\)/.test(value))).toEqual([]);
    });

    test('sets each color card with its swatches beside its words on a phone, and in full rows wide', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        await page.goto('/tokens/');
        const narrow = await page.locator('.site-roles > li').evaluateAll((cards) =>
            cards.map((card) => {
                const swatches = card.querySelector('.site-role-swatches')?.getBoundingClientRect();
                const name = card.querySelector('.site-role-name')?.getBoundingClientRect();
                const values = card.querySelector('.site-role-values')?.getBoundingClientRect();
                if (!swatches || !name || !values) return 'missing';
                return swatches.right <= name.left && swatches.bottom >= values.bottom - 0.5
                    ? ''
                    : (card.querySelector('code')?.textContent ?? '');
            })
        );
        expect(narrow.length).toBeGreaterThan(10);
        expect(narrow.filter(Boolean)).toEqual([]);
        await page.setViewportSize({ width: 1280, height: 900 });
        const rows = await page.locator('.site-roles > li').evaluateAll((cards) => {
            const tops = cards.map((card) => Math.round(card.getBoundingClientRect().top));
            return [...new Set(tops)].map((top) => tops.filter((each) => each === top).length);
        });
        // Four columns, set where four fit, which the roles fill row by row.
        const columns = await page
            .locator('.site-roles')
            .evaluate((list) => getComputedStyle(list).gridTemplateColumns.split(' ').length);
        expect(columns).toBe(4);
        expect(rows.length).toBeGreaterThan(1);
        expect(rows.filter((count) => count !== columns)).toEqual([]);
    });

    test("ends the section of sizes, type and motion with its tests' disclosure, then the link back to the contents", async ({
        page,
    }) => {
        await page.goto('/tokens/');
        const last = page.locator('section:has(> #scale) > :last-child');
        await expect(last).toHaveClass(/\bdk-contents-back\b/);
        expect(
            await last.evaluate((block) => block.previousElementSibling?.matches('.site-held'))
        ).toBe(true);
    });
});

test.describe('the page chrome page', () => {
    test('draws its strip pictures without the width a theme switch takes', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/page-chrome/');
        // Each pictured section as wide as what it holds, as a demo that names no width draws it,
        // but the room, which the next test holds to the width of the kit's theme switch.
        const fits = await page
            .locator('.site-copy .dk-strip-tools:not(:has(> .dk-strip-room))')
            .evaluateAll((sections) =>
                sections.map((section) => {
                    const gap = parseFloat(getComputedStyle(section).columnGap) || 0;
                    // Only what the browser lays out, since a switch carries a line for a visitor
                    // without script that a browser with script keeps out of the flow, each by its
                    // margin box, since a switch gives back the room it keeps for its ring.
                    const children = [...section.children]
                        .filter((child) => child.getClientRects().length > 0)
                        .map((child) => {
                            const style = getComputedStyle(child);
                            return (
                                child.getBoundingClientRect().width +
                                parseFloat(style.marginLeft) +
                                parseFloat(style.marginRight)
                            );
                        });
                    const content =
                        children.reduce((sum, width) => sum + width, 0) +
                        gap * Math.max(0, children.length - 1);
                    return Math.round(section.getBoundingClientRect().width - content);
                })
            );
        expect(fits.length).toBeGreaterThan(0);
        expect(fits.filter((extra) => extra !== 0)).toEqual([]);
    });

    test('draws a strip picture as wide as the page on a phone, its links on one row', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/page-chrome/');
        // Each picture of a strip at the width of the page, so it lays out as a demo's strip does
        // in any font.
        const off = await page
            .locator('.dk-strip')
            .evaluateAll((all) =>
                all.map((strip) =>
                    Math.round(
                        strip.getBoundingClientRect().width - document.documentElement.clientWidth
                    )
                )
            );
        expect(off.length).toBeGreaterThan(1);
        expect(off.filter((by) => by !== 0)).toEqual([]);
        const rows = await page
            .locator('.dk-strip-links')
            .evaluateAll((all) =>
                all.map(
                    (links) =>
                        new Set([...links.querySelectorAll('a')].map((link) => link.offsetTop)).size
                )
            );
        // Each picture of a strip, in both themes.
        expect(rows.length).toBeGreaterThan(1);
        expect(rows.filter((count) => count !== 1)).toEqual([]);
    });

    /** A state's card on the page chrome page, by the state's name. */
    const stateCard = (page: Page, name: string) =>
        page.locator('.site-state').filter({
            has: page.getByRole('heading', { level: 3, name, exact: true }),
        });

    test("pictures the strip keeping room with its room outlined, as wide as the kit's theme switch", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/page-chrome/');
        const card = stateCard(page, 'The strip keeping room for switches that load later');
        const pictured = await card.locator('.site-copy .dk-strip-tools').evaluateAll((sections) =>
            sections.map((section) => {
                const style = getComputedStyle(section);
                // The control edge's color as the copy's own theme resolves it.
                const probe = document.createElement('span');
                probe.style.color = 'var(--dk-control)';
                section.append(probe);
                const control = getComputedStyle(probe).color;
                probe.remove();
                return {
                    width: Math.round(
                        section.getBoundingClientRect().width / parseFloat(style.fontSize)
                    ),
                    outline: style.outlineStyle,
                    edge: style.outlineColor === control,
                };
            })
        );
        expect(pictured).toEqual([
            { width: 21, outline: 'dashed', edge: true },
            { width: 21, outline: 'dashed', edge: true },
        ]);
    });

    test("pictures the strip's switches as the kit's theme switch in a section named Settings, each copy choosing System as its markup does", async ({
        page,
    }) => {
        for (const scheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme: scheme });
            await page.goto('/page-chrome/');
            const card = stateCard(page, 'The strip with a demo’s switches');
            const sections = card.locator('.site-copy .dk-strip-tools');
            await expect(sections).toHaveCount(2);
            await expect(card.locator('.site-copy .dk-button')).toHaveCount(0);
            for (const section of await sections.all()) {
                await expect(section).toHaveAttribute('aria-label', 'Settings');
                await expect(section.locator('.dk-theme-switch')).toBeVisible();
            }
            const copies = card.locator('.site-copy');
            await expect(copies).toHaveCount(2);
            for (const copy of await copies.all()) {
                await expect(copy.locator('input:checked')).toHaveAttribute('value', 'system');
            }
        }
    });

    test("names System on each pictured switch's button, as the switch on a narrow screen shows it", async ({
        page,
    }) => {
        // The button shows below 20rem, so on a phone at twice the text size, and names the choice
        // at any size.
        await page.emulateMedia({ colorScheme: 'dark' });
        for (const scale of [1, 2]) {
            await page.setViewportSize({ width: 320, height: 900 });
            await textSize(page, scale);
            await page.goto('/page-chrome/');
            const card = stateCard(page, 'The strip with a demo’s switches');
            const at = `at text ${String(scale)}`;
            await expect(card.locator('.site-copy .dk-theme-switch-button'), at).toHaveText([
                'System',
                'System',
            ]);
            if (scale === 2)
                await expect(
                    card.locator('.site-copy .dk-theme-switch-button').first(),
                    at
                ).toBeVisible();
        }
    });

    test("draws each pictured switch's button as wide as the live one, on a phone at twice the text size", async ({
        page,
    }) => {
        // Where the strip collapses its switch to the button. The header's live switch holds every
        // choice's word in its button, as the kit's attach writes them, and a picture's holds
        // System alone, the widest.
        await page.setViewportSize({ width: 320, height: 900 });
        await textSize(page, 2);
        await page.goto('/page-chrome/');
        const live = await page
            .locator(
                'body > .dk-site-header > .dk-site-header-tools > .dk-theme-switch .dk-theme-switch-button'
            )
            .evaluate((button) => button.getBoundingClientRect().width);
        expect(live).toBeGreaterThan(0);
        const pictured = await stateCard(page, 'The strip with a demo’s switches')
            .locator('.site-copy .dk-theme-switch-button')
            .evaluateAll((buttons) =>
                buttons.map((button) => button.getBoundingClientRect().width)
            );
        expect(pictured).toHaveLength(2);
        for (const width of pictured) expect(Math.abs(width - live)).toBeLessThan(1);
    });

    test("pictures a site's header between the strip and the footer, its current page marked, on a wide screen and on a phone", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/page-chrome/');
        const headings = await page.getByRole('main').locator('h2').allTextContents();
        expect(headings.slice(headings.indexOf('Strip'), headings.indexOf('Footer') + 1)).toEqual([
            'Strip',
            'Site header',
            'Footer',
        ]);
        const section = page.locator('section').filter({
            has: page.getByRole('heading', { level: 2, name: 'Site header', exact: true }),
        });
        await expect(section.locator('.site-state')).toHaveCount(2);
        // Each copy a picture, its current page marked, and its pages on the brand's row on a
        // wide screen and on a row of their own under it on a phone.
        const rows = await section.locator('.site-state').evaluateAll((states) =>
            states.map((state) =>
                [...state.querySelectorAll('.site-copy')].map((copy) => {
                    const brand = copy.querySelector('.dk-site-brand')?.getBoundingClientRect();
                    const first = copy.querySelector('.dk-pill')?.getBoundingClientRect();
                    return {
                        pictured: copy.matches('.dk-picture[inert]'),
                        current: copy.querySelectorAll('.dk-pill[aria-current="page"]').length,
                        shared:
                            brand !== undefined && first !== undefined && first.top < brand.bottom,
                    };
                })
            )
        );
        const copy = (shared: boolean) => ({ pictured: true, current: 1, shared });
        expect(rows).toEqual([
            [copy(true), copy(true)],
            [copy(false), copy(false)],
        ]);
    });

    test("pictures the footer with a line of the demo's own after its notice", async ({ page }) => {
        await page.goto('/page-chrome/');
        await expect(
            page.locator('.site-state-pictured .site-copy .dk-footer > p.dk-footer-aside')
        ).toHaveText(['Built at commit abc1234.', 'Built at commit abc1234.']);
    });

    test('pictures a short page with its strip, header, main and footer in the footer page column, as tall as what it holds, its main a div', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/page-chrome/');
        // The picture's main is drawn as a div, so the page keeps its one main.
        await expect(page.locator('main')).toHaveCount(1);
        const card = stateCard(page, 'A short page with its footer at the foot of the screen');
        await expect(card.locator('.site-state-says')).toContainText('Then comes the footer.');
        const copies = await card.locator('.site-copy').evaluateAll((all) =>
            all.map((copy) => {
                const column = copy.querySelector(':scope > .dk-footer-page');
                return {
                    pictured: copy.matches('.dk-picture[inert]'),
                    parts: [...(column?.children ?? [])].map(
                        (part) => `${part.localName}.${part.classList[0] ?? ''}`
                    ),
                    // In a picture the column is as tall as what it holds, not the screen.
                    shorter: (column?.getBoundingClientRect().height ?? Infinity) < innerHeight,
                };
            })
        );
        const copy = {
            pictured: true,
            parts: ['div.dk-strip', 'header.dk-site-header', 'div.dk-page', 'footer.dk-footer'],
            shorter: true,
        };
        expect(copies).toEqual([copy, copy]);
    });

    test('shows the skip link with its target, in markup and in React, and says what the target takes', async ({
        page,
    }) => {
        await page.goto('/page-chrome/');
        const section = page.locator('section').filter({
            has: page.getByRole('heading', { level: 2, name: 'Skip link', exact: true }),
        });
        // Safari reaches a link by Tab only with Option held, unless its reader changed that.
        await expect(section).toContainText('press Tab, or Option Tab in Safari, to see it');
        const blocks = section.locator('.site-code pre');
        await expect(blocks).toHaveCount(2);
        await expect(blocks.first()).toContainText('<a class="dk-skip" href="#main-content">');
        await expect(blocks.first()).toContainText('<main id="main-content" tabindex="-1">');
        await expect(blocks.last()).toContainText('<SkipLink />');
        await expect(blocks.last()).toContainText('<main id="main-content" tabIndex={-1}>');
        const words = section.locator('p').filter({ hasText: 'tabindex="-1"' });
        await expect(words).toHaveCount(1);
        await expect(words.locator('code', { hasText: /^target$/ })).toHaveCount(1);
    });

    test("draws the kit's chrome live around the page, and each state only as a picture", async ({
        page,
    }) => {
        await page.goto('/page-chrome/');
        // The page's own skip link, site header and footer are the live ones.
        await page.keyboard.press('Tab');
        await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
        await expect(page.locator('body > .dk-site-header, body > .dk-footer')).toHaveCount(2);
        const copies = page.locator('.site-copy');
        expect(await copies.count()).toBeGreaterThan(0);
        expect(
            await copies.evaluateAll((all) =>
                all
                    .filter((copy) => !copy.hasAttribute('inert'))
                    .map((copy) => copy.textContent.slice(0, 60))
            )
        ).toEqual([]);
    });
});

/** The behavior page and the page drawn in a palette of its own. */
const BEHAVIOR = ROUTES.find(({ file }) => file === 'behavior/index.html')?.path ?? BASE;
const OWN_PALETTE = ROUTES.find(({ file }) => file === 'own-palette/index.html')?.path ?? BASE;

/** What the status line of the behavior page's example under a heading said last, as shown. */
const saidUnder = (page: Page, heading: string) =>
    page
        .locator('section')
        .filter({ has: page.getByRole('heading', { name: heading, level: 2 }) })
        .locator('.site-said-words');

test.describe('the behavior page', () => {
    test('leads from each section to the piece it shows working, alone on its own page', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const expected: Readonly<Record<string, readonly string[]>> = {
            'A refused form': [`${BASE}controls/#fields`],
            'A busy button': [`${BASE}controls/#buttons`],
            'Arrow keys through a grid': [`${BASE}app-pieces/#button-grid`],
            'Focus moved after a change': [`${BASE}app-pieces/#rows`],
            'Loading, and a failure': [
                `${BASE}controls/#loading-and-progress`,
                `${BASE}controls/#callouts`,
            ],
        };
        const sections = page.locator('main section:has(> h2)');
        await expect(sections).toHaveCount(Object.keys(expected).length);
        for (const [name, hrefs] of Object.entries(expected)) {
            const section = sections.filter({
                has: page.getByRole('heading', { level: 2, name, exact: true }),
            });
            // In the words before the example, so a reader meets them before trying it.
            const links = await section
                .locator(':scope > p:not(.site-said) a[href]')
                .evaluateAll((all) =>
                    all
                        .filter(
                            (link) =>
                                link.compareDocumentPosition(
                                    link.closest('section')?.querySelector('.site-behavior') ?? link
                                ) & Node.DOCUMENT_POSITION_FOLLOWING
                        )
                        .map((link) => link.getAttribute('href'))
                );
            expect(links, name).toEqual(hrefs);
        }
    });

    test('says nothing, holds nothing busy and reads no alert as it loads', async ({ page }) => {
        await page.goto(BEHAVIOR);
        // Past the wait any busy button or loading line would show after.
        await page.waitForTimeout(1000);
        const lines = page.locator('main .site-behavior .screen-status');
        expect(await lines.count()).toBeGreaterThan(0);
        expect(await lines.allTextContents()).toEqual(
            Array.from({ length: await lines.count() }, () => '')
        );
        await expect(page.locator('main [data-busy], main [aria-busy="true"]')).toHaveCount(0);
        await expect(page.locator('main .dk-loading')).toHaveCount(0);
        expect((await page.locator('main [role="alert"]').allTextContents()).join('').trim()).toBe(
            ''
        );
        expect(new Set(await page.locator('.site-said-words').allTextContents())).toEqual(
            new Set(['nothing yet.'])
        );
    });

    test('refuses a form with its fields empty, then saves it once they are right', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const said = saidUnder(page, 'A refused form');
        await page.getByRole('button', { name: 'Save rule' }).click();
        await expect(page.locator('#rule-name')).toBeFocused();
        await expect(page.locator('#rule-name')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#rule-email')).toHaveAttribute('aria-invalid', 'true');
        await expect(said).toContainText('Rule name');
        await page.locator('#rule-name').fill('Trail shoes under $90');
        await page.locator('#rule-email').fill('not an address');
        await page.getByRole('button', { name: 'Save rule' }).click();
        await expect(page.locator('#rule-email')).toBeFocused();
        await expect(said).toContainText('Email for alerts');
        await page.locator('#rule-email').fill('ann@example.com');
        await page.getByRole('button', { name: 'Save rule' }).click();
        await expect(said).toHaveText('“The rule was saved.”');
        await expect(page.locator('#rule-form [aria-invalid="true"]')).toHaveCount(0);
    });

    test('draws the refused form as a plain form, its Save rule a field space under the field above', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const form = page.locator('#rule-form');
        await expect(form).not.toHaveAttribute('class');
        const save = page.getByRole('button', { name: 'Save rule' });
        await expect(save).toBeVisible();
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const { gap, space } = await form.evaluate((element) => {
                const fields = element.querySelectorAll(':scope > .dk-field');
                const last = fields[fields.length - 1]?.getBoundingClientRect();
                const row = element.querySelector(':scope > .dk-actions')?.getBoundingClientRect();
                const probe = document.createElement('div');
                probe.style.blockSize = 'var(--dk-space-4)';
                element.append(probe);
                const measured = probe.getBoundingClientRect().height;
                probe.remove();
                return { gap: (row?.top ?? 0) - (last?.bottom ?? 0), space: measured };
            });
            expect(space, String(width)).toBeGreaterThan(0);
            expect(Math.abs(gap - space), String(width)).toBeLessThanOrEqual(0.5);
        }
    });

    test('holds the busy button off while it saves, says its words once the wait has passed, then the result', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const said = saidUnder(page, 'A busy button');
        const button = page.getByRole('button', { name: 'Save the round' });
        await button.click();
        await expect(button).toHaveAttribute('data-busy', 'Saving the round.');
        await expect(button).toHaveAttribute('aria-disabled', 'true');
        await expect(said).toHaveText('“Saving the round.”');
        await expect(said).toHaveText('“The round was saved.”', { timeout: 6000 });
        await expect(button).not.toHaveAttribute('data-busy');
        await expect(button).not.toHaveAttribute('aria-disabled');
    });

    test('moves through the grid by the arrow keys from one stop, and says the count once the presses stop', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const cards = page.locator('#hand button');
        await expect(page.locator('#hand button[tabindex="0"]')).toHaveCount(1);
        const card = (name: string) => page.locator('#hand').getByRole('button', { name });
        await card('3').focus();
        await page.keyboard.press('ArrowRight');
        await expect(card('4')).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(card('8')).toBeFocused();
        await page.keyboard.press('End');
        await expect(card('10')).toBeFocused();
        await page.keyboard.press('Home');
        await expect(card('3')).toBeFocused();
        await page.keyboard.press('Space');
        await expect(card('3')).toHaveAttribute('aria-pressed', 'true');
        await card('10').click({ force: true });
        await expect(card('10')).toHaveAttribute('aria-pressed', 'false');
        await expect(saidUnder(page, 'Arrow keys through a grid')).toHaveText('“3 cards chosen.”');
        expect(await cards.count()).toBeGreaterThan(4);
    });

    test('moves focus to the next row as a row goes, and to the heading once none is left', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const said = saidUnder(page, 'Focus moved after a change');
        await page.locator('#remove-ana').click();
        await expect(page.locator('#remove-ben')).toBeFocused();
        await expect(said).toHaveText('“Ana was removed.”');
        await page.locator('#remove-dee').click();
        await expect(page.locator('#remove-cy')).toBeFocused();
        await page.locator('#remove-cy').click();
        await expect(page.locator('#remove-ben')).toBeFocused();
        await page.locator('#remove-ben').click();
        await expect(page.locator('#players-heading')).toBeFocused();
        await expect(said).toHaveText('“Ben was removed.”');
        await expect(page.locator('#players')).toBeHidden();
        await expect(page.locator('#players-none')).toHaveText(
            'No players left. Press Put the players back to bring them back.'
        );
        await page.getByRole('button', { name: 'Put the players back' }).click();
        await expect(page.locator('#players > li')).toHaveCount(4);
        await expect(page.locator('#players-none')).toBeHidden();
        await expect(said).toHaveText('“The players are back.”');
    });

    test('marks the product busy while it loads, reads a failure as an alert, and Try again takes focus to its heading', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const said = saidUnder(page, 'Loading, and a failure');
        const product = page.locator('#product');
        await page.getByRole('button', { name: 'Load again' }).click();
        await expect(product).toHaveAttribute('aria-busy', 'true');
        await expect(product.locator('.dk-loading')).toBeVisible();
        await expect(said).toHaveText('“Loading the product.”');
        await expect(said).toHaveText('“Product loaded.”', { timeout: 5000 });
        await expect(product).not.toHaveAttribute('aria-busy');
        const fail = page.getByRole('button', { name: 'Show the failure' });
        await fail.click();
        const alert = page.locator('#product-failure [role="alert"]');
        // The callout's hidden word comes first, then the failure.
        await expect(alert).toHaveText(
            'Error: The product could not be loaded. Check your connection, then choose Try again.',
            { timeout: 5000 }
        );
        await expect(fail).toBeFocused();
        await expect(product).not.toHaveAttribute('aria-busy');
        await page.getByRole('button', { name: 'Try again' }).click();
        await expect(page.locator('#product-heading')).toBeFocused();
        await expect(alert).toHaveText('');
        await expect(said).toHaveText('“Product loaded.”', { timeout: 5000 });
    });
});

test.describe('the behavior page, with two loads at once', () => {
    test('shows only the newest load when Load again is pressed twice', async ({ page }) => {
        // The page's own clock, so the loads end when the test moves it and never by a race.
        await page.clock.install();
        await page.goto(BEHAVIOR);
        const product = page.locator('#product');
        const load = page.getByRole('button', { name: 'Load again' });
        await load.click();
        await page.clock.runFor(1000);
        await load.click();
        await expect(product).toHaveAttribute('aria-busy', 'true');
        // Past when the first load would end, the second is still loading.
        await page.clock.runFor(1500);
        await expect(product).toHaveAttribute('aria-busy', 'true');
        await expect(product.locator('.dk-loading')).toHaveCount(1);
        await expect(saidUnder(page, 'Loading, and a failure')).not.toHaveText('“Product loaded.”');
        await page.clock.runFor(1000);
        await expect(product).not.toHaveAttribute('aria-busy');
        await expect(product.locator('p')).toHaveCount(1);
        await expect(saidUnder(page, 'Loading, and a failure')).toHaveText('“Product loaded.”');
    });
});

test.describe('the behavior page with no script', () => {
    test.use({ javaScriptEnabled: false });

    test('says the examples need scripts, and offers no Save rule that would send the form', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        // Playwright's text search passes over a noscript's words, so the paragraph is found by place.
        const noscript = page.locator('main > noscript > p');
        await expect(noscript).toBeVisible();
        await expect(page.locator('#rule-save')).toBeHidden();
        await expect(page.locator('#rule-save')).toBeDisabled();
        await expect(page.locator('#hand')).toBeHidden();
        // Enter in a field presses a form's first submit even where it is hidden, so it is off too,
        // and nothing is sent to the address bar.
        const before = page.url();
        await page.locator('#rule-name').fill('Trail shoes');
        await page.locator('#rule-email').fill('ann@example.com');
        await page.locator('#rule-name').press('Enter');
        await page.waitForLoadState();
        expect(page.url()).toBe(before);
        await expect(page.locator('#save-round, #product-load, #players-back')).toHaveCount(3);
        for (const id of ['#save-round', '#product-load', '#players-back']) {
            await expect(page.locator(id), id).toBeHidden();
        }
    });
});

test.describe('the own palette page', () => {
    test("gives each theme a grid of every pairing's figure in the page's own palette", async ({
        page,
    }) => {
        await page.goto(OWN_PALETTE);
        for (const theme of THEMES) {
            await expectGrid(
                page,
                `Contrast of this page’s palette in the ${theme} theme, each ratio to 1, the least to spare first`,
                OWN_DECLARED,
                theme
            );
        }
    });

    test("draws the kit in the page's own accent and column, and the other pages in the kit's", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.emulateMedia({ colorScheme: 'light' });
        // Each color is waited for rather than read once. A style worked out before the sheets
        // apply draws a button in the browser's own gray, and the button's transition then runs
        // from that gray to the accent just after the page loads.
        const accent = page.locator('main .site-copy:not([inert]) .dk-button-accent').first();
        const root = page.locator(':root');
        const start = () =>
            page.locator('main h1').evaluate((h1) => h1.getBoundingClientRect().left);
        await page.goto(OWN_PALETTE);
        await expect(accent).toHaveCSS('background-color', 'rgb(106, 63, 181)');
        await expect(root).toHaveCSS('--dk-column', '64rem');
        const own = await start();
        await page.goto(`${BASE}controls/`);
        await expect(root).toHaveCSS('--dk-column', '72rem');
        await expect(accent).toHaveCSS('background-color', 'rgb(31, 79, 216)');
        expect(own).toBeGreaterThan(await start());
    });

    test('leads to the tokens from its opening, and ends each section with a link back to the contents', async ({
        page,
    }) => {
        await page.goto(OWN_PALETTE);
        const opening = page.locator('main > h1 ~ :is(.dk-lead, p):not(section *)');
        await expect(
            opening.getByRole('link', { name: 'Tokens and theme', exact: true })
        ).toHaveAttribute('href', `${BASE}tokens/`);
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(OWN_PALETTE);
            const sections = page.locator('main > section');
            expect(await sections.count()).toBeGreaterThan(0);
            for (const section of await sections.all()) {
                const name = `${(await section.locator(':scope > h2').textContent()) ?? ''} at ${String(width)}`;
                const last = section.locator(':scope > :last-child');
                await expect(last, name).toHaveClass(/\bdk-contents-back\b/);
                const back = last.getByRole('link', { includeHidden: true });
                await expect(back, name).toHaveText('Back to contents');
                await expect(back, name).toHaveAttribute('href', '#contents');
                if (width < 1024) {
                    await expect(back, name).toBeVisible();
                    expect((await back.boundingBox())?.height ?? 0, name).toBeGreaterThanOrEqual(
                        44
                    );
                }
            }
        }
    });

    test('fits the sheet it loads to its block at 1280, with no sideways scroll', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto(OWN_PALETTE);
        const block = page.locator('.site-sheet pre');
        await expect(block).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        expect(await block.evaluate((pre) => pre.scrollWidth - pre.clientWidth)).toBe(0);
    });

    test('shows the sheet it loads, and lists every property a page sets', async ({ page }) => {
        await page.goto(OWN_PALETTE);
        const sheet = (await page.locator('.site-sheet pre').textContent()) ?? '';
        expect(sheet).toContain('@layer dk, page;');
        expect(sheet).toContain('--dk-column: 64rem;');
        const listed = await page
            .getByRole('table', { name: 'Every property a page sets' })
            .locator('tbody th')
            .allTextContents();
        expect(listed).toContain('--dk-focus');
        expect(listed).toContain('--dk-tile-ground');
    });
});

test.describe('the controls page', () => {
    test("stands a button's open panel the step of the stack that holds them under it, in both copies", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const gaps = await page
            .locator('.site-copy > .dk-stack:has(> .dk-button[aria-expanded="true"] + .dk-panel)')
            .evaluateAll((stacks) =>
                stacks.map((stack) => {
                    const button = stack.querySelector(':scope > .dk-button');
                    const panel = stack.querySelector(':scope > .dk-panel');
                    if (!button || !panel) return { gap: NaN, step: NaN };
                    return {
                        gap:
                            panel.getBoundingClientRect().top -
                            button.getBoundingClientRect().bottom,
                        step: parseFloat(getComputedStyle(panel).marginBlockStart),
                    };
                })
            );
        // Two states, each in its live copy and its picture in the other theme.
        expect(gaps).toHaveLength(4);
        for (const { gap, step } of gaps) {
            expect(step).toBeGreaterThan(0);
            expect(gap).toBeCloseTo(step, 1);
        }
        expect(new Set(gaps.map(({ gap }) => Math.round(gap))).size).toBe(1);
    });

    test('draws a live copy of every state but those a live copy would act out at load', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const states = await page.locator('.site-state:not(.site-state-pictured)').count();
        expect(states).toBeGreaterThan(0);
        await expect(page.locator('.site-state-copies > .site-copy:not([inert])')).toHaveCount(
            states
        );
        // The alert, the busy button and the part that is loading are pictures in both themes,
        // so nothing is read out or held busy as the page loads, the page numbers beside the links
        // among pages and in a row, so the page holds no navigation but its own, and the drop
        // zones, which need a script the page does not attach.
        const pictured = page.locator('.site-state-pictured');
        await expect(pictured).toHaveCount(8);
        await expect(pictured.locator('.site-copy:not([inert])')).toHaveCount(0);
        const acting = await page
            .locator('[role="alert"], [data-busy], [aria-busy="true"]')
            .evaluateAll((all) => all.filter((each) => each.closest('[inert]') === null).length);
        expect(acting).toBe(0);
    });

    test('turns on the toggle pressed in a row of tabs and the others off, and leaves the one on as it is', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const row = page
            .locator('.site-state')
            .filter({ has: page.getByRole('heading', { name: 'Toggles in a row, one on' }) })
            .locator('.site-copy:not([inert]) .dk-tabs');
        const open = row.getByRole('button', { name: 'Open', exact: true });
        const closed = row.getByRole('button', { name: 'Closed', exact: true });
        await closed.click();
        await expect(closed).toHaveAttribute('aria-pressed', 'true');
        await expect(open).toHaveAttribute('aria-pressed', 'false');
        await closed.click();
        await expect(closed).toHaveAttribute('aria-pressed', 'true');
        await expect(open).toHaveAttribute('aria-pressed', 'false');
        await open.click();
        await expect(open).toHaveAttribute('aria-pressed', 'true');
        await expect(closed).toHaveAttribute('aria-pressed', 'false');
    });

    test('holds no navigation in its main but pictures, each leading to a live one', async ({
        page,
    }) => {
        await page.goto('/controls/');
        // Playwright finds a role inside an inert copy, which a screen reader is not given, so
        // only the landmarks outside every copy are counted. The page's own list of contents is
        // the one left.
        const live = await page
            .getByRole('main')
            .getByRole('navigation')
            .evaluateAll((all) =>
                all.filter((each) => each.closest('[inert]') === null).map((each) => each.id)
            );
        expect(live).toEqual(['contents']);
        const note = (name: string) =>
            page
                .locator('section')
                .filter({ has: page.getByRole('heading', { level: 2, name, exact: true }) })
                .locator('h2 + p');
        // The site's own navigation is a row of pills, so the pills' note leads to it.
        await expect(note('Pills')).toContainText(
            'The site\u2019s own navigation, at the top of this page, is the live one.'
        );
        await expect(
            page.getByRole('banner').getByRole('navigation').locator('.dk-pill')
        ).not.toHaveCount(0);
        // The tabs' note leads to a page whose row of tabs is live navigation.
        await note('Tabs').getByRole('link').click();
        const tabs = await page
            .getByRole('main')
            .getByRole('navigation')
            .evaluateAll(
                (all) =>
                    all.filter(
                        (each) => each.closest('[inert]') === null && each.querySelector('a.dk-tab')
                    ).length
            );
        expect(tabs).toBe(1);
    });

    test('pictures the page numbers among the buttons, and leads to the live row on the releases', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const buttons = page.locator('section:has(> h2#buttons)');
        const names = await buttons.locator('.site-state-name').allTextContents();
        expect(names.indexOf('Page numbers, one the current page')).toBe(
            names.indexOf('A button that is unavailable') - 1
        );
        const state = buttons.locator('.site-state').filter({
            has: page.getByRole('heading', { name: 'Page numbers, one the current page' }),
        });
        await expect(state).toHaveClass(/\bsite-state-pictured\b/);
        await expect(state.locator('.site-copy')).toHaveCount(2);
        await expect(state.locator('.site-copy:not([inert])')).toHaveCount(0);
        await expect(
            state.locator('.site-copy nav.dk-page-numbers[aria-label="Article pages"]')
        ).toHaveCount(2);
        await expect(state.locator('.site-state-says')).toHaveText(
            'A screen reader finds a navigation named “Article pages” with links to Page 1, Page 6, Page 7, Page 8 and Page 20, with “Pages 2 to 5 skipped” after Page 1 and “Pages 9 to 19 skipped” after Page 8. Page 7 is marked as the current page.'
        );
        // The note leads to a page whose row of page numbers is live navigation, its own number
        // marked as the current page.
        await buttons
            .locator('h2 + p')
            .getByRole('link', { name: 'Releases', exact: true })
            .click();
        await expect(page).toHaveURL(RELEASES);
        const live = await page
            .getByRole('main')
            .getByRole('navigation')
            .evaluateAll((all) =>
                all
                    .filter((each) => each.closest('[inert]') === null)
                    .map((each) => ({
                        name: each.getAttribute('aria-label'),
                        current: each.querySelectorAll('a.dk-button[aria-current="page"]').length,
                    }))
            );
        expect(live).toEqual([{ name: 'Release pages', current: 1 }]);
    });

    test('leads each link in a copy to an id in that same copy', async ({ page }) => {
        await page.goto('/controls/');
        const strays = await page.locator('.site-copy a[href^="#"]').evaluateAll((all) =>
            all
                .filter((link) => {
                    const copy = link.closest('.site-copy');
                    const id = decodeURIComponent(link.getAttribute('href')?.slice(1) ?? '');
                    const target = document.getElementById(id);
                    return target === null || !copy?.contains(target);
                })
                .map((link) => link.getAttribute('href'))
        );
        expect(strays).toEqual([]);
    });

    test('says under the fields and the checkbox fields that their errors are written into the page, and leads to the form the kit clears one in', async ({
        page,
    }) => {
        await page.goto('/controls/');
        for (const name of ['Fields', 'Checkbox field']) {
            const note = page
                .locator('section')
                .filter({ has: page.getByRole('heading', { level: 2, name, exact: true }) })
                .locator('h2 + p');
            await expect(note).toContainText('written into this page');
            await expect(
                note.getByRole('link', { name: 'the first form on the Behavior page' })
            ).toHaveAttribute('href', '/behavior/#a-refused-form');
        }
    });

    test("leads from the pictured drop zones to the reference's drop zone, at the version the site pins", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const note = page.locator('section:has(> h2#fields) > .site-lead');
        await expect(note).toContainText('The drop zones are pictures here');
        await expect(note.getByRole('link', { name: 'A drop zone' })).toHaveAttribute(
            'href',
            `${SOURCE}/blob/design-kit-v${PINNED}/packages/design-kit/REFERENCE.md#a-drop-zone`
        );
        for (const name of [
            'A drop zone, with a file field for a visitor who cannot drag',
            'A drop zone with a file dragged over it',
        ]) {
            const state = page
                .locator('.site-state')
                .filter({ has: page.getByRole('heading', { name, exact: true }) });
            await expect(state, name).toHaveClass(/\bsite-state-pictured\b/);
            await expect(state.locator('.site-copy:not([inert])'), name).toHaveCount(0);
        }
    });

    test('draws an eyebrow that keeps its words as written beside the caps one, in both copies', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const section = page.locator('section:has(> h2#eyebrows)');
        const read = (name: string) =>
            section
                .locator('.site-state', {
                    has: page.getByRole('heading', { level: 3, name, exact: true }),
                })
                .locator('.site-copy .dk-eyebrow')
                .evaluateAll((all) =>
                    all.map((eyebrow) => {
                        const own = getComputedStyle(eyebrow);
                        const around = getComputedStyle(eyebrow.parentElement ?? eyebrow);
                        return {
                            text: eyebrow instanceof HTMLElement ? eyebrow.innerText : '',
                            transform: own.textTransform,
                            spacedAsAround: own.letterSpacing === around.letterSpacing,
                        };
                    })
                );
        const caps = {
            text: 'SIGNED IN AS A GUEST',
            transform: 'uppercase',
            spacedAsAround: false,
        };
        expect(await read('A caps label over a heading')).toEqual([caps, caps]);
        const written = { text: 'Version 2.4.0', transform: 'none', spacedAsAround: true };
        expect(await read('A label that keeps its words as written, such as a version')).toEqual([
            written,
            written,
        ]);
    });

    test('shows each copy of the picture for each theme the picture of its own theme, as the theme changes', async ({
        page,
    }) => {
        const other = { light: 'dark', dark: 'light' } as const;
        const name = { light: 'Light', dark: 'Dark' } as const;
        for (const scheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme: scheme });
            await page.goto('/controls/');
            const card = page.locator('.site-state', {
                has: page.getByRole('heading', {
                    level: 3,
                    name: 'A picture for each theme, each shown in its own',
                    exact: true,
                }),
            });
            /** The pictures each copy shows, the live copy's first, each loaded whole. */
            const shown = () =>
                card.locator('.site-copy').evaluateAll((copies) =>
                    copies.map((copy) =>
                        [...copy.querySelectorAll('img')]
                            .filter((img) => img.getBoundingClientRect().width > 0)
                            .map((img) => ({
                                file: new URL(img.src).pathname.split('/').pop(),
                                loaded: img.complete && img.naturalWidth > 0,
                            }))
                    )
                );
            const picture = (theme: 'light' | 'dark') => [
                { file: `flow-${theme}.svg`, loaded: true },
            ];
            await expect.poll(shown, scheme).toEqual([picture(scheme), picture(other[scheme])]);
            // A screen reader hears one picture in the live copy.
            await expect(
                card.locator('.site-copy:not([inert])').getByRole('img'),
                scheme
            ).toHaveCount(1);
            // The page's switch turns the page to the other theme, and each copy follows.
            await chooseOwn(page, name[other[scheme]]);
            await expect.poll(shown, scheme).toEqual([picture(other[scheme]), picture(scheme)]);
            await page.evaluate(() => localStorage.clear());
        }
    });

    test("draws the pictures for each theme at the reference's size, each fit to its copy's column on a phone with its proportions kept", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 360, height: 900 });
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/controls/');
        const card = page.locator('.site-state', {
            has: page.getByRole('heading', {
                level: 3,
                name: 'A picture for each theme, each shown in its own',
                exact: true,
            }),
        });
        await expect
            .poll(() =>
                card
                    .locator('.site-copy img')
                    .evaluateAll((all) =>
                        all.every((img) => img instanceof HTMLImageElement && img.complete)
                    )
            )
            .toBe(true);
        const drawn = await card.locator('.site-copy').evaluateAll((copies) =>
            copies.flatMap((copy) => {
                const column = copy.getBoundingClientRect();
                return [...copy.querySelectorAll('img')].map((img) => {
                    const box = img.getBoundingClientRect();
                    return {
                        size: `${img.getAttribute('width') ?? ''} ${img.getAttribute('height') ?? ''}`,
                        natural: `${String(img.naturalWidth)} ${String(img.naturalHeight)}`,
                        shown: box.width > 0,
                        inside:
                            box.width === 0 ||
                            (box.left >= column.left - 0.5 && box.right <= column.right + 0.5),
                        // Narrower than its own size, and as tall as half its width.
                        shrunk: box.width === 0 || box.width < 640,
                        kept: box.width === 0 || Math.abs(box.height - box.width / 2) < 1,
                    };
                });
            })
        );
        // Each written and drawn at 640 by 320, and the one each copy shows within its column. The
        // copy in the other theme shows the other file, its pictures' classes swapped.
        const shown = {
            size: '640 320',
            natural: '640 320',
            shown: true,
            inside: true,
            shrunk: true,
            kept: true,
        };
        const hidden = { ...shown, shown: false };
        expect(drawn).toEqual([shown, hidden, hidden, shown]);
        expect(await sideways(page)).toBe(0);
    });
});

test.describe('the controls page, with its values to read but not change', () => {
    test("starts the read-only stepper's value where the other values start, at their height", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const copy = page
            .locator('.site-state')
            .filter({ hasText: 'Values to read but not change' })
            .locator('.site-copy:not([inert])');
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const drawn = await copy.evaluate((element) =>
                ['.dk-value', '.dk-input[readonly]', '.dk-stepper-value[readonly]'].map(
                    (selector) => {
                        const control = element.querySelector<HTMLElement>(selector);
                        if (!control) throw new Error(`no ${selector} to measure`);
                        const box = control.getBoundingClientRect();
                        const style = getComputedStyle(control);
                        return {
                            selector,
                            // Where its first letter or figure starts, past its edge and padding.
                            start:
                                box.left +
                                parseFloat(style.borderLeftWidth) +
                                parseFloat(style.paddingLeft),
                            align: style.textAlign,
                            height: box.height,
                        };
                    }
                )
            );
            const [value, input, stepper] = drawn;
            expect(stepper?.align, String(width)).not.toBe('center');
            expect(
                Math.abs((stepper?.start ?? 0) - (input?.start ?? 0)),
                String(width)
            ).toBeLessThanOrEqual(0.5);
            expect(
                Math.abs((stepper?.start ?? 0) - (value?.start ?? 0)),
                String(width)
            ).toBeLessThanOrEqual(0.5);
            expect(
                Math.abs((stepper?.height ?? 0) - (input?.height ?? 0)),
                String(width)
            ).toBeLessThanOrEqual(0.5);
        }
    });
});

test.describe('the controls page, with its checkbox fields', () => {
    /** The live copy of the checkbox field's state named `name`. */
    const live = (page: Page, name: string) =>
        page
            .locator('.site-state')
            .filter({ has: page.getByRole('heading', { name, exact: true }) })
            .locator('.site-copy:not([inert])');

    test('draws a plain box, one with a hint, a refused one after a line linking its terms and a read-only one, each named by its words', async ({
        page,
    }) => {
        await page.goto('/controls/');
        await expect(page.getByRole('heading', { level: 2, name: 'Checkbox field' })).toBeVisible();
        const plain = live(page, 'A setting turned on or off').getByRole('checkbox', {
            name: 'Show sale prices',
            exact: true,
        });
        await expect(plain).not.toBeChecked();
        await live(page, 'A setting turned on or off').getByText('Show sale prices').click();
        await expect(plain).toBeChecked();
        const hinted = live(page, 'A setting with a hint').getByRole('checkbox', {
            name: 'Hide sold-out items',
            exact: true,
        });
        await expect(hinted).toBeChecked();
        await expect(hinted).toHaveAccessibleDescription('They show again once restocked');
        const refused = live(page, 'A required box left empty, with its error');
        const terms = refused.getByRole('checkbox', {
            name: 'I agree to the terms',
            exact: true,
        });
        await expect(terms).toHaveAttribute('aria-invalid', 'true');
        await expect(terms).toHaveAttribute('required', '');
        await expect(terms).toHaveAttribute('aria-required', 'true');
        await expect(terms).toHaveAccessibleDescription('Error: Select if you agree to the terms.');
        // The terms are linked from a line before the field, in neither the label nor the hint.
        await expect(
            refused.getByRole('link', { name: 'Read the design-kit license', exact: true })
        ).toHaveAttribute('href', `${SOURCE}/blob/main/LICENSE`);
        await expect(refused.locator('.dk-field').getByRole('link')).toHaveCount(0);
        const read = live(page, 'A setting to read but not change');
        await expect(read.getByRole('checkbox')).toHaveCount(0);
        const sounds = read.getByRole('textbox', { name: 'Sounds', exact: true });
        await expect(sounds).toHaveValue('On');
        await expect(sounds).toHaveAttribute('readonly', '');
        await expect(read.getByRole('textbox', { name: 'Vibration', exact: true })).toHaveValue(
            'Off'
        );
    });

    test("sits each box at its field's edge, its label hugging its words, the refused box's error above it, with no rule of the site's", async ({
        page,
    }) => {
        await page.goto('/controls/');
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            for (const name of [
                'A setting turned on or off',
                'A setting with a hint',
                'A required box left empty, with its error',
            ]) {
                const drawn = await live(page, name).evaluate((copy) => {
                    const field = copy.querySelector('.dk-field');
                    const label = field?.querySelector('label.dk-choice');
                    const box = label?.querySelector('input[type="checkbox"]');
                    const words = label?.querySelector('span');
                    if (!field || !label || !box || !words) throw new Error('no checkbox field');
                    const error = field.querySelector('.dk-field-error');
                    const rect = (element: Element) => {
                        const { left, right, top, bottom, width } = element.getBoundingClientRect();
                        return { left, right, top, bottom, width };
                    };
                    // Every rule of the site's names a class of its own, so any that reaches a
                    // part of the field is the site placing a piece the kit should place alone,
                    // but for the copy's own frame, which trims the margins at its top and foot.
                    const rules = (list: CSSRuleList): CSSStyleRule[] =>
                        [...list].flatMap((rule) =>
                            rule instanceof CSSStyleRule
                                ? [rule]
                                : 'cssRules' in rule
                                  ? rules((rule as CSSGroupingRule).cssRules)
                                  : []
                        );
                    const parts = [field, label, box, words, ...(error ? [error] : [])];
                    const site = [...document.styleSheets]
                        .flatMap((sheet) => rules(sheet.cssRules))
                        .filter(
                            ({ selectorText, style }) =>
                                selectorText.includes('.site-') &&
                                parts.some((part) => part.matches(selectorText)) &&
                                [...style].some(
                                    (property) => !/^margin-(top|bottom)$/.test(property)
                                )
                        )
                        .map(({ selectorText }) => selectorText);
                    return {
                        site,
                        field: rect(field),
                        label: rect(label),
                        box: rect(box),
                        words: rect(words),
                        // The highlight reaches past the words by the label's own padding.
                        padding: parseFloat(getComputedStyle(label).paddingInlineEnd),
                        error: error ? rect(error) : null,
                    };
                });
                const at = `${name} at ${String(width)}`;
                expect(Math.abs(drawn.box.left - drawn.field.left), at).toBeLessThanOrEqual(0.5);
                expect(drawn.label.width, at).toBeLessThan(drawn.field.width);
                expect(drawn.site, at).toEqual([]);
                expect(
                    Math.abs(drawn.label.right - drawn.words.right - drawn.padding),
                    at
                ).toBeLessThanOrEqual(1);
                if (drawn.error !== null || name.endsWith('with its error')) {
                    expect(drawn.error, at).not.toBeNull();
                    expect(drawn.error?.bottom ?? Infinity, at).toBeLessThanOrEqual(
                        drawn.label.top + 0.5
                    );
                }
            }
        }
    });
});

test.describe('the controls page, with the pieces the script attaches', () => {
    test('closes a panel by the Close in its corner, back on its button, and keeps the Close in the picture', async ({
        page,
    }) => {
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/controls/');
            const live = page.locator('.site-copy:not([inert])').filter({
                has: page.locator('[id$="round-tips"]'),
            });
            const opener = live.getByRole('button', { name: 'Tips', exact: true });
            const panel = live.locator('[id$="round-tips"]');
            const close = panel.getByRole('button', { name: 'Close tips' });
            await expect(panel).toBeVisible();
            await expect(
                panel.locator(':scope > .dk-panel-title + .dk-close > button')
            ).toHaveCount(1);
            // The Close is the target, in the corner beside the title.
            const corner = await panel.evaluate((element) => {
                const button = element.querySelector('.dk-close button')?.getBoundingClientRect();
                if (!button) throw new Error('no Close');
                const box = element.getBoundingClientRect();
                return {
                    size: Math.min(button.width, button.height),
                    inside:
                        button.top >= box.top &&
                        button.right <= box.right &&
                        button.left >= box.left &&
                        button.bottom <= box.bottom,
                };
            });
            expect(corner.size, String(width)).toBeGreaterThanOrEqual(44);
            await closeBesideTitle(panel, String(width));
            expect(corner.inside, String(width)).toBe(true);
            const results = await new AxeBuilder({ page })
                .include('.site-copy:not([inert]) [id$="round-tips"]')
                .analyze();
            expect(
                results.violations.map(({ id }) => id),
                String(width)
            ).toEqual([]);
            // Pressed, it closes the panel as the button would, and focus goes back to the button.
            await close.click();
            await expect(panel).toBeHidden();
            await expect(opener).toHaveAttribute('aria-expanded', 'false');
            await expect(opener).toBeFocused();
            await opener.click();
            await expect(panel).toBeVisible();
            // The picture of the panel in the other theme keeps its Close inside it.
            const inside = await page
                .locator('.site-copy[inert] [id^="round-tips"]')
                .first()
                .evaluate((element) => {
                    const box = element.getBoundingClientRect();
                    const button = element
                        .querySelector('.dk-close button')
                        ?.getBoundingClientRect();
                    if (!button) throw new Error('no Close in the picture');
                    return (
                        button.top >= box.top &&
                        button.right <= box.right &&
                        button.bottom <= box.bottom &&
                        button.left >= box.left
                    );
                });
            expect(inside, String(width)).toBe(true);
        }
    });

    test('shows a toast with Undo, which shows one with no action in its place', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const toast = page.locator('main > section:has(> h2#toast) .dk-toast');
        await expect(toast).not.toHaveAttribute('data-shown');
        await page.getByRole('button', { name: 'Save round 3' }).click();
        await expect(toast).toHaveAttribute('data-shown');
        await expect(toast.locator('.dk-toast-message')).toHaveText('Round 3 saved.');
        await toast.getByRole('button', { name: 'Undo' }).click();
        await expect(toast.locator('.dk-toast-message')).toHaveText('Round 3 is back as it was.');
        await expect(toast.getByRole('button', { name: 'Undo' })).toBeHidden();
        await expect(toast.locator('.dk-toast-close')).toBeVisible();
    });

    test('opens each live dialog from its button, and returns focus to it once closed', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const live = page.locator('.site-copy:not([inert])');
        const ask = live.getByRole('button', { name: 'End the game' });
        await ask.click();
        const question = live.getByRole('dialog', { name: 'End the game now?' });
        await expect(question).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(question).toBeHidden();
        await expect(ask).toBeFocused();
        const options = live.getByRole('button', { name: 'Round options' });
        await options.click();
        await expect(live.getByRole('heading', { name: 'Round options' })).toBeFocused();
        await live.getByRole('button', { name: 'Done' }).click();
        await expect(options).toBeFocused();
    });

    test('opens, works and closes the panel under its button by the keyboard, and closes it as focus leaves', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const live = page.locator('section:has(> #panel-under-its-button) .site-copy:not([inert])');
        const button = live.getByRole('button', { name: 'Color', exact: true });
        const panel = live.getByRole('group', { name: 'Filter by color' });
        const rust = panel.getByRole('checkbox', { name: 'Rust' });
        const blue = panel.getByRole('checkbox', { name: 'Blue' });
        await button.focus();
        await page.keyboard.press('Enter');
        await expect(panel).toBeVisible();
        await expect(rust).toBeChecked();
        // Tab goes from the button into its panel, and Space turns a choice on.
        await page.keyboard.press('Tab');
        await expect(rust).toBeFocused();
        await page.keyboard.press('Tab');
        await page.keyboard.press('Space');
        await expect(blue).toBeChecked();
        // Clear turns every choice off, keeps focus and says so.
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        const clear = panel.getByRole('button', { name: 'Clear' });
        await expect(clear).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(rust).not.toBeChecked();
        await expect(blue).not.toBeChecked();
        await expect(clear).toBeFocused();
        await expect(page.locator(STATUS)).toContainText('No colors chosen.');
        // Done closes it, back on the button, as Escape does.
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
        await expect(panel).toBeHidden();
        await expect(button).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(panel).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(panel).toBeHidden();
        await expect(button).toBeFocused();
        // Focus that moves back past the button closes it too.
        await page.keyboard.press('Enter');
        await expect(panel).toBeVisible();
        await page.keyboard.press('Shift+Tab');
        await expect(panel).toBeHidden();
    });

    test('says under the panel what a page adds to the code shown, and leads to the reference at the version the site pins', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const note = page.locator('section:has(> h2#panel-under-its-button) > .site-lead');
        await expect(note).toContainText('design-kit gives it no action');
        await expect(note.getByRole('link', { name: 'A panel under its button' })).toHaveAttribute(
            'href',
            `${SOURCE}/blob/design-kit-v${PINNED}/packages/design-kit/REFERENCE.md#a-panel-under-its-button`
        );
    });

    test('keeps the open panel over the page inside the window, at each width and twice the text size', async ({
        page,
    }) => {
        for (const [width, scale] of [
            [1280, 1],
            [320, 1],
            [320, 2],
        ] as const) {
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/controls/');
            await textSize(page, scale);
            const live = page.locator(
                'section:has(> #panel-under-its-button) .site-copy:not([inert])'
            );
            await live.getByRole('button', { name: 'Color', exact: true }).click();
            const panel = live.getByRole('group', { name: 'Filter by color' });
            await expect(panel).toBeVisible();
            const box = await panel.boundingBox();
            if (box === null) throw new Error('the open panel draws no box');
            expect(box.x, `${String(width)} at ${String(scale)}`).toBeGreaterThanOrEqual(0);
            expect(box.x + box.width, `${String(width)} at ${String(scale)}`).toBeLessThanOrEqual(
                width
            );
        }
    });

    test('keeps the button of a short field beside its control, on a wide screen and a phone', async ({
        page,
    }) => {
        for (const width of [1280, 320]) {
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/controls/');
            const field = page.locator('.site-copy:not([inert]) .dk-field-short');
            const control = await field.getByLabel('Game code').boundingBox();
            const button = await field.getByRole('button', { name: 'Join' }).boundingBox();
            if (control === null || button === null) throw new Error('the field draws no box');
            expect(button.x, String(width)).toBeGreaterThanOrEqual(control.x + control.width);
            expect(Math.abs(button.y - control.y), String(width)).toBeLessThan(2);
        }
    });

    test('draws a field for code in the face of a code block, with a phone’s corrections off', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const field = page.locator('.site-copy:not([inert])').getByLabel('Query');
        await expect(field).toHaveAttribute('autocorrect', 'off');
        await expect(field).toHaveAttribute('spellcheck', 'false');
        const face = (element: Element) => getComputedStyle(element).fontFamily;
        expect(await field.evaluate(face)).toBe(
            await page.locator('pre code').first().evaluate(face)
        );
    });

    test('shows a badge in a line of text and one on a tile, and sends a set of names to a pill', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const section = page.locator('section:has(> #badges)');
        await expect(section.locator(':scope > h2 + p')).toContainText('Use a pill instead');
        const live = section.locator('.site-copy:not([inert])');
        await expect(live.locator('p > .dk-badge')).toHaveText('Latest');
        await expect(live.locator('.dk-rows-tiles .dk-badge')).toHaveText('New');
    });

    test("shows every stepper's buttons, and the error in both copies past its limit", async ({
        page,
    }) => {
        // Whatever any stepper's status line says from the start, so words said and gone before
        // the line is read are still caught.
        await page.addInitScript(hear, { line: '.dk-stepper-status', into: 'stepperWords' });
        await page.goto('/controls/');
        // A read-only stepper shows its value alone, its buttons hidden while it is read only.
        const steppers = page.locator('.site-copy .dk-stepper:not(:has([readonly]))');
        expect(await steppers.count()).toBeGreaterThan(0);
        for (const stepper of await steppers.all()) {
            await expect(stepper.locator('.dk-stepper-up')).toBeVisible();
        }
        const readOnly = page.locator('.site-copy .dk-stepper:has([readonly])');
        expect(await readOnly.count()).toBeGreaterThan(0);
        for (const stepper of await readOnly.all()) {
            await expect(stepper.locator('.dk-stepper-up')).toBeHidden();
        }
        const past = page
            .locator('.site-state')
            .filter({ hasText: 'A stepper given a number past its limit' });
        // The preview shows its error, is described by it and marked invalid by the kit too.
        const preview = past.locator('.site-other');
        const previewError = preview.locator('.dk-stepper-range');
        const previewField = preview.locator('.dk-stepper-value');
        await expect(previewError).toBeVisible();
        const previewId = await previewError.getAttribute('id');
        expect(previewId).toBeTruthy();
        await expect(previewField).toHaveAttribute(
            'aria-describedby',
            new RegExp(`(^|\\s)${previewId}(\\s|$)`)
        );
        await expect(previewField).toHaveAttribute('aria-invalid', 'true');
        // The live copy shows its error, is described by it and marked invalid, with nothing said
        // as the page loads, all by the kit as it attaches the stepper, and the error goes once
        // the number is right.
        const live = past.locator('.site-copy:not([inert])');
        const error = live.locator('.dk-stepper-range');
        const field = live.getByRole('spinbutton', { name: 'Tricks taken' });
        await expect(error).toBeVisible();
        const id = await error.getAttribute('id');
        expect(id).toBeTruthy();
        await expect(field).toHaveAttribute('aria-describedby', new RegExp(`(^|\\s)${id}(\\s|$)`));
        await expect(field).toHaveAccessibleDescription(/Enter a whole number from 0 to 10\./);
        await expect(field).toHaveAttribute('aria-invalid', 'true');
        // Past two frames and the moment the kit waits before it puts words on a line, any words
        // said as the page loaded would have been put there.
        await page.evaluate(
            () =>
                new Promise((done) =>
                    requestAnimationFrame(() =>
                        requestAnimationFrame(() => window.setTimeout(done, 300))
                    )
                )
        );
        expect(
            await page.evaluate(() => (window as { stepperWords?: string[] }).stepperWords)
        ).toEqual([]);
        await expect(live.locator('.dk-stepper-status')).toHaveText('');
        await live.locator('.dk-stepper-down').click();
        await expect(error).toBeHidden();
        await expect(field).not.toHaveAttribute('aria-invalid', 'true');
    });

    test('draws no app frame and no page that ends in a tab bar', async ({ page }) => {
        await page.goto('/controls/');
        await expect(page.locator('.dk-app, .dk-tabbar-page')).toHaveCount(0);
    });
});

test.describe('the app pieces page', () => {
    test('draws the frame and the tab bar as pictures, and the grids, raised panel, rows, tiles and table live', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const live = page.locator('.site-copy:not([inert])');
        await expect(live.locator('.dk-app, .dk-tabbar')).toHaveCount(0);
        await expect(page.locator('.site-copy[inert] .dk-app')).toHaveCount(6);
        // The raised panel leads to a page of the site, so it is live, shown in its own section
        // and in no screen, where it would repeat that section and the tiles'.
        await expect(live.locator('> .dk-panel-raised')).toHaveCount(1);
        await expect(page.locator('.site-copy[inert] > .dk-panel-raised')).toHaveCount(1);
        await expect(page.locator('.dk-app .dk-panel-raised')).toHaveCount(0);
        await expect(live.getByRole('group', { name: 'Cards in hand' })).toBeVisible();
        await expect(live.locator('.dk-rows')).toHaveCount(7);
        await expect(live.locator('.dk-rows-tiles > li > a.dk-row')).toHaveCount(3);
        // The cards that lead nowhere, each a heading over its details, with no link, in a list of
        // their own and in the list of pictures.
        await expect(
            live.locator('.dk-rows-tiles:not(.dk-rows-pictures-flush) > li > div.dk-row h4')
        ).toHaveCount(3);
        await expect(
            live.locator('.dk-rows-pictures-flush > li > div.dk-row > .dk-row-picture + * h4')
        ).toHaveCount(3);
        await expect(live.getByRole('table', { name: 'Scores by round' })).toBeVisible();
        // A toast is shown only in a picture of a screen, so no live one waits on the page.
        await expect(page.locator('.dk-toast:not([inert] *)')).toHaveCount(0);
    });

    test('says in words, outside its pictures, what a screen reader finds in each pictured state', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const pictured = page.locator('.site-state-pictured');
        expect(await pictured.count()).toBeGreaterThan(0);
        for (const state of await pictured.all()) {
            const name = await state.locator('.site-state-name').innerText();
            const words = state.locator(':scope > .site-state-says');
            await expect(words, name).toHaveCount(1);
            await expect(words, name).toBeVisible();
            expect((await words.innerText()).trim(), name).toMatch(/^\S.*\.$/);
            expect(await words.evaluate((element) => element.closest('[inert]')), name).toBeNull();
        }
    });

    test('leads from the button grid to its working copy on the behavior page, in its lead', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const lead = page.locator('section:has(> h2#button-grid) > .site-lead');
        await expect(lead.locator(`a[href="${BEHAVIOR}#arrow-keys-through-a-grid"]`)).toHaveCount(
            1
        );
    });

    test('leads from the raised panel to a page of the site', async ({ page }) => {
        await page.goto('/app-pieces/');
        const link = page
            .getByRole('group', { name: 'The one place to go next' })
            .locator('.dk-panel-raised a.dk-button');
        await expect(link).toHaveCount(1);
        await link.click();
        await expect(page).toHaveURL(TOGETHER);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('The pieces together');
    });

    test('takes away a removed row, shows the empty state once both are gone, and brings them back with Add a player', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        await page.evaluate(hear, { line: STATUS });
        /** The last words the status line said. */
        const said = () =>
            page.evaluate(() => (window as unknown as { heard: string[] }).heard.at(-1));
        const rows = page.getByRole('group', { name: 'Rows that each hold a button' });
        const players = rows.locator('.dk-rows > li');
        const empty = rows.locator('.dk-empty');
        await expect(players).toHaveCount(2);
        await expect(empty).toHaveCount(0);
        await rows.getByRole('button', { name: 'Remove Ana' }).click();
        await expect(players).toHaveCount(1);
        await expect(rows.getByRole('button', { name: 'Remove Ben' })).toBeFocused();
        await expect.poll(said).toBe('Ana removed.');
        await rows.getByRole('button', { name: 'Remove Ben' }).press('Enter');
        await expect(players).toHaveCount(0);
        await expect(empty).toHaveText('No players yet.Add a player');
        await expect(rows.getByRole('button', { name: 'Add a player' })).toBeFocused();
        await expect.poll(said).toBe('Ben removed. No players yet.');
        await rows.getByRole('button', { name: 'Add a player' }).click();
        await expect(empty).toHaveCount(0);
        await expect(players.locator('.dk-row-title')).toHaveText(['Ana', 'Ben']);
        await expect(rows.getByRole('button', { name: 'Remove Ana' })).toBeFocused();
        await expect.poll(said).toBe('Ana and Ben added.');
        // The empty list's own Add a player brings the same players, whose Remove empties it again.
        const nothing = page.getByRole('group', { name: 'A list with nothing in it yet' });
        await nothing.getByRole('button', { name: 'Add a player' }).click();
        await expect(nothing.locator('.dk-row-title')).toHaveText(['Ana', 'Ben']);
        await expect(nothing.getByRole('button', { name: 'Remove Ana' })).toBeFocused();
        await nothing.getByRole('button', { name: 'Remove Ana' }).click();
        await nothing.getByRole('button', { name: 'Remove Ben' }).click();
        await expect(nothing.locator('.dk-empty')).toHaveText('No players yet.Add a player');
        // The previews stay as they are drawn.
        await expect(page.locator('.site-other .dk-rows .dk-row > .dk-button')).toHaveCount(2);
    });

    test('writes what the keys enter into outputs named by their labels', async ({ page }) => {
        await page.goto('/app-pieces/');
        const pad = page.getByRole('group', { name: 'A pad of keys' });
        const toAdd = pad.getByRole('status', { name: 'Points to add' });
        const total = pad.getByRole('status', { name: 'Total' });
        await expect(toAdd).toHaveText('0');
        await expect(total).toHaveText('0');
        for (const key of ['1', '2', '3']) await pad.getByRole('button', { name: key }).click();
        await expect(toAdd).toHaveText('123');
        await pad.getByRole('button', { name: 'Delete' }).click();
        await expect(toAdd).toHaveText('12');
        await pad.getByRole('button', { name: 'Add', exact: true }).click();
        await expect(total).toHaveText('12');
        // The next key starts a new number, and Add adds it to the total.
        await pad.getByRole('button', { name: '3' }).click();
        await expect(toAdd).toHaveText('3');
        await pad.getByRole('button', { name: 'Add', exact: true }).click();
        await expect(total).toHaveText('15');
        // Delete takes the last figure, down to none.
        await pad.getByRole('button', { name: '3' }).click();
        await pad.getByRole('button', { name: 'Delete' }).click();
        await expect(toAdd).toHaveText('0');
        await expect(total).toHaveText('15');
        const tall = page.getByRole('group', { name: 'Tall keys, pressed at arm’s length' });
        const points = tall.getByRole('status', { name: 'Total' });
        await expect(points).toHaveText('0');
        await tall.getByRole('button', { name: '+5' }).click();
        await tall.getByRole('button', { name: '+10' }).click();
        await expect(points).toHaveText('15');
        // The previews stay as they are drawn.
        await expect(page.locator('.site-other output')).toHaveText(['0', '0', '0']);
    });

    test('clears the points to add once Add adds them, so neither Add again nor Delete counts them twice', async ({
        page,
    }) => {
        const pad = page.getByRole('group', { name: 'A pad of keys' });
        const toAdd = pad.getByRole('status', { name: 'Points to add' });
        const total = pad.getByRole('status', { name: 'Total' });
        /** Presses each key in turn. */
        const press = async (...keys: readonly string[]) => {
            for (const key of keys)
                await pad.getByRole('button', { name: key, exact: true }).click();
        };
        await page.goto('/app-pieces/');
        await press('1', '2', 'Add');
        await expect(toAdd).toHaveText('0');
        await press('Add');
        await expect(total).toHaveText('12');
        await page.goto('/app-pieces/');
        await press('1', '2', 'Add', 'Delete', '3', 'Add');
        await expect(total).toHaveText('15');
        await expect(toAdd).toHaveText('0');
    });

    test("gives the pictured toast's Undo what the kit's own toast gives a shown action", async ({
        page,
    }) => {
        /** The attributes of a toast's action, by name, as the page draws them. */
        const attributes = (action: Locator) =>
            action.evaluate((button) =>
                Object.fromEntries(
                    [...button.attributes].map(({ name, value }) => [name, value] as const)
                )
            );
        await page.goto('/controls/');
        await page.getByRole('button', { name: 'Save round 3' }).click();
        const kits = page.locator('.site-copy:not([inert]) .dk-toast-action');
        await expect(kits).toBeVisible();
        const kit = await attributes(kits);
        expect(kit['aria-keyshortcuts']).toBe('F8');
        await page.goto('/app-pieces/');
        const pictured = page.locator('.site-copy[inert] .dk-toast[data-shown] .dk-toast-action');
        expect(await pictured.count()).toBeGreaterThan(0);
        for (const action of await pictured.all()) {
            expect(await attributes(action)).toEqual(kit);
        }
    });

    test('runs each picture to its tile’s edges, with the gap the page sets wider than the usual one', async ({
        page,
    }) => {
        for (const width of [1280, 390, 320]) {
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/app-pieces/');
            const gaps = await page
                .locator('.site-copy:not([inert]) .dk-rows-tiles.dk-rows-columns')
                .evaluateAll((lists) =>
                    lists.map((list) => ({
                        flush: list.classList.contains('dk-rows-pictures-flush'),
                        gap: parseFloat(getComputedStyle(list).rowGap),
                    }))
                );
            const own = gaps.find(({ flush }) => flush)?.gap ?? 0;
            const usual = gaps.find(({ flush }) => !flush)?.gap ?? Infinity;
            expect(own, String(width)).toBeGreaterThan(usual);
            // A picture ends inside its tile's one pixel edge, at its top and both sides.
            const away = await page
                .locator('.site-copy .dk-rows-pictures-flush .dk-row')
                .evaluateAll((tiles) =>
                    tiles.map((tile) => {
                        const outer = tile.getBoundingClientRect();
                        const inner = tile
                            .querySelector('.dk-row-picture')
                            ?.getBoundingClientRect();
                        if (inner === undefined) return Infinity;
                        return Math.max(
                            Math.abs(inner.top - outer.top),
                            Math.abs(inner.left - outer.left),
                            Math.abs(inner.right - outer.right)
                        );
                    })
                );
            expect(away.length).toBeGreaterThan(0);
            expect(Math.max(...away), String(width)).toBeLessThan(2);
        }
    });

    test("draws each tile on a ground of the site's own, its words at 4.5 to 1 and its sign at 3 to 1", async ({
        page,
    }) => {
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.goto('/app-pieces/');
            const tiles = page.locator('.site-copy:not([inert]) .dk-rows-tiles > li > a.dk-row');
            await expect(tiles).toHaveCount(3);
            // Each tile's ground, which must be opaque, and each part's color laid over it, as hex.
            const drawn = await tiles.evaluateAll((all) => {
                const channels = (color: string) => {
                    const [r = 0, g = 0, b = 0, a = 1] = (
                        color.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []
                    ).map(Number);
                    return color.startsWith('color(srgb ')
                        ? [r * 255, g * 255, b * 255, a]
                        : [r, g, b, a];
                };
                const hex = (parts: readonly number[]) =>
                    `#${parts
                        .slice(0, 3)
                        .map((part) => Math.round(part).toString(16).padStart(2, '0'))
                        .join('')}`;
                const probe = document.body.appendChild(document.createElement('div'));
                probe.style.background = 'var(--dk-surface)';
                const surface = hex(channels(getComputedStyle(probe).backgroundColor));
                probe.remove();
                return all.map((tile) => {
                    const ground = channels(getComputedStyle(tile).backgroundColor);
                    const over = (selector: string) => {
                        const part = tile.querySelector(selector);
                        const [r = 0, g = 0, b = 0, a = 1] = channels(
                            part === null ? '' : getComputedStyle(part).color
                        );
                        return hex(
                            [r, g, b].map((value, at) => value * a + (ground[at] ?? 0) * (1 - a))
                        );
                    };
                    return {
                        name: tile.querySelector('.dk-row-title')?.textContent ?? '',
                        opaque: ground[3] === 1,
                        ground: hex(ground),
                        surface,
                        title: over('.dk-row-title'),
                        detail: over('.dk-row-detail'),
                        sign: over('.dk-row-sign'),
                    };
                });
            });
            for (const { name, opaque, ground, surface, title, detail, sign } of drawn) {
                const where = `${colorScheme}, ${name}`;
                expect(opaque, where).toBe(true);
                expect(ground, where).not.toBe(surface);
                expect(contrast(title, ground), `${where}, title`).toBeGreaterThanOrEqual(4.5);
                expect(contrast(detail, ground), `${where}, detail`).toBeGreaterThanOrEqual(4.5);
                expect(contrast(sign, ground), `${where}, sign`).toBeGreaterThanOrEqual(3);
            }
            expect(new Set(drawn.map(({ ground }) => ground)).size, colorScheme).toBe(3);
        }
    });

    test("pictures a shown toast with its buttons in their group, as the kit's own Toast draws them", async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const shown = page.locator('.site-copy[inert] .dk-toast[data-shown]');
        expect(await shown.count()).toBeGreaterThan(0);
        for (const toast of await shown.all()) {
            await expect(
                toast.locator(':scope > .dk-toast-buttons > .dk-toast-action')
            ).toHaveCount(1);
            await expect(toast.locator(':scope > .dk-toast-buttons > .dk-toast-close')).toHaveCount(
                1
            );
        }
    });

    test('shades the end edge of its table of scores, which scrolls on a phone', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        await page.goto('/app-pieces/');
        const frame = page
            .locator('.site-copy:not([inert])')
            .getByRole('region', { name: 'Scores by round' });
        await frame.scrollIntoViewIfNeeded();
        // The site sets no ground of its own on a frame, so the kit's shade is drawn under the
        // cells, sized by the frame's own scroll, where the browser ties an animation to one.
        const drawn = await frame.evaluate((element) => ({
            scrolls: element.scrollWidth > element.clientWidth,
            images: getComputedStyle(element).backgroundImage.split('gradient(').length - 1,
            sizes: getComputedStyle(element).backgroundSize,
            ties: CSS.supports('animation-timeline: scroll()'),
        }));
        expect(drawn.scrolls).toBe(true);
        if (drawn.ties) {
            expect(drawn.images).toBe(2);
            // At the start, the start's shade has no width and the end's has some.
            const [start, end = ''] = drawn.sizes.split(', ');
            expect(start).toBe('0px 100%');
            expect(end).toMatch(/^[\d.]+px 100%$/);
            expect(Number.parseFloat(end)).toBeGreaterThan(0);
        }
    });

    test('draws each screen as tall as what it holds in a box of its own, its bars inside it, and the page around them as a content page', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto('/app-pieces/');
        for (const screen of await page.locator('.site-copy > .dk-app').all()) {
            await expect(screen).toHaveCSS('overflow', 'clip');
        }
        // Each picture of a screen is as tall as what it holds, by the kit, its bar at its foot.
        for (const width of [320, 390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const pictures = await page
                .locator('.site-copy[inert] > :is(.dk-app, .dk-tabbar-page)')
                .all();
            expect(pictures.length, String(width)).toBeGreaterThan(0);
            for (const [index, picture] of pictures.entries()) {
                const at = `${String(width)}, picture ${String(index)}`;
                const drawn = await picture.evaluate((frame) => {
                    const box = frame.getBoundingClientRect();
                    const last = frame.lastElementChild?.getBoundingClientRect();
                    // A picture on a phone runs to its copy's sides and foot, drawing an edge at its
                    // top alone, so each edge is read for itself.
                    const style = getComputedStyle(frame);
                    const edge = parseFloat(style.borderBottomWidth);
                    const edges = parseFloat(style.borderTopWidth) + edge;
                    // The room the kit keeps under the body's last line for a toast floating over
                    // it, as that line's margin, so the toast never covers the line.
                    const words = frame.querySelector(
                        ':scope > .dk-app-body > :nth-last-child(1 of :not(.dk-visually-hidden, [hidden]))'
                    );
                    const floats = frame.querySelector('.dk-toast[data-shown]:not([data-row])');
                    return {
                        app: frame.matches('.dk-app'),
                        toastRoom:
                            floats && words ? parseFloat(getComputedStyle(words).marginBottom) : 0,
                        spare: box.height - frame.scrollHeight - edges,
                        foot: last ? box.bottom - edge - last.bottom : 0,
                        tall: box.height < window.innerHeight,
                    };
                });
                expect(Math.abs(drawn.spare), at).toBeLessThanOrEqual(1);
                expect(Math.abs(drawn.foot), at).toBeLessThanOrEqual(1);
                // A frame's body ends one padding below its words, with no room kept for lines a
                // picture cannot scroll to, but for the toast's where one floats over it.
                if (drawn.app) {
                    expect(
                        Math.abs(
                            (await footRoom(picture.locator(':scope > .dk-app-body'))) -
                                drawn.toastRoom
                        ),
                        at
                    ).toBeLessThanOrEqual(1);
                }
                expect(drawn.tall, at).toBe(true);
            }
        }
        for (const bar of await page.locator('.site-copy .dk-tabbar-page > .dk-tabbar').all()) {
            await expect(bar).toHaveCSS('position', 'static');
        }
        // The pictures are not the page's own, so the page keeps the browser's scroll room and
        // pull to refresh, and lines its header, content and footer up with a page that pictures
        // no frame.
        await expect(page.locator('html')).toHaveCSS('scroll-padding-bottom', 'auto');
        await expect(page.locator('html')).toHaveCSS('overscroll-behavior-y', 'auto');
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const starts = async (path: string) => {
                await page.goto(path);
                return page.evaluate(() =>
                    ['body > .dk-site-header', 'body > main', 'body > .dk-footer'].map(
                        (selector) =>
                            `${selector} ${getComputedStyle(document.querySelector(selector) ?? document.body).paddingLeft}`
                    )
                );
            };
            expect(await starts('/app-pieces/'), String(width)).toEqual(await starts('/controls/'));
        }
    });

    test("draws a screen at a phone's width from a 360 wide phone, its toast's buttons on its message's row", async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const screens = page.locator('.site-copy[inert] > .dk-app');
        const toasts = page.locator('.site-copy[inert] .dk-toast[data-shown]');
        /** Each screen's width, and whether each toast's buttons share its message's row. */
        const drawn = async () => ({
            widths: await screens.evaluateAll((all) =>
                all.map((screen) => screen.getBoundingClientRect().width)
            ),
            rows: await toasts.evaluateAll((all) =>
                all.map((toast) => {
                    const message = toast.querySelector('.dk-toast-message');
                    const buttons = toast.querySelector('.dk-toast-buttons');
                    if (!message || !buttons) return false;
                    return (
                        buttons.getBoundingClientRect().top < message.getBoundingClientRect().bottom
                    );
                })
            ),
        });
        // The kit's narrowest phone is 20rem wide, so a screen drawn narrower lays out as none
        // does. From 360 wide, a picture of one is at least that wide, its toast on one row.
        for (const width of [390, 360]) {
            await page.setViewportSize({ width, height: 900 });
            const { widths, rows } = await drawn();
            expect(widths.length, String(width)).toBeGreaterThan(0);
            for (const wide of widths) expect(wide, String(width)).toBeGreaterThanOrEqual(320);
            expect(rows.length, String(width)).toBeGreaterThan(0);
            expect(rows, String(width)).not.toContain(false);
        }
        // At 320 wide, the page's inset and the card's edges leave a picture of a screen under the
        // narrowest phone's width, so its toast's buttons wrap under the message. This records
        // what happens there rather than passing it: only a picture that ran to the screen's
        // edges would draw the app at 20rem on a 20rem phone.
        await page.setViewportSize({ width: 320, height: 900 });
        const { widths, rows } = await drawn();
        expect(widths.length).toBeGreaterThan(0);
        for (const wide of widths) expect(wide).toBeLessThan(320);
        expect(rows.length).toBeGreaterThan(0);
        expect(rows).not.toContain(true);
    });

    test('stands tall rows at the large target and plain rows of titles at the target', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const live = page.locator('.site-copy:not([inert])');
        await expect(live.locator('.dk-rows-tall .dk-row-detail')).toHaveCount(0);
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const drawn = await live
                .locator('.dk-rows:not(.dk-rows-tiles) .dk-row:not(:has(.dk-row-detail))')
                .evaluateAll((rows) =>
                    rows.map((row) => {
                        const tall = row.closest('.dk-rows-tall') !== null;
                        // Measured outside the row, so nothing the row lays out sizes the probe.
                        const probe = document.body.appendChild(document.createElement('div'));
                        probe.style.height = tall ? 'var(--dk-target-large)' : 'var(--dk-target)';
                        const target = probe.getBoundingClientRect().height;
                        probe.remove();
                        return { tall, height: row.getBoundingClientRect().height, target };
                    })
                );
            expect(drawn.filter(({ tall }) => tall).length, String(width)).toBeGreaterThan(0);
            expect(drawn.filter(({ tall }) => !tall).length, String(width)).toBeGreaterThan(0);
            for (const { tall, height, target } of drawn) {
                expect(
                    Math.abs(height - target),
                    `${String(width)}, tall ${String(tall)}`
                ).toBeLessThanOrEqual(0.5);
            }
        }
    });

    test("draws the Delete key's mark as the kit's icon, at its neighbors' size", async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const pad = page.locator('.site-copy:not([inert])').getByRole('group', { name: 'Score' });
        const key = pad.getByRole('button', { name: 'Delete', exact: true });
        await expect(key).toHaveCount(1);
        // A face that is an icon alone, drawn at the size the kit gives one, not the key's text's.
        await expect(key).toHaveClass(/(^|\s)dk-button-icon(\s|$)/);
        await expect(key.locator(':scope > svg.dk-icon[aria-hidden="true"]')).toHaveCount(1);
        await expect(key.locator(':scope > .dk-visually-hidden')).toHaveText('Delete');
        // No glyph of a font stands for the mark, drawn at whatever size and weight the font has.
        expect(
            await key.evaluate((button) =>
                [...button.childNodes]
                    .filter(
                        (node) =>
                            !(node instanceof SVGElement) &&
                            !(node instanceof HTMLElement && node.matches('.dk-visually-hidden'))
                    )
                    .map((node) => node.textContent?.trim())
                    .join('')
            )
        ).toBe('');
        const [drawn, beside] = await Promise.all([
            key.boundingBox(),
            pad.getByRole('button', { name: '3', exact: true }).boundingBox(),
        ]);
        expect(drawn?.width).toBeCloseTo(beside?.width ?? 0, 0);
        expect(drawn?.height).toBeCloseTo(beside?.height ?? 0, 0);
        const { icon, digits } = await key.evaluate((button) => ({
            icon: button.querySelector('svg')?.getBoundingClientRect().height ?? 0,
            digits: parseFloat(getComputedStyle(button).fontSize),
        }));
        expect(icon).toBeGreaterThan(digits);
    });

    test('flips a toggle in the grid, and leaves a plain key with no state', async ({ page }) => {
        await page.goto('/app-pieces/');
        const live = page.locator('.site-copy:not([inert])');
        const card = live.getByRole('group', { name: 'Cards in hand' }).getByRole('button', {
            name: '8',
        });
        await expect(card).toHaveAttribute('aria-pressed', 'false');
        await card.click();
        await expect(card).toHaveAttribute('aria-pressed', 'true');
        await expect(
            live.getByRole('group', { name: 'Score' }).locator('[aria-pressed]')
        ).toHaveCount(0);
    });
});

test.describe('the layouts page', () => {
    test("starts what every picture holds at one edge, and draws the content page's list with discs", async ({
        page,
    }) => {
        await page.goto('/layouts/');
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const drawn = await page.evaluate(() => ({
                // How far what comes first in each picture, its first heading or the picture of a
                // subject, starts from its frame's outer edge.
                starts: [...document.querySelectorAll('.site-state-pictured .site-copy')].map(
                    (copy) => {
                        const first = copy.querySelector(':is(h1, h2, .dk-subject > img)');
                        if (!first) return { name: 'a picture with no heading', start: NaN };
                        return {
                            name: first.textContent || first.getAttribute('alt'),
                            start: Math.round(
                                first.getBoundingClientRect().left -
                                    copy.getBoundingClientRect().left
                            ),
                        };
                    }
                ),
                markers: [...document.querySelectorAll('.site-copy .dk-page ul')].map(
                    (list) => getComputedStyle(list).listStyleType
                ),
            }));
            const at = `at ${String(width)}`;
            expect(drawn.starts.length, at).toBeGreaterThan(2);
            const first = drawn.starts[0]?.start ?? NaN;
            expect(
                drawn.starts.filter(({ start }) => !(Math.abs(start - first) <= 1)),
                at
            ).toEqual([]);
            expect(drawn.markers, at).toEqual(['disc', 'disc']);
        }
    });

    test('names each stack by its step, spaces it at that step, and draws a label over its value as a note', async ({
        page,
    }) => {
        await page.goto('/layouts/');
        const stacks = LAYOUTS.find(({ name }) => name === 'Stacks');
        if (!stacks) throw new Error('no stacks');
        for (const { name } of stacks.states) {
            const step = /(\d+(?:\.\d+)?)rem/.exec(name)?.[1];
            expect(step, `the step in ${name}`).toBeDefined();
            const gaps = await page
                .locator('.site-state', {
                    has: page.locator('.site-state-name', { hasText: name }),
                })
                .locator('.site-copy:not([inert]) > .dk-stack')
                .evaluate((stack) => {
                    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
                    const parts = [...stack.children];
                    return parts.slice(1).map((part, index) => {
                        const before = parts[index];
                        if (!before) return NaN;
                        return (
                            (part.getBoundingClientRect().top -
                                before.getBoundingClientRect().bottom) /
                            rem
                        );
                    });
                });
            expect(gaps.length, name).toBeGreaterThan(0);
            for (const gap of gaps) expect(gap, name).toBeCloseTo(Number(step), 2);
        }
        const pair = page
            .locator('.site-state', {
                has: page.locator('.site-state-name', { hasText: 'A label over its value' }),
            })
            .locator('.site-copy:not([inert]) > .dk-stack-pair');
        await expect(pair.locator('> :first-child')).toHaveClass(/\bdk-note\b/);
        await expect(pair.locator('> :last-child')).not.toHaveClass(/\bdk-note\b/);
    });

    test("starts what a pictured page opens with at the page's own inset, its copy keeping no room on its sides", async ({
        page,
    }) => {
        await page.goto('/layouts/');
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const drawn = await page.locator('.site-copy:has(> .dk-page)').evaluateAll((copies) =>
                copies.map((copy) => {
                    const held = copy.querySelector(':scope > .dk-page');
                    const first = held?.firstElementChild;
                    if (!held || !first) return { room: 'none', off: NaN };
                    const edge = copy.getBoundingClientRect().left + copy.clientLeft;
                    const inset = parseFloat(getComputedStyle(held).paddingInlineStart);
                    return {
                        room: getComputedStyle(copy).getPropertyValue('--site-copy-inline').trim(),
                        off: first.getBoundingClientRect().left - edge - inset,
                    };
                })
            );
            const at = `at ${String(width)}`;
            // The content page, and the subject's page on a wide screen and on a phone, each in both
            // themes.
            expect(drawn, at).toHaveLength(6);
            for (const { room, off } of drawn) {
                expect(room, at).toBe('0px');
                expect(off, at).toBeCloseTo(0, 1);
            }
        }
    });

    test('pictures a subject with its picture beside its facts, and above them on a phone', async ({
        page,
    }) => {
        await page.goto('/layouts/');
        // Where each subject's facts stand against its picture, and whether both fit its copy.
        const drawn = await page
            .locator('section:has(> #picture-beside-its-facts) .dk-subject')
            .evaluateAll((subjects) =>
                subjects.map((subject) => {
                    const picture = subject.querySelector('img')?.getBoundingClientRect();
                    const facts = subject.querySelector('.dk-stack')?.getBoundingClientRect();
                    if (picture === undefined || facts === undefined) return 'missing';
                    if (facts.left >= picture.right && Math.abs(facts.top - picture.top) < 2)
                        return 'beside';
                    return facts.top >= picture.bottom ? 'under' : 'neither';
                })
            );
        expect(drawn).toEqual(['beside', 'beside', 'under', 'under']);
    });

    test('keeps its dark part dark in both themes, and opens its panel in the colors of the page', async ({
        page,
    }) => {
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.goto('/layouts/');
            const parts = page.locator('section:has(> #dark-part) .dk-look-dark');
            await expect(parts).toHaveCount(2);
            const dark = (element: Element) => {
                const probe = element.appendChild(document.createElement('i'));
                probe.style.color = 'light-dark(rgb(255 255 255), rgb(0 0 0))';
                const color = getComputedStyle(probe).color;
                probe.remove();
                return color === 'rgb(0, 0, 0)';
            };
            expect(
                await parts.evaluateAll(
                    (all) => new Set(all.map((part) => getComputedStyle(part).backgroundColor)).size
                )
            ).toBe(1);
            for (const part of await parts.all()) expect(await part.evaluate(dark)).toBe(true);
            const live = page.locator('section:has(> #dark-part) .site-copy:not([inert])');
            const button = live.getByRole('button', { name: 'Color', exact: true });
            await button.focus();
            await page.keyboard.press('Enter');
            const panel = live.getByRole('group', { name: 'Filter by color' });
            await expect(panel).toBeVisible();
            expect(await panel.evaluate(dark), colorScheme).toBe(colorScheme === 'dark');
            await page.keyboard.press('Escape');
            await expect(button).toBeFocused();
            // Done at its end closes it too, for a visitor who cannot press outside it.
            await page.keyboard.press('Enter');
            await panel.getByRole('button', { name: 'Done' }).click();
            await expect(panel).toBeHidden();
            await expect(button).toBeFocused();
        }
    });

    test('gives the hero the one action the content page has, the accent button', async ({
        page,
    }) => {
        await page.goto('/layouts/');
        /** The accent links in both pictures of the layout that holds what the selector finds. */
        const actions = async (holder: string) => {
            const copies = page
                .locator('.site-state-pictured')
                .filter({ has: page.locator(holder) })
                .locator('.site-copy');
            await expect(copies, holder).toHaveCount(2);
            const found = copies.locator('a.dk-button.dk-button-accent');
            await expect(found, holder).toHaveCount(2);
            return found.allTextContents();
        };
        expect(await actions('.dk-band-hero')).toEqual(await actions('.dk-page > h1'));
    });
});

test.describe('the explainer pieces page', () => {
    test("draws each piece live, and the explainer's layout as a picture", async ({ page }) => {
        await page.goto('/explainer-pieces/');
        const live = page.locator('.site-copy:not([inert])');
        await expect(live.locator('.dk-steps')).toHaveCount(1);
        await expect(live.locator('.dk-panel')).toHaveCount(1);
        await expect(
            live.getByRole('table', { name: 'Orders a second under each strategy' })
        ).toBeVisible();
        await expect(
            live.getByRole('region', { name: 'The statement that holds the stock' })
        ).toBeVisible();
        // The layout, with its title, is pictured alone, so the page keeps its one live h1.
        await expect(live.locator('h1')).toHaveCount(0);
        await expect(page.locator('.site-copy[inert] .dk-explainer:has(> h1)')).toHaveCount(2);
    });

    test('draws each copy of a piece inside an explainer, its panel title at the body size', async ({
        page,
    }) => {
        await page.goto('/explainer-pieces/');
        for (const piece of ['.dk-steps', '.dk-panel', '.dk-table-scroll', 'pre.dk-code']) {
            await expect(page.locator(`.site-copy ${piece}`), piece).toHaveCount(2);
            await expect(
                page.locator(`.site-copy > .site-explained.dk-explainer > ${piece}`),
                piece
            ).toHaveCount(2);
        }
        // An explainer steps a panel's title down to the size of the panel's own text.
        for (const panel of await page.locator('.site-copy .dk-panel').all()) {
            const size = (selector: string) =>
                panel.locator(selector).evaluate((element) => getComputedStyle(element).fontSize);
            expect(await size('.dk-panel-title')).toBe(await size('p:not(.dk-panel-title)'));
        }
    });

    test("sets each piece at the explainer's inset from its card's edge, and no further", async ({
        page,
    }) => {
        for (const width of [1280, 390]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/explainer-pieces/');
            const insets = await page
                .locator('.site-copy > .site-explained')
                .evaluateAll((frames) =>
                    frames.map((frame) => {
                        const copy = frame.parentElement as HTMLElement;
                        const edge = copy.getBoundingClientRect().left + copy.clientLeft;
                        const piece = frame.firstElementChild?.getBoundingClientRect().left ?? 0;
                        return piece - edge - parseFloat(getComputedStyle(frame).paddingLeft);
                    })
                );
            expect(insets.length, String(width)).toBe(8);
            for (const inset of insets) expect(inset, String(width)).toBeCloseTo(0, 1);
        }
    });

    test("pictures the layout across a full-width card, down to a section's third heading", async ({
        page,
    }) => {
        await page.goto('/explainer-pieces/');
        const layout = page.locator('#the-layout ~ .site-states');
        await expect(layout).toHaveClass(/\bsite-states-wide\b/);
        await expect(layout.locator('.dk-explainer > section > h3')).toHaveCount(2);
    });

    test("reads a step's title and its note apart, here and on How it works", async ({ page }) => {
        await page.goto('/explainer-pieces/');
        expect(
            await page.locator('.site-copy:not([inert]) .dk-steps > li').first().textContent()
        ).toBe('The order names a product. It says how many it wants.');
        await page.goto(ABOUT);
        expect(await page.locator('.dk-steps > li').first().textContent()).toMatch(
            /^The theme script runs first\. Inline /
        );
    });

    test('links to How it works, which names it and links back', async ({ page }) => {
        await page.goto('/explainer-pieces/');
        await expect(
            page.getByRole('main').getByRole('link', { name: 'How design-kit works' })
        ).toHaveAttribute('href', ABOUT);
        await page.goto(ABOUT);
        await expect(
            page.getByRole('main').getByRole('link', { name: 'Explainer pieces' })
        ).toHaveAttribute('href', `${BASE}explainer-pieces/`);
    });
});

test.describe('what the tests check', () => {
    /**
     * The pages that show the kit's pieces, each section of which lists the tests that hold it:
     * every page in the site's menu but the landing page.
     */
    const SHOWN = ROUTES.filter(({ nav }) => nav !== null).map(({ path }) => path);

    test('lists under each section the files of the tests that hold it, and shows each group once', async ({
        page,
    }) => {
        const shown: string[] = [];
        for (const path of SHOWN) {
            await page.goto(path);
            const sections = page.locator('main > section:has(> h2)');
            expect(await sections.count(), path).toBeGreaterThan(0);
            for (const section of await sections.all()) {
                const group = (await section.locator('> h2').textContent()) ?? '';
                shown.push(group);
                const panel = section.locator('> details.site-held');
                await expect(panel, `${path} ${group}`).toHaveCount(1);
                const held = HELD[group as keyof typeof HELD];
                expect(held, `${path} ${group} is a group the tests are listed for`).toBeDefined();
                await expect(panel.locator('li > a')).toHaveText(held);
            }
        }
        expect(shown.toSorted()).toEqual(Object.keys(HELD).toSorted());
    });

    test('names each file the tests are in, and links it at the commit the page was built at', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const sha = BUILT_AT;
        expect(sha).toMatch(/^[0-9a-f]{40}$/);
        const panel = page.locator('section:has(> h2#buttons) > details.site-held');
        await panel.locator('> summary').click();
        await expect(panel.getByRole('link')).toHaveText(HELD.Buttons);
        for (const [index, file] of HELD.Buttons.entries()) {
            await expect(panel.getByRole('link').nth(index)).toHaveAttribute(
                'href',
                `${SOURCE}/blob/${sha}/packages/design-kit/${file}`
            );
        }
    });

    test('names the panel by its group for a screen reader, and keeps it closed until opened', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const panel = page.locator('section:has(> h2#buttons) > details.site-held');
        await expect(panel.locator('> summary')).toHaveAccessibleName(
            'What the tests check for Buttons'
        );
        await expect(page.locator('details.site-held[open]')).toHaveCount(0);
        await expect(panel.locator('li').first()).toBeHidden();
        await panel.locator('> summary').click();
        await expect(panel.locator('li').first()).toBeVisible();
    });
});

test("gives every page the kit's icon, for a tab, a phone's home screen and a browser that takes no SVG icon", async ({
    page,
}) => {
    const served = new Map<string, { type: string; body: Buffer }>();
    for (const path of PAGES) {
        await page.goto(path);
        const icons = await page
            .locator('head link[rel~="icon"], head link[rel="apple-touch-icon"]')
            .evaluateAll((links) =>
                links.map(
                    (link) => [link.getAttribute('rel'), (link as HTMLLinkElement).href] as const
                )
            );
        expect(
            icons.map(([rel, href]) => `${rel ?? ''} ${new URL(href).pathname}`),
            path
        ).toEqual([
            'icon /favicon.ico',
            'icon /favicon.svg',
            'apple-touch-icon /apple-touch-icon.png',
        ]);
        for (const [, href] of icons) {
            if (served.has(href)) continue;
            const response = await page.request.get(href);
            expect(response.status(), href).toBe(200);
            served.set(href, {
                type: (response.headers()['content-type'] ?? '').split(';')[0] ?? '',
                body: await response.body(),
            });
        }
    }
    const file = (name: string) => {
        const found = [...served].find(([href]) => new URL(href).pathname.endsWith(name));
        expect(found, name).toBeDefined();
        return found?.[1] ?? { type: '', body: Buffer.alloc(0) };
    };
    // The `.ico` holds one image of the size its link claims, its width and height a byte each.
    const ico = file('/favicon.ico');
    expect(ico.type).toBe('image/x-icon');
    expect([ico.body.readUInt16LE(4), ico.body[6], ico.body[7]]).toEqual([1, 32, 32]);
    const svg = file('/favicon.svg');
    expect(svg.type).toBe('image/svg+xml');
    expect(svg.body.toString('utf8')).toMatch(/^<svg [^>]*viewBox="0 0 32 32"/);
    // A PNG gives its width and height first, after its signature and the header's length and name.
    const touch = file('/apple-touch-icon.png');
    expect(touch.type).toBe('image/png');
    expect([touch.body.readUInt32BE(16), touch.body.readUInt32BE(20)]).toEqual([180, 180]);
    // Both are drawn from the SVG in its light colors, so each one's ground, above the tiles, is
    // the SVG's light accent. The `.ico`'s image is a PNG, at the offset its entry gives.
    const accent = /\.ground\s*\{\s*fill:\s*#([0-9a-f]{6})/i.exec(svg.body.toString('utf8'))?.[1];
    expect(accent, "the SVG's light accent").toBeDefined();
    const ground = (png: Buffer, size: number) =>
        page.evaluate(
            async ({ data, x, y }) => {
                const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
                const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
                const canvas = new OffscreenCanvas(image.width, image.height);
                const context = canvas.getContext('2d');
                context?.drawImage(image, 0, 0);
                return [...(context?.getImageData(x, y, 1, 1).data.slice(0, 3) ?? [])];
            },
            { data: png.toString('base64'), x: size / 2, y: Math.round(size / 16) }
        );
    const rgb = Buffer.from(accent ?? '', 'hex');
    const offset = ico.body.readUInt32LE(18);
    for (const [name, pixel] of [
        [
            'favicon.ico',
            await ground(ico.body.subarray(offset, offset + ico.body.readUInt32LE(14)), 32),
        ],
        ['apple-touch-icon.png', await ground(touch.body, 180)],
    ] as const) {
        expect(
            pixel.every((value, at) => Math.abs(value - (rgb[at] ?? -9)) <= 2),
            `${name} drawn in ${String(pixel)}, not the accent #${accent ?? ''}`
        ).toBe(true);
    }
});

test('every link within the site leads to one of its pages, and to an id on it', async ({
    page,
}) => {
    // Every link outside the inert copies, gathered from every page first, so each page a link
    // leads to is loaded once. The pages of releases after the first are the site's pages too.
    const pages: readonly string[] = [...PAGES, ...LATER_RELEASES];
    const targets = new Map<string, Set<string>>();
    const broken: string[] = [];
    for (const path of pages) {
        await page.goto(path);
        const own = new URL(page.url()).origin;
        const links = await page
            .locator('a[href]')
            .evaluateAll((all) =>
                all
                    .filter((link) => link.closest('[inert]') === null)
                    .map((link) => (link as HTMLAnchorElement).href)
            );
        for (const href of links) {
            const url = new URL(href);
            if (url.origin !== own) continue;
            if (!pages.includes(url.pathname)) {
                broken.push(`${path}: ${href}`);
                continue;
            }
            const ids = targets.get(url.pathname) ?? new Set<string>();
            if (url.hash !== '') ids.add(decodeURIComponent(url.hash.slice(1)));
            targets.set(url.pathname, ids);
        }
    }
    for (const [path, ids] of targets) {
        await page.goto(path);
        // An id inside an inert copy is no place a link can take a reader.
        const missing = await page.evaluate(
            (wanted) =>
                // Missing when no element has the id, which gives undefined, or one inside an
                // inert copy has it, which gives that copy. Only a target outside every copy gives
                // null.
                wanted.filter((id) => document.getElementById(id)?.closest('[inert]') !== null),
            [...ids]
        );
        broken.push(...missing.map((id) => `${path}#${id}`));
    }
    expect(broken).toEqual([]);
});

test.describe('the pages of releases', () => {
    /** A page's sentence as it reads, its code spans' backticks dropped. */
    const read = (sentence: string) => sentence.replaceAll('`', '');

    test('are paged from the pinned version down, more than one page of them', () => {
        expect(RELEASE_PAGES[0]?.releases[0]?.version).toBe(PINNED);
        expect(RELEASE_PAGES.length).toBeGreaterThan(1);
    });

    for (const release of RELEASE_PAGES) {
        test(`${release.path} lists its versions, each with its sentence and its notes, and a row of page numbers`, async ({
            page,
        }) => {
            await page.goto(release.path);
            await expect(page).toHaveTitle(release.title);
            await expect(page.getByRole('heading', { level: 1 })).toHaveText(release.heading);
            expect(release.heading).toBe(
                `Releases, page ${String(release.number)} of ${String(release.total)}`
            );
            const first = release.releases[0]?.version ?? '';
            const last = release.releases.at(-1)?.version ?? '';
            await expect(page.locator('main > .dk-lead')).toHaveText(
                `The first sentence of what changed in each version of design-kit, from its changelog, with a link to its full notes on GitHub. ${first === last ? `Version ${first}` : `Versions ${first} to ${last}`}, newest first.`
            );
            const sections = page.locator('main > section');
            await expect(sections).toHaveCount(release.releases.length);
            for (const [index, { version, tag, sentence }] of release.releases.entries()) {
                const section = sections.nth(index);
                await expect(section.getByRole('heading', { level: 2 })).toHaveText(version);
                await expect(section.getByRole('heading', { level: 2 })).toHaveId(tag);
                await expect(section.locator('> p').first()).toHaveText(read(sentence));
                await expect(
                    section.getByRole('link', {
                        name: `The notes for ${version} on GitHub`,
                        exact: true,
                    })
                ).toHaveAttribute('href', `${SOURCE}/releases/tag/${tag}`);
            }
            // The row is the main's one navigation, after the last version.
            const navigations = page.getByRole('main').getByRole('navigation');
            await expect(navigations).toHaveCount(1);
            const row = page.getByRole('navigation', { name: 'Release pages', exact: true });
            await expect(page.locator('main > :last-child')).toHaveAttribute(
                'aria-label',
                'Release pages'
            );
            await expect(row).toHaveClass('dk-page-numbers');
            // The row shows the numbers the kit's window gives, and a gap with its words for each
            // run of pages it leaves out.
            const shown = pageWindow(release.number, release.total);
            const shownNumbers = shown.filter((each) => typeof each === 'number');
            const numbers = row.getByRole('link');
            await expect(numbers).toHaveCount(shownNumbers.length);
            for (const [index, number] of shownNumbers.entries()) {
                const link = numbers.nth(index);
                await expect(link).toHaveAccessibleName(`Page ${String(number)}`);
                await expect(link).toHaveText(String(number));
                await expect(link).toHaveAttribute('href', RELEASE_PAGES[number - 1]?.path ?? '');
                await expect(link).toHaveClass('dk-button');
                if (number === release.number)
                    await expect(link).toHaveAttribute('aria-current', 'page');
                else await expect(link).not.toHaveAttribute('aria-current');
            }
            await expect(row.locator('.dk-page-gap')).toHaveText(
                shown
                    .filter((each) => typeof each !== 'number')
                    .map(([from, to]) =>
                        from === to
                            ? `Page ${String(from)} skipped`
                            : `Pages ${String(from)} to ${String(to)} skipped`
                    )
            );
        });
    }

    test('lists every version once across the pages, in the order the changelog holds them', async ({
        page,
    }) => {
        const shown: string[] = [];
        for (const { path } of RELEASE_PAGES) {
            await page.goto(path);
            shown.push(...(await page.locator('main > section > h2').allTextContents()));
        }
        expect(shown).toEqual(
            RELEASE_PAGES.flatMap(({ releases }) => releases.map(({ version }) => version))
        );
        expect(new Set(shown).size).toBe(shown.length);
    });

    test('gives page 2 and the last page the head of the first but for their title and description', async ({
        request,
    }) => {
        /** A page's head as the server sends it, its title and description taken out. */
        const headOf = async (path: string) => {
            const html = await (await request.get(path)).text();
            const head = /<head>([\s\S]*)<\/head>/.exec(html)?.[1] ?? '';
            expect(head, path).toContain('Content-Security-Policy');
            return head
                .replace(/<title>[^<]*<\/title>/, '')
                .replace(/<meta name="description" content="[^"]*" \/>/, '');
        };
        const first = await headOf(RELEASES);
        for (const path of [RELEASE_PAGES[1]?.path, RELEASE_PAGES.at(-1)?.path]) {
            expect(await headOf(path ?? ''), path).toBe(first);
        }
    });

    test('follows a number to its page by the keyboard', async ({ page }) => {
        await page.goto(RELEASE_PAGES[1]?.path ?? '');
        await page.getByRole('link', { name: 'Page 3', exact: true }).focus();
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(RELEASE_PAGES[2]?.path ?? '');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
            RELEASE_PAGES[2]?.heading ?? ''
        );
    });

    test.describe(() => {
        test.use({ javaScriptEnabled: false });

        test('leads from page to page with no script', async ({ page }) => {
            await page.goto(RELEASES);
            await page.getByRole('link', { name: 'Page 2', exact: true }).click();
            await expect(page).toHaveURL(RELEASE_PAGES[1]?.path ?? '');
            await expect(page.getByRole('link', { name: 'Page 2', exact: true })).toHaveAttribute(
                'aria-current',
                'page'
            );
            await page.getByRole('link', { name: 'Page 1', exact: true }).click();
            await expect(page).toHaveURL(RELEASES);
            await expect(page.getByRole('heading', { level: 1 })).toHaveText(
                RELEASE_PAGES[0]?.heading ?? ''
            );
        });
    });

    // Each theme and width is a test of its own, so each audit has its own time. The first page
    // is audited with every route.
    for (const colorScheme of ['light', 'dark'] as const) {
        for (const width of [390, 1280]) {
            test(`the last page has no audit findings, in the ${colorScheme} theme at ${String(width)} wide`, async ({
                page,
            }) => {
                await page.emulateMedia({ colorScheme });
                await page.setViewportSize({ width, height: 900 });
                await page.goto(RELEASE_PAGES.at(-1)?.path ?? '');
                await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
                const results = await new AxeBuilder({ page }).analyze();
                expect(results.violations.map((violation) => violation.id)).toEqual([]);
            });
        }
    }

    test('wraps the row inside the column, a section’s step under the last version, at 320 wide and twice the text size', async ({
        page,
    }) => {
        await textSize(page, 2);
        await page.setViewportSize({ width: 320, height: 900 });
        for (const { path } of RELEASE_PAGES) {
            await page.goto(path);
            expect(await sideways(page), path).toBe(0);
            const drawn = await page.evaluate(() => {
                const main = document.querySelector('main');
                const row = document.querySelector('main > nav[aria-label="Release pages"]');
                const section = row?.previousElementSibling;
                if (!main || !row || section?.localName !== 'section') throw new Error('no row');
                const probe = main.appendChild(document.createElement('div'));
                probe.style.height = 'var(--dk-space-7)';
                const step = probe.getBoundingClientRect().height;
                probe.remove();
                const column = main.getBoundingClientRect();
                const style = getComputedStyle(main);
                const box = row.getBoundingClientRect();
                const lines = new Set(
                    [...row.querySelectorAll('a')].map((link) =>
                        Math.round(link.getBoundingClientRect().top)
                    )
                );
                return {
                    step,
                    gap: box.top - section.getBoundingClientRect().bottom,
                    left: box.left - (column.left + Number.parseFloat(style.paddingLeft)),
                    right: column.right - Number.parseFloat(style.paddingRight) - box.right,
                    overflow: row.scrollWidth - row.clientWidth,
                    lines: lines.size,
                };
            });
            expect(drawn.step, path).toBeGreaterThan(0);
            expect(drawn.gap, path).toBeCloseTo(drawn.step, 0);
            expect(drawn.left, path).toBeGreaterThanOrEqual(-0.5);
            expect(drawn.right, path).toBeGreaterThanOrEqual(-0.5);
            expect(drawn.overflow, path).toBe(0);
            expect(drawn.lines, path).toBeLessThanOrEqual(3);
        }
    });

    test('is led to by Releases in the footer, marked as the page on the first page alone', async ({
        page,
    }) => {
        for (const path of [RELEASES, RELEASE_PAGES[1]?.path ?? '', PRIVACY, BASE]) {
            await page.goto(path);
            const links = page.locator('body > .dk-footer > p').first().getByRole('link');
            await expect(links.nth(-2), path).toHaveText('Package on npm');
            const releases = links.last();
            await expect(releases, path).toHaveText('Releases');
            await expect(releases, path).toHaveAttribute('href', RELEASES);
            if (path === RELEASES)
                await expect(releases, path).toHaveAttribute('aria-current', 'page');
            else await expect(releases, path).not.toHaveAttribute('aria-current');
        }
    });
});

test.describe('the explainer', () => {
    test('marks itself the current page, and leads back to the site', async ({ page }) => {
        await page.goto(ABOUT);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.getByRole('link', { name: 'See every control' })).toHaveAttribute(
            'href',
            `${BASE}controls/`
        );
        await expect(
            page.getByRole('contentinfo').getByRole('link', { name: 'How it works' })
        ).toHaveAttribute('aria-current', 'page');
        await expect(page.getByRole('banner').locator('.dk-site-brand')).toHaveAttribute(
            'href',
            '/'
        );
        // The theme is chosen at the top of the page, as on every other page, so the footer holds
        // no switch of its own.
        await expect(ownSwitch(page)).toBeVisible();
        await expect(page.locator('body > .dk-footer .dk-theme-switch')).toHaveCount(0);
        const headings = page.locator('main.dk-explainer > section > h2');
        expect(await headings.count()).toBeGreaterThan(0);
        await expect(headings.and(page.locator(':not([id])'))).toHaveCount(0);
    });

    test("is where every other page's footer says how it works", async ({ page }) => {
        for (const path of PAGES.filter((each) => each !== ABOUT)) {
            await page.goto(path);
            // The page's own footer, not a picture of one on the page chrome page.
            const links = page
                .locator('body > .dk-footer')
                .getByRole('link', { name: 'How it works' });
            await expect(links, path).toHaveCount(1);
            await expect(links, path).toHaveAttribute('href', ABOUT);
        }
    });

    test('says how to set the kit up, before what happens as a page loads', async ({ page }) => {
        await page.goto(ABOUT);
        const headings = await page
            .locator('main.dk-explainer > section > h2')
            .evaluateAll((all) => all.map((heading) => heading.id));
        expect(headings.slice(0, 2)).toEqual(['setup', 'loading']);
        await expect(page.locator('section:has(> #setup) code').first()).toHaveText(
            'npm install --save-exact @jasonsdevspace/design-kit'
        );
    });

    test("says who made design-kit, with links to the maker's GitHub profile and the portfolio's page on it", async ({
        page,
    }) => {
        await page.goto(ABOUT);
        const section = page.locator('section:has(> #who)');
        await expect(section.getByRole('heading', { name: 'Who made it' })).toBeVisible();
        await expect(section.getByRole('link', { name: 'his GitHub profile' })).toHaveAttribute(
            'href',
            'https://github.com/jasonsdevspace'
        );
        await expect(
            section.getByRole('link', { name: 'his portfolio’s page on design-kit' })
        ).toHaveAttribute('href', 'https://jasonsdevspace.com/projects/design-kit/');
    });
});

test.describe("the site's header", () => {
    test("opens each page with the site's icon and the name, linked to the landing page", async ({
        page,
    }) => {
        for (const { path } of ROUTES) {
            await page.goto(path);
            const brand = page.getByRole('link', { name: 'design-kit', exact: true });
            await expect(brand, path).toHaveAttribute('href', BASE);
            await expect(brand.locator('.site-mark'), path).toHaveAttribute('aria-hidden', 'true');
            await expect(brand.locator('.site-mark'), path).toBeVisible();
            // The mark is the site's icon, drawn rather than written, so the name is all it reads.
            await expect(brand.locator('.site-mark svg'), path).toBeVisible();
            await expect(brand.locator('.site-mark'), path).toHaveText('');
        }
    });

    test("names the site's links apart from its brand link, so the name is not heard twice", async ({
        page,
    }) => {
        await page.goto('/');
        const brand = (await page.locator('.dk-site-brand').evaluate((link) => link.textContent))
            .trim()
            .toLowerCase();
        const name = (
            (await page.locator('.dk-site-header > nav').getAttribute('aria-label')) ?? ''
        )
            .trim()
            .toLowerCase();
        // Neither name holds the other, so a screen reader moving by landmark hears two names.
        expect(name).not.toBe('');
        expect(brand).not.toContain(name);
        expect(name).not.toContain(brand);
        expect(name).not.toMatch(/design[- ]kit/);
    });

    test('draws the pages as tabs, the current one filled and marked as the page, and none on a page the menu leaves out', async ({
        page,
    }) => {
        for (const { path, nav } of ROUTES) {
            await page.goto(path);
            // The page's own header, not the pictures of one on the page chrome page.
            const tabs = page
                .getByRole('banner')
                .getByRole('navigation', { name: 'Site', exact: true })
                .getByRole('list')
                .getByRole('link');
            const drawn = await tabs.evaluateAll((links) =>
                links.map((link) => ({
                    current: link.getAttribute('aria-current') === 'page',
                    filled: getComputedStyle(link).backgroundColor !== 'rgba(0, 0, 0, 0)',
                    round: parseFloat(getComputedStyle(link).borderTopLeftRadius) >= 12,
                    name: link.textContent.trim(),
                }))
            );
            expect(
                drawn.filter(({ current }) => current).map(({ name }) => name),
                path
            ).toEqual(nav === null ? [] : [nav]);
            expect(
                drawn.filter(({ current, filled }) => current !== filled),
                path
            ).toEqual([]);
            expect(
                drawn.filter(({ round }) => !round),
                path
            ).toEqual([]);
            // The landing page, which no pill names, is marked current on the brand that leads
            // to it, so the header always says where the visitor is.
            const brand = page.getByRole('banner').locator('.dk-site-brand');
            if (path === BASE) await expect(brand, path).toHaveAttribute('aria-current', 'page');
            else await expect(brand, path).not.toHaveAttribute('aria-current');
        }
    });

    test('names the page chrome page in full, and puts the pages behind the Menu button on a phone, at the text size and at twice it, closing them as focus leaves', async ({
        page,
    }) => {
        await page.goto('/');
        const header = page.getByRole('banner');
        const nav = header.getByRole('navigation', { name: 'Site', exact: true });
        await expect(nav.getByRole('link', { name: 'Page chrome', exact: true })).toHaveAttribute(
            'href',
            `${BASE}page-chrome/`
        );
        // The tools come before the nav, so the keyboard meets them in the order they are drawn.
        expect(
            await header.evaluate((banner) => [...banner.children].map((part) => part.localName))
        ).toEqual(['a', 'section', 'nav']);
        const button = nav.getByRole('button', { name: 'Menu', exact: true });
        const links = nav.getByRole('link');
        await expect(button).toBeHidden();
        await expect(links.first()).toBeVisible();
        await page.setViewportSize({ width: 390, height: 900 });
        for (const scale of [1, 2]) {
            const at = `at text ${String(scale)}`;
            await textSize(page, scale);
            await page.goto('/');
            await expect(button, at).toBeVisible();
            await expect(links.first(), at).toBeHidden();
            await button.click();
            await expect(links.first(), at).toBeVisible();
            // Tab past the last page closes the list, which design-kit's script does.
            await button.focus();
            for (let step = 0; step <= NAMED.length; step++) await page.keyboard.press('Tab');
            await expect(links.first(), at).toBeHidden();
            await expect(button, at).not.toBeFocused();
        }
    });

    test("shows every page's pill in view from 40rem, where the header stops folding", async ({
        page,
    }) => {
        for (const [width, folds] of [
            [639, true],
            [640, false],
            [768, false],
        ] as const) {
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/explainer-pieces/');
            const at = `at ${String(width)}`;
            const nav = page.getByRole('banner').getByRole('navigation', { name: 'Site' });
            await expect(nav.getByRole('button', { name: 'Menu' })).toBeVisible({ visible: folds });
            // By role, so a page out of sight is not counted.
            if (folds) await expect(nav.getByRole('link'), at).toHaveCount(0);
            else await expect(nav.getByRole('link'), at).toHaveText(NAMED);
            expect(await sideways(page), at).toBe(0);
        }
    });

    for (const scripted of [true, false])
        test.describe(() => {
            test.use({ javaScriptEnabled: scripted });

            test(`opens a list of every page inside a phone's screen, each a thumb's size, from a header with nothing cut off, with script ${scripted ? 'on' : 'off'}`, async ({
                page,
            }) => {
                for (const width of [320, 390]) {
                    await page.setViewportSize({ width, height: 800 });
                    for (const path of ['/', '/explainer-pieces/']) {
                        await page.goto(path);
                        const at = `${path} at ${String(width)}`;
                        const banner = page.getByRole('banner');
                        const nav = banner.getByRole('navigation', { name: 'Site', exact: true });
                        const menu = nav.getByRole('button', { name: 'Menu', exact: true });
                        await expect(menu, at).toBeVisible();
                        // By role, so a page out of sight is not counted.
                        await expect(nav.getByRole('link'), at).toHaveCount(0);
                        if (scripted) await expect(ownSwitch(page), at).toBeVisible();
                        const drawn = await banner.evaluate((header) => {
                            const outer = header.getBoundingClientRect();
                            const parts = [
                                '.dk-site-brand',
                                '.dk-theme-switch-button',
                                '.dk-theme-switch-noscript',
                                '.dk-site-pages-button',
                            ]
                                .flatMap((part) => [...header.querySelectorAll<HTMLElement>(part)])
                                .filter(
                                    (part) =>
                                        !part.closest('[inert]') && part.checkVisibility() === true
                                );
                            const boxes = parts.map((part) => part.getBoundingClientRect());
                            // Parts whose middles are on one line share a row.
                            const rows: number[] = [];
                            for (const { top, bottom } of boxes) {
                                const middle = (top + bottom) / 2;
                                if (!rows.some((row) => Math.abs(row - middle) <= 4))
                                    rows.push(middle);
                            }
                            return {
                                parts: parts.length,
                                rows: rows.length,
                                outside: boxes.filter(
                                    (box) =>
                                        box.left < 0 ||
                                        box.right > innerWidth ||
                                        box.top < outer.top ||
                                        box.bottom > outer.bottom
                                ).length,
                                cut: parts.filter((part) => part.scrollWidth > part.clientWidth + 1)
                                    .length,
                            };
                        });
                        // The brand, the switch or the line in its place, and the button.
                        expect(drawn, at).toMatchObject({ parts: 3, outside: 0, cut: 0 });
                        // The line in the switch's place may take rows of its own.
                        if (scripted)
                            expect(drawn.rows, at).toBeLessThanOrEqual(width < 360 ? 2 : 1);
                        expect(await sideways(page), at).toBe(0);
                        await menu.click();
                        await expect(nav.getByRole('link'), at).toHaveText(NAMED);
                        await expect(nav.locator('[aria-current="page"]'), at).toHaveCount(
                            path === '/' ? 0 : 1
                        );
                        const open = await nav.locator('.dk-pills').evaluate((list) => {
                            const links = [...list.querySelectorAll('a')].map((link) =>
                                link.getBoundingClientRect()
                            );
                            return {
                                outside: links.filter(
                                    (box) =>
                                        box.left < 0 ||
                                        box.right > innerWidth ||
                                        box.top < 0 ||
                                        box.bottom > innerHeight
                                ).length,
                                short: links.filter((box) => box.height < 44).length,
                                scrolls: list.scrollWidth > list.clientWidth + 1,
                            };
                        });
                        expect(open, at).toEqual({ outside: 0, short: 0, scrolls: false });
                        const button = await menu.boundingBox();
                        expect(button?.height, at).toBeGreaterThanOrEqual(44);
                        expect(await sideways(page), at).toBe(0);
                    }
                }
            });
        });

    test("opens the switch's list inside the screen on a small phone, at the text size and at twice it", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 900 });
        for (const scale of [1, 2]) {
            await textSize(page, scale);
            await page.goto('/');
            await ownSwitch(page).locator('.dk-theme-switch-button').click();
            const list = ownSwitch(page).locator('.dk-theme-switch-choices');
            await expect(list.getByRole('radio', { name: 'Dark' })).toBeVisible();
            const box = await list.evaluate((element) => {
                const { left, right, top, bottom } = element.getBoundingClientRect();
                return { left, right, top, bottom, width: innerWidth };
            });
            const at = `at text ${String(scale)}`;
            expect(box.left, at).toBeGreaterThanOrEqual(0);
            expect(box.right, at).toBeLessThanOrEqual(box.width);
            expect(box.bottom, at).toBeGreaterThan(box.top);
            expect(await sideways(page), at).toBe(0);
        }
    });

    test("leaves room at the pills' sides for the kit's focus ring, and clips none of it", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const room = await page.locator('.dk-site-header .dk-pills').evaluate((list) => {
            const style = getComputedStyle(list);
            const root = getComputedStyle(document.documentElement);
            // The kit sets its ring in pixels, the line and the gap outside the box it rings.
            const ring =
                parseFloat(root.getPropertyValue('--dk-ring-width')) +
                parseFloat(root.getPropertyValue('--dk-ring-offset'));
            // The row keeps the ring's room at its sides, and above and below the ring reaches
            // into the header's own space, which nothing between the row and the page clips.
            const sides = [style.paddingLeft, style.paddingRight]
                .map(parseFloat)
                .every((padding) => padding >= ring - 0.5);
            const clipped = [];
            for (let at: Element | null = list; at && at !== document.body; at = at.parentElement) {
                const { overflowX, overflowY } = getComputedStyle(at);
                if (overflowX !== 'visible' || overflowY !== 'visible') clipped.push(at.className);
            }
            return { sides, clipped };
        });
        expect(room).toEqual({ sides: true, clipped: [] });
    });

    test('shows the chosen theme, the current page and the chosen tab in forced colors', async ({
        page,
    }) => {
        await page.goto('/controls/');
        await forceColors(page);
        for (const chosen of [
            '.dk-theme-switch-choice > input:checked + span',
            'a.dk-pill[aria-current="page"]',
            '.dk-tab[aria-selected="true"]',
        ]) {
            const found = page.locator(chosen);
            expect(await found.count(), chosen).toBeGreaterThan(0);
            // Each beside the selection's color where it sits, since a copy in the other theme
            // takes that scheme's. Polled, since a ground still easing from the author's color is
            // drawn in the forced one at the author's alpha until it arrives.
            await expect
                .poll(
                    () =>
                        found.evaluateAll((all) =>
                            all.map((element) => {
                                const probe = document.createElement('span');
                                probe.style.backgroundColor = 'Highlight';
                                element.after(probe);
                                const selection = getComputedStyle(probe).backgroundColor;
                                probe.remove();
                                return getComputedStyle(element).backgroundColor === selection;
                            })
                        ),
                    { message: chosen }
                )
                .not.toContain(false);
        }
    });
});

/**
 * The page's ground in each theme, from the tokens of the version the site pins, read from its
 * three sheets as the site's build reads them.
 */
const GROUNDS = { light: colorOf(RELEASED, 'bg', 'light'), dark: colorOf(RELEASED, 'bg', 'dark') };

test.describe("the browser's bar", () => {
    test("names the page's ground for each scheme from the tokens, before the script, which points both at the theme drawn", async ({
        page,
    }) => {
        for (const path of PAGES) {
            await page.addInitScript(() => {
                localStorage.setItem('theme', 'dark');
            });
            await page.goto(path);
            const metas = page.locator('meta[name="theme-color"][media]');
            await expect(metas, path).toHaveCount(2);
            // Written before the script, one for each scheme, from the pinned tokens' ground.
            const written = await page.evaluate(() =>
                [
                    ...document.querySelectorAll<HTMLMetaElement>(
                        'meta[name="theme-color"][media]'
                    ),
                ].map((meta) => [meta.media, meta.content] as const)
            );
            expect(written.map(([media]) => media)).toEqual([
                '(prefers-color-scheme: light)',
                '(prefers-color-scheme: dark)',
            ]);
            expect(
                await page.evaluate(() => {
                    const meta = document.querySelector('meta[name="theme-color"][media]');
                    // The theme script, inline, which the site's module script is not.
                    const script = document.querySelector('head script:not([src])');
                    return meta && script
                        ? Boolean(
                              meta.compareDocumentPosition(script) &
                              Node.DOCUMENT_POSITION_FOLLOWING
                          )
                        : false;
                }),
                path
            ).toBe(true);
            // The theme script points both at the drawn theme's ground, dark here.
            expect(
                written.map(([, content]) => content),
                path
            ).toEqual([GROUNDS.dark, GROUNDS.dark]);
        }
    });
});

test.describe('the theme switch', () => {
    /** What the page saved under the theme's key. */
    const saved = (page: Page) => page.evaluate(() => localStorage.getItem('theme'));

    test("draws the switch live, showing the page's choice and taking a new one, and its other copy as a picture", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const state = page.locator('.site-state', {
            hasText: 'The choice of theme, saved for every page',
        });
        const live = state
            .locator('.site-copy:not([inert])')
            .getByRole('radiogroup', { name: 'Theme' });
        await expect(live).toBeVisible();
        await expect(live.getByRole('radio', { name: 'System' })).toBeChecked();
        await live.getByRole('radio', { name: 'Dark' }).check();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(ownChoice(page, 'Dark')).toBeChecked();
        expect(await saved(page)).toBe('dark');
        // The other theme's copy shows System chosen, as its markup checks it, as a picture, and
        // takes no press.
        const other = state.locator('.site-other .dk-theme-switch');
        await expect(other).toBeVisible();
        expect(
            await other.evaluate(
                (group) => group.querySelector<HTMLInputElement>('input[value="system"]')?.checked
            )
        ).toBe(true);
    });

    test("shows the theme saved on this site, in the header's Settings section", async ({
        page,
    }) => {
        await page.addInitScript(() => {
            localStorage.setItem('theme', 'dark');
        });
        await page.goto('/');
        await expect(ownChoice(page, 'Dark')).toBeChecked();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        const settings = page.getByRole('banner').getByRole('region', { name: 'Settings' });
        const button = settings.getByRole('button', { name: 'Theme Dark' });
        await expect(button).toBeVisible();
        await button.click();
        const theme = settings.getByRole('radiogroup', { name: 'Theme' });
        await expect(theme).toHaveAccessibleDescription(/design-kit\.dev/);
        await expect(theme).not.toHaveAccessibleDescription(/portfolio|jasonsdevspace/i);
    });

    test('saves a choice on this site, and draws it at once and after a reload', async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'dark' });
        await page.goto('/tokens/');
        await chooseOwn(page, 'Light');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
        expect(await saved(page)).toBe('light');
        await page.reload();
        await expect(ownChoice(page, 'Light')).toBeChecked();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    });

    test("follows the system's theme once System is chosen", async ({ page }) => {
        await page.addInitScript(() => {
            if (localStorage.getItem('theme') === null) localStorage.setItem('theme', 'light');
        });
        await page.emulateMedia({ colorScheme: 'dark' });
        await page.goto('/controls/');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
        await chooseOwn(page, 'System');
        expect(await saved(page)).toBe('system');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await page.emulateMedia({ colorScheme: 'light' });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    });

    test('moves to the choice another tab saves', async ({ page, context }) => {
        await page.goto('/');
        const other = await context.newPage();
        await other.goto('/how-it-works/');
        await chooseOwn(other, 'Dark');
        await expect(ownChoice(page, 'Dark')).toBeChecked();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    });

    test('moves between its choices with the arrow keys, as radios do', async ({ page }) => {
        await page.goto('/');
        // The header's button opens the choices with the focus on the chosen one.
        await ownSwitch(page).getByRole('button', { name: 'Theme System' }).click();
        await expect(ownSwitch(page).getByRole('radio', { name: 'System' })).toBeFocused();
        await page.keyboard.press('ArrowRight');
        await expect(ownChoice(page, 'Light')).toBeFocused();
        await expect(ownChoice(page, 'Light')).toBeChecked();
        expect(await saved(page)).toBe('light');
    });

    test('still draws the page when the browser refuses it storage', async ({ page }) => {
        await page.addInitScript(() => {
            Object.defineProperty(window, 'localStorage', {
                get: () => {
                    throw new Error('refused');
                },
            });
        });
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/');
        await expect(ownChoice(page, 'System')).toBeChecked();
        await chooseOwn(page, 'Dark');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        // The theme script cannot know the choice, and redraws the system's when it changes. A
        // listener added now hears the change after the page's own, so once it has heard it every
        // listener has run.
        await page.evaluate(() => {
            const media = matchMedia('(prefers-color-scheme: dark)');
            media.addEventListener('change', () => {
                document.body.dataset['heard'] = media.matches ? 'dark' : 'light';
            });
        });
        await page.emulateMedia({ colorScheme: 'dark' });
        await expect(page.locator('body')).toHaveAttribute('data-heard', 'dark');
        // Back to light, where the theme script draws light over the choice.
        await page.emulateMedia({ colorScheme: 'light' });
        await expect(page.locator('body')).toHaveAttribute('data-heard', 'light');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(ownChoice(page, 'Dark')).toBeChecked();
    });

    test('catches up with a choice saved while the page was in the back and forward cache', async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/');
        await expect(ownChoice(page, 'System')).toBeChecked();
        // A choice saved elsewhere while this page was away, which it never heard, and its return.
        await page.evaluate(() => {
            localStorage.setItem('theme', 'dark');
            window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
        });
        await expect(ownChoice(page, 'Dark')).toBeChecked();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    });

    test("takes the header's Settings section away where the switch fails to attach, says why, and attaches the page's other pieces", async ({
        page,
        context,
    }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        // Any listener added inside the header's tools is refused, so the kit's attach throws there
        // and nowhere else.
        await page.addInitScript(() => {
            // An element's own listener method, over the one it would take from EventTarget.
            Object.defineProperty(Element.prototype, 'addEventListener', {
                configurable: true,
                value(this: Element, ...args: Parameters<EventTarget['addEventListener']>) {
                    if (this.closest('.dk-site-header-tools'))
                        throw new Error('A listener refused in the header tools');
                    EventTarget.prototype.addEventListener.apply(this, args);
                },
            });
        });
        await page.goto('/');
        await expect(page.locator('.dk-site-header-tools')).toHaveCount(0);
        await expect(page.getByRole('region', { name: 'Settings' })).toHaveCount(0);
        await expect.poll(() => errors).toContain('A listener refused in the header tools');
        // The install command's copy button comes and copies, so the rest of the script ran.
        await page.getByRole('button', { name: 'Copy install command' }).click();
        await expect(page.locator(STATUS)).toHaveText('Copied.');
    });

    test('fits the switch as it comes, and moves nothing on the page, at any width or text size', async ({
        browser,
    }) => {
        // Before the switch comes, the page has run the theme script but not the site's own, which
        // is what shows the switch and the install command's copy button, so the page stands as it
        // is served. The landing page's install row and the tokens page's code take copy buttons
        // from the script, and the explainer is drawn in a layout of its own under the header.
        const moved: string[] = [];
        for (const came of [false, true]) {
            const context = await browser.newContext();
            if (!came) await context.route('**/assets/script-*.js', (route) => route.abort());
            const page = await context.newPage();
            for (const [path, width, scale] of ['/', '/tokens/', ABOUT].flatMap((each) =>
                [320, 390, 768, 769, 820, 1280].flatMap((wide) =>
                    [1, 2].map((size) => [each, wide, size] as const)
                )
            )) {
                const at = `${path} ${String(width)} at text ${String(scale)}`;
                await page.setViewportSize({ width, height: 900 });
                await textSize(page, scale);
                await page.goto(path);
                if (came) {
                    await expect(ownSwitch(page), at).toBeVisible();
                    // The switch keeps the focus ring's room at its sides, so what fits is
                    // the switch inside that room, within the padding of the header that holds it.
                    const spills = await ownSwitch(page).evaluate((group) => {
                        const holder = group.closest('.dk-site-header');
                        if (!holder) return true;
                        const style = getComputedStyle(holder);
                        const outer = holder.getBoundingClientRect();
                        const box = group.getBoundingClientRect();
                        const own = getComputedStyle(group);
                        return (
                            box.left + parseFloat(own.paddingLeft) <
                                outer.left + parseFloat(style.paddingLeft) - 1 ||
                            box.right - parseFloat(own.paddingRight) >
                                outer.right - parseFloat(style.paddingRight) + 1
                        );
                    });
                    expect(spills, at).toBe(false);
                    expect(await sideways(page), at).toBe(0);
                } else {
                    await expect(ownSwitch(page), at).toBeHidden();
                }
                // Where the header's parts, the main content and the footer start on the page,
                // and the footer's text and its own line, so a shift anywhere above them shows.
                const places = await page.evaluate(() =>
                    [
                        'body > .dk-site-header > *',
                        'body > main',
                        'body > .dk-footer',
                        'body > .dk-footer > p',
                    ].flatMap((selector) =>
                        [...document.querySelectorAll(selector)].map((element) => {
                            const box = element.getBoundingClientRect();
                            return `${String(box.left)} ${String(box.top + window.scrollY)}`;
                        })
                    )
                );
                moved.push(`${at}: ${places.join(', ')}`);
            }
            await context.close();
        }
        const half = moved.length / 2;
        expect(moved.slice(half)).toEqual(moved.slice(0, half));
    });
});

test.describe('the code of each state', () => {
    test("stands every tab on a line, the chosen one's on the tabs' rule, and the copy button after the tabs and under their rule when it wraps", async ({
        page,
    }) => {
        for (const [width, scale] of [
            [1280, 1],
            [390, 1],
            [320, 2],
        ] as const) {
            if (scale !== 1) await textSize(page, scale);
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/controls/');
            const code = page.locator('.site-code').first();
            await code.locator(':scope > summary').click();
            const at = `${String(width)} at text ${String(scale)}`;
            const drawn = await code.locator(':scope > .dk-code-head').evaluate((head) => {
                const tabs = head.querySelector('.dk-tabs');
                const copy = head.querySelector('.dk-copy');
                const chosen = head.querySelector('[aria-selected="true"]');
                if (!tabs || !copy || !chosen)
                    throw new Error('the head holds no tabs or no button');
                const row = tabs.getBoundingClientRect();
                return {
                    headRule: getComputedStyle(head).borderBottomWidth,
                    rule: getComputedStyle(tabs).borderBottomWidth,
                    tabsBottom: row.bottom,
                    chosenBottom: chosen.getBoundingClientRect().bottom,
                    copyTop: copy.getBoundingClientRect().top,
                    copyAfter: Boolean(
                        tabs.compareDocumentPosition(copy) & Node.DOCUMENT_POSITION_FOLLOWING
                    ),
                    lines: new Set(
                        [...tabs.querySelectorAll('.dk-tab')].map((tab) =>
                            Math.round(tab.getBoundingClientRect().top)
                        )
                    ).size,
                    edges: [...tabs.querySelectorAll('.dk-tab')].map((tab) => {
                        const drawn = getComputedStyle(tab);
                        return drawn.borderBottomStyle === 'none' ||
                            drawn.borderBottomWidth === '0px' ||
                            drawn.borderBottomColor === 'rgba(0, 0, 0, 0)'
                            ? '0px'
                            : drawn.borderBottomWidth;
                    }),
                };
            });
            // The tabs draw the one rule, the head none, and the copy button follows the tabs for
            // the keyboard.
            expect(drawn.headRule, at).toBe('0px');
            expect(drawn.rule, at).toBe('1px');
            expect(drawn.copyAfter, at).toBe(true);
            // At twice the text size on the narrowest phone the tabs wrap, so the case of a tab on a
            // line above another is the one tested there.
            if (width === 320) expect(drawn.lines, at).toBeGreaterThan(1);
            // Every tab stands on a drawn line of its own, on every line the tabs take, and on one
            // line the chosen tab's line lies on the tabs' rule.
            expect(
                drawn.edges.filter((edge) => edge === '0px'),
                at
            ).toEqual([]);
            if (drawn.lines === 1)
                expect(Math.abs(drawn.tabsBottom - drawn.chosenBottom), at).toBeLessThan(0.5);
            // On the narrowest phone at twice the text size the button wraps under the tabs' rule,
            // and wider it stands beside the tabs.
            if (width === 320) expect(drawn.copyTop, at).toBeGreaterThanOrEqual(drawn.tabsBottom);
            else expect(drawn.copyTop, at).toBeLessThan(drawn.tabsBottom);
        }
    });

    test('prints a pictured page in its main, while the layouts page holds only its own', async ({
        page,
    }) => {
        await page.goto('/layouts/');
        await expect(page.locator('main')).toHaveCount(1);
        await expect(page.locator('[id="main-content"]')).toHaveCount(1);
        const pictured = LAYOUTS.flatMap((control) =>
            control.states.filter((state) => (control.pictured ?? state.pictured) === true)
        );
        expect(pictured.length).toBeGreaterThan(0);
        for (const { name } of pictured) {
            const state = page.locator('.site-state', {
                has: page.locator('.site-state-name', { hasText: name }),
            });
            await expect(state.locator('.site-copy > div'), name).toHaveCount(2);
            const markup = await state
                .getByRole('region', { name: `Markup, ${name}`, includeHidden: true })
                .textContent();
            expect(markup, name).toMatch(/^<main id="main-content" tabindex="-1"[ >]/);
            expect(markup?.trimEnd(), name).toMatch(/<\/main>$/);
        }
    });

    test("shows each state's markup as the copy beside it draws it", async ({ page }) => {
        for (const path of [
            '/controls/',
            '/app-pieces/',
            '/layouts/',
            '/page-chrome/',
            '/explainer-pieces/',
        ]) {
            await page.goto(path);
            const differ = await page.evaluate((base) => {
                /** The elements a browser lays out as blocks, at whose edges a space draws nothing. */
                const BLOCKS = new Set(['DIV', 'P', 'FOOTER', 'NAV', 'SECTION', 'UL', 'OL', 'LI']);
                /**
                 * Markup as the parser reads it. Where its control is laid out, every space beside a
                 * tag is dropped, which that layout adds, as the reference's blocks are laid out.
                 * Markup as written keeps every space inside a sentence, and drops only those at the
                 * edges of a block, where the layout breaks a line and a browser draws nothing.
                 */
                const read = (html: string, laidOut: boolean) => {
                    const template = document.createElement('template');
                    template.innerHTML = html;
                    if (laidOut) {
                        return template.innerHTML
                            .replaceAll(/\s*(<[^>]+>)\s*/g, '$1')
                            .replaceAll(/\s+/g, ' ');
                    }
                    const walker = document.createTreeWalker(
                        template.content,
                        NodeFilter.SHOW_TEXT
                    );
                    const texts: Text[] = [];
                    while (walker.nextNode()) texts.push(walker.currentNode as Text);
                    /** Whether a node is a block, or a text's edge is a block's own edge. */
                    const block = (node: Node | null) =>
                        node instanceof Element && BLOCKS.has(node.tagName);
                    for (const text of texts) {
                        const value = text.data.replaceAll(/\s+/g, ' ');
                        const before = text.previousSibling ?? text.parentElement;
                        const after = text.nextSibling ?? text.parentElement;
                        const start = block(before) ? value.trimStart() : value;
                        text.data = block(after) ? start.trimEnd() : start;
                    }
                    return template.innerHTML;
                };
                /**
                 * The steppers of a copy as the markup draws them, before the site's script
                 * attached them.
                 */
                const steppersAsWritten = (copy: HTMLElement) => {
                    // A stepper's button at a limit, which the kit marks off as it attaches the
                    // stepper, is read as the markup draws it.
                    for (const off of copy.querySelectorAll('.dk-stepper > [aria-disabled]'))
                        off.removeAttribute('aria-disabled');
                    // The range in words, which the kit writes as it attaches the stepper and adds
                    // to the field's description, is read as the markup draws it, empty.
                    for (const limits of copy.querySelectorAll('.dk-stepper-limits'))
                        limits.textContent = '';
                    // A stepper's error, which the kit shows on a copy past its limit as it
                    // attaches the stepper, describes the field and marks it invalid only once
                    // shown, so the field is read as the markup draws it.
                    for (const value of copy.querySelectorAll('.dk-stepper-value')) {
                        const range = value
                            .closest('.dk-field')
                            ?.querySelector('.dk-stepper-range');
                        const limits = value
                            .closest('.dk-field')
                            ?.querySelector('.dk-stepper-limits');
                        const all = (value.getAttribute('aria-describedby') ?? '').split(/\s+/);
                        if (range && all.includes(range.id)) value.removeAttribute('aria-invalid');
                        const ids = all.filter(
                            (id) => id !== '' && id !== range?.id && id !== limits?.id
                        );
                        if (ids.length > 0) value.setAttribute('aria-describedby', ids.join(' '));
                        else value.removeAttribute('aria-describedby');
                    }
                };
                /**
                 * The switches of a copy as the markup draws them. The site's script writes every
                 * choice's word into a switch's button as it attaches it, and a pictured switch's
                 * button shows the choice the script shows it with, where the markup draws the
                 * button before any choice, naming System. A room copy's button, which holds no
                 * choices and is never attached, is read as it is drawn.
                 */
                const switchesAsWritten = (copy: HTMLElement) => {
                    for (const button of copy.querySelectorAll(
                        '.dk-theme-switch:has(input[type="radio"]) > .dk-theme-switch-button'
                    ))
                        button.textContent = 'System';
                };
                /**
                 * The panels of a copy as the markup draws them, without the tabindex the site's
                 * script gives a button with a panel, the panel it names and that panel's corner
                 * Close as it attaches them, so Safari focuses a press and focus can go back. Only
                 * where the code prints no tabindex of its own, which the script would have kept.
                 */
                const panelsAsWritten = (copy: HTMLElement, shown: string) => {
                    if (/tabindex/i.test(shown)) return;
                    for (const button of copy.querySelectorAll('button[aria-controls]')) {
                        const id = button.getAttribute('aria-controls')?.trim().split(/\s+/)[0];
                        const panel = id ? copy.querySelector(`[id="${CSS.escape(id)}"]`) : null;
                        if (!panel) continue;
                        button.removeAttribute('tabindex');
                        panel.removeAttribute('tabindex');
                        panel
                            .querySelector(':scope > .dk-close button')
                            ?.removeAttribute('tabindex');
                    }
                };
                return [...document.querySelectorAll('.site-state')].flatMap((state) => {
                    // The live copy, or for a picture the copy in the visitor's theme, without its
                    // label, and with the ids the code names. A control the site's script attaches,
                    // the switch, the copy button and a stepper, is shown, so the hidden the code
                    // prints is read as shown too, and the choice the script checks is a property
                    // the markup never carries.
                    const copy = state.querySelector('.site-copy')?.cloneNode(true);
                    const code = state.querySelector<HTMLElement>('.site-code');
                    const shown = code
                        ?.querySelector('pre.dk-code')
                        ?.textContent.replaceAll(' hidden=""', '');
                    if (!(copy instanceof HTMLElement) || !code || shown === undefined) return [];
                    copy.querySelector('.site-copy-label')?.remove();
                    // What the page shows a state with, such as the button that shows the toast,
                    // is the page's own rather than the state's.
                    copy.querySelector(':scope > .site-shown-with')?.remove();
                    // The explainer the page draws a piece inside is the page's own frame too.
                    const frame = copy.querySelector(':scope > .site-explained');
                    frame?.replaceWith(...frame.childNodes);
                    for (const hidden of copy.querySelectorAll('[hidden]'))
                        hidden.removeAttribute('hidden');
                    steppersAsWritten(copy);
                    panelsAsWritten(copy, shown);
                    switchesAsWritten(copy);
                    // A file the site serves is drawn at its address under the site's base,
                    // where the code names the file alone, as a page that copies it would. An id
                    // is the copy's own where it ends in the copy's word, and where a component
                    // builds its parts' ids on from it.
                    const drawn = copy.innerHTML
                        .replaceAll(/-yours(?=[-"\s])/g, '')
                        .replaceAll(`src="${base}`, 'src="');
                    // A page's main is drawn as a div with the main's class, so this page keeps
                    // its one main, where the code prints the main a page writes. A main inside
                    // the element that holds a whole page is drawn as a div with all its own
                    // attributes.
                    const written = shown.startsWith('<main id="main-content" tabindex="-1"')
                        ? shown
                              .replace(/^<main id="main-content" tabindex="-1"/, '<div')
                              .replace(/<\/main>(\s*)$/, '</div>$1')
                        : shown.replace('<main ', '<div ').replace('</main>', '</div>');
                    const laidOut = code.dataset['layout'] === 'laid-out';
                    return read(written, laidOut) === read(drawn, laidOut)
                        ? []
                        : [state.querySelector('.site-state-name')?.textContent ?? ''];
                });
            }, BASE);
            expect(differ, path).toEqual([]);
        }
    });

    test('keeps the page chrome page to one top-level heading, the pictures out of it', async ({
        page,
        browserName,
    }) => {
        // Read from the browser's own accessibility tree, which leaves out what is inert, as a
        // screen reader does, where Playwright's role queries count it.
        test.skip(browserName !== 'chromium', 'the tree is read through Chromium');
        await page.goto('/page-chrome/');
        const session = await page.context().newCDPSession(page);
        const { nodes } = (await session.send('Accessibility.getFullAXTree')) as {
            nodes: {
                ignored: boolean;
                role?: { value?: string };
                name?: { value?: string };
                properties?: { name: string; value: { value?: unknown } }[];
            }[];
        };
        const titles = nodes
            .filter(
                ({ ignored, role, properties }) =>
                    !ignored &&
                    role?.value === 'heading' &&
                    properties?.some(({ name, value }) => name === 'level' && value.value === 1)
            )
            .map(({ name }) => name?.value);
        expect(titles).toEqual(['Page chrome']);
    });

    test('shows React for each state a component draws, and markup alone for the rest', async ({
        page,
    }) => {
        // A state shows React where a component draws it, as its `react` says, and markup alone
        // where it has none, as stacks, which are classes a page writes.
        for (const [path, controls] of [
            ['/controls/', CONTROLS],
            ['/layouts/', LAYOUTS],
            ['/page-chrome/', [...CHROME, SKIP_LINK]],
        ] as const) {
            await page.goto(path);
            const drawn = controls
                .flatMap(({ states }) => states)
                .filter(({ react }) => react)
                .map(({ name }) => `React, ${name}`);
            const shown = await page
                .locator('.site-code-name', { hasText: /^React, / })
                .allTextContents();
            expect(shown.map((name) => name.trim()).sort(), path).toEqual(drawn.sort());
        }
        await page.goto('/explainer-pieces/');
        await expect(page.locator('.site-code-name', { hasText: /^React, / })).toHaveCount(0);
    });

    // Each page, width and text size is a test of its own, so each has its own time.
    for (const path of PAGES) {
        for (const width of WIDTHS) {
            for (const scale of [1, 2]) {
                test(`never widens ${path} with every block open, at ${String(width)} wide and ${scale === 2 ? 'twice the' : 'the usual'} text size`, async ({
                    page,
                }) => {
                    await page.setViewportSize({ width, height: 900 });
                    await textSize(page, scale);
                    await page.goto(path);
                    await page.evaluate(() => {
                        for (const code of document.querySelectorAll('details')) code.open = true;
                    });
                    expect(
                        await sideways(page),
                        `${path} ${String(width)} at ${String(scale)}`
                    ).toBe(0);
                });
            }
        }
    }

    test('copies a block to the clipboard, and says so', async ({ page, context }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        const block = page.getByRole('region', { name: 'Markup, An action' });
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        await expect(page.locator(STATUS)).toHaveText('Copied.');
        await expect(page.getByRole('button', { name: 'Copied Markup, An action' })).toBeVisible();
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
            await block.textContent()
        );
    });

    test('selects the block where the browser refuses to write to the clipboard', async ({
        page,
    }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'clipboard', {
                value: { writeText: () => Promise.reject(new Error('refused')) },
            });
        });
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        const block = page.getByRole('region', { name: 'Markup, An action' });
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        await expect(
            page.getByRole('button', { name: 'Selected Markup, An action' })
        ).toBeVisible();
        expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
            await block.textContent()
        );
    });

    test('says so again when a second block is copied', async ({ page, context }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        await expect(page.locator(STATUS)).toHaveText('Copied.');
        const log = (await page.locator(STATUS).getAttribute('role')) === 'log';
        await page.evaluate(hear, { line: STATUS, empties: true });
        await page.getByRole('tab', { name: 'React' }).first().click();
        await page.getByRole('button', { name: 'Copy React, An action' }).click();
        const heard = () =>
            page.evaluate(() => (window as unknown as { heard: string[] }).heard.slice(0, 2));
        if (log) {
            // A second element added beside the first button's, so a screen reader hears the same
            // words again, and the first is not emptied for it.
            await expect(page.locator(`${STATUS} > *`)).toHaveText(['Copied.', 'Copied.']);
            expect(await heard()).toEqual(['Copied.']);
        } else {
            // Emptied first, so a screen reader hears the same words again. The first two writes,
            // since the line is emptied again on its own timer after them.
            await expect.poll(heard).toEqual(['', 'Copied.']);
        }
    });

    test('selects the block where the browser has no clipboard, and says how to copy it', async ({
        page,
    }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'clipboard', { value: undefined });
        });
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        const block = page.getByRole('region', { name: 'Markup, An action' });
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        await expect(page.locator(STATUS)).toHaveText(
            'Selected. Press Control and C, or Command and C on a Mac, to copy.'
        );
        expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
            await block.textContent()
        );
    });

    test.describe(() => {
        test.use({ javaScriptEnabled: false });

        test('still opens and shows the code with no script, with no copy button', async ({
            page,
        }) => {
            await page.goto('/controls/');
            await page.locator('summary', { hasText: 'The code, An action' }).click();
            await expect(page.getByRole('region', { name: 'Markup, An action' })).toBeVisible();
            await expect(page.locator('.site-code .dk-copy')).toHaveCount(0);
            // The copy button a state shows stays hidden, as the kit draws it until it is attached.
            await expect(page.locator('.site-copy .dk-copy')).toHaveCount(2);
            await expect(page.locator('.site-copy .dk-copy').first()).toBeHidden();
        });

        test('shows Markup and React one above the other with no script, and no tabs', async ({
            page,
        }) => {
            await page.goto('/controls/');
            await page.locator('summary', { hasText: 'The code, An action' }).click();
            await expect(page.getByRole('region', { name: 'Markup, An action' })).toBeVisible();
            await expect(page.getByRole('region', { name: 'React, An action' })).toBeVisible();
            await expect(page.getByRole('tablist')).toHaveCount(0);
        });
    });
});

test.describe('the state cards', () => {
    test("copies the block beside a copy button's state, and shows its other copy as a picture", async ({
        page,
        context,
    }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/controls/');
        const state = page.locator('.site-state', { hasText: 'A button that copies a block' });
        const button = state.locator('.site-copy:not([inert]) .dk-copy');
        await expect(button).toHaveAccessibleName('Copy install command');
        await button.click();
        await expect(button).toHaveAccessibleName('Copied install command');
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
            'npm install @jasonsdevspace/design-kit'
        );
        // Said on the line drawn beside the button, as the React shown attaches it, and not on
        // the page's own line, which the code blocks' buttons keep.
        await expect(state.locator(`.site-copy:not([inert]) .dk-copy + ${LINE}`)).toHaveText(
            'Copied.'
        );
        await expect(page.locator(STATUS)).toHaveText('');
        await expect(state.locator('.site-other .dk-copy')).toBeVisible();
    });

    /** The pages that draw states, each in its own card. */
    const STATED = [
        '/controls/',
        '/app-pieces/',
        '/layouts/',
        '/page-chrome/',
        '/explainer-pieces/',
    ];

    test('draws each state as one card: its name and attribute, its copies, then its code', async ({
        page,
    }) => {
        for (const path of STATED) {
            await page.goto(path);
            const wrong = await page.evaluate(() =>
                [...document.querySelectorAll<HTMLElement>('.site-state')].flatMap((card) => {
                    const name = card.querySelector('h3');
                    const attribute = card.querySelector('.site-state-attribute code');
                    const copies = card.querySelector('.site-copy');
                    const code = card.querySelector('details.site-code');
                    const style = getComputedStyle(card);
                    const before = (a: Element | null, b: Element | null) =>
                        a !== null &&
                        b !== null &&
                        (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
                    const good =
                        before(name, attribute) &&
                        before(attribute, copies) &&
                        before(copies, code) &&
                        parseFloat(style.borderTopWidth) > 0 &&
                        parseFloat(style.borderTopLeftRadius) > 0;
                    return good ? [] : [name?.textContent ?? 'a card with no name'];
                })
            );
            expect(wrong, path).toEqual([]);
        }
    });

    test('names each card by a heading under its section, which its live copy is named by', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const heading = page.getByRole('heading', { level: 3, name: 'An action', exact: true });
        await expect(heading).toBeVisible();
        await expect(page.getByRole('group', { name: 'An action', exact: true })).toHaveCount(1);
    });

    test('shows Markup and React as tabs, with one copy button for the tab shown', async ({
        page,
        context,
    }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        const card = page.locator('.site-state', {
            has: page.getByRole('heading', { name: 'An action', exact: true }),
        });
        const tabs = card.getByRole('tablist', { name: 'The code, An action' });
        const markup = tabs.getByRole('tab', { name: 'Markup' });
        const react = tabs.getByRole('tab', { name: 'React' });
        await expect(markup).toHaveAttribute('aria-selected', 'true');
        await expect(react).toHaveAttribute('aria-selected', 'false');
        await expect(card.getByRole('region', { name: 'Markup, An action' })).toBeVisible();
        await expect(card.getByRole('region', { name: 'React, An action' })).toBeHidden();
        await expect(card.locator('.dk-copy')).toHaveCount(1);
        // The tab names its block, so the block's own title is not drawn again under it.
        await expect(card.locator('.dk-code-title')).toHaveCount(2);
        expect(
            await card
                .locator('.dk-code-title')
                .evaluateAll((titles) =>
                    titles.filter((title) => title.getBoundingClientRect().height > 0)
                )
        ).toHaveLength(0);
        // The tabs pattern: one tab in the tab order, the arrows move the choice and the focus.
        expect(
            await tabs.getByRole('tab').evaluateAll((all) => all.map((tab) => tab.tabIndex))
        ).toEqual([0, -1]);
        await markup.focus();
        await page.keyboard.press('ArrowRight');
        await expect(react).toBeFocused();
        // The tab the arrow moved focus to keeps the ring, though its tabindex is -1.
        await expect(react).toHaveCSS('outline-style', 'solid');
        await expect(react).toHaveAttribute('aria-selected', 'true');
        await expect(card.getByRole('region', { name: 'React, An action' })).toBeVisible();
        await expect(card.getByRole('region', { name: 'Markup, An action' })).toBeHidden();
        await expect(card.getByRole('tabpanel')).toHaveAccessibleName('React');
        await page.keyboard.press('ArrowRight');
        await expect(markup).toBeFocused();
        await page.keyboard.press('End');
        await expect(react).toBeFocused();
        await page.keyboard.press('Home');
        await expect(markup).toBeFocused();
        await page.keyboard.press('ArrowLeft');
        await expect(react).toHaveAttribute('aria-selected', 'true');
        // The one button copies the block its tab shows.
        await card.getByRole('button', { name: 'Copy React, An action' }).click();
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
            await card.getByRole('region', { name: 'React, An action' }).textContent()
        );
    });

    test('leaves the browser its own shortcuts on a tab, such as going back', async ({ page }) => {
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        const markup = page.getByRole('tab', { name: 'Markup' }).first();
        await markup.focus();
        const passed = await page.evaluate(() => {
            const tab = document.activeElement;
            if (!tab) return [];
            return (['altKey', 'ctrlKey', 'metaKey'] as const).map((modifier) => {
                const event = new KeyboardEvent('keydown', {
                    key: 'ArrowLeft',
                    bubbles: true,
                    cancelable: true,
                    [modifier]: true,
                });
                tab.dispatchEvent(event);
                return !event.defaultPrevented;
            });
        });
        expect(passed).toEqual([true, true, true]);
        await expect(markup).toHaveAttribute('aria-selected', 'true');
    });

    test('names the button for the block it copied, when the tab changes as it copies', async ({
        page,
    }) => {
        // The clipboard answers only when the test says, as it would behind a permission prompt.
        await page.addInitScript(() => {
            const held: { resolve?: () => void } = {};
            Object.defineProperty(window, 'answerClipboard', { value: () => held.resolve?.() });
            Object.defineProperty(navigator, 'clipboard', {
                value: {
                    writeText: () =>
                        new Promise<void>((resolve) => {
                            held.resolve = resolve;
                        }),
                },
            });
        });
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        await page.getByRole('tab', { name: 'React' }).first().click();
        await page.evaluate(() => {
            (window as unknown as { answerClipboard: () => void }).answerClipboard();
        });
        await expect(page.locator(STATUS)).toHaveText('Copied.');
        // Read at once, before the button would say Copy again on its own: the words its name is
        // made of, the one shown and the name of what it copies.
        expect(
            await page
                .locator('.dk-copy')
                .first()
                .evaluate((button) =>
                    [...button.querySelectorAll('span:not([aria-hidden]):not(:has(span))')]
                        .map((part) => part.textContent)
                        .join(' ')
                )
        ).toBe('Copy React, An action');
    });

    test('has the button say Copy of the block a tab shows, after it copied the one before', async ({
        page,
        context,
    }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        const button = page.locator('.dk-copy').first();
        /** The button's name, read at once: the word shown, a space and the name of what it copies. */
        const name = () =>
            button.evaluate((copy) =>
                [...copy.querySelectorAll('span:not([aria-hidden]):not(:has(span))')]
                    .map((part) => part.textContent)
                    .join(' ')
            );
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        await expect(page.locator(STATUS)).toHaveText('Copied.');
        expect(await name()).toBe('Copied Markup, An action');
        await page.getByRole('tab', { name: 'React' }).first().click();
        expect(await name()).toBe('Copy React, An action');
        // Attached again, it still copies the block its tab shows.
        await button.click();
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
            await page.getByRole('region', { name: 'React, An action' }).textContent()
        );
        // A tab chosen by the arrow keys attaches it again too.
        await expect.poll(name).toBe('Copied React, An action');
        await page.getByRole('tab', { name: 'React' }).first().focus();
        await page.keyboard.press('ArrowLeft');
        await expect(page.getByRole('tab', { name: 'Markup' }).first()).toHaveAttribute(
            'aria-selected',
            'true'
        );
        expect(await name()).toBe('Copy Markup, An action');
    });

    test('gives a state with markup alone its block and copy button, with no tabs', async ({
        page,
    }) => {
        await page.goto('/explainer-pieces/');
        const card = page.locator('.site-state').first();
        await card.locator('summary').click();
        await expect(card.getByRole('tablist')).toHaveCount(0);
        await expect(card.locator('pre.dk-code')).toBeVisible();
        await expect(card.locator('.dk-copy')).toHaveCount(1);
    });

    /** The pages that list their sections, the tokens page among them. */
    const LISTED = ['/tokens/', ...STATED];

    test('lists the sections of each page inside its content, beside it wide and under its lead narrow', async ({
        page,
    }) => {
        for (const path of LISTED) {
            for (const width of [1280, 820, 390]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                const at = `${path} at ${String(width)}`;
                const list = page
                    .getByRole('main')
                    .getByRole('navigation', { name: 'On this page' });
                await expect(list, at).toBeVisible();
                // A thumb's size on a phone, and the strip's row on a wide screen.
                const short = await list
                    .getByRole('link')
                    .evaluateAll(
                        (links, least) =>
                            links.filter((link) => link.getBoundingClientRect().height < least)
                                .length,
                        width <= 768 ? 44 : 24
                    );
                expect(short, at).toBe(0);
                // The list comes right after the lead, then the rest of the opening, the paragraphs
                // or the disclosure of how to read the page, then a section, the first of them.
                expect(
                    await list.evaluate((nav) => {
                        const after: string[] = [];
                        let block = nav.nextElementSibling;
                        while (block !== null && block.tagName !== 'SECTION') {
                            after.push(block.tagName);
                            block = block.nextElementSibling;
                        }
                        return {
                            before: nav.previousElementSibling?.matches('.dk-lead'),
                            opening: after.every((tag) =>
                                ['P', 'DETAILS', 'NOSCRIPT'].includes(tag)
                            ),
                            stops: block?.tagName,
                        };
                    }),
                    at
                ).toEqual({ before: true, opening: true, stops: 'SECTION' });
                const targets = await list
                    .locator('.dk-contents-list > ul > li > a')
                    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
                const sections = await page
                    .locator('main > section > h2')
                    .evaluateAll((headings) => headings.map((heading) => `#${heading.id}`));
                expect(targets, at).toEqual(sections);
                const [nav, heading, lead] = await Promise.all(
                    [
                        list,
                        page.locator('body > main > h1'),
                        page.locator('body > main > .dk-lead'),
                    ].map((each) => each.boundingBox())
                );
                if (!nav || !heading || !lead) throw new Error(`${at}: no list, heading or lead`);
                if (width >= 1024) {
                    // Beside the content, at its side, its words starting level with the title.
                    expect(nav.x + nav.width, at).toBeLessThanOrEqual(heading.x);
                    const words = await list.locator('.dk-contents-list').boundingBox();
                    expect(Math.abs((words?.y ?? 0) - heading.y), at).toBeLessThanOrEqual(1);
                } else {
                    // Under the lead, before the rest of the opening and the first section.
                    expect(nav.y, at).toBeGreaterThanOrEqual(lead.y + lead.height);
                }
            }
        }
        for (const path of [BASE, ABOUT]) {
            await page.goto(path);
            await expect(page.getByRole('navigation', { name: 'On this page' }), path).toHaveCount(
                0
            );
        }
    });

    test('leads from the tokens list to the ids the explainer links to', async ({ page }) => {
        await page.goto('/tokens/');
        const targets = await page
            .getByRole('navigation', { name: 'On this page' })
            .locator('.dk-contents-list > ul > li > a')
            .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
        expect(targets).toEqual(['#color', '#contrast', '#scale', '#theme']);
    });

    test('names each group of sizes, type and motion under its entry in the tokens list, each leading to its heading', async ({
        page,
    }) => {
        for (const width of [1280, 390]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/tokens/');
            const at = String(width);
            const scale = page
                .getByRole('navigation', { name: 'On this page' })
                .getByRole('listitem')
                .filter({
                    has: page.getByRole('link', { name: 'Sizes, type and motion', exact: true }),
                });
            const groups = scale.getByRole('list').getByRole('link');
            const named = await groups.evaluateAll((links) =>
                links.map((link) => [link.textContent, link.getAttribute('href')])
            );
            const headings = await page
                .locator('#scale ~ h3')
                .evaluateAll((all) =>
                    all.map((heading) => [heading.textContent, `#${heading.id}`])
                );
            expect(
                headings.map(([name]) => name),
                at
            ).toEqual([
                'Spacing',
                'Type',
                'Radius',
                'Motion and waits',
                'Sizes',
                'Shadows, stacking and grounds',
            ]);
            expect(named, at).toEqual(headings);
            for (const [name, href] of named) {
                // Each link names a heading of the section of sizes, type and motion and no other.
                await expect(
                    page.locator(`section:has(> #scale) h3${href ?? ''}`),
                    `${at} ${String(name)}`
                ).toHaveCount(1);
                await page.goto('/tokens/');
                await groups.getByText(name ?? '', { exact: true }).click();
                await expect(page, `${at} ${String(name)}`).toHaveURL(new RegExp(`${href ?? ''}$`));
                await expect(page.locator(href ?? ''), `${at} ${String(name)}`).toBeInViewport();
            }
        }
    });

    test('makes the section list the next stop after the skip link', async ({ page }) => {
        for (const path of LISTED) {
            await page.goto(path);
            await page.keyboard.press('Tab');
            await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
            await page.keyboard.press('Enter');
            await page.keyboard.press('Tab');
            const focused = await page.evaluate(
                () => document.activeElement?.closest('nav')?.getAttribute('aria-labelledby') ?? ''
            );
            expect(focused, path).toBe('contents-name');
        }
    });

    test('starts the content column at the same place on every page with a list', async ({
        page,
    }) => {
        for (const width of [1280, 1024, 820, 390]) {
            await page.setViewportSize({ width, height: 900 });
            const starts: number[] = [];
            const gaps: number[] = [];
            for (const path of LISTED) {
                await page.goto(path);
                const [heading, lead] = await Promise.all(
                    [page.locator('body > main > h1'), page.locator('body > main > .dk-lead')].map(
                        (each) => each.boundingBox()
                    )
                );
                starts.push(Math.round(heading?.x ?? -1));
                gaps.push(Math.round((lead?.y ?? 0) - (heading?.y ?? 0) - (heading?.height ?? 0)));
            }
            expect(new Set(starts).size, String(width)).toBe(1);
            expect(new Set(gaps).size, String(width)).toBe(1);
            expect(gaps[0], String(width)).toBeLessThan(64);
        }
    });

    test('spaces each opening the same on a wide screen as on a narrow one', async ({ page }) => {
        for (const path of LISTED) {
            const spaced: number[] = [];
            for (const width of [1280, 820]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                spaced.push(
                    await page.evaluate(() => {
                        const heading = document
                            .querySelector('body > main > h1')
                            ?.getBoundingClientRect();
                        const lead = document
                            .querySelector('main > .dk-lead')
                            ?.getBoundingClientRect();
                        return Math.round((lead?.top ?? 0) - (heading?.bottom ?? 0));
                    })
                );
            }
            expect(spaced[0], path).toBe(spaced[1]);
        }
    });

    test('keeps the side list in sight on a wide but short window, each link reached by the keyboard', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 450 });
        await page.goto('/tokens/');
        await page.evaluate(() => {
            window.scrollTo(0, document.documentElement.scrollHeight / 2);
        });
        const words = page.locator('.dk-contents-list');
        const bottom = () =>
            words.evaluate((element) => Math.round(element.getBoundingClientRect().bottom));
        expect(await bottom()).toBeLessThanOrEqual(450);
        const scrolled = await page.evaluate(() => window.scrollY);
        const last = page.locator('.dk-contents-list > ul > li:last-child > a');
        await last.focus();
        await expect(last).toBeInViewport({ ratio: 1 });
        // Its focus ring in view too, clear of the list's scrolling edge.
        const clear = await last.evaluate((link) => {
            const { outlineWidth, outlineOffset } = getComputedStyle(link);
            const ring = parseFloat(outlineWidth) + parseFloat(outlineOffset);
            const edge = link.closest('.dk-contents-list')?.getBoundingClientRect().bottom ?? 0;
            return edge - link.getBoundingClientRect().bottom - ring;
        });
        expect(clear).toBeGreaterThanOrEqual(0);
        expect(await bottom()).toBeLessThanOrEqual(450);
        // The list scrolls to the link, and the page stays where it was.
        expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    });

    test('keeps the side list inside the content however short the window', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 300 });
        for (const path of LISTED) {
            await page.goto(path);
            // The page at its end, and the list, which scrolls on so short a window, at its own.
            await page.evaluate(() => {
                window.scrollTo(0, document.documentElement.scrollHeight);
                const words = document.querySelector('.dk-contents-list');
                words?.scrollTo(0, words.scrollHeight);
            });
            const [last, words, main] = await page.evaluate(() => [
                Math.round(
                    document
                        .querySelector('.dk-contents-list > ul > li:last-child')
                        ?.getBoundingClientRect().bottom ?? Infinity
                ),
                Math.round(
                    document.querySelector('.dk-contents-list')?.getBoundingClientRect().bottom ??
                        Infinity
                ),
                Math.round(document.querySelector('main')?.getBoundingClientRect().bottom ?? 0),
            ]);
            expect(last, path).toBeLessThanOrEqual(main);
            expect(words, path).toBeLessThanOrEqual(main);
        }
    });

    /**
     * How each link of a page's contents list draws, by where it leads: whether it is marked as
     * the reader's place, and whether it is in the text color at medium weight, against the muted
     * links, the text color read from the page's own token.
     */
    const listDrawn = (page: Page) =>
        page.locator('.dk-contents-list > ul > li > a').evaluateAll((links) => {
            const probe = document.createElement('span');
            probe.style.color = 'var(--dk-fg)';
            document.body.append(probe);
            const text = getComputedStyle(probe).color;
            probe.remove();
            return links.map((link) => {
                const { color, fontWeight } = getComputedStyle(link);
                return {
                    href: link.getAttribute('href'),
                    current: link.getAttribute('aria-current'),
                    strong: color === text && fontWeight === '500',
                };
            });
        });

    /**
     * Scrolls a page at once, not as the page's smooth scrolling would, until the heading a contents
     * link leads to is at the top of the window.
     */
    const scrollToSection = (page: Page, href: string) =>
        page.locator(href).evaluate((heading) => {
            heading.scrollIntoView({ block: 'start', behavior: 'instant' });
        });

    /** The links of the controls page's contents list, by where each leads. */
    const controlsTargets = (page: Page) =>
        page
            .locator('.dk-contents-list > ul > li > a')
            .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));

    test('marks the section in view in the side list, the mark moving as the page scrolls', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/controls/');
        const targets = await controlsTargets(page);
        expect(targets.length).toBeGreaterThan(4);
        const list = page.locator('.dk-contents-list');
        for (const href of [targets[2], targets[4], targets.at(-1)]) {
            if (href === undefined) throw new Error('expected a section to scroll to');
            await scrollToSection(page, href);
            await expect(list.locator(`a[href="${href}"]`), href).toHaveAttribute(
                'aria-current',
                'location'
            );
            // One link marked, the one of the section in view, and it alone drawn in the text
            // color at medium weight.
            expect(await listDrawn(page), href).toEqual(
                targets.map((each) => ({
                    href: each,
                    current: each === href ? 'location' : null,
                    strong: each === href,
                }))
            );
        }
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            const results = await new AxeBuilder({ page }).analyze();
            expect(
                results.violations.map((violation) => violation.id),
                colorScheme
            ).toEqual([]);
        }
    });

    test('marks no section in the list on a phone, where it sits in the flow', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/controls/');
        const targets = await controlsTargets(page);
        const href = targets[2];
        if (href === undefined) throw new Error('expected a section to scroll to');
        await scrollToSection(page, href);
        // Two frames for an observer to answer the scroll, were one marking the list.
        await page.evaluate(
            () =>
                new Promise((done) => {
                    requestAnimationFrame(() => requestAnimationFrame(done));
                })
        );
        expect(await listDrawn(page)).toEqual(
            targets.map((each) => ({ href: each, current: null, strong: false }))
        );
        // The same place on a wide screen is marked, so the list above was not left unmarked by a
        // script that never ran.
        await page.setViewportSize({ width: 1280, height: 900 });
        await expect(page.locator('.dk-contents-list a[aria-current="location"]')).toHaveCount(1);
    });

    /**
     * The line a third of the way down what the window shows under the root's scroll padding,
     * which the section in view has passed.
     */
    const lineOf = (page: Page) =>
        page.evaluate(() => {
            const padding =
                parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) || 0;
            return Math.round(padding + (window.innerHeight - padding) / 3);
        });

    /** Scrolls a page at once so a point now at `y` in the window sits at `to` in it. */
    const scrollBy = (page: Page, y: number, to: number) =>
        page.evaluate((by) => {
            window.scrollBy({ top: by, behavior: 'instant' });
        }, y - to);

    /** Where a listed section starts and ends in the window, by the href of its link. */
    const sectionAt = (page: Page, href: string) =>
        page.locator(href).evaluate((heading) => {
            const box = heading.parentElement?.getBoundingClientRect();
            if (!box) throw new Error('expected the heading in a section');
            return { top: box.top, bottom: box.bottom };
        });

    test('marks the first section on load in a laptop window, where it crosses the line at the top of the page', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/controls/');
        const [first] = await controlsTargets(page);
        if (!first) throw new Error('expected a section to mark');
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
        expect((await sectionAt(page, first)).top).toBeLessThan(await lineOf(page));
        await expect(page.locator('.dk-contents-list a[aria-current="location"]')).toHaveAttribute(
            'href',
            first
        );
    });

    test('moves the mark to the section before once the page scrolls back above a section, and takes it off above the first', async ({
        page,
    }) => {
        // A laptop's window short enough that the line a third of the way down can sit above the
        // first section, which on a taller one already crosses it at the top of the page.
        await page.setViewportSize({ width: 1280, height: 700 });
        await page.goto('/controls/');
        const [first, , before, later] = await controlsTargets(page);
        if (!first || !before || !later) throw new Error('expected sections to scroll to');
        const marked = page.locator('.dk-contents-list a[aria-current="location"]');
        await scrollToSection(page, later);
        await expect(marked).toHaveAttribute('href', later);
        const line = await lineOf(page);
        // Back up until the line is in the room between the two sections, above the later one's
        // top, so the section before is the last whose top has passed it.
        const above = await sectionAt(page, before);
        const below = await sectionAt(page, later);
        expect(below.top - above.bottom).toBeGreaterThan(4);
        await scrollBy(page, (above.bottom + below.top) / 2, line);
        await expect(marked).toHaveAttribute('href', before);
        // On up into the section before, which takes the mark.
        await scrollBy(page, (await sectionAt(page, before)).bottom - 40, line);
        await expect(marked).toHaveAttribute('href', before);
        // On up into the first section, then above it, where nothing is marked.
        await scrollToSection(page, first);
        await expect(marked).toHaveAttribute('href', first);
        await scrollBy(page, (await sectionAt(page, first)).top, line + 40);
        await expect(marked).toHaveCount(0);
    });

    test('marks the last section at the foot of the page, not while the footer is only in part in sight', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 1600 });
        await page.goto('/controls/');
        const targets = await controlsTargets(page);
        const last = targets.at(-1);
        const marked = page.locator('.dk-contents-list a[aria-current="location"]');
        // Half the footer in sight, the line crossing a section before the last.
        await page.evaluate(() => {
            const footer = document.querySelector('body > footer');
            const end = document.documentElement.scrollHeight - window.innerHeight;
            window.scrollTo({
                top: end - (footer?.getBoundingClientRect().height ?? 0) / 2,
                behavior: 'instant',
            });
        });
        const line = await lineOf(page);
        const crossing = await page.locator('.dk-contents-list > ul > li > a').evaluateAll(
            (links, at) =>
                links
                    .find((link) => {
                        const box = document
                            .getElementById(link.getAttribute('href')?.slice(1) ?? '')
                            ?.parentElement?.getBoundingClientRect();
                        return box !== undefined && box.top <= at && box.bottom >= at;
                    })
                    ?.getAttribute('href'),
            line
        );
        expect(crossing).toBeDefined();
        expect(crossing).not.toBe(last);
        await expect(marked).toHaveAttribute('href', crossing ?? '');
        // At the foot of the page, the last.
        await page.evaluate(() => {
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
        });
        await expect(marked).toHaveAttribute('href', last ?? '');
    });

    test('keeps the marked link in sight inside a short side list, without moving the page', async ({
        page,
    }) => {
        // Short enough that the list scrolls within itself, as 600 is not for the controls page.
        await page.setViewportSize({ width: 1280, height: 450 });
        await page.goto('/controls/');
        const last = (await controlsTargets(page)).at(-1);
        const end = await page.evaluate(() => {
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
            return window.scrollY;
        });
        const link = page.locator(`.dk-contents-list a[href="${last ?? ''}"]`);
        await expect(link).toHaveAttribute('aria-current', 'location');
        // Inside the part of the list in sight, which the list's own scrolling clips, and the window.
        expect(
            await link.evaluate((element) => {
                const at = element.getBoundingClientRect();
                const seen = element.closest('.dk-contents-list')?.getBoundingClientRect();
                return (
                    seen !== undefined &&
                    at.top >= Math.max(seen.top, 0) &&
                    at.bottom <= Math.min(seen.bottom, window.innerHeight)
                );
            })
        ).toBe(true);
        expect(await page.evaluate(() => window.scrollY)).toBe(end);
    });

    test.describe(() => {
        // The page as it is served, but for one section whose id starts with a figure, as an id
        // may, which a selector made from the link's hash would refuse.
        test.beforeEach(async ({ page, baseURL }) => {
            const controls =
                ROUTES.find(({ file }) => file === 'controls/index.html')?.path ?? BASE;
            await page.route(new URL(controls, baseURL).href, async (route) => {
                const response = await route.fetch();
                const body = (await response.text())
                    .replace('id="stepper"', 'id="3-stepper"')
                    .replace('href="#stepper"', 'href="#3-stepper"');
                await route.fulfill({ response, body });
            });
        });

        test('marks a section whose id starts with a figure, and runs the rest of the script', async ({
            page,
        }) => {
            await page.setViewportSize({ width: 1280, height: 900 });
            await page.goto('/controls/');
            await expect(page.locator('h2#\\33 -stepper')).toHaveCount(1);
            await scrollToSection(page, '#\\33 -stepper');
            await expect(page.locator('.dk-contents-list a[href="#3-stepper"]')).toHaveAttribute(
                'aria-current',
                'location'
            );
            // The copy buttons, which the script adds after it marks the list.
            await expect(page.locator('main .site-code .dk-copy').first()).toBeAttached();
        });
    });

    test('takes the mark off the list when a wide window narrows to a phone', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/controls/');
        const targets = await controlsTargets(page);
        const href = targets[2];
        if (href === undefined) throw new Error('expected a section to scroll to');
        await scrollToSection(page, href);
        await expect(page.locator('.dk-contents-list a[aria-current]')).toHaveCount(1);
        await page.setViewportSize({ width: 390, height: 844 });
        await expect(page.locator('.dk-contents-list a[aria-current]')).toHaveCount(0);
    });

    test.describe(() => {
        test.use({ javaScriptEnabled: false });

        test('draws the side list as it is with no script, wherever the page is', async ({
            page,
        }) => {
            await page.setViewportSize({ width: 1280, height: 900 });
            await page.goto('/controls/');
            const targets = await controlsTargets(page);
            const href = targets[2];
            if (href === undefined) throw new Error('expected a section to scroll to');
            await scrollToSection(page, href);
            expect(await listDrawn(page)).toEqual(
                targets.map((each) => ({ href: each, current: null, strong: false }))
            );
        });
    });

    test("lines the list's text up with the column edge, and sets each tests panel by its section", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/controls/');
        const [label, brand] = await Promise.all(
            [page.locator('#contents-name'), page.locator('.dk-site-brand')].map((each) =>
                each.evaluate((element) => {
                    const range = document.createRange();
                    range.selectNodeContents(element);
                    return Math.round(range.getBoundingClientRect().left);
                })
            )
        );
        expect(label).toBe(brand);
        const gaps = await page.locator('main > section > .site-held').evaluateAll((panels) =>
            panels.flatMap((panel) => {
                const before = panel.previousElementSibling?.getBoundingClientRect();
                const next = panel.parentElement?.nextElementSibling
                    ?.querySelector('h2')
                    ?.getBoundingClientRect();
                const box = panel.getBoundingClientRect();
                if (!before || !next) return [];
                return [{ above: box.top - before.bottom, below: next.top - box.bottom }];
            })
        );
        expect(gaps.length).toBeGreaterThan(0);
        expect(gaps.filter(({ above, below }) => above >= below)).toEqual([]);
    });

    test("sets a state's copies side by side by the card's own width, the live copy first when they stack", async ({
        page,
    }) => {
        for (const path of STATED) {
            for (const scheme of ['light', 'dark'] as const) {
                await page.emulateMedia({ colorScheme: scheme });
                for (const width of [390, 768, 1280]) {
                    await page.setViewportSize({ width, height: 900 });
                    await page.goto(path);
                    // A state drawn alone has no other copy to stand beside.
                    const out = await page.evaluate(() =>
                        [...document.querySelectorAll('.site-state:not(.site-state-alone)')].map(
                            (state) => {
                                const live = state.querySelector('.site-copy:not(.site-other)');
                                const other = state.querySelector('.site-other');
                                const room = state.querySelector('.site-state-copies');
                                const [a, b] = [live, other].map((copy) =>
                                    copy?.getBoundingClientRect()
                                );
                                const name =
                                    state.querySelector('.site-state-name')?.textContent ?? '';
                                if (!a || !b || !room || !live)
                                    return { name, side: false, live: false, fits: 0, free: false };
                                // The width a copy's own content would have beside the other, from
                                // the room's padding and gap and the copy's padding and edges.
                                const space = getComputedStyle(room);
                                const copy = getComputedStyle(live);
                                const inner =
                                    room.clientWidth -
                                    parseFloat(space.paddingLeft) -
                                    parseFloat(space.paddingRight) -
                                    parseFloat(space.columnGap);
                                const edges =
                                    parseFloat(copy.paddingLeft) +
                                    parseFloat(copy.paddingRight) +
                                    parseFloat(copy.borderLeftWidth) +
                                    parseFloat(copy.borderRightWidth);
                                const rem = parseFloat(
                                    getComputedStyle(document.documentElement).fontSize
                                );
                                return {
                                    name,
                                    side: a.top === b.top,
                                    live: a.left < b.left || a.bottom <= b.top,
                                    fits: (inner / 2 - edges) / rem,
                                    // A card that is neither wide nor a picture of an app's frame
                                    // is set by the 18rem a phone draws a copy at alone.
                                    free:
                                        state.closest('.site-states-wide') === null &&
                                        state.querySelector(
                                            '.site-copy > :is(.dk-app, .dk-tabbar-page, .dk-tabbar)'
                                        ) === null,
                                };
                            }
                        )
                    );
                    const at = `${path} at ${String(width)} in ${scheme}`;
                    // Side by side wherever each copy keeps the 18rem a phone draws it at, and
                    // stacked, the live copy first, while side by side light is on the left.
                    const wrong = out
                        .filter(
                            ({ side, live, fits, free }) =>
                                (free && side !== fits >= 18) ||
                                live !== (side ? scheme === 'light' : true)
                        )
                        .map(({ name, side }) => `${name}, ${side ? 'side by side' : 'stacked'}`);
                    expect(wrong, at).toEqual([]);
                    if (path === '/controls/' && width === 768)
                        expect(
                            out.every(({ side }) => side),
                            at
                        ).toBe(true);
                }
            }
        }
    });

    test("keeps an app's frame picture at least 20rem wide, stacking its copies until both fit", async ({
        page,
    }) => {
        for (const width of [390, 768, 800, 1024, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/app-pieces/');
            const out = await page.evaluate(() =>
                [...document.querySelectorAll('.site-state')].flatMap((state) => {
                    const frames = [
                        ...state.querySelectorAll('.site-copy > :is(.dk-app, .dk-tabbar-page)'),
                        ...state.querySelectorAll('.site-copy > .dk-tabbar'),
                    ];
                    const [a, b] = [...state.querySelectorAll('.site-copy')].map((copy) =>
                        copy.getBoundingClientRect()
                    );
                    if (frames.length === 0 || !a || !b) return [];
                    return [
                        {
                            name: state.querySelector('.site-state-name')?.textContent ?? '',
                            side: a.top === b.top,
                            narrowest: Math.min(
                                ...frames.map((frame) => frame.getBoundingClientRect().width)
                            ),
                        },
                    ];
                })
            );
            expect(out.length).toBeGreaterThan(0);
            for (const { name, side, narrowest } of out) {
                if (side)
                    expect(narrowest, `${name} at ${String(width)}`).toBeGreaterThanOrEqual(320);
            }
            // At 1280 the cards have room for both, and at 768 they stack rather than squeeze.
            if (width === 1280) expect(out.every(({ side }) => side)).toBe(true);
            if (width === 768) expect(out.some(({ side }) => side)).toBe(false);
        }
    });

    test('ends each copy under what it holds rather than stretching it to the copy beside it', async ({
        page,
    }) => {
        for (const path of STATED) {
            for (const width of [768, 1280]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                // A picture's box is measured once it has loaded.
                await page.waitForFunction(() =>
                    [...document.images].every((image) => image.complete)
                );
                const stretched = await page.evaluate(() =>
                    [...document.querySelectorAll('.site-copy')].flatMap((copy) => {
                        const style = getComputedStyle(copy);
                        const ends = [...copy.children].flatMap((part) => {
                            const box = part.getBoundingClientRect();
                            if (box.height === 0) return [];
                            return [box.bottom + parseFloat(getComputedStyle(part).marginBottom)];
                        });
                        const foot =
                            copy.getBoundingClientRect().bottom -
                            parseFloat(style.paddingBottom) -
                            parseFloat(style.borderBottomWidth);
                        // A copy with nothing drawn in it has nothing to end under.
                        if (ends.length === 0) return [];
                        return foot - Math.max(...ends) > 1
                            ? [copy.closest('.site-state')?.querySelector('h3')?.textContent ?? '']
                            : [];
                    })
                );
                expect(stretched, `${path} at ${String(width)}`).toEqual([]);
            }
        }
    });

    test("sets the sheet's preview on its frame's floor in both themes", async ({ page }) => {
        for (const scheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme: scheme });
            for (const width of [390, 768, 1280]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto('/controls/');
                const gap = await page.locator('.site-other .dk-dialog-sheet').evaluate((sheet) => {
                    const copy = sheet.closest('.site-copy');
                    if (!copy) return Infinity;
                    return (
                        copy.getBoundingClientRect().bottom -
                        parseFloat(getComputedStyle(copy).borderBottomWidth) -
                        sheet.getBoundingClientRect().bottom
                    );
                });
                expect(Math.abs(gap), `${String(width)} in ${scheme}`).toBeLessThanOrEqual(0.5);
            }
        }
    });

    test("sets each card's title lighter than its section's heading", async ({ page }) => {
        for (const path of STATED) {
            await page.goto(path);
            const heavier = await page.evaluate(() =>
                [...document.querySelectorAll('.site-state-name')].flatMap((name) => {
                    const heading = name.closest('section')?.querySelector(':scope > h2');
                    if (!heading) return [name.textContent];
                    const weight = (element: Element) =>
                        parseFloat(getComputedStyle(element).fontWeight);
                    return weight(name) < weight(heading) ? [] : [name.textContent];
                })
            );
            expect(heavier, path).toEqual([]);
        }
    });

    test("sets each chip under its state's name, at its start, on a phone and a wide screen", async ({
        page,
    }) => {
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            for (const path of [...STATED, OWN_PALETTE]) {
                await page.goto(path);
                const beside = await page.evaluate(() =>
                    [...document.querySelectorAll('.site-state-head')].flatMap((head) => {
                        const name = head.querySelector('.site-state-name');
                        const chip = head.querySelector('.site-state-attribute');
                        if (!name || !chip) return ['a head with no name or no chip'];
                        const [above, below] = [name, chip].map((each) =>
                            each.getBoundingClientRect()
                        );
                        return above &&
                            below &&
                            below.top >= above.bottom &&
                            below.left === above.left
                            ? []
                            : [name.textContent];
                    })
                );
                expect(beside, `${path} at ${String(width)}`).toEqual([]);
            }
        }
    });

    test('draws the other classes a state is made with as plain text, at 4.5 to 1 on its card in both themes', async ({
        page,
    }) => {
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            for (const path of [...STATED, OWN_PALETTE]) {
                await page.goto(path);
                const lists = await page.evaluate(() => {
                    // A color as the browser draws it, read back from a canvas, as hex and alpha.
                    const context = document.createElement('canvas').getContext('2d', {
                        willReadFrequently: true,
                    });
                    if (!context) throw new Error('expected a canvas to read colors on');
                    const drawn = (color: string) => {
                        context.clearRect(0, 0, 1, 1);
                        context.fillStyle = color;
                        context.fillRect(0, 0, 1, 1);
                        const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(0, 0, 1, 1).data;
                        const hex = `#${[r, g, b].map((part) => part.toString(16).padStart(2, '0')).join('')}`;
                        return { hex, alpha: a, opaque: a === 255 };
                    };
                    return [...document.querySelectorAll('.site-state-with + code')].map((list) => {
                        const style = getComputedStyle(list);
                        // The muted color where the list is, read on a probe in its own card.
                        const card = list.closest('.site-state') ?? document.body;
                        const probe = card.appendChild(document.createElement('span'));
                        probe.style.color = 'var(--dk-muted)';
                        const muted = drawn(getComputedStyle(probe).color).hex;
                        probe.remove();
                        // The first opaque ground at or above the list.
                        let ground = '';
                        for (
                            let at: Element | null = list;
                            at && ground === '';
                            at = at.parentElement
                        ) {
                            const back = drawn(getComputedStyle(at).backgroundColor);
                            if (back.opaque) ground = back.hex;
                        }
                        return {
                            words: list.textContent,
                            framed:
                                parseFloat(style.borderTopWidth) > 0 ||
                                parseFloat(style.paddingLeft) > 0 ||
                                drawn(style.backgroundColor).alpha > 0,
                            color: drawn(style.color).hex,
                            muted,
                            ground,
                        };
                    });
                });
                expect(lists.length, path).toBeGreaterThan(0);
                for (const { words, framed, color, muted, ground } of lists) {
                    const where = `${colorScheme}, ${path}, ${words}`;
                    expect(framed, where).toBe(false);
                    expect(color, where).toBe(muted);
                    expect(ground, where).not.toBe('');
                    expect(contrast(color, ground), where).toBeGreaterThanOrEqual(4.5);
                }
            }
        }
    });

    test("lists only an App frame card's own classes, and nowhere the class that hides words", async ({
        page,
    }) => {
        const frame = SECTIONS.get('app-frame');
        expect(frame).toBeDefined();
        await page.goto('/app-pieces/');
        const lists = await page
            .locator('main > section:has(> h2#app-frame) .site-state-with + code')
            .allTextContents();
        expect(lists.length).toBeGreaterThan(0);
        for (const list of lists) {
            for (const name of list.split(/\s+/))
                expect(frame && listedIn(frame, name), `${name} in ${list}`).toBe(true);
        }
        for (const path of [...STATED, OWN_PALETTE]) {
            await page.goto(path);
            const all = await page.locator('.site-state-with + code').allTextContents();
            expect(all.join(' ').split(/\s+/), path).not.toContain('dk-visually-hidden');
        }
    });

    test("keeps a wrapped chip's edges and padding on each line, and its lines apart, at 390 wide", async ({
        page,
        browserName,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        // A chip long enough to wrap on a phone, at the usual text size and, where the browser
        // lets a test set it, at twice that.
        const chip = page
            .locator('.site-state-attribute > code:first-of-type')
            .filter({ hasText: /^class="dk-button-grid dk-button-grid-tall"$/ });
        for (const scale of browserName === 'chromium' ? [1, 2] : [1]) {
            await page.goto('/app-pieces/');
            if (scale !== 1) await textSize(page, scale);
            await expect(chip).toHaveCount(1);
            const drawn = await chip.evaluate((code) => {
                const style = getComputedStyle(code);
                const lines = [...code.getClientRects()];
                return {
                    lines: lines.length,
                    cloned:
                        style.boxDecorationBreak === 'clone' ||
                        style.getPropertyValue('-webkit-box-decoration-break') === 'clone',
                    // The room between each line's frame and the frame of the line under it.
                    apart: Math.min(
                        ...lines.slice(1).map((line, at) => line.top - (lines[at]?.bottom ?? 0))
                    ),
                };
            });
            const where = `at ${String(scale)} times the text size`;
            expect(drawn.lines, where).toBeGreaterThan(1);
            expect(drawn.cloned, where).toBe(true);
            expect(drawn.apart, where).toBeGreaterThan(0);
        }
    });

    test("keeps a wrapped list of other classes at the body's line height, under its chip, at 390 wide", async ({
        page,
        browserName,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        // At the usual text size and, where the browser lets a test set it, at twice that.
        for (const scale of browserName === 'chromium' ? [1, 2] : [1]) {
            await page.goto('/explainer-pieces/');
            if (scale !== 1) await textSize(page, scale);
            const lists = await page.evaluate(() =>
                [...document.querySelectorAll('.site-state-with + code')].map((list) => {
                    const chip = list.closest('.site-state-attribute');
                    const framed = chip?.querySelector(':scope > code:first-of-type');
                    // The step between two lines of code at the body's leading, set at the list's
                    // size in a probe inside its chip, as the browser lays them out.
                    const probe = (chip ?? document.body).appendChild(
                        document.createElement('span')
                    );
                    probe.style.display = 'block';
                    probe.style.lineHeight = 'var(--dk-leading-body)';
                    const code = probe.appendChild(document.createElement('code'));
                    const [first, second] = [new Text('a'), new Text('a')];
                    code.append(first, document.createElement('br'), second);
                    const top = (node: Text) => {
                        const range = document.createRange();
                        range.selectNodeContents(node);
                        return range.getBoundingClientRect().top;
                    };
                    const leading = top(second) - top(first);
                    probe.remove();
                    const lines = [...list.getClientRects()];
                    const tops = [...new Set(lines.map((line) => line.top))];
                    const chipLines = [...(framed?.getClientRects() ?? [])];
                    return {
                        words: list.textContent,
                        leading,
                        // The step from each line of the list to the next.
                        step: Math.max(0, ...tops.slice(1).map((top, at) => top - (tops[at] ?? 0))),
                        wrapped: tops.length > 1,
                        under:
                            chip !== null &&
                            (lines[0]?.top ?? 0) >= (chipLines.at(-1)?.bottom ?? Infinity),
                    };
                })
            );
            const where = `at ${String(scale)} times the text size`;
            expect(lists.filter(({ wrapped }) => wrapped).length, where).toBeGreaterThan(0);
            for (const { words, leading, step, wrapped, under } of lists) {
                expect(leading, `${words} ${where}`).toBeGreaterThan(0);
                // Half a pixel over, for the line boxes the engine rounds as it lays them out.
                if (wrapped)
                    expect.soft(step, `${words} ${where}`).toBeLessThanOrEqual(leading + 0.5);
                expect.soft(under, `${words} under its chip ${where}`).toBe(true);
            }
        }
    });

    test("reads each card's other classes after its name and chip, in the same paragraph, and lets find in page reach one", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        for (const path of [...STATED, OWN_PALETTE]) {
            await page.goto(path);
            const heads = page.locator('.site-state-head:has(.site-state-with)');
            // Each head's paragraph as its text is written, part by part in order: the hidden
            // words, the chip, the word before the list, and the list.
            const written = await heads.evaluateAll((all) =>
                all.map((head) => ({
                    name: head.querySelector('.site-state-name')?.textContent.trim() ?? '',
                    parts: [
                        ...head.querySelectorAll(
                            '.site-state-attribute > .dk-visually-hidden, .site-state-attribute code, .site-state-with'
                        ),
                    ].map((part) => ({
                        [part.localName === 'code' ? 'code' : 'text']: part.textContent
                            .replaceAll(/\s+/g, ' ')
                            .trim(),
                    })),
                }))
            );
            expect(written.length, path).toBeGreaterThan(0);
            // The accessibility tree holds the name, then one paragraph with the chip after its
            // hidden words and the list after the chip, read from the tree's snapshot unescaped.
            for (const [at, { name, parts }] of written.entries()) {
                const head = heads.nth(at);
                const tree: unknown = parse(await head.ariaSnapshot());
                await expect(head.getByRole('heading', { level: 3 }), path).toHaveAccessibleName(
                    name
                );
                expect(tree, `${path}, ${name}`).toEqual([
                    expect.stringMatching(/^heading /),
                    { paragraph: parts },
                ]);
            }
        }
        // The browser's own search finds a list's last class inside the list.
        await page.goto('/explainer-pieces/');
        const list = (await page.locator('.site-state-with + code').first().textContent()) ?? '';
        const last = list.trim().split(/\s+/).at(-1) ?? '';
        const found = await page.evaluate((word) => {
            const find = (window as unknown as { find: (text: string, cased: boolean) => boolean })
                .find;
            const where: string[] = [];
            while (where.length < 20 && find.call(window, word, true)) {
                const node = getSelection()?.anchorNode?.parentElement;
                where.push(node?.closest('.site-state-with + code') ? 'list' : 'elsewhere');
            }
            return where;
        }, last);
        expect(found, last).toContain('list');
    });

    test("breaks a state's code only between its words, and names every class of its section's pieces it uses", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        for (const path of [...STATED, OWN_PALETTE]) {
            await page.goto(path);
            const states = await page.evaluate(() =>
                [...document.querySelectorAll('.site-state')].map((state) => {
                    const name = state.querySelector('.site-state-name')?.textContent ?? '';
                    const section =
                        state.closest('section')?.querySelector(':scope > h2')?.id ?? '';
                    const chip = state.querySelector('.site-state-attribute');
                    if (!chip) return { name, section, wrong: [`${name}: no chip`], drawn: [] };
                    const text = chip.querySelector('code')?.textContent ?? '';
                    // Each word the chip shows on one line, found by its place in the text.
                    const nodes: Text[] = [];
                    const walker = document.createTreeWalker(chip, NodeFilter.SHOW_TEXT);
                    while (walker.nextNode()) {
                        const node = walker.currentNode as Text;
                        if (!node.parentElement?.closest('.dk-visually-hidden')) nodes.push(node);
                    }
                    // A word starts in the node it is in, and ends where its last letter is,
                    // never at the edge of a node on the line before.
                    const at = (offset: number, end: boolean) => {
                        let left = offset;
                        for (const node of nodes) {
                            if (left < node.length || (end && left === node.length))
                                return { node, left };
                            left -= node.length;
                        }
                        throw new Error('past the end');
                    };
                    const all = nodes.map((node) => node.data).join('');
                    const broken = [...all.matchAll(/\S+/g)].flatMap((word) => {
                        const range = document.createRange();
                        const start = at(word.index, false);
                        const end = at(word.index + word[0].length, true);
                        range.setStart(start.node, start.left);
                        range.setEnd(end.node, end.left);
                        const lines = new Set(
                            [...range.getClientRects()].map((rect) => Math.round(rect.top))
                        );
                        return lines.size > 1 ? [`${name}: ${word[0]} breaks`] : [];
                    });
                    // Every kit class the state's copies draw that the chip does not name, past the
                    // explainer the page draws a piece inside, which is the page's own frame.
                    const named = new Set(all.split(/[\s"=]+/));
                    const drawn = new Set(
                        [...state.querySelectorAll('.site-copy *:not(.site-explained)')].flatMap(
                            (element) =>
                                [...element.classList].filter((each) => each.startsWith('dk-'))
                        )
                    );
                    return {
                        name,
                        section,
                        wrong: [...broken, ...(text === '' ? [`${name}: an empty chip`] : [])],
                        drawn: [...drawn].filter((each) => !named.has(each)),
                    };
                })
            );
            // Each of those its section's pieces own, or no section's, is one the chip leaves out.
            const wrong = states.flatMap(({ name, section, wrong, drawn }) => {
                const pieces = SECTIONS.get(section);
                if (pieces === undefined) return [`${name}: no section with the id ${section}`];
                const missing = drawn.filter((each) => listedIn(pieces, each));
                return [
                    ...wrong,
                    ...(missing.length > 0 ? [`${name}: ${missing.join(' ')} not named`] : []),
                ];
            });
            expect(wrong, path).toEqual([]);
        }
    });

    test("lets find in page match a run of a chip's words", async ({ page }) => {
        await page.goto('/controls/');
        const found = await page.evaluate(() => {
            // The browser's own search, which the DOM's types leave out as nonstandard.
            const find = (window as unknown as { find: (text: string, cased: boolean) => boolean })
                .find;
            const where: string[] = [];
            while (where.length < 10 && find.call(window, 'dk-dialog dk-dialog-sheet', true)) {
                const node = getSelection()?.anchorNode?.parentElement;
                where.push(node?.closest('.site-state-attribute') ? 'chip' : 'elsewhere');
            }
            return where;
        });
        expect(found).toContain('chip');
    });

    test("hides the other theme's copy in forced colors, which draw both in the system's colors", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        for (const path of STATED) {
            await page.goto(path);
            await forceColors(page);
            const wrong = await page.evaluate(() =>
                [...document.querySelectorAll('.site-state')].flatMap((state) => {
                    const room = state.querySelector('.site-state-copies');
                    const other = state.querySelector('.site-other');
                    const copy = state.querySelector('.site-copy:not(.site-other)');
                    // A state drawn alone has its live copy only, which takes the card's width.
                    const alone = state.classList.contains('site-state-alone');
                    if (!room || !copy || (!other && !alone))
                        return ['a state without both copies'];
                    const inner =
                        room.clientWidth -
                        parseFloat(getComputedStyle(room).paddingLeft) -
                        parseFloat(getComputedStyle(room).paddingRight);
                    const shown = other !== null && other.getClientRects().length > 0;
                    const full = Math.abs(copy.getBoundingClientRect().width - inner) <= 1;
                    return shown || !full
                        ? [state.querySelector('.site-state-name')?.textContent ?? '']
                        : [];
                })
            );
            expect(wrong, path).toEqual([]);
        }
    });
});

test.describe('how each state is shown', () => {
    test('fills the column with its two copies on a wide screen', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/controls/');
        const gaps = await page.evaluate(() => {
            const main = document.querySelector('.dk-page');
            if (!main) return [];
            const style = getComputedStyle(main);
            const right = main.getBoundingClientRect().right - parseFloat(style.paddingRight);
            // Each card runs to the column's edge, and its last copy to the card's padding.
            return [...document.querySelectorAll('.site-state')].flatMap((state) => {
                const room = state.querySelector('.site-state-copies');
                const last = [...state.querySelectorAll('.site-copy')].at(-1);
                if (!room || !last) return [Infinity];
                const inner =
                    room.getBoundingClientRect().right -
                    parseFloat(getComputedStyle(room).paddingRight);
                return [
                    Math.round(right - state.getBoundingClientRect().right),
                    Math.round(inner - last.getBoundingClientRect().right),
                ];
            });
        });
        expect(gaps.length).toBeGreaterThan(0);
        expect(gaps.filter((gap) => Math.abs(gap) > 1)).toEqual([]);
    });

    test('names each copy by its theme, marks the live one, and calls a picture a picture', async ({
        page,
    }) => {
        for (const [scheme, theme, other] of [
            ['light', 'Light', 'Dark'],
            ['dark', 'Dark', 'Light'],
        ] as const) {
            await page.emulateMedia({ colorScheme: scheme });
            // A live state's copies, and a pictured state's, which a page of live states holds
            // too where a live copy would act as the page loads.
            const live = [`${theme} Live`, `${other}, preview only`].join('|');
            const pictured = [`${theme}, a picture`, `${other}, a picture`].join('|');
            for (const [path, pictures] of [
                ['/controls/', 'some'],
                ['/layouts/', 'some'],
                ['/page-chrome/', 'all'],
            ] as const) {
                await page.goto(path);
                // The words a reader sees, which the page's theme decides.
                const shown = await page.evaluate(() =>
                    [...document.querySelectorAll('.site-state')].map((state) => ({
                        pictured: state.classList.contains('site-state-pictured'),
                        alone: state.classList.contains('site-state-alone'),
                        labels: [...state.querySelectorAll<HTMLElement>('.site-copy-label')]
                            .map((label) => label.innerText.replaceAll(/\s+/g, ' ').trim())
                            .join('|'),
                    }))
                );
                const at = `${path} in ${scheme}`;
                expect(
                    // A state drawn alone has its live copy only.
                    shown.filter(({ pictured: picture, alone, labels }) =>
                        picture ? labels !== pictured : labels !== (alone ? `${theme} Live` : live)
                    ),
                    at
                ).toEqual([]);
                const drawn = shown.filter(({ pictured: picture }) => picture).length;
                if (pictures === 'all') expect(drawn, at).toBe(shown.length);
                else {
                    expect(drawn, at).toBeGreaterThan(0);
                    expect(drawn, at).toBeLessThan(shown.length);
                }
            }
        }
    });

    test('frames a copy that cannot be tried with a dashed edge, and a live one with a solid edge', async ({
        page,
    }) => {
        for (const path of ['/controls/', '/layouts/', '/page-chrome/']) {
            await page.goto(path);
            const edges = await page.evaluate(() =>
                [...document.querySelectorAll('.site-copy')].map((copy) => ({
                    inert: copy.hasAttribute('inert'),
                    edge: getComputedStyle(copy).borderTopStyle,
                }))
            );
            expect(edges.length, path).toBeGreaterThan(0);
            expect(
                edges.filter(({ inert, edge }) => edge !== (inert ? 'dashed' : 'solid')),
                path
            ).toEqual([]);
        }
    });

    test('sets light on the left and dark on the right on a wide screen, and the live copy first on a phone', async ({
        page,
    }) => {
        for (const scheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme: scheme });
            for (const [width, phone] of [
                [1280, false],
                [390, true],
            ] as const) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto('/controls/');
                const out = await page.evaluate(
                    ({ scheme, phone }) =>
                        // A state drawn alone has no other copy to stand beside.
                        [
                            ...document.querySelectorAll('.site-state:not(.site-state-alone)'),
                        ].flatMap((state) => {
                            const live = state.querySelector('.site-copy:not(.site-other)');
                            const other = state.querySelector('.site-other');
                            if (!live || !other) return ['a state without both copies'];
                            const [a, b] = [live, other].map((copy) =>
                                copy.getBoundingClientRect()
                            );
                            if (!a || !b) return ['a state whose copies have no box'];
                            const right = phone
                                ? a.bottom <= b.top
                                : scheme === 'light'
                                  ? a.right <= b.left
                                  : b.right <= a.left;
                            return right
                                ? []
                                : [state.querySelector('.site-state-name')?.textContent ?? ''];
                        }),
                    { scheme, phone }
                );
                expect(out, `${String(width)} in ${scheme}`).toEqual([]);
            }
        }
    });

    test('answers a tap on a preview with a note, and its button switches the theme', async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/controls/');
        const state = page.locator('.site-state').filter({ hasText: 'A field with an error' });
        const preview = state.locator('.site-other');
        const note = page.locator('.site-preview-note');
        await expect(note).toHaveCount(0);
        // A preview is inert, so a tap on it reaches what is under it, as a reader's would.
        const box = await preview.boundingBox();
        if (!box) throw new Error('no preview');
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(note).toHaveCount(1);
        await expect(note).toHaveText(
            'This is only a preview of the dark theme. Try the one marked Live, or switch to dark.'
        );
        await expect(page.locator(STATUS)).toHaveText(
            'This is only a preview of the dark theme. Try the light one.'
        );
        // Escape closes it, and so does a tap anywhere else.
        await page.keyboard.press('Escape');
        await expect(note).toHaveCount(0);
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(note).toHaveCount(1);
        await page.getByRole('heading', { level: 1 }).click();
        await expect(note).toHaveCount(0);
        // Its button switches the page, as the page's own switch does.
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await note.getByRole('button', { name: 'switch to dark' }).click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(ownChoice(page, 'Dark')).toBeChecked();
        await expect(note).toHaveCount(0);
        await expect(page.locator(STATUS)).toHaveText('The theme is dark now.');
        // Focus goes to the live copy beside it, rather than back to the start of the page.
        await expect(state.locator('.site-copy:not(.site-other)')).toBeFocused();
    });

    test('leaves the preview note on the page when Escape closes an open panel', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const opener = page
            .getByRole('group', { name: 'A button whose panel starts open', exact: true })
            .getByRole('button', { name: 'Filters' });
        const preview = page
            .locator('.site-state')
            .filter({ hasText: 'A field with an error' })
            .locator('.site-other');
        const note = page.locator('.site-preview-note');
        // Firefox gives a page no press outside its screen.
        await preview.scrollIntoViewIfNeeded();
        const box = await preview.boundingBox();
        if (!box) throw new Error('no preview');
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(note).toHaveCount(1);
        await expect(opener).toHaveAttribute('aria-expanded', 'true');
        // Escape on the panel's own button is the panel's, so the note waits for the next one.
        await opener.press('Escape');
        await expect(opener).toHaveAttribute('aria-expanded', 'false');
        await expect(note).toHaveCount(1);
        await opener.press('Escape');
        await expect(note).toHaveCount(0);
    });

    test('holds the preview note for its full time though a copy was said on the line just before', async ({
        page,
        context,
    }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.emulateMedia({ colorScheme: 'light' });
        // The clock stands still from the start, so time moves only by the test's own steps. It can
        // only be stopped at a time it has not yet passed, so it stops a second after it starts.
        const time = Date.now();
        await page.clock.install({ time });
        await page.clock.pauseAt(time + 1000);
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        // The clipboard answers in its own time, so the clock is stepped a little at a time until
        // the copy's words are on the line, and the tap comes no more than a step after them.
        await expect
            .poll(async () => {
                await page.clock.runFor(50);
                return page.locator(STATUS).textContent();
            })
            .toBe('Copied.');
        // A tap on a preview while the copy's words are still on the line.
        const preview = page
            .locator('.site-state')
            .filter({ hasText: 'A field with an error' })
            .locator('.site-other');
        const box = await preview.boundingBox();
        if (!box) throw new Error('no preview');
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await page.clock.runFor(150);
        const said = 'This is only a preview of the dark theme. Try the light one.';
        // On a log, put in beside the copy's words, which another part said, and on a line kept as a
        // status, in their place.
        if ((await page.locator(STATUS).getAttribute('role')) === 'log')
            await expect(page.locator(`${STATUS} > *`)).toHaveText(['Copied.', said]);
        else await expect(page.locator(STATUS)).toHaveText(said);
        // Past when the copy's words were due to leave, the note is still on the line.
        await page.clock.runFor(1900);
        await expect(page.locator(STATUS)).toHaveText(said);
        // And it leaves in its own time.
        await page.clock.runFor(300);
        await expect(page.locator(STATUS)).toHaveText('');
    });

    test('closes the note when the page changes theme some other way, so it never names the wrong one', async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/controls/');
        const preview = page
            .locator('.site-state')
            .filter({ hasText: 'A field with an error' })
            .locator('.site-other');
        const box = await preview.boundingBox();
        if (!box) throw new Error('no preview');
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(page.locator('.site-preview-note')).toHaveCount(1);
        // With System chosen, the system turning dark changes the page with no click to close it.
        await page.emulateMedia({ colorScheme: 'dark' });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(page.locator('.site-preview-note')).toHaveCount(0);
    });

    test('takes a drag that only ends on a preview for no tap on it', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/controls/');
        const state = page.locator('.site-state').filter({ hasText: 'A field with an error' });
        const [from, to] = await Promise.all([
            state.locator('.site-copy:not(.site-other)').boundingBox(),
            state.locator('.site-other').boundingBox(),
        ]);
        if (!from || !to) throw new Error('no copies');
        // From the gap between the two copies, which is the state's own, to the preview.
        await page.mouse.move((from.x + from.width + to.x) / 2, to.y + to.height / 2);
        await page.mouse.down();
        await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 4 });
        await page.mouse.up();
        await expect(page.locator('.site-preview-note')).toHaveCount(0);
        // And a tap that starts there too opens it, so the drag is what was refused.
        await page.mouse.click(to.x + to.width / 2, to.y + to.height / 2);
        await expect(page.locator('.site-preview-note')).toHaveCount(1);
    });

    // Each page of states is a test of its own, so each has its own time.
    for (const path of [
        '/controls/',
        '/app-pieces/',
        '/layouts/',
        '/page-chrome/',
        '/explainer-pieces/',
    ]) {
        test(`answers a tap on a button or link in a picture with the note, on ${path}`, async ({
            page,
        }) => {
            await page.emulateMedia({ colorScheme: 'light' });
            const said = 'This is only a picture, so its buttons and links do nothing.';
            const note = page.locator('.site-preview-note');
            await page.goto(path);
            const pictures = page.locator('.site-state-pictured .site-copy');
            expect(await pictures.count(), path).toBeGreaterThan(0);
            // Each copy of each picture, in the page's theme and the other, the first of its
            // buttons and links drawn larger than the pixel an element out of sight keeps.
            let tapped = 0;
            for (const copy of await pictures.all()) {
                const pressables = copy.locator('a[href], button');
                const shown = await pressables.evaluateAll((all) =>
                    all.findIndex((element) => {
                        const box = element.getBoundingClientRect();
                        return box.width > 1 && box.height > 1;
                    })
                );
                if (shown === -1) continue;
                const target = pressables.nth(shown);
                await target.scrollIntoViewIfNeeded();
                const box = await target.boundingBox();
                if (!box) throw new Error(`${path}: a button with no box`);
                await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
                await expect(note, path).toHaveCount(1);
                await expect(note, path).toHaveText(said);
                await expect(page.locator(STATUS), path).toHaveText(said);
                // A tap on the picture's label, which is no button, closes it and brings none. A
                // picture can be taller than the screen, so the label is brought into view first.
                await copy.locator('.site-copy-label').scrollIntoViewIfNeeded();
                const label = await copy.locator('.site-copy-label').boundingBox();
                if (!label) throw new Error(`${path}: a picture with no label`);
                await page.mouse.click(label.x + 2, label.y + label.height / 2);
                await expect(note, path).toHaveCount(0);
                tapped += 1;
            }
            expect(tapped, path).toBeGreaterThan(0);
        });
    }

    test('brings no note for a tap where a link out of sight sits in a picture', async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/page-chrome/');
        // A skip link at the top of a pictured strip, as a demo's page draws one, out of sight
        // in its pixel until the keyboard reaches it, which it never does in a picture.
        const copy = page.locator('.site-state-pictured .site-copy').first();
        await copy.evaluate((picture) => {
            const skip = document.createElement('a');
            skip.className = 'dk-skip';
            skip.href = '#main-content';
            skip.textContent = 'Skip to content';
            picture.querySelector('.dk-strip')?.prepend(skip);
        });
        const skip = copy.locator('.dk-skip');
        await expect(skip).toHaveCount(1);
        await copy.scrollIntoViewIfNeeded();
        const box = await skip.boundingBox();
        if (!box) throw new Error('no skip link');
        expect(box.width).toBeLessThanOrEqual(1);
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(page.locator('.site-preview-note')).toHaveCount(0);
    });

    test("adds nothing to the keyboard's path for the previews until a tap brings the note", async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/controls/');
        /**
         * What the keyboard reaches in the main content outside the live copies.
         */
        const reached = () =>
            page.evaluate(() =>
                [
                    ...document.querySelectorAll<HTMLElement>(
                        'main :is(a[href], button, input, select, textarea, summary, [tabindex])'
                    ),
                ]
                    .filter(
                        (element) =>
                            element.tabIndex >= 0 &&
                            element.closest('[inert]') === null &&
                            element.closest('.site-copy') === null
                    )
                    .map(
                        (element) =>
                            ['dk-copy', 'dk-tab', 'dk-button-text', 'dk-code'].find((name) =>
                                element.classList.contains(name)
                            ) ?? element.tagName.toLowerCase()
                    )
            );
        const before = await reached();
        // Only the code's disclosures, tabs, frames and copy buttons, and the tests' links.
        expect(
            before.filter(
                (name) => !['summary', 'dk-tab', 'dk-code', 'dk-copy', 'a'].includes(name)
            )
        ).toEqual([]);
        const box = await page
            .locator('.site-state')
            .filter({ hasText: 'A field with an error' })
            .locator('.site-other')
            .boundingBox();
        if (!box) throw new Error('no preview');
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        const after = await reached();
        expect(after.filter((name) => name === 'dk-button-text')).toHaveLength(1);
        expect(after).toHaveLength(before.length + 1);
    });

    test('names the live copy of each state by the state, for a screen reader moving by control', async ({
        page,
    }) => {
        await page.goto('/controls/');
        await expect(
            page.getByRole('group', { name: 'An action', exact: true }).getByRole('button', {
                name: 'Filters',
            })
        ).toBeVisible();
    });

    test('flips a live toggle when it is pressed', async ({ page }) => {
        await page.goto('/controls/');
        const toggle = page
            .getByRole('group', { name: /^A toggle, starting on/ })
            .getByRole('button', { name: 'Members only' });
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-pressed', 'false');
        await toggle.press('Space');
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    });

    test('opens and closes the panel a live button names', async ({ page }) => {
        await page.goto('/controls/');
        const group = page.getByRole('group', {
            name: 'A button whose panel starts open',
            exact: true,
        });
        const button = group.getByRole('button', { name: 'Filters' });
        const panel = group.locator(`#${(await button.getAttribute('aria-controls')) ?? 'none'}`);
        await expect(panel).toBeVisible();
        await button.click();
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(panel).toBeHidden();
        await button.click();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await expect(panel).toBeVisible();
    });

    test("stands each summary on a page of states at least the kit's target tall and wide, with the kit's padding and none of the site's own", async ({
        page,
    }) => {
        for (const width of [1280, 390]) {
            await page.setViewportSize({ width, height: 900 });
            for (const path of ['/controls/', '/tokens/']) {
                await page.goto(path);
                const at = `${path} at ${String(width)}`;
                const summaries = await page
                    .locator(
                        ':is(.site-code, .site-held, .site-reading, .site-worked) > summary:visible'
                    )
                    .evaluateAll((all) =>
                        all.map((summary) => {
                            const probe = document.createElement('div');
                            probe.style.height = 'var(--dk-target)';
                            summary.append(probe);
                            const target = probe.getBoundingClientRect().height;
                            probe.remove();
                            const style = getComputedStyle(summary);
                            const { width, height } = summary.getBoundingClientRect();
                            return {
                                what: summary.textContent.trim().slice(0, 40),
                                lineHeight: style.lineHeight,
                                top: parseFloat(style.paddingTop),
                                bottom: parseFloat(style.paddingBottom),
                                width,
                                height,
                                target,
                            };
                        })
                    );
                expect(summaries.length, at).toBeGreaterThan(0);
                for (const { what, lineHeight, top, bottom, width, height, target } of summaries) {
                    const name = `${at}: ${what}`;
                    expect(target, name).toBeGreaterThan(0);
                    expect(height, name).toBeGreaterThanOrEqual(target - 0.5);
                    expect(width, name).toBeGreaterThanOrEqual(target - 0.5);
                    // The kit pads a summary above and below by what its line lacks of the
                    // target, so padding of the site's own shows as any other figure.
                    expect(
                        lineHeight,
                        `${name}: its line height is a length the kit's padding is worked out from`
                    ).toMatch(/^\d+(\.\d+)?px$/);
                    const kits = Math.max(0, (target - parseFloat(lineHeight)) / 2);
                    expect(top, `${name}: the padding above it is the kit's`).toBeCloseTo(kits, 1);
                    expect(bottom, `${name}: the padding below it is the kit's`).toBeCloseTo(
                        kits,
                        1
                    );
                }
            }
        }
    });

    test('gives each thing that is clicked a pointer, a chosen tab the arrow where the kit gives one, and a target the size the kit holds to', async ({
        page,
    }) => {
        for (const [width, least] of [
            [1280, 24],
            [390, 44],
        ] as const) {
            await page.setViewportSize({ width, height: 900 });
            for (const [path, selector, opened] of [
                [
                    '/controls/',
                    '.site-code > summary, .site-code [role="tab"], main .dk-theme-switch label, .dk-site-brand, .dk-site-header-tools > .dk-theme-switch > button, .dk-site-header-tools .dk-theme-switch label',
                    'choices',
                ],
                ['/controls/', '.dk-site-header > nav :is(a, button)', 'pages'],
                [TOGETHER, '.site-together a, .site-masthead button', null],
            ] as const) {
                await page.goto(path);
                // The header's lists are open, one at a time as the browser holds them, so what
                // each holds is measured as drawn. A wide screen has the pages in view.
                if (opened === 'choices') {
                    await ownSwitch(page).locator('.dk-theme-switch-button').click();
                    await expect(
                        ownSwitch(page).getByRole('radio', { name: 'System' })
                    ).toBeVisible();
                }
                const menu = page.getByRole('banner').getByRole('button', { name: 'Menu' });
                if (opened === 'pages' && width < 640) await menu.click();
                if (opened === 'pages')
                    await expect(
                        page.getByRole('banner').getByRole('navigation').getByRole('link')
                    ).toHaveText(NAMED);
                const found = await page.evaluate((within) => {
                    // Whether the kit the site loads gives a chosen tab the arrow, read from a bare
                    // selected tab drawn with it and taken away, since a release from before that
                    // rule still gives one the hand.
                    const holder = document.createElement('div');
                    holder.innerHTML =
                        '<button type="button" class="dk-tab" role="tab" aria-selected="true">Tab</button>';
                    document.body.append(holder);
                    const arrow =
                        getComputedStyle(holder.firstElementChild ?? holder).cursor === 'default';
                    holder.remove();
                    // The Menu button is out of sight on a wide screen, so it is no target there.
                    const drawn = [...document.querySelectorAll<HTMLElement>(within)].filter(
                        (element) =>
                            !element.matches('.dk-site-pages-button') || element.checkVisibility()
                    );
                    return drawn.map((element) => {
                        const chosen = element.matches(
                            '.dk-tab:is([aria-selected="true"], [aria-current="page"], [aria-current="step"])'
                        );
                        return {
                            what: element.textContent.trim().slice(0, 30),
                            chosen,
                            height: element.getBoundingClientRect().height,
                            cursor: getComputedStyle(element).cursor,
                            wanted: chosen && arrow ? 'default' : 'pointer',
                        };
                    });
                }, selector);
                expect(found.length, path).toBeGreaterThan(0);
                // Each page holds a chosen tab, so the kit's rule for one is read on both.
                if (opened !== 'pages')
                    expect(
                        found.some(({ chosen }) => chosen),
                        path
                    ).toBe(true);
                expect(
                    found.filter(
                        ({ height, cursor, wanted }) => height < least || cursor !== wanted
                    ),
                    `${path} at ${String(width)}`
                ).toEqual([]);
            }
        }
    });

    test("gives the theme's radios the kit's pointer and accent", async ({ page }) => {
        await page.goto('/');
        const radios = await page.locator('.dk-theme-switch input').evaluateAll((all) =>
            all.map((radio) => {
                const style = getComputedStyle(radio);
                const accent = getComputedStyle(document.documentElement)
                    .getPropertyValue('--dk-accent')
                    .trim();
                return {
                    cursor: style.cursor,
                    accented: style.accentColor !== 'auto' && accent !== '',
                };
            })
        );
        expect(radios.length).toBeGreaterThan(0);
        expect(radios.filter(({ cursor, accented }) => cursor !== 'pointer' || !accented)).toEqual(
            []
        );
    });

    test('keeps a copy button the same width whatever it says', async ({ page }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'clipboard', { value: undefined });
        });
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        // Found by its place rather than its name, which changes with its word.
        const button = page
            .locator('.site-state', {
                has: page.getByRole('heading', { name: 'An action', exact: true }),
            })
            .locator('.dk-copy')
            .first();
        await expect(button).toHaveAccessibleName('Copy Markup, An action');
        const before = (await button.boundingBox())?.width;
        await button.click();
        await expect(button).toHaveAccessibleName('Selected Markup, An action');
        expect((await button.boundingBox())?.width).toBe(before);
    });

    test('has its status line in the page before anything is copied, and only where code is', async ({
        page,
    }) => {
        await page.goto('/controls/');
        await expect(page.locator(STATUS)).toHaveCount(1);
        await page.goto('/tokens/');
        await expect(page.locator(LINE)).toHaveCount(0);
    });

    test('tells a phone how to copy what it selected, in words a phone has', async ({
        browser,
    }) => {
        const context = await browser.newContext({ hasTouch: true, isMobile: true });
        try {
            const page = await context.newPage();
            await page.addInitScript(() => {
                Object.defineProperty(navigator, 'clipboard', { value: undefined });
            });
            await page.goto('/controls/');
            await page.locator('summary', { hasText: 'The code, An action' }).click();
            await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
            await expect(page.locator(STATUS)).toHaveText(
                "Selected. Copy it with your device's copy command."
            );
        } finally {
            await context.close();
        }
    });
});

test.describe(() => {
    test.use({ javaScriptEnabled: false });

    test("keeps the switch's line for a visitor without script inside the header, on a phone with larger text", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 900 });
        await textSize(page, 2);
        await page.goto('/');
        const line = page.locator('body > .dk-site-header .dk-theme-switch-noscript');
        await expect(line).toBeVisible();
        const fit = await line.evaluate((element) => {
            const section = element.closest('.dk-site-header')?.getBoundingClientRect();
            const own = element.getBoundingClientRect();
            return {
                inside:
                    section !== undefined &&
                    own.bottom <= section.bottom + 0.5 &&
                    own.right <= section.right + 0.5,
                cut: element.scrollWidth > element.clientWidth + 1,
            };
        });
        expect(fit).toEqual({ inside: true, cut: false });
        expect(await sideways(page)).toBe(0);
    });

    test('says the switch needs scripts, where scripts are off', async ({ page }) => {
        await page.goto('/tokens/');
        await expect(page.locator('#theme + p')).toBeVisible();
        const note = page.locator('body > .dk-site-header .dk-theme-switch-noscript');
        await expect(note).toHaveText('With scripts on, a Theme switch sits here.');
        // The explainer's header holds the switch and its line, as every other page's does.
        await page.goto(ABOUT);
        await expect(note).toHaveText('With scripts on, a Theme switch sits here.');
    });
});

test.describe('the pieces together', () => {
    test('says its tabs and tiles lead to pages of the site before they show', async ({ page }) => {
        await page.goto(TOGETHER);
        const said = await page.locator('main > h1 ~ :is(.dk-lead, p)').evaluateAll((all) =>
            all
                .filter(
                    (words) =>
                        words.compareDocumentPosition(
                            document.querySelector('.site-masthead') ?? words
                        ) & Node.DOCUMENT_POSITION_FOLLOWING
                )
                .map((words) => words.textContent)
                .join(' ')
        );
        expect(said).toMatch(/\btabs\b/);
        expect(said).toMatch(/\btiles\b/);
        expect(said).toMatch(/(leads to|opens) a page of this site/);
    });

    test('holds a masthead with tabs on its rule, a raised panel of tiles, tiles in columns with drawings, an icon and a quiet Close, all live', async ({
        page,
    }) => {
        await page.goto(TOGETHER);
        const stack = page.locator('.site-together');
        await expect(stack.locator('[inert], .dk-picture')).toHaveCount(0);
        const tabs = stack.getByRole('navigation', { name: 'Pieces' }).getByRole('link');
        await expect(tabs).toHaveCount(3);
        await expect(stack.locator('.dk-tabs-on-rule [aria-current="page"]')).toHaveAttribute(
            'href',
            TOGETHER
        );
        await expect(
            stack.locator('.dk-panel-raised').getByRole('heading', { level: 3 })
        ).toBeVisible();
        await expect(stack.locator('.dk-panel-raised .dk-rows-tiles > li > a.dk-row')).toHaveCount(
            3
        );
        await expect(
            stack.locator('.dk-rows-columns > li > a.dk-row > .dk-row-picture')
        ).toHaveCount(ROUTES.filter((route) => 'card' in route).length);
        await expect(stack.locator('.site-masthead button .dk-icon')).toHaveCount(1);
        // The grounds' Close is in the dialog's corner, after its title, and none among answers.
        await expect(stack.locator('dialog > .dk-dialog-title + .dk-close > button')).toHaveCount(
            1
        );
        await expect(stack.locator('dialog .dk-dialog-actions')).toHaveCount(0);
        // The masthead's tabs are the one landmark named Pieces, the section around them a plain
        // one.
        await expect(page.getByRole('region', { name: 'Pieces' })).toHaveCount(0);
        await expect(page.getByRole('navigation', { name: 'Pieces' })).toHaveCount(1);
    });

    test("lays the chosen tab's line on the masthead's rule, and stands every tab on a line where they wrap", async ({
        page,
    }) => {
        for (const [width, scale] of [
            [1280, 1],
            [390, 1],
            [320, 2],
        ] as const) {
            if (scale !== 1) await textSize(page, scale);
            await page.setViewportSize({ width, height: 900 });
            await page.goto(TOGETHER);
            const at = `${String(width)} at text ${String(scale)}`;
            const drawn = await page.locator('.site-masthead').evaluate((masthead) => {
                const tabs = [...masthead.querySelectorAll('.dk-tab')];
                const chosen = masthead.querySelector('[aria-current="page"]');
                if (!chosen || tabs.length === 0) throw new Error('the masthead holds no tabs');
                return {
                    lines: new Set(tabs.map((tab) => Math.round(tab.getBoundingClientRect().top)))
                        .size,
                    rule: masthead.getBoundingClientRect().bottom,
                    chosen: chosen.getBoundingClientRect().bottom,
                    edges: tabs.map((tab) => getComputedStyle(tab).borderBottomWidth),
                };
            });
            expect(
                drawn.edges.filter((edge) => edge === '0px'),
                at
            ).toEqual([]);
            if (drawn.lines === 1)
                expect(Math.abs(drawn.rule - drawn.chosen), at).toBeLessThan(0.5);
            if (width === 320) expect(drawn.lines, at).toBeGreaterThan(1);
        }
    });

    test('opens the grounds on their title, holds them to the target and the audit, and closes them by Close or Escape back on the button', async ({
        page,
    }) => {
        await page.goto(TOGETHER);
        const opener = page.getByRole('button', { name: 'The grounds' });
        const dialog = page.getByRole('dialog', { name: 'The grounds on this page' });
        for (const width of [1280, 390]) {
            await page.setViewportSize({ width, height: 900 });
            await opener.click();
            await expect(dialog).toBeVisible();
            // Focus starts on the title, so a long list opens at its start.
            await expect(
                dialog.getByRole('heading', { name: 'The grounds on this page' })
            ).toBeFocused();
            const close = dialog.getByRole('button', { name: 'Close' });
            // The Close is the target at every width, in the corner beside the title.
            const corner = await dialog.evaluate((element) => {
                const button = element.querySelector('.dk-close button')?.getBoundingClientRect();
                if (!button) throw new Error('no Close');
                return { width: button.width, height: button.height };
            });
            expect(corner.width, String(width)).toBeGreaterThanOrEqual(44);
            expect(corner.height, String(width)).toBeGreaterThanOrEqual(44);
            await closeBesideTitle(dialog, String(width));
            const results = await new AxeBuilder({ page }).include('dialog').analyze();
            expect(
                results.violations.map(({ id }) => id),
                String(width)
            ).toEqual([]);
            if (width === 1280) await close.click();
            else await page.keyboard.press('Escape');
            await expect(dialog).toBeHidden();
            await expect(opener).toBeFocused();
        }
    });

    test('draws each ground apart from the one it sits on, wide and on a phone, in both themes and forced colors', async ({
        page,
    }) => {
        for (const forced of [false, true])
            for (const colorScheme of ['light', 'dark'] as const)
                for (const width of [320, 1280]) {
                    await page.emulateMedia({ colorScheme, forcedColors: 'none' });
                    if (forced) await forceColors(page);
                    await page.setViewportSize({ width, height: 900 });
                    await page.goto(TOGETHER);
                    const at = `${colorScheme}${forced ? ', forced colors' : ''} at ${String(width)}`;
                    // Each piece on a ground: its own ground, the ground under it, and whether its
                    // edge and its shadow are drawn.
                    const pieces = await page.evaluate(() => {
                        const clear = (color: string) =>
                            color === 'transparent' || /rgba\(.*, 0\)$/.test(color);
                        const opaque = (element: Element | null): string => {
                            for (let at = element; at; at = at.parentElement) {
                                const ground = getComputedStyle(at).backgroundColor;
                                if (!clear(ground)) return ground;
                            }
                            return getComputedStyle(document.documentElement).backgroundColor;
                        };
                        return [
                            ['raised panel', '.site-together .dk-panel-raised'],
                            [
                                'tile on the panel',
                                '.site-together .dk-panel-raised .dk-rows-tiles > li > a',
                            ],
                            ['tile on the page', '.site-together .dk-rows-columns > li > a'],
                        ].flatMap(([name, selector]) =>
                            [...document.querySelectorAll(selector ?? '')].map((piece) => {
                                const drawn = getComputedStyle(piece);
                                const under = opaque(piece.parentElement);
                                return {
                                    name,
                                    ground: opaque(piece),
                                    under,
                                    edge:
                                        drawn.borderTopStyle !== 'none' &&
                                        drawn.borderTopWidth !== '0px' &&
                                        !clear(drawn.borderTopColor) &&
                                        drawn.borderTopColor !== under,
                                    shadow: drawn.boxShadow !== 'none',
                                };
                            })
                        );
                    });
                    expect(pieces.length, at).toBeGreaterThan(0);
                    const astray = pieces.filter(({ name, ground, under, edge, shadow }) => {
                        // Forced colors paint every ground the system's, so an edge sets each apart.
                        if (forced) return !edge;
                        // A raised panel in light stands on the page's own ground, lifted by its edge
                        // and its shadow, and a tile always steps its ground off what holds it.
                        if (name === 'raised panel') return ground === under && !(edge && shadow);
                        return ground === under;
                    });
                    expect(
                        astray.map(
                            ({ name, ground, under }) => `${name ?? ''}: ${ground} on ${under}`
                        ),
                        at
                    ).toEqual([]);
                }
    });
});

test.describe('the links back to the contents', () => {
    /** The pages of states and the tokens page, each of which lists its sections. */
    const LISTED = [
        '/tokens/',
        '/controls/',
        '/app-pieces/',
        '/layouts/',
        '/page-chrome/',
        '/explainer-pieces/',
    ];

    /**
     * Where the heading of the next section starts in the page, or after the last section where
     * the page's own footer after its main content starts, whatever the page has scrolled to. A section after
     * it with no heading of its own is an error, not a reason to measure the footer.
     */
    const nextAfter = (section: Locator) =>
        section.evaluate((block) => {
            let sibling = block.nextElementSibling;
            while (sibling && sibling.localName !== 'section') sibling = sibling.nextElementSibling;
            const next = sibling
                ? sibling.querySelector(':scope > h2')
                : document.querySelector('body > main + .dk-footer');
            if (!next) {
                throw new Error(
                    sibling
                        ? 'the section after this one has no heading of its own'
                        : 'no footer after the main content'
                );
            }
            return next.getBoundingClientRect().top + window.scrollY;
        });

    /** The room between a section's tests and its end while the link is hidden. */
    const roomAfterTests = (section: Locator) =>
        section.evaluate(
            (block) =>
                block.getBoundingClientRect().bottom -
                (block.querySelector(':scope > .site-held')?.getBoundingClientRect().bottom ?? 0)
        );

    /**
     * The link that ends a section, after its tests, which leads to the list of contents. The kit
     * keeps it in sight on a narrower screen, and on a wide one out of sight, taking no room, until
     * it has focus.
     */
    const backOf = async (section: Locator, name: string, width: number) => {
        const wrapper = section.locator(':scope > :last-child');
        await expect(wrapper, name).toHaveClass(/\bdk-contents-back\b/);
        expect(
            await wrapper.evaluate((block) => block.previousElementSibling?.matches('.site-held')),
            name
        ).toBe(true);
        const back = wrapper.getByRole('link', { includeHidden: true });
        await expect(back, name).toHaveCount(1);
        await expect(back, name).toHaveText('Back to contents');
        await expect(back, name).toHaveAttribute('href', '#contents');
        if (width < 1024) {
            // In sight before anything has focus, at a target's size.
            await expect(back, name).toBeVisible();
            const box = await back.boundingBox();
            expect(box?.width ?? 0, name).toBeGreaterThan(24);
            expect(box?.height ?? 0, name).toBeGreaterThanOrEqual(width <= 768 ? 44 : 24);
        } else {
            expect(await wrapper.evaluateAll(outOfSight), name).toEqual([true]);
        }
        return back;
    };

    /**
     * Reaches the link from the tests before it, as the keyboard does, and checks it is shown whole
     * at a target's size: on a wide screen on a line of its own, moving the next section down by
     * its line and the step before it, less any room that step took while hidden, and narrower as
     * tall as a link in the list, with nothing moved.
     */
    const reachBack = async (section: Locator, back: Locator, name: string, width: number) => {
        const before = await nextAfter(section);
        const room = await roomAfterTests(section);
        await section.locator('.site-held > summary').focus();
        await section.page().keyboard.press('Tab');
        await expect(back, name).toBeFocused();
        await expect(back, name).toBeInViewport({ ratio: 1 });
        const own = await back.boundingBox();
        if (!own) throw new Error(`${name}: no link back`);
        expect(own.width, name).toBeGreaterThan(24);
        expect(own.height, name).toBeGreaterThanOrEqual(width <= 768 ? 44 : 24);
        const after = await nextAfter(section);
        if (width >= 1024) {
            // Its ring clear of the tests above it and of what comes after it, and what comes
            // after it moved down by its wrapper's line and the step before it. The kit takes the
            // hidden wrapper and its step out of the flow, so it keeps no room while hidden, in a
            // section that is a container of its own as in any other.
            const [scrolled, ring, tests, line, step] = await back.evaluate((link) => {
                const { outlineWidth, outlineOffset } = getComputedStyle(link);
                const wrapper = link.parentElement;
                return [
                    window.scrollY,
                    parseFloat(outlineWidth) + parseFloat(outlineOffset),
                    link
                        .closest('section')
                        ?.querySelector(':scope > .site-held')
                        ?.getBoundingClientRect().bottom ?? Infinity,
                    wrapper
                        ? wrapper.getBoundingClientRect().height +
                          parseFloat(getComputedStyle(wrapper).marginBlockStart)
                        : 0,
                    wrapper ? parseFloat(getComputedStyle(wrapper).marginBlockStart) : 0,
                ];
            });
            expect(line, name).toBeGreaterThanOrEqual(own.height);
            expect(step, name).toBeGreaterThan(0);
            expect(room, `${name}, the room while hidden`).toBeCloseTo(0, 1);
            expect(after - before, name).toBeCloseTo(line - room, 1);
            expect(own.y - ring, name).toBeGreaterThanOrEqual(tests - 0.5);
            expect(own.y + own.height + ring + scrolled, name).toBeLessThanOrEqual(after + 0.5);
            return;
        }
        expect(after, name).toBeCloseTo(before, 1);
        const listed = await section
            .page()
            .getByRole('navigation', { name: 'On this page' })
            .getByRole('link')
            .first()
            .boundingBox();
        expect(Math.round(own.height), name).toBe(Math.round(listed?.height ?? -1));
    };

    for (const path of LISTED) {
        for (const width of [1280, 1024, 820, 390]) {
            test(`ends each section of ${path} at ${String(width)} with a link back to the contents after its tests, which the keyboard reaches`, async ({
                page,
            }) => {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                const at = `${path} at ${String(width)}`;
                const list = page
                    .getByRole('main')
                    .getByRole('navigation', { name: 'On this page' });
                await expect(list, at).toHaveAttribute('id', 'contents');
                const sections = await page.locator('main > section').all();
                expect(sections.length, at).toBeGreaterThan(0);
                for (const section of sections) {
                    const name = `${at} ${(await section.locator(':scope > h2').textContent()) ?? ''}`;
                    const back = await backOf(section, name, width);
                    await reachBack(section, back, name, width);
                    // It leads to the list and moves focus there, so the list's first link is the
                    // next stop. The address is cleared first, so it is this link that sets it.
                    await page.evaluate(() => {
                        history.replaceState(null, '', location.pathname);
                    });
                    await page.keyboard.press('Enter');
                    await expect(page, name).toHaveURL(/#contents$/);
                    await expect(list, name).toBeFocused();
                    await expect(list.locator('#contents-name'), name).toBeInViewport();
                    await page.keyboard.press('Tab');
                    await expect(list.getByRole('link').first(), name).toBeFocused();
                }
            });
        }
    }

    for (const path of LISTED)
        test(`gives each section of ${path} one link back to the contents at 390 and 1280, the one link back the keyboard reaches before the next section`, async ({
            page,
        }) => {
            for (const width of [390, 1280]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                const at = `${path} at ${String(width)}`;
                const sections = await page.locator('main > section').all();
                expect(sections.length, at).toBeGreaterThan(0);
                for (const section of sections) {
                    const name = `${at} ${(await section.locator(':scope > h2').textContent()) ?? ''}`;
                    // One in the accessibility tree, whichever wrapper the width shows.
                    await expect(
                        section.getByRole('link', { name: 'Back to contents', exact: true }),
                        name
                    ).toHaveCount(1);
                    // Tab from the section's last stop before the link until focus leaves the
                    // section, counting the links back it stops on.
                    await section.locator(':scope > .site-held > summary').focus();
                    let reached = 0;
                    let left = false;
                    for (let press = 0; press < 4 && !left; press += 1) {
                        await page.keyboard.press('Tab');
                        const [inside, back] = await section.evaluate((block) => {
                            const focused = document.activeElement;
                            return [
                                block.contains(focused),
                                focused?.matches('a[href="#contents"]') ?? false,
                            ];
                        });
                        left = !inside;
                        if (inside && back) reached += 1;
                    }
                    expect(left, name).toBe(true);
                    expect(reached, name).toBe(1);
                }
            }
        });

    test("runs the list of contents in two columns on a phone, each link a thumb's size", async ({
        page,
    }) => {
        for (const path of LISTED) {
            for (const width of [390, 768, 820]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                const at = `${path} at ${String(width)}`;
                const list = page
                    .getByRole('main')
                    .getByRole('navigation', { name: 'On this page' });
                const boxes = await list
                    .locator('.dk-contents-list > ul > li > a')
                    .evaluateAll((links) =>
                        links.map((link) => {
                            const { left, right, width, height } = link.getBoundingClientRect();
                            return { left: Math.round(left), right, width, height };
                        })
                    );
                const edge = await list.evaluate((nav) => nav.getBoundingClientRect().right);
                const columns = new Set(boxes.map(({ left }) => left)).size;
                // Two columns below 48rem, and one where the list has room beside nothing else.
                expect(columns, at).toBe(width <= 768 ? 2 : 1);
                // Each link keeps a thumb's size on a phone, and stays inside the list.
                const least = width <= 768 ? 44 : 24;
                const all = await list.getByRole('link').evaluateAll((links) =>
                    links.map((link) => {
                        const { right, width, height } = link.getBoundingClientRect();
                        return { right, width, height };
                    })
                );
                expect(
                    all.filter(({ width, height }) => width < least || height < least),
                    at
                ).toEqual([]);
                expect(
                    all.filter(({ right }) => right > edge + 0.5),
                    at
                ).toEqual([]);
                expect(await sideways(page), at).toBe(0);
            }
        }
    });

    test('keeps each entry of the tokens list with the groups under it in one column on a phone', async ({
        page,
    }) => {
        for (const width of [390, 768]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/tokens/');
            const split = await page.evaluate(() => {
                const list = document.querySelector('.dk-contents-list > ul');
                if (!list) return ['no list'];
                const middle =
                    list.getBoundingClientRect().left + list.getBoundingClientRect().width / 2;
                return [...list.children].flatMap((item) => {
                    const columns = new Set(
                        [...item.querySelectorAll('a')].map(
                            (link) => link.getBoundingClientRect().left < middle
                        )
                    );
                    return columns.size === 1
                        ? []
                        : [item.querySelector('a')?.textContent ?? 'an entry'];
                });
            });
            expect(split, String(width)).toEqual([]);
        }
    });
});

test.describe('the controls page, in the order a reader works', () => {
    const ORDER = [
        'Buttons',
        'Fields',
        'Checkbox field',
        'Stepper',
        'Dialog',
        'Panel under its button',
        'Callouts',
        'Toast',
        'Loading and progress',
        'Theme switch',
        'Copy button',
        'Pills',
        'Badges',
        'Tabs',
        'Eyebrows',
    ];

    test('runs its sections by task, with its list of contents in the same order', async ({
        page,
    }) => {
        await page.goto('/controls/');
        expect(await page.locator('main > section > h2').allTextContents()).toEqual(ORDER);
        expect(
            await page
                .getByRole('navigation', { name: 'On this page' })
                .locator('.dk-contents-list > ul > li > a')
                .allTextContents()
        ).toEqual(ORDER);
    });

    test('draws the toast as one state card, its note above it and its button in its live copy', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const section = page.locator('main > section:has(> h2#toast)');
        const note = section.locator(':scope > h2 + p');
        await expect(note).toContainText('A toast says what just happened');
        // It names the button that shows one, how long each toast stays and the key to its action.
        await expect(note).toContainText('Press Save round 3 to show one.');
        await expect(note).toContainText('stays until you press Undo or close it');
        await expect(note).toContainText('F8');
        await expect(note).toContainText('leaves after five seconds');
        const card = section.locator('.site-state');
        await expect(card).toHaveCount(1);
        const name = (await card.locator('h3.site-state-name').textContent()) ?? '';
        expect(name.length).toBeGreaterThan(0);
        await expect(card.locator('.site-state-attribute code').first()).toHaveText(
            'class="dk-toast"'
        );
        // One copy, live in the visitor's theme, since a toast draws nothing until it is shown.
        const copies = card.locator('.site-copy');
        await expect(copies).toHaveCount(1);
        await expect(copies).toBeVisible();
        const live = card.getByRole('group', { name, exact: true });
        await expect(live).toBeVisible();
        await expect(live.getByRole('button', { name: 'Save round 3' })).toBeVisible();
        await expect(live.locator('.dk-toast')).toHaveCount(1);
        // Nothing of the toast's is left outside its card.
        await expect(section.locator(':scope > p button, :scope > .dk-toast')).toHaveCount(0);
        // Its code, as every card's.
        await card.locator('details.site-code > summary').click();
        await expect(card.getByRole('region', { name: `Markup, ${name}` })).toContainText(
            'dk-toast'
        );
        await expect(card.getByRole('tab', { name: 'React' })).toBeVisible();
        // The one copy takes the card's width at every width.
        for (const width of [390, 768, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const [copy, room] = await Promise.all([
                copies.evaluate((each) => each.getBoundingClientRect().width),
                card.locator('.site-state-copies').evaluate((each) => {
                    const style = getComputedStyle(each);
                    return (
                        each.clientWidth -
                        parseFloat(style.paddingLeft) -
                        parseFloat(style.paddingRight)
                    );
                }),
            ]);
            expect(Math.abs(copy - room), String(width)).toBeLessThanOrEqual(1);
        }
        // The toast is the one card on the page with a single copy.
        await expect(page.locator('.site-state:not(:has(.site-other))')).toHaveCount(1);
    });
});

test.describe('the controls page with no script', () => {
    test.use({ javaScriptEnabled: false });

    test("shows the toast's card with its name and code, and no empty copy where nothing can show it", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const card = page.locator('main > section:has(> h2#toast) .site-state');
        await expect(card).toHaveCount(1);
        await expect(card.locator('h3.site-state-name')).toBeVisible();
        await expect(card.locator('.site-state-attribute')).toBeVisible();
        await expect(card.locator('details.site-code > summary')).toBeVisible();
        await expect(card.locator('.site-state-copies')).toBeHidden();
        await expect(card.getByRole('button', { name: 'Save round 3' })).toBeHidden();
    });
});

test.describe('the pages of states, each opened and each section led the same way', () => {
    /** Each page of states, by its address, and the sections it shows, in its order. */
    const PAGES = [
        { path: '/controls/', sections: CONTROLS },
        { path: '/app-pieces/', sections: APP },
        { path: '/layouts/', sections: LAYOUTS },
        { path: '/page-chrome/', sections: [SKIP_LINK, ...CHROME] },
        { path: '/explainer-pieces/', sections: EXPLAINER },
    ];

    test('opens every section with its lead, right under its heading', async ({ page }) => {
        for (const { path, sections } of PAGES) {
            await page.goto(path);
            // Every section on the page is one its list names, so one added outside the list,
            // and so with no lead of its own, fails too.
            expect(await page.locator('main > section > h2').allTextContents(), path).toEqual(
                sections.map(({ name }) => name)
            );
            for (const { name, lead } of sections) {
                const opening = page
                    .locator('main > section')
                    .filter({ has: page.getByRole('heading', { level: 2, name, exact: true }) })
                    .locator(':scope > h2 + p.site-lead');
                await expect(opening, `${path}: ${name}`).toHaveCount(1);
                expect(await opening.textContent(), `${path}: ${name}`).toMatch(
                    new RegExp(`^${escaped(lead)}(\\s|$)`)
                );
            }
        }
    });

    /** The closed disclosure each page of states keeps how to read it in. */
    const reading = (page: Page) => page.locator('body > main > details.site-reading');

    test('folds how to read a state, see it in the other theme and copy it into one closed disclosure after the lead and the contents', async ({
        page,
    }) => {
        for (const { path } of PAGES) {
            await page.goto(path);
            const disclosure = reading(page);
            await expect(disclosure, path).toHaveCount(1);
            await expect(disclosure, path).not.toHaveAttribute('open');
            // The lead, then the list of contents, then the disclosure, then the first section,
            // with no paragraph of the opening left outside it, the site's status line aside.
            expect(
                await disclosure.evaluate((details) => [
                    details.previousElementSibling?.matches('nav.dk-contents'),
                    details.previousElementSibling?.previousElementSibling?.matches('.dk-lead'),
                    details.nextElementSibling?.tagName,
                ]),
                path
            ).toEqual([true, true, 'SECTION']);
            await expect(
                page.locator('body > main > p:not(.dk-lead, [role="status"])'),
                path
            ).toHaveCount(0);
            const summary = disclosure.locator(':scope > summary');
            await expect(summary, path).toHaveText('How to read this page');
            await summary.click();
            await expect(disclosure, path).toHaveAttribute('open');
            const words = (await disclosure.locator(':scope > p').allTextContents())
                .join(' ')
                .replaceAll(/\s+/g, ' ');
            // What is live and what is a preview, in the page's own words where its states are
            // all pictures.
            expect(words, path).toContain(
                path === '/page-chrome/'
                    ? 'are live design-kit pieces, drawn in your theme, and its footer'
                    : 'Each state is shown live in your theme, marked Live, and as a preview in the other theme.'
            );
            expect(words, path).toContain(
                'To see the other theme live, choose it from Theme at the top of the page.'
            );
            expect(words, path).toContain(
                'Each state\u2019s name is followed by the class or attribute that makes it.'
            );
            expect(words, path).toContain(
                'The code at the foot of each state holds its markup, with its CSS or React where it has them, and Copy copies the one in view.'
            );
            // A screen reader hears the class or attribute by a word of its own, never as the
            // code, which is the name of the panel at the card's foot.
            const said = await page
                .locator('.site-state-attribute > .dk-visually-hidden')
                .allTextContents();
            expect(said.length, path).toBeGreaterThan(0);
            expect([...new Set(said)], path).toEqual(['Made with:']);
        }
    });

    test('reaches the disclosure by the keyboard after the list of contents, named by its summary', async ({
        page,
    }) => {
        for (const { path } of PAGES) {
            await page.goto(path);
            const links = await page
                .getByRole('main')
                .getByRole('navigation', { name: 'On this page' })
                .getByRole('link')
                .count();
            await page.keyboard.press('Tab');
            await expect(page.getByRole('link', { name: 'Skip to content' }), path).toBeFocused();
            await page.keyboard.press('Enter');
            for (let press = 0; press <= links; press += 1) await page.keyboard.press('Tab');
            const summary = reading(page).locator(':scope > summary');
            await expect(summary, path).toBeFocused();
            expect(await summary.evaluate((element) => element.textContent.trim()), path).toBe(
                'How to read this page'
            );
            await page.keyboard.press('Enter');
            await expect(reading(page), path).toHaveAttribute('open');
        }
    });

    test('starts the list of contents within the first screen of a phone', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        for (const { path } of PAGES) {
            await page.goto(path);
            const list = page.getByRole('main').getByRole('navigation', { name: 'On this page' });
            // Its name and its first row of links whole above the foot of the screen.
            const foot = await list.getByRole('link').first().boundingBox();
            if (!foot) throw new Error(`${path}: no list of contents`);
            expect(Math.round(foot.y + foot.height), path).toBeLessThanOrEqual(844);
        }
    });

    test("shows the first section's heading and state links in the first screen of a laptop, and the first card on the pages whose sections open short", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        /**
         * The pages whose first card starts in a laptop's first screen, its name and its class
         * whole in it and what the card shows under them starting in it.
         */
        const CARDED = ['/app-pieces/', '/layouts/', '/explainer-pieces/'];
        for (const { path } of PAGES) {
            await page.goto(path);
            const first = page.locator('main > section').first();
            const card = first.locator('.site-state').first();
            /** Each block that shows, by the edge that must be above the screen's foot. */
            const shown: (readonly [Locator, 'top' | 'bottom'])[] = [
                [first.locator(':scope > h2'), 'bottom'],
                ...((await first.locator('.site-state').count()) > 1
                    ? [
                          [
                              first.locator(':scope > .dk-contents > .site-state-links'),
                              'bottom',
                          ] as const,
                      ]
                    : []),
                ...(CARDED.includes(path)
                    ? ([
                          [card.locator(':scope > .site-state-head'), 'bottom'],
                          [card.locator(':scope > .site-state-head + *'), 'top'],
                      ] as const)
                    : []),
            ];
            for (const [each, edge] of shown) {
                await expect(each, path).toHaveCount(1);
                const at = await each.evaluate(
                    (element, side) => ({
                        named: [element.tagName.toLowerCase(), ...element.classList].join('.'),
                        edge: element.getBoundingClientRect()[side],
                    }),
                    edge
                );
                expect(Math.round(at.edge), `${path}: ${at.named} ${edge}`).toBeLessThan(800);
            }
        }
    });
});

test.describe('the app pieces page, in the order its screen reads', () => {
    const ORDER = [
        'App frame',
        'Tab bar',
        'Raised panel',
        'Tiles',
        'Rows',
        'Pinned table',
        'Button grid',
    ];

    test('runs its sections as a screen reads, with its list of contents in the same order', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        expect(await page.locator('main > section > h2').allTextContents()).toEqual(ORDER);
        expect(
            await page
                .getByRole('navigation', { name: 'On this page' })
                .locator('.dk-contents-list > ul > li > a')
                .allTextContents()
        ).toEqual(ORDER);
    });
});
