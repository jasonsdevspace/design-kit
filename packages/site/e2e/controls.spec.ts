import { expect, type Page, test } from '@playwright/test';

import { expectNoFindings } from '../../design-kit/e2e/audit.js';
import { hear } from '../../design-kit/e2e/hear.js';
import { sideways } from '../../design-kit/e2e/reflow.js';
import { textSize } from '../../design-kit/e2e/text-size.js';
import { RELEASES, SOURCE } from '../src/routes.js';
import { closeBesideTitle } from './drawn.js';
import { PINNED } from './pages.js';
import { chooseOwn, STATUS } from './parts.js';

/*
 * The controls page: which states are live and which are pictures, the pieces the script attaches,
 * the read-only and checkbox fields, the order of the sections, and the toast's card with no
 * script.
 */

test.describe('the controls page', () => {
    test("stands a button's open panel the step of the stack that holds them under it, in both copies", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const gaps = await page
            .locator('.site-copy > .dk-stack:has(> .dk-button[aria-expanded="true"] + .dk-panel)')
            .evaluateAll((stacks) =>
                stacks.map((stack) => {
                    const button = stack.querySelector(':scope > .dk-button');
                    const panel = stack.querySelector(':scope > .dk-panel');
                    if (!button || !panel) return { gap: NaN, step: NaN };
                    return {
                        gap:
                            panel.getBoundingClientRect().top -
                            button.getBoundingClientRect().bottom,
                        step: parseFloat(getComputedStyle(panel).marginBlockStart),
                    };
                })
            );
        // Two states, each in its live copy and its picture in the other theme.
        expect(gaps).toHaveLength(4);
        for (const { gap, step } of gaps) {
            expect(step).toBeGreaterThan(0);
            expect(gap).toBeCloseTo(step, 1);
        }
        expect(new Set(gaps.map(({ gap }) => Math.round(gap))).size).toBe(1);
    });

    test('draws a live copy of every state but those a live copy would act out at load', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const states = await page.locator('.site-state:not(.site-state-pictured)').count();
        expect(states).toBeGreaterThan(0);
        await expect(page.locator('.site-state-copies > .site-copy:not([inert])')).toHaveCount(
            states
        );
        // The alert, the busy button and the part that is loading are pictures in both themes,
        // so nothing is read out or held busy as the page loads, the page numbers beside the links
        // among pages and in a row, so the page holds no navigation but its own, and the drop
        // zones, which need a script the page does not attach.
        const pictured = page.locator('.site-state-pictured');
        await expect(pictured).toHaveCount(8);
        await expect(pictured.locator('.site-copy:not([inert])')).toHaveCount(0);
        const acting = await page
            .locator('[role="alert"], [data-busy], [aria-busy="true"]')
            .evaluateAll((all) => all.filter((each) => each.closest('[inert]') === null).length);
        expect(acting).toBe(0);
    });

    test('turns on the toggle pressed in a row of tabs and the others off, and leaves the one on as it is', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const row = page
            .locator('.site-state')
            .filter({ has: page.getByRole('heading', { name: 'Toggles in a row, one on' }) })
            .locator('.site-copy:not([inert]) .dk-tabs');
        const open = row.getByRole('button', { name: 'Open', exact: true });
        const closed = row.getByRole('button', { name: 'Closed', exact: true });
        await closed.click();
        await expect(closed).toHaveAttribute('aria-pressed', 'true');
        await expect(open).toHaveAttribute('aria-pressed', 'false');
        await closed.click();
        await expect(closed).toHaveAttribute('aria-pressed', 'true');
        await expect(open).toHaveAttribute('aria-pressed', 'false');
        await open.click();
        await expect(open).toHaveAttribute('aria-pressed', 'true');
        await expect(closed).toHaveAttribute('aria-pressed', 'false');
    });

    test('holds no navigation in its main but pictures, each leading to a live one', async ({
        page,
    }) => {
        await page.goto('/controls/');
        // Playwright finds a role inside an inert copy, which a screen reader is not given, so
        // only the landmarks outside every copy are counted. The page's own list of contents is
        // the one left.
        const live = await page
            .getByRole('main')
            .getByRole('navigation')
            .evaluateAll((all) =>
                all.filter((each) => each.closest('[inert]') === null).map((each) => each.id)
            );
        expect(live).toEqual(['contents']);
        const note = (name: string) =>
            page
                .locator('section')
                .filter({ has: page.getByRole('heading', { level: 2, name, exact: true }) })
                .locator('h2 + p');
        // The site's own navigation is a row of pills, so the pills' note leads to it.
        await expect(note('Pills')).toContainText(
            'The site\u2019s own navigation, at the top of this page, is the live one.'
        );
        await expect(
            page.getByRole('banner').getByRole('navigation').locator('.dk-pill')
        ).not.toHaveCount(0);
        // The tabs' note leads to a page whose row of tabs is live navigation.
        await note('Tabs').getByRole('link').click();
        const tabs = await page
            .getByRole('main')
            .getByRole('navigation')
            .evaluateAll(
                (all) =>
                    all.filter(
                        (each) => each.closest('[inert]') === null && each.querySelector('a.dk-tab')
                    ).length
            );
        expect(tabs).toBe(1);
    });

    test('pictures the page numbers among the buttons, and leads to the live row on the releases', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const buttons = page.locator('section:has(> h2#buttons)');
        const names = await buttons.locator('.site-state-name').allTextContents();
        expect(names.indexOf('Page numbers, one the current page')).toBe(
            names.indexOf('A button that is unavailable') - 1
        );
        const state = buttons.locator('.site-state').filter({
            has: page.getByRole('heading', { name: 'Page numbers, one the current page' }),
        });
        await expect(state).toHaveClass(/\bsite-state-pictured\b/);
        await expect(state.locator('.site-copy')).toHaveCount(2);
        await expect(state.locator('.site-copy:not([inert])')).toHaveCount(0);
        await expect(
            state.locator('.site-copy nav.dk-page-numbers[aria-label="Article pages"]')
        ).toHaveCount(2);
        await expect(state.locator('.site-state-says')).toHaveText(
            'A screen reader finds a navigation named “Article pages” with links to Page 1, Page 6, Page 7, Page 8 and Page 20, with “Pages 2 to 5 skipped” after Page 1 and “Pages 9 to 19 skipped” after Page 8. Page 7 is marked as the current page.'
        );
        // The note leads to a page whose row of page numbers is live navigation, its own number
        // marked as the current page.
        await buttons
            .locator('h2 + p')
            .getByRole('link', { name: 'Releases', exact: true })
            .click();
        await expect(page).toHaveURL(RELEASES);
        const live = await page
            .getByRole('main')
            .getByRole('navigation')
            .evaluateAll((all) =>
                all
                    .filter((each) => each.closest('[inert]') === null)
                    .map((each) => ({
                        name: each.getAttribute('aria-label'),
                        current: each.querySelectorAll('a.dk-button[aria-current="page"]').length,
                    }))
            );
        expect(live).toEqual([{ name: 'Release pages', current: 1 }]);
    });

    test('leads each link in a copy to an id in that same copy', async ({ page }) => {
        await page.goto('/controls/');
        const strays = await page.locator('.site-copy a[href^="#"]').evaluateAll((all) =>
            all
                .filter((link) => {
                    const copy = link.closest('.site-copy');
                    const id = decodeURIComponent(link.getAttribute('href')?.slice(1) ?? '');
                    const target = document.getElementById(id);
                    return target === null || !copy?.contains(target);
                })
                .map((link) => link.getAttribute('href'))
        );
        expect(strays).toEqual([]);
    });

    test('says under the fields and the checkbox fields that their errors are written into the page, and leads to the form the kit clears one in', async ({
        page,
    }) => {
        await page.goto('/controls/');
        for (const name of ['Fields', 'Checkbox field']) {
            const note = page
                .locator('section')
                .filter({ has: page.getByRole('heading', { level: 2, name, exact: true }) })
                .locator('h2 + p');
            await expect(note).toContainText('written into this page');
            await expect(
                note.getByRole('link', { name: 'the first form on the Behavior page' })
            ).toHaveAttribute('href', '/behavior/#a-refused-form');
        }
    });

    test("leads from the pictured drop zones to the reference's drop zone, at the version the site pins", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const note = page.locator('section:has(> h2#fields) > .site-lead');
        await expect(note).toContainText('The drop zones are pictures here');
        await expect(note.getByRole('link', { name: 'A drop zone' })).toHaveAttribute(
            'href',
            `${SOURCE}/blob/design-kit-v${PINNED}/packages/design-kit/REFERENCE.md#a-drop-zone`
        );
        for (const name of [
            'A drop zone, with a file field for a visitor who cannot drag',
            'A drop zone with a file dragged over it',
        ]) {
            const state = page
                .locator('.site-state')
                .filter({ has: page.getByRole('heading', { name, exact: true }) });
            await expect(state, name).toHaveClass(/\bsite-state-pictured\b/);
            await expect(state.locator('.site-copy:not([inert])'), name).toHaveCount(0);
        }
    });

    test('draws an eyebrow that keeps its words as written beside the caps one, in both copies', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const section = page.locator('section:has(> h2#eyebrows)');
        const read = (name: string) =>
            section
                .locator('.site-state', {
                    has: page.getByRole('heading', { level: 3, name, exact: true }),
                })
                .locator('.site-copy .dk-eyebrow')
                .evaluateAll((all) =>
                    all.map((eyebrow) => {
                        const own = getComputedStyle(eyebrow);
                        const around = getComputedStyle(eyebrow.parentElement ?? eyebrow);
                        return {
                            text: eyebrow instanceof HTMLElement ? eyebrow.innerText : '',
                            transform: own.textTransform,
                            spacedAsAround: own.letterSpacing === around.letterSpacing,
                        };
                    })
                );
        const caps = {
            text: 'SIGNED IN AS A GUEST',
            transform: 'uppercase',
            spacedAsAround: false,
        };
        expect(await read('A caps label over a heading')).toEqual([caps, caps]);
        const written = { text: 'Version 2.4.0', transform: 'none', spacedAsAround: true };
        expect(await read('A label that keeps its words as written, such as a version')).toEqual([
            written,
            written,
        ]);
    });

    test('shows each copy of the picture for each theme the picture of its own theme, as the theme changes', async ({
        page,
    }) => {
        const other = { light: 'dark', dark: 'light' } as const;
        const name = { light: 'Light', dark: 'Dark' } as const;
        for (const scheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme: scheme });
            await page.goto('/controls/');
            const card = page.locator('.site-state', {
                has: page.getByRole('heading', {
                    level: 3,
                    name: 'A picture for each theme, each shown in its own',
                    exact: true,
                }),
            });
            /** The pictures each copy shows, the live copy's first, each loaded whole. */
            const shown = () =>
                card.locator('.site-copy').evaluateAll((copies) =>
                    copies.map((copy) =>
                        [...copy.querySelectorAll('img')]
                            .filter((img) => img.getBoundingClientRect().width > 0)
                            .map((img) => ({
                                file: new URL(img.src).pathname.split('/').pop(),
                                loaded: img.complete && img.naturalWidth > 0,
                            }))
                    )
                );
            const picture = (theme: 'light' | 'dark') => [
                { file: `flow-${theme}.svg`, loaded: true },
            ];
            await expect.poll(shown, scheme).toEqual([picture(scheme), picture(other[scheme])]);
            // A screen reader hears one picture in the live copy.
            await expect(
                card.locator('.site-copy:not([inert])').getByRole('img'),
                scheme
            ).toHaveCount(1);
            // The page's switch turns the page to the other theme, and each copy follows.
            await chooseOwn(page, name[other[scheme]]);
            await expect.poll(shown, scheme).toEqual([picture(other[scheme]), picture(scheme)]);
            await page.evaluate(() => localStorage.clear());
        }
    });

    test("draws the pictures for each theme at the reference's size, each fit to its copy's column on a phone with its proportions kept", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 360, height: 900 });
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/controls/');
        const card = page.locator('.site-state', {
            has: page.getByRole('heading', {
                level: 3,
                name: 'A picture for each theme, each shown in its own',
                exact: true,
            }),
        });
        await expect
            .poll(() =>
                card
                    .locator('.site-copy img')
                    .evaluateAll((all) =>
                        all.every((img) => img instanceof HTMLImageElement && img.complete)
                    )
            )
            .toBe(true);
        const drawn = await card.locator('.site-copy').evaluateAll((copies) =>
            copies.flatMap((copy) => {
                const column = copy.getBoundingClientRect();
                return [...copy.querySelectorAll('img')].map((img) => {
                    const box = img.getBoundingClientRect();
                    return {
                        size: `${img.getAttribute('width') ?? ''} ${img.getAttribute('height') ?? ''}`,
                        natural: `${String(img.naturalWidth)} ${String(img.naturalHeight)}`,
                        shown: box.width > 0,
                        inside:
                            box.width === 0 ||
                            (box.left >= column.left - 0.5 && box.right <= column.right + 0.5),
                        // Narrower than its own size, and as tall as half its width.
                        shrunk: box.width === 0 || box.width < 640,
                        kept: box.width === 0 || Math.abs(box.height - box.width / 2) < 1,
                    };
                });
            })
        );
        // Each written and drawn at 640 by 320, and the one each copy shows within its column. The
        // copy in the other theme shows the other file, its pictures' classes swapped.
        const shown = {
            size: '640 320',
            natural: '640 320',
            shown: true,
            inside: true,
            shrunk: true,
            kept: true,
        };
        const hidden = { ...shown, shown: false };
        expect(drawn).toEqual([shown, hidden, hidden, shown]);
        expect(await sideways(page)).toBe(0);
    });
});

test.describe('the controls page, with its values to read but not change', () => {
    test("starts the read-only stepper's value where the other values start, at their height", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const copy = page
            .locator('.site-state')
            .filter({ hasText: 'Values to read but not change' })
            .locator('.site-copy:not([inert])');
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const drawn = await copy.evaluate((element) =>
                ['.dk-value', '.dk-input[readonly]', '.dk-stepper-value[readonly]'].map(
                    (selector) => {
                        const control = element.querySelector<HTMLElement>(selector);
                        if (!control) throw new Error(`no ${selector} to measure`);
                        const box = control.getBoundingClientRect();
                        const style = getComputedStyle(control);
                        return {
                            selector,
                            // Where its first letter or figure starts, past its edge and padding.
                            start:
                                box.left +
                                parseFloat(style.borderLeftWidth) +
                                parseFloat(style.paddingLeft),
                            align: style.textAlign,
                            height: box.height,
                        };
                    }
                )
            );
            const [value, input, stepper] = drawn;
            expect(stepper?.align, String(width)).not.toBe('center');
            expect(
                Math.abs((stepper?.start ?? 0) - (input?.start ?? 0)),
                String(width)
            ).toBeLessThanOrEqual(0.5);
            expect(
                Math.abs((stepper?.start ?? 0) - (value?.start ?? 0)),
                String(width)
            ).toBeLessThanOrEqual(0.5);
            expect(
                Math.abs((stepper?.height ?? 0) - (input?.height ?? 0)),
                String(width)
            ).toBeLessThanOrEqual(0.5);
        }
    });
});

test.describe('the controls page, with its checkbox fields', () => {
    /** The live copy of the checkbox field's state named `name`. */
    const live = (page: Page, name: string) =>
        page
            .locator('.site-state')
            .filter({ has: page.getByRole('heading', { name, exact: true }) })
            .locator('.site-copy:not([inert])');

    test('draws a plain box, one with a hint, a refused one after a line linking its terms and a read-only one, each named by its words', async ({
        page,
    }) => {
        await page.goto('/controls/');
        await expect(page.getByRole('heading', { level: 2, name: 'Checkbox field' })).toBeVisible();
        const plain = live(page, 'A setting turned on or off').getByRole('checkbox', {
            name: 'Show sale prices',
            exact: true,
        });
        await expect(plain).not.toBeChecked();
        await live(page, 'A setting turned on or off').getByText('Show sale prices').click();
        await expect(plain).toBeChecked();
        const hinted = live(page, 'A setting with a hint').getByRole('checkbox', {
            name: 'Hide sold-out items',
            exact: true,
        });
        await expect(hinted).toBeChecked();
        await expect(hinted).toHaveAccessibleDescription('They show again once restocked');
        const refused = live(page, 'A required box left empty, with its error');
        const terms = refused.getByRole('checkbox', {
            name: 'I agree to the terms',
            exact: true,
        });
        await expect(terms).toHaveAttribute('aria-invalid', 'true');
        await expect(terms).toHaveAttribute('required', '');
        await expect(terms).toHaveAttribute('aria-required', 'true');
        await expect(terms).toHaveAccessibleDescription('Error: Select if you agree to the terms.');
        // The terms are linked from a line before the field, in neither the label nor the hint.
        await expect(
            refused.getByRole('link', { name: 'Read the design-kit license', exact: true })
        ).toHaveAttribute('href', `${SOURCE}/blob/main/LICENSE`);
        await expect(refused.locator('.dk-field').getByRole('link')).toHaveCount(0);
        const read = live(page, 'A setting to read but not change');
        await expect(read.getByRole('checkbox')).toHaveCount(0);
        const sounds = read.getByRole('textbox', { name: 'Sounds', exact: true });
        await expect(sounds).toHaveValue('On');
        await expect(sounds).toHaveAttribute('readonly', '');
        await expect(read.getByRole('textbox', { name: 'Vibration', exact: true })).toHaveValue(
            'Off'
        );
    });

    test("sits each box at its field's edge, its label hugging its words, the refused box's error above it, with no rule of the site's", async ({
        page,
    }) => {
        await page.goto('/controls/');
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            for (const name of [
                'A setting turned on or off',
                'A setting with a hint',
                'A required box left empty, with its error',
            ]) {
                const drawn = await live(page, name).evaluate((copy) => {
                    const field = copy.querySelector('.dk-field');
                    const label = field?.querySelector('label.dk-choice');
                    const box = label?.querySelector('input[type="checkbox"]');
                    const words = label?.querySelector('span');
                    if (!field || !label || !box || !words) throw new Error('no checkbox field');
                    const error = field.querySelector('.dk-field-error');
                    const rect = (element: Element) => {
                        const { left, right, top, bottom, width } = element.getBoundingClientRect();
                        return { left, right, top, bottom, width };
                    };
                    // Every rule of the site's names a class of its own, so any that reaches a
                    // part of the field is the site placing a piece the kit should place alone,
                    // but for the copy's own frame, which trims the margins at its top and foot.
                    const rules = (list: CSSRuleList): CSSStyleRule[] =>
                        [...list].flatMap((rule) =>
                            rule instanceof CSSStyleRule
                                ? [rule]
                                : 'cssRules' in rule
                                  ? rules((rule as CSSGroupingRule).cssRules)
                                  : []
                        );
                    const parts = [field, label, box, words, ...(error ? [error] : [])];
                    const site = [...document.styleSheets]
                        .flatMap((sheet) => rules(sheet.cssRules))
                        .filter(
                            ({ selectorText, style }) =>
                                selectorText.includes('.site-') &&
                                parts.some((part) => part.matches(selectorText)) &&
                                [...style].some(
                                    (property) => !/^margin-(top|bottom)$/.test(property)
                                )
                        )
                        .map(({ selectorText }) => selectorText);
                    return {
                        site,
                        field: rect(field),
                        label: rect(label),
                        box: rect(box),
                        words: rect(words),
                        // The highlight reaches past the words by the label's own padding.
                        padding: parseFloat(getComputedStyle(label).paddingInlineEnd),
                        error: error ? rect(error) : null,
                    };
                });
                const at = `${name} at ${String(width)}`;
                expect(Math.abs(drawn.box.left - drawn.field.left), at).toBeLessThanOrEqual(0.5);
                expect(drawn.label.width, at).toBeLessThan(drawn.field.width);
                expect(drawn.site, at).toEqual([]);
                expect(
                    Math.abs(drawn.label.right - drawn.words.right - drawn.padding),
                    at
                ).toBeLessThanOrEqual(1);
                if (drawn.error !== null || name.endsWith('with its error')) {
                    expect(drawn.error, at).not.toBeNull();
                    expect(drawn.error?.bottom ?? Infinity, at).toBeLessThanOrEqual(
                        drawn.label.top + 0.5
                    );
                }
            }
        }
    });
});

test.describe('the controls page, with the pieces the script attaches', () => {
    test('closes a panel by the Close in its corner, back on its button, and keeps the Close in the picture', async ({
        page,
    }) => {
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/controls/');
            const live = page.locator('.site-copy:not([inert])').filter({
                has: page.locator('[id$="round-tips"]'),
            });
            const opener = live.getByRole('button', { name: 'Tips', exact: true });
            const panel = live.locator('[id$="round-tips"]');
            const close = panel.getByRole('button', { name: 'Close tips' });
            await expect(panel).toBeVisible();
            await expect(
                panel.locator(':scope > .dk-panel-title + .dk-close > button')
            ).toHaveCount(1);
            // The Close is the target, in the corner beside the title.
            const corner = await panel.evaluate((element) => {
                const button = element.querySelector('.dk-close button')?.getBoundingClientRect();
                if (!button) throw new Error('no Close');
                const box = element.getBoundingClientRect();
                return {
                    size: Math.min(button.width, button.height),
                    inside:
                        button.top >= box.top &&
                        button.right <= box.right &&
                        button.left >= box.left &&
                        button.bottom <= box.bottom,
                };
            });
            expect(corner.size, String(width)).toBeGreaterThanOrEqual(44);
            await closeBesideTitle(panel, String(width));
            expect(corner.inside, String(width)).toBe(true);
            await expectNoFindings(page, {
                include: '.site-copy:not([inert]) [id$="round-tips"]',
                at: String(width),
            });
            // Pressed, it closes the panel as the button would, and focus goes back to the button.
            await close.click();
            await expect(panel).toBeHidden();
            await expect(opener).toHaveAttribute('aria-expanded', 'false');
            await expect(opener).toBeFocused();
            await opener.click();
            await expect(panel).toBeVisible();
            // The picture of the panel in the other theme keeps its Close inside it.
            const inside = await page
                .locator('.site-copy[inert] [id^="round-tips"]')
                .first()
                .evaluate((element) => {
                    const box = element.getBoundingClientRect();
                    const button = element
                        .querySelector('.dk-close button')
                        ?.getBoundingClientRect();
                    if (!button) throw new Error('no Close in the picture');
                    return (
                        button.top >= box.top &&
                        button.right <= box.right &&
                        button.bottom <= box.bottom &&
                        button.left >= box.left
                    );
                });
            expect(inside, String(width)).toBe(true);
        }
    });

    test('shows a toast with Undo, which shows one with no action in its place', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const toast = page.locator('main > section:has(> h2#toast) .dk-toast');
        await expect(toast).not.toHaveAttribute('data-shown');
        await page.getByRole('button', { name: 'Save round 3' }).click();
        await expect(toast).toHaveAttribute('data-shown');
        await expect(toast.locator('.dk-toast-message')).toHaveText('Round 3 saved.');
        await toast.getByRole('button', { name: 'Undo' }).click();
        await expect(toast.locator('.dk-toast-message')).toHaveText('Round 3 is back as it was.');
        await expect(toast.getByRole('button', { name: 'Undo' })).toBeHidden();
        await expect(toast.locator('.dk-toast-close')).toBeVisible();
    });

    test('opens each live dialog from its button, and returns focus to it once closed', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const live = page.locator('.site-copy:not([inert])');
        const ask = live.getByRole('button', { name: 'End the game' });
        await ask.click();
        const question = live.getByRole('dialog', { name: 'End the game now?' });
        await expect(question).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(question).toBeHidden();
        await expect(ask).toBeFocused();
        const options = live.getByRole('button', { name: 'Round options' });
        await options.click();
        await expect(live.getByRole('heading', { name: 'Round options' })).toBeFocused();
        await live.getByRole('button', { name: 'Done' }).click();
        await expect(options).toBeFocused();
    });

    test("clears the side panel's choices by the keyboard, and says so on the panel's own line", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const live = page.locator('section:has(> #dialog) .site-copy:not([inert])');
        await live.getByRole('button', { name: 'Filters' }).click();
        const panel = live.getByRole('dialog', { name: 'Filters' });
        const sort = panel.getByRole('combobox', { name: 'Sort by' });
        const inStock = panel.getByRole('checkbox', { name: 'In stock only' });
        await sort.selectOption('price');
        await inStock.check();
        const clear = panel.getByRole('button', { name: 'Clear' });
        await clear.press('Enter');
        await expect(sort).toHaveValue('relevance');
        await expect(inStock).not.toBeChecked();
        await expect(clear).toBeFocused();
        await expect(panel.getByRole('log')).toHaveText('Filters cleared.');
    });

    test('opens, works and closes the panel under its button by the keyboard, and closes it as focus leaves', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const live = page.locator('section:has(> #panel-under-its-button) .site-copy:not([inert])');
        const button = live.getByRole('button', { name: 'Color', exact: true });
        const panel = live.getByRole('group', { name: 'Filter by color' });
        const rust = panel.getByRole('checkbox', { name: 'Rust' });
        const blue = panel.getByRole('checkbox', { name: 'Blue' });
        await button.focus();
        await page.keyboard.press('Enter');
        await expect(panel).toBeVisible();
        await expect(rust).toBeChecked();
        // Tab goes from the button into its panel, and Space turns a choice on.
        await page.keyboard.press('Tab');
        await expect(rust).toBeFocused();
        await page.keyboard.press('Tab');
        await page.keyboard.press('Space');
        await expect(blue).toBeChecked();
        // Clear turns every choice off, keeps focus and says so.
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        const clear = panel.getByRole('button', { name: 'Clear' });
        await expect(clear).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(rust).not.toBeChecked();
        await expect(blue).not.toBeChecked();
        await expect(clear).toBeFocused();
        await expect(page.locator(STATUS)).toContainText('No colors chosen.');
        // Done closes it, back on the button, as Escape does.
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
        await expect(panel).toBeHidden();
        await expect(button).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(panel).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(panel).toBeHidden();
        await expect(button).toBeFocused();
        // Focus that moves back past the button closes it too.
        await page.keyboard.press('Enter');
        await expect(panel).toBeVisible();
        await page.keyboard.press('Shift+Tab');
        await expect(panel).toBeHidden();
    });

    test('says under the panel what a page adds to the code shown, and leads to the reference at the version the site pins', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const note = page.locator('section:has(> h2#panel-under-its-button) > .site-lead');
        await expect(note).toContainText('design-kit gives it no action');
        await expect(note.getByRole('link', { name: 'A panel under its button' })).toHaveAttribute(
            'href',
            `${SOURCE}/blob/design-kit-v${PINNED}/packages/design-kit/REFERENCE.md#a-panel-under-its-button`
        );
    });

    test('keeps the open panel over the page inside the window, at each width and twice the text size', async ({
        page,
    }) => {
        for (const [width, scale] of [
            [1280, 1],
            [320, 1],
            [320, 2],
        ] as const) {
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/controls/');
            await textSize(page, scale);
            const live = page.locator(
                'section:has(> #panel-under-its-button) .site-copy:not([inert])'
            );
            await live.getByRole('button', { name: 'Color', exact: true }).click();
            const panel = live.getByRole('group', { name: 'Filter by color' });
            await expect(panel).toBeVisible();
            const box = await panel.boundingBox();
            if (box === null) throw new Error('the open panel draws no box');
            expect(box.x, `${String(width)} at ${String(scale)}`).toBeGreaterThanOrEqual(0);
            expect(box.x + box.width, `${String(width)} at ${String(scale)}`).toBeLessThanOrEqual(
                width
            );
        }
    });

    test('keeps the button of a short field beside its control, on a wide screen and a phone', async ({
        page,
    }) => {
        for (const width of [1280, 320]) {
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/controls/');
            const field = page.locator('.site-copy:not([inert]) .dk-field-short');
            const control = await field.getByLabel('Game code').boundingBox();
            const button = await field.getByRole('button', { name: 'Join' }).boundingBox();
            if (control === null || button === null) throw new Error('the field draws no box');
            expect(button.x, String(width)).toBeGreaterThanOrEqual(control.x + control.width);
            expect(Math.abs(button.y - control.y), String(width)).toBeLessThan(2);
        }
    });

    test('draws a field for code in the face of a code block, with a phone’s corrections off', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const field = page.locator('.site-copy:not([inert])').getByLabel('Query');
        await expect(field).toHaveAttribute('autocorrect', 'off');
        await expect(field).toHaveAttribute('spellcheck', 'false');
        const face = (element: Element) => getComputedStyle(element).fontFamily;
        expect(await field.evaluate(face)).toBe(
            await page.locator('pre code').first().evaluate(face)
        );
    });

    test('shows a badge in a line of text and one on a tile, and sends a set of names to a pill', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const section = page.locator('section:has(> #badges)');
        await expect(section.locator(':scope > h2 + p')).toContainText('Use a pill instead');
        const live = section.locator('.site-copy:not([inert])');
        await expect(live.locator('p > .dk-badge')).toHaveText('Latest');
        await expect(live.locator('.dk-rows-tiles .dk-badge')).toHaveText('New');
    });

    test("shows every stepper's buttons, and the error in both copies past its limit", async ({
        page,
    }) => {
        // Whatever any stepper's status line says from the start, so words said and gone before
        // the line is read are still caught.
        await page.addInitScript(hear, { line: '.dk-stepper-status', into: 'stepperWords' });
        await page.goto('/controls/');
        // A read-only stepper shows its value alone, its buttons hidden while it is read only.
        const steppers = page.locator('.site-copy .dk-stepper:not(:has([readonly]))');
        expect(await steppers.count()).toBeGreaterThan(0);
        for (const stepper of await steppers.all()) {
            await expect(stepper.locator('.dk-stepper-up')).toBeVisible();
        }
        const readOnly = page.locator('.site-copy .dk-stepper:has([readonly])');
        expect(await readOnly.count()).toBeGreaterThan(0);
        for (const stepper of await readOnly.all()) {
            await expect(stepper.locator('.dk-stepper-up')).toBeHidden();
        }
        const past = page
            .locator('.site-state')
            .filter({ hasText: 'A stepper given a number past its limit' });
        // The preview shows its error, is described by it and marked invalid by the kit too.
        const preview = past.locator('.site-other');
        const previewError = preview.locator('.dk-stepper-range');
        const previewField = preview.locator('.dk-stepper-value');
        await expect(previewError).toBeVisible();
        const previewId = await previewError.getAttribute('id');
        expect(previewId).toBeTruthy();
        await expect(previewField).toHaveAttribute(
            'aria-describedby',
            new RegExp(`(^|\\s)${previewId}(\\s|$)`)
        );
        await expect(previewField).toHaveAttribute('aria-invalid', 'true');
        // The live copy shows its error, is described by it and marked invalid, with nothing said
        // as the page loads, all by the kit as it attaches the stepper, and the error goes once
        // the number is right.
        const live = past.locator('.site-copy:not([inert])');
        const error = live.locator('.dk-stepper-range');
        const field = live.getByRole('spinbutton', { name: 'Tricks taken' });
        await expect(error).toBeVisible();
        const id = await error.getAttribute('id');
        expect(id).toBeTruthy();
        await expect(field).toHaveAttribute('aria-describedby', new RegExp(`(^|\\s)${id}(\\s|$)`));
        await expect(field).toHaveAccessibleDescription(/Enter a whole number from 0 to 10\./);
        await expect(field).toHaveAttribute('aria-invalid', 'true');
        // Past two frames and the moment the kit waits before it puts words on a line, any words
        // said as the page loaded would have been put there.
        await page.evaluate(
            () =>
                new Promise((done) =>
                    requestAnimationFrame(() =>
                        requestAnimationFrame(() => window.setTimeout(done, 300))
                    )
                )
        );
        expect(
            await page.evaluate(() => (window as { stepperWords?: string[] }).stepperWords)
        ).toEqual([]);
        await expect(live.locator('.dk-stepper-status')).toHaveText('');
        await live.locator('.dk-stepper-down').click();
        await expect(error).toBeHidden();
        await expect(field).not.toHaveAttribute('aria-invalid', 'true');
    });

    test('draws no app frame and no page that ends in a tab bar', async ({ page }) => {
        await page.goto('/controls/');
        await expect(page.locator('.dk-app, .dk-tabbar-page')).toHaveCount(0);
    });
});

test.describe('the controls page, in the order a reader works', () => {
    const ORDER = [
        'Buttons',
        'Fields',
        'Checkbox field',
        'Stepper',
        'Dialog',
        'Panel under its button',
        'Callouts',
        'Toast',
        'Loading and progress',
        'Theme switch',
        'Copy button',
        'Pills',
        'Badges',
        'Tabs',
        'Eyebrows',
    ];

    test('runs its sections by task, with its list of contents in the same order', async ({
        page,
    }) => {
        await page.goto('/controls/');
        expect(await page.locator('main > section > h2').allTextContents()).toEqual(ORDER);
        expect(
            await page
                .getByRole('navigation', { name: 'On this page' })
                .locator('.dk-contents-list > ul > li > a')
                .allTextContents()
        ).toEqual(ORDER);
    });

    test('draws the toast as one state card, its note above it and its button in its live copy', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const section = page.locator('main > section:has(> h2#toast)');
        const note = section.locator(':scope > h2 + p');
        await expect(note).toContainText('A toast says what just happened');
        // It names the button that shows one, how long each toast stays and the key to its action.
        await expect(note).toContainText('Press Save round 3 to show one.');
        await expect(note).toContainText('stays until you press Undo or close it');
        await expect(note).toContainText('F8');
        await expect(note).toContainText('leaves after five seconds');
        const card = section.locator('.site-state');
        await expect(card).toHaveCount(1);
        const name = (await card.locator('h3.site-state-name').textContent()) ?? '';
        expect(name.length).toBeGreaterThan(0);
        await expect(card.locator('.site-state-attribute code').first()).toHaveText(
            'class="dk-toast"'
        );
        // One copy, live in the visitor's theme, since a toast draws nothing until it is shown.
        const copies = card.locator('.site-copy');
        await expect(copies).toHaveCount(1);
        await expect(copies).toBeVisible();
        const live = card.getByRole('group', { name, exact: true });
        await expect(live).toBeVisible();
        await expect(live.getByRole('button', { name: 'Save round 3' })).toBeVisible();
        await expect(live.locator('.dk-toast')).toHaveCount(1);
        // Nothing of the toast's is left outside its card.
        await expect(section.locator(':scope > p button, :scope > .dk-toast')).toHaveCount(0);
        // Its code, as every card's.
        await card.locator('details.site-code > summary').click();
        await expect(card.getByRole('region', { name: `Markup, ${name}` })).toContainText(
            'dk-toast'
        );
        await expect(card.getByRole('tab', { name: 'React' })).toBeVisible();
        // The one copy takes the card's width at every width.
        for (const width of [390, 768, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const [copy, room] = await Promise.all([
                copies.evaluate((each) => each.getBoundingClientRect().width),
                card.locator('.site-state-copies').evaluate((each) => {
                    const style = getComputedStyle(each);
                    return (
                        each.clientWidth -
                        parseFloat(style.paddingLeft) -
                        parseFloat(style.paddingRight)
                    );
                }),
            ]);
            expect(Math.abs(copy - room), String(width)).toBeLessThanOrEqual(1);
        }
        // The toast is the one card on the page with a single copy.
        await expect(page.locator('.site-state:not(:has(.site-other))')).toHaveCount(1);
    });
});

test.describe('the controls page with no script', () => {
    test.use({ javaScriptEnabled: false });

    test("shows the toast's card with its name and code, and no empty copy where nothing can show it", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const card = page.locator('main > section:has(> h2#toast) .site-state');
        await expect(card).toHaveCount(1);
        await expect(card.locator('h3.site-state-name')).toBeVisible();
        await expect(card.locator('.site-state-attribute')).toBeVisible();
        await expect(card.locator('details.site-code > summary')).toBeVisible();
        await expect(card.locator('.site-state-copies')).toBeHidden();
        await expect(card.getByRole('button', { name: 'Save round 3' })).toBeHidden();
    });
});
