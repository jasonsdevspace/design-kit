import { expect, type Page, test } from '@playwright/test';

import { textSize } from '../../design-kit/e2e/text-size.js';

/*
 * The page chrome page: the strip, the site header, the footer and the short page drawn as
 * pictures, the skip link shown with its target, and design-kit's own chrome live around them.
 */

test.describe('the page chrome page', () => {
    test('draws its strip pictures without the width a theme switch takes', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/page-chrome/');
        // Each pictured section as wide as what it holds, as a demo that names no width draws it,
        // but the room, which the next test holds to the width of the kit's theme switch.
        const fits = await page
            .locator('.site-copy .dk-strip-tools:not(:has(> .dk-strip-room))')
            .evaluateAll((sections) =>
                sections.map((section) => {
                    const gap = parseFloat(getComputedStyle(section).columnGap) || 0;
                    // Only what the browser lays out, since a switch carries a line for a visitor
                    // without script that a browser with script keeps out of the flow, each by its
                    // margin box, since a switch gives back the room it keeps for its ring.
                    const children = [...section.children]
                        .filter((child) => child.getClientRects().length > 0)
                        .map((child) => {
                            const style = getComputedStyle(child);
                            return (
                                child.getBoundingClientRect().width +
                                parseFloat(style.marginLeft) +
                                parseFloat(style.marginRight)
                            );
                        });
                    const content =
                        children.reduce((sum, width) => sum + width, 0) +
                        gap * Math.max(0, children.length - 1);
                    return Math.round(section.getBoundingClientRect().width - content);
                })
            );
        expect(fits.length).toBeGreaterThan(0);
        expect(fits.filter((extra) => extra !== 0)).toEqual([]);
    });

    test('draws a strip picture as wide as the page on a phone, its links on one row', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/page-chrome/');
        // Each picture of a strip at the width of the page, so it lays out as a demo's strip does
        // in any font.
        const off = await page
            .locator('.dk-strip')
            .evaluateAll((all) =>
                all.map((strip) =>
                    Math.round(
                        strip.getBoundingClientRect().width - document.documentElement.clientWidth
                    )
                )
            );
        expect(off.length).toBeGreaterThan(1);
        expect(off.filter((by) => by !== 0)).toEqual([]);
        const rows = await page
            .locator('.dk-strip-links')
            .evaluateAll((all) =>
                all.map(
                    (links) =>
                        new Set([...links.querySelectorAll('a')].map((link) => link.offsetTop)).size
                )
            );
        // Each picture of a strip, in both themes.
        expect(rows.length).toBeGreaterThan(1);
        expect(rows.filter((count) => count !== 1)).toEqual([]);
    });

    /** A state's card on the page chrome page, by the state's name. */
    const stateCard = (page: Page, name: string) =>
        page.locator('.site-state').filter({
            has: page.getByRole('heading', { level: 3, name, exact: true }),
        });

    test("pictures the strip keeping room with its room outlined, as wide as the kit's theme switch", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/page-chrome/');
        const card = stateCard(page, 'The strip keeping room for switches that load later');
        const pictured = await card.locator('.site-copy .dk-strip-tools').evaluateAll((sections) =>
            sections.map((section) => {
                const style = getComputedStyle(section);
                // The control edge's color as the copy's own theme resolves it.
                const probe = document.createElement('span');
                probe.style.color = 'var(--dk-control)';
                section.append(probe);
                const control = getComputedStyle(probe).color;
                probe.remove();
                return {
                    width: Math.round(
                        section.getBoundingClientRect().width / parseFloat(style.fontSize)
                    ),
                    outline: style.outlineStyle,
                    edge: style.outlineColor === control,
                };
            })
        );
        expect(pictured).toEqual([
            { width: 21, outline: 'dashed', edge: true },
            { width: 21, outline: 'dashed', edge: true },
        ]);
    });

    test("pictures the strip's switches as the kit's theme switch in a section named Settings, each copy choosing System as its markup does", async ({
        page,
    }) => {
        for (const scheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme: scheme });
            await page.goto('/page-chrome/');
            const card = stateCard(page, 'The strip with a demo’s switches');
            const sections = card.locator('.site-copy .dk-strip-tools');
            await expect(sections).toHaveCount(2);
            await expect(card.locator('.site-copy .dk-button')).toHaveCount(0);
            for (const section of await sections.all()) {
                await expect(section).toHaveAttribute('aria-label', 'Settings');
                await expect(section.locator('.dk-theme-switch')).toBeVisible();
            }
            const copies = card.locator('.site-copy');
            await expect(copies).toHaveCount(2);
            for (const copy of await copies.all()) {
                await expect(copy.locator('input:checked')).toHaveAttribute('value', 'system');
            }
        }
    });

    test("names System on each pictured switch's button, as the switch on a narrow screen shows it", async ({
        page,
    }) => {
        // The button shows below 20rem, so on a phone at twice the text size, and names the choice
        // at any size.
        await page.emulateMedia({ colorScheme: 'dark' });
        for (const scale of [1, 2]) {
            await page.setViewportSize({ width: 320, height: 900 });
            await textSize(page, scale);
            await page.goto('/page-chrome/');
            const card = stateCard(page, 'The strip with a demo’s switches');
            const at = `at text ${String(scale)}`;
            await expect(card.locator('.site-copy .dk-theme-switch-button'), at).toHaveText([
                'System',
                'System',
            ]);
            if (scale === 2)
                await expect(
                    card.locator('.site-copy .dk-theme-switch-button').first(),
                    at
                ).toBeVisible();
        }
    });

    test("draws each pictured switch's button as wide as the live one, on a phone at twice the text size", async ({
        page,
    }) => {
        // Where the strip collapses its switch to the button. The header's live switch holds every
        // choice's word in its button, as the kit's attach writes them, and a picture's holds
        // System alone, the widest.
        await page.setViewportSize({ width: 320, height: 900 });
        await textSize(page, 2);
        await page.goto('/page-chrome/');
        const live = await page
            .locator(
                'body > .dk-site-header > .dk-site-header-tools > .dk-theme-switch .dk-theme-switch-button'
            )
            .evaluate((button) => button.getBoundingClientRect().width);
        expect(live).toBeGreaterThan(0);
        const pictured = await stateCard(page, 'The strip with a demo’s switches')
            .locator('.site-copy .dk-theme-switch-button')
            .evaluateAll((buttons) =>
                buttons.map((button) => button.getBoundingClientRect().width)
            );
        expect(pictured).toHaveLength(2);
        for (const width of pictured) expect(Math.abs(width - live)).toBeLessThan(1);
    });

    test("pictures a site's header between the strip and the footer, its current page marked, on a wide screen and on a phone", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/page-chrome/');
        const headings = await page.getByRole('main').locator('h2').allTextContents();
        expect(headings.slice(headings.indexOf('Strip'), headings.indexOf('Footer') + 1)).toEqual([
            'Strip',
            'Site header',
            'Footer',
        ]);
        const section = page.locator('section').filter({
            has: page.getByRole('heading', { level: 2, name: 'Site header', exact: true }),
        });
        await expect(section.locator('.site-state')).toHaveCount(2);
        // Each copy a picture, its current page marked, and its pages on the brand's row on a
        // wide screen and on a row of their own under it on a phone.
        const rows = await section.locator('.site-state').evaluateAll((states) =>
            states.map((state) =>
                [...state.querySelectorAll('.site-copy')].map((copy) => {
                    const brand = copy.querySelector('.dk-site-brand')?.getBoundingClientRect();
                    const first = copy.querySelector('.dk-pill')?.getBoundingClientRect();
                    return {
                        pictured: copy.matches('.dk-picture[inert]'),
                        current: copy.querySelectorAll('.dk-pill[aria-current="page"]').length,
                        shared:
                            brand !== undefined && first !== undefined && first.top < brand.bottom,
                    };
                })
            )
        );
        const copy = (shared: boolean) => ({ pictured: true, current: 1, shared });
        expect(rows).toEqual([
            [copy(true), copy(true)],
            [copy(false), copy(false)],
        ]);
    });

    test("pictures the footer with a line of the demo's own after its notice", async ({ page }) => {
        await page.goto('/page-chrome/');
        await expect(
            page.locator('.site-state-pictured .site-copy .dk-footer > p.dk-footer-aside')
        ).toHaveText(['Built at commit abc1234.', 'Built at commit abc1234.']);
    });

    test('pictures a short page with its strip, header, main and footer in the footer page column, as tall as what it holds, its main a div', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/page-chrome/');
        // The picture's main is drawn as a div, so the page keeps its one main.
        await expect(page.locator('main')).toHaveCount(1);
        const card = stateCard(page, 'A short page with its footer at the foot of the screen');
        await expect(card.locator('.site-state-says')).toContainText('Then comes the footer.');
        const copies = await card.locator('.site-copy').evaluateAll((all) =>
            all.map((copy) => {
                const column = copy.querySelector(':scope > .dk-footer-page');
                return {
                    pictured: copy.matches('.dk-picture[inert]'),
                    parts: [...(column?.children ?? [])].map(
                        (part) => `${part.localName}.${part.classList[0] ?? ''}`
                    ),
                    // In a picture the column is as tall as what it holds, not the screen.
                    shorter: (column?.getBoundingClientRect().height ?? Infinity) < innerHeight,
                };
            })
        );
        const copy = {
            pictured: true,
            parts: ['div.dk-strip', 'header.dk-site-header', 'div.dk-page', 'footer.dk-footer'],
            shorter: true,
        };
        expect(copies).toEqual([copy, copy]);
    });

    test('shows the skip link with its target, in markup and in React, and says what the target takes', async ({
        page,
    }) => {
        await page.goto('/page-chrome/');
        const section = page.locator('section').filter({
            has: page.getByRole('heading', { level: 2, name: 'Skip link', exact: true }),
        });
        // Safari reaches a link by Tab only with Option held, unless its reader changed that.
        await expect(section).toContainText('press Tab, or Option Tab in Safari, to see it');
        const blocks = section.locator('.site-code pre');
        await expect(blocks).toHaveCount(2);
        await expect(blocks.first()).toContainText('<a class="dk-skip" href="#main-content">');
        await expect(blocks.first()).toContainText('<main id="main-content" tabindex="-1">');
        await expect(blocks.last()).toContainText('<SkipLink />');
        await expect(blocks.last()).toContainText('<main id="main-content" tabIndex={-1}>');
        const words = section.locator('p').filter({ hasText: 'tabindex="-1"' });
        await expect(words).toHaveCount(1);
        await expect(words.locator('code', { hasText: /^target$/ })).toHaveCount(1);
    });

    test("draws the kit's chrome live around the page, and each state only as a picture", async ({
        page,
    }) => {
        await page.goto('/page-chrome/');
        // The page's own skip link, site header and footer are the live ones.
        await page.keyboard.press('Tab');
        await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
        await expect(page.locator('body > .dk-site-header, body > .dk-footer')).toHaveCount(2);
        const copies = page.locator('.site-copy');
        expect(await copies.count()).toBeGreaterThan(0);
        expect(
            await copies.evaluateAll((all) =>
                all
                    .filter((copy) => !copy.hasAttribute('inert'))
                    .map((copy) => copy.textContent.slice(0, 60))
            )
        ).toEqual([]);
    });
});
