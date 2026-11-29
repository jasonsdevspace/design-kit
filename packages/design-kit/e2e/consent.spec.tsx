import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { checkboxField } from '../examples/examples.js';
import { ringByKeyboard, settle, style, tabKey, writePage } from './page.js';

/**
 * In WebKit and Firefox as well: a box's name and description in each engine's tree, a tap on its
 * words, and the order of keyboard stops before it.
 */
const ENGINES = { tag: ['@webkit', '@firefox'] };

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

test(
    'links the terms from a sentence before the field, outside its label',
    ENGINES,
    async ({ page }) => {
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
    }
);

test(
    'describes the box by its error alone, which holds no link and says where the terms are',
    ENGINES,
    async ({ page }) => {
        await open(page);
        const box = boxOf(page);
        await expect(box).toHaveAttribute('aria-describedby', 'terms-error');
        await expect(page.locator('#terms-error').getByRole('link')).toHaveCount(0);
        await expect(box).toHaveAccessibleDescription(
            'Error: Select if you agree to the terms above.'
        );
    }
);

test("toggles the box from a tap on the label's words", ENGINES, async ({ page }) => {
    await open(page);
    const box = boxOf(page);
    await page.locator('#terms-label').getByText('I agree to the terms').tap();
    await expect(box).toBeChecked();
    await page.locator('#terms-label').getByText('I agree to the terms').tap();
    await expect(box).not.toBeChecked();
});

test(
    'reaches the link by the keyboard just before the box, with the ring on it',
    ENGINES,
    async ({ page, browserName }) => {
        await open(page);
        const link = linkOf(page);
        await ringByKeyboard(link, browserName);
        expect(await style(link, 'outline-style')).toEqual({ 'outline-style': 'solid' });
        await page.keyboard.press(tabKey(browserName));
        await expect(boxOf(page)).toBeFocused();
        await page.keyboard.press(`Shift+${tabKey(browserName)}`);
        await expect(link).toBeFocused();
    }
);

/** A field's intro and the field it leads into, as a page writes them. */
const INTRO = `<p class="dk-field-intro"><a href="/terms">Read the terms</a> before you agree to them.</p><div class="dk-field"><label class="dk-choice" for="agree"><input type="checkbox" id="agree" /><span>I agree to the terms</span></label></div>`;

/**
 * The room above the field's intro, from what comes before it or from the top of what holds it,
 * and the room between the intro and the field it leads into, in whole pixels.
 */
const roomAround = (page: Page) =>
    page.locator('.dk-field-intro').evaluate((intro) => {
        const field = intro.nextElementSibling;
        const before = intro.previousElementSibling;
        const holder = intro.parentElement;
        if (!field || !holder) throw new Error('the intro leads into no field');
        const top = intro.getBoundingClientRect();
        const from = before
            ? before.getBoundingClientRect().bottom
            : holder.getBoundingClientRect().top +
              Number.parseFloat(getComputedStyle(holder).paddingTop) +
              Number.parseFloat(getComputedStyle(holder).borderTopWidth);
        return {
            above: Math.round(top.top - from),
            below: Math.round(field.getBoundingClientRect().top - top.bottom),
        };
    });

test(
    "stands the field's intro a plain form's step below the field above it, and the short step above its box",
    ENGINES,
    async ({ page }) => {
        await open(page);
        expect(await roomAround(page)).toEqual({ above: 16, below: 8 });
    }
);

test(
    "leaves no room above the field's intro that opens a plain form",
    ENGINES,
    async ({ page }) => {
        // An edge on the form, so a margin above the intro shows inside it rather than collapsing
        // through the form's top.
        await writePage(page, {
            title: 'Consent',
            body: `<form>${INTRO}</form>`,
            css: 'form { border-top: 1px solid transparent; }',
        });
        expect(await roomAround(page)).toEqual({ above: 0, below: 8 });
    }
);

test(
    "stands the field's intro the flow's step below a paragraph on a content page, the short step above its box, and at the field's measure",
    ENGINES,
    async ({ page }) => {
        await writePage(page, {
            title: 'Consent',
            body: `<main class="dk-page"><h1>Consent</h1><p>Before you start.</p>${INTRO}</main>`,
        });
        const step = await page
            .locator('.dk-page')
            .evaluate((main) =>
                Number.parseFloat(getComputedStyle(main.children[2] as Element).marginTop)
            );
        expect(step).toBeGreaterThan(8);
        expect(await roomAround(page)).toEqual({ above: Math.round(step), below: 8 });
        // The intro holds to the field's measure, so it ends where the field does.
        const measures = await page
            .locator('.dk-field-intro, .dk-field')
            .evaluateAll((parts) => parts.map((part) => getComputedStyle(part).maxWidth));
        expect(measures[0]).not.toBe('none');
        expect(measures[0]).toBe(measures[1]);
    }
);

test(
    "stands the field's intro a dialog's step below its opening words, and the short step above its box",
    ENGINES,
    async ({ page }) => {
        await writePage(page, {
            title: 'Consent',
            width: 390,
            body: `<dialog class="dk-dialog"><h2 class="dk-dialog-title">Before you start</h2><p>For this round.</p>${INTRO}</dialog>`,
        });
        await page.locator('dialog').evaluate((dialog) => {
            (dialog as HTMLDialogElement).showModal();
        });
        await settle(page.locator('dialog'));
        expect(await roomAround(page)).toEqual({ above: 12, below: 8 });
    }
);

test(
    "stands the field's intro the flow's step below a paragraph in a band, a stack on a page, a panel and an app's body, and the short step above its box",
    ENGINES,
    async ({ page }) => {
        for (const [holder, body] of [
            [
                'a band',
                `<section class="dk-band" aria-label="Band"><p>Before you start.</p>${INTRO}</section>`,
            ],
            [
                'a stack on a page',
                `<main class="dk-page"><div class="dk-stack"><p>Before you start.</p>${INTRO}</div></main>`,
            ],
            [
                'a panel',
                `<section class="dk-panel" aria-label="Panel"><p>Before you start.</p>${INTRO}</section>`,
            ],
            [
                "an app's body",
                `<div class="dk-app"><main class="dk-app-body"><p>Before you start.</p>${INTRO}</main></div>`,
            ],
        ] as const) {
            await writePage(page, { title: 'Consent', width: 390, body });
            const step = await page
                .locator('.dk-field-intro')
                .evaluate((intro) => Number.parseFloat(getComputedStyle(intro).marginTop));
            expect(step, holder).toBeGreaterThan(8);
            expect(await roomAround(page), holder).toEqual({ above: Math.round(step), below: 8 });
        }
    }
);
