import { expect, test } from '@playwright/test';

import { hear } from '../../design-kit/e2e/hear.js';
import { sideways } from '../../design-kit/e2e/reflow.js';
import { textSize } from '../../design-kit/e2e/text-size.js';
import { CHROME, LAYOUTS, SKIP_LINK } from '../../design-kit/examples/pieces.js';
import { CONTROLS } from '../../design-kit/examples/states.js';
import { BASE } from '../src/routes.js';
import { WIDTHS } from './drawn.js';
import { FOLDED } from './pages.js';
import { openEvery, STATUS } from './parts.js';

/*
 * The code beside each state: the markup its copy draws, plain JavaScript where that markup needs
 * some, React where a component draws it, its tabs and its width, and the block copied, or selected
 * where the browser cannot copy. The page chrome page's one top-level heading is held here too.
 */

test.describe('the code of each state', () => {
    test("stands every tab on a line, the chosen one's on the tabs' rule, and the copy button after the tabs and under their rule when it wraps", async ({
        page,
    }) => {
        for (const [width, scale] of [
            [1280, 1],
            [390, 1],
            [320, 2],
        ] as const) {
            if (scale !== 1) await textSize(page, scale);
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/controls/');
            const code = page.locator('.site-code').first();
            await code.locator(':scope > summary').click();
            const at = `${String(width)} at text ${String(scale)}`;
            const drawn = await code.locator(':scope > .dk-code-head').evaluate((head) => {
                const tabs = head.querySelector('.dk-tabs');
                const copy = head.querySelector('.dk-copy');
                const chosen = head.querySelector('[aria-selected="true"]');
                if (!tabs || !copy || !chosen)
                    throw new Error('the head holds no tabs or no button');
                const row = tabs.getBoundingClientRect();
                return {
                    headRule: getComputedStyle(head).borderBottomWidth,
                    rule: getComputedStyle(tabs).borderBottomWidth,
                    tabsBottom: row.bottom,
                    chosenBottom: chosen.getBoundingClientRect().bottom,
                    copyTop: copy.getBoundingClientRect().top,
                    copyAfter: Boolean(
                        tabs.compareDocumentPosition(copy) & Node.DOCUMENT_POSITION_FOLLOWING
                    ),
                    lines: new Set(
                        [...tabs.querySelectorAll('.dk-tab')].map((tab) =>
                            Math.round(tab.getBoundingClientRect().top)
                        )
                    ).size,
                    edges: [...tabs.querySelectorAll('.dk-tab')].map((tab) => {
                        const drawn = getComputedStyle(tab);
                        return drawn.borderBottomStyle === 'none' ||
                            drawn.borderBottomWidth === '0px' ||
                            drawn.borderBottomColor === 'rgba(0, 0, 0, 0)'
                            ? '0px'
                            : drawn.borderBottomWidth;
                    }),
                };
            });
            // The tabs draw the one rule, the head none, and the copy button follows the tabs for
            // the keyboard.
            expect(drawn.headRule, at).toBe('0px');
            expect(drawn.rule, at).toBe('1px');
            expect(drawn.copyAfter, at).toBe(true);
            // At twice the text size on the narrowest phone the tabs wrap, so the case of a tab on a
            // line above another is the one tested there.
            if (width === 320) expect(drawn.lines, at).toBeGreaterThan(1);
            // Every tab stands on a drawn line of its own, on every line the tabs take, and on one
            // line the chosen tab's line lies on the tabs' rule.
            expect(
                drawn.edges.filter((edge) => edge === '0px'),
                at
            ).toEqual([]);
            if (drawn.lines === 1)
                expect(Math.abs(drawn.tabsBottom - drawn.chosenBottom), at).toBeLessThan(0.5);
            // On the narrowest phone at twice the text size the button wraps under the tabs' rule,
            // and wider it stands beside the tabs.
            if (width === 320) expect(drawn.copyTop, at).toBeGreaterThanOrEqual(drawn.tabsBottom);
            else expect(drawn.copyTop, at).toBeLessThan(drawn.tabsBottom);
        }
    });

    test('prints a pictured page in its main, while the layouts page holds only its own', async ({
        page,
    }) => {
        await page.goto('/layouts/');
        await expect(page.locator('main')).toHaveCount(1);
        await expect(page.locator('[id="main-content"]')).toHaveCount(1);
        const pictured = LAYOUTS.flatMap((control) =>
            control.states.filter((state) => (control.pictured ?? state.pictured) === true)
        );
        expect(pictured.length).toBeGreaterThan(0);
        for (const { name } of pictured) {
            const state = page.locator('.site-state', {
                has: page.locator('.site-state-name', { hasText: name }),
            });
            await expect(state.locator('.site-copy > div'), name).toHaveCount(2);
            const markup = await state
                .getByRole('region', { name: `Markup, ${name}`, includeHidden: true })
                .textContent();
            expect(markup, name).toMatch(/^<main id="main-content" tabindex="-1"[ >]/);
            expect(markup?.trimEnd(), name).toMatch(/<\/main>$/);
        }
    });

    test("shows each state's markup as the copy beside it draws it", async ({ page }) => {
        for (const path of [
            '/controls/',
            '/app-pieces/',
            '/layouts/',
            '/page-chrome/',
            '/explainer-pieces/',
        ]) {
            await page.goto(path);
            const differ = await page.evaluate((base) => {
                /** The elements a browser lays out as blocks, at whose edges a space draws nothing. */
                const BLOCKS = new Set(['DIV', 'P', 'FOOTER', 'NAV', 'SECTION', 'UL', 'OL', 'LI']);
                /**
                 * Markup as the parser reads it. Where its control is laid out, every space beside a
                 * tag is dropped, which that layout adds, as the reference's blocks are laid out.
                 * Markup as written keeps every space inside a sentence, and drops only those at the
                 * edges of a block, where the layout breaks a line and a browser draws nothing.
                 */
                const read = (html: string, laidOut: boolean) => {
                    const template = document.createElement('template');
                    template.innerHTML = html;
                    if (laidOut) {
                        return template.innerHTML
                            .replaceAll(/\s*(<[^>]+>)\s*/g, '$1')
                            .replaceAll(/\s+/g, ' ');
                    }
                    const walker = document.createTreeWalker(
                        template.content,
                        NodeFilter.SHOW_TEXT
                    );
                    const texts: Text[] = [];
                    while (walker.nextNode()) texts.push(walker.currentNode as Text);
                    /** Whether a node is a block, or a text's edge is a block's own edge. */
                    const block = (node: Node | null) =>
                        node instanceof Element && BLOCKS.has(node.tagName);
                    for (const text of texts) {
                        const value = text.data.replaceAll(/\s+/g, ' ');
                        const before = text.previousSibling ?? text.parentElement;
                        const after = text.nextSibling ?? text.parentElement;
                        const start = block(before) ? value.trimStart() : value;
                        text.data = block(after) ? start.trimEnd() : start;
                    }
                    return template.innerHTML;
                };
                /**
                 * The steppers of a copy as the markup draws them, before the site's script
                 * attached them.
                 */
                const steppersAsWritten = (copy: HTMLElement) => {
                    // A stepper's button at a limit, which the kit marks off as it attaches the
                    // stepper, is read as the markup draws it.
                    for (const off of copy.querySelectorAll('.dk-stepper > [aria-disabled]'))
                        off.removeAttribute('aria-disabled');
                    // The range in words, which the kit writes as it attaches the stepper and adds
                    // to the field's description, is read as the markup draws it, empty.
                    for (const limits of copy.querySelectorAll('.dk-stepper-limits'))
                        limits.textContent = '';
                    // A stepper's error, which the kit shows on a copy past its limit as it
                    // attaches the stepper, describes the field and marks it invalid only once
                    // shown, so the field is read as the markup draws it.
                    for (const value of copy.querySelectorAll('.dk-stepper-value')) {
                        const range = value
                            .closest('.dk-field')
                            ?.querySelector('.dk-stepper-range');
                        const limits = value
                            .closest('.dk-field')
                            ?.querySelector('.dk-stepper-limits');
                        const all = (value.getAttribute('aria-describedby') ?? '').split(/\s+/);
                        if (range && all.includes(range.id)) value.removeAttribute('aria-invalid');
                        const ids = all.filter(
                            (id) => id !== '' && id !== range?.id && id !== limits?.id
                        );
                        if (ids.length > 0) value.setAttribute('aria-describedby', ids.join(' '));
                        else value.removeAttribute('aria-describedby');
                    }
                };
                /**
                 * The switches of a copy as the markup draws them. The site's script writes every
                 * choice's word into a switch's button as it attaches it, and a pictured switch's
                 * button shows the choice the script shows it with, where the markup draws the
                 * button before any choice, naming System. A room copy's button, which holds no
                 * choices and is never attached, is read as it is drawn. A remote screen's strip
                 * is read as the markup writes it too.
                 */
                const switchesAsWritten = (copy: HTMLElement) => {
                    for (const button of copy.querySelectorAll(
                        '.dk-theme-switch:has(input[type="radio"]) > .dk-theme-switch-button'
                    ))
                        button.textContent = 'System';
                    // The site's script names Alt in a remote screen's strip off a Mac, where the
                    // markup writes Option, as a page gives its own words for each.
                    for (const words of copy.querySelectorAll('.dk-remote-strip > p > span'))
                        words.textContent = words.textContent.replaceAll('Alt', 'Option');
                };
                /**
                 * The panels of a copy as the markup draws them, without the tabindex the site's
                 * script gives a button with a panel, the panel it names and that panel's corner
                 * Close as it attaches them, so Safari focuses a press and focus can go back. Only
                 * where the code prints no tabindex of its own, which the script would have kept.
                 */
                const panelsAsWritten = (copy: HTMLElement, shown: string) => {
                    if (/tabindex/i.test(shown)) return;
                    for (const button of copy.querySelectorAll('button[aria-controls]')) {
                        const id = button.getAttribute('aria-controls')?.trim().split(/\s+/)[0];
                        const panel = id ? copy.querySelector(`[id="${CSS.escape(id)}"]`) : null;
                        if (!panel) continue;
                        button.removeAttribute('tabindex');
                        panel.removeAttribute('tabindex');
                        panel
                            .querySelector(':scope > .dk-close button')
                            ?.removeAttribute('tabindex');
                    }
                };
                return [...document.querySelectorAll('.site-state')].flatMap((state) => {
                    // The live copy, or for a picture the copy in the visitor's theme, without its
                    // label, and with the ids the code names. A control the site's script attaches,
                    // the switch, the copy button and a stepper, is shown, so the hidden the code
                    // prints is read as shown too, and the choice the script checks is a property
                    // the markup never carries.
                    const copy = state.querySelector('.site-copy')?.cloneNode(true);
                    const code = state.querySelector<HTMLElement>('.site-code');
                    const shown = code
                        ?.querySelector('pre.dk-code')
                        ?.textContent.replaceAll(' hidden=""', '');
                    if (!(copy instanceof HTMLElement) || !code || shown === undefined) return [];
                    copy.querySelector('.site-copy-label')?.remove();
                    // What the page shows a state with, such as the button that shows the toast,
                    // is the page's own rather than the state's.
                    copy.querySelector(':scope > .site-shown-with')?.remove();
                    // The explainer the page draws a piece inside is the page's own frame too.
                    const frame = copy.querySelector(':scope > .site-explained');
                    frame?.replaceWith(...frame.childNodes);
                    for (const hidden of copy.querySelectorAll('[hidden]'))
                        hidden.removeAttribute('hidden');
                    steppersAsWritten(copy);
                    panelsAsWritten(copy, shown);
                    switchesAsWritten(copy);
                    // A file the site serves is drawn at its address under the site's base,
                    // where the code names the file alone, as a page that copies it would. An id
                    // is the copy's own where it ends in the copy's word, and where a component
                    // builds its parts' ids on from it.
                    const drawn = copy.innerHTML
                        .replaceAll(/-yours(?=[-"\s])/g, '')
                        .replaceAll(`src="${base}`, 'src="');
                    // A page's main is drawn as a div with the main's class, so this page keeps
                    // its one main, where the code prints the main a page writes. A main inside
                    // the element that holds a whole page is drawn as a div with all its own
                    // attributes.
                    const written = shown.startsWith('<main id="main-content" tabindex="-1"')
                        ? shown
                              .replace(/^<main id="main-content" tabindex="-1"/, '<div')
                              .replace(/<\/main>(\s*)$/, '</div>$1')
                        : shown.replace('<main ', '<div ').replace('</main>', '</div>');
                    const laidOut = code.dataset['layout'] === 'laid-out';
                    return read(written, laidOut) === read(drawn, laidOut)
                        ? []
                        : [state.querySelector('.site-state-name')?.textContent ?? ''];
                });
            }, BASE);
            expect(differ, path).toEqual([]);
        }
    });

    test('keeps the page chrome page to one top-level heading, the pictures out of it', async ({
        page,
        browserName,
    }) => {
        // Read from the browser's own accessibility tree, which leaves out what is inert, as a
        // screen reader does, where Playwright's role queries count it.
        test.skip(browserName !== 'chromium', 'the tree is read through Chromium');
        await page.goto('/page-chrome/');
        const session = await page.context().newCDPSession(page);
        const { nodes } = (await session.send('Accessibility.getFullAXTree')) as {
            nodes: {
                ignored: boolean;
                role?: { value?: string };
                name?: { value?: string };
                properties?: { name: string; value: { value?: unknown } }[];
            }[];
        };
        const titles = nodes
            .filter(
                ({ ignored, role, properties }) =>
                    !ignored &&
                    role?.value === 'heading' &&
                    properties?.some(({ name, value }) => name === 'level' && value.value === 1)
            )
            .map(({ name }) => name?.value);
        expect(titles).toEqual(['Page chrome']);
    });

    test('shows the plain JavaScript that opens each dialog, before its React', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const names = CONTROLS.flatMap(({ states }) => states)
            .filter(({ js }) => js)
            .map(({ name }) => name);
        expect(names.length).toBeGreaterThan(0);
        const shown = page.locator('.site-code-name', { hasText: /^JavaScript, / });
        expect((await shown.allTextContents()).map((name) => name.trim())).toEqual(
            names.map((name) => `JavaScript, ${name}`)
        );
        for (const name of names) {
            const tabs = page.getByRole('tablist', { name: `The code, ${name}` });
            await page.locator('summary', { hasText: `The code, ${name}` }).click();
            await expect(tabs.getByRole('tab')).toHaveText(['Markup', 'JavaScript', 'React']);
        }
    });

    test('shows React for each state a component draws, and markup alone for the rest', async ({
        page,
    }) => {
        // A state shows React where a component draws it, as its `react` says, and markup alone
        // where it has none, as stacks, which are classes a page writes.
        for (const [path, controls] of [
            ['/controls/', CONTROLS],
            ['/layouts/', LAYOUTS],
            ['/page-chrome/', [...CHROME, SKIP_LINK]],
        ] as const) {
            await page.goto(path);
            const drawn = controls
                .flatMap(({ states }) => states)
                .filter(({ react }) => react)
                .map(({ name }) => `React, ${name}`);
            const shown = await page
                .locator('.site-code-name', { hasText: /^React, / })
                .allTextContents();
            expect(shown.map((name) => name.trim()).sort(), path).toEqual(drawn.sort());
        }
        await page.goto('/explainer-pieces/');
        await expect(page.locator('.site-code-name', { hasText: /^React, / })).toHaveCount(0);
    });

    // Each page, width and text size is a test of its own, so each has its own time.
    for (const { path, codes } of FOLDED) {
        for (const width of WIDTHS) {
            for (const scale of [1, 2]) {
                test(`never widens ${path} with every disclosure open, at ${String(width)} wide and ${scale === 2 ? 'twice the' : 'the usual'} text size`, async ({
                    page,
                }) => {
                    await page.setViewportSize({ width, height: 900 });
                    await textSize(page, scale);
                    await page.goto(path);
                    await expect(page.locator('details.site-code')).toHaveCount(codes);
                    await openEvery(page);
                    expect(
                        await sideways(page),
                        `${path} ${String(width)} at ${String(scale)}`
                    ).toBe(0);
                });
            }
        }
    }

    test('copies a block to the clipboard, and says so', async ({ page, context }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        const block = page.getByRole('region', { name: 'Markup, An action' });
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        await expect(page.locator(STATUS)).toHaveText('Copied.');
        await expect(page.getByRole('button', { name: 'Copied Markup, An action' })).toBeVisible();
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
            await block.textContent()
        );
    });

    test('selects the block where the browser refuses to write to the clipboard', async ({
        page,
    }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'clipboard', {
                value: { writeText: () => Promise.reject(new Error('refused')) },
            });
        });
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        const block = page.getByRole('region', { name: 'Markup, An action' });
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        await expect(
            page.getByRole('button', { name: 'Selected Markup, An action' })
        ).toBeVisible();
        expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
            await block.textContent()
        );
    });

    test('says so again when a second block is copied', async ({ page, context }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        await expect(page.locator(STATUS)).toHaveText('Copied.');
        const log = (await page.locator(STATUS).getAttribute('role')) === 'log';
        await page.evaluate(hear, { line: STATUS, empties: true });
        await page.getByRole('tab', { name: 'React' }).first().click();
        await page.getByRole('button', { name: 'Copy React, An action' }).click();
        const heard = () =>
            page.evaluate(() => (window as unknown as { heard: string[] }).heard.slice(0, 2));
        if (log) {
            // A second element added beside the first button's, so a screen reader hears the same
            // words again, and the first is not emptied for it.
            await expect(page.locator(`${STATUS} > *`)).toHaveText(['Copied.', 'Copied.']);
            expect(await heard()).toEqual(['Copied.']);
        } else {
            // Emptied first, so a screen reader hears the same words again. The first two writes,
            // since the line is emptied again on its own timer after them.
            await expect.poll(heard).toEqual(['', 'Copied.']);
        }
    });

    test('selects the block where the browser has no clipboard, and says how to copy it', async ({
        page,
    }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'clipboard', { value: undefined });
        });
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        const block = page.getByRole('region', { name: 'Markup, An action' });
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        await expect(page.locator(STATUS)).toHaveText(
            'Selected. Press Control and C, or Command and C on a Mac, to copy.'
        );
        expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
            await block.textContent()
        );
    });

    test.describe(() => {
        test.use({ javaScriptEnabled: false });

        test('still opens and shows the code with no script, with no copy button', async ({
            page,
        }) => {
            await page.goto('/controls/');
            await page.locator('summary', { hasText: 'The code, An action' }).click();
            await expect(page.getByRole('region', { name: 'Markup, An action' })).toBeVisible();
            await expect(page.locator('.site-code .dk-copy')).toHaveCount(0);
            // The copy button a state shows stays hidden, as the kit draws it until it is attached.
            await expect(page.locator('.site-copy .dk-copy')).toHaveCount(2);
            await expect(page.locator('.site-copy .dk-copy').first()).toBeHidden();
        });

        test('shows Markup and React one above the other with no script, and no tabs', async ({
            page,
        }) => {
            await page.goto('/controls/');
            await page.locator('summary', { hasText: 'The code, An action' }).click();
            await expect(page.getByRole('region', { name: 'Markup, An action' })).toBeVisible();
            await expect(page.getByRole('region', { name: 'React, An action' })).toBeVisible();
            await expect(page.getByRole('tablist')).toHaveCount(0);
        });
    });
});
