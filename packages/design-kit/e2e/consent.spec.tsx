import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { checkboxField } from '../examples/examples.js';
import { ringByKeyboard, style, tabKey, writePage } from './page.js';

/*
 * The consent box as the reference prints it: the terms the visitor agrees to are linked from a
 * sentence of running text before the field, neither from its label, where a link would take the
 * tap meant for the box, nor from its description, where a screen reader would read the link's
 * words with no sign they are a link. A tap on the label's words toggles the box, and the link is
 * the stop by the keyboard just before the box, as the sentence is read just before it.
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

test('links the terms from a sentence before the field, in neither its label nor its description', async ({
    page,
}) => {
    await open(page);
    const box = boxOf(page);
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
    const described = await box.evaluate((input) =>
        (input.getAttribute('aria-describedby') ?? '')
            .split(' ')
            .filter((id) => id !== '')
            .map((id) => document.getElementById(id)?.querySelectorAll('a').length ?? 0)
    );
    expect(described.length).toBeGreaterThan(0);
    expect(described.every((links) => links === 0)).toBe(true);
    await expect(box).toHaveAccessibleDescription('Error: Check the box to go on.');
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
