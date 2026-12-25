import { expect, type Page, test } from '@playwright/test';

import { forceColors } from '../../design-kit/e2e/reflow.js';
import { ABOUT, BASE, NOT_FOUND, PRIVACY, RELEASES, ROUTES, SOURCE } from '../src/routes.js';
import { PINNED } from './pages.js';
import { escaped, landingTiles, STATUS } from './parts.js';

/*
 * The landing page: its opening with the install command and the controls drawn in both themes, the
 * tiles and rows that lead to every other page, and the lines of its footer.
 */

/** A system color as the page resolves it, from an element asked to take it. */
const systemColor = (page: Page, name: string) =>
    page.evaluate((color) => {
        const probe = document.createElement('span');
        probe.style.color = color;
        document.body.append(probe);
        const resolved = getComputedStyle(probe).color;
        probe.remove();
        return resolved;
    }, name);

test.describe('the landing page', () => {
    test("draws each rule mark in the system's text color in forced colors", async ({ page }) => {
        await page.goto('/');
        await forceColors(page);
        const marks = page.locator('.site-rule-mark');
        await expect(marks.first()).toBeAttached();
        const canvasText = await systemColor(page, 'CanvasText');
        const fills = await marks.evaluateAll((all) =>
            all.map((mark) => getComputedStyle(mark).fill)
        );
        expect(fills.length).toBeGreaterThan(0);
        expect(fills).toEqual(fills.map(() => canvasText));
    });

    test('opens with a heading, a lead, and links to the controls and to how design-kit works', async ({
        page,
    }) => {
        await page.goto(BASE);
        const main = page.getByRole('main');
        await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(main.locator('.dk-lead')).toBeVisible();
        await expect(main.getByRole('link', { name: 'See every control' })).toHaveAttribute(
            'href',
            `${BASE}controls/`
        );
        await expect(main.getByRole('link', { name: 'How design-kit works' })).toHaveAttribute(
            'href',
            ABOUT
        );
    });

    test('gives the install command for the version it draws, with a copy button after it', async ({
        page,
        context,
    }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto(BASE);
        const version = await page.locator('.site-hero .dk-eyebrow a').evaluate((link) => {
            const text = link.textContent;
            return {
                text,
                href: link.getAttribute('href') ?? '',
                shown: link instanceof HTMLElement ? link.innerText : '',
            };
        });
        const pinned = /Version (\S+) on npm/.exec(version.text)?.[1] ?? '';
        expect(pinned).toMatch(/^\d+\.\d+\.\d+/);
        // The version reads as npm writes it, and its link opens that version.
        expect(version.shown).toContain(pinned);
        expect(version.href).toMatch(new RegExp(`/v/${pinned.replaceAll('.', '\\.')}$`));
        // A prerelease is named by npm's `next` tag, which holds it while the page pins it.
        const command = `npm i -E @jasonsdevspace/design-kit@${pinned.includes('-') ? 'next' : pinned}`;
        const block = page.getByRole('region', { name: 'The install command' });
        await expect(block).toHaveText(command);
        // The keyboard reaches the command and then the button that copies it, as they are drawn.
        await block.focus();
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', { name: 'Copy install command' })).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator(STATUS)).toHaveText('Copied.');
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(command);
    });

    test("draws the version over the heading as the kit's eyebrow that keeps its words as written, its link underlined in both themes", async ({
        page,
    }) => {
        for (const scheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme: scheme });
            await page.goto(BASE);
            const line = page.locator('.site-hero-text > :first-child');
            await expect(line, scheme).toHaveClass('dk-eyebrow dk-eyebrow-as-written');
            const drawn = await line.evaluate((eyebrow) => {
                const own = getComputedStyle(eyebrow);
                const around = getComputedStyle(eyebrow.parentElement ?? eyebrow);
                const link = eyebrow.querySelector('a');
                const heading = eyebrow.nextElementSibling;
                // The kit's smallest step, read from a probe that takes it.
                const probe = document.createElement('div');
                probe.style.marginTop = 'var(--dk-space-1)';
                eyebrow.after(probe);
                const step = getComputedStyle(probe).marginTop;
                probe.remove();
                return {
                    transform: own.textTransform,
                    spacedAsAround: own.letterSpacing === around.letterSpacing,
                    underlined: link ? getComputedStyle(link).textDecorationLine : '',
                    heading: heading?.localName,
                    step: heading ? getComputedStyle(heading).marginTop === step : false,
                };
            });
            expect(drawn, scheme).toEqual({
                transform: 'none',
                spacedAsAround: true,
                underlined: 'underline',
                heading: 'h1',
                step: true,
            });
        }
    });

    test('selects the install command where the browser has no clipboard', async ({ page }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'clipboard', { value: undefined });
        });
        await page.goto(BASE);
        await page.getByRole('button', { name: 'Copy install command' }).click();
        expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
            await page.getByRole('region', { name: 'The install command' }).textContent()
        );
    });

    test("draws the kit's controls in the light and dark themes, beside the heading", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto(BASE);
        const demo = page.getByRole('figure', { name: /in the light and dark themes/ });
        await expect(demo).toBeVisible();
        // It says it is a picture, and where the controls can be tried.
        await expect(demo.locator('figcaption')).toBeVisible();
        await expect(demo.getByRole('link', { name: 'Controls' })).toHaveAttribute(
            'href',
            `${BASE}controls/`
        );
        const panels = await demo.locator('.site-hero-panel').evaluateAll((all) =>
            all.map((panel) => ({
                scheme: getComputedStyle(panel).colorScheme,
                inert: panel.closest('[inert]') !== null,
                accent: panel.querySelector('button.dk-button-accent') !== null,
                callout: panel.querySelector('.dk-callout') !== null,
            }))
        );
        expect(panels).toEqual([
            { scheme: 'light', inert: true, accent: true, callout: true },
            { scheme: 'dark', inert: true, accent: true, callout: true },
        ]);
        const [heading, drawn] = await Promise.all(
            [page.getByRole('heading', { level: 1 }), demo].map((each) => each.boundingBox())
        );
        expect(heading && drawn && heading.x + heading.width <= drawn.x).toBe(true);
    });

    test("shows the controls' buttons inside a phone's first screen, the field left out", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(BASE);
        const bottom = await page
            .locator('.site-hero-panel')
            .first()
            .locator('.dk-actions')
            .evaluate((buttons) => buttons.getBoundingClientRect().bottom);
        // Where each block above the buttons ends, so a failure says which one grew.
        const ends = await page.evaluate(() =>
            [
                '.dk-site-header',
                'h1',
                '.dk-lead',
                '.site-hero-text > :last-child',
                '.site-hero-panel',
            ]
                .map((selector) => {
                    const box = document.querySelector(selector)?.getBoundingClientRect();
                    return `${selector} ${String(box?.top)} to ${String(box?.bottom)}`;
                })
                .join(', ')
        );
        expect(bottom, ends).toBeLessThan(844);
        await expect(page.locator('.site-hero-field').first()).toBeHidden();
        // Wider than a phone there is room for the field.
        await page.setViewportSize({ width: 820, height: 1180 });
        await expect(page.locator('.site-hero-field').first()).toBeVisible();
    });

    test("gives each page a tile with a preview and a short line, the whole tile its link named by the page's name first", async ({
        page,
    }) => {
        await page.goto(BASE);
        const cards = landingTiles(page);
        const pages = ROUTES.filter(({ nav }) => nav !== null);
        await expect(cards).toHaveCount(pages.length);
        for (const [index, { title, path, description }] of pages.entries()) {
            // A tile is named by its page's own title, its full name, where the site's navigation
            // keeps a short label.
            const name = title.split(' · ')[0] ?? '';
            const card = cards.nth(index);
            const link = card.getByRole('link');
            await expect(link).toHaveCount(1);
            await expect(link).toHaveAttribute('href', path);
            await expect(link).toHaveClass(/\bdk-row\b/);
            await expect(link).toHaveAccessibleName(new RegExp(`^${escaped(name)}\\s*,`));
            await expect(card.locator('.dk-row-title')).toHaveText(name);
            await expect(card).not.toContainText(description);
            await expect(card.locator('.site-page-preview')).toHaveAttribute('aria-hidden', 'true');
            await expect(card.locator('.site-page-preview')).toHaveClass(/\bdk-row-picture\b/);
            await expect(card.locator('.site-page-preview')).toBeVisible();
            // The drawing shows no words, so the tile shows none but those its name holds.
            await expect(card.locator('.site-page-preview')).toHaveText('');
        }
    });

    test("stands the tiles in full rows on a laptop's screen, and in one column on a phone", async ({
        page,
    }) => {
        await page.goto(BASE);
        const cards = landingTiles(page);
        for (const [width, many] of [
            [1280, true],
            [375, false],
        ] as const) {
            await page.setViewportSize({ width, height: 900 });
            const lefts = new Set(
                await cards.evaluateAll((all) =>
                    all.map((card) => Math.round(card.getBoundingClientRect().left))
                )
            );
            // On a laptop's screen they stand in full rows of more than one, none left alone
            // under the rest.
            if (many) {
                expect(lefts.size, String(width)).toBeGreaterThan(1);
                expect((await cards.count()) % lefts.size, String(width)).toBe(0);
            } else expect(lefts.size, String(width)).toBe(1);
        }
        // On a wide screen, tiles on one line start their previews and titles level.
        await page.setViewportSize({ width: 1280, height: 900 });
        const lines = await cards.evaluateAll((all) => {
            const box = (card: Element, selector: string) => {
                const found = card.querySelector(selector);
                if (found === null) throw new Error(`a tile holds no ${selector}`);
                return found.getBoundingClientRect();
            };
            const byLine = new Map<number, Set<string>>();
            for (const card of all) {
                const line = Math.round(card.getBoundingClientRect().top);
                const starts = byLine.get(line) ?? new Set();
                starts.add(
                    `${String(Math.round(box(card, '.dk-row-picture').top))} ${String(Math.round(box(card, '.dk-row-title').top))}`
                );
                byLine.set(line, starts);
            }
            return [...byLine.values()].map((starts) => ({ starts: starts.size }));
        });
        for (const { starts } of lines) expect(starts).toBe(1);
    });

    test('lists the pages beside the pieces under the tiles, each a row with a short line and no drawing', async ({
        page,
    }) => {
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(BASE);
            const at = String(width);
            const section = page.locator('section:has(> #in-the-kit)');
            const rows = section.locator('.site-pages ~ ul.dk-rows > li');
            await expect(rows, at).toHaveCount(3);
            for (const [index, file] of [
                'behavior/index.html',
                'together/index.html',
                'own-palette/index.html',
            ].entries()) {
                const route = ROUTES.find((each) => each.file === file);
                if (route === undefined || !('row' in route)) throw new Error(`no row for ${file}`);
                const name = route.title.split(' · ')[0] ?? '';
                const row = rows.nth(index);
                const link = row.getByRole('link');
                await expect(link, at).toHaveCount(1);
                await expect(link, at).toHaveAttribute('href', route.path);
                await expect(link, at).toHaveClass(/\bdk-row\b/);
                await expect(link, at).toHaveAccessibleName(new RegExp(`^${escaped(name)}\\s*,`));
                await expect(row.locator('.dk-row-title'), at).toHaveText(name);
                await expect(row.locator('.dk-row-detail'), at).toHaveText(route.row);
                expect(route.row.trim(), file).not.toBe('');
                await expect(row.locator('.dk-row-picture'), at).toHaveCount(0);
            }
            // The rows stand under the tiles, below the six pages of pieces.
            const [tiles, list] = await Promise.all(
                [section.locator('.site-pages'), section.locator('.site-pages ~ ul.dk-rows')].map(
                    (each) => each.boundingBox()
                )
            );
            expect(tiles && list && list.y >= tiles.y + tiles.height, at).toBe(true);
        }
    });

    test('reaches every page of the kit from its tiles or the rows under them', async ({
        page,
    }) => {
        await page.goto(BASE);
        const section = page.locator('section:has(> #in-the-kit)');
        const reached = await section
            .locator(':is(.site-pages, .site-pages ~ ul.dk-rows) > li > a')
            .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
        // The landing page is where a reader stands, the explainer is the hero's own action, as it
        // is the footer's on every page, the privacy page and the releases are the footer's
        // alone, and nothing leads to the page for an address the site does not have.
        const pages = ROUTES.filter(
            ({ path }) => ![BASE, ABOUT, PRIVACY, RELEASES, NOT_FOUND].includes(path)
        ).map(({ path }) => path);
        expect(reached).toEqual(pages);
    });

    test('makes the whole picture beside the heading one link to the controls, its controls still inert', async ({
        page,
    }) => {
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(BASE);
            const at = String(width);
            const demo = page.getByRole('figure', { name: /in the light and dark themes/ });
            const link = demo.getByRole('link');
            await expect(link, at).toHaveCount(1);
            await expect(link, at).toHaveAttribute('href', `${BASE}controls/`);
            await expect(demo.locator('.site-hero-panels'), at).toHaveAttribute('inert', '');
            // A tap anywhere on the picture, on a drawn button too, lands on the link.
            await demo.scrollIntoViewIfNeeded();
            const panels = await demo.locator('.site-hero-panels').boundingBox();
            const button = await demo.locator('.site-hero-panels button').first().boundingBox();
            if (!panels || !button) throw new Error(`${at}: no picture`);
            for (const [x, y] of [
                [panels.x + panels.width / 2, panels.y + panels.height / 2],
                [panels.x + 4, panels.y + 4],
                [button.x + button.width / 2, button.y + button.height / 2],
            ] as const) {
                expect(
                    await page.evaluate(
                        ([px, py]) =>
                            document.elementFromPoint(px, py)?.closest('a')?.getAttribute('href') ??
                            null,
                        [x, y] as const
                    ),
                    `${at} at ${String(x)}, ${String(y)}`
                ).toBe(`${BASE}controls/`);
            }
            // A tap just past each of the picture's rounded corners, inside its square box,
            // follows nothing. The picture is wholly in view, and each point lands on the figure,
            // something in it or its parent, so a point off screen cannot pass for one that misses.
            const past = await demo.evaluate((figure) => {
                const box = figure.getBoundingClientRect();
                const inView =
                    box.left >= 0 &&
                    box.top >= 0 &&
                    box.right <= innerWidth &&
                    box.bottom <= innerHeight;
                return {
                    inView,
                    corners: [
                        [box.left + 1, box.top + 1],
                        [box.right - 2, box.top + 1],
                        [box.left + 1, box.bottom - 2],
                        [box.right - 2, box.bottom - 2],
                    ].map(([x = 0, y = 0]) => {
                        const hit = document.elementFromPoint(x, y);
                        if (!hit) return 'nothing';
                        if (!figure.contains(hit) && hit !== figure.parentElement) {
                            return 'outside the figure';
                        }
                        return hit.closest('a')?.getAttribute('href') ?? null;
                    }),
                };
            });
            expect(past, at).toEqual({ inView: true, corners: [null, null, null, null] });
        }
        // The keyboard reaches the link after the hero's own actions and before the install
        // command, and the kit draws its ring around the whole figure, on the panels' corners,
        // in place of the link's own.
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto(BASE);
        const demo = page.getByRole('figure', { name: /in the light and dark themes/ });
        await page.getByRole('main').getByRole('link', { name: 'How design-kit works' }).focus();
        await page.keyboard.press('Tab');
        await expect(demo.getByRole('link')).toBeFocused();
        const ring = await demo.getByRole('link').evaluate((link) => {
            const after = getComputedStyle(link, '::after');
            const figure = link.closest('figure');
            const panels = figure?.querySelector('.site-hero-panels');
            if (!figure || !panels) throw new Error('expected the link in the figure');
            const drawn = getComputedStyle(figure);
            const box = figure.getBoundingClientRect();
            return {
                style: drawn.outlineStyle,
                width: parseFloat(drawn.outlineWidth),
                corners: drawn.borderTopLeftRadius === getComputedStyle(panels).borderTopLeftRadius,
                own: getComputedStyle(link).outlineStyle,
                position: after.position,
                around:
                    parseFloat(after.width) >= box.width - 1 &&
                    parseFloat(after.height) >= box.height - 1,
            };
        });
        expect(ring).toEqual({
            style: 'solid',
            width: expect.any(Number),
            corners: true,
            own: 'none',
            position: 'absolute',
            around: true,
        });
        expect(ring.width).toBeGreaterThan(0);
        await page.keyboard.press('Tab');
        await expect(page.getByRole('region', { name: 'The install command' })).toBeFocused();
        // A tap on a drawn button opens the controls.
        const button = await demo.locator('.site-hero-panels button').first().boundingBox();
        if (!button) throw new Error('no button in the picture');
        await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
        await expect(page).toHaveURL(`${BASE}controls/`);
    });

    test("draws the Page chrome tile's preview as a page framed by a bar at its top and at its foot, the accent in the top bar", async ({
        page,
    }) => {
        await page.goto(BASE);
        const preview = landingTiles(page)
            .filter({ has: page.locator(`a[href="${BASE}page-chrome/"]`) })
            .locator('.site-page-preview');
        const drawn = await preview.evaluate((picture) => {
            const probe = document.createElement('span');
            probe.style.background = 'var(--dk-accent)';
            picture.append(probe);
            const accent = getComputedStyle(probe).backgroundColor;
            probe.remove();
            const frame = picture.firstElementChild;
            const top = frame?.firstElementChild;
            const foot = frame?.lastElementChild;
            if (!frame || !top || !foot || top === foot) return undefined;
            const [box, upper, lower] = [frame, top, foot].map((each) =>
                each.getBoundingClientRect()
            );
            if (!box || !upper || !lower) return undefined;
            return {
                bars: frame.childElementCount,
                topAtTop: upper.top - box.top <= 3,
                footAtFoot: box.bottom - lower.bottom <= 3,
                across: upper.width >= box.width - 6 && lower.width >= box.width - 6,
                blank: lower.top - upper.bottom,
                accented: [...top.querySelectorAll('*')].some(
                    (inside) => getComputedStyle(inside).backgroundColor === accent
                ),
            };
        });
        expect(drawn).toEqual({
            bars: 2,
            topAtTop: true,
            footAtFoot: true,
            across: true,
            blank: expect.any(Number),
            accented: true,
        });
        // The middle is a blank page between the bars.
        expect(drawn?.blank ?? 0).toBeGreaterThan(16);
    });

    test("puts the footer's links, its line on what is counted and the build line in that order, each under the one before it", async ({
        page,
    }) => {
        for (const width of [1280, 390, 320]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/');
            const footer = page.locator('body > .dk-footer');
            const lines = footer.locator('> p');
            await expect(lines).toHaveCount(3);
            const line = lines.nth(2);
            await expect(line).toHaveClass('dk-footer-aside');
            await expect(line.getByRole('link')).toHaveAttribute(
                'href',
                `${SOURCE}/releases/tag/design-kit-v${PINNED}`
            );
            const [links, notice, build] = await Promise.all(
                [0, 1, 2].map((index) => lines.nth(index).boundingBox())
            );
            if (!links || !notice || !build) throw new Error('expected the footer to be drawn');
            for (const [above, below] of [
                [links, notice],
                [notice, build],
            ] as const) {
                expect(below.y).toBeGreaterThanOrEqual(above.y + above.height);
                expect(Math.round(below.x)).toBe(Math.round(above.x));
            }
        }
    });

    test('fits the build line on one line on a 390 wide phone at the usual text size', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        await page.goto('/');
        // Each line the text sets on starts a new row of boxes, so the rows' bottoms count its lines.
        const rows = await page
            .locator('body > .dk-footer > p.dk-footer-aside')
            .evaluate((line) => {
                const range = document.createRange();
                range.selectNodeContents(line);
                return new Set([...range.getClientRects()].map(({ bottom }) => Math.round(bottom)))
                    .size;
            });
        expect(rows).toBe(1);
    });

    test("keeps each dot in the footer's links with the link before it, so no wrapped line starts with one", async ({
        page,
    }) => {
        await page.goto('/');
        // Every phone width from the narrowest up, since where the row wraps moves with the width.
        for (let width = 320; width <= 480; width += 2) {
            await page.setViewportSize({ width, height: 900 });
            const starting = await page.evaluate(() => {
                const row = document.querySelector('body > .dk-footer > p');
                if (row === null) throw new Error('expected the footer to be drawn');
                const start = row.getBoundingClientRect().left;
                return [...row.querySelectorAll('[aria-hidden="true"]')].filter((dot) => {
                    const text = dot.firstChild;
                    if (!(text instanceof Text)) throw new Error('expected a dot drawn as text');
                    const at = text.data.indexOf('·');
                    const range = document.createRange();
                    range.setStart(text, at);
                    range.setEnd(text, at + 1);
                    return range.getBoundingClientRect().left - start < 1;
                }).length;
            });
            expect(starting, `${String(width)} wide`).toBe(0);
        }
    });
});
