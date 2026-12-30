import { expect, type Response, test } from '@playwright/test';

import { expectNoFindings } from '../../design-kit/e2e/audit.js';
import { sideways } from '../../design-kit/e2e/reflow.js';
import { SPACED } from '../../design-kit/e2e/spacing.js';
import { textSize } from '../../design-kit/e2e/text-size.js';
import { colorOf } from '../../design-kit/examples/palette.js';
import { downloadsOf } from '../src/budgets.js';
import { livePages } from '../src/live-pages.js';
import { LIVE_PARTS } from '../src/live-parts.js';
import { ABOUT, BASE, NOT_FOUND, PRIVACY, ROUTES, SOURCE } from '../src/routes.js';
import { RELEASED } from './contrast.js';
import { clipped, outOfSight, WIDTHS } from './drawn.js';
import { BUILT_AT, FOLDED, LATER_RELEASES, PAGES, PINNED, TOGETHER, WITH_CARDS } from './pages.js';
import { landingTiles, openEvery, ownChoice, ownSwitch } from './parts.js';

/*
 * The built site as a visitor gets it, from the preview the Playwright config serves under the path
 * GitHub Pages gives it: every page with no audit findings in either theme on a phone and a wide
 * screen, no sideways scroll at any width or at twice the text size, no text cut off under the
 * wider spacing a reader may set, one banner and one footer outside the inert copies, no portfolio
 * strip, no id twice, and nothing the page's policy refuses, the theme script included.
 * Every page in the site's routes is checked, so a page added to them is held to all of that. The
 * copies in the other theme, each state's attribute and the open disclosures are checked on the
 * pages `pages.ts` lists as holding them, and a page not listed is held to have none.
 * The words each page opens with, its icon, its links and the color it gives the browser's bar are
 * checked here too, with the built sheet and the files a crawler reads. What one page or one part
 * alone shows is in the spec named for it.
 */

/** The pages whose HTML loads the script that attaches the live examples. */
const LIVE_FILES = livePages();
const LIVE_PATHS: readonly string[] = ROUTES.filter(({ file }) => LIVE_FILES.includes(file)).map(
    ({ path }) => path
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
                await expectNoFindings(page, { at: `${colorScheme} at ${String(width)}` });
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
                await page.addStyleTag({ content: SPACED });
                expect(await clipped(page), String(width)).toEqual([]);
                expect(await sideways(page), String(width)).toBe(0);
            }
        });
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
            'fields need attention',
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

for (const { path, cards, copies } of WITH_CARDS) {
    test(`${path} draws each copy in the other theme in the scheme the page is not in`, async ({
        page,
    }) => {
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.goto(path);
            await expect(page.locator('.site-other'), colorScheme).toHaveCount(copies);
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
                .evaluateAll((all) => all.every((copy) => copy.hasAttribute('inert')));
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
                await expect(page.locator('.site-other'), colorScheme).toHaveCount(copies);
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
        await expect(page.locator('.site-state')).toHaveCount(cards);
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
}

// The checks above, the audit below and the width check in `state-code.spec.ts` run on the pages
// these lists name, so a page that gains a card or a disclosure is named in them or fails here.
test('draws no card on a page not listed with its cards, and no disclosure on one not listed with its own', async ({
    page,
}) => {
    for (const path of PAGES) {
        await page.goto(path);
        if (!WITH_CARDS.some((each) => each.path === path))
            await expect(page.locator('.site-state, .site-other'), path).toHaveCount(0);
        if (!FOLDED.some((each) => each.path === path))
            await expect(page.locator('details'), path).toHaveCount(0);
    }
});

// Each theme and width is a test of its own, so each audit of a long page has its own time.
test.describe('each page with a disclosure, with every one open', () => {
    for (const { path } of FOLDED) {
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
                    await expectNoFindings(page);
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
                    .filter((block) => {
                        // A section or a group keeps the step under it, so the piece right after
                        // one takes none of its own and the step is the margin under that one.
                        const siblings = [...(block.parentElement?.children ?? [])];
                        const above = siblings.slice(0, siblings.indexOf(block)).findLast(shown);
                        return (
                            parseFloat(getComputedStyle(block).marginTop) === 0 &&
                            !(
                                above?.matches('section, .dk-sections') &&
                                parseFloat(getComputedStyle(above).marginBottom) > 0
                            )
                        );
                    })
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
