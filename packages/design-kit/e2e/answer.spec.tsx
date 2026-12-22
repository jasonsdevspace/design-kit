import { expect, type Page, test } from '@playwright/test';

import type { Lab } from './answer-page.js';
import { bundle } from './bundle.js';
import { heardWhereWritten, hearing, servePage } from './page.js';

/*
 * An answer to a press, as the reference builds it from a callout without `live` and the status
 * line, with the reference's own component: the same answer to a second press put on the line a
 * second time, as an element added after the line emptied of the first, with the callout's own
 * words left as they were. Beside it, the reason the reference gives: a live callout given the same
 * answer by a second press changes nothing inside its message. A render with something else changed
 * and no press says nothing, and the callout has no role and no live region on it or around it,
 * with focus left on the button after each press, so the line is the one voice.
 */

let app = '';

test.beforeAll(async () => {
    test.setTimeout(120_000);
    app =
        hearing('[role="log"]', { empties: true, judge: true }) + (await bundle('answer-page.tsx'));
});

/** How long a test waits for words to have been put in, well past the 100 ms that takes. */
const SETTLE = 400;

/**
 * What the line is given for the page's answer, starting with the tone's word, and what the callout
 * holds, its own tone's word out of sight before the answer.
 */
const ANSWER = 'Error: Only 2 are left.';

const open = async (page: Page) => {
    await servePage(page, { title: 'Shop', body: '<main id="root"></main>', script: app });
    await expect(page.getByRole('heading', { name: 'Shop' })).toBeVisible();
};

const line = (page: Page) => page.locator('[role="log"]');
const reserve = (page: Page) => page.getByRole('button', { name: 'Reserve one' });
const hold = (page: Page) => page.getByRole('button', { name: 'Hold one' });

/** Everything the line was given, in order, an empty string for each time it emptied. */
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: string[] }).heard);
/** The words the line was given, each once for each time they were put in. */
const said = async (page: Page) => (await heard(page)).filter((words) => words !== '');
const asked = (page: Page) => page.evaluate(() => (window as unknown as Lab).asked);
const changes = (page: Page) => page.evaluate(() => (window as unknown as Lab).changes);
const watch = (page: Page, selector: string) =>
    page.evaluate((watched) => {
        (window as unknown as Lab).watch(watched);
    }, selector);

/**
 * Presses a button by the keyboard, which gives it focus in every engine, and waits for the store
 * to have answered that press.
 */
const press = async (page: Page, button: ReturnType<typeof reserve>) => {
    const before = await asked(page);
    await button.press('Enter');
    await expect.poll(() => asked(page)).toBe(before + 1);
};

/** An answer of each tone, with what the line is given for it. */
const ANSWERS = [
    { answer: { taken: false, words: 'Only 2 are left.' }, whole: ANSWER },
    {
        answer: { taken: true, words: 'One is held for you.' },
        whole: 'Success: One is held for you.',
    },
];

for (const { answer, whole } of ANSWERS)
    test(`puts the same answer to a second press on the status line a second time: ${whole}`, async ({
        page,
    }) => {
        await open(page);
        await page.evaluate((given) => {
            (window as unknown as Lab).answer = given;
        }, answer);
        const callout = page.locator('#answer .dk-callout');
        await press(page, reserve(page));
        await expect(callout).toHaveText(whole);
        await expect(line(page).locator('> *')).toHaveText([whole]);
        // The first answer's element is marked, so the second is told from it.
        await line(page)
            .locator('> *')
            .evaluate((first) => {
                first.setAttribute('data-first', '');
            });
        await watch(page, '#answer .dk-callout');
        await press(page, reserve(page));
        // The line empties of the first answer, then takes the same words as an element of their own.
        await expect.poll(async () => (await heard(page)).slice(0, 3)).toEqual([whole, '', whole]);
        await expect(line(page).locator('> *')).toHaveText([whole]);
        await expect(line(page).locator('> [data-first]')).toHaveCount(0);
        await page.waitForTimeout(SETTLE);
        expect(await said(page)).toEqual([whole, whole]);
        await heardWhereWritten(page);
        await expect(callout).toHaveText(whole);
        expect(await changes(page)).toEqual([]);
    });

test('changes nothing inside a live callout given the same answer by a second press', async ({
    page,
}) => {
    await open(page);
    const message = page.locator('#silent .dk-callout-body');
    await press(page, hold(page));
    await expect(message).toHaveText(ANSWER);
    await expect(message).toHaveAttribute('role', 'status');
    await watch(page, '#silent .dk-callout-body');
    await press(page, hold(page));
    await page.waitForTimeout(SETTLE);
    expect(await changes(page)).toEqual([]);
    await expect(message).toHaveText(ANSWER);
    expect(await heard(page)).toEqual([]);
});

test('says nothing and changes no callout as the page draws again with no press', async ({
    page,
}) => {
    await open(page);
    await press(page, reserve(page));
    await press(page, hold(page));
    await expect(page.locator('#answer .dk-callout')).toHaveText(ANSWER);
    await expect(page.locator('#silent .dk-callout-body')).toHaveText(ANSWER);
    await expect.poll(() => said(page)).toEqual([ANSWER]);
    await watch(page, '#answer .dk-callout');
    await watch(page, '#silent .dk-callout');
    await page.evaluate(() => {
        (window as unknown as Lab).again();
    });
    await expect(page.locator('#count')).toHaveText('1');
    await page.waitForTimeout(SETTLE);
    expect(await said(page)).toEqual([ANSWER]);
    expect(await changes(page)).toEqual([]);
    expect(await asked(page)).toBe(2);
});

test('gives the callout no role and no live region, and leaves focus on the button', async ({
    page,
}) => {
    await open(page);
    const callout = page.locator('#answer .dk-callout');
    for (const time of ['first', 'second']) {
        await press(page, reserve(page));
        await expect(callout, `after the ${time} press`).toHaveText(ANSWER);
        await page.waitForTimeout(SETTLE);
        await expect(reserve(page), `after the ${time} press`).toBeFocused();
    }
    // A role or a live region on the callout, inside it or around it would read it beside the line.
    const LIVE = '[role], [aria-live], [aria-atomic], [aria-relevant], output';
    expect(
        await callout.evaluate(
            (drawn, live) => ({
                onOrAround: drawn.closest(live)?.outerHTML.slice(0, 80) ?? null,
                inside: [...drawn.querySelectorAll(live)].map((each) => each.outerHTML),
            }),
            LIVE
        )
    ).toEqual({ onOrAround: null, inside: [] });
});
