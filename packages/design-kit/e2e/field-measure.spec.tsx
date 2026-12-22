import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { Button, InputField, SelectField } from '../src/react.js';
import { box, forceColors, lengthOf, sideways, writePage } from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { doubled } from './text-size.js';

/*
 * A field's named measure, as React's `measure` draws it and as a page writes the class by hand: a
 * short field no wider than 8rem in a content page, a band and a stack, a full one the width of
 * the column, each field in a row of fields narrowed by it, a field's own class winning over the
 * class on what holds it, and a short field with a long error at 320 wide and twice the text size
 * keeping its error inside it, every word whole, and the page never scrolling sideways. A short
 * field with a button keeps the button beside its short control wherever both fit, under it at 320
 * wide and twice the text size, while a length a page sets still holds the whole field.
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

/** A quantity field, short unless asked otherwise, with the button that places the order beside it, as React draws it. */
const ordered = (id: string, short = true): string =>
    renderToStaticMarkup(
        <InputField
            id={id}
            label="Quantity"
            measure={short ? 'short' : undefined}
            inputMode="numeric"
            action={<Button type="submit">Place an order</Button>}
        />
    );

/** Where the control and its button are drawn, in the field around the control given. */
const controlAndButton = async (page: Page, id: string) => ({
    control: await box(page.locator(`#${id}`), 'the control'),
    button: await box(
        page.locator(`.dk-field:has(#${id}) .dk-field-action > .dk-button`),
        'the button'
    ),
});

/** Fails unless the button stands beside the control on its line, level with it, on the side given. */
const beside = async (page: Page, id: string, dir: 'ltr' | 'rtl' = 'ltr'): Promise<void> => {
    const { control, button } = await controlAndButton(page, id);
    expect(Math.round(button.y), 'the button level with the control').toBe(Math.round(control.y));
    expect(Math.round(button.height), 'the button as tall as the control').toBe(
        Math.round(control.height)
    );
    if (dir === 'ltr') expect(button.x).toBeGreaterThanOrEqual(control.x + control.width);
    else expect(button.x + button.width).toBeLessThanOrEqual(control.x);
};

for (const [where, hold] of Object.entries(CONTAINERS))
    for (const width of [390, 1280])
        test(`keeps a short field's button beside its 8rem control at ${String(width)} wide, in ${where}`, async ({
            page,
        }) => {
            await writePage(page, { width, title: 'Order', body: hold(ordered('quantity')) });
            await beside(page, 'quantity');
            const { control } = await controlAndButton(page, 'quantity');
            expect(Math.round(control.width)).toBe(Math.round(await lengthOf(page, '8rem')));
            expect(await sideways(page)).toBe(0);
        });

/**
 * A row of fields as a page writes it, a plain field for a name and a short one with a button,
 * with the class on the short field or on what holds the row, and so on the name too.
 */
const ROWS: Readonly<Record<string, { readonly row: string; readonly nameShort: boolean }>> = {
    'the class on the field': {
        row: `<div class="dk-fields" id="row">${renderToStaticMarkup(<InputField id="name" label="Name" />)}${ordered('quantity')}</div>`,
        nameShort: false,
    },
    'the class on what holds the row': {
        row: `<div class="dk-field-short"><div class="dk-fields" id="row">${renderToStaticMarkup(<InputField id="name" label="Name" />)}${ordered('quantity', false)}</div></div>`,
        nameShort: true,
    },
};

for (const [where, { row, nameShort }] of Object.entries(ROWS))
    test(`leaves a short field with a button in a row of fields as it was, and the plain field beside it, by ${where}, at 1280 wide`, async ({
        page,
    }) => {
        await writePage(page, {
            width: 1280,
            title: 'Order',
            body: `<main class="dk-page">${row}</main>`,
        });
        const short = await lengthOf(page, '8rem');
        const gap = await lengthOf(page, 'var(--dk-space-4)');
        const rowBox = await box(page.locator('#row'), 'the row');
        const field = await box(page.locator('.dk-field:has(#quantity)'), 'the short field');
        const name = await box(page.locator('.dk-field:has(> #name)'), 'the plain field');
        // The short field holds to 8rem, its button under its control.
        expect(Math.round(field.width)).toBe(Math.round(short));
        const { control, button } = await controlAndButton(page, 'quantity');
        expect(button.y, 'the button under the control').toBeGreaterThanOrEqual(
            control.y + control.height
        );
        // The name takes the rest of the row's line, or holds to 8rem where the class on what
        // holds the row reaches it too.
        const expected = nameShort ? short : rowBox.width - short - gap;
        expect(Math.abs(name.width - expected)).toBeLessThanOrEqual(1);
    });

/**
 * What opens over a page, written inside a content page, around what it holds. Each is wider than
 * the measure, as a page may make it, so a field that held to the measure there would show.
 */
const OPENED: Readonly<Record<string, (held: string) => string>> = {
    'a dialog': (held) =>
        `<main class="dk-page"><h1>Order</h1><dialog id="opened" style="width: 48rem" aria-label="Order">${held}</dialog></main>`,
    'a popover': (held) =>
        `<main class="dk-page"><h1>Order</h1><div id="opened" popover style="width: 48rem" aria-label="Order">${held}</div></main>`,
};

/**
 * Draws the field given inside what opens, opens it, and reads the field, its control and its
 * button.
 */
const drawnOpened = async (page: Page, hold: (held: string) => string, field: string) => {
    await writePage(page, { width: 1280, title: 'Order', body: hold(field) });
    await page.locator('#opened').evaluate((opened) => {
        if (opened instanceof HTMLDialogElement) opened.showModal();
        else if (opened instanceof HTMLElement) opened.showPopover();
    });
    return {
        field: await box(page.locator('.dk-field:has(#quantity)'), 'the field'),
        ...(await controlAndButton(page, 'quantity')),
    };
};

for (const [where, hold] of Object.entries(OPENED))
    test(`leaves a short field with a button in ${where} inside a content page as it was, at 1280 wide`, async ({
        page,
    }) => {
        // What opens over a page holds no field to a measure, so the short class changes nothing
        // there, and the field draws as one without the class does.
        const plain = await drawnOpened(page, hold, ordered('quantity', false));
        const short = await drawnOpened(page, hold, ordered('quantity'));
        expect(short).toEqual(plain);
        expect(plain.field.width, 'the field wider than the measure').toBeGreaterThan(
            await lengthOf(page, 'var(--dk-measure)')
        );
        expect(short.control.width, 'the control wider than the short measure').toBeGreaterThan(
            await lengthOf(page, '8rem')
        );
        await beside(page, 'quantity');
    });

test("moves a short field's button under its control at 320 wide and twice the text size", async ({
    page,
    browserName,
}) => {
    await writePage(page, {
        width: 320,
        title: 'Order',
        body: `<main class="dk-page" id="holder"><h1>Order</h1>${ordered('quantity')}</main>`,
    });
    await doubled(page, browserName);
    const { control, button } = await controlAndButton(page, 'quantity');
    expect(button.y, 'the button under the control').toBeGreaterThanOrEqual(
        control.y + control.height
    );
    expect(Math.round(control.width)).toBe(Math.round(await lengthOf(page, '8rem')));
    expect(await cutOff(page, '.dk-field, .dk-field-label, .dk-input, .dk-button')).toEqual([]);
    expect(await sideways(page)).toBe(0);
});

test('keeps a length a page sets as the widest of a field with a button', async ({ page }) => {
    await writePage(page, {
        width: 1280,
        title: 'Order',
        body: `<main class="dk-page"><div style="--dk-field-measure: 20rem">${ordered('quantity', false)}</div></main>`,
    });
    expect(await widthOf(page, '.dk-field:has(#quantity)')).toBe(
        Math.round(await lengthOf(page, '20rem'))
    );
    await beside(page, 'quantity');
});

test("keeps a short field's button beside its control under WCAG text spacing, in forced colors and right to left, at 1280 wide", async ({
    page,
}) => {
    const body = `<main class="dk-page" id="holder"><h1>Order</h1>${ordered('quantity')}</main>`;
    await writePage(page, { width: 1280, title: 'Order', body, css: SPACED });
    await beside(page, 'quantity');
    expect(await cutOff(page, '.dk-field, .dk-field-label, .dk-input, .dk-button')).toEqual([]);
    await writePage(page, { width: 1280, title: 'Order', body });
    await forceColors(page);
    await beside(page, 'quantity');
    await forceColors(page, false);
    await writePage(page, {
        width: 1280,
        title: 'Order',
        body: body.replace('<main', '<main dir="rtl"'),
    });
    await beside(page, 'quantity', 'rtl');
});

/** A select with an option too long for a phone, and a button beside it. */
const sorted = (id: string): string =>
    renderToStaticMarkup(
        <SelectField id={id} label="Pick up" action={<Button type="submit">Go</Button>}>
            <option>At the store on Harbor Street, by the second weekend of the month</option>
        </SelectField>
    );

/** Each way a field with a button can take the column's width inside what a short class holds. */
const UNCAPPED: Readonly<Record<string, string>> = {
    'a field with both classes': sorted('pick').replace(
        'class="dk-field"',
        'class="dk-field dk-field-short dk-field-full"'
    ),
    'a full holder inside a short one': `<div class="dk-field-short"><div class="dk-field-full">${sorted('pick')}</div></div>`,
    'a page setting none on a frame inside a short holder': `<div class="dk-field-short">${sorted('pick').replace('class="dk-field"', 'class="dk-field" style="--dk-field-measure: none"')}</div>`,
};

for (const [name, markup] of Object.entries(UNCAPPED))
    test(`keeps a long select with a button inside the column at 320 wide, ${name}`, async ({
        page,
    }) => {
        await writePage(page, {
            width: 320,
            title: 'Order',
            body: `<main class="dk-page" id="holder"><h1>Order</h1>${markup}</main>`,
        });
        const field = await box(page.locator('.dk-field:has(#pick)'), 'the field');
        const select = await box(page.locator('#pick'), 'the select');
        expect(select.x + select.width).toBeLessThanOrEqual(field.x + field.width + 0.5);
        expect(await sideways(page)).toBe(0);
    });
