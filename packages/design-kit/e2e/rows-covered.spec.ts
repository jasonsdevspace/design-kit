import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { coveredCard } from '../examples/examples.js';
import { expectNoFindings } from './audit.js';
import {
    box,
    colorOf,
    forceColors,
    lengthOf,
    ringByKeyboard,
    style,
    tabKey,
    writePage,
} from './page.js';
import { glyphsOf, heldOverWords, marksDrawn } from './rows.js';
import { textSize } from './text-size.js';

/*
 * A covered card follows its link from a press anywhere on it and a raised link from its own, its
 * press area at the card's corners, or the ones a page gives it. The keyboard rings the whole card
 * and a raised link on its own, the title is underlined under a pointer and a press, the link is
 * named by its own words, and the audit finds nothing in either theme.
 */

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
            await expectNoFindings(page);
        }
    );
