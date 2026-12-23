import { expect, type Page, test } from '@playwright/test';
import { Fragment, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { Button, InputField, SelectField, ValueField } from '../src/react.js';
import { box, capture, forceColors, lengthOf, sideways, writePage } from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { doubled } from './text-size.js';

/*
 * A field's named measure, as React's `measure` draws it and as a page writes the class by hand: a
 * short field no wider than 8rem in a content page, a band and a stack, a full one the width of
 * the column, each field in a row of fields narrowed by it, a field's own class winning over the
 * class on what holds it, and a short field with a long error at 320 wide and twice the text size
 * keeping its error inside it, every word whole, and the page never scrolling sideways. A short
 * field with a button keeps the button beside its short control wherever both fit, under it at 320
 * wide and twice the text size, while a length a page sets still holds the whole field. In a row
 * of fields a field with a button keeps it beside its control too, on a line of its own where the
 * row is too narrow, each control level with the others but for a select too wide for its button. A
 * date, a month and a time show their whole value there, and no change to a button's words, and no
 * hint or error shown, moves the field beside it sideways. The button keeps its place where a page
 * or a widget sets the steps again.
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
const ordered = (id: string, short = true, words = 'Place an order'): string =>
    renderToStaticMarkup(
        <InputField
            id={id}
            label="Quantity"
            measure={short ? 'short' : undefined}
            inputMode="numeric"
            action={<Button type="submit">{words}</Button>}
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

/** How far apart two places may be drawn and still be one, a pixel for each engine's rounding. */
const SAME = 1;

/**
 * A row of fields as a page writes it, a plain field for a name and a short one with a button of
 * the words given, with the class on the short field or on what holds the row, and so on the name
 * too.
 */
const ROWS: Readonly<
    Record<string, { readonly row: (words: string) => string; readonly nameShort: boolean }>
> = {
    'the class on the field': {
        row: (words) =>
            `<div class="dk-fields" id="row">${renderToStaticMarkup(<InputField id="name" label="Name" />)}${ordered('quantity', true, words)}</div>`,
        nameShort: false,
    },
    'the class on what holds the row': {
        row: (words) =>
            `<div class="dk-field-short"><div class="dk-fields" id="row">${renderToStaticMarkup(<InputField id="name" label="Name" />)}${ordered('quantity', false, words)}</div></div>`,
        nameShort: true,
    },
};

for (const [where, { row, nameShort }] of Object.entries(ROWS))
    for (const width of [390, 1280])
        test(`keeps a short field's button beside its 8rem control in a row of fields, by ${where}, at ${String(width)} wide`, async ({
            page,
        }) => {
            // Words that take one line in any font, and words that take more.
            for (const [words, wraps] of [
                ['Order', false],
                ['Check what the store near me has in stock today', true],
            ] as const) {
                await writePage(page, {
                    width,
                    title: 'Order',
                    body: `<main class="dk-page">${row(words)}</main>`,
                });
                const short = await lengthOf(page, '8rem');
                const [name, field] = await rowOf(page);
                if (!name || !field?.button) throw new Error('expected a name and a button');
                expect(sharesLine(field), `${words}, beside the control`).toBe(true);
                expect(field.button.left, words).toBeGreaterThanOrEqual(field.control.right);
                expect(
                    Math.abs(field.button.bottom - field.control.bottom),
                    `${words}, the button's foot level with the control's`
                ).toBeLessThanOrEqual(SAME);
                expect(field.button.height > field.control.height + SAME, words).toBe(wraps);
                expect(Math.abs(field.control.width - short), words).toBeLessThanOrEqual(SAME);
                level([name, field], words);
                const oneLine = Math.abs(field.bottom - name.bottom) <= SAME;
                expect(oneLine, `${words}, on the name's line`).toBe(width === 1280);
                // The name shares the line equally, or holds to 8rem where the class on what
                // holds the row reaches it too.
                if (oneLine)
                    expect(
                        Math.abs(name.width - (nameShort ? short : field.width)),
                        words
                    ).toBeLessThanOrEqual(SAME);
                expect(await sideways(page), words).toBe(0);
            }
        });

/** A field that holds a button beside the control its name gives, the first control's id `held`. */
const CONTROLS: Readonly<Record<string, (action: ReactElement) => ReactElement>> = {
    'an input': (action) => <InputField id="held" label="Quantity" action={action} />,
    'a short input': (action) => (
        <InputField id="held" label="Quantity" measure="short" action={action} />
    ),
    'a full input': (action) => (
        <InputField id="held" label="Quantity" measure="full" action={action} />
    ),
    'a value': (action) => (
        <ValueField id="held" label="Dealer" defaultValue="Ana" action={action} />
    ),
    'a select': (action) => (
        <SelectField id="held" label="Pick up" action={action}>
            <option>Today</option>
        </SelectField>
    ),
    'a short select': (action) => (
        <SelectField id="held" label="Pick up" measure="short" action={action}>
            <option>Today</option>
        </SelectField>
    ),
    'a date': (action) => <InputField id="held" label="Pick up on" type="date" action={action} />,
    'a short date': (action) => (
        <InputField id="held" label="Pick up on" type="date" measure="short" action={action} />
    ),
};

/** A label of one word, one that wraps in a narrow button, and one word wider than the button. */
const LABELS = {
    short: 'Search',
    usual: 'Place an order',
    wrapped: 'Check what the store near me has in stock today',
    'one long word': 'Zahlungspflichtigbestellen',
} as const;

const button = (words: string): ReactElement => <Button type="submit">{words}</Button>;

/** A value of each kind as wide as any its engine draws, 2 figures in each part. */
const WIDEST = {
    date: '2028-12-28',
    // September, the longest name in English.
    month: '2028-09',
    week: '2028-W48',
    time: '22:58',
    'datetime-local': '2028-12-28T22:58',
} as const;

/** A row of a plain field for a name and the fields given, the row's id `row`. */
const inRow = (...fields: ReactElement[]): string =>
    `<main class="dk-page" id="holder"><h1>Order</h1>${renderToStaticMarkup(
        <div className="dk-fields" id="row">
            <InputField id="name" label="Name" />
            {fields.map((field, at) => (
                <Fragment key={at}>{field}</Fragment>
            ))}
        </div>
    )}</main>`;

/**
 * How each field in the row is drawn, its control and its button beside it, and what runs out of
 * it.
 */
const rowOf = (page: Page) =>
    page.locator('#row').evaluate((row) =>
        [...row.children].map((field) => {
            const drawn = (part: Element | null) => {
                if (!part) return undefined;
                const { left, right, top, bottom, width, height } = part.getBoundingClientRect();
                return { left, right, top, bottom, width, height };
            };
            const whole = field.getBoundingClientRect();
            const control = drawn(
                field.querySelector('.dk-stepper, .dk-input, .dk-select, .dk-value')
            );
            if (!control) throw new Error('expected a control in each field');
            return {
                left: whole.left,
                right: whole.right,
                width: whole.width,
                bottom: whole.bottom,
                control,
                button: drawn(field.querySelector('.dk-field-action > .dk-button')),
                out: [...field.querySelectorAll('*:not(.dk-visually-hidden, option)')]
                    .filter((part) => {
                        const { left, right } = part.getBoundingClientRect();
                        return left < whole.left - 0.5 || right > whole.right + 0.5;
                    })
                    .map((part) => part.className || part.localName),
            };
        })
    );

type Drawn = Awaited<ReturnType<typeof rowOf>>[number];

/** Whether a field's button shares a line with its control. */
const sharesLine = ({ control, button: its }: Drawn): boolean =>
    its !== undefined && its.top < control.bottom - SAME && control.top < its.bottom - SAME;

/** Fails unless the controls whose fields end on one line stand level with each other. */
const level = (fields: readonly Drawn[], what: string): void => {
    for (const one of fields)
        for (const other of fields)
            if (Math.abs(one.bottom - other.bottom) <= SAME)
                expect(
                    Math.abs(one.control.bottom - other.control.bottom),
                    `${what}, the controls level`
                ).toBeLessThanOrEqual(SAME);
};

for (const width of [390, 1280])
    test(`keeps a button beside every kind of control in a row of fields, each control level with the others, at ${String(width)} wide`, async ({
        page,
    }) => {
        let short = 0;
        for (const [kind, field] of Object.entries(CONTROLS))
            for (const [length, words] of Object.entries(LABELS)) {
                const what = `${kind} with a ${length} label`;
                await writePage(page, { width, title: 'Order', body: inRow(field(button(words))) });
                short ||= await lengthOf(page, '8rem');
                const fields = await rowOf(page);
                expect(fields.filter(sharesLine), `${what}, the button beside`).toHaveLength(1);
                level(fields, what);
                if (kind.startsWith('a short'))
                    expect(fields[1]?.control.width, what).toBeLessThanOrEqual(short + SAME);
                // On a wide screen both share the line, and on a phone each has its own.
                const [name, held] = fields;
                const oneLine = Math.abs((name?.bottom ?? 0) - (held?.bottom ?? 0)) <= SAME;
                expect(oneLine, `${what}, on one line`).toBe(width === 1280);
            }
    });

/** A widget that writes its steps and its text in em, to keep its size on a page's small root. */
const WIDGET = `:root { font-size: 10px; }
    .dk-widget {
        font-size: 16px;
        --dk-text-body: 1em; --dk-text-small: 0.9em;
        --dk-button-block: 0.375em; --dk-field-height: 2.25em;
        --dk-space-1: 0.25em; --dk-space-2: 0.5em; --dk-space-3: 0.75em; --dk-space-4: 1em;
        --dk-space-5: 1.5em; --dk-space-6: 2em; --dk-space-7: 3em; --dk-space-8: 4em;
    }`;

/** Each way design-kit's steps are set again, the class its container wears and its own sheet. */
const OWN_STEPS: Readonly<Record<string, { readonly wears: string; readonly css: string }>> = {
    'a widget on a page with a 10px root': { wears: 'dk-page dk-widget', css: WIDGET },
    'a page whose longest step is 5rem': {
        wears: 'dk-page',
        css: ':root { --dk-space-8: 5rem; }',
    },
};

for (const [where, { wears, css }] of Object.entries(OWN_STEPS))
    for (const width of [390, 1280])
        test(`keeps a button beside its control in a row of fields, the controls level, in ${where}, at ${String(width)} wide`, async ({
            page,
        }) => {
            for (const words of [LABELS.usual, LABELS.wrapped]) {
                await writePage(page, {
                    width,
                    title: 'Order',
                    body: inRow(CONTROLS['an input']?.(button(words)) ?? <></>).replace(
                        'class="dk-page"',
                        `class="${wears}"`
                    ),
                    css,
                });
                const fields = await rowOf(page);
                expect(fields.filter(sharesLine), words).toHaveLength(1);
                level(fields, words);
            }
        });

test('keeps a select as wide as its widest option in a row of fields, its button under it where both do not fit', async ({
    page,
}) => {
    const field = (option: string) => (
        <SelectField id="held" label="Pick up" action={button(LABELS.usual)}>
            <option>{option}</option>
        </SelectField>
    );
    for (const [option, fits] of [
        ['Today', true],
        ['By the weekend after', false],
    ] as const) {
        await writePage(page, { width: 1280, title: 'Order', body: inRow(field(option)) });
        const [name, held] = await rowOf(page);
        if (!name || !held) throw new Error('expected two fields');
        const needs = await page.locator('#held').evaluate((select) => {
            if (!(select instanceof HTMLElement)) throw new Error('expected a select');
            select.style.cssText = 'position: absolute; width: max-content; max-width: none';
            return select.getBoundingClientRect().width;
        });
        expect(needs, 'the option narrower than its field').toBeLessThan(held.width);
        expect(held.control.width, option).toBeGreaterThanOrEqual(needs - 0.5);
        expect(sharesLine(held), option).toBe(fits);
        expect(Math.abs(name.width - held.width)).toBeLessThanOrEqual(SAME);
    }
});

test("shares a wide row's line equally between a plain field and one with a button, and between 2 with buttons", async ({
    page,
}) => {
    const search = (id: string) => (
        <InputField id={id} label="Product" action={button(LABELS.short)} />
    );
    await writePage(page, { width: 1280, title: 'Order', body: inRow(search('product')) });
    const pair = await rowOf(page);
    await writePage(page, {
        width: 1280,
        title: 'Order',
        body: inRow(search('product'), search('maker')).replace(
            /<div class="dk-field"><label[^>]*>Name.*?<\/div>/,
            ''
        ),
    });
    const both = await rowOf(page);
    for (const fields of [pair, both]) {
        const [first, second] = fields;
        if (!first || !second || fields.length !== 2) throw new Error('expected two fields');
        expect(Math.abs(first.width - second.width)).toBeLessThanOrEqual(SAME);
        expect(Math.abs(first.bottom - second.bottom), 'on one line').toBeLessThanOrEqual(SAME);
        expect(sharesLine(second)).toBe(true);
    }
    // The button is as wide as its words, and leaves the rest of the field to the control.
    const words = await page
        .locator('#row .dk-button')
        .first()
        .evaluate((its: HTMLElement) => {
            its.style.cssText = 'position: absolute; width: max-content';
            return its.getBoundingClientRect().width;
        });
    for (const fields of [pair, both])
        expect(Math.abs((fields.at(-1)?.button?.width ?? 0) - words)).toBeLessThanOrEqual(SAME);
});

test('asks no least width of a row for a field with no button, a short one keeping to 8rem', async ({
    page,
}) => {
    await writePage(page, {
        width: 1280,
        title: 'Order',
        body: inRow(<InputField id="held" label="Quantity" measure="short" />),
    });
    const [name, held] = await rowOf(page);
    if (!name || !held) throw new Error('expected two fields');
    const row = await box(page.locator('#row'), 'the row');
    const gap = await lengthOf(page, 'var(--dk-space-4)');
    expect(Math.abs(held.width - (await lengthOf(page, '8rem')))).toBeLessThanOrEqual(SAME);
    // The name takes the rest of the line.
    expect(Math.abs(name.width + gap + held.width - row.width)).toBeLessThanOrEqual(SAME);
});

/** A field for the kind of date or time given, its value one of the widest its engine draws. */
const dated = (type: keyof typeof WIDEST, action: ReactElement, measure?: 'short') => (
    <InputField
        id="held"
        label="Pick up"
        type={type}
        defaultValue={WIDEST[type]}
        measure={measure}
        action={action}
    />
);

/**
 * How many pixels of its value the control draws otherwise than a control wide enough for any
 * value does, up to where the value ends there. The browser gives no other sign of a cut: a dated
 * field scrolls nothing, and its `max-content` is wider in Chromium than its value needs.
 */
const cutFrom = async (page: Page): Promise<number> => {
    const control = page.locator('#held');
    const drawn = (await capture(control)).toString('base64');
    const before = await control.getAttribute('style');
    await control.evaluate((its) => {
        // Over the button, with the room it takes in the line unchanged, so it stays where it was.
        const { width } = its.getBoundingClientRect();
        its.style.cssText = `flex: none; width: 30rem; max-width: none; position: relative; z-index: 1; margin-inline-end: calc(${String(width)}px - 30rem)`;
    });
    const wide = (await capture(control)).toString('base64');
    await control.evaluate((its, style) => {
        its.setAttribute('style', style ?? '');
    }, before);
    return page.evaluate(
        async ([narrow = '', whole = '']) => {
            const read = async (data: string) => {
                const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
                const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
                const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
                if (!context) throw new Error('expected a canvas to read the picture through');
                context.drawImage(image, 0, 0);
                const { data: its } = context.getImageData(0, 0, image.width, image.height);
                const at = (x: number, y: number) => its[4 * (y * image.width + x)] ?? 0;
                return { at, width: image.width, height: image.height };
            };
            const [cut, all] = [await read(narrow), await read(whole)];
            // Three quarters along the wide control its ground is bare, past the value and short
            // of the icon at the far end.
            const bare = Math.round(all.width * 0.75);
            const inked = (x: number, y: number) => Math.abs(all.at(x, y) - all.at(bare, y)) > 24;
            // Inside the control's edge and its corners.
            const rows = Array.from({ length: all.height - 12 }, (_, y) => y + 6);
            let end = 0;
            for (let x = 4; x < bare; x += 1) if (rows.some((y) => inked(x, y))) end = x;
            if (end === 0) throw new Error('expected a value to be drawn');
            let differ = 0;
            for (let x = 4; x <= end; x += 1)
                for (const y of rows)
                    if (x >= cut.width || Math.abs(cut.at(x, y) - all.at(x, y)) > 24) differ += 1;
            return differ;
        },
        [drawn, wide]
    );
};

/**
 * A font whose letters are as wide on every machine, since Linux draws Arial in one made to its
 * widths, and the font a machine that runs the tests has of its own may be wider than any a
 * visitor's phone or computer has.
 */
const ONE_WIDTH = ':root { --dk-font-sans: Arial, sans-serif; }';

test('draws the whole value of a date, a month and a time beside a button in a row of fields', async ({
    page,
}) => {
    for (const type of ['date', 'month', 'week', 'time', 'datetime-local'] as const) {
        // A label too long for its line takes all the room it is given, and so leaves the control
        // no more than the length it starts from.
        await writePage(page, {
            width: 1280,
            title: 'Order',
            body: inRow(dated(type, button(`${LABELS.wrapped} and all of tomorrow`))),
            css: ONE_WIDTH,
        });
        const fields = await rowOf(page);
        expect(fields.filter(sharesLine), `${type}, the button beside`).toHaveLength(1);
        level(fields, type);
        expect(fields[1]?.button?.height, 'the label on more than one line').toBeGreaterThan(
            (fields[1]?.control.height ?? Infinity) + SAME
        );
        expect(await cutFrom(page), `${type}, what is cut of its value`).toBe(0);
        // The reading finds a cut where there is one.
        await page.locator('#held').evaluate((control) => {
            control.style.cssText = 'flex: none; width: 5rem';
        });
        expect(await cutFrom(page), `${type}, in 5rem`).toBeGreaterThan(0);
    }
});

/** The row given, its short field's measure set by the page. */
const measured = (row: string, measure: string): string =>
    row.replace(
        'class="dk-field dk-field-short"',
        `class="dk-field dk-field-short" style="--dk-field-measure: ${measure}"`
    );

for (const measure of ['8rem', '10rem', '12rem', 'none'])
    test(`keeps the button of a short date beside it in a row of fields, its measure ${measure}`, async ({
        page,
    }) => {
        for (const width of [390, 1280]) {
            await writePage(page, {
                width,
                title: 'Order',
                body: measured(inRow(dated('date', button(LABELS.wrapped), 'short')), measure),
            });
            const fields = await rowOf(page);
            const what = `at ${String(width)} wide`;
            expect(fields.filter(sharesLine), what).toHaveLength(1);
            level(fields, what);
            const cap = measure === 'none' ? Infinity : await lengthOf(page, measure);
            expect(fields[1]?.control.width, what).toBeLessThanOrEqual(cap + SAME);
        }
    });

test("starts a short select in a row of fields from its field's measure, and never cuts its option", async ({
    page,
}) => {
    for (const option of ['S', 'By the weekend after'])
        for (const measure of ['6rem', '8rem', '10rem', 'none']) {
            const field = (
                <SelectField id="held" label="Size" measure="short" action={button(LABELS.short)}>
                    <option>{option}</option>
                </SelectField>
            );
            await writePage(page, {
                width: 1280,
                title: 'Order',
                body: measured(inRow(field), measure),
            });
            const [, held] = await rowOf(page);
            if (!held) throw new Error('expected a field for the size');
            const what = `${option}, ${measure}`;
            const needs = await page.locator('#held').evaluate((select) => {
                select.style.cssText = 'position: absolute; width: max-content; max-width: none';
                return select.getBoundingClientRect().width;
            });
            const asked = measure === 'none' ? 0 : await lengthOf(page, measure);
            expect(needs, 'the option narrower than its field').toBeLessThan(held.width);
            expect(Math.abs(held.control.width - Math.max(needs, asked)), what).toBeLessThanOrEqual(
                SAME
            );
            expect(held.out, what).toEqual([]);
            if (option === 'S') expect(sharesLine(held), what).toBe(true);
        }
});

test('moves no neighbor in a row of fields as the words of a button change or a hint or an error shows', async ({
    page,
}) => {
    for (const kind of ['an input', 'a short input'] as const) {
        const field = CONTROLS[kind];
        if (!field) throw new Error(`expected ${kind}`);
        await writePage(page, {
            width: 1280,
            title: 'Order',
            body: inRow(field(button(LABELS.short))),
        });
        const places = async () => {
            const [name, held] = await rowOf(page);
            if (!name || !held?.button) throw new Error('expected a name and a button');
            return {
                name: { left: name.left, width: name.width },
                field: { left: held.left, width: held.width },
                oneLine: Math.abs(name.bottom - held.bottom) <= SAME,
                button: { top: held.button.top, height: held.button.height },
            };
        };
        const before = await places();
        expect(before.oneLine).toBe(true);
        await page.locator('#row .dk-button-label').evaluate((words, longer) => {
            words.textContent = longer;
        }, LABELS.wrapped);
        const changed = await places();
        expect(changed.button.height, 'the words on more lines').toBeGreaterThan(
            before.button.height + SAME
        );
        expect(Math.abs(changed.button.top - before.button.top)).toBeLessThanOrEqual(SAME);
        const { button: _before, ...stays } = before;
        expect(changed).toMatchObject(stays);
        level(await rowOf(page), kind);
        for (const id of ['held', 'name'])
            for (const part of ['hint', 'error']) {
                await page.locator(`.dk-field:has(#${id}) > .dk-field-label`).evaluate(
                    (label, { part: its, words }) => {
                        const added = document.createElement('p');
                        added.className = `dk-field-${its}`;
                        added.textContent = words;
                        // An error stands under a hint.
                        (label.parentElement?.querySelector('.dk-field-hint') ?? label).after(
                            added
                        );
                    },
                    { part, words: LONG_ERROR }
                );
                const what = `${kind}, the ${part} on ${id}`;
                expect(await places(), what).toMatchObject(stays);
                level(await rowOf(page), what);
            }
    }
});

/**
 * Fails unless every part of the row stays in its field, each control and button at a field's height
 * or more, and the page never scrolls sideways.
 */
const fitsRow = async (page: Page, what: string): Promise<void> => {
    const least = await lengthOf(page, 'var(--dk-field-height)');
    for (const { out, control, button: its } of await rowOf(page)) {
        expect(out, what).toEqual([]);
        expect(control.height, `${what}, the control`).toBeGreaterThanOrEqual(least - 0.5);
        if (its) expect(its.height, `${what}, the button`).toBeGreaterThanOrEqual(least - 0.5);
    }
    expect(await cutOff(page, '#row :is(.dk-field, .dk-field-label, .dk-button)'), what).toEqual(
        []
    );
    expect(await sideways(page), what).toBe(0);
};

/** Every kind of control, with a date with a time, whose button moves under it on a phone. */
const EVERY_CONTROL: typeof CONTROLS = {
    ...CONTROLS,
    'a date with a time': (action) => dated('datetime-local', action),
};

/** Each way a visitor or a page draws the row that leaves its parts the least room. */
const TIGHT: Readonly<
    Record<string, { readonly width: number; readonly css?: string; readonly dir?: 'rtl' }>
> = {
    'at 1280 wide': { width: 1280 },
    'at 320 wide': { width: 320 },
    'right to left': { width: 1280, dir: 'rtl' },
    'under WCAG text spacing': { width: 1280, css: SPACED },
    'under WCAG text spacing at 320 wide': { width: 320, css: SPACED },
};

for (const [where, { width, css, dir }] of Object.entries(TIGHT))
    test(`keeps every control and button of a row of fields inside its field and as tall as a field, ${where}`, async ({
        page,
    }) => {
        for (const [kind, field] of Object.entries(EVERY_CONTROL))
            for (const [length, words] of Object.entries(LABELS)) {
                const body = inRow(field(button(words)));
                await writePage(page, {
                    width,
                    title: 'Order',
                    body: dir ? body.replace('<main', `<main dir="${dir}"`) : body,
                    ...(css && { css }),
                });
                await fitsRow(page, `${kind} with a ${length} label`);
            }
    });

test('keeps every control and button of a row of fields inside its field at 320 wide and twice the text size, the measure none too', async ({
    page,
    browserName,
}) => {
    for (const style of ['', ' style="--dk-field-measure: none"'])
        for (const [kind, field] of Object.entries(EVERY_CONTROL)) {
            await writePage(page, {
                width: 320,
                title: 'Order',
                body: inRow(
                    field(button(LABELS.wrapped)),
                    <InputField id="code" label="Code" action={button(LABELS['one long word'])} />
                ).replaceAll('<div class="dk-field', `<div${style} class="dk-field`),
            });
            await doubled(page, browserName);
            await fitsRow(page, `${kind}${style}`);
        }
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
    'a page setting none on a short field in a row of fields': `<div class="dk-fields">${sorted('pick').replace('class="dk-field"', 'class="dk-field dk-field-short" style="--dk-field-measure: none"')}</div>`,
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
