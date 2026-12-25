import { expect, type Page, test } from '@playwright/test';

import { ROUTES } from '../src/routes.js';

/*
 * The keyboard on every page of the built site, in either theme. Every copy in the other theme and
 * every picture is a dk-picture the page makes inert, which the browser keeps out of the order of
 * Tab. The walk presses Tab until focus comes back to where it began or leaves the page, and fails
 * on focus inside a copy as the page loads or after a press, on a press that leaves focus where it
 * was, on a walk that never ends, on a control in sight that the walk never reached, or on a group
 * it stopped in twice. A file of its own, since a trace setting holds for a whole file or the whole
 * config.
 */

// A failure names the press and the stop, so snapshots at each press add nothing.
test.use({ trace: { mode: 'retain-on-failure', snapshots: false, screenshots: false } });

/** The window, with what the walk keeps on it between presses. */
type Walk = typeof window & { walkFrom?: Element; walkAt?: Element; walked?: Set<Element> };

/** A little more than the most stops a page holds, so a trap fails here rather than timing out. */
const CAP = 300;

/**
 * Notes the element with focus, and says where the walk is: whether it is inside a copy, whether
 * the press left focus where it was, and whether the walk is back where it began or has left the
 * page.
 */
const look = (page: Page, begin: boolean) =>
    page.evaluate((first) => {
        const walk = window as Walk;
        const stop = document.activeElement ?? document.body;
        if (first) walk.walkFrom = stop;
        const stayed = !first && stop === walk.walkAt;
        walk.walkAt = stop;
        (walk.walked ??= new Set()).add(stop);
        return {
            stop: stop.outerHTML.slice(0, 80),
            inside: stop.closest('.dk-picture, [inert]') !== null,
            stayed,
            ended: !document.hasFocus() || stop === document.body || stop === walk.walkFrom,
        };
    }, begin);

/**
 * Each stop a visitor can see on the page, and how many of its controls the walk stopped at, which
 * is one. A stop is found by what the element is and that it is drawn, never by its tabindex, so a
 * control taken out of the order of Tab is still one. A set of radios is one stop, and so is a
 * group the arrow keys move in. Left out are a disabled control, what is inside a picture, which
 * the test finds inert, and what a closed disclosure or list hides. A part made inert that is no
 * picture is not left out, since a visitor sees its controls and cannot reach them. A box that
 * scrolls with no control in it is a stop of its own.
 */
const stops = (page: Page) =>
    page.evaluate(() => {
        const CONTROL =
            'a, button, input, select, textarea, details > summary:first-of-type, iframe, ' +
            '[contenteditable], [role="button"], [role="link"]';
        const scrolls = (element: Element) => {
            const { overflowX, overflowY } = getComputedStyle(element);
            const can = (value: string) => value === 'auto' || value === 'scroll';
            return (
                ((can(overflowX) && element.scrollWidth > element.clientWidth) ||
                    (can(overflowY) && element.scrollHeight > element.clientHeight)) &&
                element.querySelector(CONTROL) === null
            );
        };
        const inSight = [...document.body.querySelectorAll('*')].filter(
            (element) =>
                !element.matches('.dk-picture *, :disabled') &&
                element.checkVisibility({ visibilityProperty: true }) &&
                (element.matches(CONTROL) || scrolls(element))
        );
        const walked = (window as Walk).walked;
        // Each stop by the group, the radios' name or the element it is.
        const found = new Map<unknown, { stop: string; times: number }>();
        for (const element of inSight) {
            const one =
                element.closest('[role="toolbar"], [role="tablist"]') ??
                (element.matches('[type="radio"]') ? element.getAttribute('name') : null) ??
                element;
            const stop = found.get(one) ?? { stop: element.outerHTML.slice(0, 120), times: 0 };
            if (walked?.has(element)) stop.times += 1;
            found.set(one, stop);
        }
        return [...found.values()];
    });

for (const { path } of ROUTES)
    test(`${path} reaches every control in sight by Tab, stays out of every copy in the other theme, and never traps the keyboard`, async ({
        page,
    }) => {
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.goto(path);
            await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
            await expect(page.locator('.dk-picture:not([inert])')).toHaveCount(0);
            const loaded = await look(page, true);
            expect(loaded.inside, `${colorScheme}, focused on load ${loaded.stop}`).toBe(false);
            let ended = false;
            for (let press = 1; press <= CAP && !ended; press += 1) {
                await page.keyboard.press('Tab');
                const at = await look(page, false);
                const where = `${colorScheme}, Tab ${String(press)} on ${at.stop}`;
                expect({ inside: at.inside, stayed: at.stayed }, where).toEqual({
                    inside: false,
                    stayed: false,
                });
                ended = at.ended;
            }
            expect(ended, `${colorScheme}, focus came back round or left the page`).toBe(true);
            const seen = await stops(page);
            expect(seen.length, `${colorScheme}, the stops in sight`).toBeGreaterThan(0);
            expect(
                seen.filter(({ times }) => times !== 1),
                `${colorScheme}, the stops the walk did not make once`
            ).toEqual([]);
        }
    });
