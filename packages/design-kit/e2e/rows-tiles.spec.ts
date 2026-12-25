import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { tileCards } from '../examples/examples.js';
import { expectNoFindings } from './audit.js';
import {
    box,
    colorOf,
    contrast,
    forceColors,
    groundOf,
    lengthOf,
    ringByKeyboard,
    shadowOf,
    sideways,
    style,
    tabKey,
    writePage,
} from './page.js';
import { items, NAMES, pictureList, SCORED } from './rows.js';
import { brokenWords, cutOff, SPACED } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * A list of tiles draws each link on the ground its page sets, or the surface with none, a gap and
 * an edge apart and inside the column of an app's body, with the row's sign, press and ring, a
 * page's shadow only where it sets one, the larger target with its detail inside it at twice the
 * text size, its edge in forced colors, an empty list not at all, a long detail wrapped pretty, its
 * last line holding more than one word, and no audit findings in either theme with its grounds set,
 * and its words at 4.5 to 1 and its sign and ring at 3 to 1 on each of them and on the surface.
 * Tiles flow into columns and stand apart by the gap a page sets, and a card that leads nowhere is
 * a tile with no sign, press or stop.
 */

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
            await expectNoFindings(page);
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

/** The tiles in columns, on a plain page, each with a picture across its top. */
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
            await expectNoFindings(page);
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
            await expectNoFindings(page);
        }
    );
