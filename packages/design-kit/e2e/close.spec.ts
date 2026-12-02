import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

import { colorOf, forceColors, ringByKeyboard, tabKey, writePage } from './page.js';
import { lineTops } from './spacing.js';
import { textSize } from './text-size.js';

/*
 * A quiet Close in the top corner of a dialog and of a panel, in a dk-close after the title: the
 * title wraps beside it rather than run under it, the Close is the target and its ring stays inside
 * what holds it, the keyboard meets the title's question first and the Close after, and a dialog's
 * Close closes it with no script.
 */

const CLOSE = `<button type="submit" class="dk-button dk-button-text dk-button-quiet" value="close"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button>`;

const BODY = `<main class="dk-page"><h1>Round 3</h1>
<div class="dk-panel" id="tips"><h2 class="dk-panel-title">Round tips for a table that has never played before</h2><div class="dk-close"><button type="button" class="dk-button dk-button-text dk-button-quiet"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close round tips</span></button></div><p>Ana deals first, and the cards go round to the left.</p></div>
<div class="dk-panel dk-panel-raised" id="resume"><p class="dk-eyebrow">In play</p><h2 class="dk-panel-title">Flip 7, round 4</h2><div class="dk-close"><button type="button" class="dk-button dk-button-text dk-button-quiet"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close the game in play</span></button></div><p>Ana is next to score.</p><a class="dk-button dk-button-accent" href="#game">Continue</a></div>
<div class="dk-panel" id="gone" hidden><h2 class="dk-panel-title">Gone</h2><div class="dk-close"><button type="button" class="dk-button dk-button-text dk-button-quiet"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close gone</span></button></div></div>
</main>
<dialog class="dk-dialog" id="end-game" aria-labelledby="end-game-title">
<h2 class="dk-dialog-title" id="end-game-title">End the game now, with two rounds still to play?</h2>
<form class="dk-close" method="dialog">${CLOSE}</form>
<p>The scores so far are kept in the history.</p>
<form method="dialog" class="dk-dialog-actions">
<button type="submit" class="dk-button" value="keep" autofocus>Keep playing</button>
<button type="submit" class="dk-button dk-button-accent" value="end">End the game</button>
</form></dialog>`;

/** Opens the dialog as a modal, as the kit's attach function does. */
const openDialog = (page: Page) =>
    page.locator('#end-game').evaluate((dialog: HTMLDialogElement) => dialog.showModal());

/** Where the title, the Close and what holds them sit, and how many lines the title takes. */
const corner = async (page: Page, holder: string) => ({
    lines: (
        await lineTops(
            page.locator(`${holder} > .dk-close`).locator('xpath=preceding-sibling::*[1]')
        )
    ).length,
    ...(await page.locator(holder).evaluate((element) => {
        const title = element.querySelector(':scope > :has(+ .dk-close)');
        const close = element.querySelector(':scope > .dk-close button');
        if (!title || !close) throw new Error('no title or no Close');
        const style = getComputedStyle(element);
        const box = element.getBoundingClientRect();
        const inner = {
            top: box.top + parseFloat(style.borderTopWidth),
            right: box.right - parseFloat(style.borderRightWidth),
            left: box.left + parseFloat(style.borderLeftWidth),
        };
        const words = title.getBoundingClientRect();
        const button = close.getBoundingClientRect();
        // The first line's box, which the Close stands beside.
        const range = document.createRange();
        range.selectNodeContents(title);
        const first = range.getClientRects()[0] ?? words;
        return {
            inner,
            paddingRight: parseFloat(style.paddingRight),
            title: { top: words.top, right: words.right, bottom: words.bottom },
            close: {
                top: button.top,
                right: button.right,
                left: button.left,
                width: button.width,
                height: button.height,
            },
            firstLine: first.top + first.height / 2,
            closeMiddle: button.top + button.height / 2,
        };
    })),
});

for (const [width, scale] of [
    [320, 1],
    [320, 2],
    [1280, 1],
    [1280, 2],
] as const)
    test(
        `sets a quiet Close in the top corner of a dialog and a panel, at the target and clear of the title, ${String(width)} wide at ${String(scale)} times the text`,
        scale === 1 ? {} : { tag: '@no-webkit' },
        async ({ page, browserName }) => {
            test.skip(
                browserName !== 'chromium' && scale !== 1,
                'the text size is set through Chromium'
            );
            if (scale !== 1) await textSize(page, scale);
            await writePage(page, { width, title: 'Round 3', body: BODY });
            const least = 44 * scale;
            /** The Close in a holder is the target, in the corner, clear of its title, its ring clear of what follows. */
            const holds = async (holder: string) => {
                const at = `${holder}, ${String(width)} at ${String(scale)}`;
                const drawn = await corner(page, holder);
                // The Close is the target, at the end of the first row, and the title stops short of it.
                expect(drawn.close.width, at).toBeGreaterThanOrEqual(least);
                expect(drawn.close.height, at).toBeGreaterThanOrEqual(least);
                expect(drawn.close.left, at).toBeGreaterThanOrEqual(drawn.title.right - 0.5);
                expect(drawn.close.top, at).toBeLessThan(drawn.title.bottom);
                expect(drawn.inner.right - drawn.close.right, at).toBeLessThanOrEqual(
                    drawn.paddingRight + 0.5
                );
                // The long title wraps beside the Close on a phone rather than run under it.
                if (width === 320) expect(drawn.lines, at).toBeGreaterThan(1);
                // The Close stands on the title's first line, where the title follows nothing. At twice
                // the text a held padding, a dialog's or a panel's on a phone, leaves no room above it,
                // and the Close keeps its ring inside what holds it instead.
                if (scale === 1) {
                    expect(Math.abs(drawn.closeMiddle - drawn.firstLine), at).toBeLessThanOrEqual(
                        1
                    );
                }
                // Focused, the Close's ring clears what follows it.
                const button = page.locator(`${holder} > .dk-close button`);
                await ringByKeyboard(button, browserName);
                const clear = await button.evaluate((element) => {
                    const style = getComputedStyle(element);
                    const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
                    const next = element.closest('.dk-close')?.nextElementSibling;
                    if (!next) throw new Error('nothing follows the Close');
                    return (
                        next.getBoundingClientRect().top -
                        (element.getBoundingClientRect().bottom + reach)
                    );
                });
                expect(clear, at).toBeGreaterThanOrEqual(-0.5);
            };
            await holds('#tips');
            // What comes before the Close stays where it is written, an eyebrow above the title, and a
            // button among the panel's parts keeps its own width rather than the panel's.
            const resume = await page.locator('#resume').evaluate((panel) => {
                const style = getComputedStyle(panel);
                return {
                    eyebrow: panel.querySelector('.dk-eyebrow')?.getBoundingClientRect().top ?? 0,
                    title: panel.querySelector('.dk-panel-title')?.getBoundingClientRect().top ?? 0,
                    button:
                        panel.querySelector(':scope > a.dk-button')?.getBoundingClientRect()
                            .width ?? 0,
                    room:
                        panel.clientWidth -
                        parseFloat(style.paddingLeft) -
                        parseFloat(style.paddingRight),
                };
            });
            expect(resume.eyebrow, String(width)).toBeLessThan(resume.title);
            // On a wide screen, where a button's words leave the panel room, it keeps its own width.
            if (width === 1280) expect(resume.button, String(width)).toBeLessThan(resume.room / 2);
            await openDialog(page);
            await holds('#end-game');
            // The Close and its ring stay inside the dialog, which clips what it scrolls.
            const close = page.locator('#end-game .dk-close button');
            await ringByKeyboard(close, browserName);
            const ring = await close.evaluate((button) => {
                const style = getComputedStyle(button);
                const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
                const box = button.getBoundingClientRect();
                const holder = button.closest('dialog');
                if (!holder) throw new Error('no dialog');
                // The dialog scrolls, so it clips inside its border, where the ring has to stay.
                const dialog = holder.getBoundingClientRect();
                const edge = getComputedStyle(holder);
                return {
                    top: box.top - reach - (dialog.top + parseFloat(edge.borderTopWidth)),
                    right: dialog.right - parseFloat(edge.borderRightWidth) - (box.right + reach),
                };
            });
            expect(ring.top, String(width)).toBeGreaterThanOrEqual(0);
            expect(ring.right, String(width)).toBeGreaterThanOrEqual(0);
        }
    );

test(
    "pads a dialog on a page with an app by a phone's step at every width, its Close on its title's line",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await writePage(page, {
            width: 1280,
            title: 'Round 3',
            body: `<div class="dk-app"></div>${BODY}`,
        });
        await openDialog(page);
        expect(
            await page
                .locator('#end-game')
                .evaluate((dialog) => getComputedStyle(dialog).paddingTop)
        ).toBe('16px');
        const drawn = await corner(page, '#end-game');
        expect(Math.abs(drawn.closeMiddle - drawn.firstLine)).toBeLessThanOrEqual(1);
    }
);

test("opens a dialog on its first answer, meets the Close after the title's question, and closes by it with no script", async ({
    page,
    browserName,
}) => {
    await writePage(page, { width: 390, title: 'Round 3', body: BODY });
    await openDialog(page);
    const dialog = page.getByRole('dialog', { name: /End the game now/ });
    await expect(dialog.getByRole('button', { name: 'Keep playing' })).toBeFocused();
    await page.keyboard.press(`Shift+${tabKey(browserName)}`);
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    expect(
        await page
            .locator('#end-game')
            .evaluate((element: HTMLDialogElement) => element.returnValue)
    ).toBe('close');
});

test("names a panel's Close for what it closes, and draws a closed dialog with a Close not at all", async ({
    page,
}) => {
    await writePage(page, { width: 390, title: 'Round 3', body: BODY });
    await expect(page.getByRole('button', { name: 'Close round tips' })).toBeVisible();
    await expect(page.locator('#end-game')).toBeHidden();
    // A panel hidden by its page, as its Close asks, is drawn not at all.
    await expect(page.locator('#gone')).toBeHidden();
});

test('keeps the Close drawn in forced colors, its × in the text and its ring on focus', async ({
    page,
    browserName,
}) => {
    await forceColors(page);
    await writePage(page, { width: 390, title: 'Round 3', body: BODY });
    await openDialog(page);
    const close = page.locator('#end-game .dk-close button');
    await ringByKeyboard(close, browserName);
    const drawn = await close.evaluate((button) => ({
        mark: getComputedStyle(button.querySelector('[aria-hidden="true"]') ?? button).color,
        ring: getComputedStyle(button).outlineStyle,
    }));
    expect(drawn.ring).not.toBe('none');
    expect([await colorOf(page, 'ButtonText'), await colorOf(page, 'LinkText')]).toContain(
        drawn.mark
    );
});

for (const theme of ['light', 'dark'] as const)
    test(
        `has no audit findings with a Close in the corner, in the ${theme} theme`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            await writePage(page, { width: 390, theme, title: 'Round 3', body: BODY });
            expect(
                (await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => id)
            ).toEqual([]);
            await openDialog(page);
            expect(
                (await new AxeBuilder({ page }).include('dialog').analyze()).violations.map(
                    ({ id }) => id
                )
            ).toEqual([]);
        }
    );

/*
 * A quiet Close a page marks as ending its own head row, as a guided tour's sheet draws one, in a
 * sheet that scrolls and so clips at its padding, and in a panel, whose padding is held at a large
 * text size, with no rule of the page's on the Close itself.
 */
const MARK = (name: string) =>
    `<button type="button" class="dk-button dk-button-text dk-button-quiet dk-button-end"><span aria-hidden="true">×</span><span class="dk-visually-hidden">${name}</span></button>`;

const HEAD = (dir: string) =>
    `<main class="dk-page"><section class="sheet" dir="${dir}" aria-label="Tour"><div class="head"><p>Stop 2 of 5</p>${MARK('Close the tour')}</div><p>Filters narrow the list.</p></section>
<div class="dk-panel" dir="${dir}"><div class="head"><p>Round tips</p>${MARK('Close round tips')}</div><p>Ana deals first.</p></div></main>`;

const SHEET = `.sheet { overflow: auto; padding: 1rem; border: 1px solid; }
.head { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
.head p { margin: 0; }`;

for (const [width, scale] of [
    [320, 1],
    [1280, 1],
    [320, 2],
    [1280, 2],
] as const)
    for (const dir of ['ltr', 'rtl'])
        test(
            `sets a quiet Close's mark on the content edge where it ends a head row, ${dir}, ${String(width)} wide at ${String(scale)} times the text`,
            scale === 1 ? {} : { tag: '@no-webkit' },
            async ({ page, browserName }) => {
                await textSize(page, scale);
                await writePage(page, { width, title: 'Tour', body: HEAD(dir), css: SHEET });
                for (const holder of ['.sheet', '.dk-panel']) {
                    const close = page.locator(`${holder} .head button`);
                    await ringByKeyboard(close, browserName);
                    const drawn = await close.evaluate((button, rtl) => {
                        const sheet = button.closest('.sheet, .dk-panel');
                        const mark = button.querySelector('[aria-hidden="true"]');
                        if (!sheet || !mark) throw new Error('no holder or no mark');
                        const style = getComputedStyle(sheet);
                        const box = sheet.getBoundingClientRect();
                        const reach =
                            parseFloat(getComputedStyle(button).outlineWidth) +
                            parseFloat(getComputedStyle(button).outlineOffset);
                        const target = button.getBoundingClientRect();
                        const glyph = mark.getBoundingClientRect();
                        // The holder may clip inside its border, so the ring stays inside its padding box.
                        const inner = {
                            left: box.left + sheet.clientLeft,
                            right: box.left + sheet.clientLeft + sheet.clientWidth,
                        };
                        return {
                            edge: rtl
                                ? glyph.left - (inner.left + parseFloat(style.paddingLeft))
                                : inner.right - parseFloat(style.paddingRight) - glyph.right,
                            width: target.width,
                            height: target.height,
                            ring: Math.min(
                                target.left - reach - inner.left,
                                inner.right - (target.right + reach)
                            ),
                        };
                    }, dir === 'rtl');
                    const at = `${holder}, ${dir}, ${String(width)} at ${String(scale)}`;
                    // The mark ends on the content edge, as a text button's words do.
                    expect(Math.abs(drawn.edge), at).toBeLessThanOrEqual(0.5);
                    // The target keeps the field height, and the target on a phone, reaching into the padding.
                    const least = (width === 320 ? 44 : 36) * scale;
                    expect(drawn.width, at).toBeGreaterThanOrEqual(least);
                    expect(drawn.height, at).toBeGreaterThanOrEqual(least);
                    // Its ring stays inside the padding, held at a large text size as it is.
                    expect(drawn.ring, at).toBeGreaterThanOrEqual(-0.5);
                }
            }
        );

test('leaves a quiet button the page has not marked as ending a row where it was', async ({
    page,
}) => {
    const QUIET_MARK = `<button type="button" class="dk-button dk-button-text dk-button-quiet"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button>`;
    await writePage(page, {
        width: 390,
        title: 'Round 3',
        body: `<main class="dk-page"><section aria-label="Flow"><p>A note.</p>${QUIET_MARK}</section>
<div class="dk-panel"><h2 class="dk-panel-title">Tips</h2><div class="dk-close"><span>Tips</span>${QUIET_MARK}</div><p>Ana deals first.</p></div>
<div class="head"><p>Stop 2 of 5</p>${QUIET_MARK}<p class="dk-visually-hidden" role="status"></p></div>
<div class="dk-toast" data-shown><p class="dk-toast-message">Saved.</p><div class="dk-toast-buttons"><button type="button" class="dk-button dk-button-text dk-toast-action">Undo</button><button type="button" class="dk-button dk-button-text dk-button-quiet dk-toast-close"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button></div></div></main>`,
        css: SHEET,
    });
    const drawn = await page.locator('.dk-button-quiet').evaluateAll((buttons) =>
        buttons.map((button) => {
            const style = getComputedStyle(button);
            return `${style.marginInlineEnd} ${style.paddingInlineEnd} ${style.justifyContent}`;
        })
    );
    expect(drawn).toEqual(Array(4).fill('0px 0px center'));
});
