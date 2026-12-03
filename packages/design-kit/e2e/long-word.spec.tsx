import { expect, type Page, test } from '@playwright/test';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { Callout, CheckboxField, ChoiceField } from '../src/react.js';
import { lengthOf, servePage, sideways } from './page.js';

/*
 * A word with no place to break, such as a column name from a spreadsheet, in each piece that sets
 * words in a grid cell of its own: a column of choices, a row of choices, a checkbox field and a
 * callout, each at 320 wide, left to right and right to left. The word breaks inside its piece,
 * so its words stay inside the piece, a choice reaches past its field by no more than its
 * highlight's padding, and the page never scrolls sideways.
 */

const WORD = 'Warehouse_reference_for_the_supplier_who_sends_this_product_each_season';

/** Each piece, the box its words must keep inside, and the words themselves. */
const PIECES: readonly (readonly [string, ReactElement, string, string])[] = [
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
];

/**
 * How far past the box the selector names each of its words and its choices are drawn, at its
 * start and its end, by the drawn text of the words and the border box of a choice.
 */
const pastBox = (page: Page, holder: string, words: string) =>
    page.evaluate(
        ({ holder, words }) => {
            const outer = document.querySelector(holder)?.getBoundingClientRect();
            if (!outer) throw new Error(`expected ${holder}`);
            const texts = [...document.querySelectorAll(words)].map((element) => {
                const range = document.createRange();
                range.selectNodeContents(element);
                return range.getBoundingClientRect();
            });
            if (texts.length === 0) throw new Error(`expected words by ${words}`);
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
            return { words: past(texts), choices: past(choices) };
        },
        { holder, words }
    );

for (const dir of ['ltr', 'rtl'] as const) {
    for (const [name, piece, holder, words] of PIECES) {
        test(`breaks a long word inside ${name} at 320 wide, ${dir === 'ltr' ? 'left to right' : 'right to left'}, with nothing pushed sideways`, async ({
            page,
        }) => {
            await page.setViewportSize({ width: 320, height: 900 });
            await servePage(page, {
                title: 'Columns',
                dir,
                // A phone lays the page out at its own width only where the page asks it to.
                head: '<meta name="viewport" content="width=device-width">',
                body: `<main class="dk-page"><h1>Columns</h1><form>${renderToStaticMarkup(piece)}</form></main>`,
            });
            const step = await lengthOf(page, 'var(--dk-space-2)');
            const past = await pastBox(page, holder, words);
            expect(past.words, `the words past ${holder}`).toBeLessThanOrEqual(0.5);
            // A choice's highlight reaches past its field by the choice's own padding on purpose.
            expect(past.choices, `a choice past ${holder}`).toBeLessThanOrEqual(step + 0.5);
            expect(await sideways(page)).toBe(0);
        });
    }
}
