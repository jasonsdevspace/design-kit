import { expect, test } from '@playwright/test';

import { LAYOUTS } from '../../design-kit/examples/pieces.js';

/*
 * The layouts page: the pictured content page, the stacks by their steps, a subject beside its
 * facts, the dark part and the hero.
 */

test.describe('the layouts page', () => {
    test("starts what every picture holds at one edge, and draws the content page's list with discs", async ({
        page,
    }) => {
        await page.goto('/layouts/');
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const drawn = await page.evaluate(() => ({
                // How far what comes first in each picture, its first heading or the picture of a
                // subject, starts from its frame's outer edge.
                starts: [...document.querySelectorAll('.site-state-pictured .site-copy')].map(
                    (copy) => {
                        const first = copy.querySelector(':is(h1, h2, .dk-subject > img)');
                        if (!first) return { name: 'a picture with no heading', start: NaN };
                        return {
                            name: first.textContent || first.getAttribute('alt'),
                            start: Math.round(
                                first.getBoundingClientRect().left -
                                    copy.getBoundingClientRect().left
                            ),
                        };
                    }
                ),
                markers: [...document.querySelectorAll('.site-copy .dk-page ul')].map(
                    (list) => getComputedStyle(list).listStyleType
                ),
            }));
            const at = `at ${String(width)}`;
            expect(drawn.starts.length, at).toBeGreaterThan(2);
            const first = drawn.starts[0]?.start ?? NaN;
            expect(
                drawn.starts.filter(({ start }) => !(Math.abs(start - first) <= 1)),
                at
            ).toEqual([]);
            expect(drawn.markers, at).toEqual(['disc', 'disc']);
        }
    });

    test('names each stack by its step, spaces it at that step, and draws a label over its value as a note', async ({
        page,
    }) => {
        await page.goto('/layouts/');
        const stacks = LAYOUTS.find(({ name }) => name === 'Stacks');
        if (!stacks) throw new Error('no stacks');
        for (const { name } of stacks.states) {
            const step = /(\d+(?:\.\d+)?)rem/.exec(name)?.[1];
            expect(step, `the step in ${name}`).toBeDefined();
            const gaps = await page
                .locator('.site-state', {
                    has: page.locator('.site-state-name', { hasText: name }),
                })
                .locator('.site-copy:not([inert]) > .dk-stack')
                .evaluate((stack) => {
                    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
                    const parts = [...stack.children];
                    return parts.slice(1).map((part, index) => {
                        const before = parts[index];
                        if (!before) return NaN;
                        return (
                            (part.getBoundingClientRect().top -
                                before.getBoundingClientRect().bottom) /
                            rem
                        );
                    });
                });
            expect(gaps.length, name).toBeGreaterThan(0);
            for (const gap of gaps) expect(gap, name).toBeCloseTo(Number(step), 2);
        }
        const pair = page
            .locator('.site-state', {
                has: page.locator('.site-state-name', { hasText: 'A label over its value' }),
            })
            .locator('.site-copy:not([inert]) > .dk-stack-pair');
        await expect(pair.locator('> :first-child')).toHaveClass(/\bdk-note\b/);
        await expect(pair.locator('> :last-child')).not.toHaveClass(/\bdk-note\b/);
    });

    test("starts what a pictured page opens with at the page's own inset, its copy keeping no room on its sides", async ({
        page,
    }) => {
        await page.goto('/layouts/');
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const drawn = await page.locator('.site-copy:has(> .dk-page)').evaluateAll((copies) =>
                copies.map((copy) => {
                    const held = copy.querySelector(':scope > .dk-page');
                    const first = held?.firstElementChild;
                    if (!held || !first) return { room: 'none', off: NaN };
                    const edge = copy.getBoundingClientRect().left + copy.clientLeft;
                    const inset = parseFloat(getComputedStyle(held).paddingInlineStart);
                    return {
                        room: getComputedStyle(copy).getPropertyValue('--site-copy-inline').trim(),
                        off: first.getBoundingClientRect().left - edge - inset,
                    };
                })
            );
            const at = `at ${String(width)}`;
            // The content page, and the subject's page on a wide screen and on a phone, each in both
            // themes.
            expect(drawn, at).toHaveLength(6);
            for (const { room, off } of drawn) {
                expect(room, at).toBe('0px');
                expect(off, at).toBeCloseTo(0, 1);
            }
        }
    });

    test('pictures a subject with its picture beside its facts, and above them on a phone', async ({
        page,
    }) => {
        await page.goto('/layouts/');
        // Where each subject's facts stand against its picture, and whether both fit its copy.
        const drawn = await page
            .locator('section:has(> #picture-beside-its-facts) .dk-subject')
            .evaluateAll((subjects) =>
                subjects.map((subject) => {
                    const picture = subject.querySelector('img')?.getBoundingClientRect();
                    const facts = subject.querySelector('.dk-stack')?.getBoundingClientRect();
                    if (picture === undefined || facts === undefined) return 'missing';
                    if (facts.left >= picture.right && Math.abs(facts.top - picture.top) < 2)
                        return 'beside';
                    return facts.top >= picture.bottom ? 'under' : 'neither';
                })
            );
        expect(drawn).toEqual(['beside', 'beside', 'under', 'under']);
    });

    test('keeps its dark part dark in both themes, and opens its panel in the colors of the page', async ({
        page,
    }) => {
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.goto('/layouts/');
            const parts = page.locator('section:has(> #dark-part) .dk-look-dark');
            await expect(parts).toHaveCount(2);
            const dark = (element: Element) => {
                const probe = element.appendChild(document.createElement('i'));
                probe.style.color = 'light-dark(rgb(255 255 255), rgb(0 0 0))';
                const color = getComputedStyle(probe).color;
                probe.remove();
                return color === 'rgb(0, 0, 0)';
            };
            expect(
                await parts.evaluateAll(
                    (all) => new Set(all.map((part) => getComputedStyle(part).backgroundColor)).size
                )
            ).toBe(1);
            for (const part of await parts.all()) expect(await part.evaluate(dark)).toBe(true);
            const live = page.locator('section:has(> #dark-part) .site-copy:not([inert])');
            const button = live.getByRole('button', { name: 'Color', exact: true });
            await button.focus();
            await page.keyboard.press('Enter');
            const panel = live.getByRole('group', { name: 'Filter by color' });
            await expect(panel).toBeVisible();
            expect(await panel.evaluate(dark), colorScheme).toBe(colorScheme === 'dark');
            await page.keyboard.press('Escape');
            await expect(button).toBeFocused();
            // Done at its end closes it too, for a visitor who cannot press outside it.
            await page.keyboard.press('Enter');
            await panel.getByRole('button', { name: 'Done' }).click();
            await expect(panel).toBeHidden();
            await expect(button).toBeFocused();
        }
    });

    test('gives the hero the one action the content page has, the accent button', async ({
        page,
    }) => {
        await page.goto('/layouts/');
        /** The accent links in both pictures of the layout that holds what the selector finds. */
        const actions = async (holder: string) => {
            const copies = page
                .locator('.site-state-pictured')
                .filter({ has: page.locator(holder) })
                .locator('.site-copy');
            await expect(copies, holder).toHaveCount(2);
            const found = copies.locator('a.dk-button.dk-button-accent');
            await expect(found, holder).toHaveCount(2);
            return found.allTextContents();
        };
        expect(await actions('.dk-band-hero')).toEqual(await actions('.dk-page > h1'));
    });
});
