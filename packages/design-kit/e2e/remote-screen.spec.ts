import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { remote, remoteHeld } from '../examples/examples.js';
import {
    at,
    box,
    colorOf,
    contrast,
    forceColors,
    groundOf,
    ringByKeyboard,
    servePage,
    sideways,
    STILL,
    style,
    writePage,
} from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * A remote screen as the reference writes it, at rest while it connects and in control once its
 * picture has come. The picture is as wide as its column in the shape its width and height give,
 * up to three quarters of the screen's height, a video with no frame yet included, and nothing
 * scrolls sideways. The screen keeps one height at every moment, from the first paint through the
 * connecting line, the picture, the no-picture line and the picture again, at each width and text
 * size and under text spacing, in a page's column and in a holder sized by what it holds, with the
 * picture at the room's top where a line is taller than it. The focus ring is drawn inside the
 * wrapper on the dark part, only the words of the state in force show and are read, the strip's
 * button is the accent button in control on the dark part, the screen takes every touch only in
 * control, forced colors draw its state in the highlight color, and the strip wraps whole at 320
 * pixels. The strip keeps one size and its button one place as control changes, its button's label
 * reads at once as control is given back, and a second button in the strip stays plain.
 */

const REST = renderToStaticMarkup(remote);
const HELD = renderToStaticMarkup(remoteHeld);

/** The stream's shape, as the reference's picture gives it. */
const SHAPE = 1080 / 1920;

/** The window's height, so three quarters of it is the picture's cap. */
const HEIGHT = 800;
const CAP = HEIGHT * 0.75;

const WIDTHS = [320, 768, 1280] as const;

/** The picture as the page puts it in the waiting status's place. */
const PICTURE = '<canvas class="dk-remote-picture" width="1920" height="1080"></canvas>';

/** The no-picture line, as the page puts it in the picture's place. */
const NO_PICTURE = '<p class="dk-loading">No picture from Office PC. Check that it is on.</p>';

/** The holders a screen is drawn in: a content page's column, and a box sized by what it holds. */
const HOLDERS = {
    "a content page's column": (screen: string) => screen,
    'an inline block': (screen: string) => `<div style="display: inline-block">${screen}</div>`,
} as const;

/** A page holding the screen given, in a content page, its waits held still where they start. */
const draw = (
    page: Page,
    screen: string,
    { width = 1280, css = '', holder = HOLDERS["a content page's column"] } = {}
) =>
    writePage(page, {
        title: 'Office PC',
        width,
        height: HEIGHT,
        body: `<main class="dk-page"><h1>Computers</h1>${holder(screen)}${STILL}</main>`,
        css,
    });

/** Replaces all the room holds but its copies with the markup given, in one change. */
const put = (page: Page, markup: string) =>
    page.evaluate((html) => {
        const room = document.querySelector('.dk-remote .dk-room');
        if (!room) throw new Error('expected the room');
        for (const child of [...room.children])
            if (!child.classList.contains('dk-room-copy')) child.remove();
        room.insertAdjacentHTML('beforeend', html);
    }, markup);

/** The screen's height and the strip's top, to a tenth of a pixel. */
const measure = (page: Page) =>
    page.locator('.dk-remote').evaluate((wrapper) => {
        const round = (length: number) => Math.round(length * 10) / 10;
        const screen = wrapper.querySelector('.dk-remote-screen')?.getBoundingClientRect();
        const strip = wrapper.querySelector('.dk-remote-strip')?.getBoundingClientRect();
        if (!screen || !strip) throw new Error('expected the screen and its strip');
        return `${String(round(screen.height))} over the strip at ${String(round(strip.top))}`;
    });

/**
 * The room's top and the top of what is in sight in it, beside the heights of its line's copy and
 * its picture's copy.
 */
const tops = (page: Page) =>
    page.locator('.dk-remote .dk-room').evaluate((room) => ({
        room: room.getBoundingClientRect().top,
        shown: room.lastElementChild?.getBoundingClientRect().top ?? Number.NaN,
        line: room.querySelector(':scope > .dk-room-copy .dk-loading')?.getBoundingClientRect()
            .height,
        picture: room
            .querySelector(':scope > .dk-room-copy .dk-remote-picture')
            ?.getBoundingClientRect().height,
    }));

for (const width of WIDTHS)
    test(`draws the picture as wide as its column, in its shape up to its cap, at ${String(width)} pixels`, async ({
        page,
    }) => {
        for (const picture of [
            PICTURE,
            '<video class="dk-remote-picture" width="1920" height="1080" muted></video>',
            '<img class="dk-remote-picture" width="1920" height="1080" alt="">',
        ]) {
            const what = picture.slice(1, picture.indexOf(' '));
            await draw(page, REST, { width });
            await put(page, picture);
            const drawn = await box(page.locator('.dk-room > .dk-remote-picture'), what);
            const room = await page
                .locator('.dk-remote .dk-room')
                .evaluate((element) => element.clientWidth);
            expect(drawn.width, `${what} beside its column`).toBeCloseTo(room, 0);
            expect(drawn.height, `${what}'s height`).toBeCloseTo(
                Math.min(drawn.width * SHAPE, CAP),
                0
            );
            expect(
                await style(page.locator('.dk-room > .dk-remote-picture'), 'object-fit'),
                what
            ).toEqual({ 'object-fit': 'contain' });
            expect(await sideways(page), what).toBe(0);
        }
    });

/** The settings the screen's height is held at, the text size and whether its text is spaced. */
const SETTINGS = [
    { scale: 1, spaced: false },
    { scale: 2, spaced: false },
    { scale: 1, spaced: true },
    { scale: 2, spaced: true },
] as const;

for (const [holder, around] of Object.entries(HOLDERS))
    for (const { scale, spaced } of SETTINGS)
        test(`keeps the screen one height from the first paint as its lines and its picture come and go, in ${holder}, at ${String(scale)}x${spaced ? ' under text spacing' : ''}`, async ({
            page,
            browserName,
        }) => {
            for (const width of WIDTHS) {
                const where = `${String(width)} pixels`;
                await draw(page, REST, {
                    width,
                    holder: around,
                    ...(spaced ? { css: SPACED } : {}),
                });
                if (scale === 2) await doubled(page, browserName);
                await at(page, 0);
                const heights = [`the first paint: ${await measure(page)}`];
                await at(page, 60_000);
                await expect(page.getByText('Connecting to Office PC.')).toBeVisible();
                heights.push(`the connecting line: ${await measure(page)}`);
                const each = [
                    ['the picture', PICTURE],
                    ['the no-picture line', NO_PICTURE],
                    ['the picture again', PICTURE],
                ] as const;
                for (const [stage, markup] of each) {
                    await put(page, markup);
                    heights.push(`${stage}: ${await measure(page)}`);
                    const { room, shown, line = 0, picture = 0 } = await tops(page);
                    if (markup !== PICTURE) continue;
                    // The reference's longer line is taller than the picture at the narrowest
                    // width and the largest text under text spacing, where the picture must sit at
                    // the room's top.
                    if (width === 320 && scale === 2 && spaced)
                        expect(line, `${where}, the line beside the picture`).toBeGreaterThan(
                            picture
                        );
                    if (line > picture)
                        expect(shown, `${where}, ${stage} at the room's top`).toBeCloseTo(room, 0);
                }
                const [first = ''] = heights;
                for (const each of heights)
                    expect(each.split(': ')[1], `${where}, ${heights.join(', ')}`).toBe(
                        first.split(': ')[1]
                    );
                expect(await sideways(page), where).toBe(0);
            }
        });

test('draws the focus ring inside the wrapper, on the dark part, on a light page', async ({
    page,
    browserName,
}) => {
    await page.setViewportSize({ width: 768, height: HEIGHT });
    await servePage(page, {
        title: 'Office PC',
        theme: 'light',
        body: `<main class="dk-page"><h1>Computers</h1>${REST}</main>`,
    });
    const screen = page.locator('.dk-remote-screen');
    await ringByKeyboard(screen, browserName);
    const {
        'outline-style': drawn = '',
        'outline-color': ring = '',
        'outline-width': ringWidth = '',
        'outline-offset': offset = '',
    } = await style(screen, 'outline-style', 'outline-color', 'outline-width', 'outline-offset');
    expect(drawn).not.toBe('none');
    const ground = await groundOf(page.locator('.dk-remote'));
    expect(contrast(await groundOf(page.locator('main')), ground)).toBeGreaterThan(3);
    expect(contrast(ring, ground), 'the ring on the dark part').toBeGreaterThanOrEqual(3);
    const reach = Number.parseFloat(ringWidth) + Math.max(0, Number.parseFloat(offset));
    const inner = await box(screen, 'the screen');
    const outer = await box(page.locator('.dk-remote'), 'the wrapper');
    expect(inner.x - reach).toBeGreaterThanOrEqual(outer.x - 0.5);
    expect(inner.y - reach).toBeGreaterThanOrEqual(outer.y - 0.5);
    expect(inner.x + inner.width + reach).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
});

/** The strip's words in each state. */
const HOW_REST = 'Press Enter, or select the screen, to take control of Office PC.';
const HOW_HELD =
    'In control of Office PC. Press Control, Option and Shift together, then let go, to give back control.';

for (const [state, markup, name, description, button, inRoom] of [
    [
        'at rest while it connects',
        REST,
        'Office PC (not in control)',
        `Connecting to Office PC. ${HOW_REST}`,
        'Take control of Office PC',
        undefined,
    ],
    [
        'in control with its picture',
        HELD,
        'Office PC (in control)',
        HOW_HELD,
        'Give back control',
        undefined,
    ],
    [
        'in control with no picture',
        HELD,
        'Office PC (in control)',
        `No picture from Office PC. Check that it is on. ${HOW_HELD}`,
        'Give back control',
        NO_PICTURE,
    ],
] as const)
    test(`shows and reads only the words of the state in force, the room's line first, ${state}`, async ({
        page,
    }) => {
        await draw(page, markup, { width: 768 });
        if (inRoom) await put(page, inRoom);
        await at(page, 60_000);
        const screen = page.getByRole('application', { name, exact: true });
        await expect(screen).toHaveAccessibleName(name);
        await expect(screen).toHaveAccessibleDescription(description);
        await expect(page.getByRole('button', { name: button, exact: true })).toBeVisible();
        const how = markup === REST ? HOW_REST : HOW_HELD;
        await expect(page.locator('.dk-remote-strip p')).toHaveText(how, { useInnerText: true });
        const other = markup === REST ? '.dk-remote-held' : '.dk-remote-rest';
        for (const hidden of await page.locator(other).all()) await expect(hidden).toBeHidden();
    });

/** Where the strip's button stands and how tall the strip is, at rest and in control. */
const stripAt = (page: Page) =>
    page.locator('.dk-remote').evaluate((wrapper) => {
        const read = () => {
            const strip = wrapper.querySelector('.dk-remote-strip')?.getBoundingClientRect();
            const button = wrapper
                .querySelector('.dk-remote-strip > .dk-button')
                ?.getBoundingClientRect();
            if (!strip || !button) throw new Error('expected the strip and its button');
            return `the strip ${String(strip.height)} tall, the button from ${String(button.left)}`;
        };
        wrapper.removeAttribute('data-control');
        const rest = read();
        wrapper.setAttribute('data-control', '');
        return [rest, read()];
    });

for (const { width, scale } of [
    { width: 768, scale: 1 },
    { width: 1280, scale: 2 },
] as const)
    test(`keeps the strip one size and its button in place as control is taken, at ${String(width)} pixels and ${String(scale)}x`, async ({
        page,
        browserName,
    }) => {
        test.skip(
            scale === 2 && browserName !== 'chromium',
            'the text size is set through Chromium'
        );
        await draw(page, HELD, { width });
        if (scale === 2) await textSize(page, 2);
        const [rest, held] = await stripAt(page);
        expect(held).toBe(rest);
    });

test("keeps the strip's button's label readable the moment control is given back", async ({
    page,
}) => {
    await page.setViewportSize({ width: 768, height: HEIGHT });
    await servePage(page, { title: 'Office PC', theme: 'light', body: HELD });
    const button = page.locator('.dk-remote-strip > .dk-button');
    const seen = await button.evaluate((drawn) => {
        drawn.closest('.dk-remote')?.removeAttribute('data-control');
        const at = getComputedStyle(drawn);
        return { color: at.color, ground: at.backgroundColor };
    });
    const ground = seen.ground.endsWith(', 0)')
        ? await groundOf(page.locator('.dk-remote-strip'))
        : seen.ground;
    expect(
        contrast(seen.color, ground),
        `the label ${seen.color} on ${seen.ground}`
    ).toBeGreaterThanOrEqual(4.5);
});

test("draws only the strip's own button as the accent button in control", async ({ page }) => {
    const second =
        '<button type="button" class="dk-button" id="keys">Send Control, Alt and Delete</button>';
    await page.setViewportSize({ width: 768, height: HEIGHT });
    await servePage(page, {
        title: 'Office PC',
        theme: 'light',
        body: REST.replace(
            '<div class="dk-remote-strip">',
            `<div class="dk-remote-strip"><p>${second}</p>`
        ),
    });
    const looks = () =>
        page
            .locator('#keys')
            .evaluate((drawn) =>
                ['color', 'background-color', 'border-top-color', 'font-weight']
                    .map((name) => getComputedStyle(drawn).getPropertyValue(name))
                    .join(' ')
            );
    const rest = await looks();
    await page.locator('.dk-remote').evaluate((wrapper) => {
        wrapper.setAttribute('data-control', '');
    });
    expect(await looks()).toBe(rest);
});

test('keeps the screen in place as control changes', async ({ page }) => {
    await draw(page, HELD, { width: 768 });
    const held = await box(page.locator('.dk-remote-screen'));
    await page.locator('.dk-remote').evaluate((wrapper) => {
        wrapper.removeAttribute('data-control');
    });
    expect(await box(page.locator('.dk-remote-screen'))).toEqual(held);
});

test('gives the screen every touch only in control', async ({ page }) => {
    for (const [markup, expected] of [
        [REST, 'auto'],
        [HELD, 'none'],
    ] as const) {
        await draw(page, markup);
        expect(await style(page.locator('.dk-remote-screen'), 'touch-action')).toEqual({
            'touch-action': expected,
        });
        expect(await style(page.locator('.dk-remote'), 'touch-action')).toEqual({
            'touch-action': 'auto',
        });
    }
});

test("draws the edge in the accent and the strip's button as the accent button in control, on the dark part", async ({
    page,
}) => {
    await page.setViewportSize({ width: 768, height: HEIGHT });
    await servePage(page, { title: 'Office PC', theme: 'light', body: REST });
    const drawn = () =>
        page.locator('.dk-remote').evaluate((wrapper) => {
            const of = (selector: string, ...names: string[]) => {
                const found = wrapper.querySelector(selector);
                if (!found) throw new Error(`expected ${selector}`);
                const at = getComputedStyle(found);
                return names.map((name) => at.getPropertyValue(name)).join(' ');
            };
            const accent = document.createElement('button');
            accent.className = 'dk-button dk-button-accent';
            wrapper.append(accent);
            const looks = ['color', 'background-color', 'border-top-color', 'font-weight'];
            const seen = {
                edge: of('.dk-remote-screen', 'border-top-color'),
                strip: of('.dk-remote-strip', 'background-color'),
                button: of('.dk-remote-strip .dk-button', ...looks),
                accent: of(':scope > .dk-button-accent', ...looks),
            };
            accent.remove();
            return seen;
        });
    const rest = await drawn();
    expect(rest.button).not.toBe(rest.accent);
    await page.locator('.dk-remote').evaluate((wrapper) => {
        wrapper.setAttribute('data-control', '');
    });
    const held = await drawn();
    expect(held.edge).not.toBe(rest.edge);
    expect(held.button, 'the button as the accent button').toBe(held.accent);
    expect(held.strip, 'the strip on the dark part').toBe(rest.strip);
    const ground = await groundOf(page.locator('.dk-remote-strip'));
    expect(contrast(held.edge, ground), 'the edge in control').toBeGreaterThanOrEqual(3);
    const words = (await style(page.locator('.dk-remote-strip p'), 'color'))['color'] ?? '';
    expect(contrast(words, ground), "the strip's words").toBeGreaterThanOrEqual(4.5);
});

test('draws the edge in the highlight color in control, and no second box around the strip, in forced colors @no-webkit', async ({
    page,
}) => {
    await page.setViewportSize({ width: 768, height: HEIGHT });
    await servePage(page, { title: 'Office PC', theme: 'light', body: HELD });
    await forceColors(page);
    const highlight = await colorOf(page, 'Highlight');
    expect(await style(page.locator('.dk-remote-screen'), 'border-top-color')).toEqual({
        'border-top-color': highlight,
    });
    expect(await style(page.locator('.dk-remote-strip'), 'outline-style')).toEqual({
        'outline-style': 'none',
    });
    await page.locator('.dk-remote').evaluate((wrapper) => {
        wrapper.removeAttribute('data-control');
    });
    const { 'border-top-color': rest = '' } = await style(
        page.locator('.dk-remote-screen'),
        'border-top-color'
    );
    expect(rest).not.toBe(highlight);
    expect(rest).toBe(await colorOf(page, 'CanvasText'));
});

for (const [state, markup] of [
    ['at rest', REST],
    ['in control', HELD],
] as const)
    test(`wraps the strip's words and button whole at 320 pixels and twice the text size under text spacing, ${state}`, async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'chromium', 'the text size is set through Chromium');
        await draw(page, markup, { width: 320, css: SPACED });
        await textSize(page, 2);
        expect(await sideways(page)).toBe(0);
        expect(await cutOff(page, '.dk-remote-strip, .dk-remote-strip *')).toEqual([]);
        const words = await box(page.locator('.dk-remote-strip p'), 'the words');
        const button = await box(page.locator('.dk-remote-strip .dk-button'), 'the button');
        expect(button.y, 'the button on a row of its own').toBeGreaterThanOrEqual(
            words.y + words.height - 0.5
        );
        const strip = await box(page.locator('.dk-remote-strip'), 'the strip');
        expect(button.x + button.width).toBeLessThanOrEqual(strip.x + strip.width + 0.5);
    });
