import { expect, type Locator, type Page, test } from '@playwright/test';

import { expectNoFindings } from './audit.js';
import {
    box,
    colorOf,
    forceColors,
    lengthOf,
    ringByKeyboard,
    sideways,
    style,
    tabKey,
    writePage,
} from './page.js';
import { bottom, items } from './rows.js';
import { lineTops, SPACED } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * A list of rows as a browser draws it: a rule between rows and none after the last, in both themes
 * and in forced colors, each row at the target or the larger one, and a row of one line no taller,
 * a link row one stop named by its words, title first, with its ring around the whole row, its
 * words on the column's line under an eyebrow, and with its end, an empty state's words and a
 * tile's edge on the lines of a page's own column marked dk-padded, its ring whole there and the
 * class drawing nothing, a button at a row's end its own stop named for what it does and to which
 * row, a long title wrapping with the end beside its first line, the end inside the row on a 320px
 * phone at twice the text size, the list saying how many rows it holds and an empty one not drawn,
 * the keyboard's order, and no audit findings in either theme. A spec beside this one, named for
 * its subject, holds each other kind of row: options, a group of buttons, tiles, pictures, marks,
 * covered cards and figures.
 */

const GAMES = [
    ['12', 'Flip 7', 'Four players, won by Ana', '212'],
    ['11', 'Skyjo', 'Three players, won by Ben', '-4'],
    [
        '10',
        'Wizard, the long game on Saturday night that ran past midnight and into the morning',
        'Five players, won by Cal',
        '180',
    ],
] as const;

const gameRows = GAMES.map(
    ([id, title, detail, score]) =>
        `<li><a class="dk-row" href="#game-${id}">` +
        `<span class="dk-row-text"><span class="dk-row-title" id="g${id}">${title}</span>` +
        `<span class="dk-visually-hidden">,</span> ` +
        `<span class="dk-row-detail" id="g${id}-d">${detail}</span></span>` +
        `<span class="dk-visually-hidden">,</span> ` +
        `<span class="dk-row-figure" id="g${id}-s">${score} <span class="dk-visually-hidden">points</span></span>` +
        `<span class="dk-row-sign" aria-hidden="true">›</span></a></li>`
).join('');

const playerRows = ['Ana', 'Ben']
    .map(
        (name) =>
            `<li><div class="dk-row"><span class="dk-row-text"><span class="dk-row-title">${name}</span>` +
            `<span class="dk-row-detail">Played 12 games</span></span>` +
            `<button type="button" class="dk-button dk-button-text">Remove <span class="dk-visually-hidden">${name}</span></button></div></li>`
    )
    .join('');

const open = async (
    page: Page,
    {
        width = 390,
        theme = 'light',
        tall = false,
    }: { readonly width?: number; readonly theme?: 'light' | 'dark'; readonly tall?: boolean } = {}
): Promise<void> => {
    await writePage(page, {
        width,
        theme,
        title: 'History',
        body:
            `<main><h1>History</h1><ul class="dk-rows${tall ? ' dk-rows-tall' : ''}" role="list" aria-label="Games">${gameRows}</ul>` +
            `<h2>Players</h2><ul class="dk-rows" role="list" aria-label="Players">${playerRows}</ul>` +
            '<ul class="dk-rows" role="list" aria-label="Places"><li><a class="dk-row" href="#home" id="one-line">' +
            '<span class="dk-row-text"><span class="dk-row-title">Home</span></span></a></li></ul>' +
            '<ul class="dk-rows" role="list" aria-label="Nothing yet" id="empty">\n    \n</ul></main>',
    });
};

const games = (page: Page): Locator => page.getByRole('list', { name: 'Games' });

/** The rule above each row and below it, as drawn. */
const rules = (page: Page) =>
    items(games(page)).evaluateAll((rows) =>
        rows.map((row) => {
            const drawn = getComputedStyle(row);
            return [drawn.borderTopStyle, drawn.borderBottomStyle];
        })
    );

/** A rule between rows and none after the last. */
const RULES = [
    ['none', 'none'],
    ['solid', 'none'],
    ['solid', 'none'],
];

test(
    'draws a rule between rows and none after the last, in both themes and forced colors',
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        for (const theme of ['light', 'dark'] as const) {
            await open(page, { theme });
            expect(await rules(page), theme).toEqual(RULES);
        }
        // Forced colors where an engine draws them, the rule in the system's text, so it is seen.
        if (browserName !== 'webkit') {
            await forceColors(page);
            await open(page);
            expect(await rules(page), 'forced colors').toEqual(RULES);
            expect(
                await items(games(page))
                    .nth(1)
                    .evaluate((row) => getComputedStyle(row).borderTopColor)
            ).toBe(await colorOf(page, 'CanvasText'));
        }
    }
);

test(
    'draws each row at the target, and the larger target in a tall list',
    { tag: '@no-webkit' },
    async ({ page }) => {
        for (const [tall, least] of [
            [false, 44],
            [true, 56],
        ] as const) {
            await open(page, { tall });
            for (const row of await games(page).locator('.dk-row').all()) {
                expect(
                    (await box(row, 'a row')).height,
                    `tall: ${String(tall)}`
                ).toBeGreaterThanOrEqual(least);
            }
        }
    }
);

test(
    'stands a tall row of a title alone at the larger target, and one with a detail and a button at least as tall, its button in the middle',
    { tag: '@no-webkit' },
    async ({ page }) => {
        // The game rows above stand past the larger target on their two lines alone, so these rows
        // are what the tall rule holds up: one of a title alone, and one with a detail and a
        // button at its end, as a list of players is.
        for (const width of [390, 1280]) {
            await writePage(page, {
                width,
                title: 'Players',
                body:
                    '<main><h1>Players</h1><ul class="dk-rows dk-rows-tall" role="list" aria-label="Players">' +
                    '<li><a class="dk-row" href="#ana"><span class="dk-row-text"><span class="dk-row-title">Ana</span></span>' +
                    '<span class="dk-row-sign" aria-hidden="true">›</span></a></li>' +
                    '<li><div class="dk-row"><span class="dk-row-text"><span class="dk-row-title">Ben</span>' +
                    '<span class="dk-row-detail">Played 9 games</span></span>' +
                    '<button type="button" class="dk-button dk-button-text">Remove <span class="dk-visually-hidden">Ben</span></button></div></li>' +
                    '</ul></main>',
            });
            const rows = page.getByRole('list', { name: 'Players' }).locator('.dk-row');
            const alone = await box(rows.nth(0), 'the row of a title alone');
            expect(alone.height, `${String(width)}, a title alone`).toBeCloseTo(56, 0);
            const both = await box(rows.nth(1), 'the row with a detail and a button');
            expect(both.height, `${String(width)}, a detail and a button`).toBeGreaterThanOrEqual(
                56
            );
            const button = await box(rows.nth(1).getByRole('button'), 'the button');
            expect(
                Math.abs(button.y + button.height / 2 - (both.y + both.height / 2)),
                `${String(width)}, the button in the middle`
            ).toBeLessThanOrEqual(1);
        }
    }
);

test('makes a link row one stop named by its words, title first, with its ring around the whole row', async ({
    page,
    browserName,
}) => {
    await open(page);
    const link = games(page).getByRole('link').first();
    // A comma between the parts, with the space a browser may put before it, which is not read.
    await expect(link).toHaveAccessibleName(/^Flip 7 ?, Four players, won by Ana ?, 212 points$/);
    // A chevron says it leads somewhere, and is passed over by a screen reader.
    const sign = link.locator('.dk-row-sign');
    await expect(sign).toBeVisible();
    await expect(sign).toHaveAttribute('aria-hidden', 'true');
    // It sits at the row's end, after the figure.
    expect((await box(sign, 'the sign')).x).toBeGreaterThan(
        (await box(link.locator('.dk-row-figure'), 'the figure')).x
    );
    await page.keyboard.press(tabKey(browserName));
    await expect(link).toBeFocused();
    const ring = await style(link, 'outline-style', 'outline-offset', 'outline-width');
    expect(ring['outline-style']).toBe('solid');
    expect(parseFloat(ring['outline-offset'] ?? '')).toBe(-parseFloat(ring['outline-width'] ?? ''));
    // The link is the row, as wide as its item on a page with no padding of its own.
    const row = await box(link, 'the row');
    const item = await box(items(games(page)).first(), 'the item');
    expect([row.x, row.width]).toEqual([item.x, item.width]);
});

test("makes a button at a row's end its own stop, named for what it does and to which row", async ({
    page,
    browserName,
}) => {
    await open(page);
    const players = page.getByRole('list', { name: 'Players' });
    await expect(players.getByRole('button')).toHaveText(['Remove Ana', 'Remove Ben']);
    await expect(players.getByRole('button', { name: 'Remove Ana' })).toBeVisible();
    // The keyboard goes through every game, then each player's button, and nothing else.
    const reached: string[] = [];
    for (let stop = 0; stop < GAMES.length + 2; stop += 1) {
        await page.keyboard.press(tabKey(browserName));
        reached.push(
            await page.evaluate(
                () =>
                    document.activeElement?.querySelector('[id]')?.id ??
                    document.activeElement?.textContent ??
                    ''
            )
        );
    }
    expect(reached).toEqual(['g12', 'g11', 'g10', 'Remove Ana', 'Remove Ben']);
});

test(
    'wraps a long title, and keeps the end beside its first line',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page, { width: 320 });
        const title = page.locator('#g10');
        expect((await lineTops(title)).length).toBeGreaterThan(1);
        // The first line's box, which the end stands beside.
        const first = await title.evaluate((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            const { y, height } = range.getClientRects()[0] ?? { y: 0, height: 0 };
            return { y, height };
        });
        const end = await box(page.locator('#g10-s'), 'the figure');
        const middle = end.y + end.height / 2;
        expect(middle).toBeGreaterThanOrEqual(first.y);
        expect(middle).toBeLessThanOrEqual(bottom(first));
        // The row grew to hold the title, and nothing runs past the screen.
        expect(bottom(await box(page.locator('#g10-d'), 'the detail'))).toBeLessThanOrEqual(
            bottom(await box(items(games(page)).nth(2), 'the row'))
        );
        expect(await sideways(page)).toBe(0);
    }
);

test(
    'lines a row of one line up in the middle of its height, and its figures in one width',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page);
        const row = await box(page.locator('#one-line'), 'the row');
        const text = await box(page.locator('#one-line .dk-row-text'), 'the text');
        expect(row.height).toBeGreaterThan(text.height + 8);
        expect(Math.abs(text.y - row.y - (bottom(row) - bottom(text)))).toBeLessThanOrEqual(1);
        expect(await style(page.locator('#g12-s'), 'font-variant-numeric', 'text-align')).toEqual({
            'font-variant-numeric': 'tabular-nums',
            'text-align': 'end',
        });
    }
);

test(
    'says how many rows a list holds, and draws an empty list not at all',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page);
        await expect(items(games(page))).toHaveCount(GAMES.length);
        // Not drawn, though a line break sits in it, and so not a list a screen reader finds.
        expect((await style(page.locator('#empty'), 'display'))['display']).toBe('none');
        await expect(page.getByRole('list', { name: 'Nothing yet' })).toHaveCount(0);
    }
);

test('keeps a row with a button as tall as one without, the button in the middle and every ring off the words', async ({
    page,
}) => {
    await open(page);
    const player = page.getByRole('list', { name: 'Players' }).locator('.dk-row').first();
    const game = games(page).locator('.dk-row').first();
    const button = await box(player.getByRole('button'), 'the button');
    const held = await box(player, 'the row');
    expect(held.height).toBeLessThanOrEqual((await box(game, 'a game')).height + 2);
    expect(Math.abs(button.y - held.y - (bottom(held) - bottom(button)))).toBeLessThanOrEqual(1);
    // The row's words start past the room a ring drawn inside it takes.
    const ring = await style(game, 'outline-width', 'outline-offset', 'padding-left');
    expect(parseFloat(ring['padding-left'] ?? '')).toBeGreaterThanOrEqual(4);
});

for (const theme of ['light', 'dark'] as const) {
    test(`has no audit findings in the ${theme} theme`, { tag: '@no-webkit' }, async ({ page }) => {
        await open(page, { theme });
        await expectNoFindings(page);
    });
}

test(
    "starts a row's words on the column's line in what pads, and keeps it inside a bare page",
    { tag: '@no-webkit' },
    async ({ page }) => {
        const list = `<p class="dk-eyebrow" id="eyebrow">Recent</p><ul class="dk-rows" role="list" aria-label="Games">${gameRows}</ul>`;
        for (const [name, body] of [
            ['an explainer', `<main class="dk-explainer"><h1>History</h1>${list}</main>`],
            ['a panel', `<main><h1>History</h1><div class="dk-panel">${list}</div></main>`],
            [
                "an app's body",
                `<div class="dk-app"><main class="dk-app-body"><h1>History</h1>${list}</main></div>`,
            ],
        ] as const) {
            await writePage(page, { width: 320, title: 'History', body });
            const eyebrow = await box(page.locator('#eyebrow'), 'the eyebrow');
            const title = await box(page.locator('#g12'), "a row's title");
            expect(title.x, name).toBeCloseTo(eyebrow.x, 0);
            expect(await sideways(page), name).toBe(0);
        }
        // At a page's bare edge, and in a table's cell, the row stays inside, so nothing scrolls
        // sideways and its whole ring shows.
        for (const [name, body] of [
            ['a bare page', `<main>${list}</main>`],
            [
                "a table's cell",
                `<div class="dk-table-scroll" role="region" aria-label="Games" tabindex="0"><table class="dk-table"><tbody><tr><td><ul class="dk-rows" role="list" aria-label="Games">${gameRows}</ul></td></tr></tbody></table></div>`,
            ],
        ] as const) {
            await writePage(page, { width: 320, title: 'History', body });
            expect(await sideways(page), name).toBe(0);
            const row = await box(page.getByRole('link').first(), 'the row');
            const item = await box(page.locator('.dk-rows > li').first(), 'the item');
            expect([row.x, row.width], name).toEqual([item.x, item.width]);
            if (name === "a table's cell")
                expect(
                    await page
                        .locator('.dk-table-scroll')
                        .evaluate((frame) => frame.scrollWidth - frame.clientWidth),
                    name
                ).toBe(0);
        }
    }
);

/** A page's own column, padded in its own sheet and marked as padded or not. */
const COLUMN_CSS =
    '.results { padding-inline: var(--dk-space-4-held); } .clips { overflow: hidden; }';

/** A row, a list of tiles and an empty state in a page's own padded column, after a heading. */
const column = (marked: boolean, clips = false): string =>
    `<main class="results${marked ? ' dk-padded' : ''}${clips ? ' clips' : ''}">` +
    `<h1 id="heading">Results</h1>` +
    `<ul class="dk-rows" role="list" aria-label="Games">${gameRows}</ul>` +
    '<ul class="dk-rows dk-rows-tiles" role="list" aria-label="Places"><li><a class="dk-row" href="#home">' +
    '<span class="dk-row-text"><span class="dk-row-title">Home</span></span>' +
    '<span class="dk-row-sign" aria-hidden="true">›</span></a></li></ul>' +
    '<div class="dk-empty"><p id="nothing">No games match.</p>' +
    '<button type="button" class="dk-button">Clear all filters</button></div></main>';

/**
 * Where each part starts and ends along the line, as the writing runs, measured from the column's
 * start and end lines inside its padding, a word by its glyphs and a box by its edge.
 */
const alongColumn = (page: Page) =>
    page.evaluate(() => {
        const rtl = getComputedStyle(document.documentElement).direction === 'rtl';
        const main = document.querySelector('main');
        if (!main) throw new Error('expected the column');
        const drawn = main.getBoundingClientRect();
        const kept = getComputedStyle(main);
        const left = drawn.left + main.clientLeft + parseFloat(kept.paddingLeft);
        const right =
            drawn.right - parseFloat(kept.borderRightWidth) - parseFloat(kept.paddingRight);
        const [start, end] = rtl ? [right, left] : [left, right];
        const words = (selector: string): DOMRect => {
            const found = document.querySelector(selector);
            if (!found) throw new Error(`expected ${selector}`);
            const range = document.createRange();
            range.selectNodeContents(found);
            return range.getBoundingClientRect();
        };
        const edge = (selector: string): DOMRect => {
            const found = document.querySelector(selector);
            if (!found) throw new Error(`expected ${selector}`);
            return found.getBoundingClientRect();
        };
        // How far in from the start line a part starts, and in from the end line it ends.
        const fromStart = (rect: DOMRect) => (rtl ? start - rect.right : rect.left - start);
        const fromEnd = (rect: DOMRect) => (rtl ? rect.left - end : end - rect.right);
        return {
            heading: fromStart(words('#heading')),
            title: fromStart(words('#g12')),
            figure: fromEnd(edge('#g12-s')),
            sign: fromEnd(edge('a[href="#game-12"] .dk-row-sign')),
            nothing: fromStart(words('#nothing')),
            button: fromStart(edge('.dk-empty .dk-button')),
            tileStart: fromStart(edge('a[href="#home"]')),
            tileEnd: fromEnd(edge('a[href="#home"]')),
        };
    });

test("starts a row's words and an empty state's on the line of a page's own column marked dk-padded, with the row's end on its end line", async ({
    page,
    browserName,
}) => {
    for (const spacing of ['', SPACED])
        for (const dir of ['ltr', 'rtl'] as const)
            for (const width of [320, 1280]) {
                const at = `${dir} at ${String(width)}px${spacing ? ' under the text spacing' : ''}`;
                await writePage(page, {
                    width,
                    title: 'Results',
                    css: COLUMN_CSS + spacing,
                    body: column(true),
                });
                await page.evaluate((way) => {
                    document.documentElement.dir = way;
                }, dir);
                const parts = await alongColumn(page);
                for (const part of ['heading', 'title', 'nothing', 'button', 'tileStart'] as const)
                    expect.soft(parts[part], `${part}, ${at}`).toBeCloseTo(0, 0);
                // The sign ends the row on the column's end line, the figure just before it.
                expect.soft(parts.sign, `the sign, ${at}`).toBeCloseTo(0, 0);
                expect.soft(parts.figure, `the figure, ${at}`).toBeGreaterThan(0);
                expect.soft(parts.tileEnd, `the tile's end, ${at}`).toBeCloseTo(0, 0);
                expect(await sideways(page), at).toBe(0);
            }
    // At twice the text size, last, since the size stays with the page from here on.
    for (const dir of ['ltr', 'rtl'] as const) {
        await writePage(page, {
            width: 320,
            title: 'Results',
            css: COLUMN_CSS,
            body: column(true),
        });
        await page.evaluate((way) => {
            document.documentElement.dir = way;
        }, dir);
        await doubled(page, browserName);
        const parts = await alongColumn(page);
        for (const part of [
            'heading',
            'title',
            'sign',
            'nothing',
            'button',
            'tileStart',
            'tileEnd',
        ] as const)
            expect.soft(parts[part], `${part}, ${dir} at twice the text size`).toBeCloseTo(0, 0);
        // On so narrow a screen the figure has a line of its own under the words and ends the row as
        // the sign does. Only Chromium's text size reaches the query that moves it.
        const figure = expect.soft(parts.figure, `the figure, ${dir} at twice the text size`);
        if (browserName === 'chromium') figure.toBeCloseTo(0, 0);
        else figure.toBeGreaterThan(0);
        expect(await sideways(page), dir).toBe(0);
    }
});

test("keeps a row's whole ring and target in a page's own column marked dk-padded, in forced colors and where the column clips", async ({
    page,
    browserName,
}) => {
    await writePage(page, { width: 390, title: 'Results', css: COLUMN_CSS, body: column(false) });
    const unmarked = await box(page.locator('a[href="#game-12"]'), 'the row unmarked');
    for (const [name, clips, forced] of [
        ['a column that clips its overflow', true, false],
        ['forced colors', false, true],
    ] as const) {
        await writePage(page, {
            width: 390,
            title: 'Results',
            css: COLUMN_CSS,
            body: column(true, clips),
        });
        await forceColors(page, forced);
        expect((await alongColumn(page)).title, name).toBeCloseTo(0, 0);
        // The row as tall as anywhere else, and wider by the room it reaches into on each side.
        const row = await box(page.locator('a[href="#game-12"]'), 'the row');
        expect(row.height, name).toBeCloseTo(unmarked.height, 0);
        expect(row.height, name).toBeGreaterThanOrEqual(await lengthOf(page, 'var(--dk-target)'));
        const room = await lengthOf(page, 'calc(var(--dk-ring-width) + var(--dk-ring-offset))');
        expect(row.width, name).toBeCloseTo(unmarked.width + 2 * room, 0);
        for (const selector of ['a[href="#game-12"]', 'a[href="#home"]', '.dk-empty .dk-button']) {
            const control = page.locator(selector);
            await ringByKeyboard(control, browserName);
            // The ring's outer edge, past the control's by its offset and width, in the padding.
            const ring = await control.evaluate((element) => {
                const kept = getComputedStyle(element);
                const past = parseFloat(kept.outlineOffset) + parseFloat(kept.outlineWidth);
                const drawn = element.getBoundingClientRect();
                const main = element.closest('main');
                if (!main) throw new Error('expected the column');
                const holder = main.getBoundingClientRect();
                const sides = getComputedStyle(main);
                return {
                    style: kept.outlineStyle,
                    left: drawn.left - past - (holder.left + parseFloat(sides.borderLeftWidth)),
                    right: holder.right - parseFloat(sides.borderRightWidth) - (drawn.right + past),
                };
            });
            const where = `${selector}, ${name}`;
            expect(ring.style, where).not.toBe('none');
            expect(ring.left, where).toBeGreaterThanOrEqual(-0.5);
            expect(ring.right, where).toBeGreaterThanOrEqual(-0.5);
        }
        expect(await sideways(page), name).toBe(0);
    }
});

test("reaches a row past a plain box of the page's own inside a column marked dk-padded, as far as past the column", async ({
    page,
}) => {
    for (const dir of ['ltr', 'rtl'] as const) {
        await writePage(page, {
            width: 390,
            title: 'Results',
            css: `${COLUMN_CSS} .side { display: block; }`,
            body: `<main class="results dk-padded"><aside class="side" aria-label="Recent"><ul class="dk-rows" role="list" aria-label="Games">${gameRows}</ul></aside></main>`,
        });
        await page.evaluate((way) => {
            document.documentElement.dir = way;
        }, dir);
        const room = await lengthOf(page, 'calc(var(--dk-ring-width) + var(--dk-ring-offset))');
        const side = await box(page.locator('.side'), 'the box');
        const row = await box(page.locator('a[href="#game-12"]'), 'the row');
        // The row reaches past the box's edges by the ring's room, into what stands beside it.
        expect(row.x, dir).toBeCloseTo(side.x - room, 0);
        expect(row.x + row.width, dir).toBeCloseTo(side.x + side.width + room, 0);
    }
});

test('sets no padding, margin or ground on a column marked dk-padded', async ({ page }) => {
    await writePage(page, {
        width: 390,
        title: 'Results',
        css: COLUMN_CSS,
        body: '<main class="results"><p>Results</p></main><div id="bare"><p>Results</p></div>',
    });
    const drawn = await page.evaluate(() =>
        ['main', '#bare'].map((selector) => {
            const element = document.querySelector(selector);
            if (!element) throw new Error(`expected ${selector}`);
            const read = () => {
                const kept = getComputedStyle(element);
                return ['top', 'right', 'bottom', 'left']
                    .flatMap((side) => [`margin-${side}`, `padding-${side}`])
                    .concat(['background-color', 'background-image'])
                    .map((name) => `${name} ${kept.getPropertyValue(name)}`);
            };
            const before = read();
            element.classList.add('dk-padded');
            return [before, read()];
        })
    );
    for (const [before, after] of drawn) expect(after).toEqual(before);
});

test(
    'draws a row of one line at the target tall, no taller',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page);
        expect((await box(page.locator('#one-line'), 'a row of one line')).height).toBeCloseTo(
            44,
            0
        );
    }
);

test(
    "keeps a row's end inside the row on a 320px phone at twice the text size",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page, { width: 320 });
        await textSize(page, 2);
        // A title of one word too long for the row, which has to break inside it.
        await page.locator('#g11').evaluate((title) => {
            title.textContent = 'Skyjochampionshipfinal';
        });
        for (const row of await page.locator('.dk-row').all()) {
            const drawn = await box(row, 'a row');
            for (const end of await row.locator('.dk-row-figure, .dk-row-sign, .dk-button').all()) {
                const at = await box(end, "the row's end");
                expect(at.x + at.width).toBeLessThanOrEqual(drawn.x + drawn.width + 0.5);
            }
        }
        expect(await sideways(page)).toBe(0);
    }
);
