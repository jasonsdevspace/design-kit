import { expect, test } from '@playwright/test';

import { BASE } from '../src/routes.js';

/*
 * The landing page's install command on a wide screen, in a file of its own so each engine's
 * project can list it, since each engine sets the command's monospace words to its own width. From
 * 1024 wide up the block holds the whole command with room to spare, so no engine draws a bar under
 * it or shades its last characters under the block's edge. The block first holds the command whole
 * at 887 wide, as Chromium measures it, and narrower, from 48rem, it shares the words' column with
 * the picture and scrolls inside its block, as on a phone. The fit depends on the length of the
 * version the page pins, so the spare room is two characters, and a longer stable version fails
 * here before it overflows. A prerelease is named by npm's `next` tag, so its length never counts.
 */

/** The narrowest screen where the hero's panels stand side by side, and a laptop's. */
const WIDE = [1024, 1280] as const;

/** The characters' width the block keeps spare past the command. */
const SPARE = 2;

for (const width of WIDE)
    test(`holds the whole install command in its block at ${String(width)} wide`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(BASE);
        const block = page.getByRole('region', { name: 'The install command' });
        await expect(block).toBeVisible();
        const room = await block.evaluate((pre) => {
            const code = pre.querySelector('code');
            if (!code) throw new Error('expected the command in a code element');
            const style = getComputedStyle(pre);
            const sides = (...names: string[]) =>
                names.reduce((sum, name) => sum + parseFloat(style.getPropertyValue(name)), 0);
            const drawn = code.getBoundingClientRect().width;
            return {
                // The pre's content box, its whole width less its edges and padding, to the
                // fraction of a pixel the engine lays it out at.
                content:
                    pre.getBoundingClientRect().width -
                    sides(
                        'border-left-width',
                        'border-right-width',
                        'padding-left',
                        'padding-right'
                    ),
                drawn,
                character: drawn / (code.textContent.length || 1),
            };
        });
        expect(
            room.content - room.drawn,
            `room past the command, with ${String(SPARE)} characters of ${String(room.character)}`
        ).toBeGreaterThanOrEqual(SPARE * room.character);
    });
