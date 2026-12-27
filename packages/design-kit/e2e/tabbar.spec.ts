import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { APP, asWritten } from '../examples/pieces.js';
import * as kit from '../src/react.js';
import { expectNoFindings } from './audit.js';
import {
    backplateUnderWords,
    box,
    colorOf,
    forceColors,
    lengthOf,
    ringByKeyboard,
    sideways,
    style,
    tabKey,
    writePage,
} from './page.js';
import { doubled } from './text-size.js';

/*
 * A tab bar as a browser draws it, in Chromium, WebKit and Firefox, since a bar stuck to the bottom
 * of the screen is where Safari differs: at the bottom while the page scrolls and on a page shorter
 * than the screen, clear of the home indicator, the page's last line scrolled clear of it, the
 * current link told apart by more than its color, forced colors included, from two to five links
 * sharing a phone's narrowest width, every word of a label whole at a doubled text size, in a
 * second row where one cannot hold them, with only a word longer than the bar broken, the bar grown
 * to hold a long label, every link at the larger target, the app's column on a wide screen, the last
 * row of an app's frame and the keyboard's last stops there, nothing on paper, and no audit
 * findings in either theme.
 */

const SAFE_BOTTOM = 34;
const SAFE_CSS = `:root { --dk-safe-bottom: ${String(SAFE_BOTTOM)}px; }`;

const ICON =
    '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="currentColor"/></svg>';

const PLACES = ['Play', 'History', 'Players', 'Options', 'About'];

/** A bar of the places named, the first the one the visitor is in. */
const tabBar = (places: readonly string[], slot = ''): string =>
    `<nav class="${slot}dk-tabbar" aria-label="Sections"><ul>${places
        .map(
            (place, index) =>
                `<li><a href="#${String(index)}"${index === 0 ? ' aria-current="page"' : ''}>${ICON}${place}</a></li>`
        )
        .join('')}</ul></nav>`;

const lines = (count: number): string =>
    Array.from(
        { length: count },
        (_, index) => `<p>Game ${String(index + 1)} of the season.</p>`
    ).join('');

/** A page that scrolls whole and ends in the bar, as the reference writes it. */
const open = async (
    page: Page,
    {
        width = 390,
        height = 700,
        theme = 'light',
        css = '',
        places = PLACES.slice(0, 3),
        count = 40,
    }: {
        readonly width?: number;
        readonly height?: number;
        readonly theme?: 'light' | 'dark';
        readonly css?: string;
        readonly places?: readonly string[];
        readonly count?: number;
    } = {}
): Promise<void> => {
    await writePage(page, {
        width,
        height,
        theme,
        css,
        title: 'History',
        body: `<main><h1>History</h1><p><a href="#first">The first game</a></p>${lines(count / 2)}<p><a href="#middle">A game in the middle</a></p>${lines(count / 2)}<p id="last">The last line.</p></main>${tabBar(places)}`,
    });
    await page.evaluate(() => {
        document.body.classList.add('dk-tabbar-page');
    });
};

const bar = (page: Page): Locator => page.locator('.dk-tabbar');
const links = (page: Page): Locator => page.locator('.dk-tabbar a');

/** Where a drawn element ends, down the page. */
const bottom = (drawn: { y: number; height: number }): number => drawn.y + drawn.height;

const scrollToEnd = (page: Page): Promise<void> =>
    page.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
    });

test(
    'stays at the bottom of the screen while the page scrolls, and on a page shorter than the screen',
    { tag: '@no-firefox' },
    async ({ page }) => {
        await open(page);
        expect(bottom(await box(bar(page), 'the bar'))).toBe(700);
        await page.evaluate(() => {
            window.scrollTo(0, 300);
        });
        expect(await page.evaluate(() => window.scrollY)).toBe(300);
        expect(bottom(await box(bar(page), 'the bar'))).toBe(700);
        await scrollToEnd(page);
        expect(bottom(await box(bar(page), 'the bar'))).toBe(700);

        await open(page, { count: 1 });
        expect(bottom(await box(bar(page), 'the bar'))).toBe(700);
        expect(
            await page.evaluate(
                () => document.documentElement.scrollHeight - document.documentElement.clientHeight
            )
        ).toBe(0);
    }
);

test(
    'clears the home indicator, by the bottom safe area token',
    { tag: '@no-firefox' },
    async ({ page }) => {
        await open(page, { css: SAFE_CSS });
        // The bar's ground runs to the edge, and its links end above what the phone keeps.
        expect(bottom(await box(bar(page), 'the bar'))).toBe(700);
        for (const link of await links(page).all()) {
            expect(bottom(await box(link, 'a link'))).toBe(700 - SAFE_BOTTOM);
        }
    }
);

test("scrolls the page's last line clear of the bar", { tag: '@no-firefox' }, async ({ page }) => {
    await open(page, { css: SAFE_CSS });
    await expect(page.locator('#last')).not.toBeInViewport();
    await scrollToEnd(page);
    expect(bottom(await box(page.locator('#last'), 'the last line'))).toBeLessThanOrEqual(
        (await box(bar(page), 'the bar')).y
    );
});

test(
    'tells the current link apart by its weight and a line, forced colors included',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await open(page);
        const current = page.getByRole('link', { name: 'Play', exact: true });
        const other = page.getByRole('link', { name: 'History' });
        await expect(current).toHaveAttribute('aria-current', 'page');
        const told = ['font-weight', 'border-top-width', 'border-top-style'];
        const marked = await style(current, ...told);
        const resting = await style(other, ...told);
        expect([marked['border-top-width'], marked['border-top-style']]).toEqual(['2px', 'solid']);
        expect(resting['border-top-width']).toBe('0px');
        expect(Number(marked['font-weight'])).toBeGreaterThan(Number(resting['font-weight']));
        // The line takes the room the others pad by, so every label sits at one height.
        expect((await box(current.locator('svg'), 'the icon')).y).toBe(
            (await box(other.locator('svg'), 'the icon')).y
        );
    }
);

test(
    'draws one line in forced colors, over the current link, in a system color',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page, browserName }) => {
        test.skip(browserName === 'webkit', 'WebKit has no forced colors to draw');
        await forceColors(page);
        await open(page);
        const edge = (name: string) =>
            style(
                page.getByRole('link', { name, exact: true }),
                'border-top-width',
                'border-top-style',
                'border-top-color',
                'color'
            );
        // A solid line in the color forced colors give the link's own words, where the accent
        // is gone, and no edge at all on a link at rest for forced colors to paint.
        const current = await edge('Play');
        expect([current['border-top-width'], current['border-top-style']]).toEqual([
            '2px',
            'solid',
        ]);
        expect(current['border-top-color']).toBe(current['color']);
        expect((await edge('History'))['border-top-style']).toBe('none');
        // Its words show as the selection's text, where a backplate would paint them over.
        expect(
            await backplateUnderWords(page.getByRole('link', { name: 'Play', exact: true }))
        ).toBeLessThan(0.8);
        // The current place stands on the highlight, as the current tab and pill do.
        const fill = (name: string) =>
            style(page.getByRole('link', { name, exact: true }), 'background-color').then(
                (read) => read['background-color']
            );
        const highlight = await colorOf(page, 'Highlight');
        expect(await fill('Play')).toBe(highlight);
        expect(await fill('History')).not.toBe(highlight);
        // Its focus ring is drawn inside it, so it takes the selection's text, which shows on the
        // highlight.
        const play = page.getByRole('link', { name: 'Play', exact: true });
        await ringByKeyboard(play, browserName);
        expect((await style(play, 'outline-color'))['outline-color']).toBe(
            await colorOf(page, 'HighlightText')
        );
    }
);

test(
    'takes no placing of its own in a wrapper, so a frame clears the home indicator once',
    { tag: '@no-firefox' },
    async ({ page }) => {
        await writePage(page, {
            width: 390,
            height: 700,
            css: SAFE_CSS,
            title: 'Round 3',
            body: `<div class="dk-app">
<header class="dk-app-bar"><h1 class="dk-app-title">Round 3</h1></header>
<main class="dk-app-body" tabindex="0">${lines(40)}</main>
<div class="dk-app-tabs">${tabBar(PLACES.slice(0, 3))}</div>
</div>`,
        });
        const drawn = await box(bar(page), 'the bar');
        expect(bottom(drawn)).toBe(700 - SAFE_BOTTOM);
        expect(bottom(await box(links(page).first(), 'a link'))).toBe(bottom(drawn));
        expect((await style(bar(page), 'position'))['position']).toBe('static');
    }
);

test(
    "shares a phone's narrowest width evenly, from two links to five",
    { tag: '@no-firefox' },
    async ({ page }) => {
        for (const count of [2, 3, 4, 5]) {
            await open(page, { width: 320, places: PLACES.slice(0, count) });
            const drawn = await Promise.all(
                (await links(page).all()).map((link) => box(link, 'a link'))
            );
            expect(drawn, `${String(count)} links`).toHaveLength(count);
            for (const link of drawn) {
                expect(link.width, `${String(count)} links`).toBeCloseTo(320 / count, 0);
            }
            expect(drawn[0]?.x, `${String(count)} links`).toBe(0);
            expect(await sideways(page), `${String(count)} links`).toBe(0);
        }
    }
);

test(
    'wraps a long label at a doubled text size, and grows to hold it',
    { tag: '@no-firefox' },
    async ({ page, browserName }) => {
        const places = ['Play', 'Games played before', 'Players', 'Options', 'About'];
        await open(page, { width: 320, height: 900, places });
        const before = (await box(bar(page), 'the bar')).height;
        await doubled(page, browserName);
        // At the page's end, wherever the bar sits at this size, it is whole and at the screen's foot.
        await scrollToEnd(page);
        const grown = await box(bar(page), 'the bar');
        expect(grown.height).toBeGreaterThan(before);
        expect(Math.round(bottom(grown))).toBe(900);
        for (const link of await links(page).all()) {
            const drawn = await box(link, 'a link');
            // No label wider or taller than its link, and no link outside the bar.
            expect(
                await link.evaluate((element) => [
                    element.scrollWidth - element.clientWidth,
                    element.scrollHeight - element.clientHeight,
                ])
            ).toEqual([0, 0]);
            expect(drawn.y).toBeGreaterThanOrEqual(grown.y);
            expect(bottom(drawn)).toBeLessThanOrEqual(bottom(grown));
        }
        expect(await sideways(page)).toBe(0);
    }
);

/** The words of the bar's labels that are drawn on more than one line. */
const brokenWords = (page: Page): Promise<string[]> =>
    links(page).evaluateAll((drawn) =>
        drawn.flatMap((link) => {
            const label = link.lastChild as Text;
            return [...label.data.matchAll(/\S+/g)]
                .filter(({ 0: word, index }) => {
                    const range = document.createRange();
                    range.setStart(label, index);
                    range.setEnd(label, index + word.length);
                    return new Set([...range.getClientRects()].map((line) => line.top)).size > 1;
                })
                .map(([word]) => word);
        })
    );

/** How many rows the bar's links stand in. */
const rows = (page: Page): Promise<number> =>
    links(page).evaluateAll(
        (drawn) => new Set(drawn.map((link) => Math.round(link.getBoundingClientRect().top))).size
    );

for (const count of [3, 4, 5]) {
    test(`keeps every word of ${String(count)} labels whole on a 320px phone at twice the text size, whichever is current`, async ({
        page,
        browserName,
    }) => {
        // Standings is wider than an even share of the bar less its padding, current or not.
        const places = ['Play', 'Standings', 'Players', 'Options', 'About'].slice(0, count);
        await open(page, { width: 320, places });
        await doubled(page, browserName);
        // WebKit has no forced colors to draw.
        for (const forced of browserName === 'webkit' ? [false] : [false, true]) {
            if (forced) await forceColors(page);
            for (const dir of ['ltr', 'rtl']) {
                for (const [current, place] of places.entries()) {
                    await links(page).evaluateAll(
                        (drawn, { at, way }) => {
                            document.documentElement.dir = way;
                            for (const [index, link] of drawn.entries())
                                if (index === at) link.setAttribute('aria-current', 'page');
                                else link.removeAttribute('aria-current');
                        },
                        { at: current, way: dir }
                    );
                    const drawn = `${place} current, ${dir}${forced ? ', forced colors' : ''}`;
                    expect(await brokenWords(page), drawn).toEqual([]);
                    expect(await sideways(page), drawn).toBe(0);
                }
            }
        }
    });
}

test('breaks a word longer than the whole bar inside its link, with no sideways scroll', async ({
    page,
    browserName,
}) => {
    const word = 'Donaudampfschifffahrtsgesellschaft';
    await open(page, { width: 320, places: ['Play', word, 'Players'] });
    await doubled(page, browserName);
    expect(await brokenWords(page)).toEqual([word]);
    expect(await sideways(page)).toBe(0);
    const past = await links(page)
        .nth(1)
        .evaluate((link) => {
            const label = document.createRange();
            label.selectNodeContents(link.lastChild as Text);
            const words = label.getBoundingClientRect();
            const held = link.getBoundingClientRect();
            return Math.max(held.left - words.left, words.right - held.right);
        });
    expect(past, 'how far the label runs out of its link').toBeLessThanOrEqual(0);
});

test("keeps an icon that is an img at its own width in the middle of its link, as an svg's is", async ({
    page,
}) => {
    await open(page);
    const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"/>')}`;
    const link = links(page).nth(1);
    await link.evaluate(async (element, src) => {
        const image = new Image(24, 24);
        image.src = src;
        await image.decode();
        element.querySelector('svg')?.replaceWith(image);
    }, picture);
    const icon = await box(link.locator('img'), 'the icon');
    const held = await box(link, 'the link');
    expect(icon.width).toBe(24);
    expect(icon.x + icon.width / 2).toBeCloseTo(held.x + held.width / 2, 0);
});

test('stands a badge after a label in the middle of its link', async ({ page }) => {
    await open(page);
    const link = links(page).nth(1);
    await link.evaluate((element) => {
        element.insertAdjacentHTML('beforeend', '<span class="dk-badge">3</span>');
    });
    const badge = await box(link.locator('.dk-badge'), 'the badge');
    const held = await box(link, 'the link');
    expect(badge.width).toBeLessThan(held.width / 2);
    expect(badge.x + badge.width / 2).toBeCloseTo(held.x + held.width / 2, 0);
});

test('keeps a label in a span inside its link, where its word is longer than the bar', async ({
    page,
    browserName,
}) => {
    await open(page, { width: 320 });
    const link = links(page).nth(1);
    await link.evaluate((element) => {
        const label = document.createElement('span');
        label.textContent = 'Donaudampfschifffahrtsgesellschaft';
        element.lastChild?.replaceWith(label);
    });
    await doubled(page, browserName);
    // The words are measured and not the span's box, which can be narrower than what it holds.
    const past = await link.evaluate((element) => {
        const label = document.createRange();
        label.selectNodeContents(element.querySelector('span') as HTMLElement);
        const words = label.getBoundingClientRect();
        const held = element.getBoundingClientRect();
        return Math.max(held.left - words.left, words.right - held.right);
    });
    expect(past, 'how far the label runs out of its link').toBeLessThanOrEqual(0);
    expect(await sideways(page)).toBe(0);
});

test(
    'draws every link at the larger target or taller, with its icon over its label',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await open(page);
        for (const link of await links(page).all()) {
            const drawn = await box(link, 'a link');
            expect(drawn.height).toBeGreaterThanOrEqual(56);
            const icon = await box(link.locator('svg'), 'the icon');
            expect([icon.width, icon.height]).toEqual([24, 24]);
            expect(bottom(icon)).toBeLessThan(bottom(drawn));
        }
    }
);

test(
    "is the app's column in the middle of a wide screen, with the page held to it",
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        // A page that does not scroll, so a scrollbar takes no part of the width measured.
        await open(page, { width: 1280, count: 1 });
        const wide = await box(bar(page), 'the bar');
        expect(wide.width).toBe(448);
        expect(wide.x).toBe((1280 - 448) / 2);
        expect(bottom(wide)).toBe(700);
        const content = await box(page.locator('main'), 'the content');
        expect([content.x, content.width]).toEqual([wide.x, wide.width]);
    }
);

test('scrolls what takes focus clear of the bar, so the bar never covers it', async ({ page }) => {
    await open(page, { css: SAFE_CSS });
    const link = page.getByRole('link', { name: 'A game in the middle' });
    // The link scrolled to the foot of the screen, where the bar is drawn over it.
    await link.evaluate((element) => {
        window.scrollBy(0, element.getBoundingClientRect().bottom - window.innerHeight);
    });
    const top = (await box(bar(page), 'the bar')).y;
    expect(bottom(await box(link, 'the link'))).toBeGreaterThan(top);
    await link.focus();
    // WebKit scrolls a focused control into view in a task after the focus, not with it, so the
    // link is read again until that scroll lands, where one read could come before it.
    await expect.poll(async () => bottom(await box(link, 'the link'))).toBeLessThanOrEqual(top);
});

test('scrolls what takes focus clear of a bar whose labels take two lines', async ({
    page,
    browserName,
}) => {
    const places = ['Play', 'Games played', 'Players', 'Settings'];
    await open(page, { width: 320, height: 700, css: SAFE_CSS, places });
    const link = page.getByRole('link', { name: 'A game in the middle' });
    // The link scrolled to the foot of the screen, under the bar, then reached by the keyboard
    // from the link before it, as a visitor tabbing down the page reaches it.
    await link.evaluate((element) => {
        window.scrollBy(0, element.getBoundingClientRect().bottom - window.innerHeight);
    });
    await page.getByRole('link', { name: 'The first game' }).evaluate((element) => {
        element.focus({ preventScroll: true });
    });
    await page.keyboard.press(tabKey(browserName));
    await expect(link).toBeFocused();
    const drawn = await box(bar(page), 'the bar');
    // WebKit scrolls a focused control into view in a task after the focus, not with it, so the
    // link is read again until that scroll lands, where one read could come before it.
    await expect.poll(async () => bottom(await box(link, 'the link'))).toBeLessThanOrEqual(drawn.y);
    // A browser may scroll a link further than it needs, so the room the page keeps is held too:
    // at least the bar's height, labels on two lines and the safe area included.
    const kept = await page.evaluate(() =>
        parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)
    );
    expect(kept).toBeGreaterThanOrEqual(drawn.height);
});

// The root size a page doubles in its own sheet, which reaches every engine, and is where Safari
// draws a rem on the root itself from 16px. A bar of short labels still has its row at this size.
for (const width of [390, 320]) {
    test(`scrolls what the keyboard reaches clear of the bar on a page ${String(width)}px wide that doubles its root size`, async ({
        page,
        browserName,
    }) => {
        await open(page, { width, css: 'html { font-size: 200%; }', places: ['Play', 'Games'] });
        await expect(bar(page)).toHaveCSS('position', 'sticky');
        const link = page.getByRole('link', { name: 'A game in the middle' });
        await link.evaluate((element) => {
            window.scrollBy(0, element.getBoundingClientRect().bottom - window.innerHeight);
        });
        const drawn = await box(bar(page), 'the bar');
        expect(bottom(await box(link, 'the link'))).toBeGreaterThan(drawn.y);
        await page.getByRole('link', { name: 'The first game' }).evaluate((element) => {
            element.focus({ preventScroll: true });
        });
        await page.keyboard.press(tabKey(browserName));
        await expect(link).toBeFocused();
        // WebKit scrolls a focused control into view in a task after the focus, not with it, so
        // the link is read again until that scroll lands, where one read could come before it.
        await expect
            .poll(async () => bottom(await box(link, 'the link')))
            .toBeLessThanOrEqual(drawn.y);
        const kept = await page.evaluate(() =>
            parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)
        );
        expect(kept).toBeGreaterThanOrEqual(drawn.height);
    });
}

// Arial, or the face a system draws for it at the same widths, so every engine and system wraps the
// tabs into the same two rows.
const TWO_ROWS = 'html { font-size: 200%; } .dk-tabbar { font-family: Arial, sans-serif; }';

for (const { bar: drawn, places, frame } of [
    { bar: 'a bar of two rows', places: PLACES, frame: false },
    {
        bar: 'a bar of two rows, one with a label on two lines',
        places: ['Play', 'Games played', 'Players', 'Settings'],
        frame: false,
    },
    { bar: "a bar of two rows in an app's frame", places: PLACES, frame: true },
]) {
    test(`scrolls what the keyboard reaches clear of ${drawn}`, async ({ page, browserName }) => {
        const css = `${SAFE_CSS} ${TWO_ROWS}`;
        if (frame)
            await writePage(page, {
                width: 320,
                height: 900,
                css,
                title: 'History',
                body: `<div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">History</h1></header><main class="dk-app-body" tabindex="0"><p><a href="#first">The first game</a></p>${lines(20)}<p><a href="#middle">A game in the middle</a></p>${lines(20)}</main>${tabBar(places, 'dk-app-tabs ')}</div>`,
            });
        else await open(page, { width: 320, height: 900, css, places });
        expect(await rows(page)).toBe(2);
        const link = page.getByRole('link', { name: 'A game in the middle' });
        const top = (await box(bar(page), 'the bar')).y;
        // The link at the foot of the screen, under a bar the page scrolls behind, then reached by
        // the keyboard from the link before it.
        await link.evaluate((element) => {
            const scroller = element.closest('.dk-app-body') ?? window;
            scroller.scrollBy(0, element.getBoundingClientRect().bottom - window.innerHeight);
        });
        await page.getByRole('link', { name: 'The first game' }).evaluate((element) => {
            element.focus({ preventScroll: true });
        });
        await page.keyboard.press(tabKey(browserName));
        await expect(link).toBeFocused();
        // WebKit scrolls a focused control into view in a task after the focus, not with it, so
        // the link is read again until that scroll lands, where one read could come before it.
        await expect.poll(async () => bottom(await box(link, 'the link'))).toBeLessThanOrEqual(top);
        if (frame) return;
        // A browser may scroll a link further than it needs, so the room the page keeps is held too.
        const kept = await page.evaluate(() =>
            parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)
        );
        expect(kept).toBeGreaterThanOrEqual((await box(bar(page), 'the bar')).height);
    });
}

test(
    'scrolls with the page on a phone at twice the text size, where its tabs can outgrow the room kept for them',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page, browserName }) => {
        const places = ['Play', 'Games played before', 'Players', 'Stats'];
        await open(page, { width: 390, height: 900, places });
        await doubled(page, browserName, { setting: true });
        await expect(bar(page)).toHaveCSS('position', 'static');
        expect(
            await page.evaluate(
                () => getComputedStyle(document.documentElement).scrollPaddingBottom
            )
        ).toBe('0px');
        await scrollToEnd(page);
        expect(bottom(await box(page.locator('#last'), 'the last line'))).toBeLessThanOrEqual(
            (await box(bar(page), 'the bar')).y
        );
    }
);

test(
    'scrolls with the page on a screen too short to give it a row of its own',
    { tag: '@no-firefox' },
    async ({ page }) => {
        // A small phone on its side, and a window of 1280 by 1024 zoomed to four times.
        for (const [width, height] of [
            [568, 320],
            [320, 256],
        ] as const) {
            await open(page, { width, height });
            const size = `${String(width)} by ${String(height)}`;
            await expect(bar(page), size).not.toBeInViewport();
            await scrollToEnd(page);
            // To the pixel, since the page's end can fall on a part of one.
            expect(Math.round(bottom(await box(bar(page), 'the bar'))), size).toBe(height);
            expect(
                bottom(await box(page.locator('#last'), 'the last line')),
                size
            ).toBeLessThanOrEqual((await box(bar(page), 'the bar')).y);
        }
    }
);

test(
    'stays as tall as the screen on a page with padding of its own',
    { tag: '@no-firefox' },
    async ({ page }) => {
        await open(page, { count: 1, css: '.dk-tabbar-page { padding-top: 40px; }' });
        expect(bottom(await box(bar(page), 'the bar'))).toBe(700);
        expect(
            await page.evaluate(
                () => document.documentElement.scrollHeight - document.documentElement.clientHeight
            )
        ).toBe(0);
    }
);

// At 400 wide the column starts at the screen's edge, and on a wider screen it is centered, so its
// start tells a link at the column's start from one at the screen's.
for (const width of [400, 1280])
    test(`shows a link hidden until focus in a tab bar page at its words' width, from the column's start, at ${String(width)} wide`, async ({
        page,
    }) => {
        await writePage(page, {
            width,
            title: 'History',
            body: `<a class="dk-hidden-until-focus" href="#main-content" id="jump">Skip to the scores</a><main class="dk-app-body" id="main-content"><h1>History</h1>${lines(4)}</main>${tabBar(PLACES.slice(0, 3))}`,
        });
        await page.evaluate(() => {
            document.body.classList.add('dk-tabbar-page');
        });
        const column = page.locator('body');
        await expect(column).toHaveCSS('display', 'flex');
        const link = page.locator('#jump');
        await link.focus();
        await expect(link).toBeFocused();
        const drawn = await link.evaluate((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            const { paddingLeft, paddingRight } = getComputedStyle(element);
            const body = element.parentElement as HTMLElement;
            const held = getComputedStyle(body);
            const rect = body.getBoundingClientRect();
            return {
                left: element.getBoundingClientRect().left,
                width: element.getBoundingClientRect().width,
                words:
                    range.getBoundingClientRect().width +
                    Number.parseFloat(paddingLeft) +
                    Number.parseFloat(paddingRight),
                start:
                    rect.left +
                    Number.parseFloat(held.borderLeftWidth) +
                    Number.parseFloat(held.paddingLeft),
                column: rect.width,
            };
        });
        expect(drawn.width).toBeLessThanOrEqual(Math.ceil(drawn.words) + 1);
        expect(drawn.width).toBeLessThan(drawn.column / 2);
        expect(drawn.left).toBeCloseTo(drawn.start, 1);
        if (width > 400) expect(drawn.start).toBeGreaterThan(0);
    });

test("is the last row of an app's frame, clear of the home indicator once, and the keyboard's last stops", async ({
    page,
    browserName,
}) => {
    await writePage(page, {
        width: 390,
        height: 700,
        css: SAFE_CSS,
        title: 'Round 3',
        body: `<div class="dk-app">
<header class="dk-app-bar"><h1 class="dk-app-title">Round 3</h1></header>
<main class="dk-app-body" tabindex="0">${lines(40)}</main>
<section class="dk-app-dock" aria-label="Actions"><button type="button" class="dk-button dk-button-accent dk-button-tall">Save the round</button></section>
${tabBar(PLACES.slice(0, 3), 'dk-app-tabs ')}
</div>`,
    });
    const drawn = await box(bar(page), 'the bar');
    expect(bottom(drawn)).toBe(700);
    expect(drawn.width).toBe(390);
    expect(drawn.y).toBe(bottom(await box(page.locator('.dk-app-dock'), 'the dock')));
    // The bar, the frame's last part, pads past the edge once, so its links end clear of it.
    expect(bottom(await box(links(page).first(), 'a link'))).toBe(700 - SAFE_BOTTOM);

    const tab = tabKey(browserName);
    const reached: string[] = [];
    for (let stop = 0; stop < 5; stop += 1) {
        await page.keyboard.press(tab);
        reached.push(
            await page.evaluate(() => {
                const at = document.activeElement;
                return at?.tagName === 'MAIN' ? 'the body' : (at?.textContent.trim() ?? 'nothing');
            })
        );
    }
    expect(reached).toEqual(['the body', 'Save the round', 'Play', 'History', 'Players']);
});

test("draws a link's focus ring inside the bar, where the screen's edge would cut it", async ({
    page,
}) => {
    await open(page);
    const link = links(page).first();
    await link.focus();
    const ring = await style(link, 'outline-offset', 'outline-width');
    expect(parseFloat(ring['outline-offset'] ?? '')).toBe(-parseFloat(ring['outline-width'] ?? ''));
});

test(
    'does not print, and leaves a page as long and as wide as what it holds',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await open(page, { width: 1280, count: 1 });
        await page.emulateMedia({ media: 'print' });
        await expect(bar(page)).toBeHidden();
        const held = await box(page.locator('body'), 'the page');
        expect(held.width).toBe(1280);
        expect(held.height).toBeLessThan(700);
        expect((await style(page.locator('body'), 'display'))['display']).toBe('block');
    }
);

for (const theme of ['light', 'dark'] as const) {
    test(
        `has no audit findings in the ${theme} theme`,
        { tag: ['@no-webkit', '@no-firefox'] },
        async ({ page }) => {
            await open(page, { theme, places: PLACES });
            await expectNoFindings(page);
        }
    );
}

test("pads the content of the site's page that ends in a tab bar by the kit's class, as a frame's body", async ({
    page,
}) => {
    const state = APP.find((control) => control.name === 'Tab bar')?.states.find(
        (each) => each.attribute === 'class="dk-tabbar-page"'
    );
    if (state === undefined) throw new Error('no page that ends in a tab bar');
    for (const width of [390, 1280]) {
        await writePage(page, {
            width,
            height: 700,
            title: 'Games',
            body: renderToStaticMarkup(state.draw(kit, asWritten)),
        });
        const main = page.locator('.dk-tabbar-page > main');
        const step = await lengthOf(page, 'var(--dk-space-4)');
        const side = await lengthOf(page, 'var(--dk-app-side)');
        const padding = await style(
            main,
            'padding-top',
            'padding-bottom',
            'padding-left',
            'padding-right'
        );
        for (const [edge, length] of [
            ['padding-top', step],
            ['padding-bottom', step],
            ['padding-left', side],
            ['padding-right', side],
        ] as const)
            expect(Number.parseFloat(padding[edge] ?? ''), edge).toBeCloseTo(length, 2);
        // Longer than the screen, the page scrolls whole, so a sticky heading in the content
        // sticks to the screen, and the content is no scroll container of its own.
        await main.evaluate((element, more) => {
            element.insertAdjacentHTML('afterbegin', '<h2 id="pinned">Today</h2>');
            element.insertAdjacentHTML('beforeend', more);
        }, lines(40));
        await page.addStyleTag({ content: '#pinned { position: sticky; top: 0; }' });
        expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(
            700
        );
        await page.evaluate(() => {
            window.scrollTo(0, 400);
        });
        expect((await box(page.locator('#pinned'))).y).toBeCloseTo(0, 0);
        expect(await sideways(page)).toBe(0);
        await main.evaluate((element) => {
            element.insertAdjacentHTML('beforeend', '<div style="width: 200vw">Wide</div>');
            element.scrollTo(50, 50);
        });
        expect(await main.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([
            0, 0,
        ]);
    }
});
