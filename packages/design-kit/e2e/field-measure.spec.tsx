import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { InputField } from '../src/react.js';
import { box, lengthOf, sideways, writePage } from './page.js';
import { cutOff } from './spacing.js';
import { doubled } from './text-size.js';

/*
 * A field's named measure, as React's `measure` draws it and as a page writes the class by hand: a
 * short field no wider than 8rem in a content page, a band and a stack, a full one the width of
 * the column, each field in a row of fields narrowed by it, a field's own class winning over the
 * class on what holds it, and a short field with a long error at 320 wide and twice the text size
 * keeping its error inside it, every word whole, and the page never scrolling sideways.
 */

const LONG_ERROR =
    'Enter a quantity of 99 or fewer, since the store holds no more of this product than that.';

/** A quantity field as React draws it, with the measure given and the error given. */
const drawn = (measure: 'short' | 'full', id: string, error?: string): string =>
    renderToStaticMarkup(
        <InputField id={id} label="Quantity" measure={measure} inputMode="numeric" error={error} />
    );

/** The same field as a page writes it by hand, with the class and no React. */
const written = (measure: 'short' | 'full', id: string): string =>
    `<div class="dk-field dk-field-${measure}"><label class="dk-field-label" for="${id}" id="${id}-label">Quantity</label><input class="dk-input" id="${id}" inputmode="numeric"></div>`;

/** Each container a field holds to its measure in, around what it holds. */
const CONTAINERS: Readonly<Record<string, (held: string) => string>> = {
    'a content page': (held) => `<main class="dk-page" id="holder"><h1>Order</h1>${held}</main>`,
    'a band': (held) =>
        `<main><section class="dk-band" id="holder" aria-label="Order"><h2>Order</h2>${held}</section></main>`,
    'a stack': (held) =>
        `<main class="dk-page"><div class="dk-stack" id="holder"><h2>Order</h2>${held}</div></main>`,
};

/** How wide the element the selector finds is drawn, to the pixel. */
const widthOf = async (page: Page, selector: string): Promise<number> =>
    Math.round((await box(page.locator(selector), selector)).width);

/** How wide the holder's content box is, to the pixel. */
const columnOf = (page: Page): Promise<number> =>
    page.locator('#holder').evaluate((holder) => {
        const style = getComputedStyle(holder);
        return Math.round(
            holder.clientWidth -
                Number.parseFloat(style.paddingLeft) -
                Number.parseFloat(style.paddingRight)
        );
    });

for (const [where, hold] of Object.entries(CONTAINERS))
    test(`holds a short field to 8rem and lets a full one run the column, in ${where}, drawn by React and by hand alike`, async ({
        page,
    }) => {
        await writePage(page, {
            width: 1280,
            title: 'Order',
            body: hold(
                drawn('short', 'short') +
                    written('short', 'short-written') +
                    drawn('full', 'full') +
                    written('full', 'full-written')
            ),
        });
        const short = Math.round(await lengthOf(page, '8rem'));
        const column = await columnOf(page);
        expect(column).toBeGreaterThan(short);
        expect(await widthOf(page, '.dk-field:has(> #short)')).toBe(short);
        expect(await widthOf(page, '.dk-field:has(> #short-written)')).toBe(short);
        expect(await widthOf(page, '.dk-field:has(> #full)')).toBe(column);
        expect(await widthOf(page, '.dk-field:has(> #full-written)')).toBe(column);
    });

test('narrows each field in a row of fields by its measure', async ({ page }) => {
    await writePage(page, {
        width: 1280,
        title: 'Order',
        body: `<main class="dk-page"><div class="dk-fields">${drawn('short', 'count')}${drawn('short', 'seats')}</div></main>`,
    });
    const short = Math.round(await lengthOf(page, '8rem'));
    expect(await widthOf(page, '.dk-field:has(> #count)')).toBe(short);
    expect(await widthOf(page, '.dk-field:has(> #seats)')).toBe(short);
    // Side by side in the row, on one line.
    const tops = await Promise.all(
        ['#count', '#seats'].map(
            async (id) => (await box(page.locator(`.dk-field:has(> ${id})`), id)).y
        )
    );
    expect(Math.round(tops[0] ?? 0)).toBe(Math.round(tops[1] ?? -1));
});

/** A row of fields, and a form with an intro, a field and a callout, the class given on each holder. */
const holders = (measure: string): string =>
    `<main class="dk-page"><div class="dk-fields ${measure}" id="row">${drawn('short', 'count').replace(' dk-field-short', '')}${drawn('short', 'seats').replace(' dk-field-short', '')}${drawn('short', 'notes').replace(' dk-field-short', '')}</div>` +
    `<form class="${measure}" id="form"><p class="dk-field-intro" id="intro">Say how many seats the table needs for tonight's game.</p>${drawn('short', 'party').replace(' dk-field-short', '')}<div class="dk-callout" id="callout"><p>Seats are held for fifteen minutes after the booking time.</p></div></form></main>`;

for (const measure of ['dk-field-short', 'dk-field-full'])
    test(`sets ${measure} on what holds fields for the fields alone, the row, the intro and the callout keeping their widths`, async ({
        page,
    }) => {
        const widths = async (classes: string) => {
            await writePage(page, { width: 1280, title: 'Order', body: holders(classes) });
            return Promise.all(['#row', '#intro', '#callout'].map((id) => widthOf(page, id)));
        };
        const without = await widths('');
        expect(await widths(measure)).toEqual(without);
        const expected =
            measure === 'dk-field-short'
                ? Math.round(await lengthOf(page, '8rem'))
                : await widthOf(page, '#form');
        expect(await widthOf(page, '.dk-field:has(> #party)')).toBe(expected);
        // Each field in the row takes the measure too: short holds it to 8rem, full lets it grow.
        const short = Math.round(await lengthOf(page, '8rem'));
        for (const id of ['#count', '#seats', '#notes']) {
            const width = await widthOf(page, `.dk-field:has(> ${id})`);
            if (measure === 'dk-field-short') expect(width, id).toBe(short);
            else expect(width, id).toBeGreaterThan(short);
        }
    });

test('lets the class on a field win over the class on what holds it, a short field in a full form and a full field in a short one', async ({
    page,
}) => {
    await writePage(page, {
        width: 1280,
        title: 'Order',
        body: `<main class="dk-page"><form class="dk-field-full" id="full-form">${drawn('short', 'short-in-full')}</form><form class="dk-field-short" id="short-form">${drawn('full', 'full-in-short')}</form></main>`,
    });
    const short = Math.round(await lengthOf(page, '8rem'));
    const column = await widthOf(page, '#short-form');
    expect(column).toBeGreaterThan(short);
    expect(await widthOf(page, '.dk-field:has(> #short-in-full)')).toBe(short);
    expect(await widthOf(page, '.dk-field:has(> #full-in-short)')).toBe(column);
});

test('keeps a short field and its long error inside the column at 320 wide and twice the text size', async ({
    page,
    browserName,
}) => {
    await writePage(page, {
        width: 320,
        title: 'Order',
        body: `<main class="dk-page" id="holder"><h1>Order</h1>${drawn('short', 'quantity', LONG_ERROR)}</main>`,
    });
    await doubled(page, browserName);
    const field = await box(page.locator('.dk-field:has(> #quantity)'), 'the field');
    const error = await box(page.locator('#quantity-error'), 'the error');
    expect(Math.round(field.width)).toBe(Math.round(await lengthOf(page, '8rem')));
    expect(field.width).toBeLessThanOrEqual(await columnOf(page));
    // The error wraps inside the field's measure.
    expect(error.x).toBeGreaterThanOrEqual(field.x - 0.5);
    expect(error.x + error.width).toBeLessThanOrEqual(field.x + field.width + 0.5);
    // Every part a visitor reads, the error's words out of sight for a screen reader aside, which
    // are clipped on purpose.
    expect(await cutOff(page, '.dk-field, .dk-field-label, .dk-field-error, .dk-input')).toEqual(
        []
    );
    expect(await sideways(page)).toBe(0);
});
