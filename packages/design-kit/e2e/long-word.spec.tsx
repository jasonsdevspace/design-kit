import { expect, type Page, test } from '@playwright/test';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { Callout, CheckboxField, ChoiceField } from '../src/react.js';
import { lengthOf, servePage, sheet, sideways, withoutHas } from './page.js';
import { doubled } from './text-size.js';

/*
 * A word with no place to break, such as a column name from a spreadsheet, in a column of choices,
 * a row of choices, a checkbox field, a choice that does not mark its words and a callout, each
 * drawn alone at 320 wide and at once and twice the text size, left to right and right to left.
 * The choices are drawn without :has() as well, and every piece on a page that loads the
 * components without the base sheet. The word breaks inside its piece, so its words stay inside
 * the piece and the box around it, a choice reaches past its field by no more than its highlight's
 * padding, and the page never scrolls sideways. A short word stays whole in a callout in each
 * frame or row that sizes it by its content, and in a choice that does not mark its words in each
 * frame that sizes its field by content, as the field width spec has the kit's own choices. A count
 * after a choice's words keeps its size beside a long word, and a choice with a count, which may
 * break a short word where a frame sizes its field by content, keeps its words and its count
 * inside the field there. A piece out of sight after a choice's words leaves a short word whole,
 * and a choice that scrolls under a table's pinned column passes under the pinned cell.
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
            // Kept in WebKit, which breaks the word in the Mac's system font. Firefox breaks it in
            // Chromium's fonts.
            test(
                `breaks a long word inside ${name} at 320 wide and ${scale === 1 ? 'the usual' : 'twice the'} text size, ${way}, with nothing pushed sideways`,
                { tag: '@no-firefox' },
                async ({ page, browserName }) => {
                    await draw(page, piece, { dir });
                    if (scale === 2) await doubled(page, browserName);
                    await inside(page, holder, words);
                }
            );
        }

        if (CHOICES.includes(name))
            // Kept in WebKit, which breaks the word in the Mac's system font. Firefox breaks it in
            // Chromium's fonts.
            test(
                `breaks a long word inside ${name} at 320 wide without :has(), ${way}, with nothing pushed sideways`,
                { tag: '@no-firefox' },
                async ({ page }) => {
                    await draw(page, piece, { dir });
                    await withoutHas(page);
                    await inside(page, holder, words);
                }
            );

        if (BARE.includes(name))
            // Kept in WebKit, which breaks the word in the Mac's system font. Firefox breaks it in
            // Chromium's fonts.
            test(
                `breaks a long word inside ${name} at 320 wide on a page that loads the kit's components without its base, ${way}, with nothing pushed sideways`,
                { tag: '@no-firefox' },
                async ({ page }) => {
                    await draw(page, piece, {
                        dir,
                        sheets: `${sheet('tokens.css')}${sheet('components.css')}`,
                    });
                    await inside(page, holder, words);
                }
            );
    }
}

/** A callout with a short word, which a frame or a row that sizes itself by its content keeps whole. */
const SHORT = renderToStaticMarkup(
    <Callout title="Unavailable">
        <p>Unavailable</p>
    </Callout>
);

/**
 * A set of choices written by hand, its first choice's words given and anything given after them,
 * its words marked as the kit's components mark them or not.
 */
const handWritten = (words: string, { after = '', marked = false } = {}): string => {
    const span = marked ? '<span class="dk-choice-words">' : '<span>';
    return `<fieldset class="dk-field dk-choice-field"><legend class="dk-field-label">Columns to keep</legend><div class="dk-choices"><label class="dk-choice"><input type="checkbox" name="columns" value="first">${span}${words}</span>${after}</label><label class="dk-choice"><input type="checkbox" name="columns" value="name">${span}Name</span></label></div></fieldset>`;
};

/**
 * Each frame or row that takes its size from what it holds, the width it is drawn at, it, and
 * whether it sizes what it holds by its content rather than squeezing it.
 */
const SIZED: readonly (readonly [string, number, (piece: string) => string, boolean])[] = [
    [
        'a table that scrolls',
        320,
        (piece) =>
            `<div class="dk-table-scroll" role="region" aria-label="Stock" tabindex="0"><table class="dk-table"><thead><tr><th scope="col">Item</th><th scope="col">Actions</th></tr></thead><tbody><tr><td>A shelf of boxed sets that the shop keeps in the back room until a player asks for one by name</td><td>${piece}</td></tr></tbody></table></div>`,
        true,
    ],
    [
        'an inline block',
        320,
        (piece) =>
            `<div style="width: 1px"><div style="display: inline-block">${piece}</div></div>`,
        true,
    ],
    [
        'a float',
        320,
        (piece) => `<div style="width: 1px"><div style="float: inline-start">${piece}</div></div>`,
        true,
    ],
    [
        'a popover near the screen edge',
        320,
        (piece) =>
            `<div popover="manual" style="margin: 0; inset: 0 auto auto 290px">${piece}</div>`,
        true,
    ],
    [
        'a min-content grid track',
        320,
        (piece) =>
            `<div style="display: grid; grid-template-columns: min-content 1fr"><div>${piece}</div><p>Rest</p></div>`,
        true,
    ],
    [
        'an auto grid track in a narrow grid',
        320,
        (piece) =>
            `<div style="display: grid; grid-template-columns: auto; width: 1px">${piece}</div>`,
        false,
    ],
    [
        'a flex row beside a wide picture',
        700,
        (piece) =>
            `<div style="display: flex"><div style="flex: none; width: 600px; height: 1rem"></div>${piece}</div>`,
        false,
    ],
];

/** The frames that size what they hold by its content. */
const CONTENT_SIZED = SIZED.filter(([, , , sized]) => sized);

/** A page around the piece in the frame given, its popover open once it is drawn. */
const framed = async (
    page: Page,
    piece: string,
    { width, dir = 'ltr' }: { readonly width: number; readonly dir?: 'ltr' | 'rtl' }
): Promise<void> => {
    await page.setViewportSize({ width, height: 900 });
    await servePage(page, {
        title: 'Stock',
        dir,
        head: '<meta name="viewport" content="width=device-width">',
        body: `<main class="dk-page"><h1>Stock</h1>${piece}</main>`,
        script: `document.querySelector('[popover]')?.showPopover();
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
};

/** The words in the box the selector names that break across lines, each by what holds it. */
const brokenWords = (page: Page, holder: string) =>
    page.evaluate((holder) => {
        const broken: string[] = [];
        const box = document.querySelector(holder);
        if (!box) throw new Error(`expected ${holder}`);
        const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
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
    }, holder);

for (const dir of ['ltr', 'rtl'] as const) {
    const way = dir === 'ltr' ? 'left to right' : 'right to left';
    for (const scale of [1, 2] as const) {
        test(`keeps a short word whole in a callout in every frame or row that sizes it by its content, at ${scale === 1 ? 'the usual' : 'twice the'} text size, ${way}`, async ({
            page,
            browserName,
        }) => {
            for (const [frame, width, around] of SIZED) {
                await framed(page, around(SHORT), { width, dir });
                if (scale === 2) await doubled(page, browserName);
                expect(await brokenWords(page, '.dk-callout'), frame).toEqual([]);
            }
        });
    }
}

/*
 * A choice that does not mark its words keeps a short word whole where a frame sizes its field by
 * its content, as the kit's own choices do.
 */
for (const dir of ['ltr', 'rtl'] as const) {
    const way = dir === 'ltr' ? 'left to right' : 'right to left';
    for (const scale of [1, 2] as const) {
        test(`keeps a short word whole in a choice that does not mark its words in every frame that sizes it by its content, at ${scale === 1 ? 'the usual' : 'twice the'} text size, ${way}`, async ({
            page,
            browserName,
        }) => {
            for (const [frame, width, around] of CONTENT_SIZED) {
                await framed(page, around(handWritten('Unavailable')), { width, dir });
                if (scale === 2) await doubled(page, browserName);
                expect(await brokenWords(page, '.dk-choices'), frame).toEqual([]);
            }
        });
    }
}

/** A count a page adds after a choice's words. */
const COUNT = '<span class="count">128</span>';

/**
 * How far past the field the first choice's words and its count are drawn, a choice's own padding
 * allowed, and how much narrower the count is drawn than it is alone.
 */
const countDrawn = (page: Page) =>
    page.evaluate(() => {
        const field = document.querySelector('.dk-field')?.getBoundingClientRect();
        const choice = document.querySelector('.dk-choice');
        const count = document.querySelector('.count');
        const words = document.querySelector('.dk-choice > input + span');
        if (!field || !choice || !count || !words) throw new Error('expected a counted choice');
        const range = document.createRange();
        range.selectNodeContents(words);
        const slack = Number.parseFloat(getComputedStyle(choice).paddingInlineStart);
        const beyond = (rect: DOMRect, allowed = 0) =>
            Math.max(0, Math.max(field.left - rect.left, rect.right - field.right) - allowed);
        // The same count laid out alone, out of the choice's flow, as wide as its words.
        const alone = count.cloneNode(true) as HTMLElement;
        alone.style.cssText = 'position: absolute; inset: 0 auto auto 0; width: max-content';
        choice.append(alone);
        const own = alone.getBoundingClientRect().width;
        alone.remove();
        return {
            words: beyond(range.getBoundingClientRect()),
            count: beyond(count.getBoundingClientRect()),
            choice: beyond(choice.getBoundingClientRect(), slack),
            narrower: own - count.getBoundingClientRect().width,
        };
    });

/** The first choice's words, its count and the choice inside the field, the count its own size. */
const countInside = async (page: Page, label: string): Promise<void> => {
    const drawn = await countDrawn(page);
    expect(drawn.words, `${label}: the words past the field`).toBeLessThanOrEqual(0.5);
    expect(drawn.count, `${label}: the count past the field`).toBeLessThanOrEqual(0.5);
    expect(drawn.choice, `${label}: the choice past the field`).toBeLessThanOrEqual(0.5);
    expect(drawn.narrower, `${label}: the count narrowed`).toBeLessThanOrEqual(0.5);
};

for (const dir of ['ltr', 'rtl'] as const) {
    const way = dir === 'ltr' ? 'left to right' : 'right to left';
    for (const marked of [true, false]) {
        const kind = marked ? 'a choice' : 'a choice that does not mark its words';
        // Kept in WebKit, which breaks the word before the count in the Mac's system font. Firefox
        // breaks it in Chromium's fonts.
        test(
            `keeps the size of a count after a long word in ${kind} at 320 wide, ${way}, with nothing pushed sideways`,
            { tag: '@no-firefox' },
            async ({ page }) => {
                await draw(page, handWritten(WORD, { after: COUNT, marked }), { dir });
                await countInside(page, kind);
                expect(await sideways(page)).toBe(0);
            }
        );
    }

    // Kept in WebKit, which breaks the word before the count in the Mac's system font. Firefox
    // breaks it in Chromium's fonts.
    test(
        `keeps the size of a count after a long word in a choice at 320 wide without :has(), ${way}, with nothing pushed sideways`,
        { tag: '@no-firefox' },
        async ({ page }) => {
            await draw(page, handWritten(WORD, { after: COUNT, marked: true }), { dir });
            await withoutHas(page);
            await countInside(page, 'a choice without :has()');
            expect(await sideways(page)).toBe(0);
        }
    );

    /*
     * A choice with a count after its words is left out of the promise to keep a short word whole
     * where a frame sizes its field by its content. Its words may break there, but a short word and
     * a long code both stay inside the field, and the count keeps its size.
     */
    test(`keeps the words and the count of a choice with a count inside its field in every frame that sizes it by its content, ${way}`, async ({
        page,
    }) => {
        for (const [frame, width, around] of CONTENT_SIZED) {
            for (const words of ['Unavailable', WORD]) {
                await framed(page, around(handWritten(words, { after: COUNT, marked: true })), {
                    width,
                    dir,
                });
                await countInside(page, `${frame}, ${words}`);
            }
        }
    });
}

/*
 * A piece out of sight after a marked choice's words, such as words for a screen reader alone or a
 * hidden input, leaves the words their least width, so a short word stays whole where a frame sizes
 * the field by its content.
 */
const OUT_OF_SIGHT: readonly (readonly [string, string])[] = [
    ['a count for a screen reader alone', '<span class="dk-visually-hidden">, 3 rows</span>'],
    ['a hidden input', '<input type="hidden" name="columns" value="0">'],
];

for (const [kind, after] of OUT_OF_SIGHT) {
    test(`keeps a short word whole in a choice with ${kind} after its words in every frame that sizes it by its content`, async ({
        page,
    }) => {
        for (const [frame, width, around] of CONTENT_SIZED) {
            await framed(page, around(handWritten('Unavailable', { after, marked: true })), {
                width,
            });
            expect(await brokenWords(page, '.dk-choices'), frame).toEqual([]);
        }
    });
}

/** A table whose first column is pinned, a set of choices in its second, and a wide third. */
const PINNED = (choices: string): string =>
    `<div class="dk-table-scroll" role="region" aria-label="Stock" tabindex="0"><table class="dk-table dk-table-pinned"><thead><tr><th scope="col">Item</th><th scope="col">Keep</th><th scope="col">Note</th></tr></thead><tbody><tr><th scope="row">Boxed sets</th><td>${choices}</td><td style="min-width: 40rem">Kept in the back room</td></tr></tbody></table></div>`;

/*
 * A marked choice's box sits over its words inside the choice alone, so a choice that scrolls
 * under a table's pinned column passes under the pinned cell, which takes the press there.
 */
for (const dir of ['ltr', 'rtl'] as const) {
    const way = dir === 'ltr' ? 'left to right' : 'right to left';
    test(`passes a choice's box under a table's pinned column as the table scrolls, ${way}`, async ({
        page,
    }) => {
        await framed(page, PINNED(handWritten('Keep', { marked: true })), { width: 320, dir });
        const hit = await page.evaluate(() => {
            const frame = document.querySelector('.dk-table-scroll');
            const box = document.querySelector('.dk-choice > input');
            const pinned = document.querySelector('tbody th');
            if (!frame || !box || !pinned) throw new Error('expected a pinned table');
            const middle = (rect: DOMRect) => rect.left + rect.width / 2;
            // Scroll the box's middle under the pinned cell's middle.
            frame.scrollLeft +=
                middle(box.getBoundingClientRect()) - middle(pinned.getBoundingClientRect());
            const drawn = box.getBoundingClientRect();
            const cell = pinned.getBoundingClientRect();
            const x = middle(drawn);
            const y = drawn.top + drawn.height / 2;
            const at = document.elementFromPoint(x, y);
            return {
                under: x > cell.left && x < cell.right,
                inPinned: Boolean(at && pinned.contains(at)),
                at: at ? `${at.localName}.${at.className}` : 'nothing',
            };
        });
        expect(hit.under, "the box's middle under the pinned cell").toBe(true);
        expect(hit.inPinned, `the pinned cell over the box, not ${hit.at}`).toBe(true);
    });
}
