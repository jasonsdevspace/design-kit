import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import {
    coveredCard,
    rowsOptions,
    tileActions,
    tileCards,
    tilePicturesFlush,
} from '../examples/examples.js';
import { cellRows } from './cell-rows.js';
import {
    box,
    colorOf,
    contrast,
    forceColors,
    groundOf,
    lengthOf,
    ringByKeyboard,
    servePage,
    shadowOf,
    sideways,
    style,
    tabKey,
    writePage,
} from './page.js';
import { brokenWords, cutOff, lineTops, SPACED } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * A list of rows as a browser draws it: a rule between rows and none after the last, in both themes
 * and in forced colors, each row at the target or the larger one, and a row of one line no taller,
 * a link row one stop named by its words, title first, with its ring around the whole row, its
 * words on the column's line under an eyebrow, and with its end, an empty state's words and a
 * tile's edge on the lines of a page's own column marked dk-padded, its ring whole there and the
 * class drawing nothing, a button at a row's end its own stop named for what it does and to which
 * row, a long title wrapping with the end beside its first line, the end inside the row on a 320px
 * phone at twice the text size, a group of buttons at a row's end beside its text and under it at
 * twice the text size with the title on one line, reached in order by the keyboard, the list saying
 * how many rows it holds and an empty one not drawn, the keyboard's order, and no audit findings in
 * either theme. A list of tiles draws each link on the ground its page sets, or the surface with
 * none, a gap and an edge apart and inside the column of an app's body, with the row's sign, press
 * and ring, a page's shadow only where it sets one, the larger target with its detail inside it at
 * twice the text size, its edge in forced colors, an empty list not at all, a long detail wrapped
 * pretty, its last line holding more than one word, and no audit findings in either theme with its
 * grounds set, and its words at 4.5 to 1 and its sign and ring at 3 to 1 on each of them and on the
 * surface. A list of options draws each row, a button row's included, across its column in the
 * accent with no rule between them, a count in the muted color, a title underlined and a ring
 * inside after the keyboard, each named by its words, and no audit findings with its words at 4.5
 * to 1 on the page and in a panel. A button row is as wide as a link row in a plain list and in a
 * table's cell, in the links' color in forced colors, underlined under a pointer and a press,
 * ringed outside as a tile, and drawn off, with no underline, when disabled or marked so. A picture
 * runs to its tile's top and sides where the list asks for it, at the tile's inner corners, with
 * the words still in the tile's padding and the ring whole, and tiles stand apart by the gap a page
 * sets. A row with a figure and no picture keeps its figure beside its title's first line at the
 * usual text size in every holder but a table's cell on a phone, a popover sized by its content
 * included, and at a large text size on a phone moves it to a full line under its words, its sign
 * at the end of the title's line, every row of the list at once and beside a long figure too, each
 * word of the title whole and its name and keyboard order unchanged. There no row reaches past
 * what holds it at the spacing WCAG asks a page to allow, a figure breaks only at a space, and the
 * signs line up down the list, on a row with no figure too. In a table there, words out of sight
 * between a row's parts take no room, a dialog written in a row stays inside the screen, and a copy
 * button waiting for its script keeps its room. In a table's cell on a screen 18 to 40 times the
 * text size wide, a figure stands beside its title or wholly under the words, every word whole
 * where the column is wide enough for it and the figures with a sign ending on one edge, an amount
 * wider than its cell starts inside its row, its sign clear of its digits, and a sign stays on the
 * line of the pill or badge before it. From 40 up no figure there is under its words.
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
const items = (list: Locator): Locator => list.getByRole('listitem');

/** Where a drawn element ends, down the page. */
const bottom = (drawn: { y: number; height: number }): number => drawn.y + drawn.height;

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

/** A link row with a count at its end, as a list of options writes it. */
const optionLink = (name: string, count: string): string =>
    `<li><a class="dk-row" href="#${name.toLowerCase()}">` +
    `<span class="dk-row-text"><span class="dk-row-title">${name}</span></span>` +
    `<span class="dk-visually-hidden">,</span> ` +
    `<span class="dk-row-figure">${count} <span class="dk-visually-hidden">results</span></span></a></li>`;

/** A button row with a summary under its title. */
const optionButton = (name: string, summary: string): string =>
    `<li><button type="button" class="dk-row"><span class="dk-row-text">` +
    `<span class="dk-row-title">${name}</span><span class="dk-visually-hidden">,</span> ` +
    `<span class="dk-row-detail">${summary}</span></span></button></li>`;

/**
 * A page column holding a list of options, two links with counts and a button with a summary, and
 * a plain list of rows holding a button row and a link row.
 */
const OPTIONS_PAGE =
    '<main class="dk-page"><h1>Results</h1>' +
    '<ul class="dk-rows dk-rows-options" role="list" aria-label="Options">' +
    optionLink('Books', '1,204') +
    optionLink('Music', '87') +
    optionButton('Boost new books', 'Raises books from this year by two') +
    '</ul>' +
    '<ul class="dk-rows" role="list" aria-label="Plain">' +
    optionButton('Pin a book', 'Keeps it at the top') +
    optionLink('Films', '310') +
    '</ul></main>';

test('draws a list of options across its column in the accent, underlined after the keyboard', async ({
    page,
    browserName,
}) => {
    for (const [width, scale] of [
        [320, 1],
        [1280, 1],
        [1280, 2],
    ] as const) {
        const at = `${String(width)} at ${String(scale)}x`;
        await writePage(page, { width, title: 'Results', body: OPTIONS_PAGE });
        if (scale === 2) await doubled(page, browserName);
        const target = await lengthOf(page, 'var(--dk-target)');
        // Each row, a button's included, is as wide as the link row in its list, and a target.
        for (const name of ['Options', 'Plain']) {
            const list = page.getByRole('list', { name });
            const link = await box(list.locator('a.dk-row').first(), 'the link row');
            for (const row of await list.locator('.dk-row').all()) {
                const drawn = await box(row, 'a row');
                expect(drawn.x, `${at}, ${name}, where a row starts`).toBeCloseTo(link.x, 1);
                expect(drawn.width, `${at}, ${name}, a row's width`).toBeCloseTo(link.width, 1);
                expect(drawn.width, `${at}, ${name}`).toBeGreaterThanOrEqual(24);
                expect(drawn.height, `${at}, ${name}`).toBeGreaterThanOrEqual(Math.max(24, target));
            }
        }
        const options = page.getByRole('list', { name: 'Options' });
        // No rule runs between options.
        expect(
            await items(options).evaluateAll((rows) =>
                rows.map((row) => getComputedStyle(row).borderTopStyle)
            ),
            `${at}, the rules between options`
        ).toEqual(['none', 'none', 'none']);
        // The words are in the accent, and a count at a row's end in the muted color.
        const accent = await colorOf(page, 'var(--dk-accent)');
        const muted = await colorOf(page, 'var(--dk-muted)');
        for (const row of await options.locator('.dk-row').all()) {
            await expect(row, `${at}, an option's color`).toHaveCSS('color', accent);
        }
        for (const figure of await options.locator('.dk-row-figure').all()) {
            await expect(figure, `${at}, a count's color`).toHaveCSS('color', muted);
        }
        // Reached by the keyboard, an option's title is underlined and its ring drawn inside it.
        for (const row of await options.locator('.dk-row').all()) {
            await ringByKeyboard(row, browserName);
            expect(
                (await style(row.locator('.dk-row-title'), 'text-decoration-line'))[
                    'text-decoration-line'
                ],
                `${at}, a title reached by the keyboard`
            ).toBe('underline');
            const ring = await style(row, 'outline-style', 'outline-offset', 'outline-width');
            expect(ring['outline-style'], `${at}, an option's ring`).toBe('solid');
            expect(parseFloat(ring['outline-offset'] ?? ''), `${at}, the ring inside`).toBe(
                -parseFloat(ring['outline-width'] ?? '')
            );
        }
        // A button row in a plain list keeps its ring inside it too.
        const plain = page.getByRole('list', { name: 'Plain' }).getByRole('button');
        await ringByKeyboard(plain, browserName);
        const ring = await style(plain, 'outline-style', 'outline-offset', 'outline-width');
        expect(ring['outline-style'], `${at}, a plain button row's ring`).toBe('solid');
        expect(parseFloat(ring['outline-offset'] ?? ''), `${at}, the ring inside`).toBe(
            -parseFloat(ring['outline-width'] ?? '')
        );
    }
    // A button row acts on Enter and on Space, as a button does.
    const button = page.getByRole('list', { name: 'Options' }).getByRole('button');
    await button.evaluate((element) => {
        element.addEventListener('click', () => {
            element.dataset['pressed'] = String(Number(element.dataset['pressed'] ?? '0') + 1);
        });
    });
    await ringByKeyboard(button, browserName);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await expect(button).toHaveAttribute('data-pressed', '2');
});

test('names an option by its title and its count or summary', async ({ page }) => {
    await writePage(page, {
        title: 'Results',
        body: `<main class="dk-page"><h1>Results</h1>${renderToStaticMarkup(rowsOptions)}</main>`,
    });
    // A comma between the parts, with the space a browser may put before it, which is not read.
    await expect(
        page
            .getByRole('list', { name: 'Categories' })
            .getByRole('link', { name: /^Books ?, 1,204 results$/ })
    ).toBeVisible();
    await expect(
        page.getByRole('list', { name: 'Rules that apply' }).getByRole('button', {
            name: /^Boost new books ?, Raises books from this year by two$/,
        })
    ).toBeVisible();
});

test("draws a button row in the links' color in forced colors, as the link rows beside it", async ({
    page,
    browserName,
}) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colors to draw');
    await forceColors(page);
    await writePage(page, { title: 'Results', body: OPTIONS_PAGE });
    const links = await colorOf(page, 'LinkText');
    for (const name of ['Options', 'Plain']) {
        const list = page.getByRole('list', { name });
        await expect(list.getByRole('link').first(), name).toHaveCSS('color', links);
        await expect(list.getByRole('button'), name).toHaveCSS('color', links);
    }
});

/** Button rows a visitor cannot use, disabled and marked aria-disabled, in each kind of list. */
const OFF_PAGE =
    '<main class="dk-page"><h1>Results</h1>' +
    '<ul class="dk-rows dk-rows-options" role="list" aria-label="Options">' +
    optionLink('Books', '1,204') +
    optionButton('Boost new books', 'Raises books from this year by two').replace(
        '<button',
        '<button disabled'
    ) +
    optionButton('Hide old books', 'Lowers books from before 1990').replace(
        '<button',
        '<button aria-disabled="true"'
    ) +
    '</ul><ul class="dk-rows" role="list" aria-label="Plain">' +
    optionButton('Pin a book', 'Keeps it at the top').replace('<button', '<button disabled') +
    '</ul></main>';

test('draws a button row that is off as an off button is, with no underline under a pointer or a press', async ({
    page,
    browserName,
}) => {
    await writePage(page, { title: 'Results', body: OFF_PAGE });
    const muted = await colorOf(page, 'var(--dk-muted)');
    for (const row of await page.locator('button.dk-row').all()) {
        await expect(row).toHaveCSS('color', muted);
        await expect(row).toHaveCSS('cursor', 'default');
        const title = row.locator('.dk-row-title');
        const drawn = await box(row, 'an off row');
        await page.mouse.move(drawn.x + 20, drawn.y + 10);
        await expect(title, 'under a pointer').toHaveCSS('text-decoration-line', 'none');
        await page.mouse.down();
        await expect(title, 'pressed').toHaveCSS('text-decoration-line', 'none');
        await page.mouse.up();
    }
    // The one marked aria-disabled keeps its stop, with no underline after the keyboard.
    const marked = page.getByRole('button', { name: /^Hide old books/ });
    await ringByKeyboard(marked, browserName);
    await expect(marked.locator('.dk-row-title')).toHaveCSS('text-decoration-line', 'none');
    if (browserName !== 'webkit') {
        await forceColors(page);
        const gray = await colorOf(page, 'GrayText');
        for (const row of await page.locator('button.dk-row').all())
            await expect(row, 'forced colors').toHaveCSS('color', gray);
    }
});

test('fills a table cell with a button row, as a link row fills one', async ({ page }) => {
    const cell = (row: string) => `<tr><th scope="row">Rule</th><td>${row}</td></tr>`;
    await writePage(page, {
        title: 'Rules',
        body:
            '<main class="dk-page"><h1>Rules</h1><div class="dk-table-scroll"><table class="dk-table">' +
            `<tbody>${cell(optionLink('Books', '1,204').replace(/<\/?li>/g, ''))}` +
            `${cell(optionButton('Boost new books', 'Raises books').replace(/<\/?li>/g, ''))}</tbody>` +
            '</table></div></main>',
    });
    const link = await box(page.locator('a.dk-row'), 'the link row');
    const button = await box(page.locator('button.dk-row'), 'the button row');
    expect([button.x, button.width]).toEqual([link.x, link.width]);
});

test("rings a button tile outside it, as a link tile's ring is", async ({ page, browserName }) => {
    await writePage(page, {
        width: 390,
        title: 'Play',
        body:
            '<main><h1>Play</h1><ul class="dk-rows dk-rows-tiles" role="list" aria-label="Play">' +
            optionLink('Flip 7', '3') +
            optionButton('Skyjo', 'In play') +
            '</ul></main>',
    });
    const tiles = page.getByRole('list', { name: 'Play' });
    const ringOf = async (tile: Locator) => {
        await ringByKeyboard(tile, browserName);
        return style(tile, 'outline-offset', 'scroll-margin-top');
    };
    const link = await ringOf(tiles.getByRole('link'));
    expect(parseFloat(link['outline-offset'] ?? '')).toBeGreaterThan(0);
    expect(await ringOf(tiles.getByRole('button'))).toEqual(link);
});

test("underlines a plain list's button row title under a pointer and under a pressing thumb", async ({
    page,
    browser,
}) => {
    await writePage(page, { title: 'Results', body: OPTIONS_PAGE });
    const plain = page.getByRole('list', { name: 'Plain' }).getByRole('button');
    await plain.hover();
    await expect(plain.locator('.dk-row-title')).toHaveCSS('text-decoration-line', 'underline');
    const context = await browser.newContext({ hasTouch: true, isMobile: true });
    try {
        const phone = await context.newPage();
        await writePage(phone, { width: 390, title: 'Results', body: OPTIONS_PAGE });
        expect(await phone.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false);
        const row = phone.getByRole('list', { name: 'Plain' }).getByRole('button');
        const title = row.locator('.dk-row-title');
        await expect(title).toHaveCSS('text-decoration-line', 'none');
        const drawn = await box(row);
        await phone.mouse.move(drawn.x + 20, drawn.y + 10);
        await phone.mouse.down();
        await expect(title, 'pressed').toHaveCSS('text-decoration-line', 'underline');
        await phone.mouse.up();
    } finally {
        await context.close();
    }
});

for (const theme of ['light', 'dark'] as const)
    test(`has no audit findings for lists of options, and holds their words at 4.5 to 1, in the ${theme} theme`, async ({
        page,
    }) => {
        await writePage(page, {
            theme,
            title: 'Results',
            body: OPTIONS_PAGE.replace('</main>', '<div class="dk-panel">') + '</div></main>',
        });
        // The same lists again in a panel, on the ground it steps to.
        await page.evaluate(() => {
            const panel = document.querySelector('.dk-panel');
            for (const list of document.querySelectorAll('.dk-rows')) {
                const copy = list.cloneNode(true) as HTMLElement;
                copy.setAttribute(
                    'aria-label',
                    `${list.getAttribute('aria-label') ?? ''} in a panel`
                );
                panel?.append(copy);
            }
        });
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        for (const name of ['Options', 'Options in a panel']) {
            const list = page.getByRole('list', { name, exact: true });
            for (const part of await list
                .locator('.dk-row-title, .dk-row-figure, .dk-row-detail')
                .all()) {
                const ground = await groundOf(part);
                expect(
                    contrast((await style(part, 'color'))['color'] ?? '', ground),
                    `${name}, ${(await part.textContent()) ?? ''} on ${ground}`
                ).toBeGreaterThanOrEqual(4.5);
            }
        }
        // The panel's ground is a step off the page's.
        expect(await groundOf(page.locator('.dk-panel'))).not.toBe(
            await groundOf(page.locator('main'))
        );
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

/** A seat's three buttons as icons, named for what each does and to which seat. */
const ICONS = [
    ['up', 'M12 19V5M6 11l6-6 6 6'],
    ['down', 'M12 5v14M6 13l6 6 6-6'],
    ['remove', 'M6 6l12 12M18 6L6 18'],
] as const;

const seatButtons = (name: string, first: boolean): string =>
    ICONS.map(
        ([action, path]) =>
            `<button type="button" class="dk-button dk-button-icon"${first && action === 'up' ? ' aria-disabled="true"' : ''}>` +
            `<svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="${path}"/></svg>` +
            `<span class="dk-visually-hidden">${action === 'remove' ? `Remove ${name}` : `Move ${name} ${action}`}</span></button>`
    ).join('');

/** A list of seats in a page that pads its column, each row's buttons in a group at its end. */
const openSeats = async (
    page: Page,
    {
        width = 390,
        theme = 'light',
        names = ['Ana', 'Ben'],
        picture = false,
        css = '',
    }: {
        readonly width?: number;
        readonly theme?: 'light' | 'dark';
        readonly names?: readonly string[];
        readonly picture?: boolean;
        readonly css?: string;
    } = {}
): Promise<void> => {
    const rows = names
        .map(
            (name, at) =>
                `<li><div class="dk-row">` +
                (picture ? '<span class="dk-row-picture" style="background: gray"></span>' : '') +
                `<span class="dk-row-text"><span class="dk-row-title">${name}</span>` +
                `<span class="dk-visually-hidden">,</span> <span class="dk-row-detail">Seat ${String(at + 1)}</span></span>` +
                `<span class="dk-row-actions">${seatButtons(name, at === 0)}</span></div></li>`
        )
        .join('');
    await writePage(page, {
        width,
        theme,
        css,
        title: 'New game',
        body: `<main class="dk-page"><h1>New game</h1><a href="#seats" id="before">Seats</a><ul class="dk-rows" role="list" aria-label="Seats" id="seats">${rows}</ul></main>`,
    });
};

const seat = (page: Page): Locator =>
    page.getByRole('list', { name: 'Seats' }).locator('.dk-row').first();

/** How wide a number of characters of a row's text are, as the row measures its room. */
const charsOf = (text: Locator, count: number): Promise<number> =>
    text.evaluate((element, wanted) => {
        const probe = document.createElement('span');
        probe.style.cssText = `display: inline-block; width: ${String(wanted)}ch`;
        element.append(probe);
        const { width } = probe.getBoundingClientRect();
        probe.remove();
        return width;
    }, count);

/** How wide twelve characters of a row's text are, as the row measures its room. */
const twelve = (text: Locator): Promise<number> => charsOf(text, 12);

/**
 * Where a row's picture is drawn, in either direction of writing: beside the text, ending before
 * the text starts, the text at least as wide as its floor, or above the text, ending at or
 * over the title's top, at the same start edge as the text.
 */
const pictureAt = async (
    row: Locator,
    floor: Floor,
    where: string
): Promise<'beside' | 'above'> => {
    const [drawn] = await drawnRows(row);
    if (!drawn) throw new Error(`expected a row to measure, ${where}`);
    const problems: string[] = [];
    const place = placeOf(drawn, floor, where, problems);
    expect(problems, where).toEqual([]);
    if (!place) throw new Error(`expected a picture, ${where}`);
    return place;
};

/**
 * The room a row's text keeps beside a picture: seven times its size where only the sign follows,
 * and twelve characters beside a figure or a group of buttons.
 */
type Floor = '7em' | '12ch';

/** Where a part of a row is drawn. */
interface Drawn {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/** Where a row and each of its parts are drawn, and what its text's floors measure. */
interface DrawnRow {
    readonly row: Drawn;
    readonly picture: Drawn | null;
    readonly text: Drawn;
    readonly title: Drawn;
    readonly sign: Drawn | null;
    readonly figure: Drawn | null;
    readonly rtl: boolean;
    /** Whether the kit sets the picture's top level with the title's, in tiles in columns. */
    readonly level: boolean;
    /** How wide seven times the row's text size, and twelve of its characters, are. */
    readonly floors: Readonly<Record<Floor, number>>;
    /** The role and the name of the list the row is in, so a test can tell which list it read. */
    readonly list: { readonly role: string | null; readonly name: string | null };
}

/**
 * Each row the locator finds, measured in one pass in the page, so a test that walks every width
 * asks the browser once for each list rather than once for each part.
 */
const drawnRows = (rows: Locator): Promise<DrawnRow[]> =>
    rows.evaluateAll((elements) =>
        elements.map((row) => {
            const at = (selector: string) => {
                const found = row.querySelector(selector);
                if (!found) return null;
                const { x, y, width, height } = found.getBoundingClientRect();
                return { x, y, width, height };
            };
            const words = row.querySelector('.dk-row-text');
            const title = at('.dk-row-title');
            const text = at('.dk-row-text');
            if (!words || !title || !text) throw new Error('expected a row with a title');
            const measure = (length: string): number => {
                const probe = document.createElement('span');
                probe.style.cssText = `display: inline-block; width: ${length}`;
                words.append(probe);
                const { width: wide } = probe.getBoundingClientRect();
                probe.remove();
                return wide;
            };
            const floors = { '7em': measure('7em'), '12ch': measure('12ch') };
            const { x, y, width, height } = row.getBoundingClientRect();
            return {
                row: { x, y, width, height },
                picture: at('.dk-row-picture'),
                text,
                title,
                sign: at('.dk-row-sign'),
                figure: at('.dk-row-figure'),
                rtl: getComputedStyle(row).direction === 'rtl',
                level: row.matches('.dk-rows-columns.dk-rows-pictures-beside *'),
                floors,
                list: {
                    role: row.closest('ul, ol')?.getAttribute('role') ?? null,
                    name: row.closest('ul, ol')?.getAttribute('aria-label') ?? null,
                },
            };
        })
    );

/*
 * The measured checks below add what fails to a list rather than expect each part, and a test
 * expects the list empty. A sweep of every width makes thousands of these checks, and an expect
 * for each one took the sweep past its time limit on a hosted Mac runner.
 */

/** Adds what fails to the problems, where a check does not hold. */
const check = (problems: string[], holds: boolean, what: () => string): void => {
    if (!holds) problems.push(what());
};

/** Where a drawn part starts and ends along one axis, for a failure to say. */
const across = (part: Drawn, start: 'x' | 'y', length: 'width' | 'height'): string =>
    `${part[start].toFixed(1)}px to ${(part[start] + part[length]).toFixed(1)}px`;

/**
 * Where a measured row's picture is drawn, as pictureAt says, adding what fails to problems. A row
 * with no picture is a problem too, and has no place.
 */
const placeOf = (
    drawn: DrawnRow,
    floor: Floor,
    where: string,
    problems: string[]
): 'beside' | 'above' | null => {
    const { picture, text, title, rtl } = drawn;
    if (!picture) {
        problems.push(`${where}, no picture drawn`);
        return null;
    }
    if (bottom(picture) <= title.y + 0.5) {
        const start = rtl ? picture.x + picture.width - (text.x + text.width) : picture.x - text.x;
        check(
            problems,
            Math.abs(start) <= 0.5,
            () => `${where}, the picture above starts ${start.toFixed(1)}px off the text's start`
        );
        return 'above';
    }
    // Tiles in columns given dk-rows-pictures-beside set its top level with the title's, and a
    // row sets it in the middle of its height, beside the text either way.
    if (drawn.level)
        check(
            problems,
            Math.abs(picture.y - title.y) <= 1,
            () =>
                `${where}, the picture beside starts ${(picture.y - title.y).toFixed(1)}px off the title's top`
        );
    else
        check(
            problems,
            picture.y < bottom(text) && bottom(picture) > text.y,
            () =>
                `${where}, the picture beside runs ${across(picture, 'y', 'height')} and the text ${across(text, 'y', 'height')}`
        );
    check(
        problems,
        rtl ? picture.x >= text.x + text.width - 0.5 : picture.x + picture.width <= text.x + 0.5,
        () =>
            `${where}, the picture beside runs ${across(picture, 'x', 'width')} and the text ${across(text, 'x', 'width')}`
    );
    check(
        problems,
        text.width >= drawn.floors[floor] - 0.5,
        () =>
            `${where}, the text beside is ${text.width.toFixed(1)}px of ${drawn.floors[floor].toFixed(1)}px`
    );
    return 'beside';
};

/** A part of a row drawn inside the row's own box, adding what fails or is missing to problems. */
const inside = (part: Drawn | null, row: Drawn, where: string, problems: string[]): void => {
    if (!part) {
        problems.push(`${where}, not drawn`);
        return;
    }
    check(
        problems,
        part.x >= row.x - 0.5 &&
            part.x + part.width <= row.x + row.width + 0.5 &&
            bottom(part) <= bottom(row) + 0.5,
        () => `${where}, drawn at ${JSON.stringify(part)} outside the row at ${JSON.stringify(row)}`
    );
};

/** Every button of a row inside it, and nothing pushing the page sideways. */
const heldInside = async (page: Page, row: Locator): Promise<void> => {
    const held = await box(row, 'the row');
    for (const button of await row.getByRole('button').all()) {
        const at = await box(button, 'a button');
        expect(at.x).toBeGreaterThanOrEqual(held.x - 0.5);
        expect(at.x + at.width).toBeLessThanOrEqual(held.x + held.width + 0.5);
        expect(bottom(at)).toBeLessThanOrEqual(bottom(held) + 0.5);
    }
    expect(await sideways(page)).toBe(0);
};

for (const width of [320, 390]) {
    test(
        `moves a row's group of buttons under its text on a ${String(width)}px phone at twice the text size, the title on one line`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            await openSeats(page, { width });
            await textSize(page, 2);
            const row = seat(page);
            expect(await lineTops(row.locator('.dk-row-title'))).toHaveLength(1);
            const text = await box(row.locator('.dk-row-text'), "the row's text");
            const group = await box(row.locator('.dk-row-actions'), 'the group');
            expect(group.y).toBeGreaterThanOrEqual(bottom(text));
            // The group keeps to the row's end.
            expect(Math.abs(group.x + group.width - (text.x + text.width))).toBeLessThanOrEqual(1);
            await heldInside(page, row);
        }
    );
}

test("keeps a row's group of buttons beside twelve characters of text on a 390px phone at the default size", async ({
    page,
}) => {
    await openSeats(page, { names: ['Christabella', 'Ben'] });
    const row = seat(page);
    const words = row.locator('.dk-row-text');
    const text = await box(words, "the row's text");
    const group = await box(row.locator('.dk-row-actions'), 'the group');
    const held = await box(row, 'the row');
    expect(group.x).toBeGreaterThanOrEqual(text.x + text.width);
    expect(text.width).toBeGreaterThanOrEqual((await twelve(words)) - 0.5);
    expect(Math.abs(group.y - held.y - (bottom(held) - bottom(group)))).toBeLessThanOrEqual(1);
    expect(await lineTops(row.locator('.dk-row-title'))).toHaveLength(1);
});

test(
    "keeps a row's group inside the narrowest phone at twice the text size and the wider spacing",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await openSeats(page, { width: 320, css: SPACED });
        await textSize(page, 2);
        for (const row of await page.locator('#seats .dk-row').all()) await heldInside(page, row);
        expect(await brokenWords(page, '#seats .dk-row-title')).toEqual([]);
    }
);

for (const width of [320, 390])
    test(
        `keeps a row's picture beside twelve characters of its title with a group, or above it at the start, the group under the title, at twice the text size on a ${String(width)}px phone`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            await openSeats(page, { width, picture: true });
            await textSize(page, 2);
            for (const row of await page.locator('#seats .dk-row').all()) {
                await pictureAt(row, '12ch', `at ${String(width)}px`);
                const title = await box(row.locator('.dk-row-title'), 'the title');
                const group = await box(row.locator('.dk-row-actions'), 'the group');
                expect(group.y).toBeGreaterThanOrEqual(bottom(title) - 0.5);
                await heldInside(page, row);
            }
        }
    );

for (const scale of [1, 2])
    test(
        `reaches a row's group of buttons in order by the keyboard at ${String(scale)}x the text size, each named for its seat`,
        scale === 1 ? {} : { tag: '@no-webkit' },
        async ({ page, browserName }) => {
            await openSeats(page);
            if (scale > 1) await textSize(page, scale);
            await page.locator('#before').focus();
            for (const name of [
                'Move Ana up',
                'Move Ana down',
                'Remove Ana',
                'Move Ben up',
                'Move Ben down',
                'Remove Ben',
            ]) {
                await page.keyboard.press(tabKey(browserName));
                await expect(page.getByRole('button', { name, exact: true })).toBeFocused();
            }
        }
    );

for (const theme of ['light', 'dark'] as const)
    test(
        `has no audit findings for a list of seats in the ${theme} theme`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            await openSeats(page, { theme });
            expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        }
    );

for (const theme of ['light', 'dark'] as const) {
    test(`has no audit findings in the ${theme} theme`, { tag: '@no-webkit' }, async ({ page }) => {
        await open(page, { theme });
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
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
const COLUMN_CSS = '.results { padding-inline: var(--dk-space-4); } .clips { overflow: hidden; }';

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

/** A list of tiles in an app's body, each game on a ground its page sets, or none. */
const tiles = (grounds = true): string =>
    `<div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">Play</h1></header><main class="dk-app-body" id="main-content" tabindex="0"><ul class="dk-rows dk-rows-tiles" role="list" aria-label="Start a new game">` +
    ['Flip 7', 'Skyjo', 'Wizard, the long game that runs past midnight and on into the morning']
        .map(
            (name, at) =>
                `<li><a class="dk-row${grounds ? ` ground-${String(at)}` : ''}" href="#game-${String(at)}"><span class="dk-row-text"><span class="dk-row-title">${name}</span><span class="dk-visually-hidden">,</span> <span class="dk-row-detail">From 2 to 8 players, each with a hand of cards</span></span><span class="dk-row-sign" aria-hidden="true">›</span></a></li>`
        )
        .join('') +
    `</ul></main></div>`;

/** A ground for each tile, light in the light theme and deep in the dark one, as a page sets it. */
const GROUNDS_CSS =
    '.ground-0 { --dk-tile-ground: light-dark(rgb(255, 236, 214), rgb(74, 46, 20)); } ' +
    '.ground-1 { --dk-tile-ground: light-dark(rgb(220, 240, 255), rgb(20, 46, 74)); } ' +
    '.ground-2 { --dk-tile-ground: light-dark(rgb(232, 245, 222), rgb(30, 56, 20)); }';

const tileList = (page: Page): Locator => page.getByRole('list', { name: 'Start a new game' });

test(
    'draws each tile on the ground its page sets, with an edge and a gap in place of the rule',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await writePage(page, { width: 390, css: GROUNDS_CSS, title: 'Play', body: tiles() });
        const links = await tileList(page).getByRole('link').all();
        const grounds = await Promise.all(
            links.map(async (link) => (await style(link, 'background-color'))['background-color'])
        );
        expect(grounds).toEqual(['rgb(255, 236, 214)', 'rgb(220, 240, 255)', 'rgb(232, 245, 222)']);
        const [first, second] = await Promise.all(links.slice(0, 2).map((link) => box(link)));
        if (!first || !second) throw new Error('expected two tiles');
        expect(Math.round(second.y - (first.y + first.height))).toBe(12);
        for (const item of await items(tileList(page)).all())
            expect((await style(item, 'border-top-width'))['border-top-width']).toBe('0px');
        const edge = await style(
            tileList(page).getByRole('link').first(),
            'border-top-style',
            'border-top-width'
        );
        expect(edge).toEqual({ 'border-top-style': 'solid', 'border-top-width': '1px' });
        // Each keeps the row's sign that it leads somewhere, seen and hidden from a screen reader.
        for (const sign of await tileList(page).locator('.dk-row-sign').all()) {
            await expect(sign).toBeVisible();
            await expect(sign).toHaveAttribute('aria-hidden', 'true');
        }
        // A tile's title is at the lead size, as a place to go that stands alone.
        expect(
            (await style(tileList(page).locator('.dk-row-title').first(), 'font-size'))['font-size']
        ).toBe('17.6px');
        // A tile stays inside the column, where a row in an app's body reaches past it.
        const body = await box(page.locator('.dk-app-body'));
        expect(Math.round(first.x)).toBe(Math.round(body.x + 16));
    }
);

test(
    'draws a tile on the surface with no ground set and no shadow, unless the page sets its own',
    { tag: '@no-webkit' },
    async ({ page }) => {
        for (const theme of ['light', 'dark'] as const) {
            await writePage(page, { width: 390, theme, title: 'Play', body: tiles(false) });
            const link = tileList(page).getByRole('link').first();
            expect((await style(link, 'box-shadow'))['box-shadow'], theme).toBe('none');
            expect((await style(link, 'background-color'))['background-color'], theme).toBe(
                await colorOf(page, 'var(--dk-surface)')
            );
        }
        await writePage(page, {
            width: 390,
            css: ':root { --dk-tile-shadow: 0 2px 0 rgb(0 0 0 / 0.5); }',
            title: 'Play',
            body: tiles(false),
        });
        const link = tileList(page).getByRole('link').first();
        const shadow = (await style(link, 'box-shadow'))['box-shadow'];
        expect(shadow).not.toBe('none');
        expect(shadow).toBe(await shadowOf(page, 'var(--dk-tile-shadow)'));
    }
);

test(
    "draws no tile's shadow in forced colors, a page's own included",
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        test.skip(browserName === 'webkit', 'WebKit has no forced colors to draw');
        await forceColors(page);
        await writePage(page, {
            width: 390,
            css: ':root { --dk-tile-shadow: 0 2px 0 rgb(0 0 0 / 0.5); }',
            title: 'Play',
            body: tiles(false),
        });
        const link = tileList(page).getByRole('link').first();
        expect((await style(link, 'box-shadow'))['box-shadow']).toBe('none');
    }
);

test("underlines a tile's title under a pointer, and rings it outside, as a separate control", async ({
    page,
    browserName,
}) => {
    await writePage(page, { width: 390, css: GROUNDS_CSS, title: 'Play', body: tiles() });
    const link = tileList(page).getByRole('link').first();
    const title = link.locator('.dk-row-title');
    await link.hover();
    expect((await style(title, 'text-decoration-line'))['text-decoration-line']).toBe('underline');
    await page.mouse.move(0, 0);
    await ringByKeyboard(link, browserName);
    const ring = await style(link, 'outline-style', 'outline-offset', 'outline-width');
    expect(ring['outline-style']).toBe('solid');
    expect(ring['outline-offset']).toBe('2px');
});

test("underlines a tile's title under a pressing thumb, on a phone where nothing hovers", async ({
    browser,
}) => {
    const context = await browser.newContext({ hasTouch: true, isMobile: true });
    try {
        const page = await context.newPage();
        await writePage(page, { width: 390, css: GROUNDS_CSS, title: 'Play', body: tiles() });
        expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false);
        const link = tileList(page).getByRole('link').first();
        const title = link.locator('.dk-row-title');
        expect((await style(title, 'text-decoration-line'))['text-decoration-line']).toBe('none');
        const drawn = await box(link);
        await page.mouse.move(drawn.x + 20, drawn.y + 20);
        await page.mouse.down();
        expect((await style(title, 'text-decoration-line'))['text-decoration-line']).toBe(
            'underline'
        );
        await page.mouse.up();
    } finally {
        await context.close();
    }
});

test(
    "keeps a tile's edge in forced colors, in the system's link color",
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        test.skip(browserName === 'webkit', 'WebKit has no forced colors to draw');
        await forceColors(page);
        await writePage(page, { width: 390, css: GROUNDS_CSS, title: 'Play', body: tiles() });
        // A link takes the system's link color in forced colors, and its edge with it.
        const drawn = await style(
            tileList(page).getByRole('link').first(),
            'border-top-style',
            'border-top-color',
            'color',
            'box-shadow'
        );
        expect(drawn['border-top-style']).toBe('solid');
        expect(drawn['border-top-color']).toBe(drawn['color']);
        expect(drawn['color']).toBe(await colorOf(page, 'LinkText'));
        expect(drawn['box-shadow']).toBe('none');
    }
);

test('draws an empty list of tiles not at all', { tag: '@no-webkit' }, async ({ page }) => {
    await writePage(page, {
        width: 390,
        title: 'Play',
        body: '<main id="main-content"><ul class="dk-rows dk-rows-tiles" role="list" aria-label="Start a new game">\n</ul></main>',
    });
    expect((await style(page.locator('.dk-rows-tiles'), 'display'))['display']).toBe('none');
});

test(
    'keeps a tile at the larger target, its detail wrapping inside it at twice the text size',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await textSize(page, 2);
        await writePage(page, { width: 320, css: GROUNDS_CSS, title: 'Play', body: tiles() });
        for (const link of await tileList(page).getByRole('link').all()) {
            const drawn = await box(link);
            expect((await style(link, 'min-height'))['min-height']).toBe('112px');
            expect(drawn.height).toBeGreaterThanOrEqual(112);
            const detail = await box(link.locator('.dk-row-detail'));
            expect(detail.x + detail.width).toBeLessThanOrEqual(drawn.x + drawn.width);
        }
        expect(await sideways(page)).toBe(0);
    }
);

test(
    "wraps a tile's long detail pretty, so its last line holds more than one word",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await writePage(page, { width: 320, css: GROUNDS_CSS, title: 'Play', body: tiles() });
        // Where a browser cannot wrap pretty yet, the rule is dropped and the detail wraps as before.
        const pretty = await page.evaluate(() => CSS.supports('text-wrap-style', 'pretty'));
        test.skip(!pretty, 'This browser does not wrap pretty yet.');
        const detail = tileList(page).locator('.dk-row-detail').first();
        const found = await detail.evaluate((element) => {
            element.textContent =
                'From two to eight players, each with a hand of cards, scored round by round to the end';
            /** How many words the detail's last line holds. */
            const lastLine = () => {
                const tops: number[] = [];
                const text = element.firstChild;
                if (!text) return 0;
                const words = (text.textContent ?? '').split(' ');
                let at = 0;
                for (const word of words) {
                    const range = document.createRange();
                    range.setStart(text, at);
                    range.setEnd(text, at + word.length);
                    tops.push(Math.round(range.getBoundingClientRect().top));
                    at += word.length + 1;
                }
                const last = Math.max(...tops);
                return tops.filter((top) => top === last).length;
            };
            // A width at which wrapping word by word leaves one word alone on the last line.
            element.style.display = 'block';
            for (let width = 280; width >= 120; width -= 1) {
                element.style.width = `${String(width)}px`;
                element.style.textWrapStyle = 'auto';
                if (lastLine() !== 1) continue;
                element.style.removeProperty('text-wrap-style');
                return { width, words: lastLine() };
            }
            return null;
        });
        expect(found, 'a width that strands one word').not.toBeNull();
        expect(found?.words, `at ${String(found?.width)}px`).toBeGreaterThan(1);
    }
);

for (const theme of ['light', 'dark'] as const)
    test(
        `has no audit findings for a list of tiles in the ${theme} theme`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            await writePage(page, {
                width: 390,
                theme,
                css: GROUNDS_CSS,
                title: 'Play',
                body: tiles(),
            });
            const results = await new AxeBuilder({ page }).analyze();
            expect(results.violations.map(({ id }) => id)).toEqual([]);
        }
    );

/**
 * Reaches each link in a list of tiles by the keyboard, so its ring shows, and measures its title
 * and detail against its own ground at 4.5 to 1 and its sign at 3 to 1, and its ring, drawn outside
 * it, at 3 to 1 against what the list sits on, as drawn.
 */
const holdsItsRatios = async (list: Locator, at: string, browserName: string) => {
    const links = await list.getByRole('link').all();
    expect(links.length, at).toBeGreaterThan(0);
    const color = async (part: Locator, property = 'color') =>
        (await style(part, property))[property] ?? '';
    for (const link of links) {
        await ringByKeyboard(link, browserName);
        const ground = await color(link, 'background-color');
        const where = `${at}, ${ground}`;
        for (const [part, least] of [
            ['.dk-row-title', 4.5],
            ['.dk-row-detail', 4.5],
            ['.dk-row-sign', 3],
        ] as const)
            expect(
                contrast(await color(link.locator(part)), ground),
                `${where}, ${part}`
            ).toBeGreaterThanOrEqual(least);
        // The nearest ground under the tile, the page's where nothing between has one.
        const under = await groundOf(link.locator('..'));
        expect(
            contrast(await color(link, 'outline-color'), under),
            `${where}, the ring on ${under}`
        ).toBeGreaterThanOrEqual(3);
    }
};

// The audit measures text and never the focus ring, and it holds the sign to the text's ratio
// rather than the one the reference names, so each part is measured on each ground here, on the
// grounds a page sets and on the surface a tile takes with none.
for (const theme of ['light', 'dark'] as const)
    for (const grounds of [true, false])
        test(`holds a tile's words at 4.5 to 1 and its sign and ring at 3 to 1, on ${grounds ? "the page's grounds" : 'the surface'} in the ${theme} theme`, async ({
            page,
            browserName,
        }) => {
            await writePage(page, {
                width: 390,
                theme,
                css: GROUNDS_CSS,
                title: 'Play',
                body: tiles(grounds),
            });
            await expect(tileList(page).getByRole('link')).toHaveCount(3);
            await holdsItsRatios(tileList(page), theme, browserName);
        });

for (const [where, width] of [
    ['a wide page', 1280],
    ['a phone', 390],
    ["an app's frame", 1280],
] as const)
    test(
        `starts a tile's words on the line a raised panel's start on above it, on ${where}`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            const body =
                '<div class="dk-panel dk-panel-raised"><p class="dk-panel-title">Flip 7, round 4</p></div>' +
                tiles(false)
                    .replace(/^<div class="dk-app">.*?<ul/, '<ul')
                    .replace(/<\/main><\/div>$/, '');
            await writePage(page, {
                width,
                title: 'Play',
                body:
                    where === "an app's frame"
                        ? `<div class="dk-app"><main class="dk-app-body" id="main-content">${body}</main></div>`
                        : `<main id="main-content">${body}</main>`,
            });
            const panel = await box(page.locator('.dk-panel-title'), "the panel's title");
            const tile = await box(
                tileList(page).locator('.dk-row-title').first(),
                "a tile's title"
            );
            expect(Math.round(tile.x), where).toBe(Math.round(panel.x));
        }
    );

test(
    "sets a tile's title in an explainer at the body size, as a panel's title there",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await writePage(page, {
            title: 'How it works',
            body: `<main class="dk-explainer" id="main-content"><h1>How it works</h1>${tiles(false)
                .replace(/^<div class="dk-app">.*?<ul/, '<ul')
                .replace(/<\/main><\/div>$/, '')}</main>`,
        });
        expect(
            (await style(tileList(page).locator('.dk-row-title').first(), 'font-size'))['font-size']
        ).toBe('16px');
    }
);

test("keeps a tile's whole ring in view as the keyboard scrolls an app's body to it", async ({
    page,
    browserName,
}) => {
    const many = Array.from(
        { length: 12 },
        (_, at) =>
            `<li><a class="dk-row" href="#game-${String(at)}"><span class="dk-row-text"><span class="dk-row-title">Game ${String(at + 1)}</span></span></a></li>`
    ).join('');
    await writePage(page, {
        width: 320,
        height: 568,
        title: 'Play',
        body: `<div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">Play</h1></header><main class="dk-app-body" id="main-content" tabindex="0"><ul class="dk-rows dk-rows-tiles" role="list" aria-label="Start a new game">${many}</ul></main></div>`,
    });
    const body = page.locator('.dk-app-body');
    await body.focus();
    const ring = 4;
    const links = await body.getByRole('link').all();
    // Forward from the body to the last tile, then back from it to the first.
    for (const [key, presses] of [
        [tabKey(browserName), links.length],
        [`Shift+${tabKey(browserName)}`, links.length - 1],
    ] as const) {
        // Each tile as the keyboard reaches it, since one scrolled just into view sits at the edge.
        for (let at = 0; at < presses; at += 1) {
            await page.keyboard.press(key);
            const focused = page.locator(':focus');
            await expect(focused).toHaveClass(/dk-row/);
            const where = `${key}, press ${String(at + 1)}`;
            // WebKit scrolls a focused tile into view in a task after the focus, not with it, so
            // the tile and the body are read together again until that scroll lands.
            await expect(async () => {
                const [tile, port] = await Promise.all([
                    box(focused, 'the focused tile'),
                    body.evaluate((element) => {
                        const top = element.getBoundingClientRect().top + element.clientTop;
                        return { top, bottom: top + element.clientHeight };
                    }),
                ]);
                expect(tile.y - ring, where).toBeGreaterThanOrEqual(port.top - 0.5);
                expect(tile.y + tile.height + ring, where).toBeLessThanOrEqual(port.bottom + 0.5);
            }).toPass({ timeout: 5_000 });
        }
    }
});

/** A picture drawn at once, of the shape a page's preview has. */
const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="#8a8a8a"/></svg>')}`;

/** A link row with a picture at its start, its title, its detail and its sign. */
const pictureRow = (name: string, at: number, size = ''): string =>
    `<li><a class="dk-row" href="#place-${String(at)}"><img class="dk-row-picture" src="${PICTURE}" alt=""${size}>` +
    `<span class="dk-row-text"><span class="dk-row-title">${name}</span><span class="dk-visually-hidden">,</span> ` +
    `<span class="dk-row-detail">Played 12 games</span></span><span class="dk-row-sign" aria-hidden="true">›</span></a></li>`;

const NAMES = ['Ana', 'Benedict, who keeps the score for the whole table', 'Cal', 'Dee', 'Eve'];

const pictureList = (label: string, classes: string, size = ''): string =>
    `<ul class="dk-rows ${classes}" role="list" aria-label="${label}">${NAMES.map((name, at) => pictureRow(name, at, size)).join('')}</ul>`;

test('starts every title on one line beside a picture, in a row and a tile, with the ring clear of it', async ({
    page,
    browserName,
}) => {
    await writePage(page, {
        width: 390,
        title: 'Players',
        body: `<main><h1>Players</h1>${pictureList('Players', '')}${pictureList('Tiles', 'dk-rows-tiles')}${pictureList('Columns', 'dk-rows-tiles dk-rows-columns', ' width="160" height="90"')}</main>`,
    });
    for (const label of ['Players', 'Tiles', 'Columns']) {
        const links = await page.getByRole('list', { name: label }).getByRole('link').all();
        const starts = new Set<number>();
        for (const link of links) {
            const title = await box(link.locator('.dk-row-title'));
            starts.add(Math.round(title.x));
            await ringByKeyboard(link, browserName);
            const ring = parseFloat((await style(link, 'outline-width'))['outline-width'] ?? '0');
            const row = await box(link);
            const picture = await box(link.locator('.dk-row-picture'));
            expect(ring, label).toBeGreaterThan(0);
            expect(picture.x - row.x, label).toBeGreaterThan(ring);
            expect(picture.y - row.y, label).toBeGreaterThan(ring);
        }
        expect([...starts], label).toHaveLength(1);
        // The picture says nothing, so each link's name starts with its title.
        await expect(links[0] ?? page.locator('#none'), label).toHaveAccessibleName(/^Ana\b/);
    }
});

/** The tiles in columns, on a plain page, each with a picture across its top. */
/** A picture twice as wide as it is tall, as an image that gives no size and as a drawing. */
const WIDE = [
    `<img class="dk-row-picture" alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'/%3E">`,
    '<svg class="dk-row-picture" viewBox="0 0 2 1" aria-hidden="true"><path d="M0 0h2v1H0z"></path></svg>',
] as const;

const FIGURE = '<span class="dk-row-figure">$24.00</span>';
const wideList = (label: string, classes: string): string =>
    `<ul class="dk-rows ${classes}" role="list" aria-label="${label}">` +
    WIDE.flatMap((picture) =>
        ['', FIGURE].map(
            (end) =>
                `<li><a class="dk-row" href="#mug">${picture}<span class="dk-row-text"><span class="dk-row-title">Harbor mug</span><span class="dk-visually-hidden">,</span><span class="dk-row-detail">Stoneware</span></span>${end}<span class="dk-row-sign" aria-hidden="true">›</span></a></li>`
        )
    ).join('') +
    '</ul>';

const BESIDE = [
    ['a row', ''],
    ['a tile', 'dk-rows-tiles'],
    ['a tile in columns', 'dk-rows-tiles dk-rows-columns dk-rows-pictures-beside'],
] as const;

for (const [kind, classes] of BESIDE)
    for (const dir of ['ltr', 'rtl'] as const)
        test(`draws a picture beside the words in the shape a page sets, ${kind} no taller than it or its words ask, ${dir}`, async ({
            page,
        }) => {
            await servePage(page, {
                dir,
                title: 'Mugs',
                // A tile wide enough for the picture and a figure's words side by side.
                css: '.mugs { --dk-tile-least: 26rem; --dk-row-picture-size: 9rem; --dk-row-picture-ratio: 2 / 1; }',
                body: `<main class="dk-page"><h1>Mugs</h1>${wideList('Mugs', `${classes} mugs`)}</main>`,
            });
            const rows = await page.getByRole('link').all();
            expect(rows).toHaveLength(4);
            for (const width of [1280, 320]) {
                await page.setViewportSize({ width, height: 900 });
                const size = await lengthOf(page, 'min(9rem, 25vw)');
                for (const row of rows) {
                    const held = await box(row, 'the row');
                    const picture = await box(row.locator('.dk-row-picture'), 'its picture');
                    const words = await box(row.locator('.dk-row-text'), 'its words');
                    // A quarter of a narrow screen makes it smaller in the same shape.
                    expect(picture.width).toBeCloseTo(size, 0);
                    expect(picture.width / picture.height).toBeCloseTo(2, 1);
                    const { top, bottom: foot } = await insetsOf(row);
                    const least = Number.parseFloat(
                        (await style(row, 'min-height'))['min-height'] ?? ''
                    );
                    if (width === 1280)
                        expect(held.height).toBeLessThanOrEqual(
                            Math.max(least, Math.max(picture.height, words.height) + top + foot) + 1
                        );
                }
            }
        });

test('moves a picture of a shape a page sets above the words where the row is narrow, in its shape', async ({
    page,
}) => {
    await textSize(page, 2);
    await writePage(page, {
        width: 320,
        title: 'Mugs',
        css: '.mugs { --dk-row-picture-size: 9rem; --dk-row-picture-ratio: 2 / 1; }',
        body: `<main class="dk-page"><h1>Mugs</h1>${BESIDE.map(([kind, classes]) => wideList(kind, `${classes} mugs`)).join('')}</main>`,
    });
    for (const row of await page.getByRole('link').all()) {
        const picture = await box(row.locator('.dk-row-picture'), 'the picture');
        expect(picture.width / picture.height).toBeCloseTo(2, 1);
        expect(bottom(picture)).toBeLessThanOrEqual(
            (await box(row.locator('.dk-row-text'), 'the words')).y + 0.5
        );
    }
    expect(await sideways(page)).toBe(0);
});

test("leaves a picture over a tile's words, flush or not, in its own shape, whatever shape is set for one beside them", async ({
    page,
}) => {
    const lists = ['', 'dk-rows-pictures-flush'].map((flush) =>
        pictureList(
            `Over ${flush}`,
            `dk-rows-tiles dk-rows-columns ${flush}`,
            ' width="160" height="90"'
        )
    );
    const drawn = async (css: string) => {
        await writePage(page, {
            width: 1280,
            title: 'Players',
            css,
            body: `<main class="dk-page"><h1>Players</h1>${lists.join('')}</main>`,
        });
        return Promise.all(
            (await page.locator('.dk-row-picture').all()).map((picture) => box(picture))
        );
    };
    expect(await drawn(':root { --dk-row-picture-ratio: 3 / 1; }')).toEqual(await drawn(''));
});

const columns = (): string =>
    `<main><h1>Pages</h1>${pictureList('Pages', 'dk-rows-tiles dk-rows-columns', ' width="160" height="90"')}</main>`;

/** Each tile's place on the page, in the order written. */
const places = (page: Page) =>
    page
        .getByRole('list', { name: 'Pages' })
        .getByRole('link')
        .evaluateAll((links) =>
            links.map((link) => {
                const drawn = link.getBoundingClientRect();
                return {
                    x: Math.round(drawn.x),
                    y: Math.round(drawn.y),
                    height: Math.round(drawn.height),
                };
            })
        );

test('flows tiles into columns on a wide page, one column on a phone, in reading order for the keyboard', async ({
    page,
    browserName,
}) => {
    for (const width of [1280, 320]) {
        await writePage(page, { width, title: 'Pages', body: columns() });
        const drawn = await places(page);
        const across = new Set(drawn.map(({ x }) => x)).size;
        if (width === 1280) {
            expect(across, '1280px').toBeGreaterThan(1);
            expect(drawn[1]?.y, '1280px').toBe(drawn[0]?.y);
            // The tiles on one line end together, a long title's beside a short one's.
            expect(drawn[1]?.height, '1280px').toBe(drawn[0]?.height);
        } else expect(across, '320px').toBe(1);
        // Written order is reading order, row by row, and the keyboard's.
        const read = [...drawn.keys()].sort(
            (a, b) =>
                (drawn[a]?.y ?? 0) - (drawn[b]?.y ?? 0) || (drawn[a]?.x ?? 0) - (drawn[b]?.x ?? 0)
        );
        expect(read, `${String(width)}px`).toEqual([...drawn.keys()]);
        await page.getByRole('heading', { name: 'Pages' }).click();
        const visited: string[] = [];
        for (const _ of NAMES) {
            await page.keyboard.press(tabKey(browserName));
            visited.push(
                await page.evaluate(() => document.activeElement?.getAttribute('href') ?? '')
            );
        }
        expect(visited, `${String(width)}px`).toEqual(NAMES.map((_, at) => `#place-${String(at)}`));
        // The picture spans the tile's top at its own shape, with the title at the body size under it.
        const tile = page.getByRole('link').first();
        const picture = await box(tile.locator('.dk-row-picture'));
        const title = await box(tile.locator('.dk-row-title'));
        expect(Math.round(picture.height), `${String(width)}px`).toBe(
            Math.round((picture.width * 90) / 160)
        );
        expect(title.y, `${String(width)}px`).toBeGreaterThanOrEqual(picture.y + picture.height);
        expect((await style(tile.locator('.dk-row-title'), 'font-size'))['font-size']).toBe('16px');
    }
});

/** A tile whose picture is a drawing written in markup, with no shape of its own. */
const drawnTile = (at: number): string =>
    `<li><a class="dk-row" href="#drawn-${String(at)}"><span class="dk-row-picture" aria-hidden="true"></span>` +
    `<span class="dk-row-text"><span class="dk-row-title">Page ${String(at)}</span></span>` +
    `<span class="dk-row-sign" aria-hidden="true">›</span></a></li>`;

/** Lists of tiles in columns, with the picture's height set on some and not on another. */
const tallPictures = (): string =>
    '<main><h1>Pages</h1>' +
    `<ul class="dk-rows dk-rows-tiles dk-rows-columns tall" role="list" aria-label="Set">${drawnTile(0)}${pictureRow('Ana', 1, ' width="160" height="90"')}</ul>` +
    pictureList('Unset', 'dk-rows-tiles dk-rows-columns', ' width="160" height="90"') +
    pictureList(
        'Beside',
        'dk-rows-tiles dk-rows-columns dk-rows-pictures-beside tall',
        ' width="64" height="64"'
    ) +
    '</main>';

test("sets a picture across a tile's top at the height a page sets, an image cropped to fill it", async ({
    page,
}) => {
    for (const width of [320, 1280]) {
        const at = `${String(width)}px`;
        await writePage(page, {
            width,
            title: 'Pages',
            body: tallPictures(),
            css: '.tall { --dk-tile-picture-height: 5rem; }',
        });
        const tall = await lengthOf(page, '5rem');
        const set = page.getByRole('list', { name: 'Set' }).getByRole('link');
        for (const tile of [set.first(), set.nth(1)]) {
            const inner = await tile.evaluate((element) => {
                const drawn = getComputedStyle(element);
                return (
                    element.clientWidth -
                    parseFloat(drawn.paddingLeft) -
                    parseFloat(drawn.paddingRight)
                );
            });
            const picture = await box(tile.locator('.dk-row-picture'));
            const title = await box(tile.locator('.dk-row-title'));
            expect(picture.height, at).toBeCloseTo(tall, 0);
            expect(picture.width, at).toBeCloseTo(inner, 0);
            expect(title.y, at).toBeGreaterThanOrEqual(picture.y + picture.height);
        }
        expect(
            (await style(set.nth(1).locator('.dk-row-picture'), 'object-fit'))['object-fit'],
            at
        ).toBe('cover');
        // Without the property an image keeps its own shape.
        const own = await box(
            page
                .getByRole('list', { name: 'Unset' })
                .getByRole('link')
                .first()
                .locator('.dk-row-picture')
        );
        expect(Math.abs(own.height - (own.width * 90) / 160), at).toBeLessThanOrEqual(1);
        // Beside the words the picture keeps the row's size, not the height across the top.
        const beside = await box(
            page
                .getByRole('list', { name: 'Beside' })
                .getByRole('link')
                .first()
                .locator('.dk-row-picture')
        );
        const size = await lengthOf(page, 'min(var(--dk-target), 25vw)');
        expect(beside.width, at).toBeCloseTo(size, 0);
        expect(beside.height, at).toBeCloseTo(size, 0);
    }
});

/** A picture of each kind a tile takes across its top, an image, a video and a drawing in markup. */
const IMAGE = `<img class="dk-row-picture" src="${PICTURE}" alt="" width="160" height="90">`;
const VIDEO = '<video class="dk-row-picture" muted playsinline width="160" height="90"></video>';
const DRAWING =
    '<svg class="dk-row-picture" viewBox="0 0 2 1" preserveAspectRatio="none" aria-hidden="true">' +
    '<rect width="2" height="1" fill="#c8553d"/></svg>';

const SIGN = '<span class="dk-row-sign" aria-hidden="true">›</span>';

/** A tile's words, under the title given. */
const wordsOf = (title: string): string =>
    `<span class="dk-row-text"><span class="dk-row-title">${title}</span>` +
    '<span class="dk-visually-hidden">,</span> <span class="dk-row-detail">Screen print</span></span>';

/** A tile of every kind, each with a picture, and one with none. */
const EVERY_TILE = [
    `<a class="dk-row" href="#link">${IMAGE}${wordsOf('Link')}${SIGN}</a>`,
    `<button type="button" class="dk-row">${VIDEO}${wordsOf('Button')}</button>`,
    `<div class="dk-row">${DRAWING}${wordsOf('Nowhere')}</div>`,
    `<div class="dk-row dk-covered">${DRAWING}${wordsOf('<a class="dk-cover" href="#covered">Covered</a>')}${SIGN}</div>`,
    `<a class="dk-row" href="#figure">${IMAGE}${wordsOf('Figure')}<span class="dk-row-figure">$12</span>${SIGN}</a>`,
    `<div class="dk-row">${IMAGE}${wordsOf('Actions')}<span class="dk-row-actions"><button type="button" class="dk-button">Add</button></span></div>`,
    `<a class="dk-row" href="#none">${wordsOf('No picture')}${SIGN}</a>`,
]
    .map((tile) => `<li>${tile}</li>`)
    .join('');

const flushList = (classes = 'dk-rows-pictures-flush'): string =>
    `<ul class="dk-rows dk-rows-tiles dk-rows-columns ${classes} prints" role="list" aria-label="Prints">${EVERY_TILE}</ul>`;

/**
 * Each tile's room inside its edge, its own padding, and where its picture and its words stand in
 * that room, as how far each side sits in from it.
 */
const standing = (page: Page) =>
    page.locator('.prints .dk-row').evaluateAll((tiles) =>
        tiles.map((tile) => {
            const drawn = getComputedStyle(tile);
            const edge = tile.getBoundingClientRect();
            const room = {
                top: edge.top + tile.clientTop,
                left: edge.left + tile.clientLeft,
                right: edge.left + tile.clientLeft + tile.clientWidth,
                bottom: edge.top + tile.clientTop + tile.clientHeight,
            };
            const within = (part: Element | null) => {
                if (!part) return undefined;
                const at = part.getBoundingClientRect();
                return {
                    top: at.top - room.top,
                    left: at.left - room.left,
                    right: room.right - at.right,
                    bottom: room.bottom - at.bottom,
                    height: at.height,
                };
            };
            const picture = tile.querySelector('.dk-row-picture');
            return {
                name: tile.querySelector('.dk-row-title')?.textContent ?? '',
                padding: {
                    top: parseFloat(drawn.paddingTop),
                    side: parseFloat(drawn.paddingInlineStart),
                },
                picture: within(picture),
                // What a drawing holds, which fills its box only as the markup asks.
                drawing: within(picture?.querySelector('rect') ?? null),
                // Everything under the picture: the words, and a figure, buttons or a sign.
                words: within(tile.querySelector('.dk-row-text')),
                rest: [...tile.children]
                    .filter((part) => part !== picture)
                    .map((part) => within(part))
                    .filter((part) => part !== undefined),
            };
        })
    );

const IN_APP = (list: string): string =>
    `<div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">Prints</h1></header><main class="dk-app-body" id="main-content" tabindex="0">${list}</main></div>`;
const ON_PAGE = (list: string): string => `<main class="dk-page"><h1>Prints</h1>${list}</main>`;
const IN_WIDGET = (list: string): string =>
    `<main class="dk-page"><h1>Prints</h1><div class="dk-widget dk-look">${list}</div></main>`;

for (const { where, width, scale = 1, dir = 'ltr', around = ON_PAGE, drawnIn } of [
    { where: 'on a 320px phone', width: 320 },
    { where: 'on a 320px phone at twice the text size', width: 320, scale: 2 },
    { where: 'on a wide page', width: 1280 },
    { where: 'on a wide page at twice the text size', width: 1280, scale: 2 },
    { where: 'written right to left', width: 1280, dir: 'rtl' },
    { where: "in an app's frame on a phone", width: 390, around: IN_APP },
    { where: 'in a widget', width: 1280, around: IN_WIDGET },
    { where: 'on paper', width: 800, drawnIn: 'print' },
    { where: 'in forced colors', width: 1280, drawnIn: 'forced' },
] as readonly {
    readonly where: string;
    readonly width: number;
    readonly scale?: number;
    readonly dir?: 'ltr' | 'rtl';
    readonly around?: (list: string) => string;
    readonly drawnIn?: 'print' | 'forced';
}[])
    test(`runs a picture to its tile's top and sides, its words still in the tile's padding, ${where}`, async ({
        page,
        browserName,
    }) => {
        test.skip(
            drawnIn === 'forced' && browserName !== 'chromium',
            'forced colors are emulated in Chromium'
        );
        if (drawnIn === 'forced') await forceColors(page);
        if (drawnIn === 'print') await page.emulateMedia({ media: 'print' });
        await writePage(page, {
            width,
            title: 'Prints',
            css: '.prints { --dk-tile-picture-height: 8rem; }',
            body: around(flushList()),
        });
        if (scale !== 1) await textSize(page, scale);
        await page.evaluate((to) => (document.documentElement.dir = to), dir);
        const tall = await lengthOf(page, '8rem');
        const tiles = await standing(page);
        expect(tiles).toHaveLength(7);
        for (const { name, padding, picture, drawing, words, rest } of tiles) {
            if (!words) throw new Error(`expected words in ${name}`);
            expect(padding.side, name).toBeGreaterThan(0);
            for (const part of rest) {
                expect(part.left, name).toBeGreaterThanOrEqual(padding.side - 0.5);
                expect(part.right, name).toBeGreaterThanOrEqual(padding.side - 0.5);
                expect(part.bottom, name).toBeGreaterThanOrEqual(padding.top - 0.5);
            }
            expect(dir === 'rtl' ? words.right : words.left, name).toBeCloseTo(padding.side, 0);
            if (name === 'No picture') {
                expect(picture).toBeUndefined();
                expect(words.top, name).toBeGreaterThanOrEqual(padding.top - 0.5);
                continue;
            }
            if (!picture) throw new Error(`expected a picture in ${name}`);
            for (const side of ['top', 'left', 'right'] as const)
                expect(picture[side], `${name}, ${side}`).toBeCloseTo(0, 0);
            expect(picture.height, name).toBeCloseTo(tall, 0);
            if (drawing) expect(drawing, name).toEqual(picture);
            // Under the picture the words keep the room the tile keeps over them without one.
            expect(words.top - picture.height, name).toBeGreaterThanOrEqual(padding.top - 0.5);
        }
        expect(await sideways(page)).toBe(0);
    });

test('keeps a drawing in the shape of its viewBox across a tile where no height is set', async ({
    page,
    browserName,
}) => {
    for (const width of [320, 1280]) {
        await writePage(page, { width, title: 'Prints', body: ON_PAGE(flushList()) });
        for (const scale of [1, 2]) {
            if (scale !== 1) await doubled(page, browserName);
            const drawn = await box(page.locator('.prints svg').first());
            const at = `${String(width)}px, ${String(scale)} times the text size`;
            expect(drawn.height, at).toBeGreaterThan(0);
            expect(drawn.width / drawn.height, at).toBeCloseTo(2, 1);
        }
    }
});

test("takes the tile's inner corners at a flush picture's top, at any radius a page sets", async ({
    page,
}) => {
    for (const radius of ['', '0px', '2rem']) {
        await writePage(page, {
            title: 'Prints',
            css: `.prints { --dk-tile-picture-height: 8rem; ${radius && `--dk-radius-large: ${radius};`} }`,
            body: ON_PAGE(flushList()),
        });
        const tile = page.locator('.prints .dk-row').first();
        const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'].map(
            (corner) => `border-${corner}-radius`
        );
        const drawn = await style(tile.locator('.dk-row-picture'), ...corners);
        const outer = parseFloat(
            (await style(tile, 'border-top-left-radius'))['border-top-left-radius'] ?? ''
        );
        const inner = `${String(Math.max(0, outer - 1))}px`;
        expect(
            corners.map((corner) => drawn[corner]),
            radius
        ).toEqual([inner, inner, '0px', '0px']);
    }
});

test("keeps a tile's ring whole around a flush picture, on a link, a button and a covered tile", async ({
    page,
    browserName,
}) => {
    await writePage(page, {
        title: 'Prints',
        css: '.prints { --dk-tile-picture-height: 8rem; }',
        body: ON_PAGE(`<p><a href="#before" id="before">Before</a></p>${flushList()}`),
    });
    await ringByKeyboard(page.locator('#before'), browserName);
    const offset = await lengthOf(page, 'var(--dk-ring-offset)');
    for (const name of ['Link', 'Button', 'Covered']) {
        await page.keyboard.press(tabKey(browserName));
        const tile = page.locator('.prints .dk-row', { hasText: name });
        expect(await tile.evaluate((row) => row.contains(document.activeElement)), name).toBe(true);
        const ring = await style(tile, 'outline-style', 'outline-offset', 'overflow', 'clip-path');
        expect(ring, name).toEqual({
            'outline-style': 'solid',
            'outline-offset': `${String(offset)}px`,
            overflow: 'visible',
            'clip-path': 'none',
        });
        // The picture stays inside the tile's edge, so none of it lies under the ring outside.
        const edge = await box(tile);
        const picture = await box(tile.locator('.dk-row-picture'));
        expect(picture.x, name).toBeGreaterThan(edge.x);
        expect(picture.y, name).toBeGreaterThan(edge.y);
        expect(picture.x + picture.width, name).toBeLessThan(edge.x + edge.width);
    }
});

test("keeps a picture inside its tile's padding where the list does not ask for flush pictures", async ({
    page,
}) => {
    await writePage(page, {
        title: 'Prints',
        css: '.prints { --dk-tile-picture-height: 8rem; }',
        body: ON_PAGE(flushList('')),
    });
    for (const { name, padding, picture } of await standing(page)) {
        if (!picture) continue;
        expect(picture.top, name).toBeCloseTo(padding.top, 0);
        expect(picture.left, name).toBeCloseTo(padding.side, 0);
        expect(picture.right, name).toBeCloseTo(padding.side, 0);
    }
});

for (const theme of ['light', 'dark'] as const)
    test(
        `names the reference's tiles with flush pictures by their words, with no audit findings, in the ${theme} theme`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            await writePage(page, {
                theme,
                title: 'Prints',
                css: '.prints { --dk-tile-picture-height: 8rem; }',
                body: ON_PAGE(renderToStaticMarkup(tilePicturesFlush)),
            });
            for (const name of [/^Harbor ?, Photograph$/, /^Dunes ?, Screen print$/])
                await expect(page.getByRole('link', { name })).toBeVisible();
            const results = await new AxeBuilder({ page }).analyze();
            expect(results.violations.map(({ id }) => id)).toEqual([]);
        }
    );

/** The columns a list's tiles stand in, and the room between two columns and between two rows. */
const roomBetween = async (page: Page, label: string) => {
    const drawn = await page
        .getByRole('list', { name: label, exact: true })
        .locator('.dk-row')
        .evaluateAll((tiles) =>
            tiles.map((tile) => tile.getBoundingClientRect().toJSON() as DOMRect)
        );
    const [first, second] = drawn;
    if (!first || !second) throw new Error('expected two tiles');
    const columns = new Set(drawn.map(({ left }) => Math.round(left))).size;
    const under = drawn[columns];
    if (!under) throw new Error('expected a second row of tiles');
    return {
        columns,
        across: columns > 1 ? second.left - first.right : undefined,
        down: under.top - first.bottom,
        width: first.width,
    };
};

test("stands tiles apart by --dk-tile-gap on a page's root or one list, the columns that fit worked out with it", async ({
    page,
}) => {
    const lists =
        pictureList('One', 'dk-rows-tiles dk-rows-columns one') +
        pictureList('Two', 'dk-rows-tiles dk-rows-columns');
    const least = 200;
    // Room for four tiles and three steps between them, and not for three of a wider gap.
    const css = `main { width: ${String(4 * least + 3 * 12)}px; } .dk-rows-columns { --dk-tile-least: ${String(least)}px; }`;
    const draw = (own: string) =>
        writePage(page, {
            title: 'Pages',
            css: css + own,
            body: `<main><h1>Pages</h1>${lists}</main>`,
        });
    const padding = () => style(page.locator('.one .dk-row').first(), 'padding');

    await draw('');
    const unset = await roomBetween(page, 'One');
    const step = await lengthOf(page, 'var(--dk-space-3)');
    expect(unset.columns).toBe(4);
    expect(unset.across).toBeCloseTo(step, 0);
    expect(unset.down).toBeCloseTo(step, 0);
    const padded = await padding();

    await draw('.one { --dk-tile-gap: 40px; }');
    const one = await roomBetween(page, 'One');
    expect(one.columns).toBe(3);
    expect(one.across).toBeCloseTo(40, 0);
    expect(one.down).toBeCloseTo(40, 0);
    expect(await padding()).toEqual(padded);
    expect(await roomBetween(page, 'Two')).toEqual(unset);

    await draw(':root { --dk-tile-gap: 40px; }');
    for (const label of ['One', 'Two']) expect(await roomBetween(page, label), label).toEqual(one);

    await draw('.one { --dk-tile-gap: 0px; }');
    expect((await roomBetween(page, 'One')).across).toBeCloseTo(0, 0);
});

test("keeps the tiles in a widget at design-kit's own gap where the host page's root sets another", async ({
    page,
}) => {
    await writePage(page, {
        width: 800,
        title: 'Pages',
        css: ':root { --dk-tile-gap: 40px; }',
        body: `<main><h1>Pages</h1><div class="dk-widget">${pictureList('Widget', 'dk-rows-tiles dk-rows-columns')}</div></main>`,
    });
    const { down } = await roomBetween(page, 'Widget');
    expect(down).toBeCloseTo(await lengthOf(page, 'var(--dk-space-3)'), 0);
});

const SCORED = [
    ['Flip 7', 'Push your luck to 200.', '3 or more players'],
    ['Skyjo', 'The lowest score wins.', '2 to 8 players'],
    ['Wizard', 'Call the tricks you take.', '3 to 6 players'],
] as const;

/**
 * Cards in columns that lead nowhere, each game's name a heading over two paragraphs, then the same
 * words as link tiles written in spans, the next stop for the keyboard after the cards' heading.
 */
const cards = (): string =>
    '<main><h1>Scorekeeper</h1><h2 id="games">The games it scores</h2>' +
    '<ul class="dk-rows dk-rows-tiles dk-rows-columns" role="list" aria-labelledby="games">' +
    SCORED.map(
        ([name, rule, players]) =>
            `<li><div class="dk-row"><div class="dk-row-text"><h3 class="dk-row-title">${name}</h3>` +
            `<p class="dk-row-detail">${rule}</p><p class="dk-row-detail">${players}</p></div></div></li>`
    ).join('') +
    '</ul><h2>Start a game</h2><ul class="dk-rows dk-rows-tiles dk-rows-columns" role="list" aria-label="Start">' +
    SCORED.map(
        ([name, rule, players], at) =>
            `<li><a class="dk-row" href="#start-${String(at)}"><span class="dk-row-text"><span class="dk-row-title">${name}</span>` +
            `<span class="dk-visually-hidden">,</span> <span class="dk-row-detail">${rule}</span>` +
            `<span class="dk-row-detail">${players}</span></span><span class="dk-row-sign" aria-hidden="true">›</span></a></li>`
    ).join('') +
    '</ul></main>';

for (const [width, scale] of [
    [320, 1],
    [1280, 1],
    [1280, 2],
] as const)
    test(`draws a card that leads nowhere as a tile with no sign, press or stop, its words as tall as a link tile's, at ${String(width)}px and ${String(scale)} times the text size`, async ({
        page,
        browserName,
    }) => {
        const at = `${String(width)}px at ${String(scale)}x`;
        await writePage(page, { width, title: 'Scorekeeper', body: cards() });
        if (scale === 2) await doubled(page, browserName);
        const list = page.getByRole('list', { name: 'The games it scores' });
        const card = list.locator('.dk-row');
        await expect(card, at).toHaveCount(SCORED.length);
        // A heading and paragraphs keep no margin of their own in a row's words.
        const margins = await list
            .locator('.dk-row-text > *')
            .evaluateAll((words) => words.map((word) => getComputedStyle(word).margin));
        expect(margins, at).toEqual(Array<string>(SCORED.length * 3).fill('0px'));
        // So the words stand as tall as the same words written as a link tile's spans.
        const [cardWords, tileWords] = await Promise.all([
            box(card.first().locator('.dk-row-text')),
            box(page.getByRole('list', { name: 'Start' }).locator('.dk-row-text').first()),
        ]);
        expect(Math.round(cardWords.height), at).toBe(Math.round(tileWords.height));
        await expect(list.locator('.dk-row-sign'), at).toHaveCount(0);
        const drawn = await card.evaluateAll((rows) =>
            rows.map((row) => {
                const tile = row.getBoundingClientRect();
                const text = row.querySelector('.dk-row-text')?.getBoundingClientRect();
                return {
                    x: Math.round(tile.x),
                    y: Math.round(tile.y),
                    height: Math.round(tile.height),
                    // How far the words start below the card's top, and whether they end inside it.
                    top: Math.round((text?.top ?? 0) - tile.top),
                    inside: (text?.right ?? Infinity) <= tile.right + 0.5,
                };
            })
        );
        if (width === 320) expect(new Set(drawn.map(({ x }) => x)).size, at).toBe(1);
        if (scale === 1 && width === 1280) {
            // Three on a line at one height.
            expect(new Set(drawn.map(({ y }) => y)).size, at).toBe(1);
            expect(new Set(drawn.map(({ height }) => height)).size, at).toBe(1);
        }
        // The words start at each card's top, alike in each, and are whole inside it.
        expect(new Set(drawn.map(({ top }) => top)).size, at).toBe(1);
        expect(
            drawn.every(({ inside }) => inside),
            at
        ).toBe(true);
        expect(await cutOff(page, '[aria-labelledby="games"] .dk-row-text > *'), at).toEqual([]);
        expect(await sideways(page), at).toBe(0);
        // Under a pointer and a pressing finger, nothing says the card does anything.
        const title = card.first().locator('.dk-row-title');
        await title.hover();
        await page.mouse.down();
        expect(await style(title, 'text-decoration-line'), at).toEqual({
            'text-decoration-line': 'none',
        });
        expect((await style(card.first(), 'cursor'))['cursor'], at).toBe('auto');
        await page.mouse.up();
        // From the cards' heading the keyboard goes past them to the first link tile.
        await page.getByRole('heading', { name: 'The games it scores' }).click();
        await page.keyboard.press(tabKey(browserName));
        expect(
            await page.evaluate(() => document.activeElement?.getAttribute('href') ?? null),
            at
        ).toBe('#start-0');
    });

/** A tile's mark as the reference writes it, hidden from a screen reader, holding the element given. */
const markOf = (held: string): string =>
    `<span class="dk-row-mark" aria-hidden="true">${held}</span>`;

/** A mark holding glyphs in a span, as the reference writes them, with the span's attributes. */
const glyphsOf = (glyphs: string, attributes = ''): string =>
    markOf(`<span${attributes}>${glyphs}</span>`);

/** A drawing for a mark, a square as tall as the mark's text, in the text's color. */
const DRAWN =
    '<svg width="1em" height="1em" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="currentColor"/></svg>';

/** A card that leads nowhere holding a mark, then what else it holds, then its words. */
const markedCard = (
    mark: string,
    [name, rule, players]: readonly [string, string, string],
    before = ''
): string =>
    `<li><div class="dk-row">${mark}${before}<div class="dk-row-text"><h3 class="dk-row-title">${name}</h3>` +
    `<p class="dk-row-detail">${rule}</p><p class="dk-row-detail">${players}</p></div></div></li>`;

/** A game's mark, as Game Table Tally writes each. */
const GLYPHS = ['7', '−2', '✦'] as const;

/** The scored games as cards in columns, each holding its game's mark. */
const markedCards = (): string =>
    '<ul class="dk-rows dk-rows-tiles dk-rows-columns" role="list" aria-label="Games">' +
    SCORED.map((words, at) => markedCard(glyphsOf(GLYPHS[at] ?? ''), words)).join('') +
    '</ul>';

/**
 * Each tile holding a mark in the list given, as drawn: the tile's box and the inner edges of its
 * padding, the box of what the mark holds rather than its line, the words' box, the box of a
 * picture where the tile holds one, the mark's size, and the size `min(7rem, 50cqi)` comes to on
 * the tile, half its content's width at most.
 */
const marksDrawn = (list: Locator) =>
    list.locator('.dk-row:has(> .dk-row-mark)').evaluateAll((rows) =>
        rows.map((row) => {
            const sides = (rect: DOMRect) => ({
                left: rect.left,
                right: rect.right,
                top: rect.top,
                bottom: rect.bottom,
            });
            const mark = row.querySelector('.dk-row-mark');
            const text = row.querySelector('.dk-row-text');
            if (!mark || !text) throw new Error('expected a mark and words in the tile');
            const held = document.createRange();
            held.selectNodeContents(mark);
            const tile = row.getBoundingClientRect();
            const own = getComputedStyle(row);
            const left =
                tile.left +
                Number.parseFloat(own.borderLeftWidth) +
                Number.parseFloat(own.paddingLeft);
            const right =
                tile.right -
                Number.parseFloat(own.borderRightWidth) -
                Number.parseFloat(own.paddingRight);
            const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
            const picture = row.querySelector('.dk-row-picture')?.getBoundingClientRect();
            return {
                tile: sides(tile),
                inner: { left, right },
                glyph: sides(held.getBoundingClientRect()),
                words: sides(text.getBoundingClientRect()),
                picture: picture ? sides(picture) : null,
                size: Number.parseFloat(getComputedStyle(mark.firstElementChild ?? mark).fontSize),
                wanted: Math.min(7 * rem, (right - left) / 2),
                rtl: own.direction === 'rtl',
            };
        })
    );

/**
 * Holds each marked tile drawn to the design: the mark at `min(7rem, 50cqi)`, whole inside its
 * tile, standing at the tile's end on a line over its words and any picture, so it crosses
 * neither.
 */
const heldOverWords = (drawn: Awaited<ReturnType<typeof marksDrawn>>, at: string): void => {
    expect(drawn.length, at).toBeGreaterThan(0);
    for (const [
        index,
        { tile, inner, glyph, words, picture, size, wanted, rtl },
    ] of drawn.entries()) {
        const which = `${at}, tile ${String(index + 1)}`;
        expect(size, which).toBeCloseTo(wanted, 0);
        expect(glyph.left, which).toBeGreaterThanOrEqual(tile.left - 0.5);
        expect(glyph.right, which).toBeLessThanOrEqual(tile.right + 0.5);
        expect(glyph.top, which).toBeGreaterThanOrEqual(tile.top - 0.5);
        expect(glyph.bottom, which).toBeLessThanOrEqual(tile.bottom + 0.5);
        expect(glyph.bottom, which).toBeLessThanOrEqual(words.top + 0.5);
        if (picture) expect(glyph.bottom, which).toBeLessThanOrEqual(picture.top + 0.5);
        // At the end the writing direction gives, the right in a tile written left to right.
        const end = rtl ? glyph.left - inner.left : inner.right - glyph.right;
        expect(Math.abs(end), which).toBeLessThanOrEqual(1);
    }
};

for (const width of [320, 390, 1280] as const)
    for (const scale of [1, 2] as const)
        test(`holds a tile's mark over its words at the end, neither crossing them nor cut off, at ${String(width)}px and ${String(scale)} times the text size`, async ({
            page,
            browserName,
        }) => {
            const at = `${String(width)}px at ${String(scale)}x`;
            await writePage(page, {
                width,
                title: 'Scorekeeper',
                body: `<main><h1>Scorekeeper</h1>${markedCards()}</main>`,
            });
            if (scale === 2) await doubled(page, browserName);
            heldOverWords(await marksDrawn(page.getByRole('list', { name: 'Games' })), at);
            expect(await sideways(page), at).toBe(0);
        });

for (const scale of [1, 2] as const)
    test(`fits a mark of two wide glyphs in a tile in a narrow container at ${String(scale)} times the text size`, async ({
        page,
        browserName,
    }) => {
        const at = `${String(scale)}x`;
        await writePage(page, {
            width: 390,
            title: 'Scorekeeper',
            css: '.narrow { width: 180px; }',
            body:
                '<main><h1>Scorekeeper</h1><div class="narrow"><ul class="dk-rows dk-rows-tiles" role="list" aria-label="Games">' +
                markedCard(glyphsOf('−2'), ['Skyjo', 'The lowest score wins.', '2 to 8 players']) +
                markedCard(glyphsOf('WW'), ['Wide', 'A mark of two wide letters.', 'Any players']) +
                '</ul></div></main>',
        });
        if (scale === 2) await doubled(page, browserName);
        const drawn = await marksDrawn(page.getByRole('list', { name: 'Games' }));
        expect(drawn.length, at).toBe(2);
        // Half the tile is less than 7rem here, so the tile's own width sets the mark's size.
        for (const { size } of drawn) expect(size, at).toBeLessThan(scale * 16 * 7);
        heldOverWords(drawn, at);
    });

test("holds a tile's mark on its first line over a picture at its start and one across its top", async ({
    page,
}) => {
    const flip = ['Flip 7', 'With a picture at its start.', '3 or more players'] as const;
    const skyjo = ['Skyjo', 'With a picture across its top.', '2 to 8 players'] as const;
    const picture = (size: string) =>
        `<img class="dk-row-picture" src="${PICTURE}" alt="" width="${size}" height="90">`;
    for (const width of [390, 1280]) {
        await writePage(page, {
            width,
            title: 'Scorekeeper',
            body:
                '<main><h1>Scorekeeper</h1>' +
                `<ul class="dk-rows dk-rows-tiles" role="list" aria-label="Start">${markedCard(glyphsOf('7'), flip, picture('90'))}</ul>` +
                `<ul class="dk-rows dk-rows-tiles dk-rows-columns" role="list" aria-label="Top">${markedCard(glyphsOf('−2'), skyjo, picture('160'))}</ul></main>`,
        });
        for (const name of ['Start', 'Top']) {
            const at = `${name} at ${String(width)}px`;
            const drawn = await marksDrawn(page.getByRole('list', { name }));
            heldOverWords(drawn, at);
            const [tile] = drawn;
            if (!tile?.picture) throw new Error(`expected a picture in the tile, ${at}`);
            // At the start the picture stands beside the words, across the top above them.
            if (name === 'Start')
                expect(tile.picture.right, at).toBeLessThanOrEqual(tile.words.left + 0.5);
            else expect(tile.picture.bottom, at).toBeLessThanOrEqual(tile.words.top + 0.5);
        }
    }
});

for (const theme of ['light', 'dark'] as const)
    test(`draws a drawn mark in the text's color in the ${theme} theme, its tile as tall as a glyph's`, async ({
        page,
    }) => {
        const words = ['Wizard', 'Call the tricks you take.', '3 to 6 players'] as const;
        await writePage(page, {
            width: 390,
            theme,
            title: 'Scorekeeper',
            body:
                '<main><h1>Scorekeeper</h1>' +
                `<ul class="dk-rows dk-rows-tiles" role="list" aria-label="Drawn">${markedCard(markOf(DRAWN), words)}</ul>` +
                `<ul class="dk-rows dk-rows-tiles" role="list" aria-label="Glyph">${markedCard(glyphsOf('7'), words)}</ul></main>`,
        });
        const drawn = page.getByRole('list', { name: 'Drawn' }).locator('.dk-row');
        heldOverWords(await marksDrawn(page.getByRole('list', { name: 'Drawn' })), theme);
        const [fill, text] = await Promise.all([
            style(drawn.locator('circle'), 'fill'),
            style(drawn, 'color'),
        ]);
        expect(fill['fill'], theme).toBe(text['color']);
        expect(text['color'], theme).toBe(await colorOf(page, 'var(--dk-text)'));
        const glyph = page.getByRole('list', { name: 'Glyph' }).locator('.dk-row');
        expect(
            Math.abs((await box(drawn)).height - (await box(glyph)).height),
            theme
        ).toBeLessThanOrEqual(1);
    });

test("holds a tile's mark at its left edge where the tile is written right to left", async ({
    page,
}) => {
    for (const width of [390, 1280]) {
        await writePage(page, {
            width,
            title: 'Scorekeeper',
            body:
                '<main dir="rtl"><h1>Scorekeeper</h1><ul class="dk-rows dk-rows-tiles dk-rows-columns" role="list" aria-label="Games">' +
                SCORED.map((words, at) =>
                    markedCard(glyphsOf(GLYPHS[at] ?? '', ' dir="ltr"'), words)
                ).join('') +
                '</ul></main>',
        });
        const at = `${String(width)}px`;
        const list = page.getByRole('list', { name: 'Games' });
        const drawn = await marksDrawn(list);
        expect(
            drawn.every(({ rtl }) => rtl),
            at
        ).toBe(true);
        heldOverWords(drawn, at);
        // The glyphs written left to right keep their order, the minus before the two.
        const [minus, two] = await list
            .locator('.dk-row-mark [dir="ltr"]')
            .nth(1)
            .evaluate((glyphs) =>
                [0, 1].map((index) => {
                    const glyph = document.createRange();
                    const text = glyphs.firstChild;
                    if (!text) throw new Error('expected the glyphs as text');
                    glyph.setStart(text, index);
                    glyph.setEnd(text, index + 1);
                    return glyph.getBoundingClientRect().left;
                })
            );
        expect(minus, at).toBeLessThan(two ?? 0);
    }
});

test("copies a tile's words and not its mark when the whole tile is selected", async ({ page }) => {
    await writePage(page, {
        width: 1280,
        title: 'Scorekeeper',
        body: `<main><h1>Scorekeeper</h1>${markedCards()}</main>`,
    });
    const copied = await page
        .getByRole('list', { name: 'Games' })
        .locator('.dk-row')
        .evaluateAll((rows) =>
            rows.map((row) => {
                const selection = getSelection();
                if (!selection) throw new Error('expected a selection');
                selection.selectAllChildren(row);
                const words = selection.toString().trim();
                selection.removeAllRanges();
                return words;
            })
        );
    expect(copied.length).toBe(SCORED.length);
    const times = (words: string, glyph: string) => words.split(glyph).length - 1;
    for (const [at, words] of copied.entries()) {
        const own = SCORED[at] ?? ['', '', ''];
        const glyph = GLYPHS[at] ?? '';
        // The words start with the game's name, and hold its mark only where the words do.
        expect(words.startsWith(own[0]), words).toBe(true);
        expect(times(words, glyph), words).toBe(times(own.join(' '), glyph));
    }
});

test('draws a mark in a link tile, a tile with actions or a button, or a list in a tile as a plain span at the body size', async ({
    page,
}) => {
    await writePage(page, {
        width: 390,
        title: 'Scorekeeper',
        body:
            '<main><h1>Scorekeeper</h1><ul class="dk-rows dk-rows-tiles" role="list" aria-label="Start">' +
            `<li><a class="dk-row" href="#flip-7">${glyphsOf('7')}<span class="dk-row-text"><span class="dk-row-title">Flip 7</span></span>` +
            '<span class="dk-row-sign" aria-hidden="true">›</span></a></li>' +
            `<li><div class="dk-row">${glyphsOf('−2')}<span class="dk-row-text"><span class="dk-row-title">Skyjo</span></span>` +
            '<span class="dk-row-actions"><a class="dk-button" href="#skyjo">Play</a></span></div></li>' +
            `<li><div class="dk-row">${glyphsOf('9')}<span class="dk-row-text"><span class="dk-row-title">Ben</span></span>` +
            '<button type="button" class="dk-button">Remove</button></div></li>' +
            '<li><div class="dk-row"><div class="dk-row-text"><h2 class="dk-row-title">Wizard</h2>' +
            `<ul class="dk-rows" role="list"><li><div class="dk-row">${glyphsOf('✦')}` +
            '<span class="dk-row-text"><span class="dk-row-title">Ana</span></span></div></li></ul></div></div></li></ul></main>',
    });
    const rows = page.locator('.dk-row:has(> .dk-row-mark)');
    await expect(rows).toHaveCount(4);
    for (const row of await rows.all()) {
        const [mark, glyphs, own] = await Promise.all([
            style(row.locator('> .dk-row-mark'), 'opacity', 'user-select', 'container-type'),
            style(row.locator('> .dk-row-mark > span'), 'font-size'),
            style(row, 'font-size'),
        ]);
        const named = (await row.locator('.dk-row-title').first().textContent()) ?? '';
        expect(mark, named).toEqual({
            opacity: '1',
            'user-select': 'auto',
            'container-type': 'normal',
        });
        expect(glyphs['font-size'], named).toBe(own['font-size']);
    }
});

test("keeps a figure beside a marked tile's words, under its mark", async ({ page }) => {
    await writePage(page, {
        width: 390,
        title: 'Scorekeeper',
        body:
            '<main><h1>Scorekeeper</h1><ul class="dk-rows dk-rows-tiles" role="list" aria-label="Games">' +
            `<li><div class="dk-row">${glyphsOf('7')}<span class="dk-row-text"><span class="dk-row-title">Flip 7</span></span>` +
            '<span class="dk-row-figure">212</span></div></li></ul></main>',
    });
    const list = page.getByRole('list', { name: 'Games' });
    heldOverWords(await marksDrawn(list), 'with a figure');
    const [title, words, figure, glyph] = await Promise.all([
        box(list.locator('.dk-row-title')),
        box(list.locator('.dk-row-text')),
        box(list.locator('.dk-row-figure')),
        box(list.locator('.dk-row-mark > span')),
    ]);
    // On the title's line, set by its baseline, rather than under the words.
    expect(figure.y).toBeLessThan(title.y + title.height);
    expect(figure.x).toBeGreaterThanOrEqual(words.x + words.width - 0.5);
    expect(figure.y).toBeGreaterThanOrEqual(glyph.y + glyph.height - 0.5);
});

test("sets a marked tile's words as wide as the same tile's without a mark", async ({ page }) => {
    const words = ['Flip 7', 'Short.', '3 or more players'] as const;
    await writePage(page, {
        width: 390,
        title: 'Scorekeeper',
        body:
            '<main><h1>Scorekeeper</h1><ul class="dk-rows dk-rows-tiles" role="list" aria-label="Games">' +
            markedCard(glyphsOf('7'), words) +
            markedCard('', words) +
            '</ul></main>',
    });
    const [marked, plain] = await page
        .getByRole('list', { name: 'Games' })
        .locator('.dk-row-text')
        .evaluateAll((texts) => texts.map((text) => text.getBoundingClientRect().width));
    expect(marked).toBeGreaterThan(0);
    expect(Math.abs((marked ?? 0) - (plain ?? 0))).toBeLessThanOrEqual(0.5);
});

test('sizes a marked tile by its words where the tile is as wide as they are', async ({ page }) => {
    const words = ['Flip 7', 'Push your luck to 200.', '3 or more players'] as const;
    await writePage(page, {
        width: 1280,
        title: 'Scorekeeper',
        css: '.fit { display: inline-block; } .item { display: flex; }',
        body:
            '<main><h1>Scorekeeper</h1>' +
            `<div class="fit"><ul class="dk-rows dk-rows-tiles" role="list" aria-label="Marked">${markedCard(glyphsOf('7'), words)}</ul></div>` +
            `<div class="fit"><ul class="dk-rows dk-rows-tiles" role="list" aria-label="Plain">${markedCard('', words)}</ul></div>` +
            `<div class="item"><div><ul class="dk-rows dk-rows-tiles" role="list" aria-label="In a flex item">${markedCard(glyphsOf('7'), words)}</ul></div></div></main>`,
    });
    const plain = page.getByRole('list', { name: 'Plain' });
    const [plainTile, plainWords] = await Promise.all([
        box(plain.locator('.dk-row')),
        box(plain.locator('.dk-row-text')),
    ]);
    for (const name of ['Marked', 'In a flex item']) {
        const list = page.getByRole('list', { name });
        const [tile, text] = await Promise.all([
            box(list.locator('.dk-row')),
            box(list.locator('.dk-row-text')),
        ]);
        // The words keep their lines, so the tile is at least as wide as the same tile with no mark.
        expect(tile.width, name).toBeGreaterThanOrEqual(plainTile.width - 0.5);
        expect(Math.round(text.height), name).toBe(Math.round(plainWords.height));
        heldOverWords(await marksDrawn(list), name);
    }
});

test('keeps the titles of tiles that each hold a mark level across a line', async ({ page }) => {
    await writePage(page, {
        width: 1280,
        title: 'Scorekeeper',
        body: `<main><h1>Scorekeeper</h1>${markedCards()}</main>`,
    });
    const tops = await page
        .getByRole('list', { name: 'Games' })
        .locator('.dk-row-title')
        .evaluateAll((titles) =>
            titles.map((title) => Math.round(title.getBoundingClientRect().top))
        );
    expect(tops.length).toBe(SCORED.length);
    expect(new Set(tops).size).toBe(1);
});

test("hides the reference's marks from a screen reader, so a card is named by its words alone", async ({
    page,
}) => {
    const markup = renderToStaticMarkup(tileCards);
    const marks = [...markup.matchAll(/<span class="dk-row-mark"[^>]*>/g)].map(([tag]) => tag);
    expect(marks.length).toBeGreaterThan(0);
    for (const tag of marks) expect(tag).toContain('aria-hidden="true"');
    await writePage(page, {
        width: 1280,
        title: 'Scorekeeper',
        body: `<main><h1>Scorekeeper</h1>${markup}</main>`,
    });
    await expect(page.getByRole('list', { name: 'The games it scores' })).toMatchAriaSnapshot(`
        - list "The games it scores":
          - listitem:
            - heading "Flip 7" [level=3]
            - paragraph: Push your luck to 200.
            - paragraph: 3 or more players
    `);
});

test("leaves a quote a page puts among a row's words its own margin, beside a heading with none", async ({
    page,
}) => {
    await writePage(page, {
        width: 390,
        title: 'Scorekeeper',
        body:
            '<main><h1>Scorekeeper</h1><ul class="dk-rows dk-rows-tiles" role="list" aria-label="Games">' +
            '<li><div class="dk-row"><div class="dk-row-text"><h2 class="dk-row-title">Flip 7</h2>' +
            '<blockquote id="rules">Push your luck to 200.</blockquote></div></div></li></ul></main>',
    });
    const rules = await style(page.locator('#rules'), 'margin-top', 'margin-bottom');
    expect(rules['margin-top']).not.toBe('0px');
    expect(rules['margin-bottom']).not.toBe('0px');
    expect((await style(page.getByRole('heading', { name: 'Flip 7' }), 'margin'))['margin']).toBe(
        '0px'
    );
});

test("names each card's heading by its words, at the level under the list's own", async ({
    page,
}) => {
    await writePage(page, { width: 1280, title: 'Scorekeeper', body: cards() });
    await expect(page.getByRole('list', { name: 'The games it scores' })).toMatchAriaSnapshot(`
        - list "The games it scores":
          - listitem:
            - heading "Flip 7" [level=3]
            - paragraph: Push your luck to 200.
            - paragraph: 3 or more players
          - listitem:
            - heading "Skyjo" [level=3]
            - paragraph: The lowest score wins.
            - paragraph: 2 to 8 players
          - listitem:
            - heading "Wizard" [level=3]
            - paragraph: Call the tricks you take.
            - paragraph: 3 to 6 players
    `);
});

for (const theme of ['light', 'dark'] as const)
    test(
        `has no audit findings for the reference's cards that lead nowhere in the ${theme} theme`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            await writePage(page, {
                width: 1280,
                theme,
                title: 'Scorekeeper',
                body: `<main><h1>Scorekeeper</h1>${renderToStaticMarkup(tileCards)}</main>`,
            });
            const results = await new AxeBuilder({ page }).analyze();
            expect(results.violations.map(({ id }) => id)).toEqual([]);
        }
    );

const ADDRESS = 'name@example.com';

/** The reference's copy button, still hidden as it waits for its script, marked to keep its room. */
const WAITING_COPY =
    '<button type="button" class="dk-button dk-copy" hidden="" data-waits=""><span class="dk-copy-words">' +
    '<span>Copy</span><span aria-hidden="true">Copied</span><span aria-hidden="true">Selected</span>' +
    '</span> <span class="dk-visually-hidden">email address</span></button>';

/** The reference's tile with actions on its own in one column, as a tile with room. */
const actionsTile = (classes: string): string =>
    `<ul class="${classes}" role="list"><li><div class="dk-row"><span class="dk-row-text">` +
    `<span class="dk-row-title">Email</span><span class="dk-visually-hidden">,</span> ` +
    `<span class="dk-row-detail">${ADDRESS}</span></span><span class="dk-row-actions">` +
    `<a class="dk-button" href="mailto:${ADDRESS}">Email me</a>${WAITING_COPY}</span></div></li></ul>`;

/**
 * The reference's tile with actions beside a link tile in columns, the same tile alone in a list of
 * tiles in one column, and the same row in a plain list of rows.
 */
const contact = (): string =>
    '<main><h1>Contact</h1>' +
    `<section id="columns">${renderToStaticMarkup(tileActions)}</section>` +
    `<section id="alone">${actionsTile('dk-rows dk-rows-tiles')}</section>` +
    `<section id="plain">${actionsTile('dk-rows')}</section></main>`;

/** Each row's height and its group of buttons' place, by the section it stands in. */
const rowsDrawn = (page: Page) =>
    page.locator('.dk-row').evaluateAll((rows) =>
        rows.map((row) => {
            const group = row.querySelector('.dk-row-actions')?.getBoundingClientRect();
            return {
                at: row.closest('section')?.id ?? '',
                height: row.getBoundingClientRect().height,
                group: group ? [group.x, group.y, group.width, group.height] : [],
            };
        })
    );

for (const [width, scale] of [
    [320, 1],
    [1280, 1],
    [1280, 2],
] as const)
    test(`draws a tile with actions, its address selectable and its copy button's room kept, beside a link tile as tall, at ${String(width)}px and ${String(scale)} times the text size`, async ({
        page,
        browserName,
    }) => {
        const at = `${String(width)}px at ${String(scale)}x`;
        await writePage(page, { width, title: 'Contact', body: contact() });
        if (scale === 2) await doubled(page, browserName);
        // The rows stand as tall, their groups where they were, before and after the button shows.
        const waiting = await rowsDrawn(page);
        await page
            .locator('.dk-copy')
            .evaluateAll((buttons) =>
                buttons.forEach((button) => button.removeAttribute('hidden'))
            );
        await expect(page.locator('.dk-copy').first(), at).toBeVisible();
        expect(await rowsDrawn(page), at).toEqual(waiting);
        // Beside the words and centered on the tile's line where it has room, under them at its
        // end where it does not.
        const tile = page.locator('#alone .dk-row');
        const place = await tile.evaluate((row) => {
            const frame = row.getBoundingClientRect();
            const own = getComputedStyle(row);
            const words = row.querySelector('.dk-row-text')?.getBoundingClientRect();
            const group = row.querySelector('.dk-row-actions')?.getBoundingClientRect();
            const last = row
                .querySelector('.dk-row-actions > :last-child')
                ?.getBoundingClientRect();
            if (!words || !group || !last) return null;
            return {
                beside: group.left >= words.right - 0.5 && group.top < words.bottom,
                under: group.top >= words.bottom - 0.5,
                offCenter: Math.abs(group.top + group.height / 2 - (frame.top + frame.height / 2)),
                fromEnd: Math.abs(
                    frame.right -
                        parseFloat(own.borderRightWidth) -
                        parseFloat(own.paddingRight) -
                        last.right
                ),
            };
        });
        expect(place, at).not.toBeNull();
        if (width === 320) {
            expect(place?.under, at).toBe(true);
            expect(place?.fromEnd, at).toBeLessThanOrEqual(1);
        } else {
            expect(place?.beside, at).toBe(true);
            expect(place?.offCenter, at).toBeLessThanOrEqual(1);
        }
        await expect(tile.locator('.dk-row-sign'), at).toHaveCount(0);
        // A link tile beside it on its line stands as tall.
        const [actions, link] = await page
            .locator('#columns .dk-row')
            .evaluateAll((rows) =>
                rows.map((row) => row.getBoundingClientRect().toJSON() as DOMRect)
            );
        if (actions && link && Math.round(actions.y) === Math.round(link.y))
            expect(Math.round(link.height), at).toBe(Math.round(actions.height));
        else expect(width, `${at}: the two tiles share a line on a wide page`).toBe(320);
        // The address is plain text a visitor can select, in no link or button.
        const address = page.locator('#columns .dk-row-detail').first();
        expect(
            await address.evaluate((words) => ({
                select: getComputedStyle(words).userSelect,
                inside: words.closest('a, button') !== null,
            })),
            at
        ).toEqual({ select: 'auto', inside: false });
        await address.selectText();
        expect(await page.evaluate(() => window.getSelection()?.toString()), at).toBe(ADDRESS);
        expect(await sideways(page), at).toBe(0);
    });

test('gives a copy button waiting in a tile with actions no room without script, and none on paper', async ({
    browser,
    page,
}) => {
    const plain = await browser.newContext({ javaScriptEnabled: false });
    try {
        const scriptless = await plain.newPage();
        await writePage(scriptless, { title: 'Contact', body: contact() });
        for (const button of await scriptless.locator('.dk-copy').all())
            await expect(button, 'without script').toHaveCSS('display', 'none');
    } finally {
        await plain.close();
    }
    await writePage(page, { title: 'Contact', body: contact() });
    await page.emulateMedia({ media: 'print' });
    for (const button of await page.locator('.dk-copy').all())
        await expect(button, 'on paper').toHaveCSS('display', 'none');
});

/** Attaches every copy button on the page to its row's detail, all taken down by one signal. */
const ATTACH_COPIES = `import { attachCopyButton } from './controls.js';
const stop = new AbortController();
for (const button of document.querySelectorAll('.dk-copy'))
    attachCopyButton(button, {
        source: () => button.closest('.dk-row').querySelector('.dk-row-detail'),
        status: document.querySelector('[role="log"]'),
        signal: stop.signal,
    });
window.takeDown = () => stop.abort();`;

test('leaves no room for a copy button taken down in a tile with actions, so the tile grows short again', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await servePage(page, { title: 'Contact', body: contact(), script: ATTACH_COPIES });
    const tile = page.locator('#alone .dk-row');
    const copy = tile.locator('.dk-copy');
    await expect(copy).toBeVisible();
    await expect(copy).not.toHaveAttribute('data-waits');
    const shown = (await box(tile)).height;
    await page.evaluate(() => (window as unknown as { takeDown: () => void }).takeDown());
    await expect(copy).toBeHidden();
    await expect(copy).toHaveCSS('display', 'none');
    expect((await box(tile)).height).toBeLessThan(shown);
});

test("gives a hidden copy button with no mark no room in a row's group of buttons", async ({
    page,
}) => {
    await writePage(page, {
        width: 320,
        title: 'Contact',
        body: `<main><h1>Contact</h1>${actionsTile('dk-rows dk-rows-tiles').replace(' data-waits=""', '')}</main>`,
    });
    await expect(page.locator('.dk-copy')).not.toHaveAttribute('data-waits');
    await expect(page.locator('.dk-copy')).toHaveCSS('display', 'none');
});

/**
 * The reference's covered card, its links pointed at places on the page, after a link to start the
 * keyboard from, under a box the page pins at the top of its window at `z-index: 1`, with room
 * after it to scroll the card under that box.
 */
const covered = (): string =>
    '<main><h1>Projects</h1><div class="pinned" id="pinned">Pinned</div>' +
    '<p><a href="#before" id="before">Before the list</a></p>' +
    renderToStaticMarkup(coveredCard)
        .replace('https://jasonsdevspace.com/shelflens/', '#shelflens')
        .replace('https://github.com/jasonsdevspace/shelflens', '#code') +
    '<div class="after"></div></main>';

const COVERED_CSS =
    '.pinned { position: sticky; top: 0; z-index: 1; height: 4rem; background: Canvas; }' +
    ' .after { height: 200vh; }';

/**
 * Writes the covered card's page, or another body and sheet, keeping each press's link, if any,
 * from leaving the page.
 */
const openCovered = async (
    page: Page,
    {
        width = 390,
        theme = 'light',
        body = covered(),
        css = COVERED_CSS,
    }: { width?: number; theme?: 'light' | 'dark'; body?: string; css?: string } = {}
): Promise<void> => {
    await writePage(page, { width, theme, css, title: 'Projects', body });
    await page.evaluate(() => {
        document.addEventListener('click', (event) => {
            const link = event.target instanceof Element ? event.target.closest('a') : null;
            document.body.dataset['followed'] = link?.getAttribute('href') ?? '';
            document.body.dataset['pressed'] =
                event.target instanceof Element ? event.target.id : '';
            event.preventDefault();
        });
    });
};

/** Presses the page at a point and gives the address the press followed, or none. */
const followedAt = async (page: Page, x: number, y: number): Promise<string> => {
    await page.evaluate(() => (document.body.dataset['followed'] = 'nothing pressed'));
    await page.mouse.click(x, y);
    return page.evaluate(() => document.body.dataset['followed'] ?? '');
};

for (const [width, scale] of [
    [320, 1],
    [1280, 1],
    [320, 2],
] as const)
    test(`follows a covered card's link from a press anywhere on it, and a raised link from its own, at ${String(width)}px and ${String(scale)} times the text size`, async ({
        page,
    }) => {
        const at = `${String(width)}px at ${String(scale)}x`;
        await openCovered(page, { width });
        if (scale === 2) await textSize(page, 2);
        const card = page.locator('.dk-covered');
        const drawn = await box(card, 'the covered card');
        const detail = await box(card.locator('.dk-row-detail').first(), 'the detail');
        // Half the corner's radius in from each side, a press lands inside its curve.
        const near =
            parseFloat(
                (await style(card, 'border-top-left-radius'))['border-top-left-radius'] ?? ''
            ) / 2;
        expect(near, `${at}, the tile's rounded corner`).toBeGreaterThan(3);
        for (const [x, y] of [
            [drawn.x + near, drawn.y + near],
            [drawn.x + drawn.width - near, drawn.y + near],
            [drawn.x + near, drawn.y + drawn.height - near],
            [drawn.x + drawn.width - near, drawn.y + drawn.height - near],
            [detail.x + detail.width / 2, detail.y + detail.height / 2],
        ] as const)
            expect(
                await followedAt(page, x, y),
                `${at}, a press at ${String(x)}, ${String(y)}`
            ).toBe('#shelflens');
        // Past a tile's rounded corner, inside the card's square box, the press follows nothing.
        expect(
            await followedAt(page, drawn.x + 1.5, drawn.y + 1.5),
            `${at}, a press past the card's rounded corner`
        ).toBe('');
        const raised = await box(page.locator('.dk-above-cover'), 'the raised link');
        expect(
            await followedAt(page, raised.x + raised.width / 2, raised.y + raised.height / 2),
            `${at}, a press on the raised link`
        ).toBe('#code');
        // Scrolled under the page's pinned box, the card takes no press meant for the box.
        await card.evaluate((element) =>
            window.scrollBy(0, element.getBoundingClientRect().top - 8)
        );
        const pinned = await box(page.locator('#pinned'), 'the pinned box');
        const under = await box(card, 'the covered card');
        expect(under.y, `${at}, the card under the pinned box`).toBeLessThan(
            pinned.y + pinned.height - 8
        );
        expect(
            await followedAt(page, under.x + under.width / 2, pinned.y + pinned.height - 4),
            `${at}, a press on the pinned box`
        ).toBe('');
        expect(
            await page.evaluate(() => document.body.dataset['pressed']),
            `${at}, what the press on the pinned box landed on`
        ).toBe('pinned');
    });

/** The radius a covered card's cover draws its press area at, by its top left corner. */
const coverRadius = (page: Page, selector = '.dk-cover') =>
    page
        .locator(selector)
        .evaluate((link) => getComputedStyle(link, '::after').borderTopLeftRadius);

for (const edge of [0, 2])
    test(`stops a covered card's press area at the corners --dk-covered-radius gives it outside a tiles list, with ${String(edge)}px of edge`, async ({
        page,
    }) => {
        // A figure rounded by the property in em, its link deep in a caption in smaller words.
        await openCovered(page, {
            body:
                '<main><h1>Projects</h1><figure class="dk-covered" id="card">' +
                '<div class="picture"></div><figcaption><span>Try it under ' +
                '<a class="dk-cover" href="#controls">Controls</a>.</span></figcaption></figure></main>',
            css:
                '#card { --dk-covered-radius: 1em; margin: 2rem; font-size: 1.25rem;' +
                ` border: ${String(edge)}px solid; }` +
                ' figcaption { font-size: 0.75rem; }' +
                ' .picture { height: 8rem; border-radius: inherit; background: GrayText; }',
        });
        const card = page.locator('#card');
        const drawn = await box(card, 'the covered figure');
        const corner = (await style(card, 'border-top-left-radius'))['border-top-left-radius'];
        const radius = parseFloat(corner ?? '');
        expect(radius, "the figure's rounded corner, at its own em").toBeCloseTo(
            await lengthOf(page, '1.25rem'),
            1
        );
        expect(await coverRadius(page), "the cover's corner, at the figure's em").toBe(corner);
        const { x, y, width, height } = drawn;
        // Half the radius inside the edge a press lands inside the curve. A pixel inside the edge
        // it lands in the square box past the curve, where a browser takes in the pixel the press
        // covers, so a press nearer the curve can reach it.
        for (const [inset, followed, where] of [
            [edge + radius / 2, '#controls', 'inside'],
            [edge + 1, '', 'past'],
        ] as const)
            for (const [px, py] of [
                [x + inset, y + inset],
                [x + width - inset, y + inset],
                [x + inset, y + height - inset],
                [x + width - inset, y + height - inset],
            ] as const)
                expect(
                    await followedAt(page, px, py),
                    `a press at ${String(px)}, ${String(py)}, ${where} the rounded corner`
                ).toBe(followed);
    });

test("keeps a tile's cover at the tile's inner radius and its link square, whatever --dk-covered-radius its item sets", async ({
    page,
}) => {
    await openCovered(page, { css: `${COVERED_CSS} li { --dk-covered-radius: 20px; }` });
    const tile = page.locator('.dk-covered');
    expect((await style(tile, 'border-top-left-radius'))['border-top-left-radius']).toBe(
        `${String(await lengthOf(page, 'var(--dk-radius-large)'))}px`
    );
    expect(await coverRadius(page)).toBe(
        `${String(await lengthOf(page, 'calc(var(--dk-radius-large) - 1px)'))}px`
    );
    expect(
        (await style(page.locator('.dk-cover'), 'border-top-left-radius'))['border-top-left-radius']
    ).toBe('0px');
});

test('rounds a covered figure inside a tile, and its press area, by --dk-covered-radius', async ({
    page,
}) => {
    await openCovered(page, {
        body:
            '<main><h1>Projects</h1><ul class="dk-rows dk-rows-tiles" role="list"><li>' +
            '<div class="dk-row"><figure class="dk-covered" id="figure"><figcaption>' +
            '<a class="dk-cover" href="#f">Figure</a></figcaption></figure></div></li></ul></main>',
        css: '#figure { --dk-covered-radius: 12px; }',
    });
    expect(
        (await style(page.locator('#figure'), 'border-top-left-radius'))['border-top-left-radius']
    ).toBe('12px');
    expect(await coverRadius(page)).toBe('12px');
});

test('changes the corners of no box between a covered card and its link', async ({ page }) => {
    // A callout and a grounded caption between a rounded card and its link, and a tile inside a
    // covered item of a tiles list, each beside its like outside a covered card.
    const callout = (link: string) => `<div class="dk-callout"><p>Read the ${link}.</p></div>`;
    const tile = (link: string) =>
        `<div class="dk-row"><div class="dk-row-text"><h3 class="dk-row-title">${link}</h3></div></div>`;
    await openCovered(page, {
        body:
            '<main><h1>Projects</h1>' +
            `<figure class="dk-covered" id="card">${callout('<a class="dk-cover" href="#a">notes</a>')}` +
            '<figcaption class="bar"><span><a class="dk-above-cover" href="#b">Bar</a></span></figcaption></figure>' +
            `<figure class="dk-covered" id="captioned"><figcaption class="bar"><span>` +
            '<a class="dk-cover" href="#c">Caption</a></span></figcaption></figure>' +
            `${callout('notes')}<ul class="dk-rows dk-rows-tiles" role="list">` +
            `<li class="dk-covered" id="item">${tile('<a class="dk-cover" href="#d">Tile</a>')}</li>` +
            `<li>${tile('Tile')}</li></ul></main>`,
        css:
            '#card, #captioned, #item { --dk-covered-radius: var(--dk-radius-large); }' +
            ' .bar { background: GrayText; }',
    });
    const corners = async (selector: string) =>
        await style(
            page.locator(selector).first(),
            'border-top-left-radius',
            'border-bottom-right-radius'
        );
    expect(await corners('#card .dk-callout'), 'a callout between').toEqual(
        await corners('main > .dk-callout')
    );
    for (const selector of ['#card .bar', '#captioned .bar', '#captioned span'])
        expect(await corners(selector), selector).toEqual({
            'border-top-left-radius': '0px',
            'border-bottom-right-radius': '0px',
        });
    expect(await corners('#item .dk-row'), 'a tile between').toEqual(
        await corners('li:not(.dk-covered) > .dk-row')
    );
});

/** The outline drawn on an element, its style, width, offset and color. */
const outlineOf = async (locator: Locator) => {
    const drawn = await style(
        locator,
        'outline-style',
        'outline-width',
        'outline-offset',
        'outline-color'
    );
    return {
        style: drawn['outline-style'],
        width: parseFloat(drawn['outline-width'] ?? ''),
        offset: parseFloat(drawn['outline-offset'] ?? ''),
        color: drawn['outline-color'],
    };
};

for (const [theme, forced] of [
    ['light', false],
    ['dark', false],
    ['light', true],
] as const)
    test(`rings a covered card after the keyboard, in the focus color, and a raised link on its own, in the ${theme} theme${forced ? ' in forced colors' : ''}`, async ({
        page,
        browserName,
    }) => {
        test.skip(forced && browserName !== 'chromium', 'forced colors are emulated in Chromium');
        if (forced) await forceColors(page);
        await openCovered(page, { theme });
        const card = page.locator('.dk-covered');
        const cover = page.locator('.dk-cover');
        const raised = page.locator('.dk-above-cover');
        await ringByKeyboard(page.locator('#before'), browserName);
        await page.keyboard.press(tabKey(browserName));
        await expect(cover).toBeFocused();
        const ring = await outlineOf(card);
        expect(ring.style).toBe('solid');
        if (!forced) {
            expect(ring.width).toBeCloseTo(await lengthOf(page, 'var(--dk-ring-width)'), 1);
            expect(ring.offset).toBeCloseTo(await lengthOf(page, 'var(--dk-ring-offset)'), 1);
            expect(ring.color).toBe(await colorOf(page, 'var(--dk-focus, var(--dk-accent))'));
        }
        expect((await outlineOf(cover)).style).toBe('none');
        await page.keyboard.press(tabKey(browserName));
        await expect(raised).toBeFocused();
        expect((await outlineOf(raised)).style).toBe('solid');
        expect((await outlineOf(card)).style).toBe('none');
    });

test("follows a covered card's link from a press on its mark, and rings the card after the keyboard", async ({
    page,
    browserName,
}) => {
    const body = covered().replace(
        '<div class="dk-row dk-covered">',
        `<div class="dk-row dk-covered">${glyphsOf('S')}`
    );
    expect(body).toContain('dk-row-mark');
    await openCovered(page, { body });
    const card = page.locator('.dk-covered');
    heldOverWords(await marksDrawn(page.getByRole('list', { name: 'Projects' })), 'covered');
    const mark = await box(card.locator('.dk-row-mark > span'), 'the mark');
    expect(await followedAt(page, mark.x + mark.width / 2, mark.y + mark.height / 2)).toBe(
        '#shelflens'
    );
    await ringByKeyboard(page.locator('#before'), browserName);
    await page.keyboard.press(tabKey(browserName));
    await expect(page.locator('.dk-cover')).toBeFocused();
    expect((await outlineOf(card)).style).toBe('solid');
});

test("underlines a covered card's title under a pointer and under a press, as its link's words always are", async ({
    page,
}) => {
    await openCovered(page);
    const title = page.locator('.dk-cover');
    const underlined = async () =>
        (await style(title, 'text-decoration-line'))['text-decoration-line'];
    const detail = await box(page.locator('.dk-covered .dk-row-detail').first(), 'the detail');
    await page.mouse.move(detail.x + detail.width / 2, detail.y + detail.height / 2);
    expect(await underlined(), 'under a pointer').toBe('underline');
    await page.mouse.down();
    expect(await underlined(), 'under a press').toBe('underline');
    await page.mouse.up();
});

test("names a covered card's link by its own words", async ({ page }) => {
    await openCovered(page);
    await expect(page.getByRole('link', { name: 'ShelfLens', exact: true })).toHaveClass(
        'dk-cover'
    );
});

for (const theme of ['light', 'dark'] as const)
    test(
        `has no audit findings for the reference's covered card in the ${theme} theme`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            await openCovered(page, { width: 1280, theme });
            const results = await new AxeBuilder({ page }).analyze();
            expect(results.violations.map(({ id }) => id)).toEqual([]);
        }
    );

test(
    'starts each title, and each picture, on one line across tiles in columns, a short tile beside a tall one',
    { tag: '@no-webkit' },
    async ({ page }) => {
        // The same tiles with pictures and without, the second's long title wrapping.
        const plain = (label: string) =>
            pictureList(label, 'dk-rows-tiles dk-rows-columns').replace(/<img [^>]*>/g, '');
        await writePage(page, {
            width: 1280,
            title: 'Pages',
            body: `<main><h1>Pages</h1>${pictureList('Pictured', 'dk-rows-tiles dk-rows-columns', ' width="160" height="90"')}${plain('Plain')}</main>`,
        });
        for (const [label, pictured] of [
            ['Pictured', true],
            ['Plain', false],
        ] as const) {
            const tiles = await page
                .getByRole('list', { name: label })
                .getByRole('link')
                .evaluateAll((links) =>
                    links.map((link) => {
                        const top = (selector: string) => {
                            const found = link.querySelector(selector);
                            return found === null
                                ? null
                                : Math.round(found.getBoundingClientRect().top);
                        };
                        return {
                            tile: Math.round(link.getBoundingClientRect().top),
                            height: Math.round(link.getBoundingClientRect().height),
                            picture: top('.dk-row-picture'),
                            title: top('.dk-row-title'),
                        };
                    })
                );
            // The first tile stands beside the second on one line, stretched to its height, and keeps
            // its title, and its picture, where the tall one has them.
            const [short, tall] = tiles;
            expect(short?.tile, label).toBe(tall?.tile);
            expect(short?.height, label).toBe(tall?.height);
            expect(short?.title, label).not.toBeNull();
            expect(short?.title, label).toBe(tall?.title);
            if (pictured) {
                expect(short?.picture, label).not.toBeNull();
                expect(short?.picture, label).toBe(tall?.picture);
            } else expect(short?.picture, label).toBeNull();
        }
    }
);

/** A small square mark, such as a brand's logo or a player's initial, drawn at once. */
const MARK = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#8a8a8a"/></svg>')}`;

/**
 * A tile with a mark at its start, its title and its detail, then its sign as a link, or a group of
 * buttons at its end as a seat.
 */
const markTile = (name: string, at: number, seat: boolean): string =>
    (seat ? '<li><div class="dk-row">' : `<li><a class="dk-row" href="#mark-${String(at)}">`) +
    `<img class="dk-row-picture" src="${MARK}" alt="" width="64" height="64">` +
    `<span class="dk-row-text"><span class="dk-row-title">${name}</span><span class="dk-visually-hidden">,</span> ` +
    `<span class="dk-row-detail">Played 12 games</span></span>` +
    (seat
        ? `<span class="dk-row-actions">${seatButtons(name, at === 0)}</span></div></li>`
        : '<span class="dk-row-sign" aria-hidden="true">›</span></a></li>');

const markList = (label: string, classes: string, seat = false): string =>
    `<ul class="dk-rows ${classes}" role="list" aria-label="${label}">${NAMES.map((name, at) => markTile(name, at, seat)).join('')}</ul>`;

/** How far in from each side a tile's content starts, past its padding and its edge. */
const insetsOf = (tile: Locator) =>
    tile.evaluate((element) => {
        const drawn = getComputedStyle(element);
        const side = (name: string) =>
            Number.parseFloat(drawn.getPropertyValue(`padding-${name}`)) +
            Number.parseFloat(drawn.getPropertyValue(`border-${name}-width`));
        return {
            left: side('left'),
            right: side('right'),
            top: side('top'),
            bottom: side('bottom'),
        };
    });

/**
 * A tile's sign, at its end past the words or under them, in either direction of writing, and
 * where it is drawn.
 */
const signAtEnd = async (
    tile: Locator,
    text: Awaited<ReturnType<typeof box>>,
    rtl: boolean,
    at: string
): Promise<Awaited<ReturnType<typeof box>>> => {
    const held = await box(tile, 'the tile');
    const insets = await insetsOf(tile);
    const sign = await box(tile.locator('.dk-row-sign'), 'the sign');
    if (sign.y >= bottom(text) - 0.5) {
        // Under the words, at the tile's end.
        const end = rtl
            ? sign.x - held.x - insets.left
            : held.x + held.width - insets.right - (sign.x + sign.width);
        expect(Math.abs(end), at).toBeLessThanOrEqual(0.5);
    } else if (rtl) expect(sign.x + sign.width, at).toBeLessThanOrEqual(text.x + 0.5);
    else expect(sign.x, at).toBeGreaterThanOrEqual(text.x + text.width - 0.5);
    return sign;
};

/**
 * Where each part of a list's second tile is drawn, from the tile's own corner, its long title
 * taller than its picture.
 */
const partsOf = (page: Page, label: string) =>
    page
        .getByRole('list', { name: label })
        .locator('.dk-row')
        .nth(1)
        .evaluate((tile) => {
            const corner = tile.getBoundingClientRect();
            return [...tile.children].map((child) => {
                const { x, y, width, height } = child.getBoundingClientRect();
                return [x - corner.x, y - corner.y, width, height].map(Math.round);
            });
        });

for (const width of [390, 1280])
    for (const dir of ['ltr', 'rtl'] as const)
        for (const large of [false, true])
            test(`keeps a ${large ? 'larger' : 'small'} mark at the start of each tile in columns given dk-rows-pictures-beside, beside the words at their floor or above them, ${dir} at ${String(width)}px`, async ({
                page,
            }) => {
                const beside = 'dk-rows-tiles dk-rows-columns dk-rows-pictures-beside';
                await page.setViewportSize({ width, height: 900 });
                await servePage(page, {
                    dir,
                    title: 'Marks',
                    // A page's larger picture, taller than a title and its detail together.
                    css: large ? ':root { --dk-row-picture-size: 4rem; }' : '',
                    body:
                        `<main><h1>Marks</h1>${markList('Marks', beside)}${markList('Seats', beside, true)}` +
                        `${markList('Across', 'dk-rows-tiles dk-rows-columns')}` +
                        `${markList('One column', 'dk-rows-tiles dk-rows-pictures-beside')}${markList('Plain', 'dk-rows-tiles')}</main>`,
                });
                const size = await lengthOf(
                    page,
                    large ? 'min(var(--dk-row-picture-size), 25vw)' : 'min(var(--dk-target), 25vw)'
                );
                const least = await lengthOf(page, 'var(--dk-target-large)');
                const where = `${dir} at ${String(width)}px${large ? ', larger' : ''}`;
                const rtl = dir === 'rtl';
                const tiles = await page
                    .getByRole('list', { name: 'Marks' })
                    .locator('.dk-row')
                    .all();
                // On a wide screen at least two tiles stand side by side on one line.
                const tops = await Promise.all(
                    tiles.map(async (tile) => Math.round((await box(tile)).y))
                );
                if (width === 1280) expect(new Set(tops).size, where).toBeLessThan(tops.length);
                /** The height each tile's own content asks, by the line of tiles it stands on. */
                const asked = new Map<number, number>();
                const drawnTiles: { y: number; height: number }[] = [];
                /** Where each list's tiles draw their mark, beside the words or above them. */
                const places = new Set<string>();
                for (const [label, list] of [
                    ['Marks', tiles],
                    [
                        'Seats',
                        await page.getByRole('list', { name: 'Seats' }).locator('.dk-row').all(),
                    ],
                ] as const) {
                    for (const tile of list) {
                        const held = await box(tile, 'the tile');
                        const insets = await insetsOf(tile);
                        const picture = await box(tile.locator('.dk-row-picture'), 'the picture');
                        const text = await box(tile.locator('.dk-row-text'), 'the text');
                        const at = `${label}, ${where}`;
                        // The picture is a square at the row picture size, not stretched across the tile.
                        expect(Math.abs(picture.width - size), at).toBeLessThanOrEqual(0.5);
                        expect(Math.abs(picture.height - size), at).toBeLessThanOrEqual(0.5);
                        // It sits at the tile's start, beside the words at their floor, or above
                        // them where they would have less.
                        if (rtl)
                            expect(
                                Math.abs(
                                    held.x + held.width - insets.right - (picture.x + picture.width)
                                ),
                                at
                            ).toBeLessThanOrEqual(0.5);
                        else
                            expect(
                                Math.abs(picture.x - (held.x + insets.left)),
                                at
                            ).toBeLessThanOrEqual(0.5);
                        const place = await pictureAt(tile, label === 'Marks' ? '7em' : '12ch', at);
                        places.add(`${label} ${place}`);
                        if (label === 'Marks') {
                            const sign = await signAtEnd(tile, text, rtl, at);
                            const drawn = [picture, text, sign];
                            const own = Math.max(
                                least,
                                insets.top +
                                    Math.max(...drawn.map(bottom)) -
                                    Math.min(...drawn.map(({ y }) => y)) +
                                    insets.bottom
                            );
                            const line = Math.round(held.y);
                            asked.set(line, Math.max(asked.get(line) ?? 0, own));
                            drawnTiles.push(held);
                        } else {
                            // The group stays inside the tile, under or beside the words.
                            const group = await box(tile.locator('.dk-row-actions'), 'the group');
                            expect(group.x, at).toBeGreaterThanOrEqual(held.x - 0.5);
                            expect(group.x + group.width, at).toBeLessThanOrEqual(
                                held.x + held.width + 0.5
                            );
                            expect(bottom(group), at).toBeLessThanOrEqual(bottom(held) + 0.5);
                        }
                    }
                }
                // Every tile in a list makes the same choice, and the small mark is beside the
                // words in every one.
                for (const label of ['Marks', 'Seats'])
                    expect(
                        [...places].filter((place) => place.startsWith(label)),
                        where
                    ).toHaveLength(1);
                if (!large)
                    expect([...places].sort(), where).toEqual(['Marks beside', 'Seats beside']);
                // Each tile is as tall as its line's tallest words or mark ask, and no taller.
                for (const held of drawnTiles)
                    expect(
                        Math.abs(held.height - (asked.get(Math.round(held.y)) ?? 0)),
                        where
                    ).toBeLessThanOrEqual(1);
                expect(await sideways(page)).toBe(0);
                // Without the class, a tile in columns keeps its picture across its top.
                const across = page
                    .getByRole('list', { name: 'Across' })
                    .locator('.dk-row')
                    .first();
                const held = await box(across, 'the tile');
                const insets = await insetsOf(across);
                const picture = await box(across.locator('.dk-row-picture'), 'the picture');
                const title = await box(across.locator('.dk-row-title'), 'the title');
                expect(
                    Math.abs(picture.width - (held.width - insets.left - insets.right)),
                    where
                ).toBeLessThanOrEqual(0.5);
                expect(title.y, where).toBeGreaterThanOrEqual(bottom(picture));
                // In one column the class changes nothing, so a tile there draws as one without it.
                expect(await partsOf(page, 'One column'), where).toEqual(
                    await partsOf(page, 'Plain')
                );
            });

/** A place to stay as a tile with a price for its figure, and a picture where one is given. */
const priceTile = ([name, price]: readonly [string, string], at: number, picture: string): string =>
    `<li><a class="dk-row" href="#stay-${String(at)}">${picture}` +
    `<span class="dk-row-text"><span class="dk-row-title">${name}</span><span class="dk-visually-hidden">,</span> ` +
    `<span class="dk-row-detail">Two nights</span></span><span class="dk-visually-hidden">,</span> ` +
    `<span class="dk-row-figure">${price}</span><span class="dk-row-sign" aria-hidden="true">›</span></a></li>`;

/** Places to stay, a long price and a short one, each beside a title of long words. */
const STAYS = [
    ['Ridgeback Lodge', '$345 to $360'],
    ['Ana', '$12'],
    ['Copperhead Cabins', '$9'],
] as const;

/** Tiles in columns with a price at each one's end, by how each draws its picture. */
const PRICED = [
    ['No picture', 'dk-rows-tiles dk-rows-columns', ''],
    [
        'Across',
        'dk-rows-tiles dk-rows-columns',
        `<img class="dk-row-picture" src="${PICTURE}" alt="" width="160" height="90">`,
    ],
    [
        'Beside',
        'dk-rows-tiles dk-rows-columns dk-rows-pictures-beside',
        `<img class="dk-row-picture" src="${MARK}" alt="" width="64" height="64">`,
    ],
    // A row and a tile in one column keep the same room beside a figure as a tile in columns.
    ['Rows', '', `<img class="dk-row-picture" src="${MARK}" alt="" width="64" height="64">`],
    [
        'One column',
        'dk-rows-tiles',
        `<img class="dk-row-picture" src="${MARK}" alt="" width="64" height="64">`,
    ],
] as const;

for (const scale of [1, 2])
    test(
        `keeps twelve characters of a tile's title beside its figure in columns, or moves the figure under it, and its picture beside the title or above it, no word broken, at ${String(scale)} times the text size`,
        { tag: scale === 2 ? '@no-webkit' : [] },
        async ({ page }) => {
            await textSize(page, scale);
            await writePage(page, {
                width: 320,
                title: 'Stays',
                body: `<main><h1>Stays</h1>${PRICED.map(
                    ([label, classes, picture]) =>
                        `<ul class="dk-rows ${classes}" role="list" aria-label="${label}">` +
                        STAYS.map((stay, at) => priceTile(stay, at, picture)).join('') +
                        '</ul>'
                ).join('')}</main>`,
            });
            // Every width from the narrowest phone to a wide screen, so each tile is drawn at the
            // least width the columns give it as well as wider.
            for (let width = 320; width <= 1280; width += 20) {
                await page.setViewportSize({ width, height: 900 });
                const problems: string[] = [];
                // Every list's tiles in one pass, in the order the lists are written.
                const lists = await drawnRows(page.locator('.dk-rows .dk-row'));
                check(
                    problems,
                    lists.length === PRICED.length * STAYS.length,
                    () => `at ${String(width)}px, ${String(lists.length)} tiles drawn`
                );
                for (const [list, [label]] of PRICED.entries()) {
                    const places = new Set<string>();
                    const at = `${label} at ${String(width)}px`;
                    for (const drawn of lists.slice(
                        list * STAYS.length,
                        (list + 1) * STAYS.length
                    )) {
                        const { figure, sign, text } = drawn;
                        // Each tile read in this list's place is in the list of that name.
                        check(
                            problems,
                            drawn.list.role === 'list' && drawn.list.name === label,
                            () =>
                                `${at}, a tile is in the ${String(drawn.list.role)} named ${String(drawn.list.name)}`
                        );
                        // Beside the figure, the title keeps room for twelve characters.
                        check(
                            problems,
                            !figure ||
                                figure.y >= bottom(text) - 0.5 ||
                                text.width >= drawn.floors['12ch'] - 0.5,
                            () =>
                                `${at}, the text beside the figure is ${text.width.toFixed(1)}px of ${drawn.floors['12ch'].toFixed(1)}px`
                        );
                        // The figure and the sign stay inside the tile.
                        inside(figure, drawn.row, `${at}, the figure`, problems);
                        inside(sign, drawn.row, `${at}, the sign`, problems);
                        // The sign stays on the figure's line, or on the title's where the screen is
                        // under 18 times the text size and the figure has a line of its own.
                        const beside = width < 18 * 16 * scale ? drawn.title : figure;
                        if (beside && sign)
                            check(
                                problems,
                                sign.y < bottom(beside) && beside.y < bottom(sign),
                                () =>
                                    `${at}, the sign runs ${across(sign, 'y', 'height')} and what it stands beside ${across(beside, 'y', 'height')}`
                            );
                        // A picture is beside the text at its floor, or above it at its start.
                        const place =
                            label === 'No picture' ? null : placeOf(drawn, '12ch', at, problems);
                        if (place) places.add(place);
                    }
                    // Every tile in the list makes the same choice, and across its top the
                    // picture is always above.
                    check(
                        problems,
                        label === 'Across'
                            ? places.size === 1 && places.has('above')
                            : places.size <= 1,
                        () =>
                            places.size === 0
                                ? `${at}, no picture measured`
                                : `${at}, the pictures are drawn ${[...places].join(' and ')}`
                    );
                }
                expect(problems, `at ${String(width)}px`).toEqual([]);
                expect(await brokenWords(page, '.dk-row-title'), `at ${String(width)}px`).toEqual(
                    []
                );
                expect(await sideways(page), `at ${String(width)}px`).toBe(0);
            }
        }
    );

/** A place to stay as a link row with a mark at its start and only its sign at its end. */
const cabinRow = (name: string, at: number): string =>
    `<li><a class="dk-row" href="#cabin-${String(at)}"><img class="dk-row-picture" src="${MARK}" alt="" width="64" height="64">` +
    `<span class="dk-row-text"><span class="dk-row-title">${name}</span><span class="dk-visually-hidden">,</span> ` +
    `<span class="dk-row-detail">Two nights</span></span><span class="dk-row-sign" aria-hidden="true">›</span></a></li>`;

/** A list of rows, a list of tiles in columns and a list of tiles in one column, each with marks. */
const CABINS = [
    ['Rows', ''],
    ['Columns', 'dk-rows-tiles dk-rows-columns dk-rows-pictures-beside'],
    ['One column', 'dk-rows-tiles'],
] as const;

/** The lists of cabins, bare on the page or in what pads its content. */
const cabins = (frame: 'bare' | 'page' | 'rtl'): string =>
    `<main${frame === 'page' ? ' class="dk-page"' : ''}><h1>Cabins</h1>` +
    CABINS.map(
        ([label, classes]) =>
            `<ul class="dk-rows ${classes}" role="list" aria-label="${label}">` +
            ['Copperhead Cabins', 'Ana', 'Ridgeback Lodge'].map(cabinRow).join('') +
            '</ul>'
    ).join('') +
    '</main>';

for (const scale of [1, 2])
    for (const frame of ['bare', 'page', 'rtl'] as const)
        test(
            `keeps a row's picture beside room seven times its text's size and its sign, or above the title at its start, the same in every row, no word broken, ${frame === 'page' ? 'in a page' : frame === 'rtl' ? 'right to left' : 'bare'} at ${String(scale)} times the text size`,
            { tag: scale === 2 ? '@no-webkit' : [] },
            async ({ page }) => {
                await textSize(page, scale);
                await writePage(page, { width: 320, title: 'Cabins', body: cabins(frame) });
                // A page written right to left, as a whole.
                if (frame === 'rtl')
                    await page.evaluate(() => {
                        document.documentElement.dir = 'rtl';
                    });
                // The picture says nothing, so each link's name starts with its title.
                await expect(page.getByRole('link').first()).toHaveAccessibleName(/^Copperhead\b/);
                // Every width from the narrowest phone to a wide screen, so each tile is drawn at
                // the least width the columns give it as well as wider.
                for (let width = 320; width <= 1280; width += 20) {
                    await page.setViewportSize({ width, height: 900 });
                    for (const [label] of CABINS) {
                        const at = `${label} at ${String(width)}px`;
                        const places = new Set<string>();
                        const rows = await drawnRows(
                            page.getByRole('list', { name: label }).locator('.dk-row')
                        );
                        const problems: string[] = [];
                        for (const drawn of rows) {
                            const place = placeOf(drawn, '7em', at, problems);
                            if (place) places.add(place);
                            // The sign stays inside the row.
                            inside(drawn.sign, drawn.row, `${at}, the sign`, problems);
                        }
                        expect(problems, at).toEqual([]);
                        // No word of a title breaks, and a failure says how wide each text is
                        // against its floor.
                        const measures = rows
                            .map(
                                ({ text, floors }) =>
                                    `${text.width.toFixed(1)} of ${floors['7em'].toFixed(1)}`
                            )
                            .join(', ');
                        expect(
                            await brokenWords(page, `[aria-label="${label}"] .dk-row-title`),
                            `${at}, text against seven times its size ${measures}`
                        ).toEqual([]);
                        // Every row in a list makes the same choice, and at the usual text size
                        // the picture is beside the words in every one.
                        expect([...places], at).toEqual(
                            scale === 1 ? ['beside'] : [...places].slice(0, 1)
                        );
                    }
                    expect(await sideways(page), `at ${String(width)}px`).toBe(0);
                }
            }
        );

/**
 * The words in the titles given that the browser breaks across two lines though they would fit
 * whole in their text's box, each measured unbroken where it is set.
 */
const brokenThatFit = (page: Page, selector: string): Promise<string[]> =>
    page.evaluate((wanted) => {
        const broken: string[] = [];
        for (const element of document.querySelectorAll(wanted)) {
            const room = element.closest('.dk-row-text')?.getBoundingClientRect().width ?? 0;
            const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                for (const word of (node.textContent ?? '').matchAll(/\S+/g)) {
                    const range = document.createRange();
                    range.setStart(node, word.index);
                    range.setEnd(node, word.index + word[0].length);
                    const lines = new Set(
                        [...range.getClientRects()].map(({ top }) => Math.round(top))
                    );
                    if (lines.size < 2) continue;
                    const probe = document.createElement('span');
                    probe.style.whiteSpace = 'nowrap';
                    probe.textContent = word[0];
                    element.append(probe);
                    const whole = probe.getBoundingClientRect().width;
                    probe.remove();
                    if (whole <= room) broken.push(word[0]);
                }
            }
        }
        return broken;
    }, selector);

test(
    "keeps a row's picture, its figure and its sign inside it on the narrowest phone at twice the text size and the wider spacing, no word broken that fits whole",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await textSize(page, 2);
        await writePage(page, {
            width: 320,
            title: 'Stays',
            css: SPACED,
            body:
                cabins('bare') +
                PRICED.map(
                    ([label, classes, picture]) =>
                        `<ul class="dk-rows ${classes}" role="list" aria-label="${label}">` +
                        STAYS.map((stay, at) => priceTile(stay, at, picture)).join('') +
                        '</ul>'
                ).join(''),
        });
        expect(await sideways(page)).toBe(0);
        expect(await cutOff(page, '.dk-row-text')).toEqual([]);
        expect(await brokenThatFit(page, '.dk-row-title')).toEqual([]);
        for (const row of await page.locator('.dk-row').all()) {
            const held = await box(row, 'the row');
            for (const end of await row
                .locator('.dk-row-figure, .dk-row-sign, .dk-row-picture')
                .all()) {
                const drawn = await box(end, 'its end');
                expect(drawn.x).toBeGreaterThanOrEqual(held.x - 0.5);
                expect(drawn.x + drawn.width).toBeLessThanOrEqual(held.x + held.width + 0.5);
                expect(bottom(drawn)).toBeLessThanOrEqual(bottom(held) + 0.5);
            }
        }
    }
);

test(
    'keeps tiles in one column on the narrowest phone at twice the text size and the wider spacing, a word cut off nowhere',
    { tag: '@no-webkit' },
    async ({ page }) => {
        // A row, a tile and a large picture a page sets, none scrolling sideways or cutting off a word.
        await textSize(page, 2);
        await writePage(page, {
            width: 320,
            title: 'Pages',
            css: `${SPACED} #large { --dk-row-picture-size: 6rem; }`,
            body:
                columns() +
                pictureList('Players', '') +
                pictureList('Tiles', 'dk-rows-tiles') +
                `<div id="large">${pictureList('Large', 'dk-rows-tiles')}</div>`,
        });
        expect(await sideways(page)).toBe(0);
        expect(new Set((await places(page)).map(({ x }) => x)).size).toBe(1);
        expect(await cutOff(page, '.dk-row-text')).toEqual([]);
    }
);

test(
    "keeps every word of a tile whole in a plain and a raised panel on the narrowest phone at twice the text size, a panel and a tile holding the card's inset",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await textSize(page, 2);
        const tiles = `<ul class="dk-rows dk-rows-tiles" role="list"><li><a class="dk-row" href="#raised"><span class="dk-row-text"><span class="dk-row-title">Raised panel</span><span class="dk-visually-hidden">,</span> <span class="dk-row-detail">Places to go, each on its own ground</span></span><span class="dk-row-sign" aria-hidden="true">›</span></a></li></ul>`;
        await writePage(page, {
            width: 320,
            title: 'Pieces',
            body: `<main class="dk-page"><h1>Pieces</h1><div class="dk-panel">${tiles}</div><div class="dk-panel dk-panel-raised" id="lone"><p>Ana is next to score.</p></div><div class="dk-panel dk-panel-raised">${tiles}</div><div id="page-tiles">${tiles}</div></main>`,
        });
        expect(await brokenWords(page, '.dk-panel .dk-row-text')).toEqual([]);
        expect(await cutOff(page, '.dk-panel .dk-row-text')).toEqual([]);
        expect(await sideways(page)).toBe(0);
        // A panel, a tile in it and a tile on the page each hold the card's inset at 16px on a phone,
        // so the panel's padding and the tile's together leave its words room.
        for (const selector of [
            '#lone',
            '#page-tiles .dk-row',
            '.dk-panel:not(.dk-panel-raised) .dk-row',
            '.dk-panel-raised .dk-row',
        ]) {
            expect(
                (await style(page.locator(selector).first(), 'padding-left'))['padding-left'],
                selector
            ).toBe('16px');
        }
    }
);

for (const theme of ['light', 'dark'] as const)
    test(
        `steps a tile's ground off a plain panel to the page's, and off a raised one to the card's, in the ${theme} theme`,
        { tag: '@no-webkit' },
        async ({ page, browserName }) => {
            await writePage(page, {
                theme,
                title: 'Grounds',
                body:
                    `<main><h1>Grounds</h1><section class="dk-panel" aria-label="Plain">${pictureList('In a panel', 'dk-rows-tiles')}</section>` +
                    `<section class="dk-panel dk-panel-raised" aria-label="Raised">${pictureList('In a raised panel', 'dk-rows-tiles dk-rows-columns')}</section></main>`,
            });
            const ground = (label: string) =>
                page
                    .getByRole('list', { name: label })
                    .getByRole('link')
                    .first()
                    .evaluate((link) => getComputedStyle(link).backgroundColor);
            expect(await ground('In a panel')).toBe(await colorOf(page, 'var(--dk-bg)'));
            expect(await ground('In a raised panel')).toBe(
                await colorOf(page, 'var(--dk-surface)')
            );
            // The title, the muted detail, the sign and the ring hold their ratios on each stepped ground.
            for (const label of ['In a panel', 'In a raised panel'])
                await holdsItsRatios(
                    page.getByRole('list', { name: label }),
                    `${theme}, ${label}`,
                    browserName
                );
            const results = await new AxeBuilder({ page }).analyze();
            expect(results.violations.map(({ id }) => id)).toEqual([]);
        }
    );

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
    test(`keeps every figure beside its title's first line at the usual text size at ${String(width)}px, or in a phone's table cell beside it or under the words with every word whole where the column is wide enough for it, in each list and every holder, in both directions`, async ({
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
            const where = `in ${listName(list)}, held by ${within}, ${dir}`;
            // A list in a table's cell may set a figure under its words on a screen this narrow.
            if (width < 640 && (within === 'table' || within === 'columns')) {
                const drawn = await cellRows(page);
                check(problems, drawn.length === rows.length, () => `${where}, a row not drawn`);
                for (const { title, faults } of drawn)
                    problems.push(...faults.map((fault) => `${title} ${where}, ${fault}`));
                continue;
            }
            for (const part of await pricedParts(page))
                besideWords(part, `${part.name} ${where}`, problems);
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

for (const spaced of [false, true])
    test(`sets a long figure in a table's cell under its words where both do not fit, every word whole where the column is wide enough for it and the figures ending on one edge, at 320, 390 and 639px${spaced ? ' with the text spaced out and a wide sign' : ''}`, async ({
        page,
    }) => {
        const problems: string[] = [];
        const cases = [320, 390, 639].flatMap((width) =>
            (['table', 'columns'] as const).flatMap((within) =>
                FIGURE_LISTS.flatMap((list) =>
                    (['ltr', 'rtl'] as const).map((dir) => ({ width, within, list, dir }))
                )
            )
        );
        for (const { width, within, list, dir } of cases) {
            await openPriced(page, { list, width, dir, within, rows: LONG_FIGURES });
            if (spaced) {
                await page.addStyleTag({ content: SPACED });
                // An arrow, spaced out, is wider than the room a figure keeps for its sign.
                await page.locator('.dk-row-sign').evaluateAll((signs) => {
                    for (const sign of signs) sign.textContent = '→';
                });
            }
            const where = `in ${listName(list)}, held by ${within}, ${dir}, at ${String(width)}px`;
            const drawn = await cellRows(page);
            check(problems, drawn.length === 4, () => `${where}, a row not drawn`);
            check(
                problems,
                width > 320 || Boolean(drawn[0]?.under),
                () => `${where}, the long figure beside its words`
            );
            for (const { title, faults } of drawn)
                problems.push(...faults.map((fault) => `${title} ${where}, ${fault}`));
            const past = await sideways(page);
            check(problems, past === 0, () => `${where}, ${String(past)}px sideways`);
        }
        expect(problems).toEqual([]);
    });

test("moves a figure under its words in a table's cell on a screen under 40 times the text size, and keeps it beside its title from there", async ({
    page,
}) => {
    const under = async (width: number): Promise<number> => {
        await openPriced(page, { list: 'plain', width, within: 'columns', rows: LONG_FIGURES });
        return (await cellRows(page)).filter((row) => row.under).length;
    };
    expect(await under(639), 'the figures under their words at 639px').toBeGreaterThan(0);
    expect(await under(640), 'the figures under their words at 640px').toBe(0);
});

test("sets a figure moved under its words in a table's cell nearer them than the next option's title", async ({
    page,
}) => {
    await openPriced(page, { list: 'options', width: 320, within: 'columns', rows: LONG_FIGURES });
    const [first, second] = await pricedParts(page);
    if (!first?.text || !first.figure || !second?.text)
        throw new Error('expected options to measure');
    const above = first.figure.top - first.text.bottom;
    expect(above, 'the room over the figure').toBeGreaterThanOrEqual(0);
    expect(above).toBeLessThan(second.text.top - first.figure.bottom);
});

test("never breaks an amount in a table's cell narrower than it, nor cuts off its start, nor breaks a word of the title over it, on a 320px phone", async ({
    page,
}) => {
    const problems: string[] = [];
    for (const list of ['plain', 'tiles'] as const) {
        await openPriced(page, { list, width: 320, within: 'columns', rows: LONG_FIGURES });
        await page.addStyleTag({
            content: '.dk-table { table-layout: fixed; width: 100%; }',
        });
        const signs = await page.locator('.dk-row-sign').count();
        expect(signs, 'the rows that end in a sign').toBeGreaterThan(0);
        for (const word of await brokenWords(page, '.dk-row-title, .dk-row-figure'))
            problems.push(`${word} broken in ${listName(list)}`);
        // With no sign to keep room for, an amount takes its whole width and runs past its cell.
        await page.locator('.dk-row-sign').evaluateAll((found) => {
            for (const sign of found) sign.remove();
        });
        await page
            .locator('.dk-row-figure')
            .first()
            .evaluate((figure) => {
                figure.textContent = '$12,400,000,000,000,000.00';
            });
        const [long] = await pricedParts(page);
        if (!long?.figure) throw new Error('expected a long figure to measure');
        const { left, right } = long.figure;
        const cell = await box(page.locator('.dk-table td').first());
        expect(right - left, 'an amount wider than its cell').toBeGreaterThan(cell.width);
        check(
            problems,
            left >= long.row.left - 0.5,
            () =>
                `${listName(list)}, the amount ${(long.row.left - left).toFixed(1)}px before its row`
        );
    }
    expect(problems).toEqual([]);
});

/**
 * A row in a table's middle column with a short title and the figure given, and what follows it,
 * beside a note long enough to leave the column no more than its longest word asks for.
 */
const heldRow = (figure: string, after: string): string =>
    '<div class="dk-table-scroll" role="region" aria-label="Shelves" tabindex="0"><table class="dk-table">' +
    '<tbody><tr><th scope="row">Front</th><td><ul class="dk-rows" role="list"><li><div class="dk-row">' +
    '<span class="dk-row-text"><span class="dk-row-title">Harbor mug</span></span>' +
    `<span class="dk-row-figure">${figure}</span>${after}</div></li></ul></td>` +
    '<td>Restocked every Tuesday morning before the doors open, and again on Friday if the shelf runs ' +
    'low</td></tr></tbody></table></div>';

test("keeps an amount with no sign after it whole in a table's cell in a split column, on a 390px phone", async ({
    page,
}) => {
    await writePage(page, {
        width: 390,
        title: 'Shop',
        body: `<main class="dk-page"><div class="dk-split"><div>${heldRow('$12,400.00', '')}</div><div>Notes</div></div></main>`,
    });
    await expect(page.locator('.dk-row-figure')).toHaveText('$12,400.00');
    expect(await brokenWords(page, '.dk-row-figure')).toEqual([]);
});

test("never draws a row's sign over the digits of its amount in a table with fixed columns, on a 320px phone", async ({
    page,
}) => {
    await writePage(page, {
        width: 320,
        title: 'Shop',
        css: '.dk-table { table-layout: fixed; width: 100%; }',
        body: `<main class="dk-page">${heldRow('$12,400.00', SIGN)}</main>`,
    });
    const [digits, sign] = await page.locator('.dk-row-figure, .dk-row-sign').evaluateAll((parts) =>
        parts.map((part) => {
            const range = document.createRange();
            range.selectNodeContents(part);
            const { left, right, top, bottom } = range.getBoundingClientRect();
            return { left, right, top, bottom };
        })
    );
    if (!digits || !sign) throw new Error('expected an amount and a sign to measure');
    const apart =
        sign.left >= digits.right - 0.5 ||
        sign.right <= digits.left + 0.5 ||
        sign.top >= digits.bottom - 0.5;
    expect(apart, 'the sign clear of the digits').toBe(true);
});

test("keeps a row's sign on the line of the pill or badge before it in a table's cell, on a 320px phone with the text spaced out", async ({
    page,
}) => {
    const problems: string[] = [];
    for (const kind of ['dk-pill', 'dk-badge']) {
        await writePage(page, {
            width: 320,
            title: 'Shop',
            css: SPACED,
            body: `<main class="dk-page">${heldRow('$12', `<span class="${kind}">New</span>${SIGN}`)}</main>`,
        });
        const mark = await box(page.locator(`.${kind}`));
        const sign = await box(page.locator('.dk-row-sign'));
        const middle = sign.y + sign.height / 2;
        check(
            problems,
            middle > mark.y && middle < mark.y + mark.height,
            () => `the sign off the line of the ${kind}`
        );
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
