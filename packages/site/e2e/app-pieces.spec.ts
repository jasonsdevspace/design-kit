import { expect, type Locator, type Page, test } from '@playwright/test';

import { hear } from '../../design-kit/e2e/hear.js';
import { footRoom } from '../../design-kit/e2e/spacing.js';
import { contrast } from '../../design-kit/examples/palette.js';
import { BEHAVIOR, TOGETHER } from './pages.js';
import { STATUS } from './parts.js';

/*
 * The app pieces page: the app frame and the tab bar drawn as pictures, the grids, panel, rows,
 * tiles and table live, and the sections in the order a screen reads.
 */

test.describe('the app pieces page', () => {
    test('draws the frame and the tab bar as pictures, and the grids, raised panel, rows, tiles and table live', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const live = page.locator('.site-copy:not([inert])');
        await expect(live.locator('.dk-app, .dk-tabbar')).toHaveCount(0);
        await expect(page.locator('.site-copy[inert] .dk-app')).toHaveCount(6);
        // The raised panel leads to a page of the site, so it is live, shown in its own section
        // and in no screen, where it would repeat that section and the tiles'.
        await expect(live.locator('> .dk-panel-raised')).toHaveCount(1);
        await expect(page.locator('.site-copy[inert] > .dk-panel-raised')).toHaveCount(1);
        await expect(page.locator('.dk-app .dk-panel-raised')).toHaveCount(0);
        await expect(live.getByRole('group', { name: 'Cards in hand' })).toBeVisible();
        await expect(live.locator('.dk-rows')).toHaveCount(8);
        await expect(live.locator('.dk-rows-tiles > li > a.dk-row')).toHaveCount(3);
        // The cards that lead nowhere, each a heading over its details, with no link, in a list of
        // their own and in the list of pictures.
        await expect(
            live.locator('.dk-rows-tiles:not(.dk-rows-pictures-flush) > li > div.dk-row h4')
        ).toHaveCount(3);
        await expect(
            live.locator('.dk-rows-pictures-flush > li > div.dk-row > .dk-row-picture + * h4')
        ).toHaveCount(3);
        await expect(live.getByRole('table', { name: 'Scores by round' })).toBeVisible();
        // A toast is shown only in a picture of a screen, so no live one waits on the page.
        await expect(page.locator('.dk-toast:not([inert] *)')).toHaveCount(0);
    });

    test('says in words, outside its pictures, what a screen reader finds in each pictured state', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const pictured = page.locator('.site-state-pictured');
        expect(await pictured.count()).toBeGreaterThan(0);
        for (const state of await pictured.all()) {
            const name = await state.locator('.site-state-name').innerText();
            const words = state.locator(':scope > .site-state-says');
            await expect(words, name).toHaveCount(1);
            await expect(words, name).toBeVisible();
            expect((await words.innerText()).trim(), name).toMatch(/^\S.*\.$/);
            expect(await words.evaluate((element) => element.closest('[inert]')), name).toBeNull();
        }
    });

    test('leads from the button grid to its working copy on the behavior page, in its lead', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const lead = page.locator('section:has(> h2#button-grid) > .site-lead');
        await expect(lead.locator(`a[href="${BEHAVIOR}#arrow-keys-through-a-grid"]`)).toHaveCount(
            1
        );
    });

    test('leads from the raised panel to a page of the site', async ({ page }) => {
        await page.goto('/app-pieces/');
        const link = page
            .getByRole('group', { name: 'The one place to go next' })
            .locator('.dk-panel-raised a.dk-button');
        await expect(link).toHaveCount(1);
        await link.click();
        await expect(page).toHaveURL(TOGETHER);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('The pieces together');
    });

    test('takes away a removed row, shows the empty state once both are gone, and brings them back with Add a player', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        await page.evaluate(hear, { line: STATUS });
        /** The last words the status line said. */
        const said = () =>
            page.evaluate(() => (window as unknown as { heard: string[] }).heard.at(-1));
        const rows = page.getByRole('group', { name: 'Rows that each hold a button' });
        const players = rows.locator('.dk-rows > li');
        const empty = rows.locator('.dk-empty');
        await expect(players).toHaveCount(2);
        await expect(empty).toHaveCount(0);
        await rows.getByRole('button', { name: 'Remove Ana' }).click();
        await expect(players).toHaveCount(1);
        await expect(rows.getByRole('button', { name: 'Remove Ben' })).toBeFocused();
        await expect.poll(said).toBe('Ana removed.');
        await rows.getByRole('button', { name: 'Remove Ben' }).press('Enter');
        await expect(players).toHaveCount(0);
        await expect(empty).toHaveText('No players yet.Add a player');
        await expect(rows.getByRole('button', { name: 'Add a player' })).toBeFocused();
        await expect.poll(said).toBe('Ben removed. No players yet.');
        await rows.getByRole('button', { name: 'Add a player' }).click();
        await expect(empty).toHaveCount(0);
        await expect(players.locator('.dk-row-title')).toHaveText(['Ana', 'Ben']);
        await expect(rows.getByRole('button', { name: 'Remove Ana' })).toBeFocused();
        await expect.poll(said).toBe('Ana and Ben added.');
        // The empty list's own Add a player brings the same players, whose Remove empties it again.
        const nothing = page.getByRole('group', { name: 'A list with nothing in it yet' });
        await nothing.getByRole('button', { name: 'Add a player' }).click();
        await expect(nothing.locator('.dk-row-title')).toHaveText(['Ana', 'Ben']);
        await expect(nothing.getByRole('button', { name: 'Remove Ana' })).toBeFocused();
        await nothing.getByRole('button', { name: 'Remove Ana' }).click();
        await nothing.getByRole('button', { name: 'Remove Ben' }).click();
        await expect(nothing.locator('.dk-empty')).toHaveText('No players yet.Add a player');
        // The previews stay as they are drawn.
        await expect(page.locator('.site-other .dk-rows .dk-row > .dk-button')).toHaveCount(2);
    });

    test('writes what the keys enter into outputs named by their labels', async ({ page }) => {
        await page.goto('/app-pieces/');
        const pad = page.getByRole('group', { name: 'A pad of keys' });
        const toAdd = pad.getByRole('status', { name: 'Points to add' });
        const total = pad.getByRole('status', { name: 'Total' });
        await expect(toAdd).toHaveText('0');
        await expect(total).toHaveText('0');
        for (const key of ['1', '2', '3']) await pad.getByRole('button', { name: key }).click();
        await expect(toAdd).toHaveText('123');
        await pad.getByRole('button', { name: 'Delete' }).click();
        await expect(toAdd).toHaveText('12');
        await pad.getByRole('button', { name: 'Add', exact: true }).click();
        await expect(total).toHaveText('12');
        // The next key starts a new number, and Add adds it to the total.
        await pad.getByRole('button', { name: '3' }).click();
        await expect(toAdd).toHaveText('3');
        await pad.getByRole('button', { name: 'Add', exact: true }).click();
        await expect(total).toHaveText('15');
        // Delete takes the last figure, down to none.
        await pad.getByRole('button', { name: '3' }).click();
        await pad.getByRole('button', { name: 'Delete' }).click();
        await expect(toAdd).toHaveText('0');
        await expect(total).toHaveText('15');
        const tall = page.getByRole('group', { name: 'Tall keys, pressed at arm’s length' });
        const points = tall.getByRole('status', { name: 'Total' });
        await expect(points).toHaveText('0');
        await tall.getByRole('button', { name: '+5' }).click();
        await tall.getByRole('button', { name: '+10' }).click();
        await expect(points).toHaveText('15');
        // The previews stay as they are drawn.
        await expect(page.locator('.site-other output')).toHaveText(['0', '0', '0']);
    });

    test('clears the points to add once Add adds them, so neither Add again nor Delete counts them twice', async ({
        page,
    }) => {
        const pad = page.getByRole('group', { name: 'A pad of keys' });
        const toAdd = pad.getByRole('status', { name: 'Points to add' });
        const total = pad.getByRole('status', { name: 'Total' });
        /** Presses each key in turn. */
        const press = async (...keys: readonly string[]) => {
            for (const key of keys)
                await pad.getByRole('button', { name: key, exact: true }).click();
        };
        await page.goto('/app-pieces/');
        await press('1', '2', 'Add');
        await expect(toAdd).toHaveText('0');
        await press('Add');
        await expect(total).toHaveText('12');
        await page.goto('/app-pieces/');
        await press('1', '2', 'Add', 'Delete', '3', 'Add');
        await expect(total).toHaveText('15');
        await expect(toAdd).toHaveText('0');
    });

    test("gives the pictured toast's Undo what the kit's own toast gives a shown action", async ({
        page,
    }) => {
        /** The attributes of a toast's action, by name, as the page draws them. */
        const attributes = (action: Locator) =>
            action.evaluate((button) =>
                Object.fromEntries(
                    [...button.attributes].map(({ name, value }) => [name, value] as const)
                )
            );
        await page.goto('/controls/');
        await page.getByRole('button', { name: 'Save round 3' }).click();
        const kits = page.locator('.site-copy:not([inert]) .dk-toast-action');
        await expect(kits).toBeVisible();
        const kit = await attributes(kits);
        expect(kit['aria-keyshortcuts']).toBe('F8');
        await page.goto('/app-pieces/');
        const pictured = page.locator('.site-copy[inert] .dk-toast[data-shown] .dk-toast-action');
        expect(await pictured.count()).toBeGreaterThan(0);
        for (const action of await pictured.all()) {
            expect(await attributes(action)).toEqual(kit);
        }
    });

    test('runs each picture to its tile’s edges, with the gap the page sets wider than the usual one', async ({
        page,
    }) => {
        for (const width of [1280, 390, 320]) {
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/app-pieces/');
            const gaps = await page
                .locator('.site-copy:not([inert]) .dk-rows-tiles.dk-rows-columns')
                .evaluateAll((lists) =>
                    lists.map((list) => ({
                        flush: list.classList.contains('dk-rows-pictures-flush'),
                        gap: parseFloat(getComputedStyle(list).rowGap),
                    }))
                );
            const own = gaps.find(({ flush }) => flush)?.gap ?? 0;
            const usual = gaps.find(({ flush }) => !flush)?.gap ?? Infinity;
            expect(own, String(width)).toBeGreaterThan(usual);
            // A picture ends inside its tile's one pixel edge, at its top and both sides.
            const away = await page
                .locator('.site-copy .dk-rows-pictures-flush .dk-row')
                .evaluateAll((tiles) =>
                    tiles.map((tile) => {
                        const outer = tile.getBoundingClientRect();
                        const inner = tile
                            .querySelector('.dk-row-picture')
                            ?.getBoundingClientRect();
                        if (inner === undefined) return Infinity;
                        return Math.max(
                            Math.abs(inner.top - outer.top),
                            Math.abs(inner.left - outer.left),
                            Math.abs(inner.right - outer.right)
                        );
                    })
                );
            expect(away.length).toBeGreaterThan(0);
            expect(Math.max(...away), String(width)).toBeLessThan(2);
        }
    });

    test("draws each tile on a ground of the site's own, its words at 4.5 to 1 and its sign at 3 to 1", async ({
        page,
    }) => {
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.goto('/app-pieces/');
            const tiles = page.locator('.site-copy:not([inert]) .dk-rows-tiles > li > a.dk-row');
            await expect(tiles).toHaveCount(3);
            // Each tile's ground, which must be opaque, and each part's color laid over it, as hex.
            const drawn = await tiles.evaluateAll((all) => {
                const channels = (color: string) => {
                    const [r = 0, g = 0, b = 0, a = 1] = (
                        color.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []
                    ).map(Number);
                    return color.startsWith('color(srgb ')
                        ? [r * 255, g * 255, b * 255, a]
                        : [r, g, b, a];
                };
                const hex = (parts: readonly number[]) =>
                    `#${parts
                        .slice(0, 3)
                        .map((part) => Math.round(part).toString(16).padStart(2, '0'))
                        .join('')}`;
                const probe = document.body.appendChild(document.createElement('div'));
                probe.style.background = 'var(--dk-surface)';
                const surface = hex(channels(getComputedStyle(probe).backgroundColor));
                probe.remove();
                return all.map((tile) => {
                    const ground = channels(getComputedStyle(tile).backgroundColor);
                    const over = (selector: string) => {
                        const part = tile.querySelector(selector);
                        const [r = 0, g = 0, b = 0, a = 1] = channels(
                            part === null ? '' : getComputedStyle(part).color
                        );
                        return hex(
                            [r, g, b].map((value, at) => value * a + (ground[at] ?? 0) * (1 - a))
                        );
                    };
                    return {
                        name: tile.querySelector('.dk-row-title')?.textContent ?? '',
                        opaque: ground[3] === 1,
                        ground: hex(ground),
                        surface,
                        title: over('.dk-row-title'),
                        detail: over('.dk-row-detail'),
                        sign: over('.dk-row-sign'),
                    };
                });
            });
            for (const { name, opaque, ground, surface, title, detail, sign } of drawn) {
                const where = `${colorScheme}, ${name}`;
                expect(opaque, where).toBe(true);
                expect(ground, where).not.toBe(surface);
                expect(contrast(title, ground), `${where}, title`).toBeGreaterThanOrEqual(4.5);
                expect(contrast(detail, ground), `${where}, detail`).toBeGreaterThanOrEqual(4.5);
                expect(contrast(sign, ground), `${where}, sign`).toBeGreaterThanOrEqual(3);
            }
            expect(new Set(drawn.map(({ ground }) => ground)).size, colorScheme).toBe(3);
        }
    });

    test("pictures a shown toast with its buttons in their group, as the kit's own Toast draws them", async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const shown = page.locator('.site-copy[inert] .dk-toast[data-shown]');
        expect(await shown.count()).toBeGreaterThan(0);
        for (const toast of await shown.all()) {
            await expect(
                toast.locator(':scope > .dk-toast-buttons > .dk-toast-action')
            ).toHaveCount(1);
            await expect(toast.locator(':scope > .dk-toast-buttons > .dk-toast-close')).toHaveCount(
                1
            );
        }
    });

    test('shades the end edge of its table of scores, which scrolls on a phone', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        await page.goto('/app-pieces/');
        const frame = page
            .locator('.site-copy:not([inert])')
            .getByRole('region', { name: 'Scores by round' });
        await frame.scrollIntoViewIfNeeded();
        // The site sets no ground of its own on a frame, so the kit's shade is drawn under the
        // cells, sized by the frame's own scroll, where the browser ties an animation to one.
        const drawn = await frame.evaluate((element) => ({
            scrolls: element.scrollWidth > element.clientWidth,
            images: getComputedStyle(element).backgroundImage.split('gradient(').length - 1,
            sizes: getComputedStyle(element).backgroundSize,
            ties: CSS.supports('animation-timeline: scroll()'),
        }));
        expect(drawn.scrolls).toBe(true);
        if (drawn.ties) {
            expect(drawn.images).toBe(2);
            // At the start, the start's shade has no width and the end's has some.
            const [start, end = ''] = drawn.sizes.split(', ');
            expect(start).toBe('0px 100%');
            expect(end).toMatch(/^[\d.]+px 100%$/);
            expect(Number.parseFloat(end)).toBeGreaterThan(0);
        }
    });

    test('draws each screen as tall as what it holds in a box of its own, its bars inside it, and the page around them as a content page', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto('/app-pieces/');
        for (const screen of await page.locator('.site-copy > .dk-app').all()) {
            await expect(screen).toHaveCSS('overflow', 'clip');
        }
        // Each picture of a screen is as tall as what it holds, by the kit, its bar at its foot.
        for (const width of [320, 390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const pictures = await page
                .locator('.site-copy[inert] > :is(.dk-app, .dk-tabbar-page)')
                .all();
            expect(pictures.length, String(width)).toBeGreaterThan(0);
            for (const [index, picture] of pictures.entries()) {
                const at = `${String(width)}, picture ${String(index)}`;
                const drawn = await picture.evaluate((frame) => {
                    const box = frame.getBoundingClientRect();
                    const last = frame.lastElementChild?.getBoundingClientRect();
                    // A picture on a phone runs to its copy's sides and foot, drawing an edge at its
                    // top alone, so each edge is read for itself.
                    const style = getComputedStyle(frame);
                    const edge = parseFloat(style.borderBottomWidth);
                    const edges = parseFloat(style.borderTopWidth) + edge;
                    // The room the kit keeps under the body's last line for a toast floating over
                    // it, as that line's margin, so the toast never covers the line.
                    const words = frame.querySelector(
                        ':scope > .dk-app-body > :nth-last-child(1 of :not(.dk-visually-hidden, [hidden]))'
                    );
                    const floats = frame.querySelector('.dk-toast[data-shown]:not([data-row])');
                    return {
                        app: frame.matches('.dk-app'),
                        toastRoom:
                            floats && words ? parseFloat(getComputedStyle(words).marginBottom) : 0,
                        spare: box.height - frame.scrollHeight - edges,
                        foot: last ? box.bottom - edge - last.bottom : 0,
                        tall: box.height < window.innerHeight,
                    };
                });
                expect(Math.abs(drawn.spare), at).toBeLessThanOrEqual(1);
                expect(Math.abs(drawn.foot), at).toBeLessThanOrEqual(1);
                // A frame's body ends one padding below its words, with no room kept for lines a
                // picture cannot scroll to, but for the toast's where one floats over it.
                if (drawn.app) {
                    expect(
                        Math.abs(
                            (await footRoom(picture.locator(':scope > .dk-app-body'))) -
                                drawn.toastRoom
                        ),
                        at
                    ).toBeLessThanOrEqual(1);
                }
                expect(drawn.tall, at).toBe(true);
            }
        }
        for (const bar of await page.locator('.site-copy .dk-tabbar-page > .dk-tabbar').all()) {
            await expect(bar).toHaveCSS('position', 'static');
        }
        // The pictures are not the page's own, so the page keeps the browser's scroll room and
        // pull to refresh, and lines its header, content and footer up with a page that pictures
        // no frame.
        await expect(page.locator('html')).toHaveCSS('scroll-padding-bottom', 'auto');
        await expect(page.locator('html')).toHaveCSS('overscroll-behavior-y', 'auto');
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const starts = async (path: string) => {
                await page.goto(path);
                return page.evaluate(() =>
                    ['body > .dk-site-header', 'body > main', 'body > .dk-footer'].map(
                        (selector) =>
                            `${selector} ${getComputedStyle(document.querySelector(selector) ?? document.body).paddingLeft}`
                    )
                );
            };
            expect(await starts('/app-pieces/'), String(width)).toEqual(await starts('/controls/'));
        }
    });

    test("draws a screen at a phone's width from a 360 wide phone, its toast's buttons on its message's row", async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const screens = page.locator('.site-copy[inert] > .dk-app');
        const toasts = page.locator('.site-copy[inert] .dk-toast[data-shown]');
        /** Each screen's width, and whether each toast's buttons share its message's row. */
        const drawn = async () => ({
            widths: await screens.evaluateAll((all) =>
                all.map((screen) => screen.getBoundingClientRect().width)
            ),
            rows: await toasts.evaluateAll((all) =>
                all.map((toast) => {
                    const message = toast.querySelector('.dk-toast-message');
                    const buttons = toast.querySelector('.dk-toast-buttons');
                    if (!message || !buttons) return false;
                    return (
                        buttons.getBoundingClientRect().top < message.getBoundingClientRect().bottom
                    );
                })
            ),
        });
        // The kit's narrowest phone is 20rem wide, so a screen drawn narrower lays out as none
        // does. From 360 wide, a picture of one is at least that wide, its toast on one row.
        for (const width of [390, 360]) {
            await page.setViewportSize({ width, height: 900 });
            const { widths, rows } = await drawn();
            expect(widths.length, String(width)).toBeGreaterThan(0);
            for (const wide of widths) expect(wide, String(width)).toBeGreaterThanOrEqual(320);
            expect(rows.length, String(width)).toBeGreaterThan(0);
            expect(rows, String(width)).not.toContain(false);
        }
        // At 320 wide, the page's inset and the card's edges leave a picture of a screen under the
        // narrowest phone's width, so its toast's buttons wrap under the message. This records
        // what happens there rather than passing it: only a picture that ran to the screen's
        // edges would draw the app at 20rem on a 20rem phone.
        await page.setViewportSize({ width: 320, height: 900 });
        const { widths, rows } = await drawn();
        expect(widths.length).toBeGreaterThan(0);
        for (const wide of widths) expect(wide).toBeLessThan(320);
        expect(rows.length).toBeGreaterThan(0);
        expect(rows).not.toContain(true);
    });

    test('stands tall rows at the large target and plain rows of titles at the target', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const live = page.locator('.site-copy:not([inert])');
        await expect(live.locator('.dk-rows-tall .dk-row-detail')).toHaveCount(0);
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const drawn = await live
                .locator('.dk-rows:not(.dk-rows-tiles) .dk-row:not(:has(.dk-row-detail))')
                .evaluateAll((rows) =>
                    rows.map((row) => {
                        const tall = row.closest('.dk-rows-tall') !== null;
                        // Measured outside the row, so nothing the row lays out sizes the probe.
                        const probe = document.body.appendChild(document.createElement('div'));
                        probe.style.height = tall ? 'var(--dk-target-large)' : 'var(--dk-target)';
                        const target = probe.getBoundingClientRect().height;
                        probe.remove();
                        return { tall, height: row.getBoundingClientRect().height, target };
                    })
                );
            expect(drawn.filter(({ tall }) => tall).length, String(width)).toBeGreaterThan(0);
            expect(drawn.filter(({ tall }) => !tall).length, String(width)).toBeGreaterThan(0);
            for (const { tall, height, target } of drawn) {
                expect(
                    Math.abs(height - target),
                    `${String(width)}, tall ${String(tall)}`
                ).toBeLessThanOrEqual(0.5);
            }
        }
    });

    test("draws the Delete key's mark as the kit's icon, at its neighbors' size", async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const pad = page.locator('.site-copy:not([inert])').getByRole('group', { name: 'Score' });
        const key = pad.getByRole('button', { name: 'Delete', exact: true });
        await expect(key).toHaveCount(1);
        // A face that is an icon alone, drawn at the size the kit gives one, not the key's text's.
        await expect(key).toHaveClass(/(^|\s)dk-button-icon(\s|$)/);
        await expect(key.locator(':scope > svg.dk-icon[aria-hidden="true"]')).toHaveCount(1);
        await expect(key.locator(':scope > .dk-visually-hidden')).toHaveText('Delete');
        // No glyph of a font stands for the mark, drawn at whatever size and weight the font has.
        expect(
            await key.evaluate((button) =>
                [...button.childNodes]
                    .filter(
                        (node) =>
                            !(node instanceof SVGElement) &&
                            !(node instanceof HTMLElement && node.matches('.dk-visually-hidden'))
                    )
                    .map((node) => node.textContent?.trim())
                    .join('')
            )
        ).toBe('');
        const [drawn, beside] = await Promise.all([
            key.boundingBox(),
            pad.getByRole('button', { name: '3', exact: true }).boundingBox(),
        ]);
        expect(drawn?.width).toBeCloseTo(beside?.width ?? 0, 0);
        expect(drawn?.height).toBeCloseTo(beside?.height ?? 0, 0);
        const { icon, digits } = await key.evaluate((button) => ({
            icon: button.querySelector('svg')?.getBoundingClientRect().height ?? 0,
            digits: parseFloat(getComputedStyle(button).fontSize),
        }));
        expect(icon).toBeGreaterThan(digits);
    });

    test('flips a toggle in the grid, and leaves a plain key with no state', async ({ page }) => {
        await page.goto('/app-pieces/');
        const live = page.locator('.site-copy:not([inert])');
        const card = live.getByRole('group', { name: 'Cards in hand' }).getByRole('button', {
            name: '8',
        });
        await expect(card).toHaveAttribute('aria-pressed', 'false');
        await card.click();
        await expect(card).toHaveAttribute('aria-pressed', 'true');
        await expect(
            live.getByRole('group', { name: 'Score' }).locator('[aria-pressed]')
        ).toHaveCount(0);
    });
});

test.describe("the app pieces page's remote screen", () => {
    /** The remote screen's live copy, the only one the page draws. */
    const copyOf = (page: Page) =>
        page.locator('.site-copy:not([inert])').filter({ has: page.locator('.dk-remote') });

    test('takes control, lists each key it would send outside the screen, and gives control back, saying each change', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        await page.evaluate(hear, { line: STATUS });
        const heard = () => page.evaluate(() => (window as unknown as { heard: string[] }).heard);
        const copy = copyOf(page);
        const remote = copy.locator('.dk-remote');
        const keys = page.getByRole('region', { name: 'Latest keys for Office PC' });
        await expect(copy).toBeVisible();
        // In the copy, after the screen and outside it, where no screen reader hears it change.
        await expect(copy.locator('.dk-remote ~ .site-shown-with').getByRole('region')).toHaveCount(
            1
        );
        await expect(remote.getByRole('region')).toHaveCount(0);
        await expect(keys).not.toHaveAttribute('aria-live');
        await expect(keys).toHaveText('No keys yet.');

        await remote.locator('.dk-remote-screen').focus();
        await page.keyboard.press('Enter');
        await expect(remote).toHaveAttribute('data-control', '');
        // Each change is heard before the next, since words replaced before they are put in go
        // unsaid.
        await expect.poll(heard).toEqual(['In control of Office PC.']);
        await page.keyboard.press('KeyA');
        // The Enter that took control is not sent.
        await expect(keys).toHaveText(
            [
                '{"down":true,"code":"KeyA","key":"a"}',
                '{"down":false,"code":"KeyA","key":"a"}',
            ].join('\n')
        );
        await remote.getByRole('button', { name: 'Give back control' }).click();
        await expect(remote).not.toHaveAttribute('data-control');
        await expect
            .poll(heard)
            .toEqual(['In control of Office PC.', 'No longer in control of Office PC.']);
    });

    test('starts its list of keys again each time control is taken, and keeps the latest 24', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        const remote = copyOf(page).locator('.dk-remote');
        const keys = page.getByRole('region', { name: 'Latest keys for Office PC' });
        const lines = async () => ((await keys.textContent()) ?? '').split('\n');
        await remote.locator('.dk-remote-screen').focus();
        await page.keyboard.press('Enter');
        await expect(remote).toHaveAttribute('data-control', '');
        const letters = 'abcdefghijklmnopqrst';
        for (const letter of letters) await page.keyboard.press(letter);
        // Each letter sends a press and a lift, so the list keeps the last twelve letters' records.
        await expect.poll(lines).toHaveLength(24);
        const kept = await lines();
        expect(kept[0]).toBe('{"down":true,"code":"KeyI","key":"i"}');
        expect(kept.at(-1)).toBe('{"down":false,"code":"KeyT","key":"t"}');

        await remote.getByRole('button', { name: 'Give back control' }).click();
        await expect(remote).not.toHaveAttribute('data-control');
        // Kept once control is given back, so it can be read then.
        expect(await lines()).toEqual(kept);
        await remote.locator('.dk-remote-screen').focus();
        await page.keyboard.press('Enter');
        await expect(remote).toHaveAttribute('data-control', '');
        await expect(keys).toHaveText('No keys yet.');
        await page.keyboard.press('KeyB');
        await expect
            .poll(lines)
            .toEqual([
                '{"down":true,"code":"KeyB","key":"b"}',
                '{"down":false,"code":"KeyB","key":"b"}',
            ]);
    });

    test('says nothing of its picture as the page loads, and stops it and starts it again, saying each', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        await expect(copyOf(page)).toBeVisible();
        await expect(page.locator(STATUS)).toHaveText('');
        await page.evaluate(hear, { line: STATUS });
        const heard = () => page.evaluate(() => (window as unknown as { heard: string[] }).heard);
        const room = copyOf(page).locator('.dk-remote-screen > .dk-room');
        const toggle = copyOf(page).locator('.site-shown-with').getByRole('button');
        const lost = 'No picture from Office PC. Check that it is on.';
        // The button is after the screen and outside it.
        await expect(copyOf(page).locator('.dk-remote button.site-picture')).toHaveCount(0);

        await toggle.click();
        await expect(toggle).toHaveText('Start the picture');
        await expect(room.locator(':scope > img.dk-remote-picture')).toHaveCount(0);
        await expect(room.locator(':scope > .dk-loading')).toHaveText(lost);
        await expect.poll(heard).toEqual([lost]);
        await toggle.click();
        await expect(toggle).toHaveText('Stop the picture');
        await expect(room.locator(':scope > img.dk-remote-picture')).toHaveCount(1);
        await expect(room.locator(':scope > .dk-loading')).toHaveCount(0);
        await expect.poll(heard).toEqual([lost, 'Connected to Office PC.']);
        await toggle.click();
        await expect.poll(heard).toEqual([lost, 'Connected to Office PC.', lost]);
        await toggle.click();
        await expect
            .poll(heard)
            .toEqual([
                lost,
                'Connected to Office PC.',
                lost,
                'The picture from Office PC is back.',
            ]);
    });

    for (const [platform, key] of [
        ['MacIntel', 'Option'],
        ['Win32', 'Alt'],
    ] as const) {
        test(`names ${key} in the way to give back control on ${platform}`, async ({ page }) => {
            await page.addInitScript((name) => {
                Object.defineProperty(Navigator.prototype, 'platform', { get: () => name });
            }, platform);
            await page.goto('/app-pieces/');
            const strip = copyOf(page).locator('.dk-remote-strip > p');
            await expect(strip).toContainText(`press Control, ${key} and Shift together`);
            await expect(strip).not.toContainText(key === 'Alt' ? 'Option' : 'Alt');
        });
    }
});

test.describe("the app pieces page's row that is off", () => {
    test('stops every press on the off row and leaves the page where it is, while the live rows go', async ({
        page,
        context,
    }) => {
        await page.goto('/app-pieces/');
        const rows = page.getByRole('group', { name: 'A row that is off' });
        const bolt = rows.getByRole('link', { name: /^Bolt\s*,\s*None with Acme$/ });
        const query = rows.locator('.site-query');
        await expect(bolt).toHaveAttribute('aria-disabled', 'true');
        await expect(bolt).toHaveAttribute('href', '?brand=bolt#brands');
        await expect(query).toHaveText('Query: none');
        const opened: string[] = [];
        context.on('page', (other) => opened.push(other.url()));

        // Forced, since Playwright waits for a link marked aria-disabled to be enabled, and the
        // press still reaches the page as a visitor's would.
        await bolt.click({ force: true });
        await bolt.click({ button: 'middle', force: true });
        await bolt.click({ modifiers: ['ControlOrMeta'], force: true });
        // Tab stops on it as on the live rows beside it, and Enter goes nowhere either.
        await rows.getByRole('link', { name: 'Acme', exact: true }).focus();
        await page.keyboard.press('Tab');
        await expect(bolt).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(bolt).toBeFocused();
        expect(new URL(page.url()).search).toBe('');
        await expect(query).toHaveText('Query: none');
        expect(opened).toEqual([]);

        await rows.getByRole('link', { name: 'Crux' }).click();
        await expect(page).toHaveURL(/\?brand=crux#brands$/);
        // The page opens again at the rows, so the query line after them is in sight, not at its
        // top far above them.
        const again = page.getByRole('group', { name: 'A row that is off' });
        await expect(again.locator('.site-query')).toHaveText('Query: ?brand=crux');
        await expect(again.getByRole('list', { name: 'Brands' })).toBeInViewport();
        await expect(again.locator('.site-query')).toBeInViewport();
    });
});

test.describe('the app pieces page, in the order its screen reads', () => {
    const ORDER = [
        'App frame',
        'Tab bar',
        'Raised panel',
        'Tiles',
        'Rows',
        'Pinned table',
        'Button grid',
        'Remote screen',
    ];

    test('runs its sections as a screen reads, with its list of contents in the same order', async ({
        page,
    }) => {
        await page.goto('/app-pieces/');
        expect(await page.locator('main > section > h2').allTextContents()).toEqual(ORDER);
        expect(
            await page
                .getByRole('navigation', { name: 'On this page' })
                .locator('.dk-contents-list > ul > li > a')
                .allTextContents()
        ).toEqual(ORDER);
    });
});
