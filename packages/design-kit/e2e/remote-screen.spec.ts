import { expect, type Page, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { remote, remoteHeld, toolbar } from '../examples/examples.js';
import { FENCES, plainOf } from '../examples/fences.js';
import { StatusLine, Toast } from '../src/react.js';
import {
    at,
    box,
    colorOf,
    contrast,
    forceColors,
    groundOf,
    hearing,
    ringByKeyboard,
    servePage,
    sideways,
    STILL,
    style,
    tabKey,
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
 *
 * Attached, Tab passes the screen at rest, and Enter, a click and a press dragged within it take
 * control with nothing of them sent or heard by the page. In control every key goes to the page's
 * `onKey` and none to its listeners, F8 to a toast's action among them, and Control, Alt and Shift
 * let go alone give control back with focus on the screen, in any order and by the right-hand keys
 * of a US layout too, while another key between them keeps it. The strip's button takes and gives
 * back control, said once each, with focus left on it, and a key's click on it acts on the state
 * now after a press dragged off, and a press on it let go away from it ends control. Focus leaving
 * the button or the screen for elsewhere ends control and lets a held key go, a key held as control
 * starts is never sent, and each of the five messages is said once, in the page's words where it
 * gives them.
 *
 * In control the pointer goes to the page's `onPointer` in the picture's own pixels, from its middle
 * to its edge, and a move or a press in the letterbox sends nothing. Nothing of a move at rest or of
 * the press that takes control is sent, a press begun outside the screen and dragged onto it sends
 * its moves with no buttons and no lift, and a press begun inside and let go in the letterbox sends
 * its move and its lift at the edge. A right press is sent and opens no menu, and a wheel is sent
 * with its mode and scrolls nothing. A drag across an image for a picture sends its moves with its
 * button down and no lift until its own, and a double-click at rest takes control with its first click
 * and sends its second.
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
const HOW_REST =
    'Press Enter, or select the screen, to take control of Office PC. To give back control, press Control, Option and Shift together, then let go.';
const HOW_HELD =
    'In control of Office PC. To give back control, press Control, Option and Shift together, then let go.';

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

/** The screen as a page attaches it, with its status line, a toast and a control elsewhere. */
const ATTACHED = `<main class="dk-page"><h1>Computers</h1>${REST}
<p><button type="button" id="elsewhere">Settings</button></p>
${renderToStaticMarkup(StatusLine({ className: 'screen-status' }))}</main>
${renderToStaticMarkup(createElement(Toast))}`;

/**
 * Attaches the screen, keeping each key it sends in `sent`, each pointer record in `pointed` and
 * each key, click and menu the page's own listeners hear in `page`, with the words said in `heard`,
 * each wheel's mode as the window saw it in `modes` and the handle as `control`.
 */
const SCRIPT = `import { attachRemoteScreen, attachToast } from './controls.js';
window.sent = [];
window.pointed = [];
window.modes = [];
window.page = [];
window.addEventListener('wheel', (event) => window.modes.push(event.deltaMode), true);
${hearing('.screen-status')}for (const type of ['keydown', 'keyup', 'click', 'contextmenu', 'dblclick', 'auxclick'])
    document.addEventListener(type, (event) => {
        window.page.push(type + ' ' + (event.code ?? ''));
    });
window.show = attachToast(document.querySelector('.dk-toast'));
window.control = attachRemoteScreen(document.querySelector('.dk-remote'), {
    onKey: ({ down, code }) => window.sent.push((down ? 'down ' : 'up ') + code),
    onPointer: (pointer) => window.pointed.push(pointer),
    status: document.querySelector('.screen-status'),
});
window.ready = true;`;

type Pointed = {
    type: string;
    x: number | null;
    y: number | null;
    buttons: number;
    dx: number;
    dy: number;
    mode: number;
};

type Attached = {
    sent: string[];
    pointed: Pointed[];
    modes: number[];
    page: string[];
    heard: string[];
    control: { take: () => void; giveBack: () => void; picture: (on: boolean) => void };
    show: (words: string, action: { label: string; onAction: () => void }) => void;
};

/** Opens the attached screen at rest, its wrapper given the attributes named. */
const attachedPage = async (page: Page, attributes = '') => {
    await page.setViewportSize({ width: 1280, height: HEIGHT });
    await servePage(page, {
        title: 'Office PC',
        body: ATTACHED.replace('<div class="dk-remote ', `<div ${attributes} class="dk-remote `),
        script: SCRIPT,
    });
    await page.waitForFunction(() => 'ready' in window);
};

const read = <Key extends 'sent' | 'pointed' | 'modes' | 'page' | 'heard'>(page: Page, key: Key) =>
    page.evaluate((name) => (window as unknown as Attached)[name], key);

/** Empties what the screen has sent and what the page's listeners have heard. */
const forget = (page: Page) =>
    page.evaluate(() => {
        const kept = window as unknown as Attached;
        kept.sent.length = 0;
        kept.pointed.length = 0;
        kept.page.length = 0;
    });

const inControl = (page: Page) =>
    page.locator('.dk-remote').evaluate((wrapper) => wrapper.hasAttribute('data-control'));

const screenOf = (page: Page) => page.locator('.dk-remote-screen');
const buttonOf = (page: Page) => page.locator('.dk-remote-strip > .dk-button');

/**
 * Takes control by Enter on the screen, once its words are heard, since words a part says next
 * take the place of its own not yet put in, and forgets what that did.
 */
const takeByEnter = async (page: Page) => {
    await screenOf(page).focus();
    await page.keyboard.press('Enter');
    expect(await inControl(page)).toBe(true);
    await expect.poll(() => read(page, 'heard')).toEqual(['In control of Office PC.']);
    await forget(page);
};

test.describe('attached', () => {
    test('lets Tab pass the screen at rest, sending nothing', async ({ page, browserName }) => {
        await attachedPage(page);
        await page.keyboard.press(tabKey(browserName));
        await expect(screenOf(page)).toBeFocused();
        await page.keyboard.press(tabKey(browserName));
        await expect(screenOf(page)).not.toBeFocused();
        expect(await inControl(page)).toBe(false);
        expect(await read(page, 'sent')).toEqual([]);
    });

    test('takes control by Enter at rest, with neither the Enter nor its lift sent or heard', async ({
        page,
    }) => {
        await attachedPage(page);
        await screenOf(page).focus();
        await forget(page);
        await page.keyboard.press('Enter');
        expect(await inControl(page)).toBe(true);
        await expect(screenOf(page)).toBeFocused();
        expect(await read(page, 'sent')).toEqual([]);
        expect(await read(page, 'page')).toEqual([]);
    });

    test("takes control by a click at rest, as a reader's activation sends it", async ({
        page,
    }) => {
        await attachedPage(page);
        await screenOf(page).evaluate((screen: HTMLElement) => {
            screen.click();
        });
        expect(await inControl(page)).toBe(true);
        await expect(screenOf(page)).toBeFocused();
        expect(await read(page, 'page')).toEqual([]);
    });

    test('takes control by a press that moves before its lift at rest, with its click not heard', async ({
        page,
    }) => {
        await attachedPage(page);
        const { x, y, width, height } = await box(screenOf(page));
        await page.mouse.move(x + width / 2, y + height / 2);
        await page.mouse.down();
        await page.mouse.move(x + width / 2 + 8, y + height / 2 + 8);
        await page.mouse.up();
        expect(await inControl(page)).toBe(true);
        expect(await read(page, 'page')).toEqual([]);
    });

    test("sends every key in control and keeps the page's keydown and click listeners from them", async ({
        page,
    }) => {
        await attachedPage(page);
        await takeByEnter(page);
        await page.keyboard.press('a');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Escape');
        await screenOf(page).click();
        expect(await read(page, 'sent')).toEqual([
            'down KeyA',
            'up KeyA',
            'down Tab',
            'up Tab',
            'down Escape',
            'up Escape',
        ]);
        expect(await read(page, 'page')).toEqual([]);
        expect(await inControl(page)).toBe(true);
        await expect(screenOf(page)).toBeFocused();
    });

    for (const [keys, order] of [
        [['ControlLeft', 'AltLeft', 'ShiftLeft'], 'let go in the order pressed'],
        [['ShiftLeft', 'ControlLeft', 'AltLeft'], 'let go in the reverse order'],
        [['ControlRight', 'AltRight', 'ShiftRight'], 'on the right, let go in the order pressed'],
    ] as const)
        test(`gives control back by Control, Alt and Shift ${order}, with focus on the screen`, async ({
            page,
        }) => {
            await attachedPage(page);
            await takeByEnter(page);
            for (const key of keys) await page.keyboard.down(key);
            const lifts = order.includes('reverse') ? [...keys].reverse() : keys;
            for (const [at, key] of lifts.entries()) {
                expect(await inControl(page), `before ${key} is let go`).toBe(true);
                await page.keyboard.up(key);
                if (at < lifts.length - 1) continue;
                expect(await inControl(page), 'once every key is let go').toBe(false);
            }
            await expect(screenOf(page)).toBeFocused();
            expect(await read(page, 'page')).toEqual([]);
        });

    test('keeps control where another key comes between Control, Alt and Shift, and sends it', async ({
        page,
    }) => {
        await attachedPage(page);
        await takeByEnter(page);
        for (const key of ['Control', 'Alt', 'Shift']) await page.keyboard.down(key);
        await page.keyboard.press('KeyK');
        for (const key of ['Control', 'Alt', 'Shift']) await page.keyboard.up(key);
        expect(await inControl(page)).toBe(true);
        const sent = await read(page, 'sent');
        for (const code of ['ControlLeft', 'AltLeft', 'ShiftLeft', 'KeyK'])
            expect(sent, code).toEqual(expect.arrayContaining([`down ${code}`, `up ${code}`]));
    });

    test("takes control and gives it back by the strip's button, said once each, with focus left on the button", async ({
        page,
    }) => {
        await attachedPage(page);
        await buttonOf(page).click();
        expect(await inControl(page)).toBe(true);
        await expect(screenOf(page)).toBeFocused();
        await expect.poll(() => read(page, 'heard')).toEqual(['In control of Office PC.']);
        await buttonOf(page).click();
        expect(await inControl(page)).toBe(false);
        await expect(buttonOf(page)).toBeFocused();
        await expect
            .poll(() => read(page, 'heard'))
            .toEqual(['In control of Office PC.', 'No longer in control of Office PC.']);
        await page.waitForTimeout(500);
        expect(await read(page, 'heard')).toHaveLength(2);
    });

    test("lets a key's click on the strip's button act on the state now, after a press on it dragged off", async ({
        page,
    }) => {
        await attachedPage(page);
        await takeByEnter(page);
        const from = await box(buttonOf(page));
        // Off the button onto the strip's words, inside the window, since Firefox drops a lift
        // let go outside it.
        const off = await box(page.locator('.dk-remote-strip > p'));
        await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
        await page.mouse.down();
        await page.mouse.move(off.x + off.width / 2, off.y + off.height / 2);
        await page.mouse.up();
        // Control has ended, at the press in WebKit and as the press was let go elsewhere.
        expect(await inControl(page)).toBe(false);
        await page.locator('#elsewhere').focus();
        await buttonOf(page).focus();
        await page.keyboard.press('Enter');
        expect(await inControl(page)).toBe(true);
    });

    test("ends control as a press on the strip's button is let go away from it, so no key reaches the page", async ({
        page,
    }) => {
        await attachedPage(page);
        await takeByEnter(page);
        const from = await box(buttonOf(page));
        // Off the button onto the strip's words, inside the window, since Firefox drops a lift
        // let go outside it.
        const off = await box(page.locator('.dk-remote-strip > p'));
        await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
        await page.mouse.down();
        await page.mouse.move(off.x + off.width / 2, off.y + off.height / 2);
        await page.mouse.up();
        expect(await inControl(page)).toBe(false);
        await expect
            .poll(() => read(page, 'heard'))
            .toEqual(['In control of Office PC.', 'No longer in control of Office PC.']);
        await forget(page);
        await page.keyboard.press('KeyA');
        expect(await read(page, 'sent')).toEqual([]);
    });

    test("ends control as focus moves from the strip's button elsewhere", async ({ page }) => {
        await attachedPage(page);
        await takeByEnter(page);
        await buttonOf(page).focus();
        expect(await inControl(page), 'on the button').toBe(true);
        await page.locator('#elsewhere').focus();
        expect(await inControl(page)).toBe(false);
    });

    test('lets a held key go as focus moves elsewhere, and says control ended', async ({
        page,
    }) => {
        await attachedPage(page);
        await takeByEnter(page);
        await page.keyboard.down('KeyA');
        await page.locator('#elsewhere').focus();
        expect(await read(page, 'sent')).toEqual(['down KeyA', 'up KeyA']);
        expect(await inControl(page)).toBe(false);
        await expect
            .poll(() => read(page, 'heard'))
            .toEqual(['In control of Office PC.', 'No longer in control of Office PC.']);
        await page.keyboard.up('KeyA');
        expect(await read(page, 'sent')).toHaveLength(2);
    });

    test('sends neither the repeat nor the lift of a Shift held as Enter takes control', async ({
        page,
    }) => {
        await attachedPage(page);
        await screenOf(page).focus();
        await page.keyboard.down('Shift');
        await page.keyboard.press('Enter');
        expect(await inControl(page)).toBe(true);
        await page.keyboard.down('Shift');
        await page.keyboard.up('Shift');
        expect(await read(page, 'sent')).toEqual([]);
    });

    test("sends F8 in control, with a toast's action shown, and keeps focus on the screen", async ({
        page,
    }) => {
        await attachedPage(page);
        await page.evaluate(() => {
            (window as unknown as Attached).show('Round 3 saved.', {
                label: 'Undo',
                onAction: () => undefined,
            });
        });
        await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();
        await takeByEnter(page);
        await page.keyboard.press('F8');
        expect(await read(page, 'sent')).toEqual(['down F8', 'up F8']);
        await expect(screenOf(page)).toBeFocused();
    });

    test("says each of the five messages once, in the page's words where it gives them", async ({
        page,
    }) => {
        await attachedPage(page, 'data-lost="Office PC went dark."');
        const said: string[] = [];
        const next = async (step: () => Promise<unknown>, words: string) => {
            await step();
            said.push(words);
            await expect.poll(() => read(page, 'heard')).toEqual(said);
        };
        const picture = (on: boolean) =>
            page.evaluate((shown) => {
                (window as unknown as Attached).control.picture(shown);
            }, on);
        await next(() => picture(true), 'Connected to Office PC.');
        await picture(true);
        await screenOf(page).focus();
        await next(() => page.keyboard.press('Enter'), 'In control of Office PC.');
        await next(async () => {
            for (const key of ['Control', 'Alt', 'Shift']) await page.keyboard.down(key);
            for (const key of ['Control', 'Alt', 'Shift']) await page.keyboard.up(key);
        }, 'No longer in control of Office PC.');
        await next(() => picture(false), 'Office PC went dark.');
        await picture(false);
        await next(() => picture(true), 'The picture from Office PC is back.');
        await page.waitForTimeout(500);
        expect(await read(page, 'heard')).toEqual(said);
    });
});

/**
 * The picture's middle, a place a quarter of the way into what it draws across and down, and the
 * middle of its left letterbox, in the window's CSS pixels, with the letterbox's width, once the
 * picture has taken the waiting status's place.
 */
const placesOf = async (page: Page) => {
    await put(page, PICTURE);
    const { x, y, width, height } = await box(page.locator('.dk-room > .dk-remote-picture'));
    const drawn = Math.min(width, height / SHAPE);
    const letterbox = (width - drawn) / 2;
    return {
        middle: { x: x + width / 2, y: y + height / 2 },
        quarter: {
            x: x + letterbox + drawn / 4,
            y: y + (height - drawn * SHAPE) / 2 + (drawn * SHAPE) / 4,
        },
        letterbox: { x: x + letterbox / 2, y: y + height / 2 },
        side: letterbox,
    };
};

/** Each record's type, place and buttons, in a word each. */
const recordsOf = async (page: Page) =>
    (await read(page, 'pointed')).map(
        ({ type, x, y, buttons }) =>
            `${type} ${String(x === null ? x : Math.round(x / 4) * 4)},${String(y === null ? y : Math.round(y / 4) * 4)} ${String(buttons)}`
    );

test.describe('attached, the pointer', () => {
    test('sends nothing of a move at rest, nor of the press and the lift that take control', async ({
        page,
    }) => {
        await attachedPage(page);
        const { middle } = await placesOf(page);
        await page.mouse.move(middle.x, middle.y);
        await page.mouse.move(middle.x + 8, middle.y + 8);
        await page.mouse.down();
        await page.mouse.up();
        expect(await inControl(page)).toBe(true);
        await page.waitForTimeout(100);
        expect(await read(page, 'pointed')).toEqual([]);
    });

    test("sends a move and a press at the picture's middle at its middle, in its own pixels", async ({
        page,
    }) => {
        await attachedPage(page);
        const { middle, quarter } = await placesOf(page);
        await takeByEnter(page);
        await page.mouse.move(middle.x, middle.y);
        await page.mouse.down();
        await page.mouse.up();
        const pointed = await read(page, 'pointed');
        expect(pointed.map(({ type, buttons }) => `${type} ${String(buttons)}`)).toEqual([
            'pointermove 0',
            'pointerdown 1',
            'pointerup 0',
        ]);
        for (const { x, y } of pointed) {
            expect(Math.abs((x ?? Number.NaN) - 960), 'across').toBeLessThanOrEqual(2);
            expect(Math.abs((y ?? Number.NaN) - 540), 'down').toBeLessThanOrEqual(2);
        }
        // The middle is the middle at any scale, so a place off it holds the scale.
        await page.mouse.move(quarter.x, quarter.y);
        const { x, y } = (await read(page, 'pointed')).at(-1) ?? { x: null, y: null };
        expect(Math.abs((x ?? Number.NaN) - 480), 'a quarter across').toBeLessThanOrEqual(2);
        expect(Math.abs((y ?? Number.NaN) - 270), 'a quarter down').toBeLessThanOrEqual(2);
    });

    test('sends nothing of a move or a press in the letterbox', async ({ page }) => {
        await attachedPage(page);
        const { letterbox, side } = await placesOf(page);
        expect(side, 'a letterbox to point at').toBeGreaterThan(8);
        await takeByEnter(page);
        await page.mouse.move(letterbox.x, letterbox.y);
        await page.mouse.down();
        await page.mouse.move(letterbox.x, letterbox.y + 20);
        await page.mouse.up();
        expect(await read(page, 'pointed')).toEqual([]);
        expect(await inControl(page)).toBe(true);
    });

    test('sends the moves of a press begun outside the screen with no buttons, and no lift', async ({
        page,
    }) => {
        await attachedPage(page);
        const { middle } = await placesOf(page);
        // A place beside the screen that keeps focus where it is as it is pressed.
        await page.evaluate(() => {
            const pad = document.createElement('div');
            pad.id = 'pad';
            pad.style.blockSize = '40px';
            pad.addEventListener('mousedown', (event) => {
                event.preventDefault();
            });
            document.querySelector('.dk-remote')?.before(pad);
        });
        const pad = await box(page.locator('#pad'));
        await takeByEnter(page);
        await page.mouse.move(pad.x + 20, pad.y + 20);
        await page.mouse.down();
        await page.mouse.move(middle.x, middle.y, { steps: 4 });
        await page.mouse.up();
        const records = await recordsOf(page);
        expect(records.length, 'a move sent').toBeGreaterThan(0);
        expect(records.filter((record) => !/^pointermove \S+ 0$/.test(record))).toEqual([]);
        expect(await inControl(page)).toBe(true);
    });

    test('sends the move and the lift of a press begun inside and let go in the letterbox at the edge', async ({
        page,
    }) => {
        await attachedPage(page);
        const { middle, letterbox } = await placesOf(page);
        await takeByEnter(page);
        await page.mouse.move(middle.x, middle.y);
        await page.mouse.down();
        await page.mouse.move(letterbox.x, letterbox.y, { steps: 4 });
        await page.mouse.up();
        expect((await recordsOf(page)).slice(-2)).toEqual([
            'pointermove 0,540 1',
            'pointerup 0,540 0',
        ]);
    });

    test('sends a right press with its buttons, and opens no menu', async ({ page }) => {
        await attachedPage(page);
        const { middle } = await placesOf(page);
        await takeByEnter(page);
        await page.mouse.move(middle.x, middle.y);
        await page.mouse.down({ button: 'right' });
        await page.mouse.up({ button: 'right' });
        expect(await recordsOf(page)).toEqual([
            'pointermove 960,540 0',
            'pointerdown 960,540 2',
            'pointerup 960,540 0',
        ]);
        const opened = await screenOf(page).evaluate((screen) =>
            screen.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
        );
        expect(opened, 'the menu canceled').toBe(false);
        expect(await read(page, 'page')).toEqual([]);
    });

    test('sends a wheel over the picture with its mode, and scrolls nothing', async ({ page }) => {
        await attachedPage(page);
        const { middle } = await placesOf(page);
        await page.evaluate(() => {
            const room = document.createElement('div');
            room.style.blockSize = '200vh';
            document.body.append(room);
        });
        await takeByEnter(page);
        await page.mouse.move(middle.x, middle.y);
        await page.mouse.wheel(0, 120);
        await expect.poll(async () => (await read(page, 'modes')).length).toBe(1);
        await page.waitForTimeout(200);
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
        const wheels = (await read(page, 'pointed')).filter(({ type }) => type === 'wheel');
        expect(wheels.map(({ mode, dy }) => ({ mode, down: dy > 0 }))).toEqual([
            { mode: (await read(page, 'modes'))[0], down: true },
        ]);
    });

    test('sends a drag across an image for a picture with its button down, and no lift until its own', async ({
        page,
    }) => {
        await attachedPage(page);
        // An image of the stream's shape, drawn in the page, as a page shows a still of the screen.
        await page.evaluate(async () => {
            const canvas = document.createElement('canvas');
            canvas.width = 1920;
            canvas.height = 1080;
            const image = document.createElement('img');
            image.className = 'dk-remote-picture';
            image.width = 1920;
            image.height = 1080;
            image.alt = '';
            image.src = canvas.toDataURL();
            await image.decode();
            const room = document.querySelector('.dk-remote .dk-room');
            for (const child of [...(room?.children ?? [])])
                if (!child.classList.contains('dk-room-copy')) child.remove();
            room?.append(image);
        });
        const { x, y, width, height } = await box(page.locator('.dk-room > .dk-remote-picture'));
        await takeByEnter(page);
        await page.mouse.move(x + width / 2, y + height / 2);
        await page.mouse.down();
        await page.mouse.move(x + width / 2 + 120, y + height / 2 + 60, { steps: 8 });
        await page.mouse.up();
        const records = (await read(page, 'pointed')).map(
            ({ type, buttons }) => `${type} ${String(buttons)}`
        );
        expect(records[0]).toBe('pointermove 0');
        expect(records.slice(1, 2)).toEqual(['pointerdown 1']);
        expect(records.slice(2, -1).filter((record) => record !== 'pointermove 1')).toEqual([]);
        expect(records.length, "the drag's moves sent").toBeGreaterThan(4);
        expect(records.at(-1)).toBe('pointerup 0');
    });

    test('takes control by the first click of a double-click at rest and sends its second at its place', async ({
        page,
    }) => {
        await attachedPage(page);
        const { middle } = await placesOf(page);
        await forget(page);
        await page.mouse.dblclick(middle.x, middle.y);
        expect(await inControl(page)).toBe(true);
        expect(await recordsOf(page)).toEqual(['pointerdown 960,540 1', 'pointerup 960,540 0']);
        expect(await read(page, 'page')).toEqual([]);
    });
});

/** The remote screen with the reference's toolbar as its first child and a status line as its last. */
const CONSOLE = REST.replace(
    '<div class="dk-remote dk-look dk-look-dark">',
    `<div class="dk-remote dk-look dk-look-dark" id="pc">${renderToStaticMarkup(toolbar)}`
).replace(
    /<\/div>$/,
    '<div class="dk-visually-hidden screen-status" role="log" aria-relevant="additions"></div></div>'
);

/** The reference's script for the toolbar, the remote screen and full screen. */
const FULL_SCREEN = `${plainOf('toolbar').js.replace('@jasonsdevspace/design-kit/controls', './controls.js')}
import { attachRemoteScreen } from './controls.js';
attachRemoteScreen(document.querySelector('.dk-remote'), {
    onKey: () => undefined,
    onPointer: () => undefined,
    status: document.querySelector('.screen-status'),
});
${FENCES.find(({ language, code }) => language === 'js' && code.includes('requestFullscreen'))?.code ?? ''}
window.ready = true;`;

/** The top and bottom of each part of the console, and where full screen is. */
const inFullScreen = (page: Page) =>
    page.evaluate(() => {
        const part = document.querySelector('#pc');
        const inside = (selector: string) => {
            const drawn = document.querySelector(selector);
            const { top, bottom } = drawn?.getBoundingClientRect() ?? { top: -1, bottom: -1 };
            return !!drawn && !!part?.contains(drawn) && top >= 0 && bottom <= innerHeight + 0.5;
        };
        return {
            full: document.fullscreenElement === part,
            toolbar: inside('.dk-toolbar'),
            screen: inside('.dk-remote-screen'),
            strip: inside('.dk-remote-strip'),
            status: !!part?.contains(document.querySelector('.screen-status')),
        };
    });

/** Whether the middle of the popover the selector finds is drawn on top. */
const onTop = (page: Page, selector: string) =>
    page.locator(selector).evaluate((element) => {
        const { top, bottom, left, right } = element.getBoundingClientRect();
        const over = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        return over?.closest('[popover]') === element;
    });

for (const width of [1280, 390])
    test(`holds the toolbar, the screen, its strip and its status line in full screen at ${String(width)} pixels, with a panel and the sheet on top @no-firefox`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: width > 400 ? 800 : 844 });
        await servePage(page, {
            title: 'Office PC',
            body: `<main class="dk-page">${CONSOLE}</main>`,
            script: FULL_SCREEN,
        });
        await page.waitForFunction(() => 'ready' in window);
        const full = page.locator('#pc-full');
        const tools = page.getByRole('button', { name: 'Tools', exact: true });
        const sheet = async () => {
            await tools.click();
            await expect(page.locator('#pc-tools')).toBeVisible();
            await page
                .locator('#pc-tools')
                .evaluate((element) =>
                    Promise.all(element.getAnimations().map(({ finished }) => finished))
                );
        };
        if (width < 400) await sheet();
        await full.click();
        await expect
            .poll(() => inFullScreen(page))
            .toEqual({
                full: true,
                toolbar: true,
                screen: true,
                strip: true,
                status: true,
            });
        await expect(full).toHaveAttribute('aria-pressed', 'true');
        if (width < 400) {
            // Closed first, the sheet handed focus back to Tools, inside the part.
            await expect(tools).toBeFocused();
            await sheet();
            expect(await onTop(page, '#pc-tools')).toBe(true);
        }
        await page.getByRole('button', { name: 'Power' }).click();
        expect(await onTop(page, '#pc-power')).toBe(true);
        await page.evaluate(() => document.exitFullscreen());
        await expect(full).toHaveAttribute('aria-pressed', 'false');
    });
