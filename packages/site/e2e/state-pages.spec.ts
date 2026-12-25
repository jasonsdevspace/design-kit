import { expect, type Locator, type Page, test } from '@playwright/test';

import { sideways } from '../../design-kit/e2e/reflow.js';
import { textSize } from '../../design-kit/e2e/text-size.js';
import { HELD } from '../../design-kit/examples/held.js';
import { APP, CHROME, EXPLAINER, LAYOUTS, SKIP_LINK } from '../../design-kit/examples/pieces.js';
import { CONTROLS } from '../../design-kit/examples/states.js';
import { BASE, ROUTES, SOURCE } from '../src/routes.js';
import { outOfSight } from './drawn.js';
import { BUILT_AT } from './pages.js';
import { escaped } from './parts.js';

/*
 * What every page of states has around its cards: the links to each state, the files of the tests
 * that hold each section, the link back to the contents, and the opening each page and each section
 * has in common. The list of contents beside the cards, and the mark on the section in view, are in
 * `state-cards.spec.ts`.
 */

test.describe('the links to each state of a section', () => {
    const STATES = ROUTES.filter(({ nav, file }) => nav !== null && file !== 'tokens/index.html');
    for (const { path } of STATES) {
        test(`${path} lists each state of a section after its lead, and none for a section of one`, async ({
            page,
        }) => {
            await page.goto(path);
            const sections = await page
                .locator('main section:has(> .site-states)')
                .evaluateAll((all) =>
                    all.map((section) => {
                        const heading = section.querySelector(':scope > h2')?.textContent ?? '';
                        const states = [
                            ...section.querySelectorAll(':scope > .site-states h3.site-state-name'),
                        ]
                            .filter((name) => name.closest('[inert]') === null)
                            .map((name) => ({
                                name: name.textContent,
                                href: `#${name.closest('.site-state')?.id ?? ''}`,
                            }));
                        const listed = [
                            ...section.querySelectorAll(
                                ':scope > .site-lead + div.dk-contents > ul.site-state-links > li > a'
                            ),
                        ].map((link) => ({
                            name: link.textContent,
                            href: link.getAttribute('href'),
                        }));
                        return {
                            heading,
                            states: states.length > 1 ? states : [],
                            listed,
                            lists: section.querySelectorAll('.site-state-links').length,
                            label:
                                section
                                    .querySelector('.site-state-links')
                                    ?.getAttribute('aria-label') ?? null,
                        };
                    })
                );
            expect(sections.length, path).toBeGreaterThan(0);
            for (const { heading, states, listed, lists, label } of sections) {
                expect(listed, `${path} ${heading}`).toEqual(states);
                expect(lists, `${path} ${heading}`).toBe(states.length > 1 ? 1 : 0);
                expect(label, `${path} ${heading}`).toBe(
                    states.length > 1 ? `States of ${heading}` : null
                );
            }
        });
    }

    test("insets each link as the page's list of contents does, at the text size as it is and at twice it", async ({
        page,
    }) => {
        /** The room each link that matches keeps at its start and end, each pair once. */
        const insets = (selector: string) =>
            page.locator(selector).evaluateAll((links) => [
                ...new Set(
                    links.map((link) => {
                        const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(link);
                        return `${paddingInlineStart} ${paddingInlineEnd}`;
                    })
                ),
            ]);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(`${BASE}controls/`);
        for (const scale of [1, 2]) {
            await textSize(page, scale);
            const contents = await insets('main > nav.dk-contents .dk-contents-list > ul > li > a');
            expect(contents, `the list of contents at ${String(scale)}`).toHaveLength(1);
            expect(await insets('main section .site-state-links a'), String(scale)).toEqual(
                contents
            );
        }
    });

    for (const width of [390, 1280]) {
        test(`brings each Buttons state's card to the top when the keyboard follows its link, at ${width} wide`, async ({
            page,
        }) => {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(`${BASE}controls/`);
            const links = page.locator('#buttons ~ .dk-contents > .site-state-links a');
            for (const link of await links.all()) {
                const target = (await link.getAttribute('href')) ?? '';
                await link.focus();
                await page.keyboard.press('Enter');
                await expect(page).toHaveURL(new RegExp(`${target}$`));
                // The card's top edge shows, a step below the window's top, wherever its name sits.
                const { top, step } = await page.locator(target).evaluate((card) => ({
                    top: card.getBoundingClientRect().top,
                    step: parseFloat(getComputedStyle(card).scrollMarginTop),
                }));
                expect(step, target).toBeGreaterThan(0);
                expect(top, target).toBeGreaterThanOrEqual(0);
                expect(top, target).toBeLessThanOrEqual(step + 1);
            }
        });
    }
});

test.describe('what the tests check', () => {
    /**
     * The pages that show the kit's pieces, each section of which lists the tests that hold it:
     * every page in the site's menu but the landing page.
     */
    const SHOWN = ROUTES.filter(({ nav }) => nav !== null).map(({ path }) => path);

    test('lists under each section the files of the tests that hold it, and shows each group once', async ({
        page,
    }) => {
        const shown: string[] = [];
        for (const path of SHOWN) {
            await page.goto(path);
            const sections = page.locator('main > section:has(> h2)');
            expect(await sections.count(), path).toBeGreaterThan(0);
            for (const section of await sections.all()) {
                const group = (await section.locator('> h2').textContent()) ?? '';
                shown.push(group);
                const panel = section.locator('> details.site-held');
                await expect(panel, `${path} ${group}`).toHaveCount(1);
                const held = HELD[group as keyof typeof HELD];
                expect(held, `${path} ${group} is a group the tests are listed for`).toBeDefined();
                await expect(panel.locator('li > a')).toHaveText(held);
            }
        }
        expect(shown.toSorted()).toEqual(Object.keys(HELD).toSorted());
    });

    test('names each file the tests are in, and links it at the commit the page was built at', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const sha = BUILT_AT;
        expect(sha).toMatch(/^[0-9a-f]{40}$/);
        const panel = page.locator('section:has(> h2#buttons) > details.site-held');
        await panel.locator('> summary').click();
        await expect(panel.getByRole('link')).toHaveText(HELD.Buttons);
        for (const [index, file] of HELD.Buttons.entries()) {
            await expect(panel.getByRole('link').nth(index)).toHaveAttribute(
                'href',
                `${SOURCE}/blob/${sha}/packages/design-kit/${file}`
            );
        }
    });

    test('names the panel by its group for a screen reader, and keeps it closed until opened', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const panel = page.locator('section:has(> h2#buttons) > details.site-held');
        await expect(panel.locator('> summary')).toHaveAccessibleName(
            'What the tests check for Buttons'
        );
        await expect(page.locator('details.site-held[open]')).toHaveCount(0);
        await expect(panel.locator('li').first()).toBeHidden();
        await panel.locator('> summary').click();
        await expect(panel.locator('li').first()).toBeVisible();
    });
});

test.describe('the links back to the contents', () => {
    /** The pages of states and the tokens page, each of which lists its sections. */
    const LISTED = [
        '/tokens/',
        '/controls/',
        '/app-pieces/',
        '/layouts/',
        '/page-chrome/',
        '/explainer-pieces/',
    ];

    /**
     * Where the heading of the next section starts in the page, or after the last section where
     * the page's own footer after its main content starts, whatever the page has scrolled to. A section after
     * it with no heading of its own is an error, not a reason to measure the footer.
     */
    const nextAfter = (section: Locator) =>
        section.evaluate((block) => {
            let sibling = block.nextElementSibling;
            while (sibling && sibling.localName !== 'section') sibling = sibling.nextElementSibling;
            const next = sibling
                ? sibling.querySelector(':scope > h2')
                : document.querySelector('body > main + .dk-footer');
            if (!next) {
                throw new Error(
                    sibling
                        ? 'the section after this one has no heading of its own'
                        : 'no footer after the main content'
                );
            }
            return next.getBoundingClientRect().top + window.scrollY;
        });

    /** The room between a section's tests and its end while the link is hidden. */
    const roomAfterTests = (section: Locator) =>
        section.evaluate(
            (block) =>
                block.getBoundingClientRect().bottom -
                (block.querySelector(':scope > .site-held')?.getBoundingClientRect().bottom ?? 0)
        );

    /**
     * The link that ends a section, after its tests, which leads to the list of contents. The kit
     * keeps it in sight on a narrower screen, and on a wide one out of sight, taking no room, until
     * it has focus.
     */
    const backOf = async (section: Locator, name: string, width: number) => {
        const wrapper = section.locator(':scope > :last-child');
        await expect(wrapper, name).toHaveClass(/\bdk-contents-back\b/);
        expect(
            await wrapper.evaluate((block) => block.previousElementSibling?.matches('.site-held')),
            name
        ).toBe(true);
        const back = wrapper.getByRole('link', { includeHidden: true });
        await expect(back, name).toHaveCount(1);
        await expect(back, name).toHaveText('Back to contents');
        await expect(back, name).toHaveAttribute('href', '#contents');
        if (width < 1024) {
            // In sight before anything has focus, at a target's size.
            await expect(back, name).toBeVisible();
            const box = await back.boundingBox();
            expect(box?.width ?? 0, name).toBeGreaterThan(24);
            expect(box?.height ?? 0, name).toBeGreaterThanOrEqual(width <= 768 ? 44 : 24);
        } else {
            expect(await wrapper.evaluateAll(outOfSight), name).toEqual([true]);
        }
        return back;
    };

    /**
     * Reaches the link from the tests before it, as the keyboard does, and checks it is shown whole
     * at a target's size: on a wide screen on a line of its own, moving the next section down by
     * its line and the step before it, less any room that step took while hidden, and narrower as
     * tall as a link in the list, with nothing moved.
     */
    const reachBack = async (section: Locator, back: Locator, name: string, width: number) => {
        const before = await nextAfter(section);
        const room = await roomAfterTests(section);
        await section.locator('.site-held > summary').focus();
        await section.page().keyboard.press('Tab');
        await expect(back, name).toBeFocused();
        await expect(back, name).toBeInViewport({ ratio: 1 });
        const own = await back.boundingBox();
        if (!own) throw new Error(`${name}: no link back`);
        expect(own.width, name).toBeGreaterThan(24);
        expect(own.height, name).toBeGreaterThanOrEqual(width <= 768 ? 44 : 24);
        const after = await nextAfter(section);
        if (width >= 1024) {
            // Its ring clear of the tests above it and of what comes after it, and what comes
            // after it moved down by its wrapper's line and the step before it. The kit takes the
            // hidden wrapper and its step out of the flow, so it keeps no room while hidden, in a
            // section that is a container of its own as in any other.
            const [scrolled, ring, tests, line, step] = await back.evaluate((link) => {
                const { outlineWidth, outlineOffset } = getComputedStyle(link);
                const wrapper = link.parentElement;
                return [
                    window.scrollY,
                    parseFloat(outlineWidth) + parseFloat(outlineOffset),
                    link
                        .closest('section')
                        ?.querySelector(':scope > .site-held')
                        ?.getBoundingClientRect().bottom ?? Infinity,
                    wrapper
                        ? wrapper.getBoundingClientRect().height +
                          parseFloat(getComputedStyle(wrapper).marginBlockStart)
                        : 0,
                    wrapper ? parseFloat(getComputedStyle(wrapper).marginBlockStart) : 0,
                ];
            });
            expect(line, name).toBeGreaterThanOrEqual(own.height);
            expect(step, name).toBeGreaterThan(0);
            expect(room, `${name}, the room while hidden`).toBeCloseTo(0, 1);
            expect(after - before, name).toBeCloseTo(line - room, 1);
            expect(own.y - ring, name).toBeGreaterThanOrEqual(tests - 0.5);
            expect(own.y + own.height + ring + scrolled, name).toBeLessThanOrEqual(after + 0.5);
            return;
        }
        expect(after, name).toBeCloseTo(before, 1);
        const listed = await section
            .page()
            .getByRole('navigation', { name: 'On this page' })
            .getByRole('link')
            .first()
            .boundingBox();
        expect(Math.round(own.height), name).toBe(Math.round(listed?.height ?? -1));
    };

    for (const path of LISTED) {
        for (const width of [1280, 1024, 820, 390]) {
            test(`ends each section of ${path} at ${String(width)} with a link back to the contents after its tests, which the keyboard reaches`, async ({
                page,
            }) => {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                const at = `${path} at ${String(width)}`;
                const list = page
                    .getByRole('main')
                    .getByRole('navigation', { name: 'On this page' });
                await expect(list, at).toHaveAttribute('id', 'contents');
                const sections = await page.locator('main > section').all();
                expect(sections.length, at).toBeGreaterThan(0);
                for (const section of sections) {
                    const name = `${at} ${(await section.locator(':scope > h2').textContent()) ?? ''}`;
                    const back = await backOf(section, name, width);
                    await reachBack(section, back, name, width);
                    // It leads to the list and moves focus there, so the list's first link is the
                    // next stop. The address is cleared first, so it is this link that sets it.
                    await page.evaluate(() => {
                        history.replaceState(null, '', location.pathname);
                    });
                    await page.keyboard.press('Enter');
                    await expect(page, name).toHaveURL(/#contents$/);
                    await expect(list, name).toBeFocused();
                    await expect(list.locator('#contents-name'), name).toBeInViewport();
                    await page.keyboard.press('Tab');
                    await expect(list.getByRole('link').first(), name).toBeFocused();
                }
            });
        }
    }

    for (const path of LISTED)
        test(`gives each section of ${path} one link back to the contents at 390 and 1280, the one link back the keyboard reaches before the next section`, async ({
            page,
        }) => {
            for (const width of [390, 1280]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                const at = `${path} at ${String(width)}`;
                const sections = await page.locator('main > section').all();
                expect(sections.length, at).toBeGreaterThan(0);
                for (const section of sections) {
                    const name = `${at} ${(await section.locator(':scope > h2').textContent()) ?? ''}`;
                    // One in the accessibility tree, whichever wrapper the width shows.
                    await expect(
                        section.getByRole('link', { name: 'Back to contents', exact: true }),
                        name
                    ).toHaveCount(1);
                    // Tab from the section's last stop before the link until focus leaves the
                    // section, counting the links back it stops on.
                    await section.locator(':scope > .site-held > summary').focus();
                    let reached = 0;
                    let left = false;
                    for (let press = 0; press < 4 && !left; press += 1) {
                        await page.keyboard.press('Tab');
                        const [inside, back] = await section.evaluate((block) => {
                            const focused = document.activeElement;
                            return [
                                block.contains(focused),
                                focused?.matches('a[href="#contents"]') ?? false,
                            ];
                        });
                        left = !inside;
                        if (inside && back) reached += 1;
                    }
                    expect(left, name).toBe(true);
                    expect(reached, name).toBe(1);
                }
            }
        });

    test("runs the list of contents in two columns on a phone, each link a thumb's size", async ({
        page,
    }) => {
        for (const path of LISTED) {
            for (const width of [390, 768, 820]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                const at = `${path} at ${String(width)}`;
                const list = page
                    .getByRole('main')
                    .getByRole('navigation', { name: 'On this page' });
                const boxes = await list
                    .locator('.dk-contents-list > ul > li > a')
                    .evaluateAll((links) =>
                        links.map((link) => {
                            const { left, right, width, height } = link.getBoundingClientRect();
                            return { left: Math.round(left), right, width, height };
                        })
                    );
                const edge = await list.evaluate((nav) => nav.getBoundingClientRect().right);
                const columns = new Set(boxes.map(({ left }) => left)).size;
                // Two columns below 48rem, and one where the list has room beside nothing else.
                expect(columns, at).toBe(width <= 768 ? 2 : 1);
                // Each link keeps a thumb's size on a phone, and stays inside the list.
                const least = width <= 768 ? 44 : 24;
                const all = await list.getByRole('link').evaluateAll((links) =>
                    links.map((link) => {
                        const { right, width, height } = link.getBoundingClientRect();
                        return { right, width, height };
                    })
                );
                expect(
                    all.filter(({ width, height }) => width < least || height < least),
                    at
                ).toEqual([]);
                expect(
                    all.filter(({ right }) => right > edge + 0.5),
                    at
                ).toEqual([]);
                expect(await sideways(page), at).toBe(0);
            }
        }
    });

    test('keeps each entry of the tokens list with the groups under it in one column on a phone', async ({
        page,
    }) => {
        for (const width of [390, 768]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/tokens/');
            const split = await page.evaluate(() => {
                const list = document.querySelector('.dk-contents-list > ul');
                if (!list) return ['no list'];
                const middle =
                    list.getBoundingClientRect().left + list.getBoundingClientRect().width / 2;
                return [...list.children].flatMap((item) => {
                    const columns = new Set(
                        [...item.querySelectorAll('a')].map(
                            (link) => link.getBoundingClientRect().left < middle
                        )
                    );
                    return columns.size === 1
                        ? []
                        : [item.querySelector('a')?.textContent ?? 'an entry'];
                });
            });
            expect(split, String(width)).toEqual([]);
        }
    });
});

test.describe('the pages of states, each opened and each section led the same way', () => {
    /** Each page of states, by its address, and the sections it shows, in its order. */
    const PAGES = [
        { path: '/controls/', sections: CONTROLS },
        { path: '/app-pieces/', sections: APP },
        { path: '/layouts/', sections: LAYOUTS },
        { path: '/page-chrome/', sections: [SKIP_LINK, ...CHROME] },
        { path: '/explainer-pieces/', sections: EXPLAINER },
    ];

    test('opens every section with its lead, right under its heading', async ({ page }) => {
        for (const { path, sections } of PAGES) {
            await page.goto(path);
            // Every section on the page is one its list names, so one added outside the list,
            // and so with no lead of its own, fails too.
            expect(await page.locator('main > section > h2').allTextContents(), path).toEqual(
                sections.map(({ name }) => name)
            );
            for (const { name, lead } of sections) {
                const opening = page
                    .locator('main > section')
                    .filter({ has: page.getByRole('heading', { level: 2, name, exact: true }) })
                    .locator(':scope > h2 + p.site-lead');
                await expect(opening, `${path}: ${name}`).toHaveCount(1);
                expect(await opening.textContent(), `${path}: ${name}`).toMatch(
                    new RegExp(`^${escaped(lead)}(\\s|$)`)
                );
            }
        }
    });

    /** The closed disclosure each page of states keeps how to read it in. */
    const reading = (page: Page) => page.locator('body > main > details.site-reading');

    test('folds how to read a state, see it in the other theme and copy it into one closed disclosure after the lead and the contents', async ({
        page,
    }) => {
        for (const { path } of PAGES) {
            await page.goto(path);
            const disclosure = reading(page);
            await expect(disclosure, path).toHaveCount(1);
            await expect(disclosure, path).not.toHaveAttribute('open');
            // The lead, then the list of contents, then the disclosure, then the first section,
            // with no paragraph of the opening left outside it, the site's status line aside.
            expect(
                await disclosure.evaluate((details) => [
                    details.previousElementSibling?.matches('nav.dk-contents'),
                    details.previousElementSibling?.previousElementSibling?.matches('.dk-lead'),
                    details.nextElementSibling?.tagName,
                ]),
                path
            ).toEqual([true, true, 'SECTION']);
            await expect(
                page.locator('body > main > p:not(.dk-lead, [role="status"])'),
                path
            ).toHaveCount(0);
            const summary = disclosure.locator(':scope > summary');
            await expect(summary, path).toHaveText('How to read this page');
            await summary.click();
            await expect(disclosure, path).toHaveAttribute('open');
            const words = (await disclosure.locator(':scope > p').allTextContents())
                .join(' ')
                .replaceAll(/\s+/g, ' ');
            // What is live and what is a preview, in the page's own words where its states are
            // all pictures.
            expect(words, path).toContain(
                path === '/page-chrome/'
                    ? 'are live design-kit pieces, drawn in your theme, and its footer'
                    : 'Each state is shown live in your theme, marked Live, and as a preview in the other theme.'
            );
            expect(words, path).toContain(
                'To see the other theme live, choose it from Theme at the top of the page.'
            );
            expect(words, path).toContain(
                'Each state\u2019s name is followed by the class or attribute that makes it.'
            );
            expect(words, path).toContain(
                'The code at the foot of each state holds its markup, with its CSS or React where it has them, and Copy copies the one in view.'
            );
            // A screen reader hears the class or attribute by a word of its own, never as the
            // code, which is the name of the panel at the card's foot.
            const said = await page
                .locator('.site-state-attribute > .dk-visually-hidden')
                .allTextContents();
            expect(said.length, path).toBeGreaterThan(0);
            expect([...new Set(said)], path).toEqual(['Made with:']);
        }
    });

    test('reaches the disclosure by the keyboard after the list of contents, named by its summary', async ({
        page,
    }) => {
        for (const { path } of PAGES) {
            await page.goto(path);
            const links = await page
                .getByRole('main')
                .getByRole('navigation', { name: 'On this page' })
                .getByRole('link')
                .count();
            await page.keyboard.press('Tab');
            await expect(page.getByRole('link', { name: 'Skip to content' }), path).toBeFocused();
            await page.keyboard.press('Enter');
            for (let press = 0; press <= links; press += 1) await page.keyboard.press('Tab');
            const summary = reading(page).locator(':scope > summary');
            await expect(summary, path).toBeFocused();
            expect(await summary.evaluate((element) => element.textContent.trim()), path).toBe(
                'How to read this page'
            );
            await page.keyboard.press('Enter');
            await expect(reading(page), path).toHaveAttribute('open');
        }
    });

    test('starts the list of contents within the first screen of a phone', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        for (const { path } of PAGES) {
            await page.goto(path);
            const list = page.getByRole('main').getByRole('navigation', { name: 'On this page' });
            // Its name and its first row of links whole above the foot of the screen.
            const foot = await list.getByRole('link').first().boundingBox();
            if (!foot) throw new Error(`${path}: no list of contents`);
            expect(Math.round(foot.y + foot.height), path).toBeLessThanOrEqual(844);
        }
    });

    test("shows the first section's heading and state links in the first screen of a laptop, and the first card on the pages whose sections open short", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        /**
         * The pages whose first card starts in a laptop's first screen, its name and its class
         * whole in it and what the card shows under them starting in it.
         */
        const CARDED = ['/app-pieces/', '/layouts/', '/explainer-pieces/'];
        for (const { path } of PAGES) {
            await page.goto(path);
            const first = page.locator('main > section').first();
            const card = first.locator('.site-state').first();
            /** Each block that shows, by the edge that must be above the screen's foot. */
            const shown: (readonly [Locator, 'top' | 'bottom'])[] = [
                [first.locator(':scope > h2'), 'bottom'],
                ...((await first.locator('.site-state').count()) > 1
                    ? [
                          [
                              first.locator(':scope > .dk-contents > .site-state-links'),
                              'bottom',
                          ] as const,
                      ]
                    : []),
                ...(CARDED.includes(path)
                    ? ([
                          [card.locator(':scope > .site-state-head'), 'bottom'],
                          [card.locator(':scope > .site-state-head + *'), 'top'],
                      ] as const)
                    : []),
            ];
            for (const [each, edge] of shown) {
                await expect(each, path).toHaveCount(1);
                const at = await each.evaluate(
                    (element, side) => ({
                        named: [element.tagName.toLowerCase(), ...element.classList].join('.'),
                        edge: element.getBoundingClientRect()[side],
                    }),
                    edge
                );
                expect(Math.round(at.edge), `${path}: ${at.named} ${edge}`).toBeLessThan(800);
            }
        }
    });
});
