import { readdirSync, readFileSync } from 'node:fs';

import { type BrowserContext, expect, type Page, test } from '@playwright/test';

import { DOMAIN } from '../src/analytics.js';
import { PLAUSIBLE_EVENTS } from '../src/policy.js';
import { ROUTES, SOURCE } from '../src/routes.js';

/*
 * The count of page views, as built. A build opened anywhere but the live address, as every test
 * and the audit open it, never downloads the tracker and never sends Plausible a thing. Served at
 * the live address, with the policy the site ships, each page sends one page view by its path, and
 * a blocked or failed request leaves the page as it was.
 */

/** The file of the build that holds the tracker, the only one that names Plausible's address. */
const ASSETS = new URL('../dist/assets/', import.meta.url);
const trackerFile = (): string => {
    const holding = readdirSync(ASSETS).filter(
        (name) =>
            name.endsWith('.js') &&
            readFileSync(new URL(name, ASSETS), 'utf8').includes('/api/event')
    );
    expect(holding, 'one built file holds the tracker').toHaveLength(1);
    return holding[0] ?? '';
};

const LIVE = `https://${DOMAIN}`;

/** Every request a page makes for the tracker's file or to Plausible. */
const watchTracker = (context: BrowserContext): string[] => {
    const tracker = trackerFile();
    const asked: string[] = [];
    context.on('request', (request) => {
        const url = new URL(request.url());
        if (url.hostname === 'plausible.io' || url.pathname.endsWith(`/${tracker}`)) {
            asked.push(request.url());
        }
    });
    return asked;
};

/** A browser a test drives that says it is not one, as a visitor's browser says. */
const asAVisitor = async (context: BrowserContext, privacyControl = false) => {
    await context.addInitScript((control) => {
        Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
        if (control)
            Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true });
        // The tracker's own check for a driven browser, which Plausible's own tests pass this way.
        Object.assign(window, { __plausible: true });
    }, privacyControl);
};

/**
 * Serves the build at the live address, each page with the policy the deployed site carries, its
 * scripts named on the live origin rather than the preview's.
 */
const onTheLiveAddress = async (context: BrowserContext, baseURL: string | undefined) => {
    const preview = new URL(baseURL ?? '').origin;
    await context.route(`${LIVE}/**`, async (route) => {
        const { pathname, search } = new URL(route.request().url());
        const response = await route.fetch({ url: new URL(`${pathname}${search}`, preview).href });
        if (!(response.headers()['content-type'] ?? '').includes('text/html')) {
            await route.fulfill({ response });
            return;
        }
        const body = (await response.text()).replaceAll(preview, LIVE);
        await route.fulfill({ response, body });
    });
};

/** Each event that reached Plausible, as the page sent it, with Plausible answering as it does. */
const answeringPlausible = async (context: BrowserContext) => {
    const reached: { n: string; u: string; d: string; r?: string | null }[] = [];
    await context.route('https://plausible.io/**', async (route) => {
        expect(route.request().url()).toBe(PLAUSIBLE_EVENTS);
        reached.push(route.request().postDataJSON() as (typeof reached)[number]);
        await route.fulfill({
            status: 202,
            headers: { 'access-control-allow-origin': '*' },
            body: 'ok',
        });
    });
    return reached;
};

/** What a page's own script does as it starts: the footer's theme switch attached and chosen. */
const startedAsUsual = async (page: Page) => {
    await expect(
        page.locator('body > .dk-footer').getByRole('radio', { name: 'System' })
    ).toBeChecked();
};

/** Whatever the page's policy refused, as the console says it. */
const refusals = (page: Page): string[] => {
    const refused: string[] = [];
    page.on('console', (message) => {
        if (/Content Security Policy/i.test(message.text())) refused.push(message.text());
    });
    return refused;
};

test('every page says in its footer what is counted and that Global Privacy Control turns it off', async ({
    page,
}) => {
    for (const { path } of ROUTES) {
        await page.goto(path);
        const words = page.locator('body > .dk-footer > p').first();
        await expect(words, path).toContainText(
            'The site counts the pages you read with Plausible, by each page’s path, with no cookie and nothing that says who you are.'
        );
        await expect(words, path).toContainText(
            'A browser that sends Global Privacy Control is not counted.'
        );
    }
});

test('a build not on the live address downloads no tracker and sends Plausible nothing', async ({
    page,
}) => {
    const asked = watchTracker(page.context());
    await asAVisitor(page.context());
    for (const { path } of ROUTES) {
        await page.goto(path, { waitUntil: 'networkidle' });
        await startedAsUsual(page);
    }
    expect(asked).toEqual([]);
});

test.describe('on the live address', () => {
    test('a browser a test drives downloads no tracker and sends Plausible nothing', async ({
        page,
        baseURL,
    }) => {
        const asked = watchTracker(page.context());
        await onTheLiveAddress(page.context(), baseURL);
        await answeringPlausible(page.context());
        await page.goto(`${LIVE}/`, { waitUntil: 'networkidle' });
        await startedAsUsual(page);
        expect(asked).toEqual([]);
    });

    test('a browser that sends Global Privacy Control downloads no tracker and sends Plausible nothing', async ({
        page,
        baseURL,
    }) => {
        const asked = watchTracker(page.context());
        await asAVisitor(page.context(), true);
        await onTheLiveAddress(page.context(), baseURL);
        await answeringPlausible(page.context());
        await page.goto(`${LIVE}/`, { waitUntil: 'networkidle' });
        await startedAsUsual(page);
        expect(
            await page.evaluate(() => Reflect.get(navigator, 'globalPrivacyControl') as unknown)
        ).toBe(true);
        expect(asked).toEqual([]);
    });

    test("every page sends one page view by its path, the tracker from the site's own assets", async ({
        page,
        baseURL,
    }) => {
        const tracker = trackerFile();
        const asked = watchTracker(page.context());
        const refused = refusals(page);
        await asAVisitor(page.context());
        await onTheLiveAddress(page.context(), baseURL);
        const reached = await answeringPlausible(page.context());
        for (const { path } of ROUTES) {
            reached.length = 0;
            await page.goto(`${LIVE}${path}`, { waitUntil: 'networkidle' });
            await expect.poll(() => reached.length, path).toBeGreaterThan(0);
            expect(
                reached.filter(({ n }) => n === 'pageview'),
                path
            ).toEqual([expect.objectContaining({ n: 'pageview', u: `${LIVE}${path}`, d: DOMAIN })]);
        }
        expect(asked).toContain(`${LIVE}/assets/${tracker}`);
        expect(refused).toEqual([]);
    });

    test('a page view is sent without its fragment or any query but the tags a shared link carries', async ({
        page,
        baseURL,
    }) => {
        await asAVisitor(page.context());
        await onTheLiveAddress(page.context(), baseURL);
        const reached = await answeringPlausible(page.context());
        const controls = ROUTES.find(({ file }) => file === 'controls/index.html')?.path ?? '/';
        await page.goto(`${LIVE}/`);
        await expect.poll(() => reached.length).toBe(1);
        await page.goto(`${LIVE}${controls}?q=stepper&utm_source=readme&ref=npm#controls-stepper`);
        await expect.poll(() => reached.filter(({ n }) => n === 'pageview').length).toBe(2);
        expect(reached.filter(({ n }) => n === 'pageview').at(-1)).toMatchObject({
            u: `${LIVE}${controls}?utm_source=readme&ref=npm`,
        });
        expect(JSON.stringify(reached)).not.toContain('stepper');
    });

    test('a click on a link out is not counted', async ({ page, baseURL }) => {
        await asAVisitor(page.context());
        await onTheLiveAddress(page.context(), baseURL);
        const reached = await answeringPlausible(page.context());
        await page
            .context()
            .route(`${SOURCE}**`, (route) =>
                route.fulfill({ contentType: 'text/html', body: '<title>Source</title>' })
            );
        await page.goto(`${LIVE}/`);
        await expect.poll(() => reached.length).toBe(1);
        await page.locator('body > .dk-footer').getByRole('link', { name: 'source' }).click();
        await expect(page).toHaveURL(SOURCE);
        // Whatever the tracker sends as the page is left, never a click on the link.
        expect(
            reached.map(({ n }) => n).filter((n) => n !== 'pageview' && n !== 'engagement')
        ).toEqual([]);
    });

    for (const [what, blocked] of [
        ['the request to Plausible', (url: URL) => url.hostname === 'plausible.io'],
        [
            "the tracker's own file",
            (url: URL) => url.origin === LIVE && url.pathname === `/assets/${trackerFile()}`,
        ],
    ] as const) {
        test(`a page works as it does uncounted when ${what} is blocked`, async ({
            page,
            baseURL,
        }) => {
            const errors: string[] = [];
            page.on('pageerror', (error) => errors.push(error.message));
            await asAVisitor(page.context());
            await onTheLiveAddress(page.context(), baseURL);
            const stopped: string[] = [];
            await page.context().route(blocked, async (route) => {
                stopped.push(route.request().url());
                await route.abort('blockedbyclient');
            });
            await page.goto(`${LIVE}/`, { waitUntil: 'networkidle' });
            await expect.poll(() => stopped.length).toBeGreaterThan(0);
            await startedAsUsual(page);
            const footer = page.locator('body > .dk-footer');
            await footer.getByRole('radio', { name: 'Dark' }).check();
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
            expect(errors).toEqual([]);
        });
    }
});
