import { expect, test } from '@playwright/test';

import { ROUTES } from '../src/routes.js';

/*
 * The keyboard on every page of the built site, in either theme. Every copy in the other theme and
 * every picture is a dk-picture the page makes inert, which the browser keeps out of the order of
 * Tab. The walk presses Tab until focus comes back to where it began or leaves the page, and fails
 * on a stop inside a copy, a press that leaves focus where it was, or a walk that never ends.
 */

/** More presses than any page holds stops. */
const CAP = 1000;

for (const { path } of ROUTES)
    test(`${path} keeps the keyboard out of every copy in the other theme, and never traps it`, async ({
        page,
    }) => {
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.goto(path);
            await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
            await expect(page.locator('.dk-picture:not([inert])')).toHaveCount(0);
            const start = await page.evaluateHandle(() => document.activeElement);
            let ended = false;
            for (let press = 1; press <= CAP && !ended; press += 1) {
                const was = await page.evaluateHandle(() => document.activeElement);
                await page.keyboard.press('Tab');
                const at = await page.evaluate(
                    ([before, first]) => {
                        const stop = document.activeElement ?? document.body;
                        return {
                            stop: stop.outerHTML.slice(0, 80),
                            inside: stop.closest('.dk-picture, [inert]') !== null,
                            stayed: stop === before,
                            ended: stop === document.body || stop === first,
                        };
                    },
                    [was, start] as const
                );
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
