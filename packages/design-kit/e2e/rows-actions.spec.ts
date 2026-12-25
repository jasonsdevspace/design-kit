import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { tileActions } from '../examples/examples.js';
import { expectNoFindings } from './audit.js';
import { box, servePage, sideways, tabKey, writePage } from './page.js';
import { bottom, pictureAt, seatButtons } from './rows.js';
import { brokenWords, lineTops, SPACED } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * A group of buttons at a row's end stands beside its text and under it at twice the text size with
 * the title on one line, reached in order by the keyboard, with no audit findings in either theme.
 * A tile with actions stands as tall as a link tile beside it, its address can be selected, and a
 * copy button waiting for its script keeps its room.
 */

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
            await expectNoFindings(page);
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
