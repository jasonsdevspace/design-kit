import { expect, type Page, test } from '@playwright/test';

import { BASE } from '../src/routes.js';
import { BEHAVIOR } from './pages.js';

/*
 * The behavior page: each example working, by pointer and by keyboard, with what its status line
 * says, two loads pressed at once, and what the page says with no script.
 */

/** What the status line of the behavior page's example under a heading said last, as shown. */
const saidUnder = (page: Page, heading: string) =>
    page
        .locator('section')
        .filter({ has: page.getByRole('heading', { name: heading, level: 2 }) })
        .locator('.site-said-words');

test.describe('the behavior page', () => {
    test('leads from each section to the piece it shows working, alone on its own page', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const expected: Readonly<Record<string, readonly string[]>> = {
            'A refused form': [`${BASE}controls/#fields`],
            'A busy button': [`${BASE}controls/#buttons`],
            'Arrow keys through a grid': [`${BASE}app-pieces/#button-grid`],
            'Focus moved after a change': [`${BASE}app-pieces/#rows`],
            'Loading, and a failure': [
                `${BASE}controls/#loading-and-progress`,
                `${BASE}controls/#callouts`,
            ],
        };
        const sections = page.locator('main section:has(> h2)');
        await expect(sections).toHaveCount(Object.keys(expected).length);
        for (const [name, hrefs] of Object.entries(expected)) {
            const section = sections.filter({
                has: page.getByRole('heading', { level: 2, name, exact: true }),
            });
            // In the words before the example, so a reader meets them before trying it.
            const links = await section
                .locator(':scope > p:not(.site-said) a[href]')
                .evaluateAll((all) =>
                    all
                        .filter(
                            (link) =>
                                link.compareDocumentPosition(
                                    link.closest('section')?.querySelector('.site-behavior') ?? link
                                ) & Node.DOCUMENT_POSITION_FOLLOWING
                        )
                        .map((link) => link.getAttribute('href'))
                );
            expect(links, name).toEqual(hrefs);
        }
    });

    test('says nothing, holds nothing busy and reads no alert as it loads', async ({ page }) => {
        await page.goto(BEHAVIOR);
        // Past the wait any busy button or loading line would show after.
        await page.waitForTimeout(1000);
        const lines = page.locator('main .site-behavior .screen-status');
        expect(await lines.count()).toBeGreaterThan(0);
        expect(await lines.allTextContents()).toEqual(
            Array.from({ length: await lines.count() }, () => '')
        );
        await expect(page.locator('main [data-busy], main [aria-busy="true"]')).toHaveCount(0);
        await expect(page.locator('main .dk-loading')).toHaveCount(0);
        expect((await page.locator('main [role="alert"]').allTextContents()).join('').trim()).toBe(
            ''
        );
        expect(new Set(await page.locator('.site-said-words').allTextContents())).toEqual(
            new Set(['nothing yet.'])
        );
    });

    test('refuses a form with its fields empty, then saves it once they are right', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const said = saidUnder(page, 'A refused form');
        await page.getByRole('button', { name: 'Save rule' }).click();
        await expect(page.locator('#rule-name')).toBeFocused();
        await expect(page.locator('#rule-name')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#rule-email')).toHaveAttribute('aria-invalid', 'true');
        await expect(said).toContainText('Rule name');
        await page.locator('#rule-name').fill('Trail shoes under $90');
        await page.locator('#rule-email').fill('not an address');
        await page.getByRole('button', { name: 'Save rule' }).click();
        await expect(page.locator('#rule-email')).toBeFocused();
        await expect(said).toContainText('Email for alerts');
        await page.locator('#rule-email').fill('ann@example.com');
        await page.getByRole('button', { name: 'Save rule' }).click();
        await expect(said).toHaveText('“The rule was saved.”');
        await expect(page.locator('#rule-form [aria-invalid="true"]')).toHaveCount(0);
    });

    test('draws the refused form as a plain form, its Save rule a field space under the field above', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const form = page.locator('#rule-form');
        await expect(form).not.toHaveAttribute('class');
        const save = page.getByRole('button', { name: 'Save rule' });
        await expect(save).toBeVisible();
        for (const width of [390, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const { gap, space } = await form.evaluate((element) => {
                const fields = element.querySelectorAll(':scope > .dk-field');
                const last = fields[fields.length - 1]?.getBoundingClientRect();
                const row = element.querySelector(':scope > .dk-actions')?.getBoundingClientRect();
                const probe = document.createElement('div');
                probe.style.blockSize = 'var(--dk-space-4)';
                element.append(probe);
                const measured = probe.getBoundingClientRect().height;
                probe.remove();
                return { gap: (row?.top ?? 0) - (last?.bottom ?? 0), space: measured };
            });
            expect(space, String(width)).toBeGreaterThan(0);
            expect(Math.abs(gap - space), String(width)).toBeLessThanOrEqual(0.5);
        }
    });

    test('holds the busy button off while it saves, says its words once the wait has passed, then the result', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const said = saidUnder(page, 'A busy button');
        const button = page.getByRole('button', { name: 'Save the round' });
        await button.click();
        await expect(button).toHaveAttribute('data-busy', 'Saving the round.');
        await expect(button).toHaveAttribute('aria-disabled', 'true');
        await expect(said).toHaveText('“Saving the round.”');
        await expect(said).toHaveText('“The round was saved.”', { timeout: 6000 });
        await expect(button).not.toHaveAttribute('data-busy');
        await expect(button).not.toHaveAttribute('aria-disabled');
    });

    test('moves through the grid by the arrow keys from one stop, and says the count once the presses stop', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const cards = page.locator('#hand button');
        await expect(page.locator('#hand button[tabindex="0"]')).toHaveCount(1);
        const card = (name: string) => page.locator('#hand').getByRole('button', { name });
        await card('3').focus();
        await page.keyboard.press('ArrowRight');
        await expect(card('4')).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(card('8')).toBeFocused();
        await page.keyboard.press('End');
        await expect(card('10')).toBeFocused();
        await page.keyboard.press('Home');
        await expect(card('3')).toBeFocused();
        await page.keyboard.press('Space');
        await expect(card('3')).toHaveAttribute('aria-pressed', 'true');
        await card('10').click({ force: true });
        await expect(card('10')).toHaveAttribute('aria-pressed', 'false');
        await expect(saidUnder(page, 'Arrow keys through a grid')).toHaveText('“3 cards chosen.”');
        expect(await cards.count()).toBeGreaterThan(4);
    });

    test('moves focus to the next row as a row goes, and to the heading once none is left', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const said = saidUnder(page, 'Focus moved after a change');
        await page.locator('#remove-ana').click();
        await expect(page.locator('#remove-ben')).toBeFocused();
        await expect(said).toHaveText('“Ana was removed.”');
        await page.locator('#remove-dee').click();
        await expect(page.locator('#remove-cy')).toBeFocused();
        await page.locator('#remove-cy').click();
        await expect(page.locator('#remove-ben')).toBeFocused();
        await page.locator('#remove-ben').click();
        await expect(page.locator('#players-heading')).toBeFocused();
        await expect(said).toHaveText('“Ben was removed.”');
        await expect(page.locator('#players')).toBeHidden();
        await expect(page.locator('#players-none')).toHaveText(
            'No players left. Press Put the players back to bring them back.'
        );
        await page.getByRole('button', { name: 'Put the players back' }).click();
        await expect(page.locator('#players > li')).toHaveCount(4);
        await expect(page.locator('#players-none')).toBeHidden();
        await expect(said).toHaveText('“The players are back.”');
    });

    test('marks the product busy while it loads, reads a failure as an alert, and Try again takes focus to its heading', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        const said = saidUnder(page, 'Loading, and a failure');
        const product = page.locator('#product');
        await page.getByRole('button', { name: 'Load again' }).click();
        await expect(product).toHaveAttribute('aria-busy', 'true');
        await expect(product.locator('.dk-loading')).toBeVisible();
        await expect(said).toHaveText('“Loading the product.”');
        await expect(said).toHaveText('“Product loaded.”', { timeout: 5000 });
        await expect(product).not.toHaveAttribute('aria-busy');
        const fail = page.getByRole('button', { name: 'Show the failure' });
        await fail.click();
        const alert = page.locator('#product-failure [role="alert"]');
        // The callout's hidden word comes first, then the failure.
        await expect(alert).toHaveText(
            'Error: The product could not be loaded. Check your connection, then choose Try again.',
            { timeout: 5000 }
        );
        await expect(fail).toBeFocused();
        await expect(product).not.toHaveAttribute('aria-busy');
        await page.getByRole('button', { name: 'Try again' }).click();
        await expect(page.locator('#product-heading')).toBeFocused();
        await expect(alert).toHaveText('');
        await expect(said).toHaveText('“Product loaded.”', { timeout: 5000 });
    });
});

test.describe('the behavior page, with two loads at once', () => {
    test('shows only the newest load when Load again is pressed twice', async ({ page }) => {
        // The page's own clock, so the loads end when the test moves it and never by a race.
        await page.clock.install();
        await page.goto(BEHAVIOR);
        const product = page.locator('#product');
        const load = page.getByRole('button', { name: 'Load again' });
        await load.click();
        await page.clock.runFor(1000);
        await load.click();
        await expect(product).toHaveAttribute('aria-busy', 'true');
        // Past when the first load would end, the second is still loading.
        await page.clock.runFor(1500);
        await expect(product).toHaveAttribute('aria-busy', 'true');
        await expect(product.locator('.dk-loading')).toHaveCount(1);
        await expect(saidUnder(page, 'Loading, and a failure')).not.toHaveText('“Product loaded.”');
        await page.clock.runFor(1000);
        await expect(product).not.toHaveAttribute('aria-busy');
        await expect(product.locator('p')).toHaveCount(1);
        await expect(saidUnder(page, 'Loading, and a failure')).toHaveText('“Product loaded.”');
    });
});

test.describe('the behavior page with no script', () => {
    test.use({ javaScriptEnabled: false });

    test('says the examples need scripts, and offers no Save rule that would send the form', async ({
        page,
    }) => {
        await page.goto(BEHAVIOR);
        // Playwright's text search passes over a noscript's words, so the paragraph is found by place.
        const noscript = page.locator('main > noscript > p');
        await expect(noscript).toBeVisible();
        await expect(page.locator('#rule-save')).toBeHidden();
        await expect(page.locator('#rule-save')).toBeDisabled();
        await expect(page.locator('#hand')).toBeHidden();
        // Enter in a field presses a form's first submit even where it is hidden, so it is off too,
        // and nothing is sent to the address bar.
        const before = page.url();
        await page.locator('#rule-name').fill('Trail shoes');
        await page.locator('#rule-email').fill('ann@example.com');
        await page.locator('#rule-name').press('Enter');
        await page.waitForLoadState();
        expect(page.url()).toBe(before);
        await expect(page.locator('#save-round, #product-load, #players-back')).toHaveCount(3);
        for (const id of ['#save-round', '#product-load', '#players-back']) {
            await expect(page.locator(id), id).toBeHidden();
        }
    });
});
