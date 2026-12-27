import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { CopyButton, StepperField, ThemeSwitch } from '../src/react.js';
import { box, lengthOf, servePage, writePage } from './page.js';

/*
 * What an inert picture draws with no script: the pieces that wait hidden for a script, a theme
 * switch and a copy button, each with or without its room kept, and a stepper's buttons, drawn as
 * attached at their own displays with nothing in them to reach, a read-only stepper with its value
 * alone and the switch's line for a visitor without script left out. The same pieces in a picture
 * that is not inert, and outside a picture, stay hidden. A dialog, a sheet and a side dialog in a
 * picture are drawn open in their place under the piece before them by the step, the dialog and the
 * sheet in the middle of what holds them and the side dialog at its start, in either direction.
 */

/** The pieces that wait for a script, each with ids of its own under the prefix given. */
const waiting = (prefix: string) =>
    renderToStaticMarkup(
        <>
            <ThemeSwitch id={`${prefix}-theme`} className={`${prefix}-switch`} />
            <ThemeSwitch
                id={`${prefix}-kept`}
                className={`${prefix}-switch-waits`}
                noscript=""
                waits
            />
            <p>
                <code id={`${prefix}-code`}>npm install</code>
            </p>
            <CopyButton name="install command" className={`${prefix}-copy`} />
            <CopyButton name="install command" className={`${prefix}-waits`} waits />
            <StepperField id={`${prefix}-bid`} label="Bid" min={0} max={10} defaultValue={5} />
            <StepperField
                id={`${prefix}-read`}
                label="Rounds played"
                min={0}
                max={10}
                defaultValue={5}
                readOnly
            />
        </>
    );

const WAITING =
    `<main class="dk-page"><h1>Pictures</h1>` +
    `<div class="dk-picture" id="inert" inert>${waiting('inert')}</div>` +
    `<div class="dk-picture" id="bare">${waiting('bare')}</div>` +
    `<div id="outside">${waiting('outside')}</div>` +
    `<div id="shown">${waiting('shown')}</div>` +
    `<p><button type="button" class="dk-button" id="after">After</button></p></main>`;

/** The pieces an attach shows, in the holder given. */
const shownIn = (page: Page, holder: string): Record<string, Locator> => ({
    switch: page.locator(`#${holder} .${holder}-switch`),
    'waiting switch': page.locator(`#${holder} .${holder}-switch-waits`),
    copy: page.locator(`#${holder} .${holder}-copy`),
    'waiting copy': page.locator(`#${holder} .${holder}-waits`),
    'lower button': page
        .locator(`#${holder} #${holder}-bid`)
        .locator('xpath=..')
        .locator('.dk-stepper-down'),
    'raise button': page
        .locator(`#${holder} #${holder}-bid`)
        .locator('xpath=..')
        .locator('.dk-stepper-up'),
});

/** The read-only stepper's buttons in the holder given. */
const readOnlyButtons = (page: Page, holder: string): Locator =>
    page.locator(`#${holder} #${holder}-read`).locator('xpath=..').locator('.dk-button');

const displayOf = (locator: Locator): Promise<string> =>
    locator.evaluate((element) => getComputedStyle(element).display);

test('draws the pieces that wait for a script as attached in an inert picture, at their own displays, with nothing to reach', async ({
    page,
}) => {
    await writePage(page, { title: 'Pictures', body: WAITING });
    // The same pieces shown as an attach shows them, outside any picture, for their own displays.
    await page
        .locator('#shown')
        .evaluate((holder) =>
            holder
                .querySelectorAll<HTMLElement>(
                    '.dk-theme-switch, .dk-copy, .dk-stepper:has(> .dk-stepper-value:not([readonly])) > .dk-button'
                )
                .forEach((element) => (element.hidden = false))
        );
    const pictured = shownIn(page, 'inert');
    const shown = shownIn(page, 'shown');
    for (const [name, piece] of Object.entries(pictured)) {
        await expect(piece, name).toBeVisible();
        const own = shown[name];
        if (!own) throw new Error(`expected ${name} shown`);
        expect(await displayOf(piece), name).toBe(await displayOf(own));
        // Nothing in an inert picture takes focus.
        expect(
            await piece.evaluate((element) => {
                const target = element.matches('button') ? element : element.querySelector('input');
                if (!(target instanceof HTMLElement)) return 'nothing to focus';
                target.focus();
                return document.activeElement === target ? 'focused' : 'passed by';
            }),
            name
        ).toBe('passed by');
    }
    // The switch shows the choice its markup checks, as a first visit's switch does.
    for (const system of await page.locator('#inert input[value="system"]').all())
        await expect(system).toBeChecked();
    // A read-only stepper shows its value alone, as an attached one does.
    await expect(readOnlyButtons(page, 'inert')).toHaveCount(2);
    for (const button of await readOnlyButtons(page, 'inert').all())
        await expect(button).toBeHidden();
    await expect(page.locator('#inert-read')).toBeVisible();
    // A picture that is not inert, and the page outside a picture, keep them hidden.
    for (const holder of ['bare', 'outside']) {
        for (const [name, piece] of Object.entries(shownIn(page, holder)))
            await expect(piece, `${name} in #${holder}`).toBeHidden();
        for (const button of await readOnlyButtons(page, holder).all())
            await expect(button, holder).toBeHidden();
    }
});

test("leaves the switch's line for a visitor without script out of an inert picture, where the switch shows", async ({
    browser,
}) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await servePage(page, { title: 'Pictures', body: WAITING });
    await expect(page.locator('#inert .inert-switch')).toBeVisible();
    await expect(page.locator('#inert .dk-theme-switch-noscript')).toHaveCount(1);
    await expect(page.locator('#inert .dk-theme-switch-noscript')).toBeHidden();
    for (const holder of ['bare', 'outside']) {
        await expect(page.locator(`#${holder} .${holder}-switch`), holder).toBeHidden();
        await expect(page.locator(`#${holder} .dk-theme-switch-noscript`), holder).toBeVisible();
    }
    await context.close();
});

/** Each form of dialog, by the class beside dk-dialog that gives it. */
const KINDS = { dialog: '', sheet: ' dk-dialog-sheet', side: ' dk-dialog-side' } as const;

/** A button and the dialog it would open, closed, in a picture of its own. */
const dialogPicture = ([kind, form]: [string, string]) =>
    `<div class="dk-picture" id="${kind}" inert>` +
    `<button type="button" class="dk-button" aria-haspopup="dialog" aria-controls="${kind}-dialog">Open</button>` +
    `<dialog class="dk-dialog${form}" id="${kind}-dialog" aria-labelledby="${kind}-title">` +
    `<h2 class="dk-dialog-title" id="${kind}-title">End the game?</h2><p>The scores are kept.</p>` +
    `<div class="dk-dialog-actions"><button type="button" class="dk-button dk-button-accent">End game</button></div>` +
    `</dialog></div>`;

const DIALOGS =
    `<main class="dk-page"><h1>Pictures</h1>` +
    Object.entries(KINDS).map(dialogPicture).join('') +
    `</main>`;

for (const dir of ['ltr', 'rtl'] as const) {
    test(`draws a closed dialog, a sheet and a side dialog open in their picture, under the button by the step, read ${dir}`, async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await servePage(page, { title: 'Pictures', body: DIALOGS, dir });
        const step = await lengthOf(page, 'var(--dk-space-4)');
        for (const kind of Object.keys(KINDS)) {
            const picture = page.locator(`#${kind}`);
            const dialog = picture.locator('dialog');
            await expect(dialog, kind).toBeVisible();
            expect(await dialog.evaluate((element) => element.matches(':modal')), kind).toBe(false);
            const button = await box(picture.locator('.dk-button').first(), `${kind}'s button`);
            const drawn = await box(dialog, kind);
            const held = await box(picture, `${kind}'s picture`);
            // In the flow, the step of what holds it under the button.
            expect(drawn.y - (button.y + button.height), kind).toBeCloseTo(step, 0);
            const before = drawn.x - held.x;
            const after = held.x + held.width - (drawn.x + drawn.width);
            expect(drawn.width, kind).toBeLessThan(held.width);
            if (kind === 'side')
                expect(dir === 'ltr' ? before : after, `${kind} at its start`).toBeCloseTo(0, 0);
            else expect(before, `${kind} in the middle`).toBeCloseTo(after, 0);
        }
    });
}

test('gives a pictured dialog, sheet and side dialog the new theme in the frame the page takes it', async ({
    page,
}) => {
    await servePage(page, {
        title: 'Pictures',
        body: DIALOGS,
        theme: 'light',
        // Slowed, so a color held for the length of a motion is still held as it is read.
        css: ':root { --dk-duration-medium: 60s; --dk-duration-short: 60s; }',
    });
    const grounds = () =>
        page.evaluate(
            (kinds) =>
                ['body', ...kinds.map((kind) => `#${kind}-dialog`)].map((name) => {
                    const element = document.querySelector(name);
                    if (!element) throw new Error(`expected ${name}`);
                    return getComputedStyle(element).backgroundColor;
                }),
            Object.keys(KINDS)
        );
    const [before, ...light] = await grounds();
    await page.evaluate(() => {
        document.documentElement.dataset['theme'] = 'dark';
    });
    const [turned, ...dark] = await grounds();
    expect(turned).not.toBe(before);
    // The three share one ground in a theme, so a picture that lags differs from the centered one.
    expect(new Set(light).size).toBe(1);
    expect(new Set(dark).size).toBe(1);
    expect(dark[0]).not.toBe(light[0]);
});

test('starts a dialog first in its picture at the top, and leaves a dialog in a picture that is not inert for a page to open', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const dialog = (id: string) =>
        `<dialog class="dk-dialog" id="${id}" aria-labelledby="${id}-title"><h2 class="dk-dialog-title" id="${id}-title">End the game?</h2></dialog>`;
    await servePage(page, {
        title: 'Pictures',
        body:
            `<main class="dk-page"><h1>Pictures</h1>` +
            `<div class="dk-picture" id="first" inert>${dialog('first-dialog')}</div>` +
            `<div class="dk-picture" id="live"><button type="button" class="dk-button">Open</button>${dialog('live-dialog')}</div>` +
            `</main>`,
        // The page draws the picture's edge, as the reference asks, so no margin passes through.
        css: '#first { border: 1px solid; }',
    });
    // First in its picture, with nothing before it to stand a step under.
    const first = await box(page.locator('#first-dialog'), 'the first dialog');
    expect(first.y - (await box(page.locator('#first'), 'its picture')).y).toBeCloseTo(1, 0);
    // A picture that is not inert keeps its dialog closed, and the page opens it as a modal.
    const live = page.locator('#live-dialog');
    await expect(live).toBeHidden();
    await live.evaluate((element: HTMLDialogElement) => element.showModal());
    await expect(live).toBeVisible();
    expect(await live.evaluate((element) => getComputedStyle(element).position)).toBe('fixed');
    const opened = await box(live, 'the opened dialog');
    expect(opened.x + opened.width / 2).toBeCloseTo(640, 0);
});
