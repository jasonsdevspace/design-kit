import { expect, test } from '@playwright/test';

import { expectNoFindings } from '../../design-kit/e2e/audit.js';
import { forceColors } from '../../design-kit/e2e/reflow.js';
import { textSize } from '../../design-kit/e2e/text-size.js';
import { ROUTES } from '../src/routes.js';
import { closeBesideTitle } from './drawn.js';
import { TOGETHER } from './pages.js';

/*
 * The page that stacks the newer pieces together: its masthead, tabs and tiles live, and each
 * ground apart from the one it sits on.
 */

test.describe('the pieces together', () => {
    test('says its tabs and tiles lead to pages of the site before they show', async ({ page }) => {
        await page.goto(TOGETHER);
        const said = await page.locator('main > h1 ~ :is(.dk-lead, p)').evaluateAll((all) =>
            all
                .filter(
                    (words) =>
                        words.compareDocumentPosition(
                            document.querySelector('.site-masthead') ?? words
                        ) & Node.DOCUMENT_POSITION_FOLLOWING
                )
                .map((words) => words.textContent)
                .join(' ')
        );
        expect(said).toMatch(/\btabs\b/);
        expect(said).toMatch(/\btiles\b/);
        expect(said).toMatch(/(leads to|opens) a page of this site/);
    });

    test('holds a masthead with tabs on its rule, a raised panel of tiles, tiles in columns with drawings, an icon and a quiet Close, all live', async ({
        page,
    }) => {
        await page.goto(TOGETHER);
        const stack = page.locator('.site-together');
        await expect(stack.locator('[inert], .dk-picture')).toHaveCount(0);
        const tabs = stack.getByRole('navigation', { name: 'Pieces' }).getByRole('link');
        await expect(tabs).toHaveCount(3);
        await expect(stack.locator('.dk-tabs-on-rule [aria-current="page"]')).toHaveAttribute(
            'href',
            TOGETHER
        );
        await expect(
            stack.locator('.dk-panel-raised').getByRole('heading', { level: 3 })
        ).toBeVisible();
        await expect(stack.locator('.dk-panel-raised .dk-rows-tiles > li > a.dk-row')).toHaveCount(
            3
        );
        await expect(
            stack.locator('.dk-rows-columns > li > a.dk-row > .dk-row-picture')
        ).toHaveCount(ROUTES.filter((route) => 'card' in route).length);
        await expect(stack.locator('.site-masthead button .dk-icon')).toHaveCount(1);
        // The grounds' Close is in the dialog's corner, after its title, and none among answers.
        await expect(stack.locator('dialog > .dk-dialog-title + .dk-close > button')).toHaveCount(
            1
        );
        await expect(stack.locator('dialog .dk-dialog-actions')).toHaveCount(0);
        // The masthead's tabs are the one landmark named Pieces, the section around them a plain
        // one.
        await expect(page.getByRole('region', { name: 'Pieces' })).toHaveCount(0);
        await expect(page.getByRole('navigation', { name: 'Pieces' })).toHaveCount(1);
    });

    test("lays the chosen tab's line on the masthead's rule, and stands every tab on a line where they wrap", async ({
        page,
    }) => {
        for (const [width, scale] of [
            [1280, 1],
            [390, 1],
            [320, 2],
        ] as const) {
            if (scale !== 1) await textSize(page, scale);
            await page.setViewportSize({ width, height: 900 });
            await page.goto(TOGETHER);
            const at = `${String(width)} at text ${String(scale)}`;
            const drawn = await page.locator('.site-masthead').evaluate((masthead) => {
                const tabs = [...masthead.querySelectorAll('.dk-tab')];
                const chosen = masthead.querySelector('[aria-current="page"]');
                if (!chosen || tabs.length === 0) throw new Error('the masthead holds no tabs');
                return {
                    lines: new Set(tabs.map((tab) => Math.round(tab.getBoundingClientRect().top)))
                        .size,
                    rule: masthead.getBoundingClientRect().bottom,
                    chosen: chosen.getBoundingClientRect().bottom,
                    edges: tabs.map((tab) => getComputedStyle(tab).borderBottomWidth),
                };
            });
            expect(
                drawn.edges.filter((edge) => edge === '0px'),
                at
            ).toEqual([]);
            if (drawn.lines === 1)
                expect(Math.abs(drawn.rule - drawn.chosen), at).toBeLessThan(0.5);
            if (width === 320) expect(drawn.lines, at).toBeGreaterThan(1);
        }
    });

    test('opens the grounds on their title, holds them to the target and the audit, and closes them by Close or Escape back on the button', async ({
        page,
    }) => {
        await page.goto(TOGETHER);
        const opener = page.getByRole('button', { name: 'The grounds' });
        const dialog = page.getByRole('dialog', { name: 'The grounds on this page' });
        for (const width of [1280, 390]) {
            await page.setViewportSize({ width, height: 900 });
            await opener.click();
            await expect(dialog).toBeVisible();
            // Focus starts on the title, so a long list opens at its start.
            await expect(
                dialog.getByRole('heading', { name: 'The grounds on this page' })
            ).toBeFocused();
            const close = dialog.getByRole('button', { name: 'Close' });
            // The Close is the target at every width, in the corner beside the title.
            const corner = await dialog.evaluate((element) => {
                const button = element.querySelector('.dk-close button')?.getBoundingClientRect();
                if (!button) throw new Error('no Close');
                return { width: button.width, height: button.height };
            });
            expect(corner.width, String(width)).toBeGreaterThanOrEqual(44);
            expect(corner.height, String(width)).toBeGreaterThanOrEqual(44);
            await closeBesideTitle(dialog, String(width));
            await expectNoFindings(page, { include: 'dialog', at: String(width) });
            if (width === 1280) await close.click();
            else await page.keyboard.press('Escape');
            await expect(dialog).toBeHidden();
            await expect(opener).toBeFocused();
        }
    });

    test('draws each ground apart from the one it sits on, wide and on a phone, in both themes and forced colors', async ({
        page,
    }) => {
        for (const forced of [false, true])
            for (const colorScheme of ['light', 'dark'] as const)
                for (const width of [320, 1280]) {
                    await page.emulateMedia({ colorScheme, forcedColors: 'none' });
                    if (forced) await forceColors(page);
                    await page.setViewportSize({ width, height: 900 });
                    await page.goto(TOGETHER);
                    const at = `${colorScheme}${forced ? ', forced colors' : ''} at ${String(width)}`;
                    // Each piece on a ground: its own ground, the ground under it, and whether its
                    // edge and its shadow are drawn.
                    const pieces = await page.evaluate(() => {
                        const clear = (color: string) =>
                            color === 'transparent' || /rgba\(.*, 0\)$/.test(color);
                        const opaque = (element: Element | null): string => {
                            for (let at = element; at; at = at.parentElement) {
                                const ground = getComputedStyle(at).backgroundColor;
                                if (!clear(ground)) return ground;
                            }
                            return getComputedStyle(document.documentElement).backgroundColor;
                        };
                        return [
                            ['raised panel', '.site-together .dk-panel-raised'],
                            [
                                'tile on the panel',
                                '.site-together .dk-panel-raised .dk-rows-tiles > li > a',
                            ],
                            ['tile on the page', '.site-together .dk-rows-columns > li > a'],
                        ].flatMap(([name, selector]) =>
                            [...document.querySelectorAll(selector ?? '')].map((piece) => {
                                const drawn = getComputedStyle(piece);
                                const under = opaque(piece.parentElement);
                                return {
                                    name,
                                    ground: opaque(piece),
                                    under,
                                    edge:
                                        drawn.borderTopStyle !== 'none' &&
                                        drawn.borderTopWidth !== '0px' &&
                                        !clear(drawn.borderTopColor) &&
                                        drawn.borderTopColor !== under,
                                    shadow: drawn.boxShadow !== 'none',
                                };
                            })
                        );
                    });
                    expect(pieces.length, at).toBeGreaterThan(0);
                    const astray = pieces.filter(({ name, ground, under, edge, shadow }) => {
                        // Forced colors paint every ground the system's, so an edge sets each apart.
                        if (forced) return !edge;
                        // A raised panel in light stands on the page's own ground, lifted by its edge
                        // and its shadow, and a tile always steps its ground off what holds it.
                        if (name === 'raised panel') return ground === under && !(edge && shadow);
                        return ground === under;
                    });
                    expect(
                        astray.map(
                            ({ name, ground, under }) => `${name ?? ''}: ${ground} on ${under}`
                        ),
                        at
                    ).toEqual([]);
                }
    });
});
