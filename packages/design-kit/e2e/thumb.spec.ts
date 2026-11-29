import { type Browser, expect, type LaunchOptions, type Page, test } from '@playwright/test';

import { LAUNCHED_HERE, thumbs } from './page.js';

/*
 * The pages a test opens under a thumb, in every engine the specs that open them run in: pages
 * opened at once share the one Firefox launched for them, which keeps the project's launch options
 * beside the pointer preferences, and closing them closes every page and that Firefox.
 */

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
        for (const options of launches) {
            expect(options.headless).toBe(headless);
            expect(options.firefoxUserPrefs).toEqual({
                ...launchOptions.firefoxUserPrefs,
                'ui.primaryPointerCapabilities': 1,
                'ui.allPointerCapabilities': 1,
            });
        }
        expect(pages.map((page) => page.isClosed())).toEqual([true, true]);
        for (const page of pages) expect(browser.contexts()).not.toContain(page.context());
        expect(launched.map((each) => each.isConnected())).toEqual(launched.map(() => false));
    } finally {
        // A Firefox the close missed is closed here, so a failure leaves no browser behind.
        await Promise.allSettled(launched.map((each) => each.close()));
    }
});
