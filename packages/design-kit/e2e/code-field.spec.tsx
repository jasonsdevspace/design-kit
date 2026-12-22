import { readFileSync } from 'node:fs';

import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { codeField } from '../examples/examples.js';
import { TextareaField } from '../src/react.js';
import { pixels, ringByKeyboard, sideways, style, writePage } from './page.js';
import { SPACED } from './spacing.js';
import { doubled } from './text-size.js';

/*
 * A textarea in the form for code, as the reference prints it and as `TextareaField` draws it with
 * `code`, beside a plain textarea and a code block. It writes in the block's face, where a plain
 * textarea keeps the page's. Its text keeps a field's size, never under the 16px at which a phone
 * zooms the page as a field takes focus, at the usual and twice the text size and under a page's
 * smaller root. With its label, hint, error and a long line of code, it fits its column from 320
 * to 1280 wide, at both text sizes and under wider text spacing, and draws a plain textarea's
 * focus ring.
 */

/** The block of HTML the reference prints for the form for code, as a page copies it. */
const BY_HAND = (() => {
    const reference = readFileSync(new URL('../REFERENCE.md', import.meta.url), 'utf8');
    const block = /<!-- example: codeField -->\n\n```html\n([\s\S]*?)\n```/.exec(reference)?.at(1);
    if (block === undefined) throw new Error('the reference prints no block for the form for code');
    return block;
})();

const BESIDE =
    '<div class="dk-field"><label class="dk-field-label" for="plain">Note</label>' +
    '<textarea class="dk-textarea" rows="3" id="plain"></textarea></div>' +
    '<pre class="dk-code" id="block"><code>SELECT 1;</code></pre>';

/** A page of the field given, a plain textarea and a code block, in a content page. */
const open = (page: Page, field: string, { width = 1280, css = '' } = {}) =>
    writePage(page, {
        width,
        title: 'Query',
        css,
        body: `<main class="dk-page"><h1>Query</h1>${field}${BESIDE}</main>`,
    });

const LONG =
    "SELECT sku, held, released_at FROM reservations WHERE sku = 'A-100' -- the held stock\n" +
    'ORDER BY released_at DESC;';

for (const [how, field] of [
    ['by hand', BY_HAND],
    ['by React', renderToStaticMarkup(codeField)],
] as const) {
    test(`writes a textarea for code drawn ${how} in the face a code block uses`, async ({
        page,
    }) => {
        await open(page, field);
        const face = async (selector: string) =>
            (await style(page.locator(selector), 'font-family'))['font-family'];
        expect(await face('#query')).toBe(await face('#block'));
        expect(await face('#query')).not.toBe(await face('#plain'));
    });
}

for (const [at, css] of [
    ['the usual text size', ''],
    ['twice the text size', ''],
    ['a page root of 87.5%', 'html { font-size: 87.5%; }'],
] as const) {
    test(`keeps a textarea for code at a field's size, never under 16px, at ${at}`, async ({
        page,
        browserName,
    }) => {
        await open(page, renderToStaticMarkup(codeField), { css });
        if (at === 'twice the text size') await doubled(page, browserName);
        const size = async (selector: string) =>
            pixels((await style(page.locator(selector), 'font-size'))['font-size']);
        expect(await size('#query')).toBeGreaterThanOrEqual(16);
        expect(await size('#query')).toBe(await size('#plain'));
    });
}

/** Each part of the field for code drawn outside the field, or the field outside the column. */
const outside = (page: Page): Promise<string[]> =>
    page.evaluate(() => {
        const field = document.querySelector('#query')?.closest('.dk-field');
        const column = document.querySelector('main');
        if (!field || !column) throw new Error('expected the field for code in a column');
        const frame = field.getBoundingClientRect();
        const within = (inner: DOMRect, outer: DOMRect) =>
            inner.left >= outer.left - 0.5 &&
            inner.right <= outer.right + 0.5 &&
            inner.top >= outer.top - 0.5 &&
            inner.bottom <= outer.bottom + 0.5;
        const parts = [...field.children]
            .filter((part) => !within(part.getBoundingClientRect(), frame))
            .map((part) => part.className || part.localName);
        const columnBox = column.getBoundingClientRect();
        const wider = frame.left < columnBox.left - 0.5 || frame.right > columnBox.right + 0.5;
        return wider ? [...parts, 'the field'] : parts;
    });

const FULL = renderToStaticMarkup(
    <TextareaField
        id="query"
        label="Query"
        hint="One SQL statement, run against a copy of the demo"
        error="End the statement with a semicolon"
        rows={4}
        code
        defaultValue={LONG}
    />
);

for (const [width, scale, spaced] of [
    [320, 1, false],
    [320, 2, false],
    [390, 1, false],
    [390, 2, false],
    [1280, 1, false],
    [1280, 2, false],
    [320, 1, true],
    [390, 1, true],
] as const) {
    test(`fits a textarea for code with its label, hint and error at ${String(width)} wide and ${String(scale)}x the text size${spaced ? ' under wider text spacing' : ''}`, async ({
        page,
        browserName,
    }) => {
        await open(page, FULL, { width, css: spaced ? SPACED : '' });
        if (scale === 2) await doubled(page, browserName);
        expect(await outside(page)).toEqual([]);
        expect(await sideways(page)).toBe(0);
    });
}

test("draws a plain textarea's focus ring on a textarea for code", async ({
    page,
    browserName,
}) => {
    await open(page, FULL);
    const ring = async (selector: string) => {
        await ringByKeyboard(page.locator(selector), browserName);
        return style(
            page.locator(selector),
            'outline-style',
            'outline-width',
            'outline-color',
            'outline-offset'
        );
    };
    const plain = await ring('#plain');
    expect(plain['outline-style']).not.toBe('none');
    expect(await ring('#query')).toEqual(plain);
});
