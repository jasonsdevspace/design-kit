import {
    type Browser,
    type BrowserContext,
    expect,
    type LaunchOptions,
    type Page,
    test,
} from '@playwright/test';

import { LAUNCHED_HERE, thumbs, thumbTest } from './page.js';

/**
 * In WebKit as well: the pages a test opens under a thumb, in a context with a phone's settings.
 *
 * In Firefox as well: the pages a test opens under a thumb, in a Firefox of their own and its
 * contexts.
 */
const ENGINES = { tag: ['@webkit', '@firefox'] };

/*
 * The pages a test opens under a thumb, in Chromium, WebKit and Firefox: Firefox launches one
 * browser for pages opened at once, keeping the project's launch options beside the pointer
 * preferences, and Chromium and WebKit launch none. Closing them closes every page's context
 * before that Firefox, closes the rest and reports the failure when one context will not close,
 * and the `thumb` fixture closes them as its test is torn down, whether the test passed or failed.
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

test(
    'launches one Firefox for pages opened at once, and closes every page and the browser',
    ENGINES,
    async ({ browser, browserName, launchOptions, headless, channel, playwright }) => {
        const launches: LaunchOptions[] = [];
        const launched: Browser[] = [];
        // Each launched Firefox's own close, which the cleanup calls without counting it.
        const closers: (() => Promise<void>)[] = [];
        // How many contexts each launched Firefox still held as the pages' close told it to close.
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
                    closers.push(() => close());
                    each.close = async (options) => {
                        heldAtClose.push(each.contexts().length);
                        await close(options);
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
            await Promise.allSettled(closers.map((close) => close()));
        }
    }
);

test(
    'closes the other context and the browser when one context will not close, and reports it',
    ENGINES,
    async ({ browser, browserName, launchOptions, headless, channel, playwright }) => {
        const launched: Browser[] = [];
        const contexts: BrowserContext[] = [];
        // The real close of the context made to refuse, which the cleanup calls.
        let closeRefused: (() => Promise<void>) | undefined;
        /** The first context opened refuses to close, and every other closes as it would. */
        const refuseFirst = (context: BrowserContext): BrowserContext => {
            contexts.push(context);
            if (closeRefused === undefined) {
                const close = context.close.bind(context);
                closeRefused = () => close();
                context.close = () => Promise.reject(new Error('refused'));
            }
            return context;
        };
        const opened = thumbs({
            browser: {
                newContext: async (options) => refuseFirst(await browser.newContext(options)),
            },
            browserName,
            launchOptions,
            headless,
            channel,
            firefox: {
                launch: async (options = {}) => {
                    const each = await playwright.firefox.launch(options);
                    launched.push(each);
                    const newContext = each.newContext.bind(each);
                    each.newContext = async (settings) => refuseFirst(await newContext(settings));
                    return each;
                },
            },
        });
        try {
            // One after the other, so the context that refuses is the first the close comes to.
            const first = await opened.open();
            const second = await opened.open();
            const failure = await opened.close().then(
                () => undefined,
                (error: unknown) => error
            );
            expect(failure).toBeInstanceOf(AggregateError);
            expect(
                (failure as AggregateError).errors.map((each) => (each as Error).message)
            ).toEqual(['refused']);
            expect(contexts).toEqual([first.context(), second.context()]);
            expect(second.isClosed()).toBe(true);
            expect(launched.map((each) => each.isConnected())).toEqual(launched.map(() => false));
            expect(launched).toHaveLength(browserName === 'firefox' ? 1 : 0);
        } finally {
            await closeRefused?.();
            await Promise.allSettled(launched.map((each) => each.close()));
        }
    }
);

test.describe('the thumb fixture', ENGINES, () => {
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
