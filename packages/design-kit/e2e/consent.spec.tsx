import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { checkboxField } from '../examples/examples.js';
import { ringByKeyboard, style, writePage } from './page.js';

/*
 * The consent box as the reference prints it: its hint links the terms the visitor agrees to, from
 * outside the label, so a tap on the label's words toggles the box while a tap on the link opens
 * the terms and leaves the box as it was. The hint still describes the box, before its error, and
 * the link is the next stop by the keyboard after the box, with the ring on it.
 */

/** The reference's checkbox fields, on a phone's screen that takes taps. */
const open = async (page: Page) => {
    await writePage(page, {
        width: 390,
        title: 'Consent',
        body: `<main class="dk-page"><h1>Consent</h1><form>${renderToStaticMarkup(checkboxField)}</form></main>`,
    });
    // The terms are a page of the site's own, which this page written into the browser has none of.
    await page
        .locator('#terms-hint a')
        .evaluateAll((links) =>
            links.forEach((link) =>
                link.addEventListener('click', (event) => event.preventDefault())
            )
        );
};

test.use({ hasTouch: true });

test('links the terms from the hint, outside the label, which still describes the box', async ({
    page,
}) => {
    await open(page);
    const terms = page.getByRole('checkbox', { name: 'I agree to the terms', exact: true });
    const link = page.locator('#terms-hint').getByRole('link', { name: 'Read the terms' });
    await expect(link).toHaveAttribute('href', '/terms');
    await expect(page.locator('#terms-label').getByRole('link')).toHaveCount(0);
    await expect(terms).toHaveAttribute('aria-describedby', 'terms-hint terms-error');
    await expect(terms).toHaveAccessibleDescription(
        'Read the terms Error: Check the box to go on.'
    );
});

test("toggles the box from a tap on the label's words, and not from a tap on the link", async ({
    page,
}) => {
    await open(page);
    const terms = page.getByRole('checkbox', { name: 'I agree to the terms', exact: true });
    await page.locator('#terms-label').getByText('I agree to the terms').tap();
    await expect(terms).toBeChecked();
    await page.locator('#terms-hint').getByRole('link', { name: 'Read the terms' }).tap();
    await expect(terms).toBeChecked();
    await page.locator('#terms-label').getByText('I agree to the terms').tap();
    await expect(terms).not.toBeChecked();
    await page.locator('#terms-hint').getByRole('link', { name: 'Read the terms' }).tap();
    await expect(terms).not.toBeChecked();
});

test('reaches the link by the keyboard next after the box, with the ring on it', async ({
    page,
    browserName,
}) => {
    await open(page);
    const terms = page.getByRole('checkbox', { name: 'I agree to the terms', exact: true });
    const link = page.locator('#terms-hint').getByRole('link', { name: 'Read the terms' });
    await ringByKeyboard(terms, browserName);
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    expect(await style(link, 'outline-style')).toEqual({ 'outline-style': 'solid' });
});
