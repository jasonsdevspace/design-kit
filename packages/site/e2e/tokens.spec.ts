import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { expect, type Locator, test } from '@playwright/test';

import { forceColors } from '../../design-kit/e2e/reflow.js';
import { SPACED } from '../../design-kit/e2e/spacing.js';
import { textSize } from '../../design-kit/e2e/text-size.js';
import { THEMES } from '../../design-kit/examples/palette.js';
import { FAMILIES, rolesIn } from '../src/tokens.js';
import { expectGrid, RELEASED } from './contrast.js';
import { OWN_PALETTE } from './pages.js';

/*
 * The tokens page: each color, spacing step and type step drawn as the value printed beside it, the
 * contrast grids in both themes, and the tables and disclosures at each width. The tests tagged
 * `@webkit` run in WebKit as well, whose project lists this file.
 */

test.describe('the tokens page', () => {
    test('draws each color role as a card, its light and dark swatches in the values it prints, in forced colors too', async ({
        page,
    }) => {
        for (const [colorScheme, forced] of [
            ['light', false],
            ['dark', false],
            ['light', true],
            ['dark', true],
        ] as const) {
            await page.emulateMedia({ colorScheme, forcedColors: 'none' });
            if (forced) await forceColors(page);
            const at = `${colorScheme}${forced ? ', forced colors' : ''}`;
            await page.goto('/tokens/');
            const cards = await page.locator('.site-roles > li').evaluateAll((all) => {
                const hex = (rgb: string) =>
                    `#${(rgb.match(/\d+/g) ?? [])
                        .slice(0, 3)
                        .map((channel) => Number(channel).toString(16).padStart(2, '0'))
                        .join('')}`;
                return all.map((card) => {
                    const name = card.querySelector('code')?.textContent ?? '';
                    const drawn = ['light', 'dark'].map((theme) => {
                        const swatch = card.querySelector(`.site-swatch.site-${theme}`);
                        return swatch ? hex(getComputedStyle(swatch).backgroundColor) : 'none';
                    });
                    const printed = ['light', 'dark'].map(
                        (theme) =>
                            card
                                .querySelector(`.site-role-${theme} code`)
                                ?.textContent.toLowerCase() ?? 'none'
                    );
                    // The light swatch is on the left and the dark on the right.
                    const [left = 0, right = 0] = ['light', 'dark'].map(
                        (theme) =>
                            card
                                .querySelector(`.site-swatch.site-${theme}`)
                                ?.getBoundingClientRect().left ?? 0
                    );
                    return { name, drawn, printed, ordered: left < right };
                });
            });
            expect(cards.length, at).toBeGreaterThan(10);
            expect(
                cards.filter(
                    ({ drawn, printed, ordered }) =>
                        !ordered || drawn[0] !== printed[0] || drawn[1] !== printed[1]
                ),
                at
            ).toEqual([]);
            expect(cards.every(({ name }) => name.startsWith('--dk-'))).toBe(true);
        }
    });

    test('names each hex value by its theme, the dark value under the dark swatch, or on its side on a phone', async ({
        page,
    }) => {
        // On a phone the swatches run down the card's start, beside the words, so each value
        // stands on the side its swatch does rather than under it.
        for (const [width, scale, under] of [
            [1280, 1, true],
            [390, 1, false],
            [390, 2, false],
        ] as const) {
            await page.setViewportSize({ width, height: 900 });
            await textSize(page, scale);
            await page.goto('/tokens/');
            const wrong = await page.locator('.site-roles > li').evaluateAll(
                (cards, below) =>
                    cards.flatMap((card) => {
                        const name = card.querySelector('code')?.textContent ?? '';
                        // The light value and swatch on the left, the dark ones on the right.
                        const left = (selector: string) =>
                            card.querySelector(selector)?.getBoundingClientRect().left ?? 0;
                        const right = (selector: string) =>
                            card.querySelector(selector)?.getBoundingClientRect().right ?? 0;
                        const sided =
                            right('.site-role-light') <= left('.site-role-dark') + 0.5 &&
                            left('.site-role-light') < left('.site-role-dark') &&
                            left('.site-swatch.site-light') < left('.site-swatch.site-dark');
                        const label = (theme: string) => {
                            const value = card.querySelector<HTMLElement>(`.site-role-${theme}`);
                            const swatch = card.querySelector(`.site-swatch.site-${theme}`);
                            if (!value || !swatch) return 'missing';
                            const box = value.getBoundingClientRect();
                            const under = swatch.getBoundingClientRect();
                            // Named by a word that is drawn, not one only a screen reader hears.
                            const word = value.querySelector('.site-role-theme');
                            const named =
                                word?.textContent.trim() ===
                                    (theme === 'light' ? 'Light' : 'Dark') &&
                                word.getBoundingClientRect().width > 1;
                            const placed = below
                                ? box.left >= under.left - 1 && box.right <= under.right + 1
                                : sided;
                            if (named && placed) return '';
                            return `${theme}${named ? '' : ' unnamed'}${placed ? '' : ' misplaced'}`;
                        };
                        const found = ['light', 'dark'].map(label).filter(Boolean);
                        return found.length === 0 ? [] : [`${name}: ${found.join(', ')}`];
                    }),
                under
            );
            expect(wrong, `${String(width)} at ${String(scale)}`).toEqual([]);
        }
    });

    test('draws each step of the spacing scale to size beside its name and value', async ({
        page,
    }) => {
        await page.goto('/tokens/');
        const steps = await page.locator('.site-spaces > li').evaluateAll((all) =>
            all.map((step) => {
                const name = step.querySelector('code')?.textContent ?? '';
                const value = step.querySelector('.site-space-value')?.textContent ?? '';
                const drawn = step.querySelector('.site-space-drawn')?.getBoundingClientRect();
                const probe = document.createElement('div');
                probe.style.width = `var(${name})`;
                document.body.append(probe);
                const wanted = probe.getBoundingClientRect().width;
                probe.remove();
                return {
                    name,
                    value,
                    sized:
                        drawn !== undefined && wanted > 0 && Math.abs(drawn.width - wanted) < 0.5,
                };
            })
        );
        // Every step the pinned sheet declares, in order from the first, which the sheet is asked
        // for by probing each name until one draws nothing.
        const declared = await page.evaluate(() => {
            const names: string[] = [];
            // An inline block, so a name the sheet does not declare leaves it no width at all.
            const probe = document.createElement('span');
            probe.style.display = 'inline-block';
            document.body.append(probe);
            for (let step = 1; step < 100; step += 1) {
                probe.style.width = `var(--dk-space-${String(step)})`;
                if (probe.getBoundingClientRect().width === 0) break;
                names.push(`--dk-space-${String(step)}`);
            }
            probe.remove();
            return names;
        });
        expect(declared.length).toBeGreaterThanOrEqual(6);
        expect(steps.map(({ name }) => name)).toEqual(declared);
        expect(steps.filter(({ sized, value }) => !sized || !/rem$/.test(value))).toEqual([]);
    });

    test('draws each spacing step as a bar on a line of its own, its ends square, at every width and twice the text size', async ({
        page,
    }) => {
        for (const scale of [1, 2]) {
            await textSize(page, scale);
            for (const width of [340, 390, 768, 1280]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto('/tokens/');
                // Wider than a phone at this text size, each step sets its name, then its value, then
                // its bar, and on a phone its bar, then its name and value.
                const wide = width > 768 * scale;
                const steps = await page.locator('.site-spaces > li').evaluateAll(
                    (all, after) =>
                        all.map((step) => {
                            const bar = step.querySelector('.site-space-drawn');
                            const room = step.querySelector('.site-space-room');
                            const name = step.querySelector('code');
                            const value = step.querySelector('.site-space-value');
                            if (!bar || !room || !name || !value) return null;
                            const box = bar.getBoundingClientRect();
                            const words = name.getBoundingClientRect();
                            const figure = value.getBoundingClientRect();
                            const style = getComputedStyle(bar);
                            const gap = Number.parseFloat(getComputedStyle(step).columnGap);
                            return {
                                // Whether the line holds the longest bar's room and the name.
                                fits:
                                    room.getBoundingClientRect().width + gap + words.width <=
                                    step.getBoundingClientRect().width,
                                top: step.getBoundingClientRect().top,
                                bottom: step.getBoundingClientRect().bottom,
                                left: box.left,
                                height: box.height,
                                // Beside the name, on its line, rather than above or under it.
                                beside:
                                    (after
                                        ? box.left >= figure.right && words.right <= figure.left
                                        : box.right <= words.left) &&
                                    box.bottom > words.top &&
                                    box.top < words.bottom,
                                under:
                                    Math.abs(words.left - box.left) < 0.5 &&
                                    words.top >= box.bottom,
                                square: style.borderRadius === '0px',
                            };
                        }),
                    wide
                );
                const at = `${String(width)} at text ${String(scale)}`;
                expect(steps.length, at).toBeGreaterThanOrEqual(6);
                expect(steps.includes(null), at).toBe(false);
                const drawn = steps.flatMap((step) => (step === null ? [] : [step]));
                const [first] = drawn;
                // Where the longest bar and a name are wider than the line, each name wraps under
                // its bar, starting where the bar does. At twice the text size the narrowest phone
                // here is such a line, and every width at the usual size holds both.
                if (width === 340 && scale === 2)
                    expect(
                        drawn.filter(({ fits }) => fits),
                        at
                    ).toEqual([]);
                if (scale === 1)
                    expect(
                        drawn.filter(({ fits }) => !fits),
                        at
                    ).toEqual([]);
                // One step to a line, each bar starting where the first does and as thick.
                expect(
                    drawn.slice(1).filter((step, index) => step.top < (drawn[index]?.bottom ?? 0)),
                    at
                ).toEqual([]);
                expect(
                    drawn.filter(
                        (step) =>
                            Math.abs(step.left - (first?.left ?? 0)) > 0.5 ||
                            Math.abs(step.height - (first?.height ?? 0)) > 0.5 ||
                            (step.fits ? !step.beside : !step.under) ||
                            !step.square
                    ),
                    at
                ).toEqual([]);
            }
        }
    });

    test("gives each theme a grid of every pairing's figure, each at or above what its color needs", async ({
        page,
    }) => {
        await page.goto('/tokens/');
        for (const theme of THEMES) {
            await expectGrid(
                page,
                `Contrast in the ${theme} theme, each ratio to 1, the least to spare first`,
                RELEASED,
                theme
            );
        }
    });

    test(
        'pins the grounds on a phone while the figures scroll past them, on a solid ground',
        { tag: '@webkit' },
        async ({ page }) => {
            await page.setViewportSize({ width: 390, height: 900 });
            await page.goto('/tokens/');
            for (const theme of THEMES) {
                const table = page.getByRole('table', {
                    name: `Contrast in the ${theme} theme, each ratio to 1, the least to spare first`,
                    exact: true,
                });
                await expect(table, theme).toHaveClass(/\bdk-table-pinned\b/);
                const read = () =>
                    table.evaluate((element) => {
                        const frame = element.parentElement?.getBoundingClientRect();
                        if (!frame) throw new Error('no frame');
                        return [...element.querySelectorAll('tbody tr')].map((row) => {
                            const head = row.querySelector('th[scope="row"]');
                            const cells = [...row.querySelectorAll('td')].map((cell) =>
                                cell.getBoundingClientRect()
                            );
                            // A translucent ground would be written with its alpha, as rgba().
                            const solid = /^rgb\(/.test(
                                getComputedStyle(head ?? element).backgroundColor
                            );
                            return {
                                headLeft: Math.round(head?.getBoundingClientRect().left ?? -1),
                                frameLeft: Math.round(frame.left),
                                solid,
                                firstShown: (cells[0]?.right ?? Infinity) <= frame.right + 0.5,
                                lastShown: (cells.at(-1)?.right ?? Infinity) <= frame.right + 0.5,
                            };
                        });
                    });
                const before = await read();
                expect(before.length, theme).toBeGreaterThan(1);
                expect(
                    before.filter(({ solid, firstShown }) => !solid || !firstShown),
                    theme
                ).toEqual([]);
                // The frame keeps room at its start for the widest pinned cell, so what it scrolls
                // into view stops clear of the pinned column.
                const room = await table.evaluate((element) => {
                    const frame = element.parentElement;
                    if (!frame) throw new Error('no frame');
                    const widest = Math.max(
                        ...[...element.querySelectorAll('tr > th:first-child')].map(
                            (cell) => cell.getBoundingClientRect().width
                        )
                    );
                    return (
                        Number.parseFloat(getComputedStyle(frame).scrollPaddingInlineStart) - widest
                    );
                });
                expect(room, theme).toBeGreaterThanOrEqual(0);
                // The frame holds more than it shows, so it scrolls, and scrolled to its far end the
                // last figures show while each row's ground still starts at the frame's edge.
                const scrolled = await table.evaluate((element) => {
                    const frame = element.parentElement;
                    if (!frame) throw new Error('no frame');
                    const overflows = frame.scrollWidth > frame.clientWidth;
                    frame.scrollLeft = frame.scrollWidth;
                    return { overflows, moved: frame.scrollLeft > 0 };
                });
                expect(scrolled, theme).toEqual({ overflows: true, moved: true });
                expect(
                    (await read()).filter(
                        ({ headLeft, frameLeft, lastShown }) => headLeft !== frameLeft || !lastShown
                    ),
                    theme
                ).toEqual([]);
            }
        }
    );

    test('fits each contrast grid to the column at 1280, with no scroll', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/tokens/');
        const frames = await page
            .locator('.dk-table-scroll:has(> .site-contrast-table)')
            .evaluateAll((all) => all.map((frame) => frame.scrollWidth - frame.clientWidth));
        expect(frames).toEqual([0, 0]);
    });

    test("holds each contrast grid's row heads to one line past a phone, its rows even, and lets a phone's and paper's wrap", async ({
        page,
    }) => {
        for (const path of ['/tokens/', OWN_PALETTE]) {
            for (const [width, media] of [
                [390, 'screen'],
                [768, 'screen'],
                [1024, 'screen'],
                [1280, 'screen'],
                [1280, 'print'],
            ] as const) {
                const wide = width > 768 && media === 'screen';
                await page.emulateMedia({ media });
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                const grids = await page
                    .locator('.dk-table-scroll:has(> .site-contrast-table)')
                    .evaluateAll((all) =>
                        all.map((frame) => {
                            const heads = [...frame.querySelectorAll('tbody th[scope="row"] code')];
                            return {
                                pinned: getComputedStyle(frame)
                                    .getPropertyValue('--dk-table-pinned-size')
                                    .trim(),
                                wrap: [
                                    ...new Set(
                                        heads.map((code) => getComputedStyle(code).whiteSpace)
                                    ),
                                ],
                                breaks: [
                                    ...new Set(
                                        heads.map((code) => {
                                            const wbr = code.querySelector('wbr');
                                            return wbr ? getComputedStyle(wbr).display : 'none';
                                        })
                                    ),
                                ],
                                // The lines each row head runs to, by the tops of its words.
                                lines: Math.max(
                                    ...heads.map((code) => {
                                        const range = document.createRange();
                                        range.selectNodeContents(code);
                                        return new Set(
                                            [...range.getClientRects()].map((rect) =>
                                                Math.round(rect.top)
                                            )
                                        ).size;
                                    })
                                ),
                                // The height of each row a ground heads, past the row of what
                                // each color needs, whose head is a word.
                                heights: [
                                    ...new Set(
                                        heads.map((code) =>
                                            Math.round(
                                                code.closest('tr')?.getBoundingClientRect()
                                                    .height ?? 0
                                            )
                                        )
                                    ),
                                ],
                            };
                        })
                    );
                expect(grids, path).toHaveLength(2);
                for (const { pinned, wrap, breaks, lines, heights } of grids) {
                    const where = `${path} at ${String(width)} on ${media}`;
                    if (wide) {
                        expect(lines, where).toBe(1);
                        expect(heights, where).toHaveLength(1);
                    } else {
                        expect(pinned, where).toBe('7.5rem');
                        expect(wrap, where).toEqual(['normal']);
                        expect(breaks, where).not.toContain('none');
                    }
                }
            }
        }
    });

    test.describe(() => {
        // The spacing a reader may set is a sheet of their own, which the page's policy would
        // refuse, so the policy is set aside for this test alone, as a reader's extension is.
        test.use({ bypassCSP: true });

        test(
            "keeps room at each contrast grid's start for its widest pinned ground on a phone and past it, under the spacing a reader may set too",
            { tag: '@webkit' },
            async ({ page }) => {
                const cases = ['/tokens/', OWN_PALETTE].flatMap((path) =>
                    [false, true].flatMap((spaced) =>
                        [320, 390, 768, 769, 1024, 1279, 1280].map((width) => ({
                            path,
                            spaced,
                            width,
                        }))
                    )
                );
                for (const { path, spaced, width } of cases) {
                    await page.setViewportSize({ width, height: 900 });
                    await page.goto(path);
                    if (spaced) await page.addStyleTag({ content: SPACED });
                    await page.evaluate(() => document.fonts.ready);
                    const rooms = await page
                        .locator('.dk-table-scroll:has(> .site-contrast-table)')
                        .evaluateAll((all) =>
                            all.map(
                                (frame) =>
                                    Number.parseFloat(
                                        getComputedStyle(frame).scrollPaddingInlineStart
                                    ) -
                                    Math.max(
                                        ...[...frame.querySelectorAll('tr > th:first-child')].map(
                                            (cell) => cell.getBoundingClientRect().width
                                        )
                                    )
                            )
                        );
                    expect(rooms, path).toHaveLength(2);
                    for (const room of rooms)
                        expect(
                            room,
                            `${path} at ${String(width)}${spaced ? ', spaced' : ''}`
                        ).toBeGreaterThanOrEqual(0);
                }
            }
        );
    });

    test("keeps each contrast grid's focus ring in view and clear of its pinned grounds at 320, in forced colors too", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 800 });
        for (const forcedColors of ['none', 'active'] as const) {
            await page.emulateMedia({ forcedColors });
            await page.goto('/tokens/');
            const frames = page.locator('.dk-table-scroll:has(> .site-contrast-table)');
            await expect(frames).toHaveCount(2);
            for (const frame of await frames.all()) {
                await frame.focus();
                const ring = await frame.evaluate((element) => {
                    const style = getComputedStyle(element);
                    const width = Number.parseFloat(style.outlineWidth);
                    const offset = Number.parseFloat(style.outlineOffset);
                    const box = element.getBoundingClientRect();
                    const outer = {
                        left: box.left - offset - width,
                        right: box.right + offset + width,
                    };
                    // A point on the ring at each side, which nothing of the frame's may cover.
                    const middle = box.top + box.height / 2;
                    const covered = [outer.left + width / 2, outer.right - width / 2].some((x) => {
                        const hit = document.elementFromPoint(x, middle);
                        return hit !== null && element.contains(hit);
                    });
                    return {
                        visible:
                            element.matches(':focus-visible') &&
                            style.outlineStyle !== 'none' &&
                            width > 0,
                        outside: offset >= 0,
                        inView: outer.left >= 0 && outer.right <= window.innerWidth,
                        covered,
                    };
                });
                expect(ring, forcedColors).toEqual({
                    visible: true,
                    outside: true,
                    inView: true,
                    covered: false,
                });
            }
        }
    });

    test("ends its tables at the column's edge on a wide screen, the scale's values starting at one place", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/tokens/');
        const edges = await page
            .locator('main section')
            .evaluateAll((sections) =>
                sections.flatMap((section) =>
                    [...section.querySelectorAll(':scope > .dk-table-scroll')].map(
                        (frame) =>
                            Math.round(section.getBoundingClientRect().right) -
                            Math.round(frame.getBoundingClientRect().right)
                    )
                )
            );
        expect(edges.length).toBeGreaterThan(1);
        expect(edges.filter((gap) => gap !== 0)).toEqual([]);
        const starts = await page
            .locator('.site-scale-table tbody tr > td:first-of-type')
            .evaluateAll((cells) =>
                cells.map((cell) => Math.round(cell.getBoundingClientRect().left))
            );
        expect(starts.length).toBeGreaterThan(1);
        expect(new Set(starts).size).toBe(1);
    });

    test('names the section of sizes, type and motion for what it holds, in its heading, its list entry and its tests', async ({
        page,
    }) => {
        await page.goto('/tokens/');
        await expect(page.locator('h2#scale')).toHaveText('Sizes, type and motion');
        await expect(
            page
                .getByRole('navigation', { name: 'On this page' })
                .locator('.dk-contents-list > ul > li > a[href="#scale"]')
        ).toHaveText('Sizes, type and motion');
        await expect(
            page.locator('section:has(> #scale) > .site-held > summary .dk-visually-hidden')
        ).toHaveText('What the tests check for Sizes, type and motion');
        await expect(page.locator('h3#layers')).toHaveText('Shadows, stacking and grounds');
        await expect(
            page.getByRole('table', { name: 'Every shadow, stack and ground', exact: true })
        ).toHaveCount(1);
    });

    test('starts the value of each spacing step, type step and table row at one place on a wide screen, its drawing after it', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/tokens/');
        // Every disclosure of the section open, so the rows inside one are laid out too.
        await page
            .locator('section:has(> #scale) details')
            .evaluateAll((all) => all.forEach((each) => each.toggleAttribute('open', true)));
        const placed = await page.locator('section:has(> #scale)').evaluate((section) => {
            const left = (element: Element | null) =>
                element === null ? -1 : Math.round(element.getBoundingClientRect().left);
            const right = (element: Element | null) =>
                element === null ? -1 : Math.round(element.getBoundingClientRect().right);
            const steps = [...section.querySelectorAll('.site-spaces > li, .site-type > li')].map(
                (step) => {
                    const name = step.querySelector(':scope > code');
                    const value = step.querySelector('.site-space-value, .site-type-value');
                    const drawn = step.querySelector('.site-space-room, .site-type-room');
                    return {
                        name: name?.textContent ?? '',
                        nameAt: left(name),
                        valueAt: left(value),
                        // The drawing starts after the value, on its line.
                        after: right(value) <= left(drawn),
                    };
                }
            );
            const rows = [...section.querySelectorAll('.site-scale-table tbody tr')].map((row) => {
                const name = row.querySelector('th code');
                return {
                    name: name?.textContent ?? '',
                    nameAt: left(name),
                    valueAt: left(row.querySelector('td code')),
                    after: true,
                };
            });
            return [...steps, ...rows];
        });
        expect(placed.length).toBeGreaterThan(20);
        const [first] = placed;
        expect(
            placed.filter(
                ({ nameAt, valueAt, after }) =>
                    nameAt !== first?.nameAt || valueAt !== first.valueAt || !after
            )
        ).toEqual([]);
    });

    test('shows the sizes set directly in their table and those worked out in a closed disclosure under it, with every token in the sheet on the page once', async ({
        page,
    }) => {
        await page.goto('/tokens/');
        // A size set directly is written in plain lengths, times and keywords alone, one per
        // theme or setting, with no function, no other token and no part of the screen.
        const PLAIN = /^(?:-?[\d.]+(?:rem|em|px|ms|s)?|auto|or)$/;
        const plain = (value: string) => value.split(' ').every((word) => PLAIN.test(word));
        const rowsOf = (table: Locator) =>
            table.locator('tbody tr').evaluateAll((rows) =>
                rows.map((row) => ({
                    name: row.querySelector('th code')?.textContent ?? '',
                    value: row.querySelector('td code')?.textContent ?? '',
                }))
            );
        const set = await rowsOf(
            page.getByRole('table', { name: 'Every other size', exact: true })
        );
        expect(set.length).toBeGreaterThan(5);
        expect(set.filter(({ value }) => !plain(value))).toEqual([]);
        expect(set.map(({ name }) => name)).toEqual(
            expect.arrayContaining(['--dk-field-height', '--dk-target', '--dk-measure'])
        );
        const disclosure = page.locator('section:has(> #scale) details.site-worked');
        await expect(disclosure).toHaveCount(1);
        await expect(disclosure).not.toHaveAttribute('open');
        await expect(disclosure.locator(':scope > summary')).toHaveText(
            'Sizes worked out from other tokens or the screen'
        );
        // Right under the table of sizes set directly.
        expect(
            await disclosure.evaluate(
                (details) =>
                    details.previousElementSibling
                        ?.querySelector(':scope > table')
                        ?.getAttribute('aria-labelledby') ?? ''
            )
        ).toBe('sizes-title');
        const worked = await rowsOf(
            disclosure.getByRole('table', {
                name: 'Every size worked out from other tokens or the screen',
                exact: true,
                includeHidden: true,
            })
        );
        expect(worked.length).toBeGreaterThan(5);
        expect(worked.filter(({ value }) => plain(value))).toEqual([]);
        expect(worked.map(({ name }) => name)).toEqual(
            expect.arrayContaining(['--dk-space-4-held', '--dk-safe-top', '--dk-band-right'])
        );
        // Every token the version's tokens sheet declares is on the page, and once.
        const sheet = readFileSync(
            createRequire(import.meta.url).resolve('design-kit-release/tokens.css'),
            'utf8'
        );
        const inSheet = [...RELEASED.keys()].filter((name) => sheet.includes(`${name}:`)).sort();
        const shown = (
            await page
                .locator(
                    [
                        '.site-role-name',
                        '.site-spaces > li > code',
                        '.site-type > li > code',
                        '.site-scale-table th[scope="row"] code',
                    ].join(', ')
                )
                .allTextContents()
        ).sort();
        expect(inSheet.length).toBeGreaterThan(50);
        expect(shown).toEqual(inSheet);
    });

    test('prints each value of the scale on one tidy line, with no run of spaces and none just inside its parentheses', async ({
        page,
    }) => {
        await page.goto('/tokens/');
        const values = await page
            .locator(
                'section:has(> #scale) :is(.site-space-value, .site-type-value, .site-scale-table td code)'
            )
            .allTextContents();
        expect(values.length).toBeGreaterThan(20);
        expect(values.filter((value) => /\s{2}|\n|\(\s|\s\)/.test(value))).toEqual([]);
    });

    test('sets each color card with its swatches beside its words on a phone, and in full rows wide', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        await page.goto('/tokens/');
        const narrow = await page.locator('.site-roles > li').evaluateAll((cards) =>
            cards.map((card) => {
                const swatches = card.querySelector('.site-role-swatches')?.getBoundingClientRect();
                const name = card.querySelector('.site-role-name')?.getBoundingClientRect();
                const values = card.querySelector('.site-role-values')?.getBoundingClientRect();
                if (!swatches || !name || !values) return 'missing';
                return swatches.right <= name.left && swatches.bottom >= values.bottom - 0.5
                    ? ''
                    : (card.querySelector('code')?.textContent ?? '');
            })
        );
        expect(narrow.length).toBeGreaterThan(10);
        expect(narrow.filter(Boolean)).toEqual([]);
        await page.setViewportSize({ width: 1280, height: 900 });
        // Four columns in every family's list, set where four fit, which its cards fill row by
        // row, so only a list's last row may hold fewer.
        const lists = await page.locator('.site-roles').evaluateAll((all) =>
            all.map((list) => {
                const tops = [...list.children].map((card) =>
                    Math.round(card.getBoundingClientRect().top)
                );
                return {
                    columns: getComputedStyle(list).gridTemplateColumns.split(' ').length,
                    rows: [...new Set(tops)].map(
                        (top) => tops.filter((each) => each === top).length
                    ),
                };
            })
        );
        expect(lists.length).toBeGreaterThan(1);
        expect(lists.map(({ columns }) => columns).filter((columns) => columns !== 4)).toEqual([]);
        expect(
            lists.filter(({ columns, rows }) =>
                rows.slice(0, -1).some((count) => count !== columns)
            )
        ).toEqual([]);
    });

    test("lists each family's colors under its own heading, in the sheet's order", async ({
        page,
    }) => {
        await page.goto('/tokens/');
        const drawn = await page.locator('section:has(> #color)').evaluate((section) =>
            [...section.children]
                .filter((child) => child.tagName === 'H3')
                .map((heading) => {
                    const list = heading.nextElementSibling;
                    return {
                        name: heading.textContent,
                        roles: list?.matches('ul.site-roles')
                            ? [...list.children].map((card) =>
                                  (card.querySelector('code')?.textContent ?? '').replace(
                                      /^--dk-/,
                                      ''
                                  )
                              )
                            : [],
                    };
                })
        );
        const declared = rolesIn(RELEASED).map(({ role }) => role);
        const expected = FAMILIES.map(({ name, roles }) => ({
            name,
            roles: declared.filter((role) => (roles as readonly string[]).includes(role)),
        })).filter(({ roles }) => roles.length > 0);
        expect(drawn).toEqual(expected);
        expect(await page.locator('section:has(> #color) > .site-roles').count()).toBe(
            expected.length
        );
    });

    test("ends the section of sizes, type and motion with its tests' disclosure, then the link back to the contents", async ({
        page,
    }) => {
        await page.goto('/tokens/');
        const last = page.locator('section:has(> #scale) > :last-child');
        await expect(last).toHaveClass(/\bdk-contents-back\b/);
        expect(
            await last.evaluate((block) => block.previousElementSibling?.matches('.site-held'))
        ).toBe(true);
    });
});
