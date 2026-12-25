import { expect, type Locator } from '@playwright/test';

/*
 * What the specs of rows share: the lists more than one of them draws, and where a row and its
 * parts are drawn.
 */

export const items = (list: Locator): Locator => list.getByRole('listitem');

/** Where a drawn element ends, down the page. */
export const bottom = (drawn: { y: number; height: number }): number => drawn.y + drawn.height;

/** A seat's three buttons as icons, named for what each does and to which seat. */
const ICONS = [
    ['up', 'M12 19V5M6 11l6-6 6 6'],
    ['down', 'M12 5v14M6 13l6 6 6-6'],
    ['remove', 'M6 6l12 12M18 6L6 18'],
] as const;

export const seatButtons = (name: string, first: boolean): string =>
    ICONS.map(
        ([action, path]) =>
            `<button type="button" class="dk-button dk-button-icon"${first && action === 'up' ? ' aria-disabled="true"' : ''}>` +
            `<svg class="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="${path}"/></svg>` +
            `<span class="dk-visually-hidden">${action === 'remove' ? `Remove ${name}` : `Move ${name} ${action}`}</span></button>`
    ).join('');

/**
 * Where a row's picture is drawn, in either direction of writing: beside the text, ending before
 * the text starts, the text at least as wide as its floor, or above the text, ending at or
 * over the title's top, at the same start edge as the text.
 */
export const pictureAt = async (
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
export type Floor = '7em' | '12ch';

/** Where a part of a row is drawn. */
export interface Drawn {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/** Where a row and each of its parts are drawn, and what its text's floors measure. */
export interface DrawnRow {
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
export const drawnRows = (rows: Locator): Promise<DrawnRow[]> =>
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
export const check = (problems: string[], holds: boolean, what: () => string): void => {
    if (!holds) problems.push(what());
};

/** Where a drawn part starts and ends along one axis, for a failure to say. */
export const across = (part: Drawn, start: 'x' | 'y', length: 'width' | 'height'): string =>
    `${part[start].toFixed(1)}px to ${(part[start] + part[length]).toFixed(1)}px`;

/**
 * Where a measured row's picture is drawn, as pictureAt says, adding what fails to problems. A row
 * with no picture is a problem too, and has no place.
 */
export const placeOf = (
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

/** A picture drawn at once, of the shape a page's preview has. */
export const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="#8a8a8a"/></svg>')}`;

/** A link row with a picture at its start, its title, its detail and its sign. */
export const pictureRow = (name: string, at: number, size = ''): string =>
    `<li><a class="dk-row" href="#place-${String(at)}"><img class="dk-row-picture" src="${PICTURE}" alt=""${size}>` +
    `<span class="dk-row-text"><span class="dk-row-title">${name}</span><span class="dk-visually-hidden">,</span> ` +
    `<span class="dk-row-detail">Played 12 games</span></span><span class="dk-row-sign" aria-hidden="true">›</span></a></li>`;

export const NAMES = [
    'Ana',
    'Benedict, who keeps the score for the whole table',
    'Cal',
    'Dee',
    'Eve',
];

export const pictureList = (label: string, classes: string, size = ''): string =>
    `<ul class="dk-rows ${classes}" role="list" aria-label="${label}">${NAMES.map((name, at) => pictureRow(name, at, size)).join('')}</ul>`;

/** An image across a tile's top. */
export const IMAGE = `<img class="dk-row-picture" src="${PICTURE}" alt="" width="160" height="90">`;

export const SIGN = '<span class="dk-row-sign" aria-hidden="true">›</span>';

/** A tile's words, under the title given. */
export const wordsOf = (title: string): string =>
    `<span class="dk-row-text"><span class="dk-row-title">${title}</span>` +
    '<span class="dk-visually-hidden">,</span> <span class="dk-row-detail">Screen print</span></span>';

export const SCORED = [
    ['Flip 7', 'Push your luck to 200.', '3 or more players'],
    ['Skyjo', 'The lowest score wins.', '2 to 8 players'],
    ['Wizard', 'Call the tricks you take.', '3 to 6 players'],
] as const;

/** A tile's mark as the reference writes it, hidden from a screen reader, holding the element given. */
export const markOf = (held: string): string =>
    `<span class="dk-row-mark" aria-hidden="true">${held}</span>`;

/** A mark holding glyphs in a span, as the reference writes them, with the span's attributes. */
export const glyphsOf = (glyphs: string, attributes = ''): string =>
    markOf(`<span${attributes}>${glyphs}</span>`);

/**
 * Each tile holding a mark in the list given, as drawn: the tile's box and the inner edges of its
 * padding, the box of what the mark holds rather than its line, the words' box, the box of a
 * picture where the tile holds one, the mark's size, and the size `min(7rem, 50cqi)` comes to on
 * the tile, half its content's width at most.
 */
export const marksDrawn = (list: Locator) =>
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
export const heldOverWords = (drawn: Awaited<ReturnType<typeof marksDrawn>>, at: string): void => {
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
