import { type Browser, expect, type LaunchOptions, type Page, test } from '@playwright/test';

import { LAUNCHED_HERE, thumbs, thumbTest } from './page.js';

/*
 * The pages a test opens under a thumb, in Chromium, WebKit and Firefox: pages opened at once share
 * the one Firefox launched for them, which keeps the project's launch options beside the pointer
 * preferences, closing them closes every page's context before that Firefox, and the `thumb`
 * fixture closes them as its test is torn down, whether the test passed or failed.
 */

/** The preferences that give Firefox a thumb for its pointer, as the fixture sets them. */
const POINTER = { 'ui.primaryPointerCapabilities': 1, 'ui.allPointerCapabilities': 1 };

// A launch option beside the project's own, so a launch that left them out would show here as well
// as by the project's preferences. The time Playwright waits for a browser to start is harmless to
// lengthen.
test.use({
    launchOptions: [
        async ({ launchOptions }, use) => {
            await use({ ...launchOptions, timeout: 179_000 });
        },
        { scope: 'worker' },
    ],
});

test.skip(
    ({ browserName, connectOptions }) => browserName === 'firefox' && connectOptions !== undefined,
    LAUNCHED_HERE
);

test('launches one Firefox for pages opened at once, and closes every page and the browser', async ({
    browser,
    browserName,
    launchOptions,
    headless,
    channel,
    playwright,
}) => {
    const launches: LaunchOptions[] = [];
    const launched: Browser[] = [];
    // How many contexts each launched Firefox still held as it was told to close.
    const heldAtClose: number[] = [];
    const opened = thumbs({
        browser,
        browserName,
        launchOptions,
        headless,
        channel,
        firefox: {
            launch: async (options = {}) => {
                launches.push(options);
                const each = await playwright.firefox.launch(options);
                launched.push(each);
                const close = each.close.bind(each);
                each.close = async (reason) => {
                    heldAtClose.push(each.contexts().length);
                    await close(reason);
                };
                return each;
            },
        },
    });
    const pages: Page[] = [];
    try {
        try {
            pages.push(...(await Promise.all([opened.open(), opened.open()])));
            for (const page of pages) {
                expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(
                    true
                );
            }
            expect(new Set(pages.map((page) => page.context())).size).toBe(2);
        } finally {
            await opened.close();
        }
        expect(launches).toHaveLength(browserName === 'firefox' ? 1 : 0);
        const { firefoxUserPrefs, ...rest } = launchOptions;
        for (const options of launches) {
            expect(options).toMatchObject(rest);
            expect(options.timeout).toBe(179_000);
            expect(options.firefoxUserPrefs).toEqual({ ...firefoxUserPrefs, ...POINTER });
            // The project turns form history off, which a launch's own preferences must keep.
            expect(options.firefoxUserPrefs).toHaveProperty(['browser.formfill.enable'], false);
        }
        expect(pages.map((page) => page.isClosed())).toEqual([true, true]);
        for (const page of pages) expect(browser.contexts()).not.toContain(page.context());
        expect(heldAtClose).toEqual(launched.map(() => 0));
        expect(launched.map((each) => each.isConnected())).toEqual(launched.map(() => false));
    } finally {
        // A Firefox the close missed is closed here, so a failure leaves no browser behind.
        await Promise.allSettled(launched.map((each) => each.close()));
    }
});

test.describe('the thumb fixture', () => {
    // Each page is read after the test that opened it is torn down, so the tests run in order.
    test.describe.configure({ mode: 'serial' });

    const left: Page[] = [];

    thumbTest('opens a page under a thumb in a test that passes', async ({ thumb }) => {
        const page = await thumb();
        left.push(page);
        expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
    });

    thumbTest('opens a page under a thumb in a test that fails', async ({ thumb }) => {
        // Expected to fail, so the page is read after a teardown that follows a failure.
        thumbTest.fail();
        left.push(await thumb());
        throw new Error('the test fails after opening its page');
    });

    test('closes the page, its context and its Firefox once each test is torn down', ({
        browser,
        browserName,
    }) => {
        expect(left).toHaveLength(2);
        for (const page of left) {
            expect(page.isClosed()).toBe(true);
            const context = page.context();
            const owner = context.browser();
            if (browserName === 'firefox') {
                expect(owner).not.toBe(browser);
                expect(owner?.isConnected()).toBe(false);
            } else {
                expect(owner).toBe(browser);
                expect(browser.contexts()).not.toContain(context);
            }
        }
    });
});
