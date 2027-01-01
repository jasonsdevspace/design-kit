import { expect, type Page, test } from '@playwright/test';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';

import { Basket } from '../examples/basket.js';
import { PUT_IN_AFTER } from '../src/put-in.js';
import { StatusProvider } from '../src/react.js';
import { bundle } from './bundle.js';
import {
    at,
    following,
    frames,
    heardWhereWritten,
    hearing,
    heldBy,
    mark,
    movedOnce,
    pastLanding,
    servePage,
    snapshots,
    STILL,
    treeWords,
    wordsBy,
} from './page.js';
import type { Lab } from './waiting-try-again-page.js';

/*
 * Try again after a failed first load, on a page that waited from its first HTML, with the
 * reference's own basket hydrated over the markup the server drew for it: the statuses kept through
 * hydration, nothing said of the first load's result, the statuses taken out in the change that
 * fills the alert with no focus moved, Try again drawing them again as a new wait with focus sent
 * to the heading once, each line showing only after its own wait with focus left on the heading,
 * and the result, from what loaded, said once on the status line after every retry, a quick one
 * too, and never by a basket taken off the page first, where a retry that fails takes the statuses
 * out in the change that fills the alert a moment after it empties, and says nothing on the status
 * line. Each line's wait is held by Web Animations. It runs in Chromium alone, since it reads the
 * tree over CDP. WebKit and Firefox hold the waits in waiting.spec.tsx, and WebKit the callout's
 * turns in try-again.spec.tsx.
 */

let app = '';

test.beforeAll(async () => {
    test.setTimeout(120_000);
    app = await bundle('waiting-try-again-page.tsx', { development: true });
});

/** The waits the reference sets on its later statuses, by classes of the page's. */
const WAITS = '.first-visit { --dk-wait: 5s; } .stalled { --dk-wait: 20s; }';

/** The basket as the server draws it, waiting, with the ids the client draws. */
const FIRST_HTML = renderToString(
    <StrictMode>
        <StatusProvider>
            <Basket load={() => new Promise<number>(() => undefined)} />
        </StatusProvider>
    </StrictMode>
);

const FAILURE = 'Error: The basket could not be loadedCheck your connection.';

const loads = (page: Page) => page.evaluate(() => (window as unknown as Lab).loads);
const said = (page: Page) => page.evaluate(() => (window as unknown as Lab).said);
const changes = (page: Page) => page.evaluate(() => (window as unknown as Lab).changes);
const drawn = (page: Page) => page.evaluate(() => (window as unknown as Lab).drawn);
const errors = (page: Page) => page.evaluate(() => (window as unknown as Lab).errors);

const heard = (page: Page): Promise<string[]> =>
    page.evaluate(() => (window as unknown as { heard: string[] }).heard);

/** The failures the alert was filled with, each once for each time it was filled from empty. */
const failures = async (page: Page) =>
    (await said(page)).map(({ words }) => words).filter((words) => words !== '');

/** Ends the load still running, working with the count of items given, or failing. */
const end = (page: Page, items: number | false) =>
    page.evaluate((count) => {
        const lab = window as unknown as Lab;
        if (count === false) {
            lab.ended = performance.now();
            lab.pending?.reject();
        } else lab.pending?.resolve(count);
    }, items);

const ended = (page: Page) => page.evaluate(() => (window as unknown as Lab).ended ?? 0);

/** Waits past the status line's put-in delay after the moment a kept part lands. */
const pastSaying = async (page: Page) => {
    await pastLanding(page);
    await page.waitForTimeout(PUT_IN_AFTER);
};

/**
 * Serves the basket's first HTML, with a control before it, the status line heard alone and focus
 * followed, the statuses it drew marked and every wait held still before the first frame, then
 * hydrates it and waits for its first load.
 */
const open = async (page: Page) => {
    await servePage(page, {
        title: 'Store',
        css: WAITS,
        head: `<script>${following()}${hearing('[role="log"]', { judge: true })}</script>`,
        body:
            '<main><h1>Store</h1><button type="button" id="before">Sign in</button>' +
            `<div id="root">${FIRST_HTML}</div>` +
            '<script>window.first = [...document.querySelectorAll(".dk-waiting")];</script>' +
            `${STILL}</main>`,
        script: app,
    });
    await expect.poll(() => loads(page)).toBe(2);
    return page.locator('h2').getAttribute('id');
};

const tryAgain = (page: Page) => page.getByRole('button', { name: 'Try again' });

/** The first load failed and shown, with focus on the control before the part. */
const failed = async (page: Page) => {
    const heading = await open(page);
    await page.locator('#before').focus();
    await end(page, false);
    await expect.poll(() => failures(page)).toEqual([FAILURE]);
    return heading ?? '';
};

/** Enter on Try again, pressed by the keyboard once focus is there and the mark is set. */
const pressTryAgain = async (page: Page) => {
    await tryAgain(page).focus();
    await page.evaluate(mark, { name: 'try-again' });
    await page.keyboard.press('Enter');
    await expect.poll(() => loads(page)).toBe(3);
};

/** The change that filled the alert last, and the one that emptied it before that. */
const lastFill = async (page: Page) => {
    const record = await changes(page);
    const filled = record.findLastIndex(({ alert }) => alert !== '');
    const emptied = record.slice(0, filled).findLastIndex(({ alert }) => alert === '');
    return { filled: record[filled], emptied: record[emptied] };
};

const focusedId = (page: Page) => page.evaluate(() => document.activeElement?.id ?? '');

test('keeps the statuses the first HTML drew through hydration', async ({ page }) => {
    await open(page);
    expect(
        await page.evaluate(() => {
            const { first } = window as unknown as Lab;
            const now = [...document.querySelectorAll('.dk-waiting')];
            return first.length === 3 && now.every((status, index) => status === first[index]);
        })
    ).toBe(true);
    expect(await errors(page)).toEqual([]);
});

test('says nothing of the first load that works', async ({ page }) => {
    await open(page);
    await end(page, 0);
    await expect(page.getByText('Your basket is empty.')).toBeVisible();
    await pastSaying(page);
    expect(await heard(page)).toEqual([]);
});

test('takes the statuses out as the first failure fills the alert, and moves no focus', async ({
    page,
}) => {
    await failed(page);
    const { filled } = await lastFill(page);
    expect(filled?.removed).toBe(3);
    await expect(page.locator('.dk-waiting')).toHaveCount(0);
    await pastLanding(page);
    expect(await failures(page)).toEqual([FAILURE]);
    await expect(page.locator('#before')).toBeFocused();
});

test('draws the statuses again as a new wait and sends focus to the heading once', async ({
    page,
}) => {
    const heading = await failed(page);
    await pressTryAgain(page);
    await expect(page.getByRole('alert')).toHaveText('');
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await expect(page.locator('.dk-loading')).toHaveCount(3);
    await expect(page.locator('.dk-waiting > .dk-loading')).toHaveCount(3);
    expect(await drawn(page)).toEqual([
        { wait: 0, first: false },
        { wait: 0, first: false },
        { wait: 0, first: false },
    ]);
    await movedOnce(page, { to: heading, after: 'try-again' });
});

test('shows each line again only after its own wait, with focus left on the heading', async ({
    page,
}) => {
    const heading = await failed(page);
    await pressTryAgain(page);
    await movedOnce(page, { to: heading, after: 'try-again' });
    for (const [time, count] of [
        [399, 0],
        [401, 1],
        [4999, 1],
        [5001, 2],
        [19_999, 2],
        [20_001, 3],
    ] as const) {
        await at(page, time);
        await frames(page);
        expect(await snapshots(page), `at ${String(time)}ms`).toEqual(heldBy(count));
        expect(await treeWords(page), `at ${String(time)}ms`).toEqual(wordsBy(count));
        expect(await focusedId(page), `at ${String(time)}ms`).toBe(heading);
    }
});

test('says the result once when the retry works after the last line', async ({ page }) => {
    const heading = await failed(page);
    await pressTryAgain(page);
    await at(page, 20_001);
    await frames(page);
    await end(page, 3);
    await expect(page.getByText('Your basket has 3 items.')).toBeVisible();
    await expect.poll(() => heard(page)).toEqual(['Your basket has 3 items.']);
    await pastSaying(page);
    expect(await heard(page)).toEqual(['Your basket has 3 items.']);
    await heardWhereWritten(page);
    await expect(page.locator('.dk-waiting')).toHaveCount(0);
    expect(await focusedId(page)).toBe(heading);
});

test('says the result once when the retry works before any line shows', async ({ page }) => {
    await failed(page);
    await pressTryAgain(page);
    await at(page, 399);
    await frames(page);
    expect(await treeWords(page)).toEqual(wordsBy(0));
    await end(page, 1);
    await expect(page.getByText('Your basket has 1 item.')).toBeVisible();
    expect(await treeWords(page)).toEqual([]);
    await expect.poll(() => heard(page)).toEqual(['Your basket has 1 item.']);
    await pastSaying(page);
    expect(await heard(page)).toEqual(['Your basket has 1 item.']);
    await heardWhereWritten(page);
});

test('says nothing of a retry that ends after the basket has left the page', async ({ page }) => {
    await failed(page);
    await pressTryAgain(page);
    await page.evaluate(() => {
        (window as unknown as Lab).hide();
    });
    await expect(page.locator('h2')).toHaveCount(0);
    await end(page, 3);
    await pastSaying(page);
    expect(await heard(page)).toEqual([]);
});

for (const [time, when] of [
    [399, 'before any line shows'],
    [401, 'after the first line shows'],
] as const)
    test(`takes the statuses out as a retry that fails ${when} fills the alert`, async ({
        page,
    }) => {
        const heading = await failed(page);
        await pressTryAgain(page);
        await at(page, time);
        await frames(page);
        await end(page, false);
        await expect.poll(() => failures(page)).toEqual([FAILURE, FAILURE]);
        const { filled, emptied } = await lastFill(page);
        expect(filled?.removed).toBe(3);
        expect((filled?.at ?? 0) - (emptied?.at ?? 0)).toBeGreaterThanOrEqual(90);
        expect((filled?.at ?? 0) - (await ended(page))).toBeGreaterThanOrEqual(90);
        await expect(page.locator('.dk-waiting')).toHaveCount(0);
        await pastLanding(page);
        expect(await failures(page)).toEqual([FAILURE, FAILURE]);
        expect(await heard(page)).toEqual([]);
        expect(await focusedId(page)).toBe(heading);
        await page.keyboard.press('Tab');
        await expect(tryAgain(page)).toBeFocused();
    });
