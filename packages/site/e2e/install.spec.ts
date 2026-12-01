import { expect, test } from '@playwright/test';

import { BASE } from '../src/routes.js';

/*
 * The landing page's install command on a wide screen, in a file of its own so each engine's
 * project can list it, since each engine sets the command's monospace words to its own width. From
 * 1024 wide up the block holds the whole command, so no engine draws a bar under it or cuts the
 * version off under its edge.
 */

/** The narrowest wide screen, where the hero first takes two columns, and a laptop's. */
const WIDE = [1024, 1280] as const;

for (const width of WIDE)
    test(`holds the whole install command in its block at ${String(width)} wide`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(BASE);
        const block = page.getByRole('region', { name: 'The install command' });
        await expect(block).toBeVisible();
        const room = await block.evaluate((pre) => ({
            scrollWidth: pre.scrollWidth,
            clientWidth: pre.clientWidth,
        }));
        expect(room.scrollWidth, `the command's width against its block's`).toBe(room.clientWidth);
    });
