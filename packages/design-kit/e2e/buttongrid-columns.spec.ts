import { expect, type Locator, type Page, test } from '@playwright/test';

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

/** How many columns a grid draws, from where its first row's cells start. */
const columnsOf = async (grid: Locator): Promise<number> => {
    const starts = await grid
        .getByRole('button')
        .evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().y)));
    return starts.filter((y) => y === starts[0]).length;
};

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
            /** The row and column of each key in sight, by the order of where each row and column starts. */
            const places = (grid: HTMLElement) => {
                const cells = [...grid.children]
                    .filter((cell) => cell.getAttribute('data-extra') === null)
                    .map((cell) => cell.getBoundingClientRect());
                const lefts = [...new Set(cells.map((cell) => Math.round(cell.left)))].sort(
                    (a, b) => a - b
                );
                const tops = [...new Set(cells.map((cell) => Math.round(cell.top)))].sort(
                    (a, b) => a - b
                );
                return cells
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
                        const wanted = places(plain).split(' ').slice(0, count).join(' ');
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
    ['hidden', '<button type="button" class="dk-button" data-extra hidden>Out</button>'],
    [
        'visually hidden',
        '<button type="button" class="dk-button dk-visually-hidden" data-extra>Out</button>',
    ],
] as const) {
    test(`lays out a grid holding a ${name} key as the same grid without it, at every width`, async ({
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

test('counts a key hidden until found as a key, since it can come into sight', async ({ page }) => {
    await twoGrids(page);
    const misses = await placeMisses(page, {
        extra: '<button type="button" class="dk-button" data-extra hidden="until-found">Found</button>',
        counts: [3, 5, 7, 8, 9, 11],
        asked: [4, 6],
        widths: SWEPT,
        matched: (count) => count + 1,
        at: ['last'],
    });
    expect(misses).toEqual([]);
});
