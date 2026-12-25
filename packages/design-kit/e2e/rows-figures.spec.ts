import { expect, type Page, test } from '@playwright/test';

import { box, sideways, tabKey, writePage } from './page.js';
import { check, IMAGE, SIGN, wordsOf } from './rows.js';
import { brokenWords, cutOff, lineTops, SPACED } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * A row with a figure and no picture keeps its figure beside its title's first line at the usual
 * text size in every holder, a popover and a table's column sized by their content included, and at
 * a large text size on a phone moves it to a full line under its words, its sign at the end of the
 * title's line, every row of the list at once and beside a long figure too, each word of the title
 * whole and its name and keyboard order unchanged. There no row reaches past what holds it at the
 * spacing WCAG asks a page to allow, a figure breaks only at a space, and the signs line up down
 * the list, on a row with no figure too. In a table there, words out of sight between a row's parts
 * take no room, a dialog written in a row stays inside the screen, and a copy button waiting for
 * its script keeps its room. The dk-figures class sets figures in one width, so they line up down a
 * list.
 */

/*
 * Figures among words: a note and a row's detail with dk-figures set figures of one width and the
 * plain ones keep the font's own, in every engine that draws rows. The lining up of seats down a
 * list runs in WebKit alone, on the Mac, whose system font has proportional figures, while CI's
 * Linux Chromium draws figures of one width with or without the class. It first checks that the
 * font's figures differ in width, so it fails rather than passing on both sides of the change.
 */
const seatRows = Array.from(
    { length: 12 },
    (_, index) =>
        `<li><div class="dk-row"><span class="dk-row-text"><span class="dk-row-title">Player ${String(index + 1)}</span>` +
        `<span class="dk-row-detail dk-figures">Seat ${String(index + 1)}</span></span></div></li>`
).join('');

const drawSeats = (page: Page) =>
    writePage(page, {
        title: 'Seats',
        body:
            '<main><h1>Seats</h1>' +
            '<p class="dk-note" id="plain">Round 4</p>' +
            '<p class="dk-note dk-figures" id="figures"><span id="ones">1111</span> <span id="zeros">0000</span></p>' +
            '<ul class="dk-rows" role="list" aria-label="Plain seats"><li><div class="dk-row"><span class="dk-row-text">' +
            '<span class="dk-row-title" id="title">Player 1</span><span class="dk-row-detail" id="detail">' +
            '<span id="plain-ones">1111</span> <span id="plain-zeros">0000</span></span>' +
            '</span></div></li></ul>' +
            `<ul class="dk-rows" role="list" aria-label="Seats">${seatRows}</ul>` +
            '<div class="dk-tabs" role="tablist" aria-label="Rounds"><button type="button" role="tab" ' +
            'class="dk-tab dk-figures" id="tab" aria-selected="true">Round 12</button></div></main>',
    });

test("sets figures of one width on a note and a detail with dk-figures, and leaves the plain ones the font's own", async ({
    page,
}) => {
    await drawSeats(page);
    const numeric = (selector: string) =>
        page
            .locator(selector)
            .first()
            .evaluate((element) => getComputedStyle(element).fontVariantNumeric);
    expect(await numeric('#figures')).toBe('tabular-nums');
    expect(await numeric('.dk-row-detail.dk-figures')).toBe('tabular-nums');
    // A tab sets its font whole, and the class still holds on it.
    expect(await numeric('#tab')).toBe('tabular-nums');
    for (const plain of ['#plain', '#detail', '#title'])
        expect(await numeric(plain), plain).toBe('normal');
});

test(
    'lines up the figures of a note and the seats down a list with dk-figures, in a font whose figures differ',
    { tag: '@no-chromium' },
    async ({ page, browserName }) => {
        await drawSeats(page);
        const width = async (id: string) => (await box(page.locator(`#${id}`))).width;
        // The font draws a 1 narrower than a 0 in a plain detail, so a lining up below says what
        // the class does.
        expect(
            await width('plain-ones'),
            `the ${browserName} frame's font has figures of one width already, so it shows nothing of the class`
        ).toBeLessThan(await width('plain-zeros'));
        expect(await width('ones')).toBeCloseTo(await width('zeros'), 1);
        // Where each seat's words end, from one figure to two.
        const ends = await page
            .getByRole('list', { name: 'Seats', exact: true })
            .locator('.dk-row-detail')
            .evaluateAll((details) =>
                details.map((detail) => {
                    const range = document.createRange();
                    range.selectNodeContents(detail);
                    return range.getBoundingClientRect().right;
                })
            );
        expect(ends).toHaveLength(12);
        for (const [count, seats] of [
            ['one figure', ends.slice(0, 9)],
            ['two figures', ends.slice(9)],
        ] as const)
            expect(Math.max(...seats) - Math.min(...seats), count).toBeLessThan(0.5);
    }
);

/** The rows with a figure and no picture, each kind of list that holds them, and its rows. */
type FigureList = 'plain' | 'tall' | 'options' | 'tiles';

const FIGURE_LISTS: readonly FigureList[] = ['plain', 'tall', 'options', 'tiles'];

/** A kind of list as a failure names it. */
const listName = (list: FigureList): string =>
    list === 'options' ? 'a list of options' : `a ${list} list`;

/** A title, its detail and the figure at its end, a long price first and short counts after. */
const SHOP_ROWS = [
    ['Harbor mug', 'Stoneware, holds 12 ounces', '$1,240.00'],
    ['Books', 'Paper and ebooks', '1,204'],
    ['Flip 7', 'Four players, won by Ana', '212'],
] as const;

/**
 * A row with a figure as the reference writes it: a link row, a button row and a row that leads
 * nowhere in turn, the first two ending in a sign, and in a list of options a button row with none.
 * A row given no detail holds its title and its figure alone.
 */
const pricedRow = (
    list: FigureList,
    [title, detail, figure]: readonly [string, string, string],
    at: number
): string => {
    const kind = list === 'options' ? 'button' : (['link', 'button', 'nowhere'] as const)[at % 3];
    const words =
        `<span class="dk-row-text"><span class="dk-row-title">${title}</span>` +
        `${detail && `<span class="dk-visually-hidden">,</span> <span class="dk-row-detail">${detail}</span>`}</span>` +
        `<span class="dk-visually-hidden">,</span> <span class="dk-row-figure">${figure} ` +
        `<span class="dk-visually-hidden">each</span></span>`;
    const sign = list === 'options' ? '' : '<span class="dk-row-sign" aria-hidden="true">›</span>';
    if (kind === 'link')
        return `<li><a class="dk-row" href="#p${String(at)}">${words}${sign}</a></li>`;
    if (kind === 'button')
        return `<li><button type="button" class="dk-row">${words}${sign}</button></li>`;
    return `<li><div class="dk-row">${words}</div></li>`;
};

const pricedList = (list: FigureList, rows: readonly (readonly [string, string, string])[]) =>
    `<ul class="dk-rows${list === 'plain' ? '' : ` dk-rows-${list}`}" role="list" aria-label="Shop">` +
    `${rows.map((row, at) => pricedRow(list, row, at)).join('')}</ul>`;

/**
 * What holds a shop's list: a content page, a panel, a table's cell beside a header, a popover that
 * takes its content's width, or a table's middle column, sized by its content beside a long note.
 */
const HOLDERS = {
    page: (list: string) => list,
    panel: (list: string) => `<section class="dk-panel">${list}</section>`,
    table: (list: string) =>
        '<div class="dk-table-scroll" role="region" aria-label="Shelves" tabindex="0"><table class="dk-table">' +
        '<thead><tr><th scope="col">Shelf</th><th scope="col">Items</th></tr></thead>' +
        `<tbody><tr><th scope="row">Front</th><td>${list}</td></tr></tbody></table></div>`,
    popover: (list: string) => `<div class="dk-popover" popover="manual" id="held">${list}</div>`,
    columns: (list: string) =>
        '<div class="dk-table-scroll" role="region" aria-label="Shelves" tabindex="0"><table class="dk-table">' +
        '<thead><tr><th scope="col">Shelf</th><th scope="col">Items</th><th scope="col">Notes</th></tr></thead>' +
        `<tbody><tr><th scope="row">Front</th><td>${list}</td>` +
        '<td>Restocked every Tuesday morning before the doors open</td></tr></tbody></table></div>',
} as const;

type Holder = keyof typeof HOLDERS;

const HOLDER_NAMES: readonly Holder[] = ['page', 'panel', 'table', 'popover', 'columns'];

/** A shop's list of rows with figures, in the holder given. */
const openPriced = async (
    page: Page,
    {
        list,
        width,
        dir = 'ltr',
        within = 'page',
        rows = SHOP_ROWS,
    }: {
        readonly list: FigureList;
        readonly width: number;
        readonly dir?: 'ltr' | 'rtl';
        readonly within?: Holder;
        readonly rows?: readonly (readonly [string, string, string])[];
    }
): Promise<void> => {
    await writePage(page, {
        width,
        title: 'Shop',
        body: `<main class="dk-page" dir="${dir}"><h1>Shop</h1><a href="#shop" id="before">Shop</a>${HOLDERS[within](pricedList(list, rows))}</main>`,
    });
    if (within === 'popover')
        await page.locator('#held').evaluate((popover) => {
            if (popover instanceof HTMLElement) popover.showPopover();
        });
};

/** Where each row of the shop and its parts are drawn, with its content box and direction. */
const pricedParts = (page: Page) =>
    page.locator('[aria-label="Shop"] .dk-row').evaluateAll((rows) =>
        rows.map((row) => {
            const at = (selector: string) => {
                const found = row.querySelector(selector);
                if (!found) return null;
                const { left, right, top, bottom } = found.getBoundingClientRect();
                return { left, right, top, bottom };
            };
            const style = getComputedStyle(row);
            const { left, right, top, bottom } = row.getBoundingClientRect();
            const title = row.querySelector('.dk-row-title');
            const range = document.createRange();
            if (title) range.selectNodeContents(title);
            const first = range.getClientRects()[0];
            return {
                name: title?.textContent ?? '',
                rtl: style.direction === 'rtl',
                row: { left, right, top, bottom },
                start: left + parseFloat(style.paddingLeft),
                end: right - parseFloat(style.paddingRight),
                text: at('.dk-row-text'),
                firstLine: first ? { top: first.top, bottom: first.bottom } : null,
                figure: at('.dk-row-figure'),
                sign: at('.dk-row-sign'),
            };
        })
    );

for (const list of ['plain', 'tiles'] as const)
    test(`keeps each word of a title whole beside a long figure, in a ${list} list on a 320px phone at twice the text size`, async ({
        page,
        browserName,
    }) => {
        await openPriced(page, { list, width: 320, rows: SHOP_ROWS.slice(0, 1) });
        await doubled(page, browserName, { setting: true });
        expect(await brokenWords(page, '[aria-label="Shop"] .dk-row-title')).toEqual([]);
        expect(await sideways(page)).toBe(0);
    });

/** A row's measured parts, as pricedParts reads them. */
type PricedPart = Awaited<ReturnType<typeof pricedParts>>[number];

/**
 * A figure under its row's words, adding what fails to problems: the figure ending the row, and the
 * sign, where there is one, ending it on the title's first line, so each lines up down the list.
 */
const movedUnder = (part: PricedPart, where: string, problems: string[]): void => {
    const { text, figure, sign, firstLine } = part;
    if (!text || !figure || !firstLine) {
        problems.push(`${where}, not drawn`);
        return;
    }
    check(problems, figure.top >= text.bottom - 0.5, () => `${where}, the figure beside its words`);
    for (const [name, last] of [
        ['figure', figure],
        ['sign', sign],
    ] as const) {
        if (!last) continue;
        const end = part.rtl ? part.start - last.left : last.right - part.end;
        check(
            problems,
            Math.abs(end) <= 1,
            () => `${where}, the ${name} ${end.toFixed(1)}px off the row's end`
        );
    }
    if (!sign) return;
    const middle = (sign.top + sign.bottom) / 2;
    check(
        problems,
        middle > firstLine.top && middle < firstLine.bottom,
        () => `${where}, the sign off the title's first line`
    );
    check(
        problems,
        part.rtl ? sign.right <= text.left + 0.5 : sign.left >= text.right - 0.5,
        () => `${where}, the sign over the words`
    );
};

/** A figure beside its row's words on the title's first line, adding what fails to problems. */
const besideWords = (part: PricedPart, where: string, problems: string[]): void => {
    const { text, figure, firstLine } = part;
    if (!text || !figure || !firstLine) {
        problems.push(`${where}, not drawn`);
        return;
    }
    const middle = (figure.top + figure.bottom) / 2;
    check(
        problems,
        middle > firstLine.top && middle < firstLine.bottom,
        () => `${where}, the figure off the title's first line`
    );
    check(
        problems,
        part.rtl ? figure.right <= text.left + 0.5 : figure.left >= text.right - 0.5,
        () => `${where}, the figure over its words`
    );
};

for (const width of [320, 390])
    test(`moves every figure under its words to the row's end, its sign ending the title's line, in each list on a ${String(width)}px phone at twice the text size, in both directions`, async ({
        page,
        browserName,
    }) => {
        const problems: string[] = [];
        for (const list of FIGURE_LISTS)
            for (const dir of ['ltr', 'rtl'] as const) {
                await openPriced(page, { list, width, dir });
                await doubled(page, browserName, { setting: true });
                for (const part of await pricedParts(page))
                    movedUnder(part, `${part.name} in ${listName(list)}, ${dir}`, problems);
                if ((await sideways(page)) !== 0)
                    problems.push(`${listName(list)}, ${dir}, scrolls sideways`);
            }
        expect(problems).toEqual([]);
    });

/** Counts short enough that a list sized by its content is narrower than the line. */
const COUNTS = [
    ['Books', 'Paper and ebooks', '1,204'],
    ['Music', 'Records', '87'],
] as const;

/** Titles of one word with no detail, which leave a popover sized by them no room to spare. */
const ONE_WORD_ROWS = [
    [
        ['Books', '', '1,204'],
        ['Music', '', '87'],
        ['Games', '', '212'],
    ],
    [
        ['Open', '', '12'],
        ['Late', '', '3'],
        ['Done', '', '140'],
    ],
] as const;

for (const width of [320, 390, 1280])
    test(`keeps every figure beside its title's first line at the usual text size at ${String(width)}px, in each list and every holder, in both directions`, async ({
        page,
    }) => {
        const problems: string[] = [];
        const cases = HOLDER_NAMES.flatMap((within) =>
            [SHOP_ROWS, COUNTS, ...ONE_WORD_ROWS].flatMap((rows) =>
                FIGURE_LISTS.flatMap((list) =>
                    (['ltr', 'rtl'] as const).map((dir) => ({ within, rows, list, dir }))
                )
            )
        );
        for (const { within, rows, list, dir } of cases) {
            await openPriced(page, { list, width, dir, within, rows });
            for (const part of await pricedParts(page))
                besideWords(
                    part,
                    `${part.name} in ${listName(list)}, held by ${within}, ${dir}`,
                    problems
                );
        }
        expect(problems).toEqual([]);
    });

test('names each row by its words and reaches it in the same order where its figure moves under them, at twice the text size', async ({
    page,
    browserName,
}) => {
    const reached = async (): Promise<string[]> => {
        await page.locator('#before').focus();
        const names: string[] = [];
        for (let stop = 0; stop < 2; stop += 1) {
            await page.keyboard.press(tabKey(browserName));
            names.push(
                await page.evaluate(() =>
                    (document.activeElement?.textContent ?? '').replace(/\s+/g, ' ').trim()
                )
            );
        }
        return names;
    };
    await openPriced(page, { list: 'plain', width: 320 });
    const list = page.getByRole('list', { name: 'Shop' });
    const named = await list.ariaSnapshot();
    const order = await reached();
    await doubled(page, browserName, { setting: true });
    const [first] = await pricedParts(page);
    if (!first) throw new Error('expected a row to measure');
    const problems: string[] = [];
    movedUnder(first, 'the first row', problems);
    expect(problems).toEqual([]);
    expect(await list.ariaSnapshot()).toBe(named);
    expect(await reached()).toEqual(order);
    expect(order[0]).toMatch(/^Harbor mug/);
});

/** Long figures with a sign beside short ones, as a shop's rent and stock might read. */
const LONG_FIGURES = [
    ['Harbor mug', 'Stoneware, holds 12 ounces', '$12,400.00 a month'],
    ['Shelf space', 'Front of the shop', '1,204 of 2,000'],
    ['Flip 7', 'Four players, won by Ana', '212'],
    ['Books', 'Paper and ebooks', '1,204'],
] as const;

for (const [width, scale] of [
    [390, 1.5],
    [560, 2],
] as const)
    test(`moves every figure under its words beside long figures, each title word whole, at ${String(width)}px and ${String(scale)} times the text size`, async ({
        page,
    }) => {
        const problems: string[] = [];
        for (const list of ['plain', 'tiles'] as const) {
            await openPriced(page, { list, width, rows: LONG_FIGURES });
            await textSize(page, scale);
            for (const part of await pricedParts(page))
                movedUnder(part, `${part.name} in ${listName(list)}`, problems);
            const broken = await brokenWords(page, '[aria-label="Shop"] .dk-row-title');
            if (broken.length > 0) problems.push(`${listName(list)} breaks ${broken.join(', ')}`);
        }
        expect(problems).toEqual([]);
    });

/**
 * Each kind of list the narrow screen's rule draws, by its classes and the picture its rows start
 * with, if any.
 */
const NARROW_ROWS = {
    plain: ['', ''],
    options: ['dk-rows-options', ''],
    tiles: ['dk-rows-tiles', ''],
    columns: ['dk-rows-tiles dk-rows-columns', ''],
    picture: ['', IMAGE],
    'picture tiles': ['dk-rows-tiles', IMAGE],
    'picture columns': ['dk-rows-tiles dk-rows-columns', IMAGE],
} as const;

for (const spaced of [false, true])
    test(`keeps a row with a long figure inside what holds it, the figure whole and every sign on its title's line, on a 320px phone at twice the text size${spaced ? ' with the text spaced out' : ''}`, async ({
        page,
        browserName,
    }) => {
        const problems: string[] = [];
        for (const [kind, [classes, picture]] of Object.entries(NARROW_ROWS))
            for (const within of ['page', 'panel'] as const) {
                const tiles = ['$1,240.00', '1,204 of 2,000', '212', '']
                    .map(
                        (figure, at) =>
                            `<li><a class="dk-row" href="#t${String(at)}">${picture}${wordsOf('Harbor mug')}` +
                            `${figure && `<span class="dk-row-figure">${figure}</span>`}${SIGN}</a></li>`
                    )
                    .join('');
                await writePage(page, {
                    width: 320,
                    height: 700,
                    title: 'Shop',
                    body: `<main class="dk-page"><h1>Shop</h1>${HOLDERS[within](
                        `<ul class="dk-rows ${classes}" role="list" aria-label="Shop">${tiles}</ul>`
                    )}</main>`,
                    css: spaced ? SPACED : '',
                });
                await doubled(page, browserName, { setting: true });
                const where = `${kind} in a ${within}`;
                const wide = await sideways(page);
                check(problems, wide === 0, () => `${where}, ${String(wide)}px sideways`);
                const drawn = await page.locator('[aria-label="Shop"]').evaluate((list) => {
                    const holder = (
                        list.closest('.dk-panel') ?? document.documentElement
                    ).getBoundingClientRect();
                    return [...list.querySelectorAll('.dk-row')].map((row) => {
                        const { left, right } = row.getBoundingClientRect();
                        const sign = row.querySelector('.dk-row-sign')?.getBoundingClientRect();
                        const title = document.createRange();
                        const words = row.querySelector('.dk-row-title');
                        if (words) title.selectNodeContents(words);
                        const line = title.getClientRects()[0];
                        const figure = row.querySelector('.dk-row-figure');
                        const amount = document.createRange();
                        if (figure) amount.selectNodeContents(figure);
                        // The room WCAG's spacing leaves after a line's last letter draws nothing.
                        const blank = figure
                            ? parseFloat(getComputedStyle(figure).letterSpacing)
                            : 0;
                        const ink = [...amount.getClientRects()].map((rect) => ({
                            left: rect.left,
                            right: rect.right - (blank || 0),
                        }));
                        const middle = sign ? (sign.top + sign.bottom) / 2 : Number.NaN;
                        return {
                            past: Math.max(right - holder.right, holder.left - left),
                            out: Math.max(
                                0,
                                ...ink.map((rect) => Math.max(rect.right - right, left - rect.left))
                            ),
                            signEnd: sign?.right ?? Number.NaN,
                            onTitle: Boolean(line && middle > line.top && middle < line.bottom),
                        };
                    });
                });
                check(problems, drawn.length === 4, () => `${where}, a row not drawn`);
                for (const [at, { past, out, onTitle }] of drawn.entries()) {
                    const row = `row ${String(at + 1)} of ${where}`;
                    check(problems, past <= 0.5, () => `${row}, ${past.toFixed(1)}px past it`);
                    check(problems, out <= 0.5, () => `${row}, its figure ${out.toFixed(1)}px out`);
                    check(problems, onTitle, () => `${row}, its sign off the title's line`);
                }
                const ends = drawn.map(({ signEnd }) => signEnd);
                check(
                    problems,
                    Math.max(...ends) - Math.min(...ends) <= 0.5,
                    () =>
                        `${where}, the signs end at ${ends.map((end) => end.toFixed(1)).join(', ')}`
                );
                for (const word of await brokenWords(page, '.dk-row-figure'))
                    problems.push(`${where}, the figure breaks in ${word}`);
            }
        expect(problems).toEqual([]);
    });

test("wraps a long figure under its words at a space, ending at the row's end, on a 320px phone at twice the text size", async ({
    page,
    browserName,
}) => {
    const problems: string[] = [];
    for (const list of ['plain', 'tiles'] as const) {
        await openPriced(page, { list, width: 320, rows: LONG_FIGURES });
        await doubled(page, browserName, { setting: true });
        for (const part of await pricedParts(page))
            movedUnder(part, `${part.name} in ${listName(list)}`, problems);
        const lines = await lineTops(page.locator('.dk-row-figure').first());
        check(
            problems,
            lines.length > 1,
            () => `${listName(list)}, the long figure on one line, so nothing to check`
        );
        for (const word of await brokenWords(page, '.dk-row-figure'))
            problems.push(`${listName(list)}, the figure breaks in ${word}`);
    }
    expect(problems).toEqual([]);
});

test("grows a table's column to hold a figure on a 320px phone at twice the text size", async ({
    page,
    browserName,
}) => {
    for (const list of ['plain', 'tiles'] as const) {
        await openPriced(page, { list, width: 320, within: 'columns' });
        await doubled(page, browserName, { setting: true });
        for (const { name, figure, start, end } of await pricedParts(page)) {
            if (!figure) throw new Error(`expected a figure for ${name}`);
            expect(figure.left, `${name} in ${listName(list)}`).toBeGreaterThanOrEqual(start - 0.5);
            expect(figure.right, `${name} in ${listName(list)}`).toBeLessThanOrEqual(end + 0.5);
        }
        const cut = await cutOff(page, '.dk-row-figure');
        expect(cut, listName(list)).toEqual([]);
    }
});

const TABLE_ENDS = {
    button: '<button class="dk-button" type="button">Remove</button>',
    'group of buttons':
        '<div class="dk-row-actions"><button class="dk-button" type="button">Edit</button><button class="dk-button" type="button">Remove</button></div>',
    pill: '<span class="dk-pill">In stock</span>',
} as const;

test("grows a table's column to hold what ends a row after its figure on a 320px phone at twice the text size", async ({
    page,
    browserName,
}) => {
    const problems: string[] = [];
    for (const [kind, end] of Object.entries(TABLE_ENDS)) {
        await writePage(page, {
            width: 320,
            height: 700,
            title: 'Shop',
            body:
                '<main class="dk-page"><h1>Shop</h1><div class="dk-table-scroll" role="region" aria-label="Shop" tabindex="0"><table class="dk-table"><tbody><tr><td>Mugs</td>' +
                `<td><div class="dk-row">${wordsOf('Harbor mug')}<span class="dk-row-figure">$12</span>${end}</div></td>` +
                '<td>Stoneware</td></tr></tbody></table></div></main>',
        });
        await doubled(page, browserName, { setting: true });
        const out = await page.locator('.dk-row').evaluate((row) => {
            const { left, right } = row.getBoundingClientRect();
            return [...row.querySelectorAll('.dk-row-figure, .dk-button, .dk-pill')].map((part) => {
                const box = part.getBoundingClientRect();
                return Math.max(box.right - right, left - box.left);
            });
        });
        check(problems, out.length > 1, () => `${kind}, nothing drawn after the figure`);
        for (const past of out)
            check(problems, past <= 0.5, () => `${kind}, ${past.toFixed(1)}px past its row`);
    }
    expect(problems).toEqual([]);
});

for (const spaced of [false, true])
    test(`gives words out of sight between a row's parts in a table no room, the page never scrolling sideways, on a 320px phone at twice the text size${spaced ? ' with the text spaced out' : ''}`, async ({
        page,
        browserName,
    }) => {
        const problems: string[] = [];
        for (const list of ['plain', 'tiles'] as const)
            for (const dir of ['ltr', 'rtl'] as const) {
                await openPriced(page, {
                    list,
                    width: 320,
                    within: 'columns',
                    rows: LONG_FIGURES,
                });
                // On the page itself, since a page reading left to right never scrolls to its left.
                await page.evaluate((way) => {
                    document.documentElement.dir = way;
                    document.querySelector('main')?.removeAttribute('dir');
                }, dir);
                if (spaced) await page.addStyleTag({ content: SPACED });
                await doubled(page, browserName, { setting: true });
                const past = await sideways(page);
                check(
                    problems,
                    past === 0,
                    () => `${listName(list)}, ${dir}, ${String(past)}px of sideways scroll`
                );
            }
        expect(problems).toEqual([]);
    });

/** A table wider than a phone, its last cell one row with a figure and what is written after it. */
const openEnded = (page: Page, after: string): Promise<void> =>
    writePage(page, {
        width: 320,
        title: 'Shop',
        body:
            '<main class="dk-page"><h1>Shop</h1><div class="dk-table-scroll" role="region" aria-label="Shelves" tabindex="0"><table class="dk-table"><tbody><tr><td>Unavailable</td><td>Unavailable</td>' +
            `<td><ul class="dk-rows" role="list"><li><div class="dk-row"><span class="dk-row-text"><span class="dk-row-title">Mug</span></span><span class="dk-row-figure">$12</span>${after}</div></li></ul></td>` +
            '</tr></tbody></table></div></main>',
    });

test("keeps a dialog written in a table's row inside a 320px screen at twice the text size", async ({
    page,
    browserName,
}) => {
    await openEnded(
        page,
        '<dialog class="dk-dialog" id="note"><h2>Telecommunications</h2><p>Restocked on Tuesday.</p></dialog>'
    );
    await doubled(page, browserName, { setting: true });
    const dialog = page.locator('#note');
    await dialog.evaluate((found) => {
        if (found instanceof HTMLDialogElement) found.showModal();
    });
    const { x, width } = await box(dialog);
    expect(x, 'where the dialog starts').toBeGreaterThanOrEqual(0);
    expect(x + width, 'where the dialog ends').toBeLessThanOrEqual(320);
});

test("holds the room of a copy button waiting for its script in a table's row, on a 320px phone at twice the text size", async ({
    page,
    browserName,
}) => {
    const drawn = async (waits: string) => {
        await openEnded(
            page,
            `<button type="button" class="dk-button dk-copy"${waits}>Copy the invitation</button>`
        );
        await doubled(page, browserName, { setting: true });
        return {
            row: await box(page.locator('.dk-row')),
            button: await box(page.locator('.dk-copy')),
        };
    };
    const waiting = await drawn(' hidden data-waits');
    const shown = await drawn('');
    expect(
        waiting.button.x + waiting.button.width,
        'where the waiting button ends, inside its row'
    ).toBeLessThanOrEqual(waiting.row.x + waiting.row.width);
    expect(
        Math.abs(waiting.row.width - shown.row.width),
        'how much the row grows as the button shows'
    ).toBeLessThan(0.5);
});

test("breaks a word wider than the row inside it, and keeps a badge among a row's words whole, at twice the text size on a 320px phone", async ({
    page,
    browserName,
}) => {
    for (const list of ['plain', 'tiles'] as const) {
        await openPriced(page, {
            list,
            width: 320,
            rows: [['Pneumonoultramicroscopicsilicovolcanoconiosis', 'One long word', '$9.00']],
        });
        await page
            .locator('.dk-row-title')
            .evaluate((title) =>
                title.insertAdjacentHTML('afterend', ' <span class="dk-badge">New</span>')
            );
        await doubled(page, browserName, { setting: true });
        const [part] = await pricedParts(page);
        if (!part?.text) throw new Error(`expected a row in a ${list} list`);
        expect(part.text.right, `the words in a ${list} list`).toBeLessThanOrEqual(part.end + 0.5);
        expect(await brokenWords(page, '.dk-badge'), `the badge in a ${list} list`).toEqual([]);
        expect(await sideways(page), `a ${list} list`).toBe(0);
    }
});

test("sets a figure moved under its words nearer them than the next option's title, in a list of options at twice the text size", async ({
    page,
    browserName,
}) => {
    await openPriced(page, { list: 'options', width: 320 });
    await doubled(page, browserName, { setting: true });
    const parts = await pricedParts(page);
    for (const [at, part] of parts.slice(0, -1).entries()) {
        const next = parts[at + 1];
        if (!part.text || !part.figure || !next?.text)
            throw new Error('expected options to measure');
        expect(part.figure.top - part.text.bottom, part.name).toBeLessThan(
            next.text.top - part.figure.bottom
        );
    }
});
