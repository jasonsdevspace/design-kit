import { expect, type Page, test } from '@playwright/test';

import { cellRows } from './cell-rows.js';
import { sideways, writePage } from './page.js';
import { SPACED } from './spacing.js';
import { textSize } from './text-size.js';

/*
 * What ends a table's row at twice the text size on a 320px phone, in Chromium and in Firefox, whose
 * own text size is set as it is launched, since a page's root size reaches no media query. Each end
 * stays inside its row and out of the next column, the signs line up, the words fill their line, and
 * the page never scrolls sideways. On a 639px screen, 18 to 40 times the text size wide, a figure
 * stands beside its title or wholly under the words, and what ends the row stays inside it.
 */
test.use({
    launchOptions: {
        firefoxUserPrefs: {
            'browser.formfill.enable': false,
            'font.size.variable.x-western': 32,
            'font.size.monospace.x-western': 26,
        },
    },
});

const button = (words: string): string =>
    `<button type="button" class="dk-button">${words}</button>`;

/** What a page writes after a row's figure, the figure alone among them. */
const ENDS = {
    'a long figure': { figure: '$1,240.00', after: '' },
    'a button': { figure: '$12', after: button('Remove') },
    'a group of buttons': {
        figure: '$12',
        after: `<div class="dk-row-actions">${button('Edit')}${button('Remove')}</div>`,
    },
    'a pill': { figure: '$12', after: '<span class="dk-pill">In stock</span>' },
    'a badge': { figure: '$12', after: '<span class="dk-badge">Restocked</span>' },
    'a form around a button': { figure: '$12', after: `<form>${button('Remove')}</form>` },
    'a span around a button': { figure: '$12', after: `<span>${button('Remove')}</span>` },
    'a plain link': { figure: '$12', after: '<a href="#more">Telecommunications</a>' },
    'a native select': {
        figure: '$12',
        after: '<select aria-label="Kind"><option>Telecommunications</option></select>',
    },
    'a stepper': {
        figure: '$12',
        after: `<div class="dk-stepper">${button('-')}<input class="dk-stepper-value" type="number" value="2" aria-label="Mugs">${button('+')}</div>`,
    },
    'a numeral': { figure: '$12', after: '<span class="dk-numeral">12,400,000</span>' },
} as const;

interface Drawing {
    readonly list: string;
    readonly dir: 'ltr' | 'rtl';
    readonly sign: boolean;
    readonly spaced: boolean;
}

const DRAWINGS: readonly Drawing[] = [
    'dk-rows',
    'dk-rows dk-rows-tiles',
    'dk-rows dk-rows-tiles dk-rows-columns',
].flatMap((list) =>
    (['ltr', 'rtl'] as const).flatMap((dir) =>
        [false, true].flatMap((sign) =>
            [false, true].map((spaced) => ({ list, dir, sign, spaced }))
        )
    )
);

const row = (title: string, amount: string, sign: boolean, after = ''): string =>
    `<li><div class="dk-row"><span class="dk-row-text"><span class="dk-row-title">${title}</span></span>` +
    (amount ? `<span class="dk-row-figure">${amount}</span>` : '') +
    (sign ? '<span class="dk-row-sign" aria-hidden="true">›</span>' : '') +
    `${after}</div></li>`;

/** A table whose first cell holds a list, its first row with the end given, beside a column. */
const draw = async (
    page: Page,
    browserName: string,
    { figure, after }: { readonly figure: string; readonly after: string },
    { list, dir, sign, spaced }: Drawing
): Promise<void> => {
    await writePage(page, {
        width: 320,
        title: 'Shop',
        css: spaced ? SPACED : '',
        body:
            '<main class="dk-page"><h1>Shop</h1><div class="dk-table-scroll" role="region" aria-label="Shop" tabindex="0"><table class="dk-table"><tbody><tr>' +
            `<td><ul class="${list}" role="list">${row('Mug', figure, sign, after)}${row('Shelf space', '$87', sign)}${row('Books', '', sign)}</ul></td>` +
            '<td><span id="next">Stoneware</span></td></tr></tbody></table></div></main>',
    });
    // On the page itself, since a page reading left to right never scrolls to its left.
    await page.evaluate((way) => {
        document.documentElement.dir = way;
    }, dir);
    if (browserName === 'chromium') await textSize(page, 2);
    const narrow = await page.evaluate(() => matchMedia('(width < 18rem)').matches);
    expect(narrow, 'the screen is narrower than 18 times the text size').toBe(true);
};

/**
 * How far each row's parts run past it and over the next column, and how far short of the end of
 * the row's content its sign stands, or its words where it has none.
 */
const measured = (page: Page) =>
    page.locator('.dk-row').evaluateAll((rows) => {
        const next = document.querySelector('#next');
        if (!next) throw new Error('expected a next column');
        const beside = next.getBoundingClientRect();
        const rtl = document.documentElement.dir === 'rtl';
        return rows.map((one) => {
            const { left, right } = one.getBoundingClientRect();
            const style = getComputedStyle(one);
            const start = left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
            const stop =
                right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
            const parts = [...one.querySelectorAll('*:not(option)')].map((part) =>
                part.getBoundingClientRect()
            );
            const last = one.querySelector('.dk-row-sign') ?? one.querySelector('.dk-row-text');
            if (!last) throw new Error('expected a row to hold words');
            const end = last.getBoundingClientRect();
            return {
                'past its row': Math.max(
                    ...parts.map((part) => Math.max(part.right - right, left - part.left))
                ),
                'over the next column': Math.max(
                    ...parts.map((part) =>
                        rtl ? beside.right - part.left : part.right - beside.left
                    )
                ),
                "short of its line's end": rtl ? end.left - start : stop - end.right,
            };
        });
    });

for (const [kind, end] of Object.entries(ENDS))
    test(`keeps ${kind} inside a table's row and out of the next column, on a 320px phone at twice the text size`, async ({
        page,
        browserName,
    }) => {
        const problems: string[] = [];
        for (const drawing of DRAWINGS) {
            await draw(page, browserName, end, drawing);
            const { list, dir, sign, spaced } = drawing;
            const where = `${list}, ${dir}${sign ? ', signs' : ''}${spaced ? ', spaced out' : ''}`;
            const rows = await measured(page);
            expect(rows.length, where).toBeGreaterThan(1);
            const faults = rows.flatMap((one, at) =>
                Object.entries(one)
                    .filter(([, by]) => by > 0.5)
                    .map(
                        ([what, by]) =>
                            `${where}, row ${String(at + 1)}, ${by.toFixed(1)}px ${what}`
                    )
            );
            const scrolled = await sideways(page);
            if (scrolled > 0) faults.push(`${where}, ${String(scrolled)}px of sideways scroll`);
            problems.push(...faults);
        }
        expect(problems).toEqual([]);
    });

test("keeps a figure beside its title or under its words, and what follows it inside its row, in a table's cell on a 639px screen at twice the text size", async ({
    page,
    browserName,
}) => {
    const problems: string[] = [];
    for (const [kind, { after }] of Object.entries(ENDS))
        // A row that ends in a button or the like holds no sign.
        for (const { list, dir, sign, spaced } of DRAWINGS.filter((one) => !one.sign || !after)) {
            await writePage(page, {
                width: 639,
                title: 'Shop',
                css: spaced ? SPACED : '',
                body:
                    `<main class="dk-page" dir="${dir}"><h1>Shop</h1><div class="dk-table-scroll" role="region" aria-label="Shop" tabindex="0"><table class="dk-table"><tbody><tr>` +
                    `<td><ul class="${list}" role="list">${row('Harbor mug', '$12,400.00 a month', sign, after)}${row('Books', '1,204', sign, after)}</ul></td>` +
                    '<td>Stoneware</td></tr></tbody></table></div></main>',
            });
            if (browserName === 'chromium') await textSize(page, 2);
            const inside = await page.evaluate(
                () => matchMedia('(18rem <= width < 40rem)').matches
            );
            expect(inside, 'the screen is 18 to 40 times the text size wide').toBe(true);
            const where = `${kind}, ${list}, ${dir}${sign ? ', signs' : ''}${spaced ? ', spaced out' : ''}`;
            const drawn = await cellRows(page);
            expect(drawn.length, where).toBe(2);
            for (const { title, faults } of drawn)
                problems.push(...faults.map((fault) => `${where}, ${title}, ${fault}`));
            if ((await sideways(page)) !== 0) problems.push(`${where}, sideways`);
        }
    expect(problems).toEqual([]);
});
