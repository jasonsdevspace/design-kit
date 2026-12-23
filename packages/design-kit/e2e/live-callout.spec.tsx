import { expect, type Page, test } from '@playwright/test';
import { renderToString } from 'react-dom/server';

import { Button, Callout } from '../src/react.js';
import { bundle } from './bundle.js';
import type { Drawn, Lab, Seen, Shown } from './live-callout-page.js';
import { servePage } from './page.js';

/*
 * A live callout a React page mounts with its words, which a screen reader reads only where its
 * region is in the page before the words are: its region drawn empty first, with the words painted
 * beside it and every part but the region inert, so no control takes focus, then the words in the
 * region and its actions in reach together at least 100 ms later, at one height throughout, for a
 * status and an alert, and its detail with its words. The latest words show once the hold ends,
 * nothing shows after an unmount in it, under `StrictMode` too, and a remount with the same words
 * holds again. A live callout mounted empty shows its words as they are given, a callout without
 * `live` shows them as it mounts, and a callout the server drew keeps its words and its detail
 * through hydration with no mismatch, while one mounted later in the same root holds, and so does
 * one React draws again after a mismatch. A callout that shows its words keeps its element and
 * focus as `live` is given or taken away, and holds nothing as `live` comes with a new detail,
 * while one that drew nothing, given `live` and words at once, holds. One given `live` with words
 * it did not show holds, its actions too, and taking `live` away ends a hold.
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

/**
 * Sets what the page shows, and gives what the callout shows once that is drawn, with the moment
 * the set was asked for, read in the page before the hold's timer could start.
 */
const set = (page: Page, state: Shown): Promise<Drawn> =>
    page.evaluate((state) => (window as unknown as Lab).set(state), state);

/**
 * Sets what the page shows, then sets it again after a wait, both in one task of the test's so the
 * wait is the page's own, and gives both and the gap between them as the page measured it.
 */
const setTwice = (page: Page, first: Shown, second: Shown) =>
    page.evaluate(
        async ({ first, second }) => {
            const lab = window as unknown as Lab;
            const one = lab.set(first);
            await new Promise((resolve) => setTimeout(resolve, 30));
            const two = lab.set(second);
            return { one, two, gap: two.started - one.started };
        },
        { first, second }
    );

/**
 * A callout that waits: drawn in the page with the words given painted, its region empty, every
 * other part inert and no control in reach.
 */
const waits = (painted: string) => ({ empty: false, text: '', painted, inert: true, focusable: 0 });

/** The entries of the log that hold words back, drawn empty or painting them. */
const holding = (log: readonly Seen[]) =>
    log.filter((entry) => entry.empty || entry.painted !== null);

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
        const shown = await set(page, { shown: true, live, words: 'Not loaded.', actions: true });
        await settle(page);
        const log = await present(page);
        const [first] = log;
        expect(first).toMatchObject({ ...waits('Error: Not loaded.'), role: live, reffed: true });
        expect(first?.height).toBeGreaterThan(1);
        await expect(page.getByRole(live)).toHaveText('Error: Not loaded.');
        const filled = filledWith(log, 'Error: Not loaded.');
        expect(filled).toMatchObject({ focusable: 1, reffed: true });
        expect(filled?.height).toBe(first?.height);
        // The painted words go in the commit that puts the region's in, neither both nor neither.
        expect(log.filter((entry) => (entry.painted === null) === (entry.text === ''))).toEqual([]);
        expect((filled?.at ?? 0) - shown.started).toBeGreaterThanOrEqual(100);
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
    expect(await set(page, { shown: true, live: 'alert', words: 'Not loaded.' })).toMatchObject({
        empty: false,
        text: 'Error: Not loaded.',
    });
});

test('shows the latest words once the hold ends, under StrictMode', async ({ page }) => {
    await open(page);
    await mount(page, { shown: false }, true);
    const { one, gap } = await setTwice(
        page,
        { shown: true, live: 'alert', words: 'First.' },
        { shown: true, live: 'alert', words: 'Second.' }
    );
    expect(gap).toBeLessThan(100);
    await settle(page);
    const log = await present(page);
    const [first] = log;
    expect(first).toMatchObject(waits('Error: First.'));
    expect(log.filter((entry) => entry.painted === 'Error: Second.')).not.toEqual([]);
    expect(log.filter((entry) => entry.text?.includes('First.'))).toEqual([]);
    const filled = filledWith(log, 'Error: Second.');
    expect((filled?.at ?? 0) - one.started).toBeGreaterThanOrEqual(100);
});

test('shows nothing after an unmount in the hold, under StrictMode', async ({ page }) => {
    const errors = consoleErrors(page);
    await open(page);
    await mount(page, { shown: false }, true);
    const { gap } = await setTwice(
        page,
        { shown: true, live: 'alert', words: 'Not loaded.' },
        { shown: false }
    );
    expect(gap).toBeLessThan(100);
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
    expect(log[0]).toMatchObject(waits('Error: Not loaded.'));
    expect(filledWith(log, 'Error: Not loaded.')).toBeDefined();
});

test('keeps the words of a callout the server drew through hydration, and holds one mounted later', async ({
    page,
}) => {
    const errors = consoleErrors(page);
    const html = renderToString(
        <Callout
            live="alert"
            tone="danger"
            actions={<Button>Try again</Button>}
            detail="The file is empty."
        >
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
            detail: 'The file is empty.',
        });
    });
    await settle(page);
    expect(await seen(page)).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as Lab).errors)).toEqual([]);
    await expect(page.getByRole('alert')).toHaveText('Error: Not loaded.');
    await expect(page.locator('.dk-callout-detail')).toHaveText('The file is empty.');
    await set(page, { shown: false });
    await set(page, { shown: true, live: 'alert', words: 'Not loaded.' });
    await settle(page);
    const later = await present(page);
    expect(later[0]).toMatchObject(waits('Error: Not loaded.'));
    expect(filledWith(later, 'Error: Not loaded.')).toBeDefined();
    expect(errors).toEqual([]);
});

test('hydrates a callout without live the server drew in one commit', async ({ page }) => {
    const errors = consoleErrors(page);
    const html = renderToString(
        <Callout tone="danger" detail="The file is empty.">
            Not loaded.
        </Callout>
    );
    await open(page, `<main id="root">${html}</main>`);
    await page.evaluate(() => {
        (window as unknown as Lab).hydrate({
            shown: true,
            words: 'Not loaded.',
            detail: 'The file is empty.',
        });
    });
    await settle(page);
    expect(await seen(page)).toEqual([]);
    await expect(page.locator('.dk-callout-detail')).toHaveText('The file is empty.');
    expect(await page.evaluate(() => (window as unknown as Lab).commits)).toBe(1);
    expect(await page.evaluate(() => (window as unknown as Lab).errors)).toEqual([]);
    expect(errors).toEqual([]);
});

/** Moves focus to the callout's Try again and marks its root, so a test can find both kept. */
const focusAndMark = (page: Page) =>
    page.evaluate(() => {
        document.querySelector<HTMLElement>('#root .dk-callout button')?.focus();
        document.querySelector('#root .dk-callout')?.setAttribute('data-marked', '');
        (window as unknown as Lab).removed = 0;
    });

/** Whether the marked root is still the callout and focus is still on its Try again. */
const kept = (page: Page) =>
    page.evaluate(() => ({
        marked: document.querySelector('#root .dk-callout')?.hasAttribute('data-marked') ?? false,
        focused: document.activeElement?.textContent ?? null,
        removed: (window as unknown as Lab).removed,
    }));

test('keeps the element and focus of a callout whose live is taken away', async ({ page }) => {
    await open(page);
    await mount(page, { shown: true, live: 'alert', words: 'Not loaded.', actions: true });
    await settle(page);
    await focusAndMark(page);
    const shown = await set(page, { shown: true, words: 'Not loaded.', actions: true });
    expect(shown).toMatchObject({ empty: false, text: 'Error: Not loaded.', role: null });
    await settle(page);
    expect(await kept(page)).toEqual({ marked: true, focused: 'Try again', removed: 0 });
});

test('keeps the element and focus of a callout showing its words as it is given live', async ({
    page,
}) => {
    await open(page);
    await mount(page, { shown: true, words: 'Not loaded.', actions: true });
    await settle(page);
    await focusAndMark(page);
    const before = (await seen(page)).length;
    const shown = await set(page, {
        shown: true,
        live: 'status',
        words: 'Not loaded.',
        actions: true,
    });
    expect(shown).toMatchObject({ empty: false, text: 'Error: Not loaded.', role: 'status' });
    await settle(page);
    expect(holding((await seen(page)).slice(before))).toEqual([]);
    expect(await kept(page)).toEqual({ marked: true, focused: 'Try again', removed: 0 });
});

test('holds a callout that drew nothing as it is given live and words at once', async ({
    page,
}) => {
    await open(page);
    await mount(page, { shown: true });
    await settle(page);
    const before = (await seen(page)).length;
    const shown = await set(page, { shown: true, live: 'alert', words: 'Not loaded.' });
    expect(shown).toMatchObject(waits('Error: Not loaded.'));
    await settle(page);
    const log = await present(page, before);
    const filled = filledWith(log, 'Error: Not loaded.');
    expect((filled?.at ?? 0) - shown.started).toBeGreaterThanOrEqual(100);
});

test('holds a live callout React draws again after a mismatch with the server', async ({
    page,
}) => {
    const html = renderToString(
        <Callout live="alert" tone="danger">
            Old.
        </Callout>
    );
    await open(page, `<main id="root">${html}</main>`);
    const started = await page.evaluate(() =>
        (window as unknown as Lab).hydrate({ shown: true, live: 'alert', words: 'Not loaded.' })
    );
    await settle(page);
    expect(await page.evaluate(() => (window as unknown as Lab).errors)).toHaveLength(1);
    const log = (await present(page)).filter((entry) => !entry.text?.includes('Old.'));
    const [first] = log;
    expect(first).toMatchObject(waits('Error: Not loaded.'));
    const filled = filledWith(log, 'Error: Not loaded.');
    expect((filled?.at ?? 0) - started).toBeGreaterThanOrEqual(100);
});

test('holds a callout given live with words it did not show, its actions too', async ({ page }) => {
    await open(page);
    await mount(page, { shown: true, words: 'Saving.', actions: true });
    await settle(page);
    const before = (await seen(page)).length;
    const shown = await set(page, { shown: true, live: 'status', words: 'Saved.', actions: true });
    expect(shown).toMatchObject(waits('Error: Saved.'));
    await settle(page);
    const log = await present(page, before);
    expect(log.filter((entry) => entry.focusable > 0 && entry.text === '')).toEqual([]);
    const filled = filledWith(log, 'Error: Saved.');
    expect(filled).toMatchObject({ role: 'status', focusable: 1 });
    expect((filled?.at ?? 0) - shown.started).toBeGreaterThanOrEqual(100);
});

test('holds a detail with the words while a live callout waits, and holds nothing as live is given with the message shown and a new detail', async ({
    page,
}) => {
    await open(page);
    await mount(page, { shown: false });
    const shown = await set(page, {
        shown: true,
        live: 'status',
        words: 'Not loaded.',
        detail: 'The file is empty.',
    });
    expect(shown).toMatchObject({ ...waits('Error: Not loaded.'), detail: 'The file is empty.' });
    await settle(page);
    const log = await present(page);
    expect(holding(log).filter((entry) => entry.empty || !entry.inert)).toEqual([]);
    expect(filledWith(log, 'Error: Not loaded.')).toMatchObject({ detail: 'The file is empty.' });
    await set(page, { shown: false });
    await set(page, { shown: true, words: 'Saved.', detail: 'Three kept.' });
    await settle(page);
    const before = (await seen(page)).length;
    const given = await set(page, {
        shown: true,
        live: 'status',
        words: 'Saved.',
        detail: 'Two kept.',
    });
    expect(given).toMatchObject({
        empty: false,
        text: 'Error: Saved.',
        role: 'status',
        detail: 'Two kept.',
    });
    await settle(page);
    const after = (await seen(page)).slice(before);
    expect(holding(after)).toEqual([]);
    expect(after.filter((entry) => entry.detail === null)).toEqual([]);
});

test('ends the hold as live is taken away, and holds no more as it is given back', async ({
    page,
}) => {
    await open(page);
    await mount(page, { shown: false });
    const held = await set(page, { shown: true, live: 'alert', words: 'Not loaded.' });
    expect(held).toMatchObject(waits('Error: Not loaded.'));
    const { one, two } = await setTwice(
        page,
        { shown: true, words: 'Not loaded.' },
        { shown: true, live: 'alert', words: 'Not loaded.' }
    );
    expect(one).toMatchObject({ empty: false, text: 'Error: Not loaded.', role: null });
    expect(two).toMatchObject({ empty: false, text: 'Error: Not loaded.', role: 'alert' });
    expect(two.started - held.started).toBeLessThan(100);
    await settle(page);
    const after = (await seen(page)).filter((entry) => entry.at >= one.started);
    expect(holding(after)).toEqual([]);
});
