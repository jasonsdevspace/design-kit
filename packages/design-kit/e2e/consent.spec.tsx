import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { checkboxField } from '../examples/examples.js';
import { ringByKeyboard, style, tabKey, writePage } from './page.js';

/*
 * The consent box as the reference prints it: the terms the visitor agrees to are linked from a
 * sentence just before the field, outside its label, where a link would take the tap meant for the
 * box. The box is described by its error alone, which holds no link and says where the terms are,
 * since a refused submit moves focus to the box past the sentence. A tap on the label's words
 * toggles the box, the link is the stop by the keyboard just before the box, as the sentence is
 * read just before it, and the sentence stands nearer the box than the field above it.
 */

test.use({ hasTouch: true });

/** The reference's checkbox fields, on a phone's screen that takes taps. */
const open = async (page: Page) => {
    await writePage(page, {
        width: 390,
        title: 'Consent',
        body: `<main class="dk-page"><h1>Consent</h1><form>${renderToStaticMarkup(checkboxField)}</form></main>`,
    });
};

const boxOf = (page: Page) =>
    page.getByRole('checkbox', { name: 'I agree to the terms', exact: true });

const linkOf = (page: Page) => page.getByRole('link', { name: 'Read the terms', exact: true });

test('links the terms from a sentence before the field, outside its label', async ({ page }) => {
    await open(page);
    await expect(linkOf(page)).toHaveAttribute('href', '/terms');
    // The sentence comes before the field, so it is read before the box.
    expect(
        await linkOf(page).evaluate(
            (link, field) =>
                Boolean(link.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING),
            await page.locator('#terms').elementHandle()
        )
    ).toBe(true);
    await expect(page.locator('#terms-label').getByRole('link')).toHaveCount(0);
});

test('describes the box by its error alone, which holds no link and says where the terms are', async ({
    page,
}) => {
    await open(page);
    const box = boxOf(page);
    await expect(box).toHaveAttribute('aria-describedby', 'terms-error');
    await expect(page.locator('#terms-error').getByRole('link')).toHaveCount(0);
    await expect(box).toHaveAccessibleDescription('Error: Select if you agree to the terms above.');
});

test("toggles the box from a tap on the label's words", async ({ page }) => {
    await open(page);
    const box = boxOf(page);
    await page.locator('#terms-label').getByText('I agree to the terms').tap();
    await expect(box).toBeChecked();
    await page.locator('#terms-label').getByText('I agree to the terms').tap();
    await expect(box).not.toBeChecked();
});

test('reaches the link by the keyboard just before the box, with the ring on it', async ({
    page,
    browserName,
}) => {
    await open(page);
    const link = linkOf(page);
    await ringByKeyboard(link, browserName);
    expect(await style(link, 'outline-style')).toEqual({ 'outline-style': 'solid' });
    await page.keyboard.press(tabKey(browserName));
    await expect(boxOf(page)).toBeFocused();
    await page.keyboard.press(`Shift+${tabKey(browserName)}`);
    await expect(link).toBeFocused();
});

test("sets the field's intro nearer the box it leads into than the field above it, in a plain form", async ({
    page,
}) => {
    await open(page);
    const gaps = await page.locator('#terms').evaluate((box) => {
        const field = box.closest('.dk-field');
        const line = field?.previousElementSibling;
        const above = line?.previousElementSibling;
        if (!field || !line || !above) throw new Error('the line has no field on either side');
        const top = above.getBoundingClientRect();
        const middle = line.getBoundingClientRect();
        const bottom = field.getBoundingClientRect();
        return { above: middle.top - top.bottom, below: bottom.top - middle.bottom };
    });
    expect(gaps.below).toBeGreaterThan(0);
    expect(gaps.below, JSON.stringify(gaps)).toBeLessThan(gaps.above);
});
