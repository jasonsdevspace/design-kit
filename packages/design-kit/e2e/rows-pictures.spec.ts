import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { tilePicturesFlush } from '../examples/examples.js';
import { expectNoFindings } from './audit.js';
import {
    box,
    forceColors,
    lengthOf,
    ringByKeyboard,
    servePage,
    sideways,
    style,
    tabKey,
    writePage,
} from './page.js';
import {
    across,
    bottom,
    check,
    type Drawn,
    drawnRows,
    IMAGE,
    NAMES,
    PICTURE,
    pictureAt,
    pictureList,
    pictureRow,
    placeOf,
    seatButtons,
    SIGN,
    wordsOf,
} from './rows.js';
import { brokenWords, cutOff, SPACED } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * A picture in a row or a tile: beside the words or above them, in the shape or at the height a page
 * sets, with every title on one line. A picture runs to its tile's top and sides where the list asks
 * for it, at the tile's inner corners, with the words still in the tile's padding and the ring
 * whole. A small square picture, such as a logo or a player's initial, stands at a tile's start.
 * The words beside a picture keep their least room, or the picture moves above them, with no word
 * broken that fits whole.
 */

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

/** The other kinds of picture a tile takes across its top, a video and a drawing in markup. */
const VIDEO = '<video class="dk-row-picture" muted playsinline width="160" height="90"></video>';

const DRAWING =
    '<svg class="dk-row-picture" viewBox="0 0 2 1" preserveAspectRatio="none" aria-hidden="true">' +
    '<rect width="2" height="1" fill="#c8553d"/></svg>';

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
            await expectNoFindings(page);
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
