import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToString } from 'react-dom/server';

import { bundle } from './bundle.js';
import { App, type Drawn, FORMS } from './dialog-react-page.js';
import { servePage } from './page.js';

/*
 * A dialog React draws, in Chromium, WebKit and Firefox: each form opened by a click and by Enter
 * on its title given `tabIndex={-1}`, whether React drew it in the browser, which writes no
 * `autofocus`, drew it under `StrictMode` in its development build, which attaches it twice, or
 * hydrated markup the server drew, which keeps the attribute. A title given no `tabIndex` opens on
 * the first field after the Close, and a question opens on its first answer given `autoFocus`,
 * however it is drawn. A title given `tabIndex={-1}` takes focus before a field given `autoFocus`
 * in a page React draws in the browser, where no attribute says the field asked for it. A panel React
 * takes away as it closes leaves nothing over the page. Each test
 * first checks the page drew as it says, since a page that hydrates badly is drawn again in the
 * browser and drops what the server wrote.
 */

let production = '';
let development = '';

test.beforeAll(async () => {
    test.setTimeout(180_000);
    production = await bundle('dialog-react-page.tsx');
    development = await bundle('dialog-react-page.tsx', { development: true });
});

type Render = 'client' | 'server' | 'strict';

const RENDERS: readonly (readonly [Render, string])[] = [
    ['client', 'as React draws it in the browser'],
    ['server', 'in a server render'],
    ['strict', 'under StrictMode'],
];

/** What the page drew, read in it. */
const read = (page: Page) =>
    page.evaluate(() => {
        const drawn = window as unknown as Drawn;
        const titles = [...document.querySelectorAll('.dk-dialog-title')];
        return {
            effects: drawn.effects,
            errors: drawn.errors,
            titles: titles.length > 0,
            same:
                drawn.served.length === titles.length &&
                drawn.served.every((title, index) => title === titles[index]),
            marked: [...document.querySelectorAll('[autofocus]')].map((element) => element.id),
        };
    });

/**
 * The page drawn the way given, once every dialog is attached, checked to have drawn that way: a
 * hydrated page keeps the nodes and the `autofocus` the server wrote, recovering from no error, a
 * page drawn in the browser has no `autofocus` anywhere, and one under `StrictMode` ran its effect
 * twice, as only the development build does.
 */
const draw = async (page: Page, render: Render): Promise<void> => {
    const markup = render === 'server' ? renderToString(<App />) : '';
    await servePage(page, {
        title: 'Round 3',
        // Read as UTF-8, so the Close's × hydrates as the same text the server wrote.
        head: '<meta charset="utf-8">',
        body: `<div id="root" data-render="${render}">${markup}</div>`,
        script: render === 'strict' ? development : production,
    });
    await page.waitForFunction(
        (count) => (window as unknown as Partial<Drawn>).attached === count,
        FORMS.length * 2 + 2
    );
    const seen = await read(page);
    expect(seen.titles, 'the dialogs drawn').toBe(true);
    expect(seen.errors, 'errors hydration recovered from').toEqual([]);
    if (render === 'server') {
        expect(seen.same, "the server's titles kept").toBe(true);
        expect(seen.marked, 'autofocus the server wrote').toEqual([
            ...FORMS.map(([name]) => `${name}-held-title`),
            'question-keep',
            'named-field',
        ]);
    } else {
        expect(seen.marked, 'autofocus written in the browser').toEqual([]);
    }
    expect(seen.effects, 'runs of an effect').toBe(render === 'strict' ? 2 : 1);
};

/**
 * Opens a dialog by a click on its button and then by Enter on it, finding focus on the element
 * given each time, and back on the button once Escape closes it.
 */
const opensOn = async (page: Page, id: string, target: Locator): Promise<void> => {
    const opener = page.locator(`#${id}-opener`);
    const dialog = page.locator(`#${id}`);
    for (const how of ['click', 'Enter'] as const) {
        if (how === 'click') await opener.click();
        else {
            await opener.focus();
            await page.keyboard.press('Enter');
        }
        await expect(dialog, `${id} by ${how}`).toBeVisible();
        await expect(target, `${id} by ${how}`).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(opener).toBeFocused();
    }
};

for (const [render, how] of RENDERS) {
    test(`opens each form on a title given tabIndex -1, ${how}`, async ({ page }) => {
        await draw(page, render);
        for (const [name] of FORMS)
            await opensOn(page, `${name}-held`, page.locator(`#${name}-held-title`));
    });

    test(`opens each form on its first field where its title has no tabIndex, ${how}`, async ({
        page,
    }) => {
        await draw(page, render);
        for (const [name] of FORMS)
            await opensOn(page, `${name}-plain`, page.locator(`#${name}-plain-field`));
    });

    test(`opens a question on its first answer given autoFocus, its title given no tabIndex, ${how}`, async ({
        page,
    }) => {
        await draw(page, render);
        await opensOn(page, 'question', page.locator('#question-keep'));
    });
}

test('opens on a title given tabIndex -1 before a field given autoFocus, as React draws it in the browser', async ({
    page,
}) => {
    await draw(page, 'client');
    await opensOn(page, 'named', page.locator('#named-title'));
});

test('leaves nothing over the page where React takes a side panel away as it closes', async ({
    page,
}) => {
    await draw(page, 'client');
    // Slowed, so a scrim left to a motion would still be over the page as it is looked for.
    await page.addStyleTag({ content: ':root { --dk-duration-short: 60s; }' });
    const opener = page.locator('#passing-opener');
    const panel = page.locator('#passing');
    await opener.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#passing-title')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(opener).toBeFocused();
    await expect(page.locator('html')).toHaveCSS('overflow-y', 'visible');
    // A click reaches the button, which opens the panel anew.
    await opener.click();
    await expect(panel).toBeVisible();
});
