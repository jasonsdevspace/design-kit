import { expect, type Page } from '@playwright/test';

/*
 * What more than one of the site's specs does on a page: finds its own theme switch, its status
 * line and the landing page's tiles, matches words as they are written, and opens every disclosure.
 */

/** The page's own theme switch, not one in a picture: the first in its site header's tools section. */
export const ownSwitch = (page: Page) =>
    page.locator('body > .dk-site-header > .dk-site-header-tools > .dk-theme-switch');

/** The radio for a choice in the page's own switch, whether its list of choices is open or not. */
export const ownChoice = (page: Page, name: 'System' | 'Light' | 'Dark') =>
    ownSwitch(page).locator(`input[value="${name.toLowerCase()}"]`);

/**
 * Chooses a theme on the page's own switch, opening its list first where it is collapsed to one
 * button, as it is in the site's header.
 */
export const chooseOwn = async (page: Page, name: 'System' | 'Light' | 'Dark') => {
    const button = ownSwitch(page).locator('.dk-theme-switch-button');
    if (await button.isVisible()) await button.click();
    await ownSwitch(page).getByRole('radio', { name }).check();
};

/**
 * A status line by either role the kit draws it with: `log` from 0.9.9, and `status` before, so the
 * tests pass over the release the site pins and over the kit of this commit.
 */
export const LINE = ':is([role="log"], [role="status"])';

/**
 * The site's own status line, which its script puts last in the main content, apart from the status
 * lines a stepper or a toast keeps for itself.
 */
export const STATUS = `main > ${LINE}`;

/** Text as a pattern that matches it word for word, whatever marks it holds. */
export const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The landing page's tiles, one for each page, in the list under what is in the kit. */
export const landingTiles = (page: Page) =>
    page.locator('#in-the-kit ~ .dk-rows-tiles.dk-rows-columns > li');

/**
 * Opens every disclosure on the page and waits for each to say so, which shows what axe skips while
 * it is hidden and has the page's script attach the arrow keys to each tab list inside. Then waits
 * for each of those lists to give one tab the tab stop, which design-kit settles on a later frame,
 * so the check after it sees what a reader reaches. Fails on a page with no disclosure, so that
 * check never passes on a page it opened nothing on.
 */
export const openEvery = async (page: Page) => {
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
