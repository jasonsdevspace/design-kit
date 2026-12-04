import { expect, type Page, test } from '@playwright/test';
import { renderToString } from 'react-dom/server';

import { Button, Callout } from '../src/react.js';
import { bundle } from './bundle.js';
import type { Lab, Seen, Shown } from './live-callout-page.js';
import { servePage } from './page.js';

/*
 * A live callout a React page mounts with its words, which a screen reader reads only where its
 * region is in the page before the words are: drawn empty, marked and out of sight first, with no
 * control that takes focus, then its words and its actions together at least 100 ms later, for a
 * status and an alert. The latest words show once the hold ends, nothing shows after an unmount in
 * it, under `StrictMode` too, and a remount with the same words holds again. A live callout mounted
 * empty shows its words as they are given, a callout without `live` shows them as it mounts, and a
 * callout the server drew keeps its words through hydration with no mismatch, while one mounted
 * later in the same root holds.
 */

let app = '';

test.beforeAll(async () => {
    test.setTimeout(120_000);
    app = await bundle('live-callout-page.tsx', { development: true });
});

/** How long a test waits for a hold to have ended, well past the 100 ms it lasts. */
const SETTLE = 400;

const open = async (page: Page, body = '<main id="root"></main>') => {
    await servePage(page, { title: 'Live', body, script: app });
};

const seen = (page: Page): Promise<Seen[]> => page.evaluate(() => (window as unknown as Lab).seen);

/** The entries of the log with the callout in the page, from the given one on. */
const present = async (page: Page, from = 0): Promise<Seen[]> =>
    (await seen(page)).slice(from).filter((entry) => entry.present);

const mount = (page: Page, state: Shown, strict = false) =>
    page.evaluate(
        ({ state, strict }) => {
            (window as unknown as Lab).mount(state, strict);
        },
        { state, strict }
    );

/** Sets what the page shows, and gives the moment it was set. */
const set = (page: Page, state: Shown): Promise<number> =>
    page.evaluate((state) => {
        (window as unknown as Lab).set(state);
        return performance.now();
    }, state);

const settle = (page: Page) => page.waitForTimeout(SETTLE);

/** The first entry of the log that shows the words, marked empty no longer. */
const filledWith = (log: readonly Seen[], words: string) =>
    log.find((entry) => entry.text === words && !entry.empty);

/** The console's errors, gathered from here on. */
const consoleErrors = (page: Page): string[] => {
    const errors: string[] = [];
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
    });
    return errors;
};

for (const live of ['status', 'alert'] as const)
    test(`draws ${live === 'alert' ? 'an' : 'a'} ${live} callout mounted with words empty first, then its words a moment later`, async ({
        page,
    }) => {
        await open(page);
        await mount(page, { shown: false });
        await set(page, { shown: true, live, words: 'Not loaded.', actions: true });
        await settle(page);
        const log = await present(page);
        const [first] = log;
        expect(first).toMatchObject({ empty: true, text: '', focusable: 0, reffed: true });
        expect(first?.height).toBeLessThanOrEqual(1);
        await expect(page.getByRole(live)).toHaveText('Error: Not loaded.');
        const filled = filledWith(log, 'Error: Not loaded.');
        expect(filled).toMatchObject({ focusable: 1, reffed: true });
        expect((filled?.at ?? 0) - (first?.at ?? 0)).toBeGreaterThanOrEqual(100);
        expect(log.filter((entry) => entry.focusable > 0 && entry.text === '')).toEqual([]);
    });

test('draws a callout without live with its words in the same commit', async ({ page }) => {
    await open(page);
    await mount(page, { shown: false });
    await set(page, { shown: true, words: 'Not loaded.', actions: true });
    await settle(page);
    const [first] = await present(page);
    expect(first).toMatchObject({ empty: false, text: 'Error: Not loaded.', focusable: 1 });
});

test('shows words given to a live callout mounted empty as they are given', async ({ page }) => {
    await open(page);
    await mount(page, { shown: true, live: 'alert' });
    await settle(page);
    const before = (await seen(page)).length;
    const at = await set(page, { shown: true, live: 'alert', words: 'Not loaded.' });
    await settle(page);
    const filled = filledWith(await present(page, before), 'Error: Not loaded.');
    expect((filled?.at ?? Infinity) - at).toBeLessThan(50);
});

test('shows the latest words once the hold ends, under StrictMode', async ({ page }) => {
    await open(page);
    await mount(page, { shown: false }, true);
    await set(page, { shown: true, live: 'alert', words: 'First.' });
    await page.waitForTimeout(30);
    await set(page, { shown: true, live: 'alert', words: 'Second.' });
    await settle(page);
    const log = await present(page);
    const [first] = log;
    expect(first).toMatchObject({ empty: true, text: '' });
    expect(log.filter((entry) => entry.text?.includes('First.'))).toEqual([]);
    const filled = filledWith(log, 'Error: Second.');
    expect((filled?.at ?? 0) - (first?.at ?? 0)).toBeGreaterThanOrEqual(100);
});

test('shows nothing after an unmount in the hold, under StrictMode', async ({ page }) => {
    const errors = consoleErrors(page);
    await open(page);
    await mount(page, { shown: false }, true);
    await set(page, { shown: true, live: 'alert', words: 'Not loaded.' });
    await page.waitForTimeout(30);
    await set(page, { shown: false });
    await settle(page);
    const log = await seen(page);
    expect(log.filter((entry) => entry.present)).not.toEqual([]);
    expect(log.filter((entry) => entry.text?.includes('Not loaded.'))).toEqual([]);
    expect(log.at(-1)).toMatchObject({ present: false });
    expect(errors).toEqual([]);
});

test('fills again on a remount with the same words', async ({ page }) => {
    await open(page);
    await mount(page, { shown: false });
    const words = { shown: true, live: 'alert', words: 'Not loaded.' } as const;
    await set(page, words);
    await settle(page);
    const before = (await seen(page)).length;
    await set(page, { shown: false });
    await set(page, words);
    await settle(page);
    const log = await present(page, before);
    expect(log[0]).toMatchObject({ empty: true, text: '' });
    expect(filledWith(log, 'Error: Not loaded.')).toBeDefined();
});

test('keeps the words of a callout the server drew through hydration, and holds one mounted later', async ({
    page,
}) => {
    const errors = consoleErrors(page);
    const html = renderToString(
        <Callout live="alert" tone="danger" actions={<Button>Try again</Button>}>
            Not loaded.
        </Callout>
    );
    await open(page, `<main id="root">${html}</main>`);
    await page.evaluate(() => {
        (window as unknown as Lab).hydrate({
            shown: true,
            live: 'alert',
            words: 'Not loaded.',
            actions: true,
        });
    });
    await settle(page);
    expect(await seen(page)).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as Lab).errors)).toEqual([]);
    await expect(page.getByRole('alert')).toHaveText('Error: Not loaded.');
    await set(page, { shown: false });
    await set(page, { shown: true, live: 'alert', words: 'Not loaded.' });
    await settle(page);
    const later = await present(page);
    expect(later[0]).toMatchObject({ empty: true, text: '' });
    expect(filledWith(later, 'Error: Not loaded.')).toBeDefined();
    expect(errors).toEqual([]);
});

test('hydrates a callout without live the server drew in one commit', async ({ page }) => {
    const errors = consoleErrors(page);
    const html = renderToString(<Callout tone="danger">Not loaded.</Callout>);
    await open(page, `<main id="root">${html}</main>`);
    await page.evaluate(() => {
        (window as unknown as Lab).hydrate({ shown: true, words: 'Not loaded.' });
    });
    await settle(page);
    expect(await seen(page)).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as Lab).commits)).toBe(1);
    expect(await page.evaluate(() => (window as unknown as Lab).errors)).toEqual([]);
    expect(errors).toEqual([]);
});
