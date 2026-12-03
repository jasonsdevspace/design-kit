import { expect, type Page, test } from '@playwright/test';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { dockInline, fieldAction } from '../examples/examples.js';
import { Button, Callout, CheckboxField, ChoiceField } from '../src/react.js';
import { lengthOf, servePage, sheet, sideways, withoutHas } from './page.js';
import { doubled } from './text-size.js';

/*
 * A word with no place to break, such as a column name from a spreadsheet, in each piece that sets
 * words in a grid cell or a flex item of its own: a column of choices, a row of choices, a
 * checkbox field, a choice that does not mark its words, a callout, a button, a link drawn as a
 * button in a row of actions, a pill, a tab, a link drawn as a tab and a dock's main action, each
 * at 320 wide, left to right and right to left. The choices are drawn without :has() as well, the
 * choices and the callout on a page that loads the components without the base sheet, and the
 * pieces a row holds in a narrow column of a wide screen. The word breaks inside its piece, so its
 * words stay inside the piece and the box around it, a choice reaches past its field by no more
 * than its highlight's padding, and the page never scrolls sideways. A row that squeezes a button,
 * a row of actions, a dock's inline pair, a toast's buttons and a field's control with its button,
 * at 320 wide and at once and twice the text size, keeps every word of each label whole inside its
 * button, and pushes nothing sideways. Each piece with a short word keeps it whole where content
 * sizes the piece: in a table that scrolls, an inline block, a float, a popover near the screen's
 * edge, a track sized to its content and a row beside a wide picture. A dock's main action with a
 * count or an icon keeps them on its words' line, in both directions.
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
    [
        "a dock's main action",
        `<div class="dk-app-dock-inline">${renderToStaticMarkup(
            <>
                <Button tall>Scores</Button>
                <Button accent tall>
                    {WORD}
                </Button>
            </>
        )}</div>`,
        '.dk-app-dock-inline',
        '.dk-button',
    ],
];

/** The pieces a browser without :has() draws by the rules a choice keeps without it. */
const CHOICES = ['a column of choices', 'a row of choices', 'a checkbox field'];

/** The pieces that promise to draw on a page that loads the kit's components without its base. */
const BARE = [...CHOICES, 'a choice that does not mark its words', 'a callout'];

/** The pieces a row holds, drawn in a narrow column of a wide screen as well as on a phone. */
const HELD = ['a link drawn as a button in a row of actions', 'a tab', 'a link drawn as a tab'];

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
        test(`breaks a long word inside ${name} at 320 wide, ${way}, with nothing pushed sideways`, async ({
            page,
        }) => {
            await draw(page, piece, { dir });
            await inside(page, holder, words);
        });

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

        if (HELD.includes(name))
            test(`breaks a long word inside ${name} in a narrow column of a wide screen, ${way}, with nothing pushed sideways`, async ({
                page,
            }) => {
                await draw(page, piece, {
                    dir,
                    width: 1280,
                    // A sidebar's width, narrower than the word, on a screen wider than a phone's.
                    around: (markup) => `<div style="width: 15rem">${markup}</div>`,
                });
                await inside(page, holder, words);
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

/**
 * A short word in each piece, which a frame or a row that sizes itself by its content must keep
 * whole: a button, a checkbox field, a choice that does not mark its words, a callout, a pill and
 * a tab.
 */
const SHORT = `<div class="pieces">${renderToStaticMarkup(
    <>
        <Button>Remove</Button>
        <CheckboxField id="gone" name="gone" label="Unavailable" />
        <Callout title="Unavailable">
            <p>Unavailable</p>
        </Callout>
    </>
)}<fieldset class="dk-field dk-choice-field"><legend class="dk-field-label">Stock</legend><div class="dk-choices"><label class="dk-choice"><input type="checkbox" name="stock" value="out"><span>Unavailable</span></label></div></fieldset><ul class="dk-pills" role="list"><li class="dk-pill">Unavailable</li></ul><div class="dk-tabs" role="tablist" aria-label="Stock"><button type="button" class="dk-tab" role="tab" aria-selected="true">Unavailable</button></div></div>`;

/** Each frame or row that takes its size from what it holds, around the pieces. */
const SIZED: readonly (readonly [string, number, (pieces: string) => string])[] = [
    [
        'a table that scrolls',
        320,
        (pieces) =>
            `<div class="dk-table-scroll" role="region" aria-label="Stock" tabindex="0"><table class="dk-table"><thead><tr><th scope="col">Item</th><th scope="col">Actions</th></tr></thead><tbody><tr><td>A shelf of boxed sets that the shop keeps in the back room until a player asks for one by name</td><td>${pieces}</td></tr></tbody></table></div>`,
    ],
    [
        'an inline block',
        320,
        (pieces) =>
            `<div style="width: 1px"><div style="display: inline-block">${pieces}</div></div>`,
    ],
    [
        'a float',
        320,
        (pieces) =>
            `<div style="width: 1px"><div style="float: inline-start">${pieces}</div></div>`,
    ],
    [
        'a popover near the screen edge',
        320,
        (pieces) =>
            `<div popover="manual" style="margin: 0; inset: 0 auto auto 290px">${pieces}</div>`,
    ],
    [
        'a min-content grid track',
        320,
        (pieces) =>
            `<div style="display: grid; grid-template-columns: min-content 1fr"><div>${pieces}</div><p>Rest</p></div>`,
    ],
    [
        'an auto grid track in a narrow grid',
        320,
        (pieces) =>
            `<div style="display: grid; grid-template-columns: auto; width: 1px">${pieces}</div>`,
    ],
    [
        'a flex row beside a wide picture',
        700,
        (pieces) =>
            `<div style="display: flex"><div style="flex: none; width: 600px; height: 1rem"></div>${pieces}</div>`,
    ],
];

/** The words of the pieces that break across lines, each by its first letters. */
const brokenWords = (page: Page) =>
    page.evaluate(() => {
        const broken: string[] = [];
        const holder = document.querySelector('.pieces');
        if (!holder) throw new Error('expected the pieces');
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

for (const [name, width, around] of SIZED) {
    test(`keeps a short word whole in each piece in ${name}`, async ({ page }) => {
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

/** A dock whose main action holds more than words: a count in an element, or an icon. */
const MIXED: readonly (readonly [string, string])[] = [
    ['a count after its words', 'Save <span class="count">3</span>'],
    [
        'an icon before its words',
        '<svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>Save',
    ],
];

for (const dir of ['ltr', 'rtl'] as const) {
    for (const width of [320, 1280]) {
        for (const [name, inner] of MIXED) {
            test(`keeps a dock's main action with ${name} on one line at ${String(width)} wide, ${dir === 'ltr' ? 'left to right' : 'right to left'}`, async ({
                page,
            }) => {
                await page.setViewportSize({ width, height: 640 });
                await servePage(page, {
                    title: 'Round 3',
                    dir,
                    head: '<meta name="viewport" content="width=device-width">',
                    body: `<main><h1>Round 3</h1></main><section class="dk-app-dock" aria-label="Actions"><div class="dk-app-dock-inline"><button type="button" class="dk-button dk-button-tall">Scores</button><button type="button" class="dk-button dk-button-accent dk-button-tall main">${inner}</button></div></section>`,
                });
                const parts = await page.evaluate(() => {
                    const main = document.querySelector('.main');
                    if (!main) throw new Error('expected the main action');
                    return [...main.childNodes].map((node) => {
                        const range = document.createRange();
                        range.selectNodeContents(node);
                        const rect =
                            node instanceof Element
                                ? node.getBoundingClientRect()
                                : range.getBoundingClientRect();
                        return {
                            middle: rect.top + rect.height / 2,
                            start: rect.left,
                            end: rect.right,
                        };
                    });
                });
                const [first, second] = parts;
                if (!first || !second) throw new Error('expected two parts in the main action');
                // Side by side on one line, in the order of the writing.
                expect(Math.abs(first.middle - second.middle)).toBeLessThanOrEqual(1);
                if (dir === 'ltr') expect(first.end).toBeLessThanOrEqual(second.start + 0.5);
                else expect(second.end).toBeLessThanOrEqual(first.start + 0.5);
                expect(await sideways(page)).toBe(0);
            });
        }
    }
}

/** Root sizes whose rem the engines round apart from the lengths worked out from it. */
const ROUNDED = [12, 12.3, 12.9, 13.2, 15.7];

test("keeps a choice's words that fit on one line whole at text sizes the engines round", async ({
    page,
}) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const labels = ['Show the scores', 'After ten rounds', 'Score the last round double', 'Name'];
    for (const size of ROUNDED) {
        await servePage(page, {
            title: 'House rules',
            // A text size of the visitor's own, which every rem the choice is drawn by follows.
            css: `:root { font-size: ${String(size)}px; }`,
            body: `<main class="dk-page"><h1>House rules</h1><form>${renderToStaticMarkup(
                <>
                    {labels.map((label, at) => (
                        <CheckboxField key={label} id={`rule-${String(at)}`} label={label} />
                    ))}
                </>
            )}</form></main>`,
        });
        const wrapped = await page.evaluate(() =>
            [...document.querySelectorAll('.dk-choice-words')]
                .filter((words) => {
                    const range = document.createRange();
                    range.selectNodeContents(words);
                    return (
                        new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)))
                            .size > 1
                    );
                })
                .map((words) => words.textContent)
        );
        expect(wrapped, `at ${String(size)}px`).toEqual([]);
    }
});
