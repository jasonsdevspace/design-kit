import { expect, test } from '@playwright/test';

import { recordTabs, walkByTab } from '../../design-kit/e2e/tabs.js';
import { ROUTES } from '../src/routes.js';

/*
 * The keyboard on every page of the built site, from the preview the Playwright config serves,
 * in either theme: Tab reaches every stop the page holds outside the copies in the other theme,
 * and none inside them. A file of its own, since a trace setting holds for a whole file or the
 * whole config.
 */

// The record's failure names each stop and stall, so snapshots at each press add nothing.
test.use({ trace: { mode: 'retain-on-failure', snapshots: false, screenshots: false } });

for (const { path } of ROUTES)
    test(`${path} keeps the keyboard out of every copy in the other theme`, async ({ page }) => {
        // The record is kept from before the page's own scripts run, so focus they put in a copy
        // as the page loads is named too. Each press is the browser's own Tab, as many as walk
        // through every stop the page counts and back round, and the test reads the record once at
        // the end. Each theme makes the other theme's copies inert, so the page is walked in both.
        // A frame of the page's origin is walked as part of the page, its stops and their copies
        // read like the page's own.
        await page.addInitScript(recordTabs);
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.goto(path);
            await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
            const walk = await walkByTab(page);
            // Where the page heard every press, each one moved focus, and the walk reached exactly
            // the stops the page counts and came back round, an empty list covers each Tab.
            expect(walk.tabs, colorScheme).toBe(walk.pressed);
            expect(walk.stalls, colorScheme).toEqual([]);
            expect(walk.wrapped, colorScheme).toBe(true);
            expect(walk.missed, colorScheme).toEqual([]);
            expect(walk.extra, colorScheme).toEqual([]);
            expect(walk.reached, colorScheme).toBe(walk.tabbable);
            expect(walk.inside, colorScheme).toEqual([]);
            // A frame whose inside the page cannot read, one of another origin, an embed or one
            // kept from running scripts, would go unchecked inside, so the site holds none.
            expect(walk.unread, colorScheme).toEqual([]);
        }
    });
