import { expect, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { tileCards } from '../examples/examples.js';
import { box, colorOf, sideways, style, writePage } from './page.js';
import { glyphsOf, heldOverWords, markOf, marksDrawn, PICTURE, SCORED } from './rows.js';
import { doubled } from './text-size.js';

/*
 * A tile's mark, a glyph or a drawing over its words at the end, neither crosses the words nor is
 * cut off at any width or text size, in either direction. It is left out of what a screen reader
 * hears and what a visitor copies, and the tile's words are as wide as without it.
 */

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
