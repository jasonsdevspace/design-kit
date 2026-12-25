import { expect, type Locator, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { rowsOptions } from '../examples/examples.js';
import { expectNoFindings } from './audit.js';
import {
    box,
    colorOf,
    contrast,
    forceColors,
    groundOf,
    lengthOf,
    ringByKeyboard,
    style,
    writePage,
} from './page.js';
import { items } from './rows.js';
import { doubled } from './text-size.js';

/*
 * A list of options draws each row, a button row's included, across its column in the accent with
 * no rule between them, a count in the muted color, a title underlined and a ring inside after the
 * keyboard, each named by its words, and no audit findings with its words at 4.5 to 1 on the page
 * and in a panel. A button row is as wide as a link row in a plain list and in a table's cell, in
 * the links' color in forced colors, underlined under a pointer and a press, ringed outside as a
 * tile, and drawn off, with no underline, when disabled or marked so.
 */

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
        await expectNoFindings(page);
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
