import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { pageNumbers } from '../examples/examples.js';
import { pageWindow } from '../src/controls.js';
import { sideways, writePage } from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { textSize } from './text-size.js';

/*
 * A row of page numbers written from pageWindow as the reference writes it: within three lines on
 * the narrowest phone at twice the text size up to 9,999 pages, a middle page's on one line there at
 * the usual size, on one line on a wide screen, whole
 * under the wider text spacing, each number a link named for its page and reached by Tab in order,
 * each gap passed over by Tab and read once by its own words, never as an ellipsis, and no audit
 * findings in either theme or with two rows on one page.
 */

/** The row for the current page of a total, as the reference's example writes it. */
const row = (current: number, total: number, name = 'Article pages'): string =>
    `<nav class="dk-page-numbers" aria-label="${name}">${pageWindow(current, total)
        .map((shown) =>
            typeof shown === 'number'
                ? `<a class="dk-button" href="/articles/${String(shown)}/" aria-label="Page ${String(shown)}"${shown === current ? ' aria-current="page"' : ''}>${String(shown)}</a>`
                : `<span class="dk-page-gap"><span class="dk-visually-hidden">${shown[0] === shown[1] ? `Page ${String(shown[0])} skipped` : `Pages ${String(shown[0])} to ${String(shown[1])} skipped`}</span></span>`
        )
        .join('')}</nav>`;

/** The current pages a row is drawn at: each end, the second, third and fourth, and the middle. */
const currents = (total: number): number[] => [
    ...new Set(
        [1, 2, 3, 4, Math.ceil(total / 2), total - 3, total - 2, total - 1, total].filter(
            (page) => page >= 1 && page <= total
        )
    ),
];

/** How many lines the row's numbers take, by their tops, and how far it scrolls sideways. */
const linesOf = (page: Page) =>
    page.locator('nav').evaluate((nav) => ({
        lines: new Set(
            [...nav.querySelectorAll('a')].map((link) =>
                Math.round(link.getBoundingClientRect().top)
            )
        ).size,
        overflow: nav.scrollWidth - nav.clientWidth,
    }));

test('keeps a row of page numbers within three lines at 320 wide and twice the text size, up to 9,999 pages', async ({
    page,
}) => {
    // Every number written, as a row of buttons, runs past three lines at seven pages, which is
    // what the window holds back.
    await writePage(page, {
        title: 'Pages',
        width: 320,
        body: `<main class="dk-page"><nav class="dk-actions" aria-label="Article pages">${Array.from(
            { length: 7 },
            (_, index) =>
                `<a class="dk-button" href="/articles/${String(index + 1)}/" aria-label="Page ${String(index + 1)}">${String(index + 1)}</a>`
        ).join('')}</nav></main>`,
    });
    await textSize(page, 2);
    expect((await linesOf(page)).lines).toBeGreaterThan(3);
    for (const total of [7, 999, 9_999])
        for (const current of currents(total)) {
            const where = `${String(current)} of ${String(total)}`;
            await page.locator('main').evaluate(
                (main, markup) => {
                    main.innerHTML = markup;
                },
                row(current, total)
            );
            const { lines, overflow } = await linesOf(page);
            expect.soft(lines, where).toBeLessThanOrEqual(3);
            expect.soft(overflow, where).toBe(0);
            expect.soft(await sideways(page), where).toBe(0);
        }
});

test('keeps a row of page numbers on one line at 1280 wide, and whole under the wider text spacing at 320', async ({
    page,
}) => {
    await writePage(page, {
        title: 'Pages',
        width: 1280,
        body: `<main class="dk-page">${row(50, 9_999)}</main>`,
    });
    expect((await linesOf(page)).lines).toBe(1);
    await writePage(page, {
        title: 'Pages',
        width: 320,
        body: `<main class="dk-page">${row(50, 9_999)}</main>`,
        css: SPACED,
    });
    expect(await cutOff(page, '.dk-page-numbers > *')).toEqual([]);
    expect(await sideways(page)).toBe(0);
});

test("keeps a middle page's numbers on one line at 320 wide, each at its target, closer than other buttons", async ({
    page,
}) => {
    await writePage(page, {
        title: 'Pages',
        width: 320,
        body:
            `<main class="dk-page">${row(7, 72)}<div class="dk-actions">` +
            '<a class="dk-button" href="#one">1</a><a class="dk-button" href="#two">2</a></div></main>',
    });
    expect((await linesOf(page)).lines).toBe(1);
    const drawn = await page.locator('main').evaluate((main) => {
        const target = document.createElement('div');
        target.style.width = 'var(--dk-target)';
        main.append(target);
        const least = target.getBoundingClientRect().width;
        target.remove();
        const [first, second] = [...main.querySelectorAll('.dk-actions > a')].map((link) =>
            link.getBoundingClientRect()
        );
        return {
            least,
            numbers: [...main.querySelectorAll('nav > a')].map((link) => {
                const { width, height } = link.getBoundingClientRect();
                return Math.min(width, height);
            }),
            actions: (second?.left ?? 0) - (first?.right ?? 0),
            step: getComputedStyle(main.querySelector('nav') ?? main).rowGap,
            beside: getComputedStyle(main.querySelector('nav') ?? main).columnGap,
        };
    });
    for (const size of drawn.numbers) expect(size).toBeGreaterThanOrEqual(drawn.least);
    // A row of actions keeps the step that stands between two lines of numbers.
    expect(drawn.actions).toBeCloseTo(Number.parseFloat(drawn.step), 1);
    expect(Number.parseFloat(drawn.beside)).toBeLessThan(drawn.actions);
});

test("names each number for its page, marks the open one and reaches the numbers by Tab in order, never a gap, in the reference's row", async ({
    page,
    browserName,
}) => {
    test.skip(browserName === 'webkit', 'Safari keeps Tab for fields unless Option is held');
    await writePage(page, {
        title: 'Pages',
        body: `<main class="dk-page">${renderToStaticMarkup(pageNumbers)}</main>`,
    });
    const numbers = page.getByRole('navigation', { name: 'Article pages' }).getByRole('link');
    await expect(numbers).toHaveText(['1', '6', '7', '8', '20']);
    for (const shown of [1, 6, 7, 8, 20])
        await expect(
            page.getByRole('link', { name: `Page ${String(shown)}`, exact: true })
        ).toHaveText(String(shown));
    await expect(page.locator('[aria-current="page"]')).toHaveText('7');
    const reached: string[] = [];
    for (let stop = 0; stop < 5; stop += 1) {
        await page.keyboard.press('Tab');
        reached.push(await page.evaluate(() => document.activeElement?.textContent ?? ''));
    }
    expect(reached).toEqual(['1', '6', '7', '8', '20']);
});

test('reads a gap once by its words, never as an ellipsis, for a run of one page and of more', async ({
    page,
}) => {
    await writePage(page, {
        title: 'Pages',
        body: `<main class="dk-page">${row(4, 7, 'Short pages')}${row(7, 20)}</main>`,
    });
    const tree = await page.locator('main').ariaSnapshot();
    expect(tree).not.toContain('…');
    for (const words of [
        'Page 2 skipped',
        'Page 6 skipped',
        'Pages 2 to 5 skipped',
        'Pages 9 to 19 skipped',
    ])
        expect(tree.split(words).length - 1, words).toBe(1);
    // The ellipsis is drawn, as the sheet's content gives it.
    const drawn = await page
        .locator('.dk-page-gap')
        .first()
        .evaluate((gap) => getComputedStyle(gap, '::before').content);
    expect(drawn).toContain('…');
});

for (const theme of ['light', 'dark'] as const)
    test(`has no audit findings in the ${theme} theme, with two rows on one page`, async ({
        page,
    }) => {
        await writePage(page, {
            title: 'Pages',
            theme,
            body: `<main class="dk-page"><h1>Articles</h1>${row(7, 20, 'Article pages, above the list')}<p>The articles.</p>${row(7, 20, 'Article pages, below the list')}</main>`,
        });
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations.map(({ id }) => id)).toEqual([]);
    });
