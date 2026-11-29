import { expect, test } from '@playwright/test';

import { ROUTES } from '../src/routes.js';

/*
 * The keyboard on every page of the built site, in either theme. Every copy in the other theme and
 * every picture is a dk-picture the page makes inert, which the browser keeps out of the order of
 * Tab. The walk presses Tab until focus comes back to where it began or leaves the page, and fails
 * on focus inside a copy as the page loads or after a press, on a press that leaves focus where it
 * was, or on a walk that never ends. A file of its own, since a trace setting holds for a whole
 * file or the whole config.
 */

// A failure names the press and the stop, so snapshots at each press add nothing.
test.use({ trace: { mode: 'retain-on-failure', snapshots: false, screenshots: false } });

/** A little more than the most stops a page holds, so a trap fails here rather than timing out. */
const CAP = 300;

for (const { path } of ROUTES)
    test(`${path} keeps the keyboard out of every copy in the other theme, and never traps it`, async ({
        page,
    }) => {
        // Where focus is, kept on the window between presses: whether it is inside a copy, whether
        // the press left it where it was, and whether the walk is back where it began or has left.
        const look = (begin: boolean) =>
            page.evaluate((first) => {
                const walk = window as typeof window & { walkFrom?: Element; walkAt?: Element };
                const stop = document.activeElement ?? document.body;
                if (first) walk.walkFrom = stop;
                const stayed = !first && stop === walk.walkAt;
                walk.walkAt = stop;
                return {
                    stop: stop.outerHTML.slice(0, 80),
                    inside: stop.closest('.dk-picture, [inert]') !== null,
                    stayed,
                    ended: !document.hasFocus() || stop === document.body || stop === walk.walkFrom,
                };
            }, begin);
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.goto(path);
            await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
            await expect(page.locator('.dk-picture:not([inert])')).toHaveCount(0);
            const loaded = await look(true);
            expect(loaded.inside, `${colorScheme}, focused on load ${loaded.stop}`).toBe(false);
            let ended = false;
            for (let press = 1; press <= CAP && !ended; press += 1) {
                await page.keyboard.press('Tab');
                const at = await look(false);
                const where = `${colorScheme}, Tab ${String(press)} on ${at.stop}`;
                expect({ inside: at.inside, stayed: at.stayed }, where).toEqual({
                    inside: false,
                    stayed: false,
                });
                ended = at.ended;
            }
            expect(ended, `${colorScheme}, focus came back round or left the page`).toBe(true);
        }
    });
