import { expect, type Page } from '@playwright/test';

/*
 * Forced colors and the page's own sideways scroll, apart from the page helpers, which hand both to
 * every spec of design-kit's. The site's spec takes them from here, since the page helpers build
 * the sheets as they load.
 */

/** How far the page itself scrolls sideways, which is nothing when it reflows. */
export const sideways = (page: Page): Promise<number> =>
    page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );

/**
 * Turns forced colors on for the page, or off again, and fails where the page does not then match
 * them, so a test of forced colors never passes on a page drawn in the author's colors.
 */
export const forceColors = async (page: Page, active = true): Promise<void> => {
    await page.emulateMedia({ forcedColors: active ? 'active' : 'none' });
    expect(
        await page.evaluate(() => matchMedia('(forced-colors: active)').matches),
        'whether the page draws in forced colors'
    ).toBe(active);
};
