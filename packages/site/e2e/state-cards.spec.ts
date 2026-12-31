import { expect, type Page, test } from '@playwright/test';
import { parse } from 'yaml';

import { expectNoFindings } from '../../design-kit/e2e/audit.js';
import { forceColors } from '../../design-kit/e2e/reflow.js';
import { textSize } from '../../design-kit/e2e/text-size.js';
import { contrast } from '../../design-kit/examples/palette.js';
import { listedIn, SECTIONS } from '../src/classes.js';
import { ABOUT, BASE, ROUTES } from '../src/routes.js';
import { OWN_PALETTE } from './pages.js';
import { LINE, STATUS } from './parts.js';

/*
 * The card each state is drawn as: its name, its classes, its copies, its tabs of code and its copy
 * button. The list of sections beside the cards is held here too, with the mark on the one in view.
 */

test.describe('the state cards', () => {
    test("copies the block beside a copy button's state, and shows its other copy as a picture", async ({
        page,
        context,
    }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/controls/');
        const state = page.locator('.site-state', { hasText: 'A button that copies a block' });
        const button = state.locator('.site-copy:not([inert]) .dk-copy');
        await expect(button).toHaveAccessibleName('Copy install command');
        await button.click();
        await expect(button).toHaveAccessibleName('Copied install command');
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
            'npm install @jasonsdevspace/design-kit'
        );
        // Said on the line drawn beside the button, as the React shown attaches it, and not on
        // the page's own line, which the code blocks' buttons keep.
        await expect(state.locator(`.site-copy:not([inert]) .dk-copy + ${LINE}`)).toHaveText(
            'Copied.'
        );
        await expect(page.locator(STATUS)).toHaveText('');
        await expect(state.locator('.site-other .dk-copy')).toBeVisible();
    });

    /** The pages that draw states, each in its own card. */
    const STATED = [
        '/controls/',
        '/app-pieces/',
        '/layouts/',
        '/page-chrome/',
        '/explainer-pieces/',
    ];

    test('draws each state as one card: its name and attribute, its copies, then its code', async ({
        page,
    }) => {
        for (const path of STATED) {
            await page.goto(path);
            const wrong = await page.evaluate(() =>
                [...document.querySelectorAll<HTMLElement>('.site-state')].flatMap((card) => {
                    const name = card.querySelector('h3');
                    const attribute = card.querySelector('.site-state-attribute code');
                    const copies = card.querySelector('.site-copy');
                    const code = card.querySelector('details.site-code');
                    const style = getComputedStyle(card);
                    const before = (a: Element | null, b: Element | null) =>
                        a !== null &&
                        b !== null &&
                        (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
                    const good =
                        before(name, attribute) &&
                        before(attribute, copies) &&
                        before(copies, code) &&
                        parseFloat(style.borderTopWidth) > 0 &&
                        parseFloat(style.borderTopLeftRadius) > 0;
                    return good ? [] : [name?.textContent ?? 'a card with no name'];
                })
            );
            expect(wrong, path).toEqual([]);
        }
    });

    test('names each card by a heading under its section, which its live copy is named by', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const heading = page.getByRole('heading', { level: 3, name: 'An action', exact: true });
        await expect(heading).toBeVisible();
        await expect(page.getByRole('group', { name: 'An action', exact: true })).toHaveCount(1);
    });

    test('shows Markup and React as tabs, with one copy button for the tab shown', async ({
        page,
        context,
    }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        const card = page.locator('.site-state', {
            has: page.getByRole('heading', { name: 'An action', exact: true }),
        });
        const tabs = card.getByRole('tablist', { name: 'The code, An action' });
        const markup = tabs.getByRole('tab', { name: 'Markup' });
        const react = tabs.getByRole('tab', { name: 'React' });
        await expect(markup).toHaveAttribute('aria-selected', 'true');
        await expect(react).toHaveAttribute('aria-selected', 'false');
        await expect(card.getByRole('region', { name: 'Markup, An action' })).toBeVisible();
        await expect(card.getByRole('region', { name: 'React, An action' })).toBeHidden();
        await expect(card.locator('.dk-copy')).toHaveCount(1);
        // The tab names its block, so the block's own title is not drawn again under it.
        await expect(card.locator('.dk-code-title')).toHaveCount(2);
        expect(
            await card
                .locator('.dk-code-title')
                .evaluateAll((titles) =>
                    titles.filter((title) => title.getBoundingClientRect().height > 0)
                )
        ).toHaveLength(0);
        // The tabs pattern: one tab in the tab order, the arrows move the choice and the focus.
        expect(
            await tabs.getByRole('tab').evaluateAll((all) => all.map((tab) => tab.tabIndex))
        ).toEqual([0, -1]);
        await markup.focus();
        await page.keyboard.press('ArrowRight');
        await expect(react).toBeFocused();
        // The tab the arrow moved focus to keeps the ring, though its tabindex is -1.
        await expect(react).toHaveCSS('outline-style', 'solid');
        await expect(react).toHaveAttribute('aria-selected', 'true');
        await expect(card.getByRole('region', { name: 'React, An action' })).toBeVisible();
        await expect(card.getByRole('region', { name: 'Markup, An action' })).toBeHidden();
        await expect(card.getByRole('tabpanel')).toHaveAccessibleName('React');
        await page.keyboard.press('ArrowRight');
        await expect(markup).toBeFocused();
        await page.keyboard.press('End');
        await expect(react).toBeFocused();
        await page.keyboard.press('Home');
        await expect(markup).toBeFocused();
        await page.keyboard.press('ArrowLeft');
        await expect(react).toHaveAttribute('aria-selected', 'true');
        // The one button copies the block its tab shows.
        await card.getByRole('button', { name: 'Copy React, An action' }).click();
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
            await card.getByRole('region', { name: 'React, An action' }).textContent()
        );
    });

    test('leaves the browser its own shortcuts on a tab, such as going back', async ({ page }) => {
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        const markup = page.getByRole('tab', { name: 'Markup' }).first();
        await markup.focus();
        const passed = await page.evaluate(() => {
            const tab = document.activeElement;
            if (!tab) return [];
            return (['altKey', 'ctrlKey', 'metaKey'] as const).map((modifier) => {
                const event = new KeyboardEvent('keydown', {
                    key: 'ArrowLeft',
                    bubbles: true,
                    cancelable: true,
                    [modifier]: true,
                });
                tab.dispatchEvent(event);
                return !event.defaultPrevented;
            });
        });
        expect(passed).toEqual([true, true, true]);
        await expect(markup).toHaveAttribute('aria-selected', 'true');
    });

    test('names the button for the block it copied, when the tab changes as it copies', async ({
        page,
    }) => {
        // The clipboard answers only when the test says, as it would behind a permission prompt.
        await page.addInitScript(() => {
            const held: { resolve?: () => void } = {};
            Object.defineProperty(window, 'answerClipboard', { value: () => held.resolve?.() });
            Object.defineProperty(navigator, 'clipboard', {
                value: {
                    writeText: () =>
                        new Promise<void>((resolve) => {
                            held.resolve = resolve;
                        }),
                },
            });
        });
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        await page.getByRole('tab', { name: 'React' }).first().click();
        await page.evaluate(() => {
            (window as unknown as { answerClipboard: () => void }).answerClipboard();
        });
        await expect(page.locator(STATUS)).toHaveText('Copied.');
        // Read at once, before the button would say Copy again on its own: the words its name is
        // made of, the one shown and the name of what it copies.
        expect(
            await page
                .locator('.dk-copy')
                .first()
                .evaluate((button) =>
                    [...button.querySelectorAll('span:not([aria-hidden]):not(:has(span))')]
                        .map((part) => part.textContent)
                        .join(' ')
                )
        ).toBe('Copy React, An action');
    });

    test('has the button say Copy of the block a tab shows, after it copied the one before', async ({
        page,
        context,
    }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        const button = page.locator('.dk-copy').first();
        /** The button's name, read at once: the word shown, a space and the name of what it copies. */
        const name = () =>
            button.evaluate((copy) =>
                [...copy.querySelectorAll('span:not([aria-hidden]):not(:has(span))')]
                    .map((part) => part.textContent)
                    .join(' ')
            );
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        await expect(page.locator(STATUS)).toHaveText('Copied.');
        expect(await name()).toBe('Copied Markup, An action');
        await page.getByRole('tab', { name: 'React' }).first().click();
        expect(await name()).toBe('Copy React, An action');
        // Attached again, it still copies the block its tab shows.
        await button.click();
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
            await page.getByRole('region', { name: 'React, An action' }).textContent()
        );
        // A tab chosen by the arrow keys attaches it again too.
        await expect.poll(name).toBe('Copied React, An action');
        await page.getByRole('tab', { name: 'React' }).first().focus();
        await page.keyboard.press('ArrowLeft');
        await expect(page.getByRole('tab', { name: 'Markup' }).first()).toHaveAttribute(
            'aria-selected',
            'true'
        );
        expect(await name()).toBe('Copy Markup, An action');
    });

    test('gives a state with markup alone its block and copy button, with no tabs', async ({
        page,
    }) => {
        await page.goto('/explainer-pieces/');
        const card = page.locator('.site-state').first();
        await card.locator('summary').click();
        await expect(card.getByRole('tablist')).toHaveCount(0);
        await expect(card.locator('pre.dk-code')).toBeVisible();
        await expect(card.locator('.dk-copy')).toHaveCount(1);
    });

    /** The pages that list their sections, the tokens page among them. */
    const LISTED = ['/tokens/', ...STATED];

    test('lists the sections of each page inside its content, beside it wide and under its lead narrow', async ({
        page,
    }) => {
        for (const path of LISTED) {
            for (const width of [1280, 820, 390]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                const at = `${path} at ${String(width)}`;
                const list = page
                    .getByRole('main')
                    .getByRole('navigation', { name: 'On this page' });
                await expect(list, at).toBeVisible();
                // A thumb's size on a phone, and the strip's row on a wide screen.
                const short = await list
                    .getByRole('link')
                    .evaluateAll(
                        (links, least) =>
                            links.filter((link) => link.getBoundingClientRect().height < least)
                                .length,
                        width <= 768 ? 44 : 24
                    );
                expect(short, at).toBe(0);
                // The list comes right after the lead, then the rest of the opening, the paragraphs
                // or the disclosure of how to read the page, then a section, the first of them.
                expect(
                    await list.evaluate((nav) => {
                        const after: string[] = [];
                        let block = nav.nextElementSibling;
                        while (block !== null && block.tagName !== 'SECTION') {
                            after.push(block.tagName);
                            block = block.nextElementSibling;
                        }
                        return {
                            before: nav.previousElementSibling?.matches('.dk-lead'),
                            opening: after.every((tag) =>
                                ['P', 'DETAILS', 'NOSCRIPT'].includes(tag)
                            ),
                            stops: block?.tagName,
                        };
                    }),
                    at
                ).toEqual({ before: true, opening: true, stops: 'SECTION' });
                const targets = await list
                    .locator('.dk-contents-list > ul > li > a')
                    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
                const sections = await page
                    .locator('main > section > h2')
                    .evaluateAll((headings) => headings.map((heading) => `#${heading.id}`));
                expect(targets, at).toEqual(sections);
                const [nav, heading, lead] = await Promise.all(
                    [
                        list,
                        page.locator('body > main > h1'),
                        page.locator('body > main > .dk-lead'),
                    ].map((each) => each.boundingBox())
                );
                if (!nav || !heading || !lead) throw new Error(`${at}: no list, heading or lead`);
                if (width >= 1024) {
                    // Beside the content, at its side, its words starting level with the title.
                    expect(nav.x + nav.width, at).toBeLessThanOrEqual(heading.x);
                    const words = await list.locator('.dk-contents-list').boundingBox();
                    expect(Math.abs((words?.y ?? 0) - heading.y), at).toBeLessThanOrEqual(1);
                } else {
                    // Under the lead, before the rest of the opening and the first section.
                    expect(nav.y, at).toBeGreaterThanOrEqual(lead.y + lead.height);
                }
            }
        }
        for (const path of [BASE, ABOUT]) {
            await page.goto(path);
            await expect(page.getByRole('navigation', { name: 'On this page' }), path).toHaveCount(
                0
            );
        }
    });

    test('leads from the tokens list to the ids the explainer links to', async ({ page }) => {
        await page.goto('/tokens/');
        const targets = await page
            .getByRole('navigation', { name: 'On this page' })
            .locator('.dk-contents-list > ul > li > a')
            .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
        expect(targets).toEqual(['#color', '#contrast', '#scale', '#theme']);
    });

    test('names each group of sizes, type and motion under its entry in the tokens list, each leading to its heading', async ({
        page,
    }) => {
        for (const width of [1280, 390]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/tokens/');
            const at = String(width);
            const scale = page
                .getByRole('navigation', { name: 'On this page' })
                .getByRole('listitem')
                .filter({
                    has: page.getByRole('link', { name: 'Sizes, type and motion', exact: true }),
                });
            const groups = scale.getByRole('list').getByRole('link');
            const named = await groups.evaluateAll((links) =>
                links.map((link) => [link.textContent, link.getAttribute('href')])
            );
            const headings = await page
                .locator('#scale ~ h3')
                .evaluateAll((all) =>
                    all.map((heading) => [heading.textContent, `#${heading.id}`])
                );
            expect(
                headings.map(([name]) => name),
                at
            ).toEqual([
                'Spacing',
                'Type',
                'Radius',
                'Motion and waits',
                'Sizes',
                'Shadows, stacking and grounds',
            ]);
            expect(named, at).toEqual(headings);
            for (const [name, href] of named) {
                // Each link names a heading of the section of sizes, type and motion and no other.
                await expect(
                    page.locator(`section:has(> #scale) h3${href ?? ''}`),
                    `${at} ${String(name)}`
                ).toHaveCount(1);
                await page.goto('/tokens/');
                await groups.getByText(name ?? '', { exact: true }).click();
                await expect(page, `${at} ${String(name)}`).toHaveURL(new RegExp(`${href ?? ''}$`));
                await expect(page.locator(href ?? ''), `${at} ${String(name)}`).toBeInViewport();
            }
        }
    });

    test('makes the section list the next stop after the skip link', async ({ page }) => {
        for (const path of LISTED) {
            await page.goto(path);
            await page.keyboard.press('Tab');
            await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
            await page.keyboard.press('Enter');
            await page.keyboard.press('Tab');
            const focused = await page.evaluate(
                () => document.activeElement?.closest('nav')?.getAttribute('aria-labelledby') ?? ''
            );
            expect(focused, path).toBe('contents-name');
        }
    });

    test('starts the content column at the same place on every page with a list', async ({
        page,
    }) => {
        for (const width of [1280, 1024, 820, 390]) {
            await page.setViewportSize({ width, height: 900 });
            const starts: number[] = [];
            const gaps: number[] = [];
            for (const path of LISTED) {
                await page.goto(path);
                const [heading, lead] = await Promise.all(
                    [page.locator('body > main > h1'), page.locator('body > main > .dk-lead')].map(
                        (each) => each.boundingBox()
                    )
                );
                starts.push(Math.round(heading?.x ?? -1));
                gaps.push(Math.round((lead?.y ?? 0) - (heading?.y ?? 0) - (heading?.height ?? 0)));
            }
            expect(new Set(starts).size, String(width)).toBe(1);
            expect(new Set(gaps).size, String(width)).toBe(1);
            expect(gaps[0], String(width)).toBeLessThan(64);
        }
    });

    test('spaces each opening the same on a wide screen as on a narrow one', async ({ page }) => {
        for (const path of LISTED) {
            const spaced: number[] = [];
            for (const width of [1280, 820]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                spaced.push(
                    await page.evaluate(() => {
                        const heading = document
                            .querySelector('body > main > h1')
                            ?.getBoundingClientRect();
                        const lead = document
                            .querySelector('main > .dk-lead')
                            ?.getBoundingClientRect();
                        return Math.round((lead?.top ?? 0) - (heading?.bottom ?? 0));
                    })
                );
            }
            expect(spaced[0], path).toBe(spaced[1]);
        }
    });

    test('keeps the side list in sight on a wide but short window, each link reached by the keyboard', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 450 });
        await page.goto('/tokens/');
        await page.evaluate(() => {
            window.scrollTo(0, document.documentElement.scrollHeight / 2);
        });
        const words = page.locator('.dk-contents-list');
        const bottom = () =>
            words.evaluate((element) => Math.round(element.getBoundingClientRect().bottom));
        expect(await bottom()).toBeLessThanOrEqual(450);
        const scrolled = await page.evaluate(() => window.scrollY);
        const last = page.locator('.dk-contents-list > ul > li:last-child > a');
        await last.focus();
        await expect(last).toBeInViewport({ ratio: 1 });
        // Its focus ring in view too, clear of the list's scrolling edge.
        const clear = await last.evaluate((link) => {
            const { outlineWidth, outlineOffset } = getComputedStyle(link);
            const ring = parseFloat(outlineWidth) + parseFloat(outlineOffset);
            const edge = link.closest('.dk-contents-list')?.getBoundingClientRect().bottom ?? 0;
            return edge - link.getBoundingClientRect().bottom - ring;
        });
        expect(clear).toBeGreaterThanOrEqual(0);
        expect(await bottom()).toBeLessThanOrEqual(450);
        // The list scrolls to the link, and the page stays where it was.
        expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    });

    test('keeps the side list inside the content however short the window', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 300 });
        for (const path of LISTED) {
            await page.goto(path);
            // The page at its end, and the list, which scrolls on so short a window, at its own.
            await page.evaluate(() => {
                window.scrollTo(0, document.documentElement.scrollHeight);
                const words = document.querySelector('.dk-contents-list');
                words?.scrollTo(0, words.scrollHeight);
            });
            const [last, words, main] = await page.evaluate(() => [
                Math.round(
                    document
                        .querySelector('.dk-contents-list > ul > li:last-child')
                        ?.getBoundingClientRect().bottom ?? Infinity
                ),
                Math.round(
                    document.querySelector('.dk-contents-list')?.getBoundingClientRect().bottom ??
                        Infinity
                ),
                Math.round(document.querySelector('main')?.getBoundingClientRect().bottom ?? 0),
            ]);
            expect(last, path).toBeLessThanOrEqual(main);
            expect(words, path).toBeLessThanOrEqual(main);
        }
    });

    /**
     * How each link of a page's contents list draws, by where it leads: whether it is marked as
     * the reader's place, and whether it is in the text color at medium weight, against the muted
     * links, the text color read from the page's own token.
     */
    const listDrawn = (page: Page) =>
        page.locator('.dk-contents-list > ul > li > a').evaluateAll((links) => {
            const probe = document.createElement('span');
            probe.style.color = 'var(--dk-fg)';
            document.body.append(probe);
            const text = getComputedStyle(probe).color;
            probe.remove();
            return links.map((link) => {
                const { color, fontWeight } = getComputedStyle(link);
                return {
                    href: link.getAttribute('href'),
                    current: link.getAttribute('aria-current'),
                    strong: color === text && fontWeight === '500',
                };
            });
        });

    /**
     * Scrolls a page at once, not as the page's smooth scrolling would, until the heading a contents
     * link leads to is at the top of the window.
     */
    const scrollToSection = (page: Page, href: string) =>
        page.locator(href).evaluate((heading) => {
            heading.scrollIntoView({ block: 'start', behavior: 'instant' });
        });

    /** The links of the controls page's contents list, by where each leads. */
    const controlsTargets = (page: Page) =>
        page
            .locator('.dk-contents-list > ul > li > a')
            .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));

    test('marks the section in view in the side list, the mark moving as the page scrolls', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/controls/');
        const targets = await controlsTargets(page);
        expect(targets.length).toBeGreaterThan(4);
        const list = page.locator('.dk-contents-list');
        for (const href of [targets[2], targets[4], targets.at(-1)]) {
            if (href === undefined) throw new Error('expected a section to scroll to');
            await scrollToSection(page, href);
            await expect(list.locator(`a[href="${href}"]`), href).toHaveAttribute(
                'aria-current',
                'location'
            );
            // One link marked, the one of the section in view, and it alone drawn in the text
            // color at medium weight.
            expect(await listDrawn(page), href).toEqual(
                targets.map((each) => ({
                    href: each,
                    current: each === href ? 'location' : null,
                    strong: each === href,
                }))
            );
        }
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await expectNoFindings(page, { at: colorScheme });
        }
    });

    test('marks no section in the list on a phone, where it sits in the flow', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/controls/');
        const targets = await controlsTargets(page);
        const href = targets[2];
        if (href === undefined) throw new Error('expected a section to scroll to');
        await scrollToSection(page, href);
        // Two frames for an observer to answer the scroll, were one marking the list.
        await page.evaluate(
            () =>
                new Promise((done) => {
                    requestAnimationFrame(() => requestAnimationFrame(done));
                })
        );
        expect(await listDrawn(page)).toEqual(
            targets.map((each) => ({ href: each, current: null, strong: false }))
        );
        // The same place on a wide screen is marked, so the list above was not left unmarked by a
        // script that never ran.
        await page.setViewportSize({ width: 1280, height: 900 });
        await expect(page.locator('.dk-contents-list a[aria-current="location"]')).toHaveCount(1);
    });

    /**
     * The line a third of the way down what the window shows under the root's scroll padding,
     * which the section in view has passed.
     */
    const lineOf = (page: Page) =>
        page.evaluate(() => {
            const padding =
                parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) || 0;
            return Math.round(padding + (window.innerHeight - padding) / 3);
        });

    /** Scrolls a page at once so a point now at `y` in the window sits at `to` in it. */
    const scrollBy = (page: Page, y: number, to: number) =>
        page.evaluate((by) => {
            window.scrollBy({ top: by, behavior: 'instant' });
        }, y - to);

    /** Where a listed section starts and ends in the window, by the href of its link. */
    const sectionAt = (page: Page, href: string) =>
        page.locator(href).evaluate((heading) => {
            const box = heading.parentElement?.getBoundingClientRect();
            if (!box) throw new Error('expected the heading in a section');
            return { top: box.top, bottom: box.bottom };
        });

    test('marks the first section on load in a laptop window, where it crosses the line at the top of the page', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/controls/');
        const [first] = await controlsTargets(page);
        if (!first) throw new Error('expected a section to mark');
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
        expect((await sectionAt(page, first)).top).toBeLessThan(await lineOf(page));
        await expect(page.locator('.dk-contents-list a[aria-current="location"]')).toHaveAttribute(
            'href',
            first
        );
    });

    test('moves the mark to the section before once the page scrolls back above a section, and takes it off above the first', async ({
        page,
    }) => {
        // A laptop's window short enough that the line a third of the way down can sit above the
        // first section, which on a taller one already crosses it at the top of the page.
        await page.setViewportSize({ width: 1280, height: 700 });
        await page.goto('/controls/');
        const [first, , before, later] = await controlsTargets(page);
        if (!first || !before || !later) throw new Error('expected sections to scroll to');
        const marked = page.locator('.dk-contents-list a[aria-current="location"]');
        await scrollToSection(page, later);
        await expect(marked).toHaveAttribute('href', later);
        const line = await lineOf(page);
        // Back up until the line is in the room between the two sections, above the later one's
        // top, so the section before is the last whose top has passed it.
        const above = await sectionAt(page, before);
        const below = await sectionAt(page, later);
        expect(below.top - above.bottom).toBeGreaterThan(4);
        await scrollBy(page, (above.bottom + below.top) / 2, line);
        await expect(marked).toHaveAttribute('href', before);
        // On up into the section before, which takes the mark.
        await scrollBy(page, (await sectionAt(page, before)).bottom - 40, line);
        await expect(marked).toHaveAttribute('href', before);
        // On up into the first section, then above it, where nothing is marked.
        await scrollToSection(page, first);
        await expect(marked).toHaveAttribute('href', first);
        await scrollBy(page, (await sectionAt(page, first)).top, line + 40);
        await expect(marked).toHaveCount(0);
    });

    test('marks the last section at the foot of the page, not while the footer is only in part in sight', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 1600 });
        await page.goto('/controls/');
        const targets = await controlsTargets(page);
        const last = targets.at(-1);
        const marked = page.locator('.dk-contents-list a[aria-current="location"]');
        // Half the footer in sight, the line crossing a section before the last.
        await page.evaluate(() => {
            const footer = document.querySelector('body > footer');
            const end = document.documentElement.scrollHeight - window.innerHeight;
            window.scrollTo({
                top: end - (footer?.getBoundingClientRect().height ?? 0) / 2,
                behavior: 'instant',
            });
        });
        const line = await lineOf(page);
        const crossing = await page.locator('.dk-contents-list > ul > li > a').evaluateAll(
            (links, at) =>
                links
                    .find((link) => {
                        const box = document
                            .getElementById(link.getAttribute('href')?.slice(1) ?? '')
                            ?.parentElement?.getBoundingClientRect();
                        return box !== undefined && box.top <= at && box.bottom >= at;
                    })
                    ?.getAttribute('href'),
            line
        );
        expect(crossing).toBeDefined();
        expect(crossing).not.toBe(last);
        await expect(marked).toHaveAttribute('href', crossing ?? '');
        // At the foot of the page, the last.
        await page.evaluate(() => {
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
        });
        await expect(marked).toHaveAttribute('href', last ?? '');
    });

    test('keeps the marked link in sight inside a short side list, without moving the page', async ({
        page,
    }) => {
        // Short enough that the list scrolls within itself, as 600 is not for the controls page.
        await page.setViewportSize({ width: 1280, height: 450 });
        await page.goto('/controls/');
        const last = (await controlsTargets(page)).at(-1);
        const end = await page.evaluate(() => {
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
            return window.scrollY;
        });
        const link = page.locator(`.dk-contents-list a[href="${last ?? ''}"]`);
        await expect(link).toHaveAttribute('aria-current', 'location');
        // Inside the part of the list in sight, which the list's own scrolling clips, and the window.
        expect(
            await link.evaluate((element) => {
                const at = element.getBoundingClientRect();
                const seen = element.closest('.dk-contents-list')?.getBoundingClientRect();
                return (
                    seen !== undefined &&
                    at.top >= Math.max(seen.top, 0) &&
                    at.bottom <= Math.min(seen.bottom, window.innerHeight)
                );
            })
        ).toBe(true);
        expect(await page.evaluate(() => window.scrollY)).toBe(end);
    });

    test.describe(() => {
        // The page as it is served, but for one section whose id starts with a figure, as an id
        // may, which a selector made from the link's hash would refuse.
        test.beforeEach(async ({ page, baseURL }) => {
            const controls =
                ROUTES.find(({ file }) => file === 'controls/index.html')?.path ?? BASE;
            await page.route(new URL(controls, baseURL).href, async (route) => {
                const response = await route.fetch();
                const body = (await response.text())
                    .replace('id="stepper"', 'id="3-stepper"')
                    .replace('href="#stepper"', 'href="#3-stepper"');
                await route.fulfill({ response, body });
            });
        });

        test('marks a section whose id starts with a figure, and runs the rest of the script', async ({
            page,
        }) => {
            await page.setViewportSize({ width: 1280, height: 900 });
            await page.goto('/controls/');
            await expect(page.locator('h2#\\33 -stepper')).toHaveCount(1);
            await scrollToSection(page, '#\\33 -stepper');
            await expect(page.locator('.dk-contents-list a[href="#3-stepper"]')).toHaveAttribute(
                'aria-current',
                'location'
            );
            // The copy buttons, which the script adds after it marks the list.
            await expect(page.locator('main .site-code .dk-copy').first()).toBeAttached();
        });
    });

    test('takes the mark off the list when a wide window narrows to a phone', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/controls/');
        const targets = await controlsTargets(page);
        const href = targets[2];
        if (href === undefined) throw new Error('expected a section to scroll to');
        await scrollToSection(page, href);
        await expect(page.locator('.dk-contents-list a[aria-current]')).toHaveCount(1);
        await page.setViewportSize({ width: 390, height: 844 });
        await expect(page.locator('.dk-contents-list a[aria-current]')).toHaveCount(0);
    });

    test.describe(() => {
        test.use({ javaScriptEnabled: false });

        test('draws the side list as it is with no script, wherever the page is', async ({
            page,
        }) => {
            await page.setViewportSize({ width: 1280, height: 900 });
            await page.goto('/controls/');
            const targets = await controlsTargets(page);
            const href = targets[2];
            if (href === undefined) throw new Error('expected a section to scroll to');
            await scrollToSection(page, href);
            expect(await listDrawn(page)).toEqual(
                targets.map((each) => ({ href: each, current: null, strong: false }))
            );
        });
    });

    test("lines the list's text up with the column edge, and sets each tests panel by its section", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/controls/');
        const [label, brand] = await Promise.all(
            [page.locator('#contents-name'), page.locator('.dk-site-brand')].map((each) =>
                each.evaluate((element) => {
                    const range = document.createRange();
                    range.selectNodeContents(element);
                    return Math.round(range.getBoundingClientRect().left);
                })
            )
        );
        expect(label).toBe(brand);
        const gaps = await page.locator('main > section > .site-held').evaluateAll((panels) =>
            panels.flatMap((panel) => {
                const before = panel.previousElementSibling?.getBoundingClientRect();
                const next = panel.parentElement?.nextElementSibling
                    ?.querySelector('h2')
                    ?.getBoundingClientRect();
                const box = panel.getBoundingClientRect();
                if (!before || !next) return [];
                return [{ above: box.top - before.bottom, below: next.top - box.bottom }];
            })
        );
        expect(gaps.length).toBeGreaterThan(0);
        expect(gaps.filter(({ above, below }) => above >= below)).toEqual([]);
    });

    test("sets a state's copies side by side by the card's own width, the live copy first when they stack", async ({
        page,
    }) => {
        for (const path of STATED) {
            for (const scheme of ['light', 'dark'] as const) {
                await page.emulateMedia({ colorScheme: scheme });
                for (const width of [390, 768, 1280]) {
                    await page.setViewportSize({ width, height: 900 });
                    await page.goto(path);
                    // A state drawn alone has no other copy to stand beside.
                    const out = await page.evaluate(() =>
                        [...document.querySelectorAll('.site-state:not(.site-state-alone)')].map(
                            (state) => {
                                const live = state.querySelector('.site-copy:not(.site-other)');
                                const other = state.querySelector('.site-other');
                                const room = state.querySelector('.site-state-copies');
                                const [a, b] = [live, other].map((copy) =>
                                    copy?.getBoundingClientRect()
                                );
                                const name =
                                    state.querySelector('.site-state-name')?.textContent ?? '';
                                if (!a || !b || !room || !live)
                                    return { name, side: false, live: false, fits: 0, free: false };
                                // The width a copy's own content would have beside the other, from
                                // the room's padding and gap and the copy's padding and edges.
                                const space = getComputedStyle(room);
                                const copy = getComputedStyle(live);
                                const inner =
                                    room.clientWidth -
                                    parseFloat(space.paddingLeft) -
                                    parseFloat(space.paddingRight) -
                                    parseFloat(space.columnGap);
                                const edges =
                                    parseFloat(copy.paddingLeft) +
                                    parseFloat(copy.paddingRight) +
                                    parseFloat(copy.borderLeftWidth) +
                                    parseFloat(copy.borderRightWidth);
                                const rem = parseFloat(
                                    getComputedStyle(document.documentElement).fontSize
                                );
                                return {
                                    name,
                                    side: a.top === b.top,
                                    live: a.left < b.left || a.bottom <= b.top,
                                    fits: (inner / 2 - edges) / rem,
                                    // A card that is neither wide nor a picture of an app's frame
                                    // is set by the 18rem a phone draws a copy at alone.
                                    free:
                                        state.closest('.site-states-wide') === null &&
                                        state.querySelector(
                                            '.site-copy > :is(.dk-app, .dk-tabbar-page, .dk-tabbar)'
                                        ) === null,
                                };
                            }
                        )
                    );
                    const at = `${path} at ${String(width)} in ${scheme}`;
                    // Side by side wherever each copy keeps the 18rem a phone draws it at, and
                    // stacked, the live copy first, while side by side light is on the left.
                    const wrong = out
                        .filter(
                            ({ side, live, fits, free }) =>
                                (free && side !== fits >= 18) ||
                                live !== (side ? scheme === 'light' : true)
                        )
                        .map(({ name, side }) => `${name}, ${side ? 'side by side' : 'stacked'}`);
                    expect(wrong, at).toEqual([]);
                    if (path === '/controls/' && width === 768)
                        expect(
                            out.every(({ side }) => side),
                            at
                        ).toBe(true);
                }
            }
        }
    });

    test("keeps an app's frame picture at least 20rem wide, stacking its copies until both fit", async ({
        page,
    }) => {
        for (const width of [390, 768, 800, 1024, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/app-pieces/');
            const out = await page.evaluate(() =>
                [...document.querySelectorAll('.site-state')].flatMap((state) => {
                    const frames = [
                        ...state.querySelectorAll('.site-copy > :is(.dk-app, .dk-tabbar-page)'),
                        ...state.querySelectorAll('.site-copy > .dk-tabbar'),
                    ];
                    const [a, b] = [...state.querySelectorAll('.site-copy')].map((copy) =>
                        copy.getBoundingClientRect()
                    );
                    if (frames.length === 0 || !a || !b) return [];
                    return [
                        {
                            name: state.querySelector('.site-state-name')?.textContent ?? '',
                            side: a.top === b.top,
                            narrowest: Math.min(
                                ...frames.map((frame) => frame.getBoundingClientRect().width)
                            ),
                        },
                    ];
                })
            );
            expect(out.length).toBeGreaterThan(0);
            for (const { name, side, narrowest } of out) {
                if (side)
                    expect(narrowest, `${name} at ${String(width)}`).toBeGreaterThanOrEqual(320);
            }
            // At 1280 the cards have room for both, and at 768 they stack rather than squeeze.
            if (width === 1280) expect(out.every(({ side }) => side)).toBe(true);
            if (width === 768) expect(out.some(({ side }) => side)).toBe(false);
        }
    });

    test('ends each copy under what it holds rather than stretching it to the copy beside it', async ({
        page,
    }) => {
        for (const path of STATED) {
            for (const width of [768, 1280]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(path);
                // A picture's box is measured once it has loaded.
                await page.waitForFunction(() =>
                    [...document.images].every((image) => image.complete)
                );
                const stretched = await page.evaluate(() =>
                    [...document.querySelectorAll('.site-copy')].flatMap((copy) => {
                        const style = getComputedStyle(copy);
                        const ends = [...copy.children].flatMap((part) => {
                            const box = part.getBoundingClientRect();
                            if (box.height === 0) return [];
                            return [box.bottom + parseFloat(getComputedStyle(part).marginBottom)];
                        });
                        const foot =
                            copy.getBoundingClientRect().bottom -
                            parseFloat(style.paddingBottom) -
                            parseFloat(style.borderBottomWidth);
                        // A copy with nothing drawn in it has nothing to end under.
                        if (ends.length === 0) return [];
                        return foot - Math.max(...ends) > 1
                            ? [copy.closest('.site-state')?.querySelector('h3')?.textContent ?? '']
                            : [];
                    })
                );
                expect(stretched, `${path} at ${String(width)}`).toEqual([]);
            }
        }
    });

    test("sets the sheet's preview on its frame's floor in both themes", async ({ page }) => {
        for (const scheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme: scheme });
            for (const width of [390, 768, 1280]) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto('/controls/');
                const gap = await page.locator('.site-other .dk-dialog-sheet').evaluate((sheet) => {
                    const copy = sheet.closest('.site-copy');
                    if (!copy) return Infinity;
                    return (
                        copy.getBoundingClientRect().bottom -
                        parseFloat(getComputedStyle(copy).borderBottomWidth) -
                        sheet.getBoundingClientRect().bottom
                    );
                });
                expect(Math.abs(gap), `${String(width)} in ${scheme}`).toBeLessThanOrEqual(0.5);
            }
        }
    });

    test("sets each card's title lighter than its section's heading", async ({ page }) => {
        for (const path of STATED) {
            await page.goto(path);
            const heavier = await page.evaluate(() =>
                [...document.querySelectorAll('.site-state-name')].flatMap((name) => {
                    const heading = name.closest('section')?.querySelector(':scope > h2');
                    if (!heading) return [name.textContent];
                    const weight = (element: Element) =>
                        parseFloat(getComputedStyle(element).fontWeight);
                    return weight(name) < weight(heading) ? [] : [name.textContent];
                })
            );
            expect(heavier, path).toEqual([]);
        }
    });

    test("sets each chip under its state's name, at its start, on a phone and a wide screen", async ({
        page,
    }) => {
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            for (const path of [...STATED, OWN_PALETTE]) {
                await page.goto(path);
                const beside = await page.evaluate(() =>
                    [...document.querySelectorAll('.site-state-head')].flatMap((head) => {
                        const name = head.querySelector('.site-state-name');
                        const chip = head.querySelector('.site-state-attribute');
                        if (!name || !chip) return ['a head with no name or no chip'];
                        const [above, below] = [name, chip].map((each) =>
                            each.getBoundingClientRect()
                        );
                        return above &&
                            below &&
                            below.top >= above.bottom &&
                            below.left === above.left
                            ? []
                            : [name.textContent];
                    })
                );
                expect(beside, `${path} at ${String(width)}`).toEqual([]);
            }
        }
    });

    test('draws the other classes a state is made with as plain text, at 4.5 to 1 on its card in both themes', async ({
        page,
    }) => {
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            for (const path of [...STATED, OWN_PALETTE]) {
                await page.goto(path);
                const lists = await page.evaluate(() => {
                    // A color as the browser draws it, read back from a canvas, as hex and alpha.
                    const context = document.createElement('canvas').getContext('2d', {
                        willReadFrequently: true,
                    });
                    if (!context) throw new Error('expected a canvas to read colors on');
                    const drawn = (color: string) => {
                        context.clearRect(0, 0, 1, 1);
                        context.fillStyle = color;
                        context.fillRect(0, 0, 1, 1);
                        const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(0, 0, 1, 1).data;
                        const hex = `#${[r, g, b].map((part) => part.toString(16).padStart(2, '0')).join('')}`;
                        return { hex, alpha: a, opaque: a === 255 };
                    };
                    return [...document.querySelectorAll('.site-state-with + code')].map((list) => {
                        const style = getComputedStyle(list);
                        // The muted color where the list is, read on a probe in its own card.
                        const card = list.closest('.site-state') ?? document.body;
                        const probe = card.appendChild(document.createElement('span'));
                        probe.style.color = 'var(--dk-muted)';
                        const muted = drawn(getComputedStyle(probe).color).hex;
                        probe.remove();
                        // The first opaque ground at or above the list.
                        let ground = '';
                        for (
                            let at: Element | null = list;
                            at && ground === '';
                            at = at.parentElement
                        ) {
                            const back = drawn(getComputedStyle(at).backgroundColor);
                            if (back.opaque) ground = back.hex;
                        }
                        return {
                            words: list.textContent,
                            framed:
                                parseFloat(style.borderTopWidth) > 0 ||
                                parseFloat(style.paddingLeft) > 0 ||
                                drawn(style.backgroundColor).alpha > 0,
                            color: drawn(style.color).hex,
                            muted,
                            ground,
                        };
                    });
                });
                expect(lists.length, path).toBeGreaterThan(0);
                for (const { words, framed, color, muted, ground } of lists) {
                    const where = `${colorScheme}, ${path}, ${words}`;
                    expect(framed, where).toBe(false);
                    expect(color, where).toBe(muted);
                    expect(ground, where).not.toBe('');
                    expect(contrast(color, ground), where).toBeGreaterThanOrEqual(4.5);
                }
            }
        }
    });

    test("lists only an App frame card's own classes, and nowhere the class that hides words", async ({
        page,
    }) => {
        const frame = SECTIONS.get('app-frame');
        expect(frame).toBeDefined();
        await page.goto('/app-pieces/');
        const lists = await page
            .locator('main > section:has(> h2#app-frame) .site-state-with + code')
            .allTextContents();
        expect(lists.length).toBeGreaterThan(0);
        for (const list of lists) {
            for (const name of list.split(/\s+/))
                expect(frame && listedIn(frame, name), `${name} in ${list}`).toBe(true);
        }
        for (const path of [...STATED, OWN_PALETTE]) {
            await page.goto(path);
            const all = await page.locator('.site-state-with + code').allTextContents();
            expect(all.join(' ').split(/\s+/), path).not.toContain('dk-visually-hidden');
        }
    });

    test("keeps a wrapped chip's edges and padding on each line, and its lines apart, at 390 wide", async ({
        page,
        browserName,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        // A chip long enough to wrap on a phone, at the usual text size and, where the browser
        // lets a test set it, at twice that.
        const chip = page
            .locator('.site-state-attribute > code:first-of-type')
            .filter({ hasText: /^class="dk-button-grid dk-button-grid-tall"$/ });
        for (const scale of browserName === 'chromium' ? [1, 2] : [1]) {
            await page.goto('/app-pieces/');
            if (scale !== 1) await textSize(page, scale);
            await expect(chip).toHaveCount(1);
            const drawn = await chip.evaluate((code) => {
                const style = getComputedStyle(code);
                const lines = [...code.getClientRects()];
                return {
                    lines: lines.length,
                    cloned:
                        style.boxDecorationBreak === 'clone' ||
                        style.getPropertyValue('-webkit-box-decoration-break') === 'clone',
                    // The room between each line's frame and the frame of the line under it.
                    apart: Math.min(
                        ...lines.slice(1).map((line, at) => line.top - (lines[at]?.bottom ?? 0))
                    ),
                };
            });
            const where = `at ${String(scale)} times the text size`;
            expect(drawn.lines, where).toBeGreaterThan(1);
            expect(drawn.cloned, where).toBe(true);
            expect(drawn.apart, where).toBeGreaterThan(0);
        }
    });

    test("keeps a wrapped list of other classes at the body's line height, under its chip, at 390 wide", async ({
        page,
        browserName,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        // At the usual text size and, where the browser lets a test set it, at twice that.
        for (const scale of browserName === 'chromium' ? [1, 2] : [1]) {
            await page.goto('/explainer-pieces/');
            if (scale !== 1) await textSize(page, scale);
            const lists = await page.evaluate(() =>
                [...document.querySelectorAll('.site-state-with + code')].map((list) => {
                    const chip = list.closest('.site-state-attribute');
                    const framed = chip?.querySelector(':scope > code:first-of-type');
                    // The step between two lines of code at the body's leading, set at the list's
                    // size in a probe inside its chip, as the browser lays them out.
                    const probe = (chip ?? document.body).appendChild(
                        document.createElement('span')
                    );
                    probe.style.display = 'block';
                    probe.style.lineHeight = 'var(--dk-leading-body)';
                    const code = probe.appendChild(document.createElement('code'));
                    const [first, second] = [new Text('a'), new Text('a')];
                    code.append(first, document.createElement('br'), second);
                    const top = (node: Text) => {
                        const range = document.createRange();
                        range.selectNodeContents(node);
                        return range.getBoundingClientRect().top;
                    };
                    const leading = top(second) - top(first);
                    probe.remove();
                    const lines = [...list.getClientRects()];
                    const tops = [...new Set(lines.map((line) => line.top))];
                    const chipLines = [...(framed?.getClientRects() ?? [])];
                    return {
                        words: list.textContent,
                        leading,
                        // The step from each line of the list to the next.
                        step: Math.max(0, ...tops.slice(1).map((top, at) => top - (tops[at] ?? 0))),
                        wrapped: tops.length > 1,
                        under:
                            chip !== null &&
                            (lines[0]?.top ?? 0) >= (chipLines.at(-1)?.bottom ?? Infinity),
                    };
                })
            );
            const where = `at ${String(scale)} times the text size`;
            expect(lists.filter(({ wrapped }) => wrapped).length, where).toBeGreaterThan(0);
            for (const { words, leading, step, wrapped, under } of lists) {
                expect(leading, `${words} ${where}`).toBeGreaterThan(0);
                // Half a pixel over, for the line boxes the engine rounds as it lays them out.
                if (wrapped)
                    expect.soft(step, `${words} ${where}`).toBeLessThanOrEqual(leading + 0.5);
                expect.soft(under, `${words} under its chip ${where}`).toBe(true);
            }
        }
    });

    test("reads each card's other classes after its name and chip, in the same paragraph, and lets find in page reach one", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        for (const path of [...STATED, OWN_PALETTE]) {
            await page.goto(path);
            const heads = page.locator('.site-state-head:has(.site-state-with)');
            // Each head's paragraph as its text is written, part by part in order: the hidden
            // words, the chip, the word before the list, and the list.
            const written = await heads.evaluateAll((all) =>
                all.map((head) => ({
                    name: head.querySelector('.site-state-name')?.textContent.trim() ?? '',
                    parts: [
                        ...head.querySelectorAll(
                            '.site-state-attribute > .dk-visually-hidden, .site-state-attribute code, .site-state-with'
                        ),
                    ].map((part) => ({
                        [part.localName === 'code' ? 'code' : 'text']: part.textContent
                            .replaceAll(/\s+/g, ' ')
                            .trim(),
                    })),
                }))
            );
            expect(written.length, path).toBeGreaterThan(0);
            // The accessibility tree holds the name, then one paragraph with the chip after its
            // hidden words and the list after the chip, read from the tree's snapshot unescaped.
            for (const [at, { name, parts }] of written.entries()) {
                const head = heads.nth(at);
                const tree: unknown = parse(await head.ariaSnapshot());
                await expect(head.getByRole('heading', { level: 3 }), path).toHaveAccessibleName(
                    name
                );
                expect(tree, `${path}, ${name}`).toEqual([
                    expect.stringMatching(/^heading /),
                    { paragraph: parts },
                ]);
            }
        }
        // The browser's own search finds a list's last class inside the list.
        await page.goto('/explainer-pieces/');
        const list = (await page.locator('.site-state-with + code').first().textContent()) ?? '';
        const last = list.trim().split(/\s+/).at(-1) ?? '';
        const found = await page.evaluate((word) => {
            const find = (window as unknown as { find: (text: string, cased: boolean) => boolean })
                .find;
            const where: string[] = [];
            while (where.length < 20 && find.call(window, word, true)) {
                const node = getSelection()?.anchorNode?.parentElement;
                where.push(node?.closest('.site-state-with + code') ? 'list' : 'elsewhere');
            }
            return where;
        }, last);
        expect(found, last).toContain('list');
    });

    test("breaks a state's code only between its words, and names every class of its section's pieces it uses", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        for (const path of [...STATED, OWN_PALETTE]) {
            await page.goto(path);
            const states = await page.evaluate(() =>
                [...document.querySelectorAll('.site-state')].map((state) => {
                    const name = state.querySelector('.site-state-name')?.textContent ?? '';
                    const section =
                        state.closest('section')?.querySelector(':scope > h2')?.id ?? '';
                    const chip = state.querySelector('.site-state-attribute');
                    if (!chip) return { name, section, wrong: [`${name}: no chip`], drawn: [] };
                    const text = chip.querySelector('code')?.textContent ?? '';
                    // Each word the chip shows on one line, found by its place in the text.
                    const nodes: Text[] = [];
                    const walker = document.createTreeWalker(chip, NodeFilter.SHOW_TEXT);
                    while (walker.nextNode()) {
                        const node = walker.currentNode as Text;
                        if (!node.parentElement?.closest('.dk-visually-hidden')) nodes.push(node);
                    }
                    // A word starts in the node it is in, and ends where its last letter is,
                    // never at the edge of a node on the line before.
                    const at = (offset: number, end: boolean) => {
                        let left = offset;
                        for (const node of nodes) {
                            if (left < node.length || (end && left === node.length))
                                return { node, left };
                            left -= node.length;
                        }
                        throw new Error('past the end');
                    };
                    const all = nodes.map((node) => node.data).join('');
                    const broken = [...all.matchAll(/\S+/g)].flatMap((word) => {
                        const range = document.createRange();
                        const start = at(word.index, false);
                        const end = at(word.index + word[0].length, true);
                        range.setStart(start.node, start.left);
                        range.setEnd(end.node, end.left);
                        const lines = new Set(
                            [...range.getClientRects()].map((rect) => Math.round(rect.top))
                        );
                        return lines.size > 1 ? [`${name}: ${word[0]} breaks`] : [];
                    });
                    // Every kit class the state's copies draw that the chip does not name, past the
                    // explainer the page draws a piece inside and the names of the copy's theme in
                    // its label, which are both the page's own frame, as the code's own test treats
                    // the label. Only the label's names are passed over, so a state that draws a
                    // piece for one theme is still held to naming it.
                    const named = new Set(all.split(/[\s"=]+/));
                    const drawn = new Set(
                        [
                            ...state.querySelectorAll(
                                '.site-copy *:not(.site-explained, .site-copy > .site-copy-label > :is(.dk-only-light, .dk-only-dark))'
                            ),
                        ].flatMap((element) =>
                            [...element.classList].filter((each) => each.startsWith('dk-'))
                        )
                    );
                    return {
                        name,
                        section,
                        wrong: [...broken, ...(text === '' ? [`${name}: an empty chip`] : [])],
                        drawn: [...drawn].filter((each) => !named.has(each)),
                    };
                })
            );
            // Each of those its section's pieces own, or no section's, is one the chip leaves out.
            const wrong = states.flatMap(({ name, section, wrong, drawn }) => {
                const pieces = SECTIONS.get(section);
                if (pieces === undefined) return [`${name}: no section with the id ${section}`];
                const missing = drawn.filter((each) => listedIn(pieces, each));
                return [
                    ...wrong,
                    ...(missing.length > 0 ? [`${name}: ${missing.join(' ')} not named`] : []),
                ];
            });
            expect(wrong, path).toEqual([]);
        }
    });

    test("lets find in page match a run of a chip's words", async ({ page }) => {
        await page.goto('/controls/');
        const found = await page.evaluate(() => {
            // The browser's own search, which the DOM's types leave out as nonstandard.
            const find = (window as unknown as { find: (text: string, cased: boolean) => boolean })
                .find;
            const where: string[] = [];
            while (where.length < 10 && find.call(window, 'dk-dialog dk-dialog-sheet', true)) {
                const node = getSelection()?.anchorNode?.parentElement;
                where.push(node?.closest('.site-state-attribute') ? 'chip' : 'elsewhere');
            }
            return where;
        });
        expect(found).toContain('chip');
    });

    test("hides the other theme's copy in forced colors, which draw both in the system's colors", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        for (const path of STATED) {
            await page.goto(path);
            await forceColors(page);
            const wrong = await page.evaluate(() =>
                [...document.querySelectorAll('.site-state')].flatMap((state) => {
                    const room = state.querySelector('.site-state-copies');
                    const other = state.querySelector('.site-other');
                    const copy = state.querySelector('.site-copy:not(.site-other)');
                    // A state drawn alone has its live copy only, which takes the card's width.
                    const alone = state.classList.contains('site-state-alone');
                    if (!room || !copy || (!other && !alone))
                        return ['a state without both copies'];
                    const inner =
                        room.clientWidth -
                        parseFloat(getComputedStyle(room).paddingLeft) -
                        parseFloat(getComputedStyle(room).paddingRight);
                    const shown = other !== null && other.getClientRects().length > 0;
                    const full = Math.abs(copy.getBoundingClientRect().width - inner) <= 1;
                    return shown || !full
                        ? [state.querySelector('.site-state-name')?.textContent ?? '']
                        : [];
                })
            );
            expect(wrong, path).toEqual([]);
        }
    });
});
