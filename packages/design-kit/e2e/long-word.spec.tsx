import { expect, type Page, test } from '@playwright/test';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { Callout, CheckboxField, ChoiceField } from '../src/react.js';
import { lengthOf, servePage, sheet, sideways, withoutHas } from './page.js';
import { doubled } from './text-size.js';

/*
 * A word with no place to break, such as a column name from a spreadsheet, in a column of choices,
 * a row of choices, a checkbox field, a choice that does not mark its words and a callout, each at
 * 320 wide and at once and twice the text size, left to right and right to left. The choices are
 * drawn without :has() as well, and the choices and the callout on a page that loads the
 * components without the base sheet. The word breaks inside its piece, so its words stay inside
 * the piece and the box around it, a choice reaches past its field by no more than its highlight's
 * padding, and the page never scrolls sideways. A callout with a short word keeps it whole where
 * content sizes the callout: in a table that scrolls, an inline block, a float, a popover near the
 * screen's edge, a track sized to its content and a row beside a wide picture.
 */

const WORD = 'Warehouse_reference_for_the_supplier_who_sends_this_product_each_season';

/** Each piece, the box its words must keep inside, and the words themselves. */
const PIECES: readonly (readonly [string, ReactElement | string, string, string])[] = [
    [
        'a column of choices',
        <ChoiceField
            id="columns"
            name="columns"
            label="Columns to keep"
            type="checkbox"
            choices={[
                { id: 'long', value: 'long', label: WORD },
                { id: 'name', value: 'name', label: 'Name' },
            ]}
        />,
        '.dk-choice-field',
        '.dk-choice-words',
    ],
    [
        'a row of choices',
        <ChoiceField
            id="columns"
            name="columns"
            label="Columns to keep"
            type="checkbox"
            row
            choices={[
                { id: 'name', value: 'name', label: 'Name' },
                { id: 'long', value: 'long', label: WORD },
                { id: 'price', value: 'price', label: 'Price' },
            ]}
        />,
        '.dk-choice-field',
        '.dk-choice-words',
    ],
    [
        'a checkbox field',
        <CheckboxField id="long" name="long" label={WORD} />,
        '.dk-field',
        '.dk-choice-words',
    ],
    [
        'a callout',
        <Callout title={WORD}>
            <p>{WORD}</p>
        </Callout>,
        '.dk-callout',
        '.dk-callout-title, .dk-callout-body > p',
    ],
    [
        'a choice that does not mark its words',
        `<fieldset class="dk-field dk-choice-field"><legend class="dk-field-label">Columns to keep</legend><div class="dk-choices"><label class="dk-choice"><input type="checkbox" name="columns" value="long"><span>${WORD}</span></label><label class="dk-choice"><input type="checkbox" name="columns" value="name"><span>Name</span></label></div></fieldset>`,
        '.dk-choice-field',
        '.dk-choice > span',
    ],
];

/** The pieces a browser without :has() draws by the rules a choice keeps without it. */
const CHOICES = ['a column of choices', 'a row of choices', 'a checkbox field'];

/** The pieces that promise to draw on a page that loads the kit's components without its base. */
const BARE = [...CHOICES, 'a choice that does not mark its words', 'a callout'];

/** The page around a piece, its sheets given whole where the kit's three are not wanted. */
const draw = async (
    page: Page,
    piece: ReactElement | string,
    {
        dir,
        width = 320,
        around = (markup: string) => markup,
        sheets,
    }: {
        readonly dir: 'ltr' | 'rtl';
        readonly width?: number;
        readonly around?: (markup: string) => string;
        readonly sheets?: string;
    }
): Promise<void> => {
    await page.setViewportSize({ width, height: 900 });
    const markup = typeof piece === 'string' ? piece : renderToStaticMarkup(piece);
    const body = `<main class="dk-page"><h1>Columns</h1><form>${around(markup)}</form></main>`;
    // A phone lays the page out at its own width only where the page asks it to.
    const head = '<meta name="viewport" content="width=device-width">';
    if (sheets === undefined) {
        await servePage(page, { title: 'Columns', dir, head, body });
        return;
    }
    await page.setContent(
        `<!doctype html><html lang="en" dir="${dir}"><head>${head}<title>Columns</title>` +
            `<style>${sheets}</style></head><body>${body}</body></html>`
    );
};

/**
 * How far past the box the selector names each of its words and its choices are drawn, at its
 * start and its end, by the drawn text of the words and the border box of a choice.
 */
const pastBox = (page: Page, holder: string, words: string) =>
    page.evaluate(
        ({ holder, words }) => {
            const outer = document.querySelector(holder)?.getBoundingClientRect();
            if (!outer) throw new Error(`expected ${holder}`);
            const elements = [...document.querySelectorAll(words)];
            if (elements.length === 0) throw new Error(`expected words by ${words}`);
            const texts = elements.map((element) => {
                const range = document.createRange();
                range.selectNodeContents(element);
                return range.getBoundingClientRect();
            });
            // The words past the element that holds them, such as a button's own edges.
            const own = Math.max(
                0,
                ...elements.map((element, at) => {
                    const box = element.getBoundingClientRect();
                    const text = texts[at] ?? box;
                    return Math.max(box.left - text.left, text.right - box.right);
                })
            );
            const choices = [...document.querySelectorAll('.dk-choice')].map((choice) =>
                choice.getBoundingClientRect()
            );
            const past = (rects: readonly DOMRect[]) =>
                Math.max(
                    0,
                    ...rects.map((rect) =>
                        Math.max(outer.left - rect.left, rect.right - outer.right)
                    )
                );
            return { words: past(texts), own, choices: past(choices) };
        },
        { holder, words }
    );

/** Each piece's words inside it and its box, its choices inside their field, and no scroll. */
const inside = async (page: Page, holder: string, words: string): Promise<void> => {
    const step = await lengthOf(page, 'var(--dk-space-2)');
    const past = await pastBox(page, holder, words);
    expect(past.words, `the words past ${holder}`).toBeLessThanOrEqual(0.5);
    expect(past.own, `the words past their own ${words}`).toBeLessThanOrEqual(0.5);
    // A choice's highlight reaches past its field by the choice's own padding on purpose.
    expect(past.choices, `a choice past ${holder}`).toBeLessThanOrEqual(step + 0.5);
    expect(await sideways(page)).toBe(0);
};

for (const dir of ['ltr', 'rtl'] as const) {
    const way = dir === 'ltr' ? 'left to right' : 'right to left';
    for (const [name, piece, holder, words] of PIECES) {
        for (const scale of [1, 2] as const) {
            test(`breaks a long word inside ${name} at 320 wide and ${scale === 1 ? 'the usual' : 'twice the'} text size, ${way}, with nothing pushed sideways`, async ({
                page,
                browserName,
            }) => {
                await draw(page, piece, { dir });
                if (scale === 2) await doubled(page, browserName);
                await inside(page, holder, words);
            });
        }

        if (CHOICES.includes(name))
            test(`breaks a long word inside ${name} at 320 wide without :has(), ${way}, with nothing pushed sideways`, async ({
                page,
            }) => {
                await draw(page, piece, { dir });
                await withoutHas(page);
                await inside(page, holder, words);
            });

        if (BARE.includes(name))
            test(`breaks a long word inside ${name} at 320 wide on a page that loads the kit's components without its base, ${way}, with nothing pushed sideways`, async ({
                page,
            }) => {
                await draw(page, piece, {
                    dir,
                    sheets: `${sheet('tokens.css')}${sheet('components.css')}`,
                });
                await inside(page, holder, words);
            });
    }
}

/**
 * A callout with a short word, which a frame or a row that sizes itself by its content keeps whole.
 * A choice is left out, as a field asks no least width of what it holds.
 */
const SHORT = renderToStaticMarkup(
    <Callout title="Unavailable">
        <p>Unavailable</p>
    </Callout>
);

/** Each frame or row that takes its size from what it holds, around the callout. */
const SIZED: readonly (readonly [string, number, (piece: string) => string])[] = [
    [
        'a table that scrolls',
        320,
        (piece) =>
            `<div class="dk-table-scroll" role="region" aria-label="Stock" tabindex="0"><table class="dk-table"><thead><tr><th scope="col">Item</th><th scope="col">Actions</th></tr></thead><tbody><tr><td>A shelf of boxed sets that the shop keeps in the back room until a player asks for one by name</td><td>${piece}</td></tr></tbody></table></div>`,
    ],
    [
        'an inline block',
        320,
        (piece) =>
            `<div style="width: 1px"><div style="display: inline-block">${piece}</div></div>`,
    ],
    [
        'a float',
        320,
        (piece) => `<div style="width: 1px"><div style="float: inline-start">${piece}</div></div>`,
    ],
    [
        'a popover near the screen edge',
        320,
        (piece) =>
            `<div popover="manual" style="margin: 0; inset: 0 auto auto 290px">${piece}</div>`,
    ],
    [
        'a min-content grid track',
        320,
        (piece) =>
            `<div style="display: grid; grid-template-columns: min-content 1fr"><div>${piece}</div><p>Rest</p></div>`,
    ],
    [
        'an auto grid track in a narrow grid',
        320,
        (piece) =>
            `<div style="display: grid; grid-template-columns: auto; width: 1px">${piece}</div>`,
    ],
    [
        'a flex row beside a wide picture',
        700,
        (piece) =>
            `<div style="display: flex"><div style="flex: none; width: 600px; height: 1rem"></div>${piece}</div>`,
    ],
];

/** The words of the callout that break across lines, each by its first letters. */
const brokenWords = (page: Page) =>
    page.evaluate(() => {
        const broken: string[] = [];
        const holder = document.querySelector('.dk-callout');
        if (!holder) throw new Error('expected the callout');
        const walker = document.createTreeWalker(holder, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (node.parentElement?.closest('.dk-visually-hidden, legend')) continue;
            for (const match of (node.textContent ?? '').matchAll(/\S+/g)) {
                const range = document.createRange();
                range.setStart(node, match.index);
                range.setEnd(node, match.index + match[0].length);
                const tops = new Set(
                    [...range.getClientRects()].map((rect) => Math.round(rect.top))
                );
                if (tops.size > 1) {
                    const parent = node.parentElement;
                    broken.push(
                        `${match[0]} in ${parent?.className ?? ''} ${parent?.localName ?? ''}`
                    );
                }
            }
        }
        return broken;
    });

for (const [frame, width, around] of SIZED) {
    test(`keeps a short word whole in a callout in ${frame}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await servePage(page, {
            title: 'Stock',
            head: '<meta name="viewport" content="width=device-width">',
            body: `<main class="dk-page"><h1>Stock</h1>${around(SHORT)}</main>`,
            script: `document.querySelector('[popover]')?.showPopover();
window.ready = true;`,
        });
        await page.waitForFunction(() => 'ready' in window);
        expect(await brokenWords(page)).toEqual([]);
    });
}
