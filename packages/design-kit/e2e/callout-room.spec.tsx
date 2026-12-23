import { expect, type Page, test } from '@playwright/test';

import { bundle } from './bundle.js';
import type { Given, Lab, Layout } from './callout-room-page.js';
import { servePage, stillClock, tabKey } from './page.js';
import { doubled } from './text-size.js';

/*
 * The room a live callout keeps while its words wait to go into its region. A control below it
 * that `useFocusAfterDraw` sends focus to stays where it was, in view, and the callout keeps one
 * height, as the words go in at 320 pixels with twice the text, in a stack, a form, a flex row and
 * a grid, right to left too. Its region is one element throughout, empty until the words are added
 * to it. Tab passes over its detail and its action while it waits and reaches them after. Given
 * `live` with new words it keeps an open detail open, and a component in its detail or its action
 * mounts once. Words taken away during the wait mark it empty again.
 */

let app = '';

test.beforeAll(async () => {
    test.setTimeout(120_000);
    app = await bundle('callout-room-page.tsx');
});

/** Opens the page on a still clock, so a callout waits until the test lets its words in. */
const open = async (page: Page, layout: Layout, dir: 'ltr' | 'rtl' = 'ltr') => {
    await stillClock(page.clock);
    await servePage(page, {
        title: 'The race',
        body: '<main class="dk-page" id="root"></main>',
        script: app,
        dir,
    });
    await page.evaluate((layout) => {
        (window as unknown as Lab).draw(layout);
    }, layout);
};

const set = (page: Page, given: Given | null) =>
    page.evaluate((given) => {
        (window as unknown as Lab).set(given);
    }, given);

const mounts = (page: Page) => page.evaluate(() => (window as unknown as Lab).mounts);

/** Steps the clock past the frames a focus request takes, and short of the callout's wait. */
const landFocus = (page: Page) => page.clock.runFor(50);

/** Steps the clock past the callout's wait. */
const letWordsIn = (page: Page) => page.clock.runFor(150);

const callout = (page: Page) => page.locator('.dk-callout');
const region = (page: Page) => callout(page).locator('[role="status"]');
const painted = (page: Page) =>
    callout(page).locator('.dk-callout-body[aria-hidden="true"][inert]');

/** Where Start over and the callout are drawn in the window, as they stand now. */
const places = (page: Page) =>
    page.evaluate(() => {
        const at = (selector: string) => {
            const found = document.querySelector(selector);
            if (!found) throw new Error(`no ${selector}`);
            const { left, top, width, height } = found.getBoundingClientRect();
            return { left, top, width, height };
        };
        return { over: at('#over'), callout: at('.dk-callout') };
    });

const TITLE = 'The race is over';
const WORDS = 'One buyer got the last unit, and the other was told it was gone.';
const RESULT = `Success: ${TITLE}${WORDS}`;

for (const layout of ['stack', 'form', 'flex row', 'grid'] as const)
    for (const dir of ['ltr', 'rtl'] as const)
        test(`keeps a control below a live callout where focus put it as the words go in, in a ${layout}${dir === 'rtl' ? ' right to left' : ''}`, async ({
            page,
            browserName,
        }) => {
            await page.setViewportSize({ width: 320, height: 640 });
            await open(page, layout, dir);
            await doubled(page, browserName);
            await page.locator('#end').click();
            await landFocus(page);
            const over = page.locator('#over');
            await expect(over).toBeFocused();
            await expect(region(page)).toHaveText('');
            const before = await places(page);
            await letWordsIn(page);
            await expect(region(page)).toHaveText(RESULT);
            expect(await places(page)).toEqual(before);
            await expect(over).toBeFocused();
            await expect(over).toBeInViewport({ ratio: 1 });
        });

test('paints the words at once and adds them to the same region after the wait', async ({
    page,
}) => {
    await open(page, 'stack');
    await set(page, { live: 'status', title: TITLE, words: WORDS });
    await expect(painted(page)).toHaveText(RESULT);
    await expect(region(page)).toHaveText('');
    await region(page).evaluate((element) => {
        element.setAttribute('data-marked', '');
    });
    await letWordsIn(page);
    await expect(region(page)).toHaveText(RESULT);
    await expect(region(page)).toHaveAttribute('data-marked', '');
    await expect(painted(page)).toHaveCount(0);
    await expect(callout(page).locator('[inert]')).toHaveCount(0);
});

test('passes over the detail and the action with Tab while the words wait, and reaches them after', async ({
    page,
    browserName,
}) => {
    await open(page, 'stack');
    await set(page, { live: 'status', title: TITLE, words: WORDS });
    const summary = page.locator('summary');
    await expect(summary).toBeVisible();
    await expect(callout(page).locator('button')).toBeVisible();
    await page.locator('#end').focus();
    await page.keyboard.press(tabKey(browserName));
    await expect(page.locator('#over')).toBeFocused();
    await letWordsIn(page);
    await page.locator('#end').focus();
    await page.keyboard.press(tabKey(browserName));
    await expect(summary).toBeFocused();
    await page.keyboard.press(tabKey(browserName));
    await expect(callout(page).locator('button')).toBeFocused();
});

test('keeps an open detail open, and mounts what is in it and the action once, as live is given with new words', async ({
    page,
}) => {
    await open(page, 'stack');
    await set(page, { words: 'Racing.' });
    await page.locator('summary').click();
    const detail = page.locator('details');
    await expect(detail).toHaveAttribute('open', '');
    await set(page, { live: 'status', words: WORDS });
    await expect(region(page)).toHaveText('');
    await expect(detail).toHaveAttribute('open', '');
    await letWordsIn(page);
    await expect(region(page)).toHaveText(`Success: ${WORDS}`);
    await expect(detail).toHaveAttribute('open', '');
    expect(await mounts(page)).toEqual(['detail mounted', 'action mounted']);
});

test('is marked empty again where its words are taken away while they wait', async ({ page }) => {
    await open(page, 'stack');
    await set(page, { live: 'status', words: WORDS, bare: true });
    await expect(painted(page)).toHaveText(`Success: ${WORDS}`);
    await expect(callout(page)).not.toHaveAttribute('data-empty');
    await set(page, { live: 'status', bare: true });
    for (const time of ['during the wait', 'after it']) {
        await expect(callout(page), time).toHaveAttribute('data-empty', '');
        await expect(painted(page), time).toHaveCount(0);
        await expect(region(page), time).toHaveText('');
        await letWordsIn(page);
    }
});
