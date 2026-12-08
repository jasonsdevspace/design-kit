import { readFileSync } from 'node:fs';

import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { dropZone, fileField } from '../examples/examples.js';
import {
    colorOf,
    contrast,
    forceColors,
    frames,
    groundOf,
    lengthOf,
    sideways,
    style,
    tabKey,
    writePage,
} from './page.js';
import { doubled } from './text-size.js';

/** The drop zone's handler as the reference prints it, the first script under its heading. */
const HANDLER = (() => {
    const reference = readFileSync(new URL('../REFERENCE.md', import.meta.url), 'utf8');
    const section = reference.slice(reference.indexOf('#### A drop zone'));
    const script = /^```js\n([\s\S]*?)^```/m.exec(section)?.[1];
    if (!script) throw new Error("expected the reference to print the drop zone's handler");
    return script;
})();

/*
 * A file field and a drop zone, as the reference writes them: the field's input named by the
 * field's label and the button's words, reached by Tab with the ring drawn on the button and none
 * after a click, a click at the button's middle opening the chooser that hands the input its file,
 * the input laid over the whole button with no sideways scroll at 1280 and at 320 at twice the text
 * size, a disabled one drawn off and passed over, and the zone's dashed edge at rest and solid in
 * the accent on the highlight with the page's data-over, in forced colors too, with no audit
 * failure in either state.
 */

/** A file field that is off, under a field's label and hint, as a page writes it. */
const DISABLED =
    '<div class="dk-field"><label class="dk-field-label" for="scores">Scores</label>' +
    '<p class="dk-field-hint" id="scores-hint">Scores open once the game ends.</p>' +
    '<label class="dk-button dk-file" id="scores-button"><span class="dk-button-label">Choose a file</span>' +
    '<input type="file" id="scores" aria-describedby="scores-hint" disabled /></label></div>';

/** The two sizes each test in every engine runs at: a wide screen, and a phone at twice the text. */
const SIZES = [
    { name: 'at 1280', width: 1280, double: false },
    { name: 'at 320 at twice the text size', width: 320, double: true },
] as const;

/** The file field, the drop zone and a disabled field between two links, in the theme given. */
const draw = async (
    page: Page,
    browserName: string,
    {
        width = 1280,
        double = false,
        theme = 'light',
    }: {
        readonly width?: number;
        readonly double?: boolean;
        readonly theme?: 'light' | 'dark';
    } = {}
) => {
    await writePage(page, {
        width,
        theme,
        title: 'Import',
        body:
            '<main class="dk-page"><h1>Import</h1><p><a href="#products" id="before">Before</a></p>' +
            renderToStaticMarkup(fileField) +
            renderToStaticMarkup(dropZone) +
            DISABLED +
            '<p><a href="#products" id="after">After</a></p></main>',
    });
    if (double) await doubled(page, browserName);
};

/** The file field's button, the label that holds its input. */
const fieldButton = (page: Page) => page.locator('.dk-field label.dk-file').first();

/** The outline the element is drawn with. */
const ringOf = (locator: Locator) =>
    style(locator, 'outline-style', 'outline-width', 'outline-color');

for (const size of SIZES) {
    test(`draws the ring on the button after Tab and none after a click, ${size.name}`, async ({
        page,
        browserName,
    }) => {
        await draw(page, browserName, size);
        const input = page.locator('#products');
        await page.locator('#before').focus();
        await page.keyboard.press(tabKey(browserName));
        await expect(input).toBeFocused();
        expect(await ringOf(fieldButton(page))).toEqual({
            'outline-style': 'solid',
            'outline-width': `${String(await lengthOf(page, 'var(--dk-ring-width)'))}px`,
            'outline-color': await colorOf(page, 'var(--dk-focus, var(--dk-accent))'),
        });
        // A click, whose chooser the test takes and leaves, shows no ring, in Safari since the
        // click leaves focus off the input, and in the others since focus from a click is not
        // focus-visible.
        await page.locator('h1').click();
        const chooser = page.waitForEvent('filechooser');
        await fieldButton(page).click();
        await chooser;
        expect((await ringOf(fieldButton(page)))['outline-style']).toBe('none');
    });

    test(`opens the chooser from a click at the button's middle and hands the input the file, ${size.name}`, async ({
        page,
        browserName,
    }) => {
        await draw(page, browserName, size);
        const input = page.locator('#products');
        await input.evaluate((element) => {
            const counted = window as unknown as { changes: number };
            counted.changes = 0;
            element.addEventListener('change', () => {
                counted.changes += 1;
            });
        });
        const button = await fieldButton(page).boundingBox();
        if (!button) throw new Error('expected the button to be drawn');
        const chooser = page.waitForEvent('filechooser');
        await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
        await (
            await chooser
        ).setFiles({
            name: 'products.csv',
            mimeType: 'text/csv',
            buffer: Buffer.from('name,price\nTea,4\n'),
        });
        await expect
            .poll(() => input.evaluate((element: HTMLInputElement) => element.files?.[0]?.name))
            .toBe('products.csv');
        await frames(page);
        expect(await page.evaluate(() => (window as unknown as { changes: number }).changes)).toBe(
            1
        );
    });

    test(`lays the input over the whole button with no sideways scroll, ${size.name}`, async ({
        page,
        browserName,
    }) => {
        await draw(page, browserName, size);
        for (const button of await page.locator('label.dk-file').all()) {
            // The input fills the button inside its edge, the box an absolute child is laid in,
            // each side within a hundredth of a pixel, the rounding of a fractional width.
            const off = await button.evaluate((label) => {
                const frame = label.getBoundingClientRect();
                const control = label.querySelector('input')?.getBoundingClientRect();
                if (!control) throw new Error('expected the input to be drawn');
                const edge = getComputedStyle(label);
                const side = (name: string) => Number.parseFloat(edge.getPropertyValue(name));
                return [
                    control.left - (frame.left + side('border-left-width')),
                    control.top - (frame.top + side('border-top-width')),
                    control.right - (frame.right - side('border-right-width')),
                    control.bottom - (frame.bottom - side('border-bottom-width')),
                ].map((length) => Math.abs(length));
            });
            expect(
                Math.max(...off),
                "how far the input stands from the button's edge"
            ).toBeLessThan(0.01);
        }
        expect(await sideways(page)).toBe(0);
    });
}

test('names the input by the field and the button, and reaches it by Tab from the link before it', async ({
    page,
    browserName,
}) => {
    await draw(page, browserName);
    const input = page.locator('#products');
    await expect(input).toHaveAccessibleName('Products Choose a file');
    await expect(input).toHaveAccessibleDescription('A CSV file with a row for each product');
    await expect(page.locator('.dk-drop input')).toHaveAccessibleName('Choose a file');
    await page.locator('#before').focus();
    await page.keyboard.press(tabKey(browserName));
    await expect(input).toBeFocused();
    await page.keyboard.press(tabKey(browserName));
    await expect(page.locator('.dk-drop input')).toBeFocused();
});

test('draws a disabled file field off, passes over it by Tab, and opens no chooser on a click', async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'the off look is the button rule every engine reads');
    await draw(page, browserName);
    const button = page.locator('#scores-button');
    expect(await style(button, 'border-top-color', 'background-color', 'color')).toEqual({
        'border-top-color': await colorOf(page, 'var(--dk-line)'),
        'background-color': 'rgba(0, 0, 0, 0)',
        color: await colorOf(page, 'var(--dk-muted)'),
    });
    await page.locator('.dk-drop input').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    let chosen = 0;
    page.on('filechooser', () => {
        chosen += 1;
    });
    // A click at the button's middle, as a person makes it, since the test's own click waits for
    // a label whose control is off to be enabled.
    const drawn = await button.boundingBox();
    if (!drawn) throw new Error('expected the button to be drawn');
    await page.mouse.click(drawn.x + drawn.width / 2, drawn.y + drawn.height / 2);
    await frames(page);
    expect(chosen).toBe(0);
    await forceColors(page);
    const gray = await colorOf(page, 'GrayText');
    expect(await style(button, 'border-top-color', 'color')).toEqual({
        'border-top-color': gray,
        color: gray,
    });
});

for (const theme of ['light', 'dark'] as const) {
    test(`edges the drop zone dashed at rest and solid in the accent on the highlight with data-over, ${theme}`, async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'chromium', 'the zone is drawn by rules every engine reads');
        await draw(page, browserName, { theme });
        const zone = page.locator('.dk-drop');
        const edge = (locator: Locator) =>
            style(
                locator,
                'border-top-style',
                'border-top-width',
                'border-top-color',
                'background-color',
                'padding-top',
                'padding-left'
            );
        const inset = `${String(await lengthOf(page, 'var(--dk-card-inset)'))}px`;
        expect(await edge(zone)).toEqual({
            'border-top-style': 'dashed',
            'border-top-width': '2px',
            'border-top-color': await colorOf(page, 'var(--dk-control)'),
            'background-color': 'rgba(0, 0, 0, 0)',
            'padding-top': inset,
            'padding-left': inset,
        });
        await zone.evaluate((element) => {
            element.setAttribute('data-over', '');
        });
        const over = await edge(zone);
        expect(over).toEqual({
            'border-top-style': 'solid',
            'border-top-width': '2px',
            'border-top-color': await colorOf(page, 'var(--dk-accent)'),
            'background-color': await page.evaluate(() => {
                const probe = document.createElement('span');
                probe.style.backgroundColor = 'var(--dk-highlight)';
                document.body.append(probe);
                const resolved = getComputedStyle(probe).backgroundColor;
                probe.remove();
                return resolved;
            }),
            'padding-top': inset,
            'padding-left': inset,
        });
        expect(
            contrast(over['border-top-color'] ?? '', await groundOf(zone))
        ).toBeGreaterThanOrEqual(3);
    });
}

test('edges the drop zone dashed in the text color at rest and solid in Highlight with data-over in forced colors', async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'forced colors are emulated alike for these rules');
    await draw(page, browserName);
    await forceColors(page);
    const zone = page.locator('.dk-drop');
    expect(await style(zone, 'border-top-style', 'border-top-color')).toEqual({
        'border-top-style': 'dashed',
        'border-top-color': await colorOf(page, 'CanvasText'),
    });
    await zone.evaluate((element) => {
        element.setAttribute('data-over', '');
    });
    expect(await style(zone, 'border-top-style', 'border-top-color')).toEqual({
        'border-top-style': 'solid',
        'border-top-color': await colorOf(page, 'Highlight'),
    });
});

test('passes the audit with the zone at rest and with a file over it', async ({
    page,
    browserName,
}) => {
    for (const theme of ['light', 'dark'] as const) {
        await draw(page, browserName, { theme });
        expect((await new AxeBuilder({ page }).analyze()).violations, theme).toEqual([]);
        await page.locator('.dk-drop').evaluate((element) => {
            element.setAttribute('data-over', '');
        });
        expect((await new AxeBuilder({ page }).analyze()).violations, theme).toEqual([]);
    }
});

test('draws a drop zone whose input is off with the line color edge, marked or not, and in GrayText in forced colors', async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'the zone is drawn by rules every engine reads');
    await draw(page, browserName);
    const zone = page.locator('.dk-drop');
    await zone.locator('input').evaluate((input: HTMLInputElement) => {
        input.disabled = true;
    });
    const off = {
        'border-top-style': 'dashed',
        'border-top-color': await colorOf(page, 'var(--dk-line)'),
    };
    const edge = () => style(zone, 'border-top-style', 'border-top-color');
    expect(await edge()).toEqual(off);
    await zone.evaluate((element) => {
        element.setAttribute('data-over', '');
    });
    expect(await edge()).toEqual(off);
    await forceColors(page);
    expect(await edge()).toEqual({
        'border-top-style': 'dashed',
        'border-top-color': await colorOf(page, 'GrayText'),
    });
});

test("marks the zone by the reference's handler only for a file, and never while its input is off", async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'the drag events are built by the page in Chromium');
    await draw(page, browserName);
    await page.addScriptTag({ content: HANDLER });
    /** Sends a drag event of the kind given to the zone's words, and says whether it was taken. */
    const drag = (type: string, kind: 'file' | 'text') =>
        page.evaluate(
            ([type, kind]) => {
                const carried = new DataTransfer();
                if (kind === 'file') carried.items.add(new File(['name\n'], 'products.csv'));
                else carried.setData('text/plain', 'Tea');
                const event = new DragEvent(type, {
                    bubbles: true,
                    cancelable: true,
                    dataTransfer: carried,
                });
                document.querySelector('.dk-drop p')?.dispatchEvent(event);
                return event.defaultPrevented;
            },
            [type, kind] as const
        );
    const zone = page.locator('.dk-drop');
    // Selected text dragged over the zone leaves it as it is, and is not taken.
    await drag('dragenter', 'text');
    expect(await drag('dragover', 'text')).toBe(false);
    await expect(zone).not.toHaveAttribute('data-over');
    await drag('dragleave', 'text');
    // A file marks it, holds the mark across a child's leave, and a drop takes it off.
    await drag('dragenter', 'file');
    expect(await drag('dragover', 'file')).toBe(true);
    await expect(zone).toHaveAttribute('data-over', '');
    await drag('dragenter', 'file');
    await drag('dragleave', 'file');
    await expect(zone).toHaveAttribute('data-over', '');
    await drag('drop', 'file');
    await expect(zone).not.toHaveAttribute('data-over');
    // With its input off, a file dragged over the zone leaves it unmarked and is not taken.
    await zone.locator('input').evaluate((input: HTMLInputElement) => {
        input.disabled = true;
    });
    await drag('dragenter', 'file');
    expect(await drag('dragover', 'file')).toBe(false);
    await expect(zone).not.toHaveAttribute('data-over');
});
