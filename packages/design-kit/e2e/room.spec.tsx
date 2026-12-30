import { expect, type Page, test } from '@playwright/test';

import { box, ringByKeyboard, sideways, tabKey, writePage } from './page.js';
import { brokenWords, cutOff, SPACED } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * A kept room, a `dk-room` that holds a part's room copy, what stands in for the part while it
 * comes, and the part once drawn. Under a busy part's loading line or a pair of waiting statuses,
 * where the copy is taller than every line, nothing after the room moves as the first line shows,
 * past the later waits or when the part comes, at 1280 pixels, under WCAG text spacing, and in
 * Chromium at twice the text size and with a value or a word longer than the column, and under a
 * loading line in every writing mode under text spacing. Only the latest line to show is in sight,
 * inside the room, in every writing mode either way, and neither the page nor the section scrolls.
 * A status still waiting takes no room in a box that scrolls or in a popover. A holder sized by
 * what it holds is as wide as the copy at every stage. Once drawn, the part reaches past the room,
 * a part of several pieces is whole in it, and its pieces stand the steps they would in its section
 * outside the room. Each case draws the stand-ins with every wait held still where it starts, reads
 * them at moments set on that still clock, and draws the part in one change.
 */

/** A list of two terms, the part each room keeps, with the second value given. */
const terms = (model = 'V4 Plus with HDMI capture') =>
    '<dl class="dk-terms"><div><dt>Host</dt><dd>kvm.example.net</dd></div>' +
    `<div><dt>Model</dt><dd>${model}</dd></div></dl>`;

/** A value longer than a column at 320 pixels holds on one line. */
const LONG_VALUE =
    'V4 Plus with HDMI capture, a second video input for a backup screen and a serial console';

/** A word longer than a column at 320 pixels at twice the text size. */
const LONG_WORD = 'kvm0123456789abcdefghijklmnopqrstuvwxyz0123456789.example.net';

/** The room copy of what is given, as the reference writes one. */
const copyOf = (part: string) => `<div class="dk-room-copy" aria-hidden="true" inert>${part}</div>`;

/** A busy part's loading line. */
const LINE = '<p class="dk-loading">Loading the device.</p>';

/** Two waiting statuses, the later at the wait given by the `later` class. */
const TWO =
    '<div class="dk-waiting" role="status"><p class="dk-loading">Preparing the store.</p></div>' +
    '<div class="dk-waiting later" role="status"><p class="dk-loading">' +
    'This is taking longer than it should. Reload the page to try again.</p></div>';

/** The reference's three waiting statuses, at their own waits. */
const THREE =
    '<div class="dk-waiting" role="status"><p class="dk-loading">Preparing the store.</p></div>' +
    '<div class="dk-waiting first-visit" role="status"><p class="dk-loading">' +
    'A first visit takes longer, while the store is set up in this browser.</p></div>' +
    '<div class="dk-waiting stalled" role="status"><p class="dk-loading">' +
    'This is taking longer than it should. Reload the page to try again.</p></div>';

const WAITS =
    '.later { --dk-wait: 10s; } .first-visit { --dk-wait: 5s; } .stalled { --dk-wait: 20s; }';

/** What stands in for the part: a busy part's line, or statuses in a part that is not busy. */
const STAND_INS = { 'a loading line': LINE, 'two waiting statuses': TWO } as const;
type StandIn = keyof typeof STAND_INS;

/** A room under a part's heading, the part busy where its line stands in, a button after it. */
const part = (standIn: StandIn, copy: string) =>
    `<section aria-labelledby="device"${standIn === 'a loading line' ? ' aria-busy="true"' : ''}>` +
    `<h2 id="device">Device</h2><div class="dk-room" id="room">${copyOf(copy)}${STAND_INS[standIn]}` +
    '</div></section><button type="button" class="dk-button" id="after">Restart</button>';

/**
 * A script of the page's own after the stand-ins that holds every wait still where it starts,
 * before the page's first frame, so no wait can end before a test reads it.
 */
const STILL = '<script>for (const wait of document.getAnimations()) wait.pause();</script>';

/** Draws a page holding the body given, its waits held still, at the width given. */
const draw = (page: Page, body: string, { width = 1280, css = '' } = {}) =>
    writePage(page, {
        title: 'Device',
        width,
        height: 800,
        body: `<main class="dk-page"><h1>Devices</h1>${body}${STILL}</main>`,
        css: WAITS + css,
    });

/** Holds every wait still at the time given, in milliseconds from when the page drew it. */
const at = (page: Page, time: number) =>
    page.evaluate((now) => {
        for (const animation of document.getAnimations()) {
            animation.pause();
            animation.currentTime = now;
        }
    }, time);

/** The part drawn in the room in place of its copy and stand-ins, in one change. */
const drawPart = (page: Page, drawn: string) =>
    page.evaluate((html) => {
        const room = document.querySelector('#room');
        if (!room) throw new Error('expected the room');
        room.innerHTML = html;
        for (const busy of document.querySelectorAll('[aria-busy]')) {
            busy.removeAttribute('aria-busy');
        }
    }, drawn);

/**
 * The block size of the line in sight, the one a press at its center lands in, which must be drawn
 * for any read to mean much.
 */
const shownLine = (page: Page) =>
    page.evaluate(() =>
        Math.max(
            0,
            ...[...document.querySelectorAll('#room .dk-loading')].map((line) => {
                const drawn = line.getBoundingClientRect();
                const hit = document.elementFromPoint(
                    drawn.left + drawn.width / 2,
                    drawn.top + drawn.height / 2
                );
                return hit !== null && line.contains(hit) ? drawn.height : 0;
            })
        )
    );

/** Where the button after the room stands. */
const afterTop = (page: Page) =>
    page.locator('#after').evaluate((button) => Math.round(button.getBoundingClientRect().top));

/** The settings each case is drawn at, the engines that draw them, and the value of the part. */
const SETTINGS = [
    { name: '1280 pixels at 1x', width: 1280, scale: 1, spaced: false, value: undefined },
    {
        name: 'text spacing at 320 pixels and 1x',
        width: 320,
        scale: 1,
        spaced: true,
        value: undefined,
    },
    { name: '320 pixels at 2x', width: 320, scale: 2, spaced: false, value: LONG_VALUE },
    {
        name: 'text spacing at 320 pixels and 2x',
        width: 320,
        scale: 2,
        spaced: true,
        value: LONG_VALUE,
    },
] as const;

for (const standIn of Object.keys(STAND_INS) as StandIn[])
    for (const { name, width, scale, spaced, value } of SETTINGS)
        test(`moves nothing after the room as ${standIn} shows and the part comes, ${name}`, async ({
            page,
            browserName,
        }) => {
            test.skip(
                scale !== 1 && browserName !== 'chromium',
                'the text size is set through Chromium'
            );
            await textSize(page, scale);
            for (const model of value === undefined ? [undefined] : [undefined, value]) {
                const where = model === undefined ? 'the usual value' : 'a long value';
                await draw(page, part(standIn, terms(model)), { width, css: spaced ? SPACED : '' });
                await at(page, 0);
                const before = await afterTop(page);
                await at(page, 401);
                expect(await shownLine(page), `${where}, the line in sight`).toBeGreaterThan(0);
                expect(await afterTop(page), `${where}, as the line shows`).toBe(before);
                // Past the later status's wait and past the reference's longest, where the copy is
                // taller than every line.
                for (const time of [10_001, 20_001]) {
                    await at(page, time);
                    expect(await afterTop(page), `${where}, at ${String(time)}ms`).toBe(before);
                }
                await drawPart(page, terms(model));
                expect(await afterTop(page), `${where}, once the part comes`).toBe(before);
                expect(await sideways(page), where).toBe(0);
            }
        });

const MODES = ['horizontal-tb', 'vertical-rl', 'vertical-lr', 'sideways-rl'] as const;

/** What each line's box says of it: whether it overlaps the room and is hit at its center. */
const sight = (page: Page) =>
    page.evaluate(() => {
        const room = document.querySelector('#room')?.getBoundingClientRect();
        const section = document.querySelector('section');
        if (!room || !section) throw new Error('expected the room in its section');
        const root = document.documentElement;
        const lines = [...document.querySelectorAll('#room .dk-loading')].map((line) => {
            const drawn = line.getBoundingClientRect();
            const overlaps =
                drawn.right > room.left + 1 &&
                drawn.left < room.right - 1 &&
                drawn.bottom > room.top + 1 &&
                drawn.top < room.bottom - 1;
            const hit = document.elementFromPoint(
                drawn.left + drawn.width / 2,
                drawn.top + drawn.height / 2
            );
            return drawn.height > 0 && overlaps && hit !== null && line.contains(hit);
        });
        return {
            lines,
            scrolls: [
                root.scrollWidth - root.clientWidth,
                root.scrollHeight - root.clientHeight,
                section.scrollWidth - section.clientWidth,
                section.scrollHeight - section.clientHeight,
            ],
        };
    });

for (const standIn of ['a loading line', 'three statuses at their waits'] as const)
    for (const mode of MODES)
        for (const dir of ['ltr', 'rtl'] as const)
            test(`keeps only the latest line in sight, inside the room, under ${standIn}, ${mode} ${dir}`, async ({
                page,
                browserName,
            }) => {
                const three = standIn !== 'a loading line';
                await draw(
                    page,
                    `<section dir="${dir}" style="writing-mode: ${mode}"${three ? '' : ' aria-busy="true"'}>` +
                        `<div class="dk-room" id="room">${copyOf(terms())}${three ? THREE : LINE}</div></section>`,
                    { width: 320, css: SPACED }
                );
                await doubled(page, browserName);
                expect(
                    await page
                        .locator('section')
                        .evaluate((section) => getComputedStyle(section).writingMode),
                    'the writing mode the section draws'
                ).toBe(mode);
                for (const [time, shown] of [
                    [0, -1],
                    [401, 0],
                    [5001, 1],
                    [20_001, 2],
                ] as const) {
                    await at(page, time);
                    const read = await sight(page);
                    const wanted = three ? [0, 1, 2].map((line) => line === shown) : [shown >= 0];
                    expect(read.lines, `at ${String(time)}ms, each line in sight`).toEqual(wanted);
                    expect(read.scrolls, `at ${String(time)}ms, what scrolls`).toEqual([
                        0, 0, 0, 0,
                    ]);
                }
            });

for (const mode of MODES)
    test(`moves nothing after the room as a loading line shows and the part comes, in each writing mode, ${mode}`, async ({
        page,
    }) => {
        await draw(
            page,
            `<section aria-busy="true" style="writing-mode: ${mode}">` +
                `<div class="dk-room" id="room">${copyOf(terms())}${LINE}</div></section>` +
                '<button type="button" class="dk-button" id="after">Restart</button>',
            { width: 320, css: SPACED }
        );
        const after = () =>
            page.locator('#after').evaluate((button) => {
                const drawn = button.getBoundingClientRect();
                return [Math.round(drawn.left), Math.round(drawn.top)];
            });
        await at(page, 0);
        const before = await after();
        await at(page, 401);
        expect(await shownLine(page), 'the line in sight').toBeGreaterThan(0);
        expect(await after(), 'as the line shows').toEqual(before);
        await drawPart(page, terms());
        expect(await after(), 'once the part comes').toEqual(before);
    });

/** A later status long enough to reach past the room were it laid out while it waits. */
const LONG_LATER = TWO.replace(
    'try again.',
    'try again. A first visit sets the store up in this browser, which can take a minute, and ' +
        'a slow connection can take longer still, so the page keeps trying while it waits.'
);

/** The holders that scroll, each around the room given. */
const SCROLLERS = {
    'a positioned box that scrolls': (room: string) =>
        `<div id="box" style="position: relative; overflow: auto; block-size: 15rem">` +
        `<p>The device this page controls.</p>${room}</div>`,
    'an open popover': (room: string) => `<div id="box" popover>${room}</div>`,
} as const;

for (const [holder, around] of Object.entries(SCROLLERS))
    test(`keeps a waiting status from taking room in ${holder}`, async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'one engine holds the case');
        await textSize(page, 2);
        await draw(
            page,
            around(
                `<div class="dk-room" id="room">${copyOf(terms(LONG_VALUE))}${LONG_LATER}</div>`
            ),
            { width: 320, css: SPACED }
        );
        await page.evaluate(() => {
            const box = document.querySelector<HTMLElement>('[popover]');
            box?.showPopover();
        });
        const scrollHeight = () =>
            page.locator('#box').evaluate((box) => Math.round(box.scrollHeight));
        /** The block size of the room, of its copy and of its later status, as drawn. */
        const sizes = () =>
            page.evaluate(() =>
                ['#room', '#room .dk-room-copy', '#room .later'].map((wanted) => {
                    const found = document.querySelector(wanted);
                    if (!found) throw new Error(`expected ${wanted}`);
                    return Math.round(found.getBoundingClientRect().height);
                })
            );
        await at(page, 0);
        const waiting = await scrollHeight();
        const [room = 0, , later = 0] = await sizes();
        expect(later, 'the later status, taller than the room while it waits').toBeGreaterThan(
            room
        );
        await at(page, 401);
        expect(await shownLine(page), 'the line in sight').toBeGreaterThan(0);
        expect(await scrollHeight(), 'as the first line shows').toBe(waiting);
        // Once the later status shows, the room is as tall as the taller of its copy and that line.
        for (const time of [10_001, 20_001]) {
            await at(page, time);
            const [shown = 0, copy = 0, line = 0] = await sizes();
            expect(shown, `at ${String(time)}ms, the room`).toBe(Math.max(copy, line));
            expect(await scrollHeight(), `at ${String(time)}ms`).toBe(waiting + shown - room);
        }
        await drawPart(page, terms(LONG_VALUE));
        expect(await scrollHeight(), 'once the part comes').toBe(waiting);
    });

/** A line wider than the copy, so a holder sized by what it holds would follow it. */
const WIDE_LINE = '<p class="dk-loading">Loading the device, which can take a minute.</p>';

/** The copy, kept narrow, so the line and the statuses are wider than it. */
const NARROW = '<dl class="dk-terms"><div><dt>Host</dt><dd>kvm</dd></div></dl>';

const HOLDERS = {
    'a table cell': (room: string) => `<table><tbody><tr><td>${room}</td></tr></tbody></table>`,
    'an inline block': (room: string) => `<div style="display: inline-block">${room}</div>`,
    'a flex item': (room: string) => `<div style="display: flex"><div>${room}</div></div>`,
    'a popover': (room: string) => `<div popover>${room}</div>`,
    'a min-content box': (room: string) => `<div style="inline-size: min-content">${room}</div>`,
    'a block of 320 pixels': (room: string) => `<div style="inline-size: 320px">${room}</div>`,
} as const;

for (const [holder, around] of Object.entries(HOLDERS))
    test(`keeps the copy's width in ${holder} while the room waits and once the part comes`, async ({
        page,
    }) => {
        const widths: number[] = [];
        for (const [stage, inner] of [
            ['a line', `${copyOf(NARROW)}${WIDE_LINE}`],
            ['two statuses', `${copyOf(NARROW)}${TWO}`],
        ] as const) {
            await draw(page, around(`<div class="dk-room" id="room">${inner}</div>`));
            await page.evaluate(() =>
                document.querySelector<HTMLElement>('[popover]')?.showPopover()
            );
            const [line, copy] = await page.evaluate(() => {
                const width = (element: Element | null) => {
                    const probe = element?.cloneNode(true);
                    if (!(probe instanceof HTMLElement))
                        throw new Error('expected a line and a copy');
                    probe.style.cssText =
                        'position: absolute; inline-size: max-content; display: block';
                    document.body.append(probe);
                    const measured = probe.getBoundingClientRect().width;
                    probe.remove();
                    return measured;
                };
                return [
                    Math.max(...[...document.querySelectorAll('#room .dk-loading')].map(width)),
                    width(document.querySelector('#room dl')),
                ];
            });
            expect(line, `${stage}, the line wider than the copy`).toBeGreaterThan(copy);
            for (const time of [0, 401]) {
                await at(page, time);
                widths.push(
                    await page
                        .locator('#room')
                        .evaluate((room) => room.getBoundingClientRect().width)
                );
            }
        }
        await drawPart(page, NARROW);
        widths.push(
            await page.locator('#room').evaluate((room) => room.getBoundingClientRect().width)
        );
        expect(new Set(widths).size, `the room's widths: ${widths.join(', ')}`).toBe(1);
        if (holder === 'a block of 320 pixels') expect(widths[0]).toBe(320);
    });

test('wraps a word longer than the column in the copy and in the part', async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'the text size is set through Chromium');
    await textSize(page, 2);
    for (const standIn of Object.keys(STAND_INS) as StandIn[]) {
        const words = `<p>${LONG_WORD}</p>`;
        await draw(page, part(standIn, words), {
            width: 320,
            css: 'body { overflow-wrap: break-word; }',
        });
        await at(page, 0);
        const before = await afterTop(page);
        await at(page, 401);
        expect(await sideways(page), `${standIn}, waiting`).toBe(0);
        expect(await afterTop(page), `${standIn}, as the line shows`).toBe(before);
        await drawPart(page, words);
        expect(await sideways(page), `${standIn}, drawn`).toBe(0);
        expect(await cutOff(page, '#room, #room p'), `${standIn}, drawn`).toEqual([]);
        expect(await afterTop(page), `${standIn}, once the part comes`).toBe(before);
    }
});

test('lets the part reach past the room once it is drawn', async ({ page }) => {
    for (const standIn of Object.keys(STAND_INS) as StandIn[]) {
        await draw(page, part(standIn, terms()));
        await drawPart(
            page,
            `<div style="position: relative">${terms()}<a id="past" href="#device" ` +
                'style="position: absolute; inset-block-start: 100%; inset-inline-start: 0">Details</a></div>'
        );
        const [past, hit] = await page.evaluate(() => {
            const room = document.querySelector('#room')?.getBoundingClientRect();
            const link = document.querySelector('#past');
            const drawn = link?.getBoundingClientRect();
            if (!room || !link || !drawn) throw new Error('expected the room and the link');
            const found = document.elementFromPoint(
                drawn.left + drawn.width / 2,
                drawn.top + drawn.height / 2
            );
            return [drawn.top >= room.bottom, found !== null && link.contains(found)];
        });
        expect(past, `${standIn}, the link past the room`).toBe(true);
        expect(hit, `${standIn}, the link reached`).toBe(true);
    }
});

/** A paragraph and a list, the part of several pieces, loose or in one box. */
const PIECES = `<p>The device this page controls.</p>${terms()}`;

for (const [how, pieces] of [
    ['loose', PIECES],
    ['in one box', `<div>${PIECES}</div>`],
] as const)
    for (const standIn of Object.keys(STAND_INS) as StandIn[])
        test(`draws a part of several pieces ${how} whole in the room under ${standIn}`, async ({
            page,
            browserName,
        }) => {
            await draw(page, part(standIn, pieces), { width: 320, css: SPACED });
            await doubled(page, browserName);
            await at(page, 0);
            const before = await afterTop(page);
            await at(page, 401);
            expect(await shownLine(page), 'the line in sight').toBeGreaterThan(0);
            expect(await afterTop(page), 'as the line shows').toBe(before);
            await drawPart(page, pieces);
            expect(await afterTop(page), 'once the part comes').toBe(before);
            const seen = await page.evaluate(() => {
                const room = document.querySelector('#room')?.getBoundingClientRect();
                if (!room) throw new Error('expected the room');
                return [...document.querySelectorAll('#room p, #room dl')].map((piece) => {
                    const drawn = piece.getBoundingClientRect();
                    const inside =
                        drawn.left >= room.left - 1 &&
                        drawn.right <= room.right + 1 &&
                        drawn.top >= room.top - 1 &&
                        drawn.bottom <= room.bottom + 1;
                    const hit = document.elementFromPoint(drawn.left + 4, drawn.top + 4);
                    return inside && hit !== null && piece.contains(hit);
                });
            });
            expect(seen, 'each piece in sight inside the room').toEqual([true, true]);
        });

for (const standIn of Object.keys(STAND_INS) as StandIn[])
    test(`spaces a part of several pieces in the room as its section spaces them, under ${standIn}`, async ({
        page,
    }) => {
        const pieces = `<p>The device this page controls.</p>${terms()}`;
        const gaps = () =>
            page.evaluate(() => {
                const [heading, words, list] = ['h2', 'p', 'dl'].map((tag) => {
                    const found = document.querySelector(`section ${tag}`);
                    if (!found) throw new Error(`expected a ${tag}`);
                    return found.getBoundingClientRect();
                });
                if (!heading || !words || !list) throw new Error('expected three pieces');
                return [words.top - heading.bottom, list.top - words.bottom].map(Math.round);
            });
        await writePage(page, {
            title: 'Device',
            body: `<main class="dk-page"><h1>Devices</h1><section aria-labelledby="device"><h2 id="device">Device</h2>${pieces}</section></main>`,
        });
        const outside = await gaps();
        await draw(page, part(standIn, pieces));
        await at(page, 0);
        await drawPart(page, pieces);
        expect(await gaps(), 'the gaps in the room, against the same pieces outside it').toEqual(
            outside
        );
    });

/*
 * A room marked dk-room-keep-copy keeps its copy once the part comes. The page swaps the stand-ins
 * for the part, one element, and leaves the copy where it is, so the room stays as tall as the
 * taller of the two, nothing after it moves for a part no taller than its copy, and a taller part
 * moves what is after it by its extra height and no more. The room no longer clips, its least and
 * full widths are each the larger of copy and part, and the copy stays out of the tree, the tab
 * order and the way of a press.
 */

/** A room that keeps its copy, holding the copy and what stands in for the part. */
const keptRoom = (copy: string, standIn: string) =>
    `<div class="dk-room dk-room-keep-copy" id="room">${copyOf(copy)}${standIn}</div>`;

/** The part drawn in place of the stand-ins, in one change, with the copy left where it is. */
const swapIn = (page: Page, drawn: string) =>
    page.evaluate((html) => {
        const room = document.querySelector('#room');
        if (!room) throw new Error('expected the room');
        for (const standIn of room.querySelectorAll(':scope > :is(.dk-loading, .dk-waiting)'))
            standIn.remove();
        room.insertAdjacentHTML('beforeend', html);
        for (const busy of document.querySelectorAll('[aria-busy]'))
            busy.removeAttribute('aria-busy');
    }, drawn);

/** A callout above a list of the rows given, the part of several pieces in one wrapper. */
const callout = (rows: number) =>
    '<div class="dk-stack" id="part"><div class="dk-callout dk-callout-danger">' +
    '<div class="dk-callout-body"><p class="dk-callout-title">The switch failed</p></div></div>' +
    `<ul class="dk-rows" role="list">${'<li class="dk-row">Raspberry Pi 4</li>'.repeat(rows)}</ul></div>`;

/** The block size of each element given, as drawn. */
const heights = (page: Page, ...selectors: string[]) =>
    page.evaluate(
        (wanted) =>
            wanted.map((selector) => {
                const found = document.querySelector(selector);
                if (!found) throw new Error(`expected ${selector}`);
                return found.getBoundingClientRect().height;
            }),
        selectors
    );

for (const [standIn, inRoom] of [
    ['a loading line', LINE],
    ['two waiting statuses', TWO],
] as const)
    for (const width of [320, 1280])
        for (const scale of [1, 2])
            test(`keeps a kept room as tall as the taller of copy and part once a part comes after ${standIn}, ${String(width)} pixels at ${String(scale)}x`, async ({
                page,
                browserName,
            }) => {
                for (const [how, copyRows, partRows] of [
                    ['no taller than its copy', 4, 2],
                    ['taller than its copy', 1, 5],
                ] as const) {
                    await draw(
                        page,
                        `<section aria-labelledby="device"${inRoom === LINE ? ' aria-busy="true"' : ''}>` +
                            '<h2 id="device">Device</h2>' +
                            `${keptRoom(callout(copyRows), inRoom)}</section>` +
                            '<button type="button" class="dk-button" id="after">Restart</button>',
                        { width }
                    );
                    if (scale === 2) await doubled(page, browserName);
                    await at(page, 401);
                    const before = await afterTop(page);
                    const [waiting = 0] = await heights(page, '#room');
                    await swapIn(page, callout(partRows).replace('id="part"', 'id="drawn"'));
                    const [room = 0, copy = 0, drawn = 0] = await heights(
                        page,
                        '#room',
                        '#room .dk-room-copy',
                        '#drawn'
                    );
                    expect(copy, `${how}, the copy as tall as the room was`).toBeCloseTo(
                        waiting,
                        0
                    );
                    expect(room, `${how}, the room`).toBeCloseTo(Math.max(copy, drawn), 0);
                    expect(
                        (await afterTop(page)) - before,
                        `${how}, how far the control after the room moved`
                    ).toBeCloseTo(Math.max(0, drawn - waiting), 0);
                    expect(
                        await page
                            .locator('#room')
                            .evaluate((kept) => [
                                getComputedStyle(kept).overflowX,
                                getComputedStyle(kept).overflowY,
                            ]),
                        `${how}, what the room clips`
                    ).toEqual(['visible', 'visible']);
                    expect(await sideways(page), how).toBe(0);
                }
            });

for (const [kind, drawn] of [
    ['a list of terms', '<dl id="drawn"><dt>Model</dt><dd>V4 Mini</dd></dl>'],
    ['a paragraph', '<p id="drawn">Connected to the local network.</p>'],
] as const)
    test(`starts a part that is ${kind} at its copy's top in a kept room, its margins taken`, async ({
        page,
    }) => {
        await draw(page, keptRoom(terms(), LINE));
        await swapIn(page, drawn);
        const [room, copy, part] = await page.evaluate(() =>
            ['#room', '#room .dk-room-copy', '#drawn'].map((wanted) => {
                const found = document.querySelector(wanted);
                if (!found) throw new Error(`expected ${wanted}`);
                const { top, height } = found.getBoundingClientRect();
                return { top, height };
            })
        );
        if (!room || !copy || !part) throw new Error('expected the room, its copy and its part');
        expect(part.top, "the part's top, against the copy's").toBeCloseTo(copy.top, 0);
        expect(room.height, 'the room').toBeCloseTo(Math.max(copy.height, part.height), 0);
    });

test('stacks a message and its button in a kept room whose copy the page has taken away', async ({
    page,
}) => {
    await draw(page, keptRoom(terms(), LINE));
    await page.evaluate(() => {
        const room = document.querySelector('#room');
        if (!room) throw new Error('expected the room');
        room.innerHTML =
            '<p id="message">The device could not be reached.</p>' +
            '<button type="button" class="dk-button" id="retry">Try again</button>';
    });
    const [message, retry] = await page.evaluate(() =>
        ['#message', '#retry'].map((wanted) => {
            const found = document.querySelector(wanted);
            if (!found) throw new Error(`expected ${wanted}`);
            return found.getBoundingClientRect();
        })
    );
    if (!message || !retry) throw new Error('expected the message and its button');
    expect(retry.top, "the button's top, against the message's foot").toBeGreaterThanOrEqual(
        message.bottom - 0.5
    );
});

test('keeps a serial the page holds on one line in a kept copy from widening the page at 320 pixels', async ({
    page,
}) => {
    // The body breaks a long word to fit, so the serial is held on one line, as a page writes one.
    const serial = `<p>Serial <span style="white-space: nowrap">${LONG_WORD}</span></p>`;
    await draw(page, keptRoom(serial, LINE), { width: 320 });
    await swapIn(page, '<span>kvm</span>');
    expect(await sideways(page)).toBe(0);
});

test('draws a kept room still waiting as a room with no mark draws it', async ({ page }) => {
    const drawn = (room: string) =>
        page.evaluate((wanted) => {
            const found = document.querySelector(wanted);
            if (!found) throw new Error('expected the room');
            const kept = getComputedStyle(found);
            return {
                display: kept.display,
                overflow: [kept.overflowX, kept.overflowY],
                position: kept.position,
                flow: kept.gridAutoFlow,
                height: Math.round(found.getBoundingClientRect().height),
            };
        }, room);
    for (const [standIn, inRoom] of [
        ['a loading line', LINE],
        ['two waiting statuses', TWO],
    ] as const) {
        await draw(
            page,
            `<div class="dk-room" id="plain">${copyOf(terms())}${inRoom}</div>` +
                keptRoom(terms(), inRoom)
        );
        await at(page, 401);
        const plain = await drawn('#plain');
        expect(plain.overflow, `${standIn}, what a room with no mark clips`).toEqual([
            'clip',
            'clip',
        ]);
        expect(await drawn('#room'), standIn).toEqual(plain);
        expect(await shownLine(page), `${standIn}, the line in sight`).toBeGreaterThan(0);
    }
});

/** The parts a holder sized by what it holds is measured with, inline text and a flex box. */
const SIZED_PARTS = {
    'inline text': (words: string) => `<span>${words}</span>`,
    'a flex box': (words: string) =>
        `<div style="display: flex; gap: 0.25rem"><span>${words}</span><span>each</span></div>`,
} as const;

for (const [kind, written] of Object.entries(SIZED_PARTS))
    test(`keeps a table cell holding a kept room as wide as the wider of copy and part, a part of ${kind}`, async ({
        page,
    }) => {
        const cell = (room: string) =>
            `<table><tbody><tr><td id="cell">${room}</td><td>Next</td></tr></tbody></table>`;
        const cellWidth = () =>
            page.locator('#cell').evaluate((found) => found.getBoundingClientRect().width);
        for (const [copy, words] of [
            ['$1,234.56 a month, billed yearly', '$9.99'],
            ['$1', '$9.99 a month, billed yearly'],
        ] as const) {
            await draw(page, cell(`<div class="dk-room" id="room">${copyOf(copy)}${LINE}</div>`));
            const ofCopy = await cellWidth();
            await draw(page, cell(`<div class="dk-room">${written(words)}</div>`));
            const ofPart = await cellWidth();
            await draw(page, cell(keptRoom(copy, LINE)));
            await swapIn(page, written(words));
            expect(await cellWidth(), `${copy} as the copy, ${words} as the part`).toBeCloseTo(
                Math.max(ofCopy, ofPart),
                0
            );
        }
    });

/** The squeezed holders at 320 pixels, each beside words that would take the whole line. */
const SQUEEZED = {
    'a table cell': (room: string) =>
        `<table><tbody><tr><td>${room}</td><td>${terms(LONG_VALUE)}</td></tr></tbody></table>`,
    'a flex item': (room: string) =>
        `<div style="display: flex; gap: 0.5rem"><div>${room}</div>` +
        `<p style="flex: 1 0 15rem">${LONG_VALUE}</p></div>`,
} as const;

for (const [holder, around] of Object.entries(SQUEEZED))
    test(`keeps the part's word on one line in a kept room in ${holder} squeezed at 320 pixels`, async ({
        page,
    }) => {
        const part = '<span id="drawn">kvmbackup.example.net</span>';
        await draw(page, around(`<div class="dk-room">${part}</div>`), { width: 320 });
        const plain = await brokenWords(page, '#drawn');
        const plainWidth = await page
            .locator('#drawn')
            .evaluate((drawn) => drawn.getBoundingClientRect().width);
        expect(plain, 'in a room with no mark').toEqual([]);
        await draw(page, around(keptRoom('<span>kvm</span>', LINE)), { width: 320 });
        await swapIn(page, part);
        expect(await brokenWords(page, '#drawn'), 'in a kept room').toEqual(plain);
        expect(
            await page.locator('#drawn').evaluate((drawn) => drawn.getBoundingClientRect().width),
            "the part's width, against a room with no mark"
        ).toBeCloseTo(plainWidth, 0);
    });

test('scrolls a wide table inside a kept room at 320 pixels, with no sideways scroll on the page', async ({
    page,
}) => {
    const cells = '<td>Raspberry Pi 4</td>'.repeat(6);
    await draw(page, keptRoom(terms(), LINE), { width: 320 });
    await swapIn(
        page,
        '<div class="dk-stack"><p>The ports this device switches.</p>' +
            '<div class="dk-table-scroll" id="scroll" role="region" aria-label="Ports" tabindex="0">' +
            '<table class="dk-table" aria-label="Ports" style="inline-size: 900px">' +
            `<tbody><tr>${cells}</tr></tbody></table></div></div>`
    );
    const [room, scroll, overflows] = await page.evaluate(() => {
        const found = document.querySelector('#scroll');
        const kept = document.querySelector('#room');
        if (!found || !kept) throw new Error('expected the room and its table');
        return [
            kept.getBoundingClientRect().width,
            found.getBoundingClientRect().width,
            found.scrollWidth - found.clientWidth,
        ];
    });
    expect(scroll, 'the scroller, as wide as the room').toBeCloseTo(room, 0);
    expect(overflows, 'how far the table scrolls inside the room').toBeGreaterThan(0);
    expect(await sideways(page)).toBe(0);
});

test('shows every piece of a part of several pieces in one wrapper, in flow from the top of a kept room', async ({
    page,
    browserName,
}) => {
    await draw(page, keptRoom(callout(4), LINE), { width: 320, css: SPACED });
    await doubled(page, browserName);
    await swapIn(page, callout(1).replace('id="part"', 'id="drawn"'));
    const read = await page.evaluate(() => {
        const room = document.querySelector('#room')?.getBoundingClientRect();
        const drawn = document.querySelector('#drawn')?.getBoundingClientRect();
        if (!room || !drawn) throw new Error('expected the room and its part');
        const pieces = [...document.querySelectorAll('#drawn > *')].map((piece) => {
            const box = piece.getBoundingClientRect();
            const hit = document.elementFromPoint(box.left + 4, box.top + 4);
            return {
                box,
                seen:
                    box.height > 0 &&
                    box.left >= room.left - 1 &&
                    box.right <= room.right + 1 &&
                    box.top >= room.top - 1 &&
                    box.bottom <= room.bottom + 1 &&
                    hit !== null &&
                    piece.contains(hit),
            };
        });
        const [first, second] = pieces;
        if (!first || !second) throw new Error('expected two pieces');
        return {
            top: drawn.top - room.top,
            seen: pieces.map(({ seen }) => seen),
            inFlow: second.box.top >= first.box.bottom,
        };
    });
    expect(read.top, "from the room's top").toBeCloseTo(0, 0);
    expect(read.seen, 'each piece in sight inside the room').toEqual([true, true]);
    expect(read.inFlow, 'the list under the callout').toBe(true);
});

test("draws the whole ring of a control at the edge of a kept room's part", async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'the ring rests on clipping alone, drawn alike');
    await draw(page, keptRoom(callout(2), LINE));
    await swapIn(
        page,
        '<div class="dk-stack"><button type="button" class="dk-button" id="edge">Restart</button>' +
            '<p>The device this page controls.</p></div>'
    );
    const edge = page.locator('#edge');
    await ringByKeyboard(edge, browserName);
    const cut = await edge.evaluate((button) => {
        const kept = getComputedStyle(button);
        const past = parseFloat(kept.outlineOffset) + parseFloat(kept.outlineWidth);
        const drawn = button.getBoundingClientRect();
        const ring = {
            left: drawn.left - past,
            right: drawn.right + past,
            top: drawn.top - past,
            bottom: drawn.bottom + past,
        };
        const clipping: string[] = [];
        for (let holder = button.parentElement; holder; holder = holder.parentElement) {
            const style = getComputedStyle(holder);
            if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
            const room = holder.getBoundingClientRect();
            if (
                ring.left < room.left - 0.5 ||
                ring.right > room.right + 0.5 ||
                ring.top < room.top - 0.5 ||
                ring.bottom > room.bottom + 0.5
            )
                clipping.push(holder.id || holder.className || holder.localName);
        }
        return { style: kept.outlineStyle, past, clipping };
    });
    expect(cut.style, 'the ring drawn').not.toBe('none');
    expect(cut.past, 'how far the ring reaches past the control').toBeGreaterThan(0);
    expect(cut.clipping, 'what clips the ring').toEqual([]);
});

test('keeps the copy out of the tree, the tab order and the way of a press once the part comes', async ({
    page,
    browserName,
}) => {
    const piece = (name: string, id: string) =>
        `<div class="dk-stack"${id === 'drawn' ? ' id="drawn"' : ''}><p>${name} words</p>` +
        `<button type="button" class="dk-button"${id === 'drawn' ? ' id="press"' : ''}>${name}</button></div>`;
    await draw(
        page,
        '<button type="button" class="dk-button" id="before">Back</button>' +
            keptRoom(piece('Copied', 'copy'), LINE) +
            '<button type="button" class="dk-button" id="after">Restart</button>'
    );
    await swapIn(page, piece('Drawn', 'drawn'));
    await page.evaluate(() => {
        for (const button of document.querySelectorAll('#room button'))
            button.addEventListener('click', () => {
                document.body.dataset['pressed'] = button.textContent;
            });
    });
    expect(await page.locator('#room').ariaSnapshot(), 'the room as read').toBe(
        await page.locator('#drawn').ariaSnapshot()
    );
    expect(
        await page
            .locator('#room .dk-room-copy')
            .evaluate((copy) => copy instanceof HTMLElement && copy.inert),
        'the copy inert'
    ).toBe(true);
    await page.locator('#before').focus();
    const stops: string[] = [];
    for (let step = 0; step < 2; step += 1) {
        await page.keyboard.press(tabKey(browserName));
        stops.push(await page.evaluate(() => document.activeElement?.textContent ?? ''));
    }
    expect(stops, 'the stops after the button before the room').toEqual(['Drawn', 'Restart']);
    const press = await box(page.locator('#press'), "the part's button");
    await page.mouse.click(press.x + press.width / 2, press.y + press.height / 2);
    expect(
        await page.evaluate(() => document.body.dataset['pressed']),
        "what a press at the part's button reaches"
    ).toBe('Drawn');
});
