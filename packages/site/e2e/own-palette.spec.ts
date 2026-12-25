import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { declaredIn, THEMES } from '../../design-kit/examples/palette.js';
import { BASE } from '../src/routes.js';
import { expectGrid, RELEASED } from './contrast.js';
import { OWN_PALETTE } from './pages.js';

/*
 * The own palette page: design-kit drawn in the page's own accent and column, the contrast grids of
 * that palette, and the sheet it loads shown whole.
 */

/** The tokens the own palette page draws with, its own sheet's over the version's. */
const OWN_DECLARED = new Map([
    ...RELEASED,
    ...declaredIn(readFileSync(new URL('../src/own-palette.css', import.meta.url), 'utf8')),
]);

test.describe('the own palette page', () => {
    test("gives each theme a grid of every pairing's figure in the page's own palette", async ({
        page,
    }) => {
        await page.goto(OWN_PALETTE);
        for (const theme of THEMES) {
            await expectGrid(
                page,
                `Contrast of this page’s palette in the ${theme} theme, each ratio to 1, the least to spare first`,
                OWN_DECLARED,
                theme
            );
        }
    });

    test("draws the kit in the page's own accent and column, and the other pages in the kit's", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.emulateMedia({ colorScheme: 'light' });
        // Each color is waited for rather than read once. A style worked out before the sheets
        // apply draws a button in the browser's own gray, and the button's transition then runs
        // from that gray to the accent just after the page loads.
        const accent = page.locator('main .site-copy:not([inert]) .dk-button-accent').first();
        const root = page.locator(':root');
        const start = () =>
            page.locator('main h1').evaluate((h1) => h1.getBoundingClientRect().left);
        await page.goto(OWN_PALETTE);
        await expect(accent).toHaveCSS('background-color', 'rgb(106, 63, 181)');
        await expect(root).toHaveCSS('--dk-column', '64rem');
        const own = await start();
        await page.goto(`${BASE}controls/`);
        await expect(root).toHaveCSS('--dk-column', '72rem');
        await expect(accent).toHaveCSS('background-color', 'rgb(31, 79, 216)');
        expect(own).toBeGreaterThan(await start());
    });

    test('leads to the tokens from its opening, and ends each section with a link back to the contents', async ({
        page,
    }) => {
        await page.goto(OWN_PALETTE);
        const opening = page.locator('main > h1 ~ :is(.dk-lead, p):not(section *)');
        await expect(
            opening.getByRole('link', { name: 'Tokens and theme', exact: true })
        ).toHaveAttribute('href', `${BASE}tokens/`);
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(OWN_PALETTE);
            const sections = page.locator('main > section');
            expect(await sections.count()).toBeGreaterThan(0);
            for (const section of await sections.all()) {
                const name = `${(await section.locator(':scope > h2').textContent()) ?? ''} at ${String(width)}`;
                const last = section.locator(':scope > :last-child');
                await expect(last, name).toHaveClass(/\bdk-contents-back\b/);
                const back = last.getByRole('link', { includeHidden: true });
                await expect(back, name).toHaveText('Back to contents');
                await expect(back, name).toHaveAttribute('href', '#contents');
                if (width < 1024) {
                    await expect(back, name).toBeVisible();
                    expect((await back.boundingBox())?.height ?? 0, name).toBeGreaterThanOrEqual(
                        44
                    );
                }
            }
        }
    });

    test('fits the sheet it loads to its block at 1280, with no sideways scroll', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto(OWN_PALETTE);
        const block = page.locator('.site-sheet pre');
        await expect(block).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        expect(await block.evaluate((pre) => pre.scrollWidth - pre.clientWidth)).toBe(0);
    });

    test('shows the sheet it loads, and lists every property a page sets', async ({ page }) => {
        await page.goto(OWN_PALETTE);
        const sheet = (await page.locator('.site-sheet pre').textContent()) ?? '';
        expect(sheet).toContain('@layer dk, page;');
        expect(sheet).toContain('--dk-column: 64rem;');
        const listed = await page
            .getByRole('table', { name: 'Every property a page sets' })
            .locator('tbody th')
            .allTextContents();
        expect(listed).toContain('--dk-focus');
        expect(listed).toContain('--dk-tile-ground');
    });
});
