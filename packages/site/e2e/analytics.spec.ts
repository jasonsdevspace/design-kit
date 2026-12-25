import { readdirSync, readFileSync } from 'node:fs';

import { type BrowserContext, expect, type Page, test } from '@playwright/test';

import { DOMAIN } from '../src/analytics.js';
import { PLAUSIBLE_EVENTS } from '../src/policy.js';
import { PRIVACY, ROUTES, SOURCE } from '../src/routes.js';

/*
 * The count of page views, as built. A build opened anywhere but the live address, as every test
 * and the audit open it, never downloads the tracker and never sends Plausible a thing. Served at
 * the live address, with the policy the site ships, each page sends one page view by its path, a
 * counted visit leaves nothing in the browser, and a page whose request is blocked or fails stays
 * as it was.
 */

/**
 * The file of the build that holds the tracker, the only one that names Plausible's address, read
 * once the preview has built the site and before any test runs.
 */
const ASSETS = new URL('../dist/assets/', import.meta.url);
let tracker = '';
test.beforeAll(() => {
    const holding = readdirSync(ASSETS).filter(
        (name) =>
            name.endsWith('.js') &&
            readFileSync(new URL(name, ASSETS), 'utf8').includes('/api/event')
    );
    expect(holding, 'one built file holds the tracker').toHaveLength(1);
    tracker = String(holding[0]);
});

const LIVE = `https://${DOMAIN}`;

/** Every request a page makes for the tracker's file or to Plausible. */
const watchTracker = (context: BrowserContext): string[] => {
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

/**
 * What a page's own script does as it starts: the page's theme switch attached and chosen, in its
 * header's tools.
 */
const startedAsUsual = async (page: Page) => {
    const own = page.locator('body > .dk-site-header > .dk-site-header-tools > .dk-theme-switch');
    await expect(own).toBeVisible();
    await expect(own.locator('input[value="system"]')).toBeChecked();
};

/** Whatever the page's policy refused, as the console says it. */
const refusals = (page: Page): string[] => {
    const refused: string[] = [];
    page.on('console', (message) => {
        if (/Content Security Policy/i.test(message.text())) refused.push(message.text());
    });
    return refused;
};

/** The words the footer and the privacy page both use for what Global Privacy Control does. */
const NEVER_COUNTED = 'never counts a browser that sends Global Privacy Control';

/** The privacy page's short answer, which opens it under the lead. */
const SHORT_ANSWER = `The site counts visits without keeping anything that says who you are. It sets no cookie, and it ${NEVER_COUNTED}.`;

/** The footer's one line on what is counted, which ends with its link to the privacy page. */
const NOTICE = `The site counts visits with Plausible, without a cookie, and ${NEVER_COUNTED}. Privacy`;

test('every page says in its footer that it counts visits and that Global Privacy Control turns it off, and links the privacy page', async ({
    page,
}) => {
    for (const { path } of ROUTES) {
        await page.goto(path);
        const notice = page.locator('body > .dk-footer > p').nth(1);
        await expect(notice, path).toHaveText(NOTICE);
        const link = notice.getByRole('link');
        await expect(link, path).toHaveAccessibleName('Privacy');
        await expect(link, path).toHaveAttribute('href', PRIVACY);
        if (path === PRIVACY) await expect(link, path).toHaveAttribute('aria-current', 'page');
        else await expect(link, path).not.toHaveAttribute('aria-current');
    }
});

test('the privacy page opens with the short answer, then says what is counted, what is not kept, how to turn it off and where to ask', async ({
    page,
}) => {
    await page.goto(PRIVACY);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy');
    const main = page.locator('main');
    await expect(main.locator('> .dk-lead + .dk-callout')).toHaveText(SHORT_ANSWER);
    await expect(main.locator('> section > h2')).toHaveText([
        'What is counted',
        'What is not kept',
        'How to turn it off',
        'Questions',
    ]);
    // What a page view sends, as the tracker cuts it, each a term over its description.
    await expect(main.locator('section:has(> #counted) > dl.dk-terms dt')).toHaveText([
        'The page you read',
        'Where you came from',
        'How you read',
    ]);
    await expect(
        main.getByRole('link', { name: 'Plausible, a privacy-focused analytics service' })
    ).toHaveAttribute('href', 'https://plausible.io/data-policy');
    await expect(main.getByRole('link', { name: 'GitHub’s Pages documentation' })).toHaveAttribute(
        'href',
        'https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection'
    );
    await expect(main.getByRole('link', { name: 'GitHub’s privacy statement' })).toHaveAttribute(
        'href',
        'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement'
    );
    await expect(main.locator('section:has(> #turn-off)')).toContainText(NEVER_COUNTED);
    await expect(main.getByRole('link', { name: 'Open an issue on GitHub' })).toHaveAttribute(
        'href',
        `${SOURCE}/issues`
    );
    // The history of the file that holds the page's words alone, not the whole repository's.
    await expect(main.getByRole('link', { name: 'the repository’s history' })).toHaveAttribute(
        'href',
        `${SOURCE}/commits/main/packages/site/src/privacy.tsx`
    );
    // The month the page's words took effect, a valid month string, written in words in the
    // sentence that introduces it.
    const since = main.locator('section:has(> #questions) time');
    const month = await since.getAttribute('datetime');
    expect(month).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
    const words = new Intl.DateTimeFormat('en-US', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(`${month}-01T00:00:00Z`));
    await expect(since).toHaveText(words);
    await expect(since.locator('xpath=..')).toContainText(
        new RegExp(`^In effect since ${words}\\.`)
    );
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
        const asked = watchTracker(page.context());
        const refused = refusals(page);
        await asAVisitor(page.context());
        await onTheLiveAddress(page.context(), baseURL);
        const reached = await answeringPlausible(page.context());
        for (const { path } of ROUTES) {
            reached.length = 0;
            await page.goto(`${LIVE}${path}`, { waitUntil: 'networkidle' });
            const pageviews = () => reached.filter(({ n }) => n === 'pageview');
            await expect.poll(() => pageviews().length, path).toBe(1);
            expect(pageviews(), path).toEqual([
                expect.objectContaining({ u: `${LIVE}${path}`, d: DOMAIN }),
            ]);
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

    test("a counted visit leaves nothing in the browser, and sends the privacy page's details and nothing more of the visitor", async ({
        page,
        baseURL,
    }) => {
        const kept = async () => ({
            cookies: await page.context().cookies(),
            ...(await page.evaluate(() => ({
                local: { ...localStorage },
                session: { ...sessionStorage },
            }))),
        });
        await asAVisitor(page.context());
        await onTheLiveAddress(page.context(), baseURL);
        const reached = await answeringPlausible(page.context());
        const sent = (name: string) => reached.filter(({ n }) => n === name);

        await page.goto(`${LIVE}/?q=stepper`);
        await expect.poll(() => sent('pageview').length).toBe(1);
        expect(await kept()).toEqual({ cookies: [], local: {}, session: {} });

        // The site itself saves one thing in the browser, the theme a visitor chooses.
        const header = page.locator('body > .dk-site-header');
        await header.getByRole('button', { name: 'Theme System' }).click();
        await header.getByRole('radio', { name: 'Dark' }).check();
        // The tab put behind another, which is when the tracker sends how the page was read.
        await page.evaluate(() => {
            Object.defineProperty(document, 'visibilityState', { get: () => 'hidden' });
            document.dispatchEvent(new Event('visibilitychange'));
        });
        await expect.poll(() => sent('engagement').length).toBe(1);
        expect(await kept()).toEqual({ cookies: [], local: { theme: 'dark' }, session: {} });

        // Both events carry the event's name (n), the site (d), the tracker's version (v) and the
        // page read (u). A page view adds the page before it (r), and an engagement event how far
        // the page was scrolled (sd) and how long it was read (e).
        const [view] = sent('pageview');
        expect(Object.keys(view ?? {}).sort()).toEqual(['d', 'n', 'r', 'u', 'v']);
        const [read] = sent('engagement');
        expect(Object.keys(read ?? {}).sort()).toEqual(['d', 'e', 'n', 'sd', 'u', 'v']);
        expect(read?.u).toBe(`${LIVE}/`);
    });

    test('a click on a link out is not counted', async ({ page, baseURL }) => {
        // Each event as the browser asks to send it, before Plausible answers.
        const asked: { n: string }[] = [];
        page.context().on('request', (request) => {
            if (request.url() === PLAUSIBLE_EVENTS)
                asked.push(request.postDataJSON() as { n: string });
        });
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
        await page
            .locator('body > .dk-footer')
            .getByRole('link', { name: 'Source on GitHub' })
            .click();
        await expect(page).toHaveURL(SOURCE);
        // The tracker sends a click on a link out as the click happens, before the page is left,
        // so the browser has asked for it by the time the next page is in and its network is idle.
        await page.waitForLoadState('networkidle');
        expect(asked.map(({ n }) => n).filter((n) => n !== 'engagement')).toEqual(['pageview']);
    });

    for (const [what, blocked] of [
        ['the request to Plausible', (url: URL) => url.hostname === 'plausible.io'],
        [
            "the tracker's own file",
            (url: URL) => url.origin === LIVE && url.pathname === `/assets/${tracker}`,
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
            const header = page.locator('body > .dk-site-header');
            await header.getByRole('button', { name: 'Theme System' }).click();
            await header.getByRole('radio', { name: 'Dark' }).check();
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
            expect(errors).toEqual([]);
        });
    }
});
