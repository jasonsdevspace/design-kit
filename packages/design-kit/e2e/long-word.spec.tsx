import { expect, type Page, test } from '@playwright/test';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { dockInline, fieldAction } from '../examples/examples.js';
import { Button, Callout, CheckboxField, ChoiceField } from '../src/react.js';
import { lengthOf, servePage, sideways } from './page.js';
import { doubled } from './text-size.js';

/*
 * A word with no place to break, such as a column name from a spreadsheet, in each piece that sets
 * words in a grid cell or a flex item of its own: a column of choices, a row of choices, a
 * checkbox field, a choice that does not mark its words, a callout, a button, a link drawn as a
 * button in a row of actions, a pill, a tab and a link drawn as a tab, each at 320 wide, left to
 * right and right to left. The word breaks inside its piece, so its words stay inside the piece
 * and the box around it, a choice reaches past its field by no more than its highlight's padding,
 * and the page never scrolls sideways. A row that squeezes a button, a row of actions, a dock's
 * inline pair, a toast's buttons and a field's control with its button, at 320 wide and at once
 * and twice the text size, keeps each one-word label whole on one line inside its button, and
 * pushes nothing sideways.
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
    ['a button', <Button>{WORD}</Button>, 'form', '.dk-button'],
    [
        'a link drawn as a button in a row of actions',
        `<div class="dk-actions"><a class="dk-button" href="#keep">${WORD}</a><button type="button" class="dk-button">Undo</button></div>`,
        '.dk-actions',
        '.dk-button',
    ],
    [
        'a pill',
        `<ul class="dk-pills" role="list"><li><span class="dk-pill">${WORD}</span></li><li><span class="dk-pill">Name</span></li></ul>`,
        '.dk-pills',
        '.dk-pill',
    ],
    [
        'a tab',
        `<div class="dk-tabs" role="tablist" aria-label="Columns"><button type="button" class="dk-tab" role="tab" aria-selected="true">${WORD}</button><button type="button" class="dk-tab" role="tab" aria-selected="false" tabindex="-1">Name</button></div>`,
        '.dk-tabs',
        '.dk-tab',
    ],
    [
        'a link drawn as a tab',
        `<nav aria-label="Columns"><ul class="dk-tabs" role="list"><li><a class="dk-tab" href="#keep" aria-current="page">${WORD}</a></li><li><a class="dk-tab" href="#name">Name</a></li></ul></nav>`,
        '.dk-tabs',
        '.dk-tab',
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
                body: `<main class="dk-page"><h1>Columns</h1><form>${typeof piece === 'string' ? piece : renderToStaticMarkup(piece)}</form></main>`,
            });
            const step = await lengthOf(page, 'var(--dk-space-2)');
            const past = await pastBox(page, holder, words);
            expect(past.words, `the words past ${holder}`).toBeLessThanOrEqual(0.5);
            expect(past.own, `the words past their own ${words}`).toBeLessThanOrEqual(0.5);
            // A choice's highlight reaches past its field by the choice's own padding on purpose.
            expect(past.choices, `a choice past ${holder}`).toBeLessThanOrEqual(step + 0.5);
            expect(await sideways(page)).toBe(0);
        });
    }
}

/** A toast as the kit draws one shown, with its action and its close button. */
const TOAST = `<div class="dk-toast" data-shown=""><p class="dk-toast-message" aria-hidden="true">Ana's seat removed.</p><p class="dk-visually-hidden dk-toast-status" role="status">Ana's seat removed. Undo is available.</p><div class="dk-toast-buttons"><button type="button" class="dk-button dk-button-text dk-toast-action" aria-keyshortcuts="F8">Undo</button><button type="button" class="dk-button dk-button-text dk-button-quiet dk-toast-close"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button></div></div>`;

/** Each row that squeezes a button, and the row's own box. */
const ROWS: readonly (readonly [string, string, string])[] = [
    [
        'a row of actions',
        `<div class="dk-actions">${renderToStaticMarkup(
            <>
                <Button accent>Save</Button>
                <Button>Remove</Button>
                <Button>Undo</Button>
            </>
        )}</div>`,
        '.dk-actions',
    ],
    [
        'a dock with a compact action beside its main one',
        renderToStaticMarkup(dockInline),
        '.dk-app-dock-inline',
    ],
    ["a toast's buttons", TOAST, '.dk-toast'],
    ['a search field and its button', renderToStaticMarkup(fieldAction), '.dk-field-action'],
    [
        'a field and a Remove button',
        `<div class="dk-field"><label class="dk-field-label" for="player">Player</label><div class="dk-field-action"><input class="dk-input" id="player" name="player"><button type="button" class="dk-button">Remove</button></div></div>`,
        '.dk-field-action',
    ],
];

/**
 * Each button's label that breaks a word, by the lines a one-word label takes and by the words of
 * a longer label, and how far any label is drawn past its button and any button past the row.
 */
const squeezed = (page: Page, row: string) =>
    page.evaluate((row) => {
        const holder = document.querySelector(row)?.getBoundingClientRect();
        if (!holder) throw new Error(`expected ${row}`);
        const buttons = [...document.querySelectorAll<HTMLElement>(`${row} .dk-button`)];
        if (buttons.length === 0) throw new Error(`expected a button in ${row}`);
        const broken: string[] = [];
        let past = 0;
        for (const button of buttons) {
            const box = button.getBoundingClientRect();
            past = Math.max(past, holder.left - box.left, box.right - holder.right);
            const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                if (node.parentElement?.closest('.dk-visually-hidden, [aria-hidden="true"]'))
                    continue;
                const text = node.textContent ?? '';
                for (const match of text.matchAll(/\S+/g)) {
                    const range = document.createRange();
                    range.setStart(node, match.index);
                    range.setEnd(node, match.index + match[0].length);
                    const tops = new Set(
                        [...range.getClientRects()].map((rect) => Math.round(rect.top))
                    );
                    if (tops.size > 1) broken.push(match[0]);
                    const drawn = range.getBoundingClientRect();
                    past = Math.max(past, box.left - drawn.left, drawn.right - box.right);
                }
            }
        }
        return { broken, past };
    }, row);

for (const scale of [1, 2] as const) {
    for (const [name, markup, row] of ROWS) {
        test(`keeps each word of a button whole in ${name} at 320 wide and ${scale === 1 ? 'the usual' : 'twice the'} text size, with nothing pushed sideways`, async ({
            page,
            browserName,
        }) => {
            await page.setViewportSize({ width: 320, height: 900 });
            await servePage(page, {
                title: 'Seats',
                head: '<meta name="viewport" content="width=device-width">',
                body: `<main class="dk-page"><h1>Seats</h1>${markup}</main>`,
            });
            if (scale === 2) await doubled(page, browserName);
            const drawn = await squeezed(page, row);
            expect(drawn.broken, 'the words broken inside a button').toEqual([]);
            expect(
                drawn.past,
                'a label past its button or a button past its row'
            ).toBeLessThanOrEqual(0.5);
            expect(await sideways(page)).toBe(0);
        });
    }
}
