import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { dockInline } from '../examples/examples.js';
import { box, forceColors, lengthOf, sideways, writePage } from './page.js';
import { brokenWords, cutOff, SPACED } from './spacing.js';
import { textSize } from './text-size.js';

/*
 * A compact action beside the dock's main one, as the reference draws it and with the longest
 * labels a screen might give it: Scores and the main action on one row on a 320px phone, at the
 * usual text size in every engine and at twice the text size in Chromium, the compact one first and
 * at its own width, the main one taking the rest and never under the target, both one height and at
 * least the target tall, two rows rather than a page scrolled sideways where the two cannot share
 * one, every word whole, with the words in a label and without, a text button spanning the dock
 * or growing as the main action with its words centered, and no audit findings in either theme or
 * in forced colors.
 */

/** A button's words, in its label or bare. */
const words = (text: string, labeled: boolean) =>
    labeled ? `<span class="dk-button-label">${text}</span>` : text;

const row = (compact: string, main: string, labeled = false) =>
    `<main><h1>Round 3</h1></main><section class="dk-app-dock" aria-label="Actions">` +
    `<div class="dk-app-dock-inline"><button type="button" class="dk-button dk-button-tall">${words(compact, labeled)}</button>` +
    `<button type="button" class="dk-button dk-button-accent dk-button-tall">${words(main, labeled)}</button></div></section>`;

/** Each way a page writes the pair's words, in a label and bare. */
const WRITTEN = [
    [false, 'bare'],
    [true, 'in a label'],
] as const;

/** The pair's words that are cut off or broken across lines. */
const harmed = async (page: Page) => [
    ...(await cutOff(page, '.dk-app-dock-inline > .dk-button')),
    ...(await brokenWords(page, '.dk-app-dock-inline > .dk-button')),
];

const draw = (page: Page, body: string, theme: 'light' | 'dark' = 'light', css = '') =>
    writePage(page, { title: 'Dock', body, theme, css, width: 320, height: 640 });

const pair = async (page: Page) => {
    const [compact, main] = await Promise.all(
        [0, 1].map((at) => box(page.locator('.dk-app-dock-inline > button').nth(at), 'a button'))
    );
    if (!compact || !main) throw new Error('expected two buttons');
    return { compact, main };
};

for (const [labeled, written] of WRITTEN)
    for (const scale of [1, 2]) {
        test(`holds Scores and a main action on one row on a 320px phone at ${String(scale)}x the text size, its words ${written}`, async ({
            page,
        }) => {
            await textSize(page, scale);
            await draw(page, row('Scores', 'Save the round', labeled));
            const { compact, main } = await pair(page);
            expect(Math.round(compact.y)).toBe(Math.round(main.y));
            expect(compact.x).toBeLessThan(main.x);
            expect(Math.round(compact.height)).toBe(Math.round(main.height));
            expect(compact.height).toBeGreaterThanOrEqual(
                (await lengthOf(page, 'var(--dk-target)')) - 1
            );
            expect(main.width).toBeGreaterThanOrEqual(
                (await lengthOf(page, 'var(--dk-target)')) - 1
            );
            expect(await sideways(page)).toBe(0);
            expect(await harmed(page)).toEqual([]);
        });
    }

for (const [labeled, written] of WRITTEN)
    test(`takes two rows, rather than a page scrolled sideways or a word cut, where the two cannot share one, their words ${written}`, async ({
        page,
    }) => {
        await textSize(page, 2);
        for (const [compact, main] of [
            ['Show the scores', 'Save the round'],
            ['Scoreboard', 'Save the round'],
            ['Scoreboard', 'Continue'],
        ] as const) {
            await draw(page, row(compact, main, labeled));
            expect(await sideways(page), compact).toBe(0);
            expect(await harmed(page), compact).toEqual([]);
        }
    });

test("draws the reference's pair with the main action last in the keyboard order", async ({
    page,
}) => {
    await draw(page, `<main><h1>Round 3</h1></main>${renderToStaticMarkup(dockInline)}`);
    const names = await page
        .locator('.dk-app-dock-inline > button')
        .evaluateAll((buttons) => buttons.map((button) => button.textContent.trim()));
    expect(names).toEqual(['Scores', 'Save the round']);
});

for (const [labeled, written] of WRITTEN)
    test(`keeps every word whole under wider spacing, the words ${written}`, async ({ page }) => {
        await draw(page, row('Scoreboard', 'Save the round', labeled), 'light', SPACED);
        expect(await harmed(page)).toEqual([]);
    });

for (const colors of ['light', 'dark', 'forced'] as const) {
    test(`has no audit findings in ${colors === 'forced' ? 'forced colors' : `the ${colors} theme`}`, async ({
        page,
    }) => {
        if (colors === 'forced') await forceColors(page);
        await draw(page, row('Scores', 'Save the round'), colors === 'dark' ? 'dark' : 'light');
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations.map(({ id }) => id)).toEqual([]);
    });
}

/** How far a button's words sit from its middle, and how much of its row's width it takes. */
const centered = (page: Page, selector: string) =>
    page.locator(selector).evaluate((button) => {
        const frame = button.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(button);
        const words = range.getBoundingClientRect();
        const row = button.parentElement?.getBoundingClientRect() ?? frame;
        const rowStyle = getComputedStyle(button.parentElement ?? button);
        const inner =
            row.width - parseFloat(rowStyle.paddingLeft) - parseFloat(rowStyle.paddingRight);
        return {
            off: (words.left + words.right) / 2 - (frame.left + frame.width / 2),
            share: frame.width / inner,
        };
    });

test('spans the dock with a text button alone and centers its words', async ({ page }) => {
    await draw(
        page,
        `<main><h1>Round 3</h1></main><section class="dk-app-dock" aria-label="Actions">` +
            `<button type="button" class="dk-button dk-button-text" id="alone">Skip</button></section>`
    );
    const alone = await centered(page, '#alone');
    expect(alone.share).toBeCloseTo(1, 2);
    expect(alone.off).toBeCloseTo(0, 0);
});

test('grows a text button as the main action beside a compact one and centers its words', async ({
    page,
}) => {
    await draw(
        page,
        `<main><h1>Round 3</h1></main><section class="dk-app-dock" aria-label="Actions">` +
            `<div class="dk-app-dock-inline"><button type="button" class="dk-button dk-button-tall">Scores</button>` +
            `<button type="button" class="dk-button dk-button-text" id="main">Skip</button></div></section>`
    );
    const main = await centered(page, '#main');
    expect(main.off).toBeCloseTo(0, 0);
    expect(main.share).toBeGreaterThan(0.5);
});
