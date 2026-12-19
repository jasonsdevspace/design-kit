import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

import { bundle } from './bundle.js';
import {
    forceColors,
    frames,
    lengthOf,
    pastLanding,
    servePage,
    settle,
    style,
    tabKey,
} from './page.js';
import { SPACED } from './spacing.js';
import { textSize } from './text-size.js';

/*
 * A panel that opens under its button, by the browser's own popover and `attachPopover`. In every
 * engine, since each focuses a press and closes a popover its own way: where focus is as it opens,
 * as Tab enters and leaves it and however it closes, what closes it and what leaves it open, a
 * press that moves from one panel to the next, a redraw inside it, a box pressed under its foot,
 * Enter in a field, a panel too wide for either side of its button on a phone, a panel inside a
 * dialog, and React's `usePopover`. In Chromium, what a screen reader is given, the panel's place
 * at each edge of the window, in a pinned bar and at twice the text size, its height for one field,
 * one line and a foot, forced colors, no movement, and no audit findings.
 */

/** A field of boxes, by the filter's name and how many it holds. */
const boxes = (name: string, count: number): string =>
    `<fieldset class="dk-field dk-choice-field"><legend class="dk-field-label">${name}</legend>` +
    `<div class="dk-choices">${Array.from(
        { length: count },
        (_, at) =>
            `<label class="dk-choice"><input type="checkbox" name="${name}" id="${name}-${String(at)}">` +
            `<span class="dk-choice-words">${name} ${String(at)}</span></label>`
    ).join('')}</div></fieldset>`;

/** A button and its panel, as the reference writes them, with Clear and Done at its foot. */
const filter = (
    name: string,
    {
        count = 4,
        end = false,
        inner = boxes(name, count),
        foot = true,
    }: {
        readonly count?: number;
        readonly end?: boolean;
        readonly inner?: string;
        readonly foot?: boolean;
    } = {}
): string =>
    `<button type="button" class="dk-button" id="${name}-button" popovertarget="${name}">${name}</button>` +
    `<div class="dk-panel dk-popover${end ? ' dk-popover-end' : ''}" id="${name}" popover` +
    ` role="group" aria-label="Filter by ${name}" tabindex="-1">${inner}` +
    (foot
        ? '<div class="dk-dialog-actions">' +
          `<button type="button" class="dk-button dk-button-text" id="${name}-clear">Clear</button>` +
          `<button type="button" class="dk-button" id="${name}-done" popovertarget="${name}"` +
          ' popovertargetaction="hide">Done</button></div>'
        : '') +
    '</div>';

const SCRIPT = `import * as kit from './controls.js';
window.kit = kit;
for (const button of document.querySelectorAll('[popovertarget]:not([popovertargetaction])'))
    kit.attachPopover(button);
window.ready = true;`;

/** The store's page: words, a field and a button, two filters, and a button after them. */
const STORE =
    '<main class="dk-page" id="main" tabindex="-1"><h1>Store</h1><p id="words">Plain words.</p>' +
    '<p><input id="search" aria-label="Search"> <button type="button" id="before">Before</button></p>' +
    `<div style="display: flex; gap: 320px">${filter('color')}${filter('size')}</div>` +
    '<p><button type="button" id="after">After</button></p></main>';

const open = async (
    page: Page,
    body: string,
    {
        css = '',
        dir,
        script = SCRIPT,
    }: { readonly css?: string; readonly dir?: 'rtl'; readonly script?: string } = {}
): Promise<void> => {
    await servePage(page, {
        title: 'Store',
        theme: 'light',
        head: '<meta name="viewport" content="width=device-width">',
        css,
        body,
        script,
        ...(dir ? { dir } : {}),
    });
    await page.waitForFunction(() => 'ready' in window);
};

const isOpen = (page: Page, id: string): Promise<boolean> =>
    page.locator(`#${id}`).evaluate((panel) => panel.matches(':popover-open'));

/** The id of what has focus. */
const focused = (page: Page): Promise<string> =>
    page.evaluate(() => document.activeElement?.id ?? '');

/** Whether the panel is open, and the id of what has focus. */
const state = async (page: Page, id = 'color') => ({
    open: await isOpen(page, id),
    focus: await focused(page),
});

const tab = (page: Page, browserName: string): Promise<void> =>
    page.keyboard.press(tabKey(browserName));

const back = (page: Page, browserName: string): Promise<void> =>
    page.keyboard.press(`Shift+${tabKey(browserName)}`);

test('opens on a press with focus on its button, takes Tab in, and closes as focus leaves past either end', async ({
    page,
    browserName,
}) => {
    await open(page, STORE);
    await page.locator('#color-button').click();
    expect(await state(page)).toEqual({ open: true, focus: 'color-button' });
    await tab(page, browserName);
    expect(await state(page)).toEqual({ open: true, focus: 'color-0' });
    // Past the three boxes left, Clear and Done, focus goes to the next button, and the panel with
    // it.
    for (let at = 0; at < 6; at += 1) await tab(page, browserName);
    expect(await state(page)).toEqual({ open: false, focus: 'size-button' });
    await page.locator('#color-button').click();
    await back(page, browserName);
    expect(await state(page)).toEqual({ open: false, focus: 'before' });
});

test('closes on a second press, Escape and Done with focus on its button, and leaves focus where a press outside put it', async ({
    page,
}) => {
    await open(page, STORE);
    const button = page.locator('#color-button');
    await button.click();
    await button.click();
    expect(await state(page)).toEqual({ open: false, focus: 'color-button' });
    for (const shut of [
        () => page.keyboard.press('Escape'),
        () => page.locator('#color-done').click(),
    ]) {
        await button.click();
        await page.locator('#color-1').click();
        expect(await state(page)).toEqual({ open: true, focus: 'color-1' });
        await shut();
        expect(await state(page)).toEqual({ open: false, focus: 'color-button' });
    }
    await button.click();
    await page.locator('#color-1').click();
    await page.locator('#search').click();
    expect(await state(page)).toEqual({ open: false, focus: 'search' });
});

test('moves from one panel to the next in one press', async ({ page }) => {
    await open(page, STORE);
    await page.locator('#color-button').click();
    await page.locator('#color-1').click();
    await page.locator('#size-button').click();
    expect(await isOpen(page, 'color')).toBe(false);
    expect(await state(page, 'size')).toEqual({ open: true, focus: 'size-button' });
});

test('stays open for a press on its own words, with focus in it, and as the window loses focus', async ({
    page,
}) => {
    await open(page, STORE);
    await page.locator('#color-button').click();
    await page.locator('#color legend').click();
    expect(await state(page)).toEqual({ open: true, focus: 'color' });
    await page.evaluate(() => {
        window.dispatchEvent(new Event('blur'));
    });
    await frames(page, 4);
    expect(await state(page)).toEqual({ open: true, focus: 'color' });
    await page.keyboard.press('Escape');
    expect(await state(page)).toEqual({ open: false, focus: 'color-button' });
});

test('closes as focus moves into a frame, by a press and by the keyboard', async ({
    page,
    browserName,
}) => {
    await open(
        page,
        `<main>${filter('color', { foot: false })}<iframe title="Map" style="margin-inline-start: 480px"` +
            ' srcdoc="<button id=inside>Inside</button>"></iframe></main>'
    );
    const inside = page.frameLocator('iframe').locator('#inside');
    await page.locator('#color-button').click();
    await inside.click();
    await expect.poll(() => isOpen(page, 'color')).toBe(false);
    await page.locator('#color-button').click();
    for (let at = 0; at < 5; at += 1) await tab(page, browserName);
    await expect(inside).toBeFocused();
    await expect.poll(() => isOpen(page, 'color')).toBe(false);
});

test('gives a pressed box focus, so Tab goes on from it and Done hands focus back', async ({
    page,
    browserName,
}) => {
    await open(page, STORE);
    await page.locator('#color-button').click();
    await page.locator('#color-1').click();
    await tab(page, browserName);
    expect(await focused(page)).toBe('color-2');
    // A press on the words of a choice is a press on its box.
    await page.locator('label:has(#color-3) .dk-choice-words').click();
    await expect(page.locator('#color-3')).toBeChecked();
    expect(await focused(page)).toBe('color-3');
    await page.locator('#color-done').click();
    expect(await state(page)).toEqual({ open: false, focus: 'color-button' });
});

/** One field, as a panel that asks for a price holds. */
const FIELD =
    '<div class="dk-field"><label class="dk-field-label" for="most">Most to pay</label>' +
    '<input class="dk-input" id="most"></div>';

test("leaves focus in a field as Enter sends its form, and where it is for a page's own click, and takes it for a press on the form's button", async ({
    page,
}) => {
    await open(
        page,
        filter('color', {
            foot: false,
            inner:
                `<form id="form">${FIELD}<label class="dk-choice"><input type="checkbox" id="sale">` +
                '<span class="dk-choice-words">On sale</span></label>' +
                '<button class="dk-button" id="apply">Apply</button></form>',
        }),
        {
            script: `${SCRIPT}
window.sent = 0;
document.querySelector('#form').addEventListener('submit', (event) => {
    event.preventDefault();
    window.sent += 1;
});`,
        }
    );
    const sent = () => page.evaluate(() => (window as unknown as { sent: number }).sent);
    await page.locator('#color-button').click();
    for (const id of ['most', 'sale']) {
        await page.locator(`#${id}`).click();
        const before = await sent();
        await page.keyboard.press('Enter');
        expect(await sent(), id).toBe(before + 1);
        expect(await state(page), id).toEqual({ open: true, focus: id });
    }
    await page.locator('#most').click();
    await page.evaluate(() => {
        document.getElementById('sale')?.click();
    });
    expect(await state(page)).toEqual({ open: true, focus: 'most' });
    await page.locator('#apply').click();
    expect(await state(page)).toEqual({ open: true, focus: 'apply' });
});

test('stays open as what it holds is drawn again, with focus kept where the box is, or by keepFocus where it is replaced', async ({
    page,
}) => {
    await open(page, STORE);
    await page.locator('#color-button').click();
    await page.locator('#color-2').click();
    await page.evaluate(() => {
        for (const choice of document.querySelectorAll('#color .dk-choice'))
            if (!choice.contains(document.activeElement))
                choice.replaceWith(choice.cloneNode(true));
    });
    await pastLanding(page);
    expect(await state(page)).toEqual({ open: true, focus: 'color-2' });
    // Clear keeps focus as the choices around it are all drawn again.
    await page.evaluate(() => {
        document.querySelector('#color-clear')?.addEventListener('click', () => {
            const choices = document.querySelector('#color .dk-choices');
            choices?.replaceChildren(...[...choices.children].map((one) => one.cloneNode(true)));
        });
    });
    await page.locator('#color-clear').click();
    await pastLanding(page);
    expect(await state(page)).toEqual({ open: true, focus: 'color-clear' });
    await page.evaluate(() => {
        const { kit } = window as unknown as {
            kit: { keepFocus: (part: Element | null, target: () => Element | null) => void };
        };
        kit.keepFocus(document.querySelector('#color'), () => document.querySelector('#color'));
    });
    await page.locator('#color-2').click();
    await page.evaluate(() => {
        const choices = document.querySelector('#color .dk-choices');
        choices?.replaceChildren(...[...choices.children].map((one) => one.cloneNode(true)));
    });
    await pastLanding(page);
    expect(await state(page)).toEqual({ open: true, focus: 'color' });
    await page.keyboard.press('Escape');
    expect(await state(page)).toEqual({ open: false, focus: 'color-button' });
});

test('opens in a dialog past its edge, and Escape closes the panel and then the dialog', async ({
    page,
}) => {
    await page.setViewportSize({ width: 900, height: 600 });
    await open(
        page,
        '<button type="button" id="opener">Filters</button>' +
            '<dialog class="dk-dialog" id="filters" aria-labelledby="title">' +
            `<h2 class="dk-dialog-title" id="title">Filters</h2>${filter('color', { count: 12 })}</dialog>`,
        {
            script: `${SCRIPT}
const show = kit.attachDialog(document.querySelector('#filters'));
document.querySelector('#opener').addEventListener('click', (event) => show(event));`,
        }
    );
    const dialog = page.locator('#filters');
    await page.locator('#opener').click();
    await page.locator('#color-button').click();
    // The part of the panel past the dialog's edge is drawn over the scrim and takes a press.
    const past = await page.evaluate(() => {
        const panel = document.querySelector('#color')?.getBoundingClientRect();
        const around = document.querySelector('#filters')?.getBoundingClientRect();
        if (!panel || !around) throw new Error('expected the panel and the dialog');
        return { x: panel.left + 6, y: panel.bottom - 6, by: panel.bottom - around.bottom };
    });
    expect(past.by).toBeGreaterThan(8);
    await page.mouse.click(past.x, past.y);
    expect(await isOpen(page, 'color')).toBe(true);
    await page.locator('#color-0').focus();
    await page.keyboard.press('Escape');
    expect(await state(page)).toEqual({ open: false, focus: 'color-button' });
    await expect(dialog).toHaveAttribute('open');
    await page.keyboard.press('Escape');
    await expect(dialog).not.toHaveAttribute('open');
    expect(await focused(page)).toBe('opener');
});

/** A long panel in a window too short for it, its foot pinned. */
const LONG = filter('color', { count: 12 });

/**
 * How far what has focus, with its ring, stands inside the panel and clear of its pinned foot, the
 * least of the two ends.
 */
const clearance = async (page: Page): Promise<number> => {
    await frames(page, 3);
    return page.evaluate(() => {
        const panel = document.querySelector('#color');
        const foot = panel?.querySelector('.dk-dialog-actions');
        const at = document.activeElement;
        if (!panel || !foot || !at) throw new Error('expected the panel, its foot and focus');
        const around = panel.getBoundingClientRect();
        const own = at.getBoundingClientRect();
        const end = foot.contains(at) ? around.bottom : foot.getBoundingClientRect().top;
        return Math.min(own.top - around.top, end - own.bottom);
    });
};

test('keeps each control in view and clear of the pinned foot, by Tab, Shift+Tab and a press on the last sliver of a choice', async ({
    page,
    browserName,
}) => {
    await page.setViewportSize({ width: 1280, height: 500 });
    await open(page, `<main style="min-height: 2000px">${LONG}</main>`);
    const panel = page.locator('#color');
    const ring = await lengthOf(page, 'calc(var(--dk-ring-width) + var(--dk-ring-offset))');
    await page.locator('#color-button').click();
    expect(await panel.evaluate((own) => own.scrollHeight - own.clientHeight)).toBeGreaterThan(100);
    expect(await style(page.locator('.dk-dialog-actions'), 'position')).toEqual({
        position: 'sticky',
    });
    const stops = 14;
    for (let at = 0; at < stops; at += 1) {
        await tab(page, browserName);
        expect(await clearance(page), await focused(page)).toBeGreaterThanOrEqual(ring - 0.5);
    }
    expect(await focused(page)).toBe('color-done');
    for (let at = 1; at < stops; at += 1) {
        await back(page, browserName);
        expect(await clearance(page), await focused(page)).toBeGreaterThanOrEqual(ring - 0.5);
    }
    expect(await focused(page)).toBe('color-0');
    // The panel scrolled until only the last of a choice's words shows above the foot, its box
    // behind it.
    const at = await panel.evaluate((own) => {
        own.focus({ preventScroll: true });
        own.scrollTop = 0;
        const foot = own.querySelector('.dk-dialog-actions')?.getBoundingClientRect().top ?? 0;
        const choice = own.querySelector('label:has(#color-9)')?.getBoundingClientRect();
        if (!choice) throw new Error('expected the choice');
        own.scrollTop = choice.top + 4 - foot;
        return { x: choice.left + 60, y: foot - 2 };
    });
    const from = await page.evaluate(() => scrollY);
    await page.mouse.click(at.x, at.y);
    expect(await focused(page)).toBe('color-9');
    expect(await clearance(page)).toBeGreaterThanOrEqual(ring - 0.5);
    expect(await page.evaluate(() => scrollY)).toBe(from);
});

/** A shadow root that holds the body given, with design-kit's sheets adopted by it. */
const SHADOWED = (body: string): string => `import { attachPopover } from './controls.js';
const root = document.querySelector('#host').attachShadow({ mode: 'open' });
const sheet = new CSSStyleSheet();
sheet.replaceSync(await (await fetch('/kit.css')).text());
root.adoptedStyleSheets = [sheet];
root.innerHTML = ${JSON.stringify(body)};
attachPopover(root.querySelector('#color-button'));
window.ready = true;`;

for (const { where, at, side } of [
    { where: 'near the foot', at: 'left: 130px; bottom: 60px', side: 'above' },
    { where: 'near the top', at: 'left: 130px; top: 40px', side: 'below' },
] as const)
    test(`opens inside a 320 pixel phone, clear of its edges, under a button in the middle of a row ${where} with no room for it on either side`, async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 568 });
        const room = async () => {
            await page.locator('#color-button').click();
            await frames(page, 2);
            const own = await page.locator('#color').boundingBox();
            const button = await page.locator('#color-button').boundingBox();
            if (!own || !button) throw new Error('expected the button and its panel');
            return {
                side:
                    own.y >= button.y + button.height
                        ? 'below'
                        : own.y + own.height <= button.y
                          ? 'above'
                          : 'over the button',
                past: own.width > Math.max(button.x + button.width, 320 - button.x),
                sides: Math.min(own.x, 320 - own.x - own.width),
                ends: Math.min(own.y, 568 - own.y - own.height),
            };
        };
        for (const end of [false, true]) {
            // The page scrolls, as most do, and a panel with no place of its own may then hang past
            // the window's foot.
            const body = `${standing(at, { end, inner: FIELD, foot: false })}<p style="height: 2000px"></p>`;
            for (const dir of ['ltr', 'rtl', 'a shadow root'] as const) {
                const what = `${dir}${end ? ', from the end edge' : ''}`;
                if (dir === 'a shadow root')
                    await open(page, '<div id="host"></div>', { script: SHADOWED(body) });
                else await open(page, body, dir === 'rtl' ? { dir } : {});
                const held = await lengthOf(page, 'var(--dk-space-4-held)');
                const drawn = await room();
                expect(drawn, what).toMatchObject({ side, past: true });
                expect(drawn.sides, what).toBeGreaterThanOrEqual(held - 0.5);
                expect(drawn.ends, what).toBeGreaterThanOrEqual(0);
            }
        }
    });

let react = '';
test.describe('drawn by React', () => {
    test.beforeAll(async () => {
        test.setTimeout(120_000);
        react = await bundle('popover-page.tsx', { development: true });
    });

    const draw = async (page: Page) => {
        await page.addInitScript(() => {
            // Each listener for focus leaving on the document, which an attach adds once.
            const held: (AbortSignal | undefined)[] = [];
            Object.assign(window, { held });
            const add = document.addEventListener.bind(document);
            document.addEventListener = (
                type: string,
                heard: EventListenerOrEventListenerObject,
                options?: boolean | AddEventListenerOptions
            ) => {
                if (type === 'focusout' && typeof options === 'object' && options.signal)
                    held.push(options.signal);
                add(type, heard, options);
            };
        });
        await open(page, '<div id="root"></div>', { script: `${react}\nwindow.ready = true;` });
        await page.locator('#color-button').waitFor();
    };

    test('keeps focus on a pressed box as every count is drawn again, and closes as focus leaves', async ({
        page,
        browserName,
    }) => {
        await draw(page);
        const button = page.locator('#color-button');
        await button.click();
        await page.locator('#color-Blue').click();
        await expect(button).toHaveText('Color, 1 on');
        expect(await state(page)).toEqual({ open: true, focus: 'color-Blue' });
        await tab(page, browserName);
        expect(await focused(page)).toBe('color-Sand');
        await page.locator('#color-clear').click();
        await expect(button).toHaveText('Color, 0 on');
        expect(await state(page)).toEqual({ open: true, focus: 'color-clear' });
        await page.locator('#color-done').click();
        expect(await state(page)).toEqual({ open: false, focus: 'color-button' });
        await button.click();
        for (let at = 0; at < 6; at += 1) await tab(page, browserName);
        expect(await state(page)).toEqual({ open: false, focus: 'after' });
    });

    test('attaches once however often the page draws, and is taken down as the button leaves', async ({
        page,
    }) => {
        await draw(page);
        const live = () =>
            page.evaluate(
                () =>
                    (window as unknown as { held: AbortSignal[] }).held.filter(
                        ({ aborted }) => !aborted
                    ).length
            );
        const once = await page.evaluate(
            () => (window as unknown as { held: AbortSignal[] }).held.length
        );
        expect(await live()).toBe(1);
        for (let at = 0; at < 3; at += 1) {
            await page.evaluate(() => {
                (window as unknown as { redraw: () => void }).redraw();
            });
            await frames(page);
        }
        await expect(page.locator('[data-draws="3"]')).toHaveCount(1);
        expect(
            await page.evaluate(() => (window as unknown as { held: AbortSignal[] }).held.length)
        ).toBe(once);
        await page.evaluate(() => {
            (window as unknown as { leave: () => void }).leave();
        });
        await expect(page.locator('#color-button')).toHaveCount(0);
        await expect.poll(live).toBe(0);
    });
});

/*
 * What follows reads places and looks in Chromium alone.
 */

/** Where the panel stands by its button and the window, as relations between their boxes. */
const placed = async (page: Page, id = 'color') => {
    await frames(page);
    return page.evaluate((name) => {
        const button = document.getElementById(`${name}-button`)?.getBoundingClientRect();
        const panel = document.getElementById(name);
        if (!button || !panel) throw new Error('expected the button and its panel');
        const own = panel.getBoundingClientRect();
        const near = (one: number, other: number) => Math.abs(one - other) < 1;
        return {
            inside:
                own.left >= -0.5 &&
                own.top >= -0.5 &&
                own.right <= document.documentElement.clientWidth + 0.5 &&
                own.bottom <= innerHeight + 0.5,
            wide: panel.scrollWidth > panel.clientWidth + 1,
            side:
                own.top >= button.bottom
                    ? 'below'
                    : own.bottom <= button.top
                      ? 'above'
                      : 'over the button',
            left: near(own.left, button.left),
            right: near(own.right, button.right),
            gap: Math.round(
                own.top >= button.bottom ? own.top - button.bottom : button.top - own.bottom
            ),
        };
    }, id);
};

/** A filter whose button stands at the place given. */
const standing = (at: string, options?: Parameters<typeof filter>[1]): string =>
    `<main style="position: absolute; ${at}">${filter('color', options)}</main>`;

const PLACES = [
    { name: 'near the top at the start', at: 'left: 16px; top: 40px', side: 'below', edge: 'left' },
    { name: 'near the top at the end', at: 'right: 16px; top: 40px', side: 'below', edge: 'right' },
    {
        name: 'near the foot at the start',
        at: 'left: 16px; bottom: 16px',
        side: 'above',
        edge: 'left',
    },
    {
        name: 'near the foot at the end',
        at: 'right: 16px; bottom: 16px',
        side: 'above',
        edge: 'right',
    },
] as const;

for (const { name, at, side, edge } of PLACES)
    test(`opens against its button ${name} of the window, whichever edge it asks for @no-webkit @no-firefox`, async ({
        page,
    }) => {
        await page.setViewportSize({ width: 900, height: 700 });
        for (const end of [false, true]) {
            await open(page, standing(at, { end }));
            await page.locator('#color-button').click();
            const there = await placed(page);
            expect(there).toMatchObject({ inside: true, wide: false, side, [edge]: true });
            expect(there.gap).toBe(await lengthOf(page, 'var(--dk-space-2)'));
        }
    });

test("lines up with the button's start edge, or its end edge where asked, and mirrors right to left @no-webkit @no-firefox", async ({
    page,
}) => {
    await page.setViewportSize({ width: 900, height: 700 });
    for (const dir of [undefined, 'rtl'] as const)
        for (const end of [false, true]) {
            await open(page, standing('left: 420px; top: 40px', { end }), dir ? { dir } : {});
            await page.locator('#color-button').click();
            const { left, right } = await placed(page);
            expect({ left, right }).toEqual(
                (dir === 'rtl') === end
                    ? { left: true, right: false }
                    : { left: false, right: true }
            );
        }
});

test('stays inside a 320 pixel phone at twice the text size, with and without text spacing, wherever its button stands @no-webkit @no-firefox', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 568 });
    for (const css of ['', SPACED])
        for (const at of [
            'left: 16px; top: 60px',
            'right: 16px; top: 60px',
            'left: 16px; bottom: 16px',
            'left: 80px; top: 260px',
        ]) {
            await open(page, standing(at, { count: 8 }), { css });
            await textSize(page, 2);
            await page.locator('#color-button').click();
            expect(await placed(page), at).toMatchObject({ inside: true, wide: false });
            // Done is reached and closes it, the foot scrolling with the rest on a window this short.
            await page.locator('#color-done').click();
            expect(await state(page)).toEqual({ open: false, focus: 'color-button' });
        }
});

test('stays with its button in a pinned bar as the page scrolls @no-webkit @no-firefox', async ({
    page,
}) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await open(
        page,
        '<header class="dk-site-header dk-site-header-pinned"><a class="dk-site-brand" href="/">Store</a>' +
            `${filter('color', { end: true })}</header><main style="height: 3000px"><p>Words.</p></main>`
    );
    for (const top of [0, 900, 1400]) {
        await page.evaluate((to) => {
            scrollTo(0, to);
        }, top);
        if (!(await isOpen(page, 'color'))) await page.locator('#color-button').click();
        expect(await placed(page)).toMatchObject({ inside: true, side: 'below', right: true });
    }
});

for (const { what, inner, part } of [
    { what: 'one field is no taller than it', inner: FIELD, part: '.dk-field' },
    { what: 'one line keeps it in the middle', inner: '<p id="note">Sold out.</p>', part: '#note' },
])
    test(`with ${what} @no-webkit @no-firefox`, async ({ page }) => {
        await open(page, standing('left: 16px; top: 40px', { foot: false, inner }));
        await page.locator('#color-button').click();
        const room = await page.locator('#color').evaluate((own, name) => {
            const held = own.querySelector(name)?.getBoundingClientRect();
            if (!held) throw new Error('expected what the panel holds');
            const around = own.getBoundingClientRect();
            return { over: held.top - around.top, under: around.bottom - held.bottom };
        }, part);
        expect(Math.abs(room.over - room.under)).toBeLessThan(1);
    });

test("ends at its foot with one field over it, and keeps a ring's room over the foot's line @no-webkit @no-firefox", async ({
    page,
}) => {
    await open(page, standing('left: 16px; top: 40px', { inner: FIELD }));
    await page.locator('#color-button').click();
    const ring = await lengthOf(page, 'calc(var(--dk-ring-width) + var(--dk-ring-offset))');
    const room = await page.locator('#color').evaluate((own) => {
        const field = own.querySelector('#most')?.getBoundingClientRect();
        const foot = own.querySelector('.dk-dialog-actions')?.getBoundingClientRect();
        if (!field || !foot) throw new Error('expected the field and the foot');
        return {
            over: foot.top - field.bottom,
            under: own.getBoundingClientRect().bottom - own.clientTop - foot.bottom,
        };
    });
    expect(room.over).toBeGreaterThanOrEqual(ring);
    expect(Math.abs(room.under)).toBeLessThan(1);
});

/** The role, the name and the expanded state Chromium hands a screen reader for an element. */
const given = async (page: Page, id: string) => {
    const session = await page.context().newCDPSession(page);
    const { nodes } = await session.send('Accessibility.getFullAXTree');
    const { root } = await session.send('DOM.getDocument');
    const { nodeId } = await session.send('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: `#${id}`,
    });
    const { node } = await session.send('DOM.describeNode', { nodeId });
    const own = nodes.find(({ backendDOMNodeId }) => backendDOMNodeId === node.backendNodeId);
    await session.detach();
    return {
        role: own?.role?.value as unknown,
        name: own?.name?.value as unknown,
        expanded: own?.properties?.find(({ name }) => name === 'expanded')?.value.value as unknown,
    };
};

test('tells a screen reader the button is open and names the panel as a group, with no audit findings @no-webkit @no-firefox', async ({
    page,
}) => {
    await open(page, STORE);
    expect(await given(page, 'color-button')).toEqual({
        role: 'button',
        name: 'color',
        expanded: false,
    });
    await page.locator('#color-button').click();
    expect(await given(page, 'color-button')).toEqual({
        role: 'button',
        name: 'color',
        expanded: true,
    });
    expect(await given(page, 'color')).toMatchObject({ role: 'group', name: 'Filter by color' });
    expect(await given(page, 'color-done')).toEqual({
        role: 'button',
        name: 'Done',
        expanded: undefined,
    });
    const { violations } = await new AxeBuilder({ page }).include('#main').analyze();
    expect(violations).toEqual([]);
});

/** The edge and the ground a piece draws. */
const look = (part: Locator) =>
    style(part, 'border-top-width', 'border-top-color', 'background-color');

test('keeps its edge in forced colors with its button on the selection, and opens with no movement @no-webkit @no-firefox', async ({
    page,
}) => {
    await open(page, STORE);
    const button = page.locator('#color-button');
    const panel = page.locator('#color');
    const closed = await look(button);
    await button.click();
    await page.mouse.move(0, 0);
    await settle(button);
    expect((await look(button))['background-color']).not.toBe(closed['background-color']);
    expect(await style(panel, 'animation-name', 'transition-duration')).toEqual({
        'animation-name': 'none',
        'transition-duration': '0s',
    });
    await forceColors(page);
    const drawn = await look(panel);
    expect(drawn['border-top-width']).toBe('1px');
    expect(drawn['border-top-color']).not.toBe(drawn['background-color']);
    expect((await look(button))['background-color']).not.toBe(
        (await look(page.locator('#size-button')))['background-color']
    );
});
