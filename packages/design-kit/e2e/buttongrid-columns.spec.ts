import { expect, type Locator, type Page, test } from '@playwright/test';

import { columnsOf } from './columns.js';
import { box, sideways, writePage } from './page.js';
import { doubled } from './text-size.js';

/*
 * The columns a grid of buttons draws where those asked for do not fit, in every engine, since
 * they rest on each engine's sums of a share and its clamps: the most that fit and divide its
 * cells evenly for a count some smaller count divides, as many as fit for any other, a grid of
 * fewer cells than the columns asked for in the tracks it drew before, one column where no more
 * fit, every cell at the target and none wider than the grid.
 */

/** A page of plain keys in a grid asking for some columns, inside an app frame's gutters. */
const keys = async (
    page: Page,
    {
        count,
        columns,
        width,
        tall = false,
    }: { count: number; columns: number; width: number; tall?: boolean }
): Promise<Locator> => {
    await writePage(page, {
        width,
        title: 'Keys',
        css: 'main { padding-inline: var(--dk-space-4); }',
        body:
            `<main><div class="dk-button-grid${tall ? ' dk-button-grid-tall' : ''}" role="group" aria-label="Keys" style="--dk-button-grid-columns: ${String(columns)}">` +
            Array.from(
                { length: count },
                (_, at) => `<button type="button" class="dk-button">${String(at)}</button>`
            ).join('') +
            '</div></main>',
    });
    return page.getByRole('group', { name: 'Keys' });
};

/** Sets the grid's own width, so one page measures every width without being written again. */
const widen = (grid: Locator, width: number) =>
    grid.evaluate((element, px) => {
        if (element instanceof HTMLElement) element.style.width = `${String(px)}px`;
    }, width);

/**
 * The grid's width, its gap, the least width a cell is held to, measured beside the grid so its
 * count of cells stays as it is, and the widest cell and how far the cells reach past its edge.
 */
const measures = (grid: Locator, tall = false) =>
    grid.evaluate(
        (element, target) => {
            const probe = document.createElement('div');
            probe.style.width = `var(${target})`;
            element.after(probe);
            const least = probe.getBoundingClientRect().width;
            probe.remove();
            const cells = [...element.children].map((cell) => cell.getBoundingClientRect().width);
            return {
                width: element.clientWidth,
                gap: Number.parseFloat(getComputedStyle(element).columnGap),
                least,
                widest: Math.max(...cells),
                narrowest: Math.min(...cells),
                past: element.scrollWidth - element.clientWidth,
            };
        },
        tall ? '--dk-target-large' : '--dk-target'
    );

/**
 * The grid drawn at each width given, set on the grid itself in one call to the page, since a
 * call for each width is too slow in Firefox: what the grid measures at that width, and how many
 * columns it draws, from where its first row's cells start.
 */
const sweep = (grid: Locator, widths: readonly number[], tall: boolean) =>
    grid.evaluate(
        (element, { all, target }) => {
            if (!(element instanceof HTMLElement)) throw new Error('The grid is not an element.');
            const probe = document.createElement('div');
            probe.style.width = `var(${target})`;
            element.after(probe);
            const found = all.map((width) => {
                element.style.width = `${String(width)}px`;
                const cells = [...element.children].map((cell) => cell.getBoundingClientRect());
                const top = Math.round(cells[0]?.y ?? 0);
                return {
                    width: element.clientWidth,
                    gap: Number.parseFloat(getComputedStyle(element).columnGap),
                    least: probe.getBoundingClientRect().width,
                    widest: Math.max(...cells.map((cell) => cell.width)),
                    narrowest: Math.min(...cells.map((cell) => cell.width)),
                    past: element.scrollWidth - element.clientWidth,
                    drawn: cells.filter((cell) => Math.round(cell.y) === top).length,
                };
            });
            probe.remove();
            return found;
        },
        { all: widths, target: tall ? '--dk-target-large' : '--dk-target' }
    );

/** Each count of cells the grid evens out, and the counts it draws, most first. */
const EVEN: Readonly<Partial<Record<number, readonly number[]>>> = {
    4: [4, 2],
    6: [6, 3, 2],
    8: [4, 2],
    9: [3, 2],
    10: [5, 2],
    12: [6, 4, 3, 2],
};

/** The tracks the grid should draw, worked out from its measures by the rule the sheet keeps. */
const share = (width: number, gap: number, columns: number) =>
    (width - (columns - 1) * gap) / columns;

const expected = (
    count: number,
    asked: number,
    { width, gap, least }: { width: number; gap: number; least: number }
): number => {
    const fits = (columns: number) => share(width, gap, columns) >= least;
    if (fits(asked)) return asked;
    let most = 1;
    while (most < asked && fits(most + 1)) most += 1;
    const even = EVEN[count];
    // A grid holding no more cells than fit in a row lays them out in as many tracks as fit.
    if (even === undefined || most >= count) return most;
    return even.find((columns) => columns <= asked && fits(columns)) ?? 1;
};

for (const [name, tall, twice] of [
    ['a grid', false, false],
    ['a tall grid', true, false],
    ['a grid at twice the text size', false, true],
] as const) {
    test(`draws ${name} in the most columns that fit and divide its cells, where those asked for do not fit`, async ({
        page,
        browserName,
    }) => {
        for (const count of [4, 6, 8, 9, 10, 12, 13]) {
            const grid = await keys(page, { count, columns: 6, width: 1280, tall });
            if (twice) await doubled(page, browserName);
            const widths = Array.from({ length: 75 }, (_, step) => 120 + step * 7);
            for (const [at, measured] of (await sweep(grid, widths, tall)).entries()) {
                const { least, widest, narrowest, past, drawn, ...rest } = measured;
                const label = `${String(count)} cells in ${String(widths[at])}px`;
                // No cell is ever wider than the grid, at any width.
                expect(past, label).toBeLessThanOrEqual(0);
                // Where a share lands on the target, each engine rounds it its own way, so either
                // count of columns is right there.
                const edge = [2, 3, 4, 5, 6].some(
                    (columns) => Math.abs(share(rest.width, rest.gap, columns) - least) < 0.5
                );
                if (edge) continue;
                const tracks = expected(count, 6, { least, ...rest });
                // A row shows no more cells than the grid holds.
                expect(drawn, label).toBe(Math.min(count, tracks));
                // Fewer columns than asked, past two, divide the cells of a count it evens out.
                if (EVEN[count] !== undefined && drawn > 2 && drawn < Math.min(count, 6)) {
                    expect(count % drawn, label).toBe(0);
                }
                // Each cell takes its track's even share, at least the target where one fits.
                expect(widest, label).toBeCloseTo(share(rest.width, rest.gap, tracks), 0);
                if (rest.width >= least) {
                    expect(narrowest, label).toBeGreaterThanOrEqual(least - 1);
                }
            }
        }
    });
}

test('draws one column across the grid where it asks for one, whatever it holds', async ({
    page,
}) => {
    for (const count of [4, 6, 12]) {
        const grid = await keys(page, { count, columns: 1, width: 1280 });
        for (const width of [60, 90, 200]) {
            await widen(grid, width);
            expect(await columnsOf(grid), `${String(count)} in ${String(width)}px`).toBe(1);
            const { widest, past } = await measures(grid);
            expect(widest).toBeCloseTo(width, 0);
            expect(past).toBeLessThanOrEqual(0);
        }
    }
});

test('counts its cells again as a page takes one away and adds one', async ({ page }) => {
    const grid = await keys(page, { count: 7, columns: 6, width: 320 });
    expect(await columnsOf(grid)).toBe(5);
    await grid.evaluate((element) => {
        element.lastElementChild?.remove();
    });
    expect(await columnsOf(grid)).toBe(3);
    await grid.evaluate((element) => {
        element.append(element.lastElementChild?.cloneNode(true) ?? '');
    });
    expect(await columnsOf(grid)).toBe(5);
    await grid.evaluate((element) => {
        element.lastElementChild?.remove();
    });
    expect(await columnsOf(grid)).toBe(3);
});

test('draws six asked in six as three on a phone, at the usual and at twice the text size', async ({
    page,
    browserName,
}) => {
    expect(await columnsOf(await keys(page, { count: 6, columns: 6, width: 320 }))).toBe(3);
    const grid = await keys(page, { count: 6, columns: 6, width: 390 });
    await doubled(page, browserName);
    expect(await columnsOf(grid)).toBe(3);
    const { least } = await measures(grid);
    for (const cell of await grid.getByRole('button').all()) {
        const drawn = await box(cell, 'a cell');
        expect(drawn.width).toBeGreaterThanOrEqual(least);
        expect(drawn.height).toBeGreaterThanOrEqual(least);
    }
    expect(await sideways(page)).toBe(0);
});

test('keeps four cells asked for in six in one row on a phone, at the width of the tracks that fit', async ({
    page,
}) => {
    for (const width of [240, 320, 390]) {
        const grid = await keys(page, { count: 4, columns: 6, width });
        expect(await columnsOf(grid), `${String(width)}px`).toBe(4);
    }
});

/**
 * Each place a grid draws its keys wrong, holding a key written as given among keys in sight, at
 * each width and columns asked: the row and column of each key in sight, against the same grid
 * holding only the keys in sight, or against the grid holding as many as it is told to match. Both
 * grids sit on one page and take each width together, in one call to the page.
 */
const placeMisses = (
    page: Page,
    {
        extra,
        counts,
        asked,
        widths,
        matched = (count: number) => count,
        at = ['first', 'last'],
    }: {
        extra: string;
        counts: readonly number[];
        asked: readonly number[];
        widths: readonly number[];
        matched?: (count: number) => number;
        at?: readonly ('first' | 'last')[];
    }
) =>
    page.evaluate(
        ({ extra, cases, widths, at }) => {
            const [held, plain] = [...document.querySelectorAll('.dk-button-grid')];
            if (!(held instanceof HTMLElement) || !(plain instanceof HTMLElement))
                throw new Error('expected two grids');
            const key = (name: number) =>
                `<button type="button" class="dk-button">${String(name)}</button>`;
            const keysOf = (count: number) =>
                Array.from({ length: count }, (_, name) => key(name)).join('');
            /**
             * The row and column of each key in sight, by the order of where each row and column
             * starts among every child that takes a cell, the added one too where it does.
             */
            const places = (grid: HTMLElement) => {
                const boxed = [...grid.children].filter((cell) => {
                    const { display, position } = getComputedStyle(cell);
                    return display !== 'none' && position !== 'absolute';
                });
                const all = boxed.map((cell) => cell.getBoundingClientRect());
                const lefts = [...new Set(all.map((cell) => Math.round(cell.left)))].sort(
                    (a, b) => a - b
                );
                const tops = [...new Set(all.map((cell) => Math.round(cell.top)))].sort(
                    (a, b) => a - b
                );
                return boxed
                    .filter((cell) => cell.getAttribute('data-extra') === null)
                    .map((cell) => cell.getBoundingClientRect())
                    .map(
                        (cell) =>
                            `${String(tops.indexOf(Math.round(cell.top)))}:${String(lefts.indexOf(Math.round(cell.left)))}`
                    )
                    .join(' ');
            };
            const found: string[] = [];
            for (const { count, columns, against } of cases) {
                for (const where of at) {
                    held.style.setProperty('--dk-button-grid-columns', String(columns));
                    plain.style.setProperty('--dk-button-grid-columns', String(columns));
                    held.innerHTML =
                        where === 'first' ? extra + keysOf(count) : keysOf(count) + extra;
                    plain.innerHTML = keysOf(against);
                    for (const width of widths) {
                        held.style.width = `${String(width)}px`;
                        plain.style.width = `${String(width)}px`;
                        const drawn = places(held);
                        // A key added first that takes a cell moves the keys in sight a cell on.
                        const all = places(plain).split(' ');
                        const wanted = (
                            where === 'first' ? all.slice(all.length - count) : all.slice(0, count)
                        ).join(' ');
                        if (drawn !== wanted)
                            found.push(
                                `${String(count)} keys, ${String(columns)} asked, extra ${where}, ${String(width)}px: ${drawn} for ${wanted}`
                            );
                    }
                }
            }
            return found;
        },
        {
            extra,
            cases: counts.flatMap((count) =>
                asked.map((columns) => ({ count, columns, against: matched(count) }))
            ),
            widths,
            at,
        }
    );

/** A page of two grids of keys, one to hold a key added and one to measure it against. */
const twoGrids = (page: Page) =>
    writePage(page, {
        title: 'Keys',
        css: 'main { padding-inline: var(--dk-space-4); }',
        body:
            '<main><div class="dk-button-grid" role="group" aria-label="Held"></div>' +
            '<div class="dk-button-grid" role="group" aria-label="Plain"></div></main>',
    });

const SWEPT = Array.from({ length: 29 }, (_, step) => 120 + step * 10);

for (const [name, extra] of [
    ['a hidden key', '<button type="button" class="dk-button" data-extra hidden>Out</button>'],
    [
        'a visually hidden key',
        '<button type="button" class="dk-button dk-visually-hidden" data-extra>Out</button>',
    ],
    ['a closed dialog', '<dialog data-extra>Out</dialog>'],
    ['an empty callout', '<div class="dk-callout" data-empty data-extra></div>'],
] as const) {
    test(`lays out a grid holding ${name} as the same grid without it, at every width`, async ({
        page,
    }) => {
        await twoGrids(page);
        const misses = await placeMisses(page, {
            extra,
            counts: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
            asked: [3, 4, 5, 6],
            widths: SWEPT,
        });
        expect(misses).toEqual([]);
    });
}

/*
 * A browser that knows hidden until found, as the HTML standard has it and Safari from 26.2 does,
 * draws such a key as a box, so it takes a cell and the grid counts it. An older browser hides it
 * as any hidden element, so there the key takes no cell while the grid still counts it, as the list
 * of what is out of sight has it, and this test is skipped.
 */
test('counts a key hidden until found as a key, since it can come into sight', async ({ page }) => {
    await twoGrids(page);
    const { known, boxed } = await page.evaluate(() => {
        const found = document.createElement('button');
        found.className = 'dk-button';
        found.setAttribute('hidden', 'until-found');
        document.querySelector('.dk-button-grid')?.append(found);
        const { width, height } = found.getBoundingClientRect();
        found.remove();
        return { known: 'onbeforematch' in document.body, boxed: width > 0 && height > 0 };
    });
    test.skip(!known, 'the browser hides it as any hidden element, so it takes no cell');
    expect(boxed).toBe(true);
    const misses = await placeMisses(page, {
        extra: '<button type="button" class="dk-button" data-extra hidden="until-found">Found</button>',
        counts: [3, 5, 7, 8, 9, 11],
        asked: [4, 6],
        widths: SWEPT,
        matched: (count) => count + 1,
    });
    expect(misses).toEqual([]);
});

/**
 * The row and column of each key a grid draws in a cell, by the order of where each row and
 * column starts, leaving out a key that takes no cell.
 */
const cellsOf = (grid: Locator) =>
    grid.evaluate((element) => {
        const cells = [...element.children]
            .filter((cell) => {
                const { display, position } = getComputedStyle(cell);
                return display !== 'none' && position !== 'absolute';
            })
            .map((cell) => cell.getBoundingClientRect());
        const lefts = [...new Set(cells.map((cell) => Math.round(cell.left)))].sort(
            (a, b) => a - b
        );
        const tops = [...new Set(cells.map((cell) => Math.round(cell.top)))].sort((a, b) => a - b);
        return cells.map(
            (cell) =>
                `${String(tops.indexOf(Math.round(cell.top)))}:${String(lefts.indexOf(Math.round(cell.left)))}`
        );
    });

for (const [name, change] of [
    ['marked hidden', 'hidden'],
    ['marked visually hidden', 'dk-visually-hidden'],
] as const) {
    test(`counts its keys again as a key drawn is ${name} and shown again`, async ({ page }) => {
        await twoGrids(page);
        const held = page.getByRole('group', { name: 'Held' });
        const plain = page.getByRole('group', { name: 'Plain' });
        /** Hides the grid's last key or shows it again, by its attribute or its class. */
        const toggle = (hidden: boolean) =>
            held.evaluate(
                (element, { change, hidden }) => {
                    const key = element.lastElementChild;
                    if (!key) throw new Error('expected a key');
                    if (change === 'hidden') key.toggleAttribute('hidden', hidden);
                    else key.classList.toggle(change, hidden);
                },
                { change, hidden }
            );
        const write = (grid: Locator, count: number, columns: number, width: number) =>
            grid.evaluate(
                (element, { count, columns, width }) => {
                    if (!(element instanceof HTMLElement)) throw new Error('expected a grid');
                    element.style.setProperty('--dk-button-grid-columns', String(columns));
                    element.style.width = `${String(width)}px`;
                    element.innerHTML = Array.from(
                        { length: count },
                        (_, at) => `<button type="button" class="dk-button">${String(at)}</button>`
                    ).join('');
                },
                { count, columns, width }
            );
        for (const [count, columns, width] of [
            [6, 6, 240],
            [6, 6, 280],
            [5, 6, 240],
            [3, 4, 170],
            [8, 4, 170],
        ] as const) {
            const label = `${String(count)} keys in sight, ${String(columns)} asked, ${String(width)}px`;
            await write(held, count + 1, columns, width);
            await write(plain, count + 1, columns, width);
            expect(await cellsOf(held), `${label}, drawn`).toEqual(await cellsOf(plain));
            await toggle(true);
            await write(plain, count, columns, width);
            expect(await cellsOf(held), `${label}, hidden`).toEqual(await cellsOf(plain));
            await toggle(false);
            await write(plain, count + 1, columns, width);
            expect(await cellsOf(held), `${label}, shown again`).toEqual(await cellsOf(plain));
        }
    });
}

/*
 * A grid with a fixed count of columns, as a keyboard's is: ten columns, the last row's keys across
 * two and six, and a Delete key drawn as an icon, in an app's frame or a modal dialog on a phone.
 */
const KEYBOARD_KEYS = [
    ...'QWERTYUIOPASDFGHJKL'.split('').map((key) => ({ key })),
    { key: 'Delete', icon: true },
    ...'ZXCVBNM,.?'.split('').map((key) => ({ key })),
    { key: '123', span: 2 },
    { key: 'Space', span: 6 },
    { key: 'Enter', span: 2 },
] as const;

const keyboard = async (
    page: Page,
    { holder, width, scale }: { holder: 'app' | 'dialog'; width: number; scale: number }
): Promise<Locator> => {
    const keys = KEYBOARD_KEYS.map((one) => {
        const span = 'span' in one ? ' dk-button-grid-span' : '';
        const style = 'span' in one ? ` style="--dk-button-grid-span: ${String(one.span)}"` : '';
        return 'icon' in one
            ? '<button type="button" class="dk-button dk-button-icon"><svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M8 4h13v16H8l-6-8z"></path><path d="m11 9 6 6m0-6-6 6"></path></svg><span class="dk-visually-hidden">Delete</span></button>'
            : `<button type="button" class="dk-button${span}"${style}><span class="dk-button-label">${one.key}</span></button>`;
    }).join('');
    const grid = `<div class="dk-button-grid dk-button-grid-fixed" role="group" aria-label="Keyboard" style="--dk-button-grid-columns: 10">${keys}</div>`;
    await writePage(page, {
        width,
        title: 'Keyboard',
        css: scale === 1 ? '' : `html { font-size: ${String(scale * 100)}%; }`,
        body:
            holder === 'app'
                ? `<div class="dk-app"><main id="main-content" tabindex="-1" class="dk-app-body">${grid}</main></div>`
                : `<dialog class="dk-dialog" aria-label="Keys">${grid}</dialog>`,
    });
    if (holder === 'dialog')
        await page.locator('dialog').evaluate((dialog) => {
            if (dialog instanceof HTMLDialogElement) dialog.showModal();
        });
    return page.getByRole('group', { name: 'Keyboard' });
};

/**
 * Each key's box, the box of its words' ink or its icon, how many columns it spans, the grid's
 * track and gap, and the room to the next key in its row.
 */
const keysDrawn = (grid: Locator) =>
    grid.evaluate((element) => {
        const style = getComputedStyle(element);
        const track = Number.parseFloat(style.gridTemplateColumns);
        const gap = Number.parseFloat(style.columnGap);
        const probe = document.createElement('div');
        probe.style.width = 'var(--dk-target)';
        element.after(probe);
        const target = probe.getBoundingClientRect().width;
        probe.remove();
        const cells = [...element.children].map((cell) => {
            const own = cell.getBoundingClientRect();
            const icon = cell.querySelector('svg');
            const label = cell.querySelector('.dk-button-label');
            let ink = icon?.getBoundingClientRect();
            if (!ink && label) {
                const range = document.createRange();
                range.selectNodeContents(label);
                const lines = [...range.getClientRects()].filter(({ width }) => width > 0);
                ink = new DOMRect(
                    Math.min(...lines.map(({ left }) => left)),
                    Math.min(...lines.map(({ top }) => top)),
                    Math.max(...lines.map(({ right }) => right)) -
                        Math.min(...lines.map(({ left }) => left)),
                    Math.max(...lines.map(({ bottom }) => bottom)) -
                        Math.min(...lines.map(({ top }) => top))
                );
            }
            const span = Number.parseInt(
                getComputedStyle(cell).gridColumnStart.replace('span ', ''),
                10
            );
            return {
                name: cell.textContent.trim(),
                left: own.left,
                right: own.right,
                top: own.top,
                width: own.width,
                height: own.height,
                inkLeft: ink?.left ?? own.left,
                inkRight: ink?.right ?? own.right,
                span: Number.isNaN(span) ? 1 : span,
            };
        });
        return { track, gap, target, cells };
    });

for (const [holder, scale] of [
    ['app', 1],
    ['app', 2],
    ['dialog', 1],
    ['dialog', 2],
] as const) {
    test(`keeps each key of a fixed keyboard of ten at 24px with its gap, in ${holder === 'app' ? "an app's frame" : 'a modal dialog'} at 320px and ${String(scale)}x text`, async ({
        page,
    }) => {
        const grid = await keyboard(page, { holder, width: 320, scale });
        expect(await columnsOf(grid)).toBe(10);
        const { gap, target, cells } = await keysDrawn(grid);
        // The keys share the grid under the target, where the 24px floor is what holds.
        expect(Math.min(...cells.map(({ width }) => width))).toBeLessThan(target);
        for (const cell of cells) {
            expect(cell.width + gap, `${cell.name} with its gap`).toBeGreaterThanOrEqual(24);
            expect(cell.height, `${cell.name} tall`).toBeGreaterThanOrEqual(24);
        }
        expect(await sideways(page)).toBe(0);
    });
}

test("holds each key's words inside the key and each key inside its columns, in a fixed keyboard of ten at 320px and 1.25x text", async ({
    page,
}) => {
    const grid = await keyboard(page, { holder: 'app', width: 320, scale: 1.25 });
    expect(await columnsOf(grid)).toBe(10);
    const { track, gap, cells } = await keysDrawn(grid);
    for (const cell of cells) {
        expect(cell.inkLeft, `${cell.name}'s words from its start`).toBeGreaterThanOrEqual(
            cell.left - 0.5
        );
        expect(cell.inkRight, `${cell.name}'s words to its end`).toBeLessThanOrEqual(
            cell.right + 0.5
        );
        expect(cell.width, `${cell.name} in its columns`).toBeLessThanOrEqual(
            cell.span * track + (cell.span - 1) * gap + 0.5
        );
    }
});

test('holds the icon inside its key, in a fixed keyboard of ten in a modal dialog at 320px', async ({
    page,
}) => {
    const grid = await keyboard(page, { holder: 'dialog', width: 320, scale: 1 });
    expect(await columnsOf(grid)).toBe(10);
    const { target, cells } = await keysDrawn(grid);
    expect(Math.min(...cells.map(({ width }) => width))).toBeLessThan(target);
    const key = cells.find(({ name }) => name === 'Delete');
    expect(key, 'the Delete key').toBeDefined();
    if (!key) return;
    expect(key.inkLeft).toBeGreaterThanOrEqual(key.left - 0.5);
    expect(key.inkRight).toBeLessThanOrEqual(key.right + 0.5);
});

test("holds a fixed keyboard's letters inside their keys in a modal dialog at 320px at the usual text size, and runs one past its key at 1.25x", async ({
    page,
}) => {
    for (const [scale, inside] of [
        [1, true],
        [1.25, false],
    ] as const) {
        const grid = await keyboard(page, { holder: 'dialog', width: 320, scale });
        expect(await columnsOf(grid), `${String(scale)}x`).toBe(10);
        const letters = (await keysDrawn(grid)).cells.filter(({ name }) => name.length === 1);
        const past = letters
            .filter(
                ({ left, right, inkLeft, inkRight }) =>
                    inkLeft < left - 0.5 || inkRight > right + 0.5
            )
            .map(({ name }) => name);
        if (inside) expect(past, `${String(scale)}x`).toEqual([]);
        else expect(past.length, `${String(scale)}x`).toBeGreaterThan(0);
    }
});

/** The reference's number pad, 1 to 9, a zero across two columns and a Delete key. */
const PAD =
    [...'123456789']
        .map((key) => `<button type="button" class="dk-button">${key}</button>`)
        .join('') +
    '<button type="button" class="dk-button dk-button-grid-span">0</button>' +
    '<button type="button" class="dk-button dk-button-icon"><svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M8 4h13v16H8l-6-8z"></path><path d="m11 9 6 6m0-6-6 6"></path></svg><span class="dk-visually-hidden">Delete</span></button>';

/** A grid of the cells given, inside an app frame's gutters, with the text size set on the root. */
const grid = async (
    page: Page,
    {
        cells,
        classes = 'dk-button-grid dk-button-grid-fixed',
        style = '',
        width,
        scale = 1,
    }: {
        cells: string;
        classes?: string;
        style?: string;
        width: number;
        scale?: number;
    }
): Promise<Locator> => {
    await writePage(page, {
        width,
        title: 'Keys',
        css:
            'main { padding-inline: 16px; }' +
            (scale === 1 ? '' : ` html { font-size: ${String(scale * 100)}%; }`),
        body: `<main><div class="${classes}" role="group" aria-label="Keys" style="${style}">${cells}</div></main>`,
    });
    return page.getByRole('group', { name: 'Keys' });
};

/** Each cell's width, the grid's tracks and gap, the target, and how far anything reaches past. */
const drawn = (locator: Locator) =>
    locator.evaluate((element) => {
        const probe = document.createElement('div');
        probe.style.width = 'var(--dk-target)';
        element.after(probe);
        const target = probe.getBoundingClientRect().width;
        probe.remove();
        const style = getComputedStyle(element);
        const tracks = style.gridTemplateColumns.split(' ').map(Number.parseFloat);
        return {
            target,
            tracks,
            gap: Number.parseFloat(style.columnGap),
            width: element.clientWidth,
            past: element.scrollWidth - element.clientWidth,
            cells: [...element.children].map((cell) => cell.getBoundingClientRect().width),
        };
    });

for (const [name, cells, columns] of [
    ['a fixed pad of three', PAD, 3],
    [
        'a fixed keyboard of ten',
        Array.from(
            { length: 30 },
            (_, at) => `<button type="button" class="dk-button">${String(at)}</button>`
        ).join(''),
        10,
    ],
] as const) {
    test(`keeps the columns of ${name} at every width from 320px, each cell at the target where they fit, with the page never scrolled sideways`, async ({
        page,
    }) => {
        const keys = await grid(page, {
            cells,
            style: `--dk-button-grid-columns: ${String(columns)}`,
            width: 320,
        });
        for (const width of [320, 360, 375, 414, 768, 1024, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            expect(await columnsOf(keys), `${String(width)}px`).toBe(columns);
            expect(await sideways(page), `${String(width)}px`).toBe(0);
            // Each cell holds the target wherever the grid has room for the count's targets.
            const { target, gap, width: wide, cells: drawnCells } = await drawn(keys);
            if (wide >= columns * target + (columns - 1) * gap)
                for (const cell of drawnCells)
                    expect(cell, `${String(width)}px`).toBeGreaterThanOrEqual(target - 0.5);
        }
    });
}

test("shares a fixed grid's width evenly under the target where the grid is too narrow for its columns", async ({
    page,
}) => {
    const keys = await grid(page, { cells: PAD, width: 320, scale: 2 });
    expect(await columnsOf(keys)).toBe(3);
    const { target, tracks, past, cells } = await drawn(keys);
    expect(tracks).toHaveLength(3);
    for (const track of tracks) {
        expect(track).toBeCloseTo(tracks[0] ?? 0, 1);
        expect(track).toBeLessThan(target);
    }
    expect(Math.max(...cells)).toBeGreaterThan(Math.min(...cells));
    expect(past).toBeLessThanOrEqual(0);
    expect(await sideways(page)).toBe(0);
});

test('draws a cell marked to span across its columns and the gaps between them, in a fixed grid', async ({
    page,
}) => {
    const pad = await drawn(await grid(page, { cells: PAD, width: 390 }));
    const [one = 0] = pad.tracks;
    // The zero, the tenth cell, spans two columns unless the page sets more.
    expect(pad.cells[9]).toBeCloseTo(2 * one + pad.gap, 0);
    const keyboard = await drawn(
        await grid(page, {
            cells:
                Array.from(
                    { length: 4 },
                    (_, at) => `<button type="button" class="dk-button">${String(at)}</button>`
                ).join('') +
                '<button type="button" class="dk-button dk-button-grid-span" style="--dk-button-grid-span: 6">Space</button>',
            style: '--dk-button-grid-columns: 10',
            width: 1280,
        })
    );
    const [key = 0] = keyboard.tracks;
    expect(keyboard.cells[4]).toBeCloseTo(6 * key + 5 * keyboard.gap, 0);
});

test('spans no more columns than a fixed grid has, and adds none past its edge', async ({
    page,
}) => {
    const { tracks, width, past, cells } = await drawn(
        await grid(page, {
            cells:
                '<button type="button" class="dk-button">1</button>' +
                '<button type="button" class="dk-button dk-button-grid-span" style="--dk-button-grid-span: 9">Wide</button>',
            width: 390,
        })
    );
    expect(tracks).toHaveLength(3);
    expect(cells[1]).toBeCloseTo(width, 0);
    expect(past).toBeLessThanOrEqual(0);
});

test('draws a cell marked to span one column wide in a grid that reflows, as the grid draws it without the mark', async ({
    page,
}) => {
    const cells = (marked: boolean) =>
        Array.from(
            { length: 12 },
            (_, at) =>
                `<button type="button" class="dk-button${marked && at === 4 ? ' dk-button-grid-span' : ''}"${marked && at === 7 ? ' style="--dk-button-grid-span: 3"' : ''}>${String(at)}</button>`
        ).join('');
    for (const width of [320, 390, 768, 1280]) {
        const layout = async (marked: boolean) =>
            (
                await grid(page, {
                    cells: cells(marked),
                    classes: 'dk-button-grid',
                    style: '--dk-button-grid-columns: 6',
                    width,
                })
            ).evaluate((element) =>
                [...element.children].map((cell) => {
                    const { x, y, width: wide } = cell.getBoundingClientRect();
                    return [x, y, wide].map(Math.round);
                })
            );
        expect(await layout(true), `${String(width)}px`).toEqual(await layout(false));
    }
});
