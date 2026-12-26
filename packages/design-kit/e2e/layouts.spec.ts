import { expect, type Locator, type Page, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
    buttons,
    codeHead,
    codeTabs,
    command,
    dialog,
    fieldAction,
    themeSwitch,
} from '../examples/examples.js';
import { Button, InputField, SelectField } from '../src/react.js';
import { expectNoFindings } from './audit.js';
import {
    box,
    forceColors,
    lengthOf,
    pixels,
    ringByKeyboard,
    settle,
    sideways,
    style,
    writePage,
} from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { textSize } from './text-size.js';

/*
 * The layouts a page would otherwise write around the kit's pieces, as a browser draws them: a row
 * of buttons that wraps with the kit's step, a field's control and its button at one height, drawn
 * by hand and by React's input and select fields, the button under the control on a narrow phone at
 * twice the text size and reached after the control, a code block's head with its copy button on
 * the title's line and its room kept while it waits, tabs in a code head reaching its copy button
 * and the button under them at the head's end where the row has no room, a command with its copy
 * button at its end in one frame, under it where the line has no room, a dialog's stacked actions
 * filling their row on a phone and in an app and wrapping their words, the theme switch's first
 * word on the column's line in what pads and inside a bare page, and an eyebrow and a breadcrumb
 * the smallest step over their heading.
 */

/** A control shown, as a page's script shows it once attached. */
const shown = (markup: string): string => markup.replaceAll(' hidden=""', '');

/** Where an element ends, down the page. */
const bottom = (drawn: { y: number; height: number }): number => drawn.y + drawn.height;

test('wraps a row of buttons onto rows a step apart, with a step between each', async ({
    page,
}) => {
    await writePage(page, {
        width: 320,
        title: 'Buttons',
        body: `<main>${renderToStaticMarkup(buttons)}</main>`,
    });
    const row = page.locator('.dk-actions > .dk-button');
    const drawn = await row.evaluateAll((all) =>
        all.map((one) => {
            const r = one.getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width, height: r.height };
        })
    );
    const [first, second] = drawn;
    expect(first && second && second.x - (first.x + first.width)).toBeCloseTo(8, 0);
    // The rows it wraps onto stand a step apart, where spaces between buttons left none.
    const tops = [...new Set(drawn.map((one) => Math.round(one.y)))];
    expect(tops.length).toBeGreaterThan(1);
    const above = drawn.filter((one) => Math.round(one.y) === tops[0]);
    const below = drawn.filter((one) => Math.round(one.y) === tops[1]);
    expect(Math.min(...below.map((one) => one.y)) - Math.max(...above.map(bottom))).toBeCloseTo(
        8,
        0
    );
    expect(await sideways(page)).toBe(0);
});

/** The field with a button as React's input field draws it, inside the page's own form. */
const fieldActionDrawn = renderToStaticMarkup(
    createElement(
        'form',
        { role: 'search' },
        createElement(InputField, {
            label: 'Search the products',
            type: 'search',
            name: 'q',
            action: createElement(Button, { type: 'submit' }, 'Search'),
        })
    )
);

/** A select with a button beside it, as React's select field draws it. */
const selectActionDrawn = renderToStaticMarkup(
    createElement(
        SelectField,
        {
            label: 'Sort the products',
            action: createElement(Button, { type: 'submit' }, 'Sort'),
        },
        createElement('option', { value: 'price' }, 'Price, lowest first')
    )
);

/**
 * Which rows a field's control and its button take: one on a wide screen at the browser's text
 * size, which has room for both, two on a narrow phone at twice the text size, which has room for
 * neither beside the other, and either between.
 */
const rowsAt = (width: number, size: number): 'one' | 'two' | 'either' => {
    if (width === 1280 && size === 1) return 'one';
    return width === 320 && size === 2 ? 'two' : 'either';
};

/** Where a field's control and its button sit, at one height or the button under the control. */
const holdsFieldAction = async (
    page: Page,
    [control, button]: readonly [Locator, Locator],
    what: string,
    rows: 'one' | 'two' | 'either'
) => {
    const field = await box(control, 'the control');
    const action = await box(button, 'the button');
    if (rows === 'one') expect(Math.abs(action.y - field.y), `${what}, one row`).toBeLessThan(1);
    if (Math.round(action.y) === Math.round(field.y)) {
        expect(action.height, what).toBeCloseTo(field.height, 0);
        expect(action.x, what).toBeGreaterThan(field.x + field.width);
    } else {
        // Moved under the control where the row has no room for both.
        expect(action.y, what).toBeGreaterThanOrEqual(bottom(field));
    }
    if (rows === 'two') expect(action.y, `${what}, wrapped`).toBeGreaterThanOrEqual(bottom(field));
    expect(field.width, what).toBeGreaterThanOrEqual(10 * 16 - 1);
    expect(await sideways(page), what).toBe(0);
};

test("stands a select's control and its button as an input's, drawn by React", async ({
    page,
    browserName,
}) => {
    for (const width of [320, 1280])
        for (const size of browserName === 'chromium' ? [1, 2] : [1]) {
            await writePage(page, {
                width,
                title: 'Sort',
                body: `<main>${selectActionDrawn}</main>`,
            });
            if (browserName === 'chromium') await textSize(page, size);
            await holdsFieldAction(
                page,
                [
                    page.getByRole('combobox', { name: 'Sort the products' }),
                    page.getByRole('button', { name: 'Sort' }),
                ],
                `${String(width)}px, text ${String(size)}`,
                rowsAt(width, size)
            );
        }
});

test("reaches the React field's button after its control, and names it by its own words", async ({
    page,
}) => {
    await writePage(page, {
        width: 390,
        title: 'Search',
        body: `<main>${fieldActionDrawn}</main>`,
    });
    await page.getByRole('searchbox', { name: 'Search the products' }).focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeFocused();
});

test("stands a field's control and its button at one height at every width and text size", async ({
    page,
    browserName,
}) => {
    for (const [how, drawn] of [
        ['by hand', renderToStaticMarkup(fieldAction)],
        ['by React', fieldActionDrawn],
    ] as const)
        for (const width of [320, 390, 1280])
            for (const size of browserName === 'chromium' ? [1, 2] : [1]) {
                await writePage(page, { width, title: 'Search', body: `<main>${drawn}</main>` });
                // Set at every pass, since a size set once stays for the page's life.
                if (browserName === 'chromium') await textSize(page, size);
                await holdsFieldAction(
                    page,
                    [page.getByRole('searchbox'), page.getByRole('button', { name: 'Search' })],
                    `${how}, ${String(width)}px, text ${String(size)}`,
                    rowsAt(width, size)
                );
            }
});

test("sets a code block's copy button on its title's line, and the block a short step under", async ({
    page,
}) => {
    await writePage(page, {
        width: 390,
        title: 'Install',
        body: `<main>${shown(renderToStaticMarkup(codeHead))}</main>`,
    });
    const title = await box(page.locator('.dk-code-title'), 'the title');
    const copy = await box(page.getByRole('button', { name: /^Copy/ }), 'the copy button');
    const head = await box(page.locator('.dk-code-head'), 'the head');
    const block = await box(page.locator('.dk-code'), 'the block');
    // The button at the head's end, on the title's line.
    expect(copy.x + copy.width).toBeCloseTo(head.x + head.width, 0);
    expect(copy.y + copy.height / 2).toBeCloseTo(title.y + title.height / 2, 0);
    expect(block.y - bottom(head)).toBeCloseTo(8, 0);
});

/** Shows every copy button on the page, as a page's script shows it once attached. */
const showCopies = (page: Page): Promise<void> =>
    page
        .locator('.dk-copy')
        .evaluateAll((buttons) => buttons.forEach((button) => button.removeAttribute('hidden')));

/**
 * The code head with tabs as the reference writes it, its copy button waiting, with its title, or
 * without one, the tab row then named by its own label and taking the id the blocks name in the
 * title's place, as the reference shows.
 */
const CODE_TABS = {
    titled: renderToStaticMarkup(codeTabs),
    untitled: renderToStaticMarkup(codeTabs)
        .replace('<p class="dk-code-title" id="counter-title">A counter</p>', '')
        .replace('aria-labelledby="counter-title"', 'id="counter-tabs" aria-label="A counter"')
        .replaceAll('aria-labelledby="counter-title ', 'aria-labelledby="counter-tabs '),
} as const;

/**
 * The ways a code head with tabs is drawn: with its title and without, in each direction of writing,
 * at a wide screen's and a phone's width at the usual text size, and on a phone at twice the size,
 * which only Chromium takes from a test, each in a content page as a real page draws a code block.
 * A wide screen has room for the whole row, and so does a phone for the tabs and the button alone,
 * while twice the text on a phone sends the button under the tabs.
 */
const TABS_AT = Object.keys(CODE_TABS).flatMap((titled) =>
    (['ltr', 'rtl'] as const).flatMap((dir) =>
        (
            [
                [1280, 1],
                [320, 1],
                [320, 2],
            ] as const
        ).map(([width, size]) => ({
            titled: titled as keyof typeof CODE_TABS,
            dir,
            width,
            size,
            // A title, its tabs and the button on a phone at the usual size sit at the wrap point,
            // so which side they land on depends on the font.
            wrapped: width === 320 && size === 1 && titled === 'titled' ? undefined : size === 2,
        }))
    )
);

test("sets a code head's tabs beside its title and copy button, the button under their rule at the head's end where the row has no room", async ({
    page,
    browserName,
}) => {
    for (const { titled, dir, width, size, wrapped } of TABS_AT) {
        if (size === 2 && browserName !== 'chromium') continue;
        const at = `${titled}, ${dir}, ${String(width)}px, text ${String(size)}`;
        await writePage(page, {
            width,
            title: 'A counter',
            body: `<main class="dk-page">${CODE_TABS[titled]}</main>`,
        });
        await page.evaluate((direction) => {
            document.documentElement.dir = direction;
        }, dir);
        await textSize(page, size);
        const headed = page.locator('.dk-code-head');
        // The head as tall while its copy button waits as once it shows.
        const waiting = await box(headed, 'the head');
        await showCopies(page);
        const copied = page.getByRole('button', { name: 'Copy counter code' });
        await expect(copied, at).toBeVisible();
        const head = await box(headed, 'the head');
        expect(head, at).toEqual(waiting);
        const tabs = await box(page.getByRole('tablist'), 'the tabs');
        const copy = await box(copied, 'the copy button');
        const block = await box(
            page.getByRole('region', { name: 'A counter Markup' }),
            'the block'
        );
        // Where a box starts and ends along the line, in the direction of writing.
        const start = (drawn: typeof head) => (dir === 'ltr' ? drawn.x : -(drawn.x + drawn.width));
        const end = (drawn: typeof head) => (dir === 'ltr' ? drawn.x + drawn.width : -drawn.x);
        const gap = pixels((await style(headed, 'column-gap'))['column-gap']);
        // The room the head has beside the room its row would take on one line, the tabs at their
        // words, so the report shows how far a case sits from the wrap point.
        const row = await headed.evaluate((element) => {
            const tabList = element.querySelector<HTMLElement>('.dk-tabs');
            if (!tabList) throw new Error('expected the head to hold tabs');
            tabList.style.flex = 'none';
            const widths = [...element.children].map(
                (child) => child.getBoundingClientRect().width
            );
            tabList.style.flex = '';
            const between = Number.parseFloat(getComputedStyle(element).columnGap);
            return {
                room: element.getBoundingClientRect().width,
                needs: widths.reduce((sum, one) => sum + one, 0) + between * (widths.length - 1),
            };
        });
        test.info().annotations.push({
            type: 'row',
            description: `${at}: room ${row.room.toFixed(1)}, one line needs ${row.needs.toFixed(1)}`,
        });
        const onTwo = copy.y >= bottom(tabs) - 1;
        if (wrapped !== undefined) expect(onTwo, at).toBe(wrapped);
        if (onTwo) {
            // Under the tabs' rule, at the head's end, over the block it copies.
            expect(end(copy), at).toBeCloseTo(end(head), 0);
        } else {
            // The tabs' rule reaches the button, the head's gap short of it.
            expect(start(copy) - end(tabs), at).toBeCloseTo(gap, 0);
        }
        expect(await sideways(page), at).toBe(0);
        expect(block.y - bottom(head), at).toBeCloseTo(
            await lengthOf(page, 'var(--dk-space-2)'),
            0
        );
    }
    // The block the short step under the head with either tab chosen, the first panel out of sight
    // when the second is, on a plain page and in an explainer's flow.
    for (const [where, body] of [
        ['a page', `<main class="dk-page">${CODE_TABS.titled}</main>`],
        [
            'an explainer',
            `<main class="dk-explainer"><h1>How it works</h1><section><h2>The counter</h2><p>It counts.</p>${CODE_TABS.titled}</section></main>`,
        ],
    ] as const)
        for (const tab of ['Markup', 'React'] as const) {
            const at = `${where}, ${tab}`;
            await writePage(page, { title: 'A counter', body });
            await textSize(page, 1);
            await showCopies(page);
            await page.evaluate((chosen) => {
                for (const one of document.querySelectorAll('[role="tab"]')) {
                    const on = one.textContent.trim() === chosen;
                    one.setAttribute('aria-selected', String(on));
                    const panel = document.getElementById(one.getAttribute('aria-controls') ?? '');
                    if (panel) panel.hidden = !on;
                }
            }, tab);
            const head = await box(page.locator('.dk-code-head'), 'the head');
            const block = await box(
                page.getByRole('region', { name: `A counter ${tab}` }),
                'the block'
            );
            expect(block.y - bottom(head), at).toBeCloseTo(
                await lengthOf(page, 'var(--dk-space-2)'),
                0
            );
        }
    // Each block a region named by the title and its tab, as found above, and no fault in either
    // theme, with the title and without.
    for (const [titled, markup] of Object.entries(CODE_TABS))
        for (const theme of ['light', 'dark'] as const) {
            await writePage(page, {
                theme,
                title: 'A counter',
                body: `<main class="dk-page"><h1>A counter</h1>${markup}</main>`,
            });
            await textSize(page, 1);
            await showCopies(page);
            await expectNoFindings(page, { at: `${titled}, ${theme}` });
        }
});

/** The widths and text sizes a waiting copy button is held at, twice the size only in Chromium. */
const WAITING_AT = [
    [320, 1],
    [1280, 1],
    [320, 2],
    [1280, 2],
] as const;

test("holds a code block's head as tall while its copy button waits as once it shows", async ({
    page,
    browserName,
}) => {
    for (const [width, size] of WAITING_AT) {
        if (size === 2 && browserName !== 'chromium') continue;
        const at = `${String(width)}px, text ${String(size)}`;
        await writePage(page, {
            width,
            title: 'Install',
            body: `<main>${renderToStaticMarkup(codeHead)}</main>`,
        });
        await textSize(page, size);
        const head = page.locator('.dk-code-head');
        const block = page.locator('.dk-code');
        const waiting = [await box(head), await box(block)];
        await showCopies(page);
        await expect(page.getByRole('button', { name: 'Copy install command' }), at).toBeVisible();
        expect([await box(head), await box(block)], at).toEqual(waiting);
    }
});

/** The command block as the reference writes it, a paragraph after it to show what moves. */
const COMMAND_PAGE = `<main>${renderToStaticMarkup(command)}<p id="after">After the command</p></main>`;

for (const theme of ['light', 'dark'] as const)
    test(`sets a command's copy button at its end, under it where the line has no room, and keeps its room, in the ${theme} theme`, async ({
        page,
        browserName,
    }) => {
        for (const [width, size] of WAITING_AT) {
            if (size === 2 && browserName !== 'chromium') continue;
            const at = `${String(width)}px, text ${String(size)}, ${theme}`;
            await writePage(page, { width, theme, title: 'Install', body: COMMAND_PAGE });
            await textSize(page, size);
            const frame = page.locator('.dk-command');
            const block = page.getByRole('region', { name: 'The install command' });
            const after = page.locator('#after');
            await expect(block, at).toBeVisible();
            // The frame as tall, and nothing after it moved, before and after the button shows.
            const waiting = [await box(frame), await box(after)];
            await showCopies(page);
            const copy = page.getByRole('button', { name: 'Copy install command' });
            await expect(copy, at).toBeVisible();
            expect([await box(frame), await box(after)], at).toEqual(waiting);
            const edge = await frame.evaluate((element) => {
                const own = getComputedStyle(element);
                const drawn = element.getBoundingClientRect();
                return {
                    right:
                        drawn.right -
                        Number.parseFloat(own.borderRightWidth) -
                        Number.parseFloat(own.paddingRight),
                };
            });
            const code = await box(block);
            const button = await box(copy);
            if (width === 320) {
                // Under the command, which scrolls inside its block rather than widen the page.
                expect(button.y, at).toBeGreaterThanOrEqual(bottom(code) - 0.5);
                const scroll = await block.evaluate((element) => ({
                    scroll: element.scrollWidth,
                    client: element.clientWidth,
                }));
                expect(scroll.scroll, at).toBeGreaterThan(scroll.client);
            } else {
                // Beside the command on its line, at the frame's end.
                expect(button.x, at).toBeGreaterThanOrEqual(code.x + code.width - 0.5);
                expect(
                    Math.abs(button.y + button.height / 2 - (code.y + code.height / 2)),
                    at
                ).toBeLessThanOrEqual(1);
                expect(Math.abs(button.x + button.width - edge.right), at).toBeLessThanOrEqual(1);
            }
            expect(await sideways(page), at).toBe(0);
            // The block's ring, drawn whole inside the frame, with nothing around it cutting it.
            await ringByKeyboard(block, browserName);
            const ring = await block.evaluate((element) => {
                const own = getComputedStyle(element);
                const reach =
                    Number.parseFloat(own.outlineWidth) + Number.parseFloat(own.outlineOffset);
                const drawn = element.getBoundingClientRect();
                const holder = element.parentElement;
                const room = holder?.getBoundingClientRect();
                if (!holder || !room) return null;
                const cuts: string[] = [];
                for (let up: Element | null = holder; up; up = up.parentElement) {
                    const { overflowX, overflowY } = getComputedStyle(up);
                    if (overflowX !== 'visible' || overflowY !== 'visible') {
                        const clip = up.getBoundingClientRect();
                        if (
                            drawn.left - reach < clip.left ||
                            drawn.right + reach > clip.right ||
                            drawn.top - reach < clip.top ||
                            drawn.bottom + reach > clip.bottom
                        )
                            cuts.push(up.localName);
                    }
                }
                return {
                    style: own.outlineStyle,
                    width: Number.parseFloat(own.outlineWidth),
                    inside:
                        drawn.left - reach >= room.left &&
                        drawn.right + reach <= room.right &&
                        drawn.top - reach >= room.top &&
                        drawn.bottom + reach <= room.bottom,
                    cuts,
                };
            });
            expect(ring, at).toEqual({ style: 'solid', width: 2, inside: true, cuts: [] });
        }
    });

for (const theme of ['light', 'dark'] as const)
    test(`shades the end a command scrolls toward on a phone, over the frame's ground, in the ${theme} theme`, async ({
        page,
    }) => {
        await writePage(page, { width: 320, theme, title: 'Install', body: COMMAND_PAGE });
        const block = page.locator('.dk-command > .dk-code');
        const drawn = await block.evaluate((element) => {
            const own = getComputedStyle(element);
            const frame = element.parentElement;
            return {
                scrolls: element.scrollWidth > element.clientWidth,
                shades: own.backgroundImage.match(/linear-gradient/g)?.length ?? 0,
                sizes: own.backgroundSize,
                ground: own.backgroundColor,
                frame: frame ? getComputedStyle(frame).backgroundColor : '',
            };
        });
        expect(drawn.scrolls).toBe(true);
        // A shade at each end, the start's at nothing and the end's drawn, at rest at the start.
        expect(drawn.shades).toBe(2);
        expect(drawn.sizes).toBe('0px 100%, 16px 100%');
        // No ground of the block's own over the frame's, so no band shows at rest.
        expect(drawn.ground).toBe('rgba(0, 0, 0, 0)');
        expect(drawn.frame).not.toBe('rgba(0, 0, 0, 0)');
    });

test("draws one edge around a command in forced colors, the frame's, in the system's text color", async ({
    page,
}) => {
    await writePage(page, { title: 'Install', body: COMMAND_PAGE });
    await forceColors(page);
    const text = await page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.color = 'CanvasText';
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
    });
    expect(
        await style(
            page.locator('.dk-command'),
            'border-top-style',
            'border-top-width',
            'border-top-color'
        )
    ).toEqual({ 'border-top-style': 'solid', 'border-top-width': '1px', 'border-top-color': text });
    expect(await style(page.locator('.dk-command > .dk-code'), 'border-top-style')).toEqual({
        'border-top-style': 'none',
    });
});

test('names a command for a screen reader by its hidden words, read once, and its copy button by what it copies', async ({
    page,
}) => {
    await writePage(page, { title: 'Install', body: COMMAND_PAGE });
    await showCopies(page);
    await expect(page.locator('main')).toMatchAriaSnapshot(`
      - region "The install command":
        - code: npm install @jasonsdevspace/design-kit
      - button "Copy install command"
      - paragraph: After the command
    `);
    expect(await page.locator('main').ariaSnapshot()).not.toContain('text: The install command');
});

test("gives a waiting copy button no room without script, beside a command or in a code block's head", async ({
    browser,
}) => {
    const plain = await browser.newContext({ javaScriptEnabled: false });
    try {
        const page = await plain.newPage();
        await writePage(page, {
            width: 320,
            title: 'Install',
            body: `${COMMAND_PAGE}${renderToStaticMarkup(codeHead)}`,
        });
        for (const button of await page.locator('.dk-copy').all())
            await expect(button).toHaveCSS('display', 'none');
        // The head as tall as its title alone, and the command alone in its frame.
        expect((await box(page.locator('.dk-code-head'))).height).toBe(
            (await box(page.locator('.dk-code-title'))).height
        );
        const frame = await box(page.locator('.dk-command'));
        const code = await box(page.locator('.dk-command > .dk-code'));
        expect(frame.height - code.height).toBeCloseTo(18, 0);
    } finally {
        await plain.close();
    }
});

test("fills the row with each of a dialog's actions on a phone, and leaves them at the end on a wide screen", async ({
    page,
}) => {
    for (const [width, app, fills] of [
        [390, false, true],
        [1280, false, false],
        [1280, true, true],
    ] as const) {
        await writePage(page, {
            width,
            title: 'Round 3',
            body: `${app ? '<div class="dk-app"></div>' : ''}${renderToStaticMarkup(dialog)}`,
        });
        await page.locator('#end-game').evaluate((element) => {
            (element as HTMLDialogElement).showModal();
        });
        const actions = await box(page.locator('#end-game .dk-dialog-actions'), 'the actions');
        const keep = await box(page.getByRole('button', { name: 'Keep playing' }), 'an action');
        const end = await box(
            page.locator('#end-game').getByRole('button', { name: 'End the game' }),
            'an action'
        );
        const what = `${String(width)}px, app: ${String(app)}`;
        if (fills) {
            expect(keep.x, what).toBeCloseTo(actions.x, 0);
            expect(end.x + end.width, what).toBeCloseTo(actions.x + actions.width, 0);
        } else {
            expect(keep.x, what).toBeGreaterThan(actions.x + 8);
            expect(end.x + end.width, what).toBeCloseTo(actions.x + actions.width, 0);
        }
    }
});

test("stacks a dialog's actions at the dialog's width on a phone at twice the text size", async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'the text size is set through Chromium');
    await writePage(page, {
        width: 320,
        title: 'Round 3',
        body: renderToStaticMarkup(dialog),
    });
    await textSize(page, 2);
    await page.locator('#end-game').evaluate((element) => {
        (element as HTMLDialogElement).showModal();
    });
    const actions = await box(page.locator('#end-game .dk-dialog-actions'), 'the actions');
    for (const name of ['Keep playing', 'End the game']) {
        const action = await box(page.locator('#end-game').getByRole('button', { name }), name);
        expect([Math.round(action.x), Math.round(action.width)], name).toEqual([
            Math.round(actions.x),
            Math.round(actions.width),
        ]);
    }
});

test("wraps a long label on a field's button and a dialog's action rather than run past the page", async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'the text size is set through Chromium');
    const long = 'Search every product, category and brand';
    await writePage(page, {
        width: 320,
        title: 'Search',
        css: SPACED,
        body: `<main>${renderToStaticMarkup(fieldAction).replace('>Search<', `>${long}<`)}</main>`,
    });
    await textSize(page, 2);
    expect(await sideways(page), 'the field').toBe(0);
    await writePage(page, {
        width: 320,
        title: 'Round 3',
        css: SPACED,
        body: renderToStaticMarkup(dialog).replace(
            'value="end">End the game<',
            'value="end">End the game and clear every score<'
        ),
    });
    await textSize(page, 2);
    const opened = page.locator('#end-game');
    await opened.evaluate((element) => {
        (element as HTMLDialogElement).showModal();
    });
    // Nothing runs past the dialog's start, where it could not be scrolled to, or past its end.
    expect(await opened.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
    const actions = await box(page.locator('#end-game .dk-dialog-actions'), 'the actions');
    for (const name of ['Keep playing', 'End the game and clear every score']) {
        const action = await box(page.locator('#end-game').getByRole('button', { name }), name);
        expect(action.x, name).toBeGreaterThanOrEqual(actions.x - 0.5);
        expect(action.x + action.width, name).toBeLessThanOrEqual(actions.x + actions.width + 0.5);
    }
});

test("keeps a text button among a dialog's actions at its link's width on a phone", async ({
    page,
}) => {
    await writePage(page, {
        width: 390,
        title: 'Round 3',
        body: renderToStaticMarkup(dialog).replace(
            'class="dk-button" value="keep"',
            'class="dk-button dk-button-text" value="keep"'
        ),
    });
    await page.locator('#end-game').evaluate((element) => {
        (element as HTMLDialogElement).showModal();
    });
    const keep = await box(page.getByRole('button', { name: 'Keep playing' }), 'the text button');
    const words = await page.getByRole('button', { name: 'Keep playing' }).evaluate((button) => {
        const range = document.createRange();
        range.selectNodeContents(button);
        return range.getBoundingClientRect().width;
    });
    expect(keep.width).toBeLessThan(words + 16);
});

/**
 * Where the switch's first word, its name, starts along the line as the writing runs, and the inner
 * edge of what holds it on that side.
 */
const switchStart = async (page: Page): Promise<{ word: number; edge: number }> =>
    page.locator('#holder').evaluate((holder) => {
        const name = holder.querySelector('.dk-theme-switch-name');
        if (!name) throw new Error("expected the switch's name");
        const word = name.getBoundingClientRect();
        const drawn = holder.getBoundingClientRect();
        const kept = getComputedStyle(holder);
        // Inside its edge and its padding, where its content starts.
        return kept.direction === 'rtl'
            ? {
                  word: word.right,
                  edge:
                      drawn.right -
                      parseFloat(kept.borderRightWidth) -
                      parseFloat(kept.paddingRight),
              }
            : {
                  word: word.left,
                  edge: drawn.left + holder.clientLeft + parseFloat(kept.paddingLeft),
              };
    });

test("starts the theme switch's first word on the column's line in what pads, and keeps it inside a bare page", async ({
    page,
}) => {
    const theSwitch = shown(renderToStaticMarkup(themeSwitch));
    for (const dir of ['ltr', 'rtl'] as const)
        for (const [name, body] of [
            ['a panel', `<main><div class="dk-panel" id="holder">${theSwitch}</div></main>`],
            ['a callout', `<main><div class="dk-callout" id="holder">${theSwitch}</div></main>`],
            [
                "an explainer's header",
                `<header class="dk-explainer-header" id="holder">${theSwitch}</header><main></main>`,
            ],
            [
                "an app's body",
                `<div class="dk-app"><main class="dk-app-body" id="holder">${theSwitch}</main></div>`,
            ],
            [
                "a page's own column marked dk-padded",
                `<main class="results dk-padded" id="holder">${theSwitch}</main>`,
            ],
        ] as const) {
            await writePage(page, {
                width: 390,
                title: 'Theme',
                css: '.results { padding-inline: var(--dk-space-4-held); }',
                body,
            });
            await page.evaluate((way) => {
                document.documentElement.dir = way;
            }, dir);
            const { word, edge } = await switchStart(page);
            expect(word, `${name}, ${dir}`).toBeCloseTo(edge, 0);
            expect(await sideways(page), `${name}, ${dir}`).toBe(0);
        }
    // At a page's bare edge the switch starts at the page's edge, its name past its ring's room.
    await writePage(page, { width: 320, title: 'Theme', body: `<main>${theSwitch}</main>` });
    expect(await sideways(page)).toBe(0);
    expect((await box(page.locator('.dk-theme-switch'), 'the switch')).x).toBeCloseTo(0, 0);
    expect(
        (await box(page.locator('.dk-theme-switch-name'), "the switch's name")).x
    ).toBeGreaterThan(0);
});

for (const [piece, markup] of [
    ['an eyebrow', '<p class="dk-eyebrow" id="eyebrow">Round 3</p>'],
    [
        'a breadcrumb',
        '<nav class="dk-breadcrumb" id="eyebrow" aria-label="Breadcrumb"><ol role="list"><li><a href="/">Rounds</a></li></ol></nav>',
    ],
] as const)
    test(`sets ${piece} the smallest step over the heading after it, in every container`, async ({
        page,
    }) => {
        const block = `<p>Before.</p>${markup}<h2 id="heading">Scores</h2>`;
        for (const [name, body] of [
            ['a page', `<main>${block}</main>`],
            ['an explainer', `<main class="dk-explainer">${block}</main>`],
            [
                "an app's body",
                `<div class="dk-app"><main class="dk-app-body">${block}</main></div>`,
            ],
            ['a panel', `<main><div class="dk-panel">${block}</div></main>`],
        ] as const) {
            await writePage(page, { width: 390, title: 'Scores', body });
            const eyebrow = await box(page.locator('#eyebrow'), 'the eyebrow');
            const heading = await box(page.locator('#heading'), 'the heading');
            expect(heading.y - bottom(eyebrow), name).toBeCloseTo(4, 0);
        }
    });

test("leaves a dialog in an app's body where the browser and its own rules put it", async ({
    page,
}) => {
    const markup = renderToStaticMarkup(dialog);
    await writePage(page, {
        width: 390,
        height: 700,
        title: 'Round 3',
        body: `<div class="dk-app"><main class="dk-app-body"><h1>Round 3</h1><p>Before.</p>${markup}</main></div>`,
    });
    for (const id of ['end-game', 'round-options']) {
        await page.locator(`#${id}`).evaluate((element) => {
            (element as HTMLDialogElement).showModal();
        });
        // Read once it has finished arriving.
        await settle(page.locator(`#${id}`));
        const drawn = await box(page.locator(`#${id}`), id);
        if (id === 'round-options') {
            // A sheet rises from the bottom edge.
            expect(bottom(drawn), id).toBeCloseTo(700, 0);
        } else {
            // A centered dialog stands as far from the top as from the bottom.
            expect(drawn.y, id).toBeCloseTo(700 - bottom(drawn), 0);
        }
        await page.locator(`#${id}`).evaluate((element) => {
            (element as HTMLDialogElement).close();
        });
    }
});

test("sets a dialog's actions their further step inside a form as well", async ({ page }) => {
    await writePage(page, {
        width: 390,
        title: 'Round 3',
        body: `<dialog class="dk-dialog" id="named" aria-labelledby="named-title"><form method="dialog"><h2 class="dk-dialog-title" id="named-title">Name the round</h2><p id="above">The name shows in the history.</p><div class="dk-dialog-actions"><button type="submit" class="dk-button">Save</button></div></form></dialog>`,
    });
    await page.locator('#named').evaluate((element) => {
        (element as HTMLDialogElement).showModal();
    });
    const above = await box(page.locator('#above'), 'the text above');
    const actions = await box(page.locator('.dk-dialog-actions'), 'the actions');
    expect(actions.y - bottom(above)).toBeCloseTo(24, 0);
});

test("draws a grid's least cell at the target a page sets around it", async ({ page }) => {
    await writePage(page, {
        width: 390,
        title: 'Cards',
        css: '.compact { --dk-target: 2rem; }',
        body: `<main><div class="compact"><div class="dk-button-grid" role="group" aria-label="Cards" style="--dk-button-grid-columns: 12; width: 300px">${Array.from(
            { length: 12 },
            (_, card) => `<button type="button" class="dk-button">${String(card)}</button>`
        ).join('')}</div></div></main>`,
    });
    const cell = await box(page.getByRole('button', { name: '0', exact: true }), 'a cell');
    // Twelve asked for in 300px, each at least 2rem wide, fit nine to a row.
    expect(Math.round(cell.width)).toBeGreaterThanOrEqual(32);
    expect(Math.round(cell.width)).toBeLessThan(44);
});

const LONG =
    'A sentence long enough to run past the measure on a wide screen, so the page has to hold it there and not let it run the whole width of the column it sits in.';

/** A content page: its title, its lead, an action, prose, a table and two sections. */
const CONTENT = `<main class="dk-page" id="page"><h1>Scorekeeper</h1><p class="dk-lead" id="lead">${LONG}</p><p><a class="dk-button dk-button-accent" href="#start">Start a game</a></p><p id="prose">${LONG}</p><div class="dk-table-scroll" id="table"><table class="dk-table"><caption>Games</caption><thead><tr><th scope="col">Game</th><th scope="col">Players</th></tr></thead><tbody><tr><td>Flip 7</td><td>3 to 18</td></tr></tbody></table></div><section id="first"><h2>How it works</h2><p>${LONG}</p><ul id="list"><li>${LONG}</li></ul><p><a href="#rules">The rules</a></p></section><section id="second"><h2>The games it knows</h2><p><a href="#games">Every game</a></p></section></main>`;

type Part = { readonly top: number; readonly bottom: number; readonly width: number };

/** Where a named part of the content page starts and ends, and how wide it is. */
const contentPart = async (page: Page, id: string): Promise<Part> => {
    const drawn = await box(page.locator(`#${id}`), id);
    return { top: drawn.y, bottom: drawn.y + drawn.height, width: drawn.width };
};

test('spaces a content page by the flow, its sections further apart, and holds its prose to the measure', async ({
    page,
}) => {
    await writePage(page, { title: 'Scorekeeper', body: CONTENT });
    const [main, lead, prose, list, table, first, second] = await Promise.all(
        ['page', 'lead', 'prose', 'list', 'table', 'first', 'second'].map((id) =>
            contentPart(page, id)
        )
    );
    const title = await box(page.getByRole('heading', { level: 1 }));
    // Room above the title under the header's rule, as an explainer keeps, a whole step between
    // blocks and the larger step to a section.
    expect(Math.round(title.y - (main?.top ?? Number.NaN))).toBe(32);
    // The lead stands the short step under the title, a pair, as an explainer's does.
    expect(Math.round((lead?.top ?? 0) - title.y - title.height)).toBe(8);
    expect(
        [first, second].map((section, at) =>
            Math.round((section?.top ?? 0) - ([table, first][at]?.bottom ?? 0))
        )
    ).toEqual([48, 48]);
    // The prose, the list and the lead hold to the measure, and the table takes the column.
    const wide = Object.entries({ lead, prose, list }).filter(
        ([, part]) => (part?.width ?? 0) > 34 * 16
    );
    expect(wide.map(([name]) => name)).toEqual([]);
    expect(Math.round(table?.width ?? 0)).toBe(Math.round(title.width));
    // The title at the display size with no margin of its own above it, a section's heading at the
    // title size a short step over its text, the lead at the lead size, no rule over a section, and
    // the text at the strip's inset, the column's on a wide screen.
    const look = await page.evaluate(() => {
        const of = (selector: string) =>
            getComputedStyle(document.querySelector(selector) ?? document.body);
        const heading = document.querySelector('#second h2')?.getBoundingClientRect();
        const text = document.querySelector('#second h2 + *')?.getBoundingClientRect();
        return {
            title: of('h1').fontSize,
            above: of('h1').marginTop,
            heading: of('#second h2').fontSize,
            step: Math.round((text?.top ?? 0) - (heading?.bottom ?? 0)),
            lead: of('#lead').fontSize,
            rule: of('#second').borderTopWidth,
            inset: Math.round(document.querySelector('h1')?.getBoundingClientRect().left ?? 0),
        };
    });
    expect(look).toEqual({
        title: '28px',
        above: '0px',
        heading: '20px',
        step: 12,
        lead: '17.6px',
        rule: '0px',
        inset: (1280 - 72 * 16) / 2 + 16,
    });
});

test("takes a content page's controls in the markup's order, and cuts nothing off at 320 wide, twice the text size and the wider text spacing", async ({
    page,
}) => {
    for (const width of [1280, 375]) {
        await writePage(page, { width, title: 'Scorekeeper', body: CONTENT });
        const visited: string[] = [];
        for (let step = 0; step < 3; step += 1) {
            await page.keyboard.press('Tab');
            visited.push(
                await page.evaluate(() => document.activeElement?.getAttribute('href') ?? '')
            );
        }
        expect(visited, `${String(width)}px`).toEqual(['#start', '#rules', '#games']);
        // The lead is at its size, and held to the measure, at either width.
        const lead = await contentPart(page, 'lead');
        expect(lead.width, `${String(width)}px`).toBeLessThanOrEqual(34 * 16);
        await expect(page.locator('#lead'), `${String(width)}px`).toHaveCSS('font-size', '17.6px');
    }
    await textSize(page, 2);
    await writePage(page, { width: 320, title: 'Scorekeeper', css: SPACED, body: CONTENT });
    expect(await sideways(page)).toBe(0);
    // A table's frame scrolls inside itself by design, so the check is of everything else.
    expect(
        await cutOff(
            page,
            '.dk-page > :not(.dk-table-scroll), .dk-page > section > :not(.dk-table-scroll)'
        )
    ).toEqual([]);
});
