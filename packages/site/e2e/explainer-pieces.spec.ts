import { expect, test } from '@playwright/test';

import { ABOUT, BASE } from '../src/routes.js';

/*
 * The explainer pieces page: each piece live inside an explainer, and the explainer's layout drawn
 * as a picture.
 */

test.describe('the explainer pieces page', () => {
    test("draws each piece live, and the explainer's layout as a picture", async ({ page }) => {
        await page.goto('/explainer-pieces/');
        const live = page.locator('.site-copy:not([inert])');
        await expect(live.locator('.dk-steps')).toHaveCount(1);
        await expect(live.locator('.dk-panel')).toHaveCount(1);
        await expect(
            live.getByRole('table', { name: 'Orders a second under each strategy' })
        ).toBeVisible();
        await expect(
            live.getByRole('region', { name: 'The statement that holds the stock' })
        ).toBeVisible();
        // The layout, with its title, is pictured alone, so the page keeps its one live h1.
        await expect(live.locator('h1')).toHaveCount(0);
        await expect(page.locator('.site-copy[inert] .dk-explainer:has(> h1)')).toHaveCount(2);
    });

    test('draws each copy of a piece inside an explainer, its panel title at the body size', async ({
        page,
    }) => {
        await page.goto('/explainer-pieces/');
        for (const piece of ['.dk-steps', '.dk-panel', '.dk-table-scroll', 'pre.dk-code']) {
            await expect(page.locator(`.site-copy ${piece}`), piece).toHaveCount(2);
            await expect(
                page.locator(`.site-copy > .site-explained.dk-explainer > ${piece}`),
                piece
            ).toHaveCount(2);
        }
        // An explainer steps a panel's title down to the size of the panel's own text.
        for (const panel of await page.locator('.site-copy .dk-panel').all()) {
            const size = (selector: string) =>
                panel.locator(selector).evaluate((element) => getComputedStyle(element).fontSize);
            expect(await size('.dk-panel-title')).toBe(await size('p:not(.dk-panel-title)'));
        }
    });

    test("sets each piece at the explainer's inset from its card's edge, and no further", async ({
        page,
    }) => {
        for (const width of [1280, 390]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/explainer-pieces/');
            const insets = await page
                .locator('.site-copy > .site-explained')
                .evaluateAll((frames) =>
                    frames.map((frame) => {
                        const copy = frame.parentElement as HTMLElement;
                        const edge = copy.getBoundingClientRect().left + copy.clientLeft;
                        const piece = frame.firstElementChild?.getBoundingClientRect().left ?? 0;
                        return piece - edge - parseFloat(getComputedStyle(frame).paddingLeft);
                    })
                );
            expect(insets.length, String(width)).toBe(8);
            for (const inset of insets) expect(inset, String(width)).toBeCloseTo(0, 1);
        }
    });

    test("pictures the layout across a full-width card, down to a section's third heading", async ({
        page,
    }) => {
        await page.goto('/explainer-pieces/');
        const layout = page.locator('#the-layout ~ .site-states');
        await expect(layout).toHaveClass(/\bsite-states-wide\b/);
        await expect(layout.locator('.dk-explainer > section > h3')).toHaveCount(2);
    });

    test("reads a step's title and its note apart, here and on How it works", async ({ page }) => {
        await page.goto('/explainer-pieces/');
        expect(
            await page.locator('.site-copy:not([inert]) .dk-steps > li').first().textContent()
        ).toBe('The order names a product. It says how many it wants.');
        await page.goto(ABOUT);
        expect(await page.locator('.dk-steps > li').first().textContent()).toMatch(
            /^The theme script runs first\. Inline /
        );
    });

    test('links to How it works, which names it and links back', async ({ page }) => {
        await page.goto('/explainer-pieces/');
        await expect(
            page.getByRole('main').getByRole('link', { name: 'How design-kit works' })
        ).toHaveAttribute('href', ABOUT);
        await page.goto(ABOUT);
        await expect(
            page.getByRole('main').getByRole('link', { name: 'Explainer pieces' })
        ).toHaveAttribute('href', `${BASE}explainer-pieces/`);
    });
});
