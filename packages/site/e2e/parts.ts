import { type Page } from '@playwright/test';

/*
 * How the site's specs find what more than one of them reads on a page: its own theme switch, its
 * status line, the landing page's tiles, and words matched as they are written.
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
