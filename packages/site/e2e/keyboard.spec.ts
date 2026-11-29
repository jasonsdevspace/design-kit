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
        await page.addInitScript(recordTabs);
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.goto(path);
            await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
            const walk = await walkByTab(page);
            // A frame counts as one stop and what it holds is not walked, which a failure says
            // where the page holds one.
            const note =
                walk.frames.length === 0
                    ? colorScheme
                    : `${colorScheme}, on a page holding ${walk.frames.join(', ')}, each walked as` +
                      ' one stop with nothing inside it read';
            // Where the page heard every press, each one moved focus, and the walk reached exactly
            // the stops the page counts and came back round, an empty list covers each Tab.
            expect(walk.tabs, note).toBe(walk.pressed);
            expect(walk.stalls, note).toEqual([]);
            expect(walk.wrapped, note).toBe(true);
            expect(walk.missed, note).toEqual([]);
            expect(walk.extra, note).toEqual([]);
            expect(walk.reached, note).toBe(walk.tabbable);
            expect(walk.inside, note).toEqual([]);
            // The site holds no frame, and one added would be walked as a single stop with
            // nothing inside it read, so it fails here until the walk reads inside frames.
            expect(walk.frames, note).toEqual([]);
        }
    });
