import { expect, type Locator, type Page, test } from '@playwright/test';

import { forceColors, lengthOf, ringByKeyboard, sideways, tabKey, writePage } from './page.js';
import { SPACED } from './spacing.js';
import { doubled } from './text-size.js';

/*
 * A link hidden until it takes focus: out of sight and taking no room while hidden, still in the
 * accessibility tree, and once focused, by the keyboard or a script, shown where it stands on a
 * line of its own, with the kit's ring, at a field's height, at a thumb's target on a phone and in
 * an app, clear of its neighbors and inside the column at a narrow width and a large text size. And
 * a skip link, shown where the strip's links start in either direction.
 */

const LINK = '<a class="dk-hidden-until-focus" href="#contents">Back to contents</a>';
const LONG =
    '<a class="dk-hidden-until-focus" href="#contents">Back to the list of every section on this page</a>';

/** A page with a button in the paragraph before the link and a paragraph after it. */
const body = (dir: 'ltr' | 'rtl', link = LINK) =>
    `<main class="dk-page" dir="${dir}"><h1>Players</h1>` +
    '<p id="before">Ana and Ben keep the score. <button type="button" id="start">Start</button></p>' +
    `${link}<p id="after">The next round starts here.</p></main>`;

const rect = (locator: Locator) =>
    locator.evaluate((element) => {
        const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
        return { left, right, top, bottom, width, height };
    });

/** How far the kit's ring reaches past the element's box. */
const ringOf = (locator: Locator) =>
    locator.evaluate((element) => {
        const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(element);
        return {
            outlineStyle,
            reach: Number.parseFloat(outlineWidth) + Number.parseFloat(outlineOffset),
        };
    });

/** Out of sight, as hidden words are: no width and a pixel of height at most. */
const outOfSight = async (link: Locator) => {
    const box = await rect(link);
    expect(box.width, 'hidden width').toBe(0);
    expect(box.height, 'hidden height').toBeLessThanOrEqual(1);
};

test('keeps a link hidden until focused out of sight, taking no room, and in the accessibility tree', async ({
    page,
}) => {
    await writePage(page, { title: 'Players', body: body('ltr') });
    const link = page.getByRole('link', { name: 'Back to contents' });
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAccessibleName('Back to contents');
    await outOfSight(link);
    const withLink = (await rect(page.locator('#after'))).top;
    await link.evaluate((element) => {
        element.remove();
    });
    expect((await rect(page.locator('#after'))).top, 'what follows, with the link gone').toBe(
        withLink
    );
});

for (const dir of ['ltr', 'rtl'] as const)
    test(`shows a link hidden until focused where it stands, on a line of its own with the ring, ${dir}`, async ({
        page,
        browserName,
    }) => {
        await writePage(page, { title: 'Players', body: body(dir) });
        const link = page.getByRole('link', { name: 'Back to contents' });
        await outOfSight(link);
        await page.locator('#start').focus();
        await page.keyboard.press(tabKey(browserName));
        await expect(link).toBeFocused();
        const [shown, before, after, ring] = await Promise.all([
            rect(link),
            rect(page.locator('#before')),
            rect(page.locator('#after')),
            ringOf(link),
        ]);
        expect(ring.outlineStyle, 'the ring').toBe('solid');
        // A line of its own, below the paragraph before it and above the one after, ring included.
        expect(shown.top - ring.reach).toBeGreaterThanOrEqual(before.bottom - 0.5);
        expect(shown.bottom + ring.reach).toBeLessThanOrEqual(after.top + 0.5);
        expect(await link.evaluate((element) => getComputedStyle(element).position)).toBe('static');
        // Scrolled to at an edge of the view, it keeps its ring in sight.
        const margins = await link.evaluate((element) => {
            const style = getComputedStyle(element);
            return [style.scrollMarginBlockStart, style.scrollMarginBlockEnd].map(
                Number.parseFloat
            );
        });
        expect(margins, 'the room kept when scrolled to').toEqual([ring.reach, ring.reach]);
    });

test('shows a link hidden until focused on focus from a script', async ({ page }) => {
    await writePage(page, { title: 'Players', body: body('ltr') });
    const link = page.getByRole('link', { name: 'Back to contents' });
    await outOfSight(link);
    await link.evaluate((element) => {
        element.focus();
    });
    await expect(link).toBeFocused();
    const shown = await rect(link);
    expect(shown.width).toBeGreaterThan(24);
    expect(shown.height).toBeGreaterThanOrEqual(24);
});

for (const dir of ['ltr', 'rtl'] as const)
    test(`keeps a shown link hidden until focused clear of its neighbors and inside the column at 320 wide, twice the text size and wider text spacing, ${dir}`, async ({
        page,
        browserName,
    }) => {
        await writePage(page, { width: 320, title: 'Players', body: body(dir, LONG), css: SPACED });
        await doubled(page, browserName);
        const link = page.locator('.dk-hidden-until-focus');
        await outOfSight(link);
        await ringByKeyboard(link, browserName);
        const [shown, before, after] = await Promise.all([
            rect(link),
            rect(page.locator('#before')),
            rect(page.locator('#after')),
        ]);
        expect(shown.top).toBeGreaterThanOrEqual(before.bottom - 0.5);
        expect(shown.bottom).toBeLessThanOrEqual(after.top + 0.5);
        expect(shown.left).toBeGreaterThanOrEqual(0);
        expect(shown.right).toBeLessThanOrEqual(320);
        expect(await sideways(page), 'the page scrolled sideways').toBe(0);
        // It wraps rather than running past the column.
        const line = await link.evaluate((element) =>
            Number.parseFloat(getComputedStyle(element).lineHeight)
        );
        expect(shown.height, 'more than one line').toBeGreaterThan(1.9 * line);
    });

/** A link whose words are one word longer than the column at 320 wide and twice the text size. */
const WORD =
    '<a class="dk-hidden-until-focus" href="#contents">Backtotheroundbyroundscoreboard</a>';

for (const dir of ['ltr', 'rtl'] as const)
    test(`breaks a word too long for the column in a shown link hidden until focused at 320 wide and twice the text size, ${dir}`, async ({
        page,
        browserName,
    }) => {
        await writePage(page, { width: 320, title: 'Players', body: body(dir, WORD) });
        await doubled(page, browserName);
        const link = page.locator('.dk-hidden-until-focus');
        await outOfSight(link);
        await ringByKeyboard(link, browserName);
        const [column, shown, words] = await Promise.all([
            rect(page.locator('#before')),
            rect(link),
            link.evaluate((element) => {
                const range = document.createRange();
                range.selectNodeContents(element);
                const { left, right } = range.getBoundingClientRect();
                return { left, right };
            }),
        ]);
        for (const [what, box] of [
            ['the link', shown],
            ['its words', words],
        ] as const) {
            expect(box.left, `${what} start inside the column`).toBeGreaterThanOrEqual(
                column.left - 0.5
            );
            expect(box.right, `${what} end inside the column`).toBeLessThanOrEqual(
                column.right + 0.5
            );
        }
        expect(await sideways(page), 'the page scrolled sideways').toBe(0);
    });

test('draws the ring on a shown link hidden until focused when a script focuses it after a click', async ({
    page,
}) => {
    await writePage(page, { title: 'Players', body: body('ltr') });
    const link = page.getByRole('link', { name: 'Back to contents' });
    // A press by the pointer, after which a browser draws no ring on focus a script moves.
    await page.locator('#start').click();
    await link.evaluate((element) => {
        element.focus();
    });
    await expect(link).toBeFocused();
    const ring = await ringOf(link);
    expect(ring.outlineStyle, 'the ring').toBe('solid');
    expect(ring.reach, "the ring's reach").toBeGreaterThan(0);
});

test("draws a shown link hidden until focused at a field's height, and at a thumb's target on a phone and in an app", async ({
    page,
}) => {
    for (const [width, around, least] of [
        [1280, '', 24],
        [390, '', 44],
        [1280, ' class="dk-app"', 44],
    ] as const) {
        await writePage(page, {
            width,
            title: 'Players',
            body: `<div${around}>${body('ltr')}</div>`,
        });
        const link = page.locator('.dk-hidden-until-focus');
        await outOfSight(link);
        await link.focus();
        const shown = await rect(link);
        const where = `${String(width)} wide${around}`;
        expect(shown.width, where).toBeGreaterThanOrEqual(24);
        expect(shown.height, where).toBeGreaterThanOrEqual(least);
    }
});

test('draws a shown link hidden until focused in the link color with its ring in forced colors', async ({
    page,
    browserName,
}) => {
    await writePage(page, {
        title: 'Players',
        body: `${body('ltr')}<a id="probe" href="#x">Probe</a>`,
    });
    await forceColors(page);
    const link = page.locator('.dk-hidden-until-focus');
    await outOfSight(link);
    await ringByKeyboard(link, browserName);
    const [own, probe] = await Promise.all([
        link.evaluate((element) => getComputedStyle(element).color),
        page.locator('#probe').evaluate((element) => getComputedStyle(element).color),
    ]);
    expect(own, 'the link color').toBe(probe);
    expect((await ringOf(link)).outlineStyle, 'the ring').toBe('solid');
});

/*
 * The one wrapper the reference allows around the link: a paragraph of a page's own holding only
 * the link, last in a section written straight in a content page or an explainer, with another
 * section after it, or the footer after the page. While the link is hidden the paragraph is in
 * sight with no height, so its step folds into the room above the next section or the footer, and
 * nothing moves.
 */
const WRAPPED = `<p>${LINK}</p>`;
const FOOTER = '<footer class="dk-footer" id="footer"><p>Built at commit abc1234.</p></footer>';
const NEXT = '<section id="next"><h2 id="next-heading">Scores</h2><p>Ben</p></section>';
const ending = (block: string) =>
    '<section><h2>Rounds</h2><p id="before">Ana and Ben keep the score. ' +
    `<button type="button">Start</button></p>${block}</section>`;

/** Each place, with what follows the section there: what moves once the link shows, and its top. */
const LAST_IN: Readonly<
    Record<
        string,
        { readonly draw: (block: string) => string; readonly after: string; readonly top: string }
    >
> = {
    "a content page's section": {
        draw: (block) => `<main class="dk-page" id="held">${ending(block)}${NEXT}</main>${FOOTER}`,
        after: '#next',
        top: '#next-heading',
    },
    "an explainer's section": {
        draw: (block) =>
            `<main class="dk-explainer" id="held">${ending(block)}${NEXT}</main>${FOOTER}`,
        after: '#next',
        top: '#next-heading',
    },
    "a content page's last section": {
        draw: (block) => `<main class="dk-page" id="held">${NEXT}${ending(block)}</main>${FOOTER}`,
        after: '#footer',
        top: '#footer',
    },
    "an explainer's last section": {
        draw: (block) =>
            `<main class="dk-explainer" id="held">${NEXT}${ending(block)}</main>${FOOTER}`,
        after: '#footer',
        top: '#footer',
    },
};

/**
 * Where the next section and the footer start, the height of what holds the sections, and the
 * height of the whole page, which takes a margin passing out of what holds them.
 */
const around = (page: Page) =>
    page.evaluate(() => {
        const top = (selector: string) =>
            document.querySelector(selector)?.getBoundingClientRect().top;
        return {
            next: top('#next'),
            footer: top('#footer'),
            held: document.querySelector('#held')?.getBoundingClientRect().height,
            page: document.documentElement.scrollHeight,
        };
    });

for (const [place, { draw }] of Object.entries(LAST_IN))
    test(`moves nothing with a link hidden until focused alone in a paragraph last in ${place}, at 390 and 1280 wide`, async ({
        page,
    }) => {
        for (const width of [390, 1280]) {
            // A view shorter than the page, so the page's own height shows in its scroll height.
            await writePage(page, { width, height: 100, title: 'Rounds', body: draw('') });
            const without = await around(page);
            await writePage(page, { width, height: 100, title: 'Rounds', body: draw(WRAPPED) });
            const link = page.locator('#held p > .dk-hidden-until-focus');
            await outOfSight(link);
            expect(await around(page), `${String(width)} wide`).toEqual(without);
        }
    });

for (const [place, { draw, after, top }] of Object.entries(LAST_IN))
    test(`shows a focused link hidden until focused in its paragraph last in ${place} on a line of its own, moving what follows down by its line and a step`, async ({
        page,
        browserName,
    }) => {
        for (const width of [390, 1280]) {
            const where = `${String(width)} wide`;
            await writePage(page, { width, title: 'Rounds', body: draw(WRAPPED) });
            const link = page.locator('#held p > .dk-hidden-until-focus');
            const block = page.locator('#held p:has(> .dk-hidden-until-focus)');
            await outOfSight(link);
            const hidden = await rect(page.locator(after));
            await ringByKeyboard(link, browserName);
            const [shown, held, before, moved, edge, ring, step] = await Promise.all([
                rect(link),
                rect(block),
                rect(page.locator('#before')),
                rect(page.locator(after)),
                rect(page.locator(top)),
                ringOf(link),
                lengthOf(page, 'var(--dk-space-4)'),
            ]);
            expect(ring.outlineStyle, `${where}, the ring`).toBe('solid');
            // In its paragraph, below the paragraph before it, with its ring clear of what follows.
            expect(shown.top, where).toBeGreaterThanOrEqual(held.top - 0.5);
            expect(shown.bottom, where).toBeLessThanOrEqual(held.bottom + 0.5);
            expect(shown.top - ring.reach, where).toBeGreaterThanOrEqual(before.bottom - 0.5);
            expect(shown.bottom + ring.reach, `${where}, the ring`).toBeLessThanOrEqual(
                edge.top + 0.5
            );
            expect(moved.top - hidden.top, `${where}, the move of what follows`).toBeCloseTo(
                held.height + step,
                1
            );
        }
    });

/*
 * The case the reference names: a section that is a container of its own sets up its own formatting
 * context, so margins do not collapse through its end and the paragraph's step stands there while
 * the link is hidden. Drawn beside a section that is not a container, on the same page, so the
 * comparison holds whatever the page's own steps are. Margins collapse by the same standard rule in
 * every engine, so it runs in Chromium alone.
 */
test(
    'keeps the step of a paragraph holding a hidden link last in a section that is a container, so the next section starts that step lower',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        const pair = (name: string, block: string) =>
            `<section class="${name}"><h2>Rounds</h2><p id="before-${name}">Ana and Ben keep the ` +
            `score.</p>${block}</section><section id="next-${name}"><h2>Scores</h2><p>Ben</p></section>`;
        const gaps = async (block: string) => {
            await writePage(page, {
                title: 'Rounds',
                css: '.container { container-type: inline-size; }',
                body: `<main class="dk-page">${pair('plain', block)}${pair('container', block)}</main>`,
            });
            return page.evaluate(() => {
                const edge = (selector: string) => {
                    const element = document.querySelector(selector);
                    if (!element) throw new Error(`expected ${selector} on the page`);
                    return element.getBoundingClientRect();
                };
                const gap = (name: string) =>
                    edge(`#next-${name}`).top - edge(`#before-${name}`).bottom;
                return { plain: gap('plain'), container: gap('container') };
            });
        };
        const bare = await gaps('');
        expect(bare.container, 'with no paragraph, the same room after each section').toBeCloseTo(
            bare.plain,
            1
        );
        const wrapped = await gaps(WRAPPED);
        for (const name of ['plain', 'container']) {
            await outOfSight(page.locator(`.${name} .dk-hidden-until-focus`));
        }
        expect(wrapped.plain, 'the step folds after a section that is not a container').toBeCloseTo(
            bare.plain,
            1
        );
        expect(wrapped.container - wrapped.plain, 'the step after the container').toBeCloseTo(
            await lengthOf(page, 'var(--dk-space-4)'),
            1
        );
    }
);

/** What a phone on its side keeps at each side, more at one than the other. */
const SAFE = { left: 20, right: 50 };

for (const dir of ['ltr', 'rtl'] as const)
    test(`shows the skip link where the strip's links start, clear of the safe area at that side, ${dir}`, async ({
        page,
        browserName,
    }) => {
        await writePage(page, {
            width: 700,
            title: 'Players',
            css: `:root { --dk-safe-left: ${String(SAFE.left)}px; --dk-safe-right: ${String(SAFE.right)}px; }`,
            body:
                '<a class="dk-skip" href="#main-content">Skip to content</a>' +
                '<div class="dk-strip"><nav class="dk-strip-links" aria-label="Portfolio"><a href="#home">Home</a> <a href="#about">About</a></nav></div>' +
                '<main class="dk-page" id="main-content" tabindex="-1"><h1>Players</h1></main>',
        });
        await page.evaluate((way) => {
            document.documentElement.dir = way;
        }, dir);
        const skip = page.locator('.dk-skip');
        await page.keyboard.press(tabKey(browserName));
        await expect(skip).toBeFocused();
        const [shown, first] = await Promise.all([
            rect(skip),
            rect(page.locator('.dk-strip-links a').first()),
        ]);
        if (dir === 'ltr') {
            expect(shown.left, "the links' start").toBeCloseTo(first.left, 0);
            expect(shown.left, 'the safe area').toBeGreaterThanOrEqual(SAFE.left);
        } else {
            expect(shown.right, "the links' start").toBeCloseTo(first.right, 0);
            expect(shown.right, 'the safe area').toBeLessThanOrEqual(700 - SAFE.right);
        }
        expect(shown.width, 'as wide as its words, not the row').toBeLessThan(350);
    });
