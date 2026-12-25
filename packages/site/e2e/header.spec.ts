import { expect, test } from '@playwright/test';

import { forceColors, sideways } from '../../design-kit/e2e/reflow.js';
import { textSize } from '../../design-kit/e2e/text-size.js';
import { BASE, ROUTES } from '../src/routes.js';
import { NAMED } from './pages.js';
import { ownSwitch } from './parts.js';

/*
 * The site's header on every page: its brand link, its pages as tabs or behind the Menu button, the
 * theme switch's list inside the screen, and what shows in forced colors.
 */

test.describe("the site's header", () => {
    test("opens each page with the site's icon and the name, linked to the landing page", async ({
        page,
    }) => {
        for (const { path } of ROUTES) {
            await page.goto(path);
            const brand = page.getByRole('link', { name: 'design-kit', exact: true });
            await expect(brand, path).toHaveAttribute('href', BASE);
            await expect(brand.locator('.site-mark'), path).toHaveAttribute('aria-hidden', 'true');
            await expect(brand.locator('.site-mark'), path).toBeVisible();
            // The mark is the site's icon, drawn rather than written, so the name is all it reads.
            await expect(brand.locator('.site-mark svg'), path).toBeVisible();
            await expect(brand.locator('.site-mark'), path).toHaveText('');
        }
    });

    test("names the site's links apart from its brand link, so the name is not heard twice", async ({
        page,
    }) => {
        await page.goto('/');
        const brand = (await page.locator('.dk-site-brand').evaluate((link) => link.textContent))
            .trim()
            .toLowerCase();
        const name = (
            (await page.locator('.dk-site-header > nav').getAttribute('aria-label')) ?? ''
        )
            .trim()
            .toLowerCase();
        // Neither name holds the other, so a screen reader moving by landmark hears two names.
        expect(name).not.toBe('');
        expect(brand).not.toContain(name);
        expect(name).not.toContain(brand);
        expect(name).not.toMatch(/design[- ]kit/);
    });

    test('draws the pages as tabs, the current one filled and marked as the page, and none on a page the menu leaves out', async ({
        page,
    }) => {
        for (const { path, nav } of ROUTES) {
            await page.goto(path);
            // The page's own header, not the pictures of one on the page chrome page.
            const tabs = page
                .getByRole('banner')
                .getByRole('navigation', { name: 'Site', exact: true })
                .getByRole('list')
                .getByRole('link');
            const drawn = await tabs.evaluateAll((links) =>
                links.map((link) => ({
                    current: link.getAttribute('aria-current') === 'page',
                    filled: getComputedStyle(link).backgroundColor !== 'rgba(0, 0, 0, 0)',
                    round: parseFloat(getComputedStyle(link).borderTopLeftRadius) >= 12,
                    name: link.textContent.trim(),
                }))
            );
            expect(
                drawn.filter(({ current }) => current).map(({ name }) => name),
                path
            ).toEqual(nav === null ? [] : [nav]);
            expect(
                drawn.filter(({ current, filled }) => current !== filled),
                path
            ).toEqual([]);
            expect(
                drawn.filter(({ round }) => !round),
                path
            ).toEqual([]);
            // The landing page, which no pill names, is marked current on the brand that leads
            // to it, so the header always says where the visitor is.
            const brand = page.getByRole('banner').locator('.dk-site-brand');
            if (path === BASE) await expect(brand, path).toHaveAttribute('aria-current', 'page');
            else await expect(brand, path).not.toHaveAttribute('aria-current');
        }
    });

    test('names the page chrome page in full, and puts the pages behind the Menu button on a phone, at the text size and at twice it, closing them as focus leaves', async ({
        page,
    }) => {
        await page.goto('/');
        const header = page.getByRole('banner');
        const nav = header.getByRole('navigation', { name: 'Site', exact: true });
        await expect(nav.getByRole('link', { name: 'Page chrome', exact: true })).toHaveAttribute(
            'href',
            `${BASE}page-chrome/`
        );
        // The tools come before the nav, so the keyboard meets them in the order they are drawn.
        expect(
            await header.evaluate((banner) => [...banner.children].map((part) => part.localName))
        ).toEqual(['a', 'section', 'nav']);
        const button = nav.getByRole('button', { name: 'Menu', exact: true });
        const links = nav.getByRole('link');
        await expect(button).toBeHidden();
        await expect(links.first()).toBeVisible();
        await page.setViewportSize({ width: 390, height: 900 });
        for (const scale of [1, 2]) {
            const at = `at text ${String(scale)}`;
            await textSize(page, scale);
            await page.goto('/');
            await expect(button, at).toBeVisible();
            await expect(links.first(), at).toBeHidden();
            await button.click();
            await expect(links.first(), at).toBeVisible();
            // Tab past the last page closes the list, which design-kit's script does.
            await button.focus();
            for (let step = 0; step <= NAMED.length; step++) await page.keyboard.press('Tab');
            await expect(links.first(), at).toBeHidden();
            await expect(button, at).not.toBeFocused();
        }
    });

    test("shows every page's pill in view from 40rem, where the header stops folding", async ({
        page,
    }) => {
        for (const [width, folds] of [
            [639, true],
            [640, false],
            [768, false],
        ] as const) {
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/explainer-pieces/');
            const at = `at ${String(width)}`;
            const nav = page.getByRole('banner').getByRole('navigation', { name: 'Site' });
            await expect(nav.getByRole('button', { name: 'Menu' })).toBeVisible({ visible: folds });
            // By role, so a page out of sight is not counted.
            if (folds) await expect(nav.getByRole('link'), at).toHaveCount(0);
            else await expect(nav.getByRole('link'), at).toHaveText(NAMED);
            expect(await sideways(page), at).toBe(0);
        }
    });

    for (const scripted of [true, false])
        test.describe(() => {
            test.use({ javaScriptEnabled: scripted });

            test(`opens a list of every page inside a phone's screen, each a thumb's size, from a header with nothing cut off, with script ${scripted ? 'on' : 'off'}`, async ({
                page,
            }) => {
                for (const width of [320, 390]) {
                    await page.setViewportSize({ width, height: 800 });
                    for (const path of ['/', '/explainer-pieces/']) {
                        await page.goto(path);
                        const at = `${path} at ${String(width)}`;
                        const banner = page.getByRole('banner');
                        const nav = banner.getByRole('navigation', { name: 'Site', exact: true });
                        const menu = nav.getByRole('button', { name: 'Menu', exact: true });
                        await expect(menu, at).toBeVisible();
                        // By role, so a page out of sight is not counted.
                        await expect(nav.getByRole('link'), at).toHaveCount(0);
                        if (scripted) await expect(ownSwitch(page), at).toBeVisible();
                        const drawn = await banner.evaluate((header) => {
                            const outer = header.getBoundingClientRect();
                            const parts = [
                                '.dk-site-brand',
                                '.dk-theme-switch-button',
                                '.dk-theme-switch-noscript',
                                '.dk-site-pages-button',
                            ]
                                .flatMap((part) => [...header.querySelectorAll<HTMLElement>(part)])
                                .filter(
                                    (part) =>
                                        !part.closest('[inert]') && part.checkVisibility() === true
                                );
                            const boxes = parts.map((part) => part.getBoundingClientRect());
                            // Parts whose middles are on one line share a row.
                            const rows: number[] = [];
                            for (const { top, bottom } of boxes) {
                                const middle = (top + bottom) / 2;
                                if (!rows.some((row) => Math.abs(row - middle) <= 4))
                                    rows.push(middle);
                            }
                            return {
                                parts: parts.length,
                                rows: rows.length,
                                outside: boxes.filter(
                                    (box) =>
                                        box.left < 0 ||
                                        box.right > innerWidth ||
                                        box.top < outer.top ||
                                        box.bottom > outer.bottom
                                ).length,
                                cut: parts.filter((part) => part.scrollWidth > part.clientWidth + 1)
                                    .length,
                            };
                        });
                        // The brand, the switch or the line in its place, and the button.
                        expect(drawn, at).toMatchObject({ parts: 3, outside: 0, cut: 0 });
                        // The line in the switch's place may take rows of its own.
                        if (scripted)
                            expect(drawn.rows, at).toBeLessThanOrEqual(width < 360 ? 2 : 1);
                        expect(await sideways(page), at).toBe(0);
                        await menu.click();
                        await expect(nav.getByRole('link'), at).toHaveText(NAMED);
                        await expect(nav.locator('[aria-current="page"]'), at).toHaveCount(
                            path === '/' ? 0 : 1
                        );
                        const open = await nav.locator('.dk-pills').evaluate((list) => {
                            const links = [...list.querySelectorAll('a')].map((link) =>
                                link.getBoundingClientRect()
                            );
                            return {
                                outside: links.filter(
                                    (box) =>
                                        box.left < 0 ||
                                        box.right > innerWidth ||
                                        box.top < 0 ||
                                        box.bottom > innerHeight
                                ).length,
                                short: links.filter((box) => box.height < 44).length,
                                scrolls: list.scrollWidth > list.clientWidth + 1,
                            };
                        });
                        expect(open, at).toEqual({ outside: 0, short: 0, scrolls: false });
                        const button = await menu.boundingBox();
                        expect(button?.height, at).toBeGreaterThanOrEqual(44);
                        expect(await sideways(page), at).toBe(0);
                    }
                }
            });
        });

    test("opens the switch's list inside the screen on a small phone, at the text size and at twice it", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 900 });
        for (const scale of [1, 2]) {
            await textSize(page, scale);
            await page.goto('/');
            await ownSwitch(page).locator('.dk-theme-switch-button').click();
            const list = ownSwitch(page).locator('.dk-theme-switch-choices');
            await expect(list.getByRole('radio', { name: 'Dark' })).toBeVisible();
            const box = await list.evaluate((element) => {
                const { left, right, top, bottom } = element.getBoundingClientRect();
                return { left, right, top, bottom, width: innerWidth };
            });
            const at = `at text ${String(scale)}`;
            expect(box.left, at).toBeGreaterThanOrEqual(0);
            expect(box.right, at).toBeLessThanOrEqual(box.width);
            expect(box.bottom, at).toBeGreaterThan(box.top);
            expect(await sideways(page), at).toBe(0);
        }
    });

    test("leaves room at the pills' sides for the kit's focus ring, and clips none of it", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const room = await page.locator('.dk-site-header .dk-pills').evaluate((list) => {
            const style = getComputedStyle(list);
            const root = getComputedStyle(document.documentElement);
            // The kit sets its ring in pixels, the line and the gap outside the box it rings.
            const ring =
                parseFloat(root.getPropertyValue('--dk-ring-width')) +
                parseFloat(root.getPropertyValue('--dk-ring-offset'));
            // The row keeps the ring's room at its sides, and above and below the ring reaches
            // into the header's own space, which nothing between the row and the page clips.
            const sides = [style.paddingLeft, style.paddingRight]
                .map(parseFloat)
                .every((padding) => padding >= ring - 0.5);
            const clipped = [];
            for (let at: Element | null = list; at && at !== document.body; at = at.parentElement) {
                const { overflowX, overflowY } = getComputedStyle(at);
                if (overflowX !== 'visible' || overflowY !== 'visible') clipped.push(at.className);
            }
            return { sides, clipped };
        });
        expect(room).toEqual({ sides: true, clipped: [] });
    });

    test('shows the chosen theme, the current page and the chosen tab in forced colors', async ({
        page,
    }) => {
        await page.goto('/controls/');
        await forceColors(page);
        for (const chosen of [
            '.dk-theme-switch-choice > input:checked + span',
            'a.dk-pill[aria-current="page"]',
            '.dk-tab[aria-selected="true"]',
        ]) {
            const found = page.locator(chosen);
            expect(await found.count(), chosen).toBeGreaterThan(0);
            // Each beside the selection's color where it sits, since a copy in the other theme
            // takes that scheme's. Polled, since a ground still easing from the author's color is
            // drawn in the forced one at the author's alpha until it arrives.
            await expect
                .poll(
                    () =>
                        found.evaluateAll((all) =>
                            all.map((element) => {
                                const probe = document.createElement('span');
                                probe.style.backgroundColor = 'Highlight';
                                element.after(probe);
                                const selection = getComputedStyle(probe).backgroundColor;
                                probe.remove();
                                return getComputedStyle(element).backgroundColor === selection;
                            })
                        ),
                    { message: chosen }
                )
                .not.toContain(false);
        }
    });
});
