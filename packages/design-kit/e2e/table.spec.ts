import { expect, type Frame, type Locator, type Page, test } from '@playwright/test';

import {
    box,
    capture,
    drawCase,
    forceColors,
    ringByKeyboard,
    servePage,
    softly,
    tabKey,
} from './page.js';
import { doubled } from './text-size.js';

/*
 * What the keyboard reaches in a table's frame, in Chromium and in WebKit: a link cut by the
 * frame's end edge, or hidden under a pinned column wider than the room the frame keeps for it,
 * brought fully into view once the table is attached, in a table that reads right to left too, a
 * link cut by no more than a target's width brought into view by the frame's own room without any
 * script, the frame attached once and let go again, and a table in a frame of the page's own origin
 * the page attaches. Hidden words widen no page, in a frame, a code block or a section that reads
 * the other way from the page, and scroll no frame of the page's own down. A row and an empty state
 * in a table's outer cells stay inside the frame, ring and all, in every container that pads and
 * whichever way the cell, the list or the row reads, while a row in an inner cell keeps its words on
 * the column's line. A theme switch there stays inside the frame as well, each choice's ring and
 * all, and keeps its name on the column's line where a row keeps its words. A focused tile there
 * shows its whole ring inside the frame, and stands in from the column's line by that ring in a
 * first cell while keeping its edge on the line in an inner cell. The frame keeps its room for a
 * pinned column, and brings a link out from under it, on the side the table's dir pins it, a table
 * that reads the other way from its frame included, and a frame with no column pinned brings a
 * link cut at either edge into view.
 */

/** Each frame attached through itself and again through its table, which attaches it once. */
const ATTACH = `import { attachTable } from './controls.js';
const frame = document.querySelector('.dk-table-scroll');
attachTable(frame);
window.detach = attachTable(frame.querySelector('table'));
window.attachTable = attachTable;
window.ready = true;`;

const ROUNDS = 12;

/** A row of rounds, each a link that edits it, kept on one line, after the player's name. */
const table = (
    player: string,
    wide: boolean,
    first = '',
    turned = ''
): string => `<p class="dk-table-title" id="scores">Scores</p>
<div class="dk-table-scroll" role="region" aria-labelledby="scores" tabindex="0">
<table${turned ? ` dir="${turned}"` : ''} class="dk-table dk-table-pinned" aria-labelledby="scores">
<thead><tr>${first}<th scope="col">Player</th>${Array.from(
    { length: ROUNDS },
    (_, round) => `<th scope="col">Round ${String(round + 1)}</th>`
).join('')}</tr></thead>
<tbody><tr>${first}<th scope="row">${player}</th>${Array.from(
    { length: ROUNDS },
    (_, round) =>
        `<td><a href="#r${String(round)}" id="r${String(round)}">Edit&nbsp;round&nbsp;${String(round + 1)}${wide && round === 4 ? '&nbsp;and&nbsp;every&nbsp;score&nbsp;each&nbsp;player&nbsp;made&nbsp;in&nbsp;it' : ''}</a></td>`
).join('')}</tr></tbody></table></div>`;

const open = async (
    page: Page,
    {
        attach = true,
        dir = 'ltr',
        player = 'Ana',
        wide = false,
        css = '',
        theme = 'light',
        first = '',
        turned = '',
    }: {
        readonly attach?: boolean;
        readonly dir?: 'ltr' | 'rtl';
        readonly player?: string;
        readonly wide?: boolean;
        readonly css?: string;
        readonly theme?: 'light' | 'dark';
        readonly first?: string;
        readonly turned?: '' | 'ltr' | 'rtl';
    } = {}
): Promise<void> => {
    await page.setViewportSize({ width: 320, height: 700 });
    await servePage(page, {
        title: 'Scores',
        body: `<main><h1>Scores</h1>${table(player, wide, first, turned)}</main>`,
        script: attach ? ATTACH : undefined,
        theme,
        dir,
        css,
    });
    if (attach) await page.waitForFunction(() => 'ready' in window);
};

/** The page, or a frame of its own origin a table is drawn in. */
type Scope = Page | Frame;

const frame = (page: Scope): Locator => page.getByRole('region', { name: 'Scores' });
const link = (page: Scope, round: number): Locator => page.locator(`#r${String(round)}`);

/** Where the frame's room runs, clear of the pinned column, across the page. */
const room = async (page: Scope): Promise<{ from: number; to: number }> => {
    const drawn = await box(frame(page), 'the frame');
    const pinned = await box(page.getByRole('rowheader'), 'the pinned cell');
    const width = await frame(page).evaluate((element) => element.clientWidth);
    return pinned.x > drawn.x + width / 2
        ? { from: drawn.x, to: pinned.x }
        : { from: pinned.x + pinned.width, to: drawn.x + width };
};

/** Scrolls the frame so the link shows only so much of itself, past the room's end or start. */
const cut = (page: Scope, round: number, shown: number, at: 'end' | 'start'): Promise<void> =>
    page.evaluate(
        ([id, showing, side]) => {
            const scroller = document.querySelector<HTMLElement>('.dk-table-scroll');
            const pinned = document.querySelector('tbody th:not([hidden])');
            const reached = document.getElementById(id);
            if (!scroller || !pinned || !reached) return;
            const drawn = reached.getBoundingClientRect();
            // The side the table reads from, where its pinned column stands.
            const rtl = scroller.querySelector('table')?.matches(':dir(rtl)') ?? false;
            const end = rtl
                ? scroller.getBoundingClientRect().left
                : scroller.getBoundingClientRect().left + scroller.clientWidth;
            const start = rtl
                ? pinned.getBoundingClientRect().left
                : pinned.getBoundingClientRect().right;
            const by =
                side === 'end'
                    ? rtl
                        ? drawn.right - (end + Number(showing))
                        : drawn.left - (end - Number(showing))
                    : rtl
                      ? drawn.left - (start - Number(showing))
                      : drawn.right - (start + Number(showing));
            scroller.scrollLeft += by;
        },
        [`r${String(round)}`, String(shown), at] as const
    );

/** Whether the link stands whole in the frame's room, clear of the pinned column. */
const whole = async (page: Scope, round: number): Promise<boolean> => {
    const { from, to } = await room(page);
    const drawn = await box(link(page, round), 'the link');
    return drawn.x >= from - 0.5 && drawn.x + drawn.width <= to + 0.5;
};

test('brings a link the frame cuts off fully into view when the keyboard reaches it', async ({
    page,
    browserName,
}) => {
    await open(page);
    // Up to a target's width showing, the frame's own room brings it in, and past that the script.
    for (const shown of [4, 8, 24, 60]) {
        await cut(page, 4, shown, 'end');
        expect(await whole(page, 4), `${String(shown)}px showing, before`).toBe(false);
        await link(page, 3).focus();
        await page.keyboard.press(tabKey(browserName));
        await expect(link(page, 4)).toBeFocused();
        expect(await whole(page, 4), `${String(shown)}px showing`).toBe(true);
    }
});

test('brings a link out from under a pinned column wider than the room kept for it', async ({
    page,
    browserName,
}) => {
    // A name that makes the column wider than the room the frame keeps for it.
    await open(page, {
        player: 'Annabelle-Ruth',
        css: '.dk-table-scroll { --dk-table-pinned-size: 3rem; }',
    });
    for (const shown of [4, 12, 60]) {
        await cut(page, 5, shown, 'start');
        expect(await whole(page, 5), `${String(shown)}px showing, before`).toBe(false);
        await link(page, 6).focus();
        await page.keyboard.press(`Shift+${tabKey(browserName)}`);
        await expect(link(page, 5)).toBeFocused();
        expect(await whole(page, 5), `${String(shown)}px showing`).toBe(true);
    }
});

test('brings a link out from under the pinned column that follows a cell hidden first in its row', async ({
    page,
    browserName,
}) => {
    await open(page, {
        player: 'Annabelle-Ruth',
        css: '.dk-table-scroll { --dk-table-pinned-size: 3rem; }',
        first: '<td hidden>Seat</td>',
    });
    for (const shown of [4, 12, 60]) {
        await cut(page, 5, shown, 'start');
        expect(await whole(page, 5), `${String(shown)}px showing, before`).toBe(false);
        await link(page, 6).focus();
        await page.keyboard.press(`Shift+${tabKey(browserName)}`);
        await expect(link(page, 5)).toBeFocused();
        expect(await whole(page, 5), `${String(shown)}px showing`).toBe(true);
    }
});

test('brings a link out from under a pinned column in a table inside a frame the page attached', async ({
    page,
    browserName,
}) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await servePage(page, {
        title: 'Scores',
        body: '<main><h1>Scores</h1><iframe title="Scores" srcdoc="<!doctype html><title>Frame</title>" style="display: block; width: 100%; height: 400px; border: 0"></iframe></main>',
        script: `import { attachTable } from './controls.js';
const holder = document.querySelector('iframe');
if (holder.contentDocument?.title !== 'Frame')
    await new Promise((loaded) => holder.addEventListener('load', loaded, { once: true }));
const inner = holder.contentDocument;
inner.documentElement.lang = 'en';
inner.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="/kit.css">');
await new Promise((loaded) => inner.querySelector('link').addEventListener('load', loaded, { once: true }));
inner.body.innerHTML = ${JSON.stringify(
            table('Annabelle-Ruth', false)
        )} + '<style>.dk-table-scroll { --dk-table-pinned-size: 3rem; }</style>';
attachTable(inner.querySelector('.dk-table-scroll'));
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    const holder = await page.locator('iframe').elementHandle();
    const scope = await holder.contentFrame();
    if (!scope) throw new Error('expected the frame');
    for (const shown of [4, 12, 60]) {
        await cut(scope, 5, shown, 'start');
        expect(await whole(scope, 5), `${String(shown)}px showing, before`).toBe(false);
        await link(scope, 6).focus();
        await page.keyboard.press(`Shift+${tabKey(browserName)}`);
        await expect(link(scope, 5)).toBeFocused();
        expect(await whole(scope, 5), `${String(shown)}px showing`).toBe(true);
    }
});

test('brings a link into view the same way in a table that reads right to left', async ({
    page,
    browserName,
}) => {
    await open(page, { dir: 'rtl' });
    await cut(page, 4, 60, 'end');
    expect(await whole(page, 4)).toBe(false);
    await link(page, 3).focus();
    await page.keyboard.press(tabKey(browserName));
    await expect(link(page, 4)).toBeFocused();
    expect(await whole(page, 4)).toBe(true);
});

test('brings a link cut by no more than a target into view without script', async ({
    page,
    browserName,
}) => {
    await open(page, { attach: false });
    await cut(page, 4, 8, 'end');
    await link(page, 3).focus();
    await page.keyboard.press(tabKey(browserName));
    await expect(link(page, 4)).toBeFocused();
    // WebKit scrolls a focused control into view in a task after the focus, not with it, so the
    // frame is read again until that scroll lands, where one read could come before it.
    await expect.poll(() => whole(page, 4)).toBe(true);
});

test('lets the frame go, leaving a link under the pinned column to the browser', async ({
    page,
    browserName,
}) => {
    test.skip(
        browserName !== 'chromium',
        'Safari brings in a link with this little showing on its own'
    );
    await open(page, {
        player: 'Annabelle-Ruth',
        css: '.dk-table-scroll { --dk-table-pinned-size: 3rem; }',
    });
    await page.evaluate(() => {
        (window as unknown as { detach: () => void }).detach();
    });
    await cut(page, 5, 12, 'start');
    await link(page, 6).focus();
    await page.keyboard.press('Shift+Tab');
    await expect(link(page, 5)).toBeFocused();
    expect(await whole(page, 5)).toBe(false);
});

/** Whether the link's first words show: the point just inside its start is the link's own. */
const startShows = (page: Page, round: number): Promise<boolean> =>
    link(page, round).evaluate((reached) => {
        const drawn = reached.getBoundingClientRect();
        const rtl = getComputedStyle(reached).direction === 'rtl';
        const x = rtl ? drawn.right - 2 : drawn.left + 2;
        return document.elementFromPoint(x, drawn.top + drawn.height / 2)?.closest('a') === reached;
    });

test('shows the first words of a link wider than the room, either way a table reads', async ({
    page,
    browserName,
}) => {
    for (const dir of ['ltr', 'rtl'] as const) {
        await open(page, { dir, wide: true });
        await cut(page, 4, 8, 'end');
        await link(page, 3).focus();
        await page.keyboard.press(tabKey(browserName));
        await expect(link(page, 4)).toBeFocused();
        const { from, to } = await room(page);
        expect((await box(link(page, 4), 'the link')).width, dir).toBeGreaterThan(to - from);
        expect(await startShows(page, 4), dir).toBe(true);
    }
});

test('leaves a link a pointer presses to the browser, and the press lands', async ({ page }) => {
    await open(page);
    await cut(page, 4, 8, 'end');
    const drawn = await box(link(page, 4), 'the link');
    await page.mouse.click(drawn.x + 4, drawn.y + drawn.height / 2);
    await expect(page).toHaveURL(/#r4$/);
});

test('refuses an element that is in no frame, rather than attach nothing', async ({ page }) => {
    await open(page);
    const refused = await page.evaluate(() => {
        try {
            (window as unknown as { attachTable: (element: Element) => void }).attachTable(
                document.querySelector('h1') ?? document.body
            );
            return '';
        } catch (error) {
            return String(error);
        }
    });
    expect(refused).toContain('a table needs its frame');
});

test('moves the frame once a step, where the browser would leave it, under a narrow pinned column', async ({
    page,
    browserName,
}) => {
    // A short name leaves the pinned column narrower than the room the frame keeps for it.
    await open(page);
    await cut(page, 5, 12, 'start');
    await link(page, 6).focus();
    // Where the frame stands once focus has landed and the table has had its say, and then once
    // the browser has drawn it.
    await page.evaluate(() => {
        const scroller = document.querySelector('.dk-table-scroll');
        const steps: number[] = [];
        (window as unknown as { steps: number[] }).steps = steps;
        window.addEventListener('focusin', () => {
            steps.push(scroller?.scrollLeft ?? 0);
            requestAnimationFrame(() =>
                requestAnimationFrame(() => steps.push(scroller?.scrollLeft ?? 0))
            );
        });
    });
    await page.keyboard.press(`Shift+${tabKey(browserName)}`);
    await expect(link(page, 5)).toBeFocused();
    await expect
        .poll(() => page.evaluate(() => (window as unknown as { steps: number[] }).steps.length))
        .toBe(2);
    const [landed, drawn] = await page.evaluate(
        () => (window as unknown as { steps: number[] }).steps
    );
    // Chromium scrolls before focus lands, so only a second move after it counts.
    expect(drawn).toBe(landed);
    expect(await whole(page, 5)).toBe(true);
});

test('brings a link out from under a pinned column, and in from the end, in a table that reads the other way from its frame', async ({
    page,
    browserName,
}) => {
    for (const [dir, turned] of [
        ['ltr', 'rtl'],
        ['rtl', 'ltr'],
    ] as const) {
        const kind = `a table read ${turned} in a frame read ${dir}`;
        // A pinned column wider than the room the frame keeps for it, and one narrower.
        for (const player of ['Annabelle-Ruth', 'Ana']) {
            await open(page, {
                dir,
                turned,
                player,
                css: `.dk-table-scroll { --dk-table-pinned-size: ${player === 'Ana' ? '8rem' : '3rem'}; }`,
            });
            for (const shown of [4, 12, 60]) {
                const what = `${String(shown)}px showing beside ${player}, ${kind}`;
                await cut(page, 5, shown, 'start');
                expect(await whole(page, 5), `${what}, before`).toBe(false);
                await link(page, 6).focus();
                await page.keyboard.press(`Shift+${tabKey(browserName)}`);
                await expect(link(page, 5)).toBeFocused();
                expect(await whole(page, 5), what).toBe(true);
            }
            await cut(page, 4, 60, 'end');
            expect(await whole(page, 4), `60px showing at the end, ${kind}, before`).toBe(false);
            await link(page, 3).focus();
            await page.keyboard.press(tabKey(browserName));
            await expect(link(page, 4)).toBeFocused();
            expect(await whole(page, 4), `60px showing at the end, ${kind}`).toBe(true);
        }
    }
});

test('brings a link out from under a pinned cell or row that reads the other way from its table', async ({
    page,
    browserName,
}) => {
    for (const dir of ['ltr', 'rtl'] as const)
        for (const turn of ['tbody th', 'tbody tr']) {
            await open(page, {
                dir,
                player: 'Annabelle-Ruth',
                css: '.dk-table-scroll { --dk-table-pinned-size: 3rem; }',
            });
            await page.locator(turn).evaluate(
                (held, other) => {
                    held.setAttribute('dir', other);
                },
                dir === 'ltr' ? 'rtl' : 'ltr'
            );
            const what = `the ${turn === 'tbody th' ? 'cell' : 'row'} turned, in a table read ${dir}`;
            await cut(page, 5, 12, 'start');
            expect(await whole(page, 5), `${what}, before`).toBe(false);
            await link(page, 6).focus();
            await page.keyboard.press(`Shift+${tabKey(browserName)}`);
            await expect(link(page, 5)).toBeFocused();
            expect(await whole(page, 5), what).toBe(true);
        }
});

test("keeps the frame's room for a pinned column at the table's start and a target's room at its end, by the table's dir, so the browser brings a link into view clear of the column without script", async ({
    page,
    browserName,
}) => {
    for (const [dir, turned] of [
        ['ltr', ''],
        ['rtl', ''],
        ['ltr', 'rtl'],
        ['rtl', 'ltr'],
    ] as const) {
        const kind = turned
            ? `a table read ${turned} in a frame read ${dir}`
            : `a table read ${dir}`;
        // A room as wide as the column, which a link narrower than it hides under whole.
        await open(page, {
            attach: false,
            dir,
            turned,
            player: 'Annabelle-Ruth',
            css: '.dk-table-scroll { --dk-table-pinned-size: 9rem; }',
        });
        await cut(page, 5, -2, 'start');
        expect(await whole(page, 5), `hidden under the column, ${kind}, before`).toBe(false);
        await link(page, 6).focus();
        await page.keyboard.press(`Shift+${tabKey(browserName)}`);
        await expect(link(page, 5)).toBeFocused();
        // WebKit scrolls a focused control into view in a task after the focus, as above.
        await expect
            .poll(() => whole(page, 5), { message: `under the column, ${kind}` })
            .toBe(true);
        // And a target's room at the table's end, the way the keyboard goes.
        await cut(page, 4, 8, 'end');
        await link(page, 3).focus();
        await page.keyboard.press(tabKey(browserName));
        await expect(link(page, 4)).toBeFocused();
        await expect
            .poll(() => whole(page, 4), { message: `8px showing at the end, ${kind}` })
            .toBe(true);
    }
});

test("keeps no room for a pinned column under 17.5rem wide, and a target's room at the frame's end, whichever way the table reads", async ({
    page,
}) => {
    for (const [dir, turned] of [
        ['ltr', ''],
        ['rtl', ''],
        ['ltr', 'rtl'],
        ['rtl', 'ltr'],
    ] as const) {
        await open(page, { attach: false, dir, turned });
        await page.setViewportSize({ width: 272, height: 700 });
        const kept = await frame(page).evaluate((element) => {
            const read = getComputedStyle(element);
            return { left: read.scrollPaddingLeft, right: read.scrollPaddingRight };
        });
        const end = dir === 'ltr' ? 'right' : 'left';
        expect(kept, turned ? `a table read ${turned} in a frame read ${dir}` : dir).toEqual({
            left: end === 'left' ? '44px' : 'auto',
            right: end === 'right' ? '44px' : 'auto',
        });
    }
});

/** Scrolls the frame so the link shows only so much of itself at the frame's start or end edge. */
const atEdge = (page: Page, round: number, shown: number, at: 'end' | 'start'): Promise<void> =>
    page.evaluate(
        ([id, showing, side]) => {
            const scroller = document.querySelector<HTMLElement>('.dk-table-scroll');
            const reached = document.getElementById(id);
            if (!scroller || !reached) return;
            const left = scroller.getBoundingClientRect().left + scroller.clientLeft;
            const drawn = reached.getBoundingClientRect();
            // The side the cells are drawn from, which is the start.
            const rtl = getComputedStyle(reached).direction === 'rtl';
            scroller.scrollLeft +=
                (side === 'start') === rtl
                    ? drawn.left - (left + scroller.clientWidth - Number(showing))
                    : drawn.right - (left + Number(showing));
        },
        [`r${String(round)}`, String(shown), at] as const
    );

/** Whether the link stands whole inside its frame, where no column is pinned. */
const inFrame = async (page: Page, round: number): Promise<boolean> => {
    const drawn = await box(frame(page), 'the frame');
    const width = await frame(page).evaluate((element) => element.clientWidth);
    const reached = await box(link(page, round), 'the link');
    return reached.x >= drawn.x - 0.5 && reached.x + reached.width <= drawn.x + width + 0.5;
};

test("brings a link cut by the frame's start or end into view in a table with no column pinned, without the class, under 17.5rem wide or turned by CSS direction alone", async ({
    page,
    browserName,
}) => {
    for (const [what, options, width] of [
        ['without the class, read ltr', {}, 320],
        ['without the class, read rtl', { dir: 'rtl' }, 320],
        ['under 17.5rem wide, read ltr', {}, 272],
        ['under 17.5rem wide, read rtl', { dir: 'rtl' }, 272],
        ['turned by CSS direction alone', { css: ':root { direction: rtl; }' }, 320],
    ] as const) {
        await open(page, options);
        await page.setViewportSize({ width, height: 700 });
        if (what.startsWith('without'))
            await page
                .locator('table')
                .evaluate((held) => held.classList.remove('dk-table-pinned'));
        // A link cut by the edge the keyboard reaches it toward, back to the start and on to the
        // end.
        for (const [round, before, key, at] of [
            [1, 2, `Shift+${tabKey(browserName)}`, 'start'],
            [6, 5, tabKey(browserName), 'end'],
        ] as const)
            for (const shown of [12, 60]) {
                const kind = `${String(shown)}px of link ${String(round)} showing at the ${at}, ${what}`;
                await atEdge(page, round, shown, at);
                expect(await inFrame(page, round), `${kind}, before`).toBe(false);
                await link(page, before).focus();
                await page.keyboard.press(key);
                await expect(link(page, round)).toBeFocused();
                await expect.poll(() => inFrame(page, round), { message: kind }).toBe(true);
            }
    }
});

/** The pinned column scrolling with the rest, so the start's shade is in sight. */
const UNPINNED = '.dk-table-pinned :is(th, td):first-child { position: static; }';

/** The colors the browser drew at the points given along one line of pixels across the page. */
const drawnAt = async (
    page: Page,
    line: { readonly x: number; readonly y: number; readonly width: number },
    at: readonly number[]
): Promise<number[][]> => {
    const shot = await capture(page, { clip: { ...line, height: 1 }, scale: 'css' });
    return page.evaluate(
        async ([png, points]) => {
            const image = new Image();
            image.src = `data:image/png;base64,${png}`;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = 1;
            const drawing = canvas.getContext('2d');
            drawing?.drawImage(image, 0, 0);
            return points.map((x) =>
                [...(drawing?.getImageData(x < 0 ? image.width + x : x, 0, 1, 1).data ?? [])].slice(
                    0,
                    3
                )
            );
        },
        [shot.toString('base64'), at] as const
    );
};

/** How far one color strays from another, in the channel that strays most. */
const strays = (one: readonly number[], other: readonly number[]): number =>
    Math.max(...one.map((value, index) => Math.abs(value - (other[index] ?? 0))));

/**
 * How far the frame's color at one edge, 2px in from the side given, strays from its color at its
 * middle on the same line, in the padding above the first row's text, or a code block's first
 * line, where only the ground behind the text shows, read from what the browser drew.
 */
const shadeAt = async (
    page: Page,
    side: 'left' | 'right',
    scroller: Locator = frame(page)
): Promise<number> => {
    const drawn = await box(scroller, 'the frame');
    const rows = scroller.locator('tbody tr');
    const y = (await rows.count()) ? (await box(rows.first(), 'the first row')).y + 2 : drawn.y + 3;
    const [edge = [], middle = []] = await drawnAt(page, { x: drawn.x, y, width: drawn.width }, [
        side === 'left' ? 2 : -3,
        Math.round(drawn.width / 2),
    ]);
    return strays(edge, middle);
};

const scrollTo = (
    page: Page,
    where: 'start' | 'middle' | 'end',
    scroller: Locator = frame(page)
): Promise<void> =>
    scroller.evaluate((element, to) => {
        const room = element.scrollWidth - element.clientWidth;
        const along = to === 'start' ? 0 : to === 'end' ? room : room / 2;
        element.scrollLeft = getComputedStyle(element).direction === 'rtl' ? -along : along;
    }, where);

/** Whether the browser ties an animation to a scroll, and so draws the shade at all. */
const drawsShade = (page: Page): Promise<boolean> =>
    page.evaluate(() => CSS.supports('animation-timeline: scroll()'));

/** A shade that is there, or none at all where the browser cannot draw one. */
const SHADED = 12;
const NONE = 4;

type Shade = 'shaded' | 'none';

/** What an edge shows: a shade, none, or something between, with the figure read. */
const shadeOf = (value: number): string => {
    if (value > SHADED) return 'shaded';
    return value < NONE ? 'none' : `faint, ${String(value)}`;
};

/**
 * Waits until the frame's start edge and end edge, either way it reads, show what is wanted, and
 * fails where they never do. An animation tied to a scroll can take its new place a frame or more
 * after the scroll, in Firefox above all, so the edges are read again until they reach it.
 */
const expectShades = async (
    page: Page,
    want: { readonly start?: Shade; readonly end?: Shade },
    what = 'the edges',
    {
        dir = 'ltr',
        scroller = frame(page),
    }: { readonly dir?: 'ltr' | 'rtl'; readonly scroller?: Locator } = {}
): Promise<void> => {
    const [start, end] =
        dir === 'ltr' ? (['left', 'right'] as const) : (['right', 'left'] as const);
    // Two frames first, so an edge the scroll has yet to reach is not read as already at rest, which
    // would let a wanted none pass on the edge as it was before.
    await page.evaluate(
        () =>
            new Promise((done) => {
                requestAnimationFrame(() => requestAnimationFrame(done));
            })
    );
    await expect
        .poll(
            async () => ({
                ...(want.start && { start: shadeOf(await shadeAt(page, start, scroller)) }),
                ...(want.end && { end: shadeOf(await shadeAt(page, end, scroller)) }),
            }),
            { message: what }
        )
        .toEqual(want);
};

test('shades the edges a frame scrolls toward, and neither end once it is in view', async ({
    page,
}) => {
    for (const theme of ['light', 'dark'] as const) {
        for (const dir of ['ltr', 'rtl'] as const) {
            await open(page, { css: UNPINNED, theme, dir });
            // Where the browser cannot tie an animation to a scroll, no edge is shaded at all.
            const more: Shade = (await drawsShade(page)) ? 'shaded' : 'none';
            const where = `${theme} ${dir}`;
            await expectShades(page, { start: 'none', end: more }, `${where} at the start`, {
                dir,
            });
            await scrollTo(page, 'middle');
            await expectShades(page, { start: more, end: more }, `${where} in the middle`, { dir });
            await scrollTo(page, 'end');
            await expectShades(page, { start: more, end: 'none' }, `${where} at the end`, { dir });
        }
    }
});

test("hides the start's shade under a pinned column, and shades the end beside it", async ({
    page,
}) => {
    await open(page);
    test.skip(!(await drawsShade(page)), 'the browser draws no shade');
    await scrollTo(page, 'middle');
    await expectShades(page, { start: 'none', end: 'shaded' });
});

test("shades a frame on a ground of its own with no band of the page's ground", async ({
    page,
}) => {
    // The pinned cells take the ground the page sets for them, and the shade needs none.
    await open(page, {
        css: `${UNPINNED} main { --dk-table-ground: var(--dk-highlight); background: var(--dk-highlight); }`,
    });
    test.skip(!(await drawsShade(page)), 'the browser draws no shade');
    await expectShades(page, { start: 'none', end: 'shaded' }, 'at the start');
    await scrollTo(page, 'end');
    await expectShades(page, { end: 'none' }, 'at the end');
});

test('shades the frame for a visitor who asks for less motion too', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, { css: UNPINNED });
    test.skip(!(await drawsShade(page)), 'the browser draws no shade');
    await scrollTo(page, 'middle');
    await expectShades(page, { start: 'shaded', end: 'shaded' });
});

test('shades no edge of a frame whose table fits, nor any in forced colors', async ({ page }) => {
    await open(page, {
        css: `${UNPINNED} .dk-table :is(th, td):nth-child(n + 3) { display: none; }`,
    });
    await expectShades(page, { start: 'none', end: 'none' }, 'a table that fits');
    await forceColors(page);
    await open(page, { css: UNPINNED });
    for (const where of ['start', 'middle'] as const) {
        await scrollTo(page, where);
        await expectShades(
            page,
            { start: 'none', end: 'none' },
            `in forced colors at the ${where}`
        );
    }
});

/** A record table of a word and four figures of up to three digits, as an app's records draw it. */
const RECORDS = `<p class="dk-table-title" id="records">Records</p>
<div class="dk-table-scroll" role="region" aria-labelledby="records" tabindex="0">
<table class="dk-table" aria-labelledby="records">
<thead><tr><th scope="col">Game</th><th scope="col" class="dk-table-number">Played</th><th scope="col" class="dk-table-number">Won</th><th scope="col" class="dk-table-number">Best</th><th scope="col" class="dk-table-number">Average</th></tr></thead>
<tbody>
<tr><th scope="row">Flip 7</th><td class="dk-table-number">2</td><td class="dk-table-number">1</td><td class="dk-table-number">229</td><td class="dk-table-number">116</td></tr>
<tr><th scope="row">Skyjo</th><td class="dk-table-number">32</td><td class="dk-table-number">14</td><td class="dk-table-number">108</td><td class="dk-table-number">32</td></tr>
</tbody></table></div>`;

for (const [where, body] of [
    ['a content page', `<main class="dk-page"><h1>Records</h1>${RECORDS}</main>`],
    [
        "an app's frame",
        `<div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">Records</h1></header><main class="dk-app-body">${RECORDS}</main></div>`,
    ],
] as const)
    test(`fits a five column table of a word and four short figures on a 320px phone, in ${where}`, async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await servePage(page, { title: 'Records', body });
        const region = page.getByRole('region', { name: 'Records' });
        const widths = await region.evaluate((element) => ({
            scroll: element.scrollWidth,
            client: element.clientWidth,
        }));
        expect(widths.scroll, 'the table is no wider than its frame').toBeLessThanOrEqual(
            widths.client
        );
    });
/**
 * A table of a word and two figure columns, each under a head of two words, its heads in a head
 * of the table's own or in the first row of its body.
 */
const totals = (headed: boolean): string => {
    const heads =
        '<tr><th scope="col">Player</th><th scope="col" class="dk-table-number">Rounds played</th><th scope="col" class="dk-table-number">Highest score</th></tr>';
    const rows = `<tr><th scope="row">Annabelle</th><td class="dk-table-number">12</td><td class="dk-table-number">229</td></tr>
<tr><th scope="row">Bartholomew</th><td class="dk-table-number">9</td><td class="dk-table-number">1,204</td></tr>`;
    return `<p class="dk-table-title" id="totals">Totals</p>
<div class="dk-table-scroll" role="region" aria-labelledby="totals" tabindex="0">
<table class="dk-table" aria-labelledby="totals">
${headed ? `<thead>${heads}</thead><tbody>` : `<tbody>${heads}`}${rows}</tbody></table></div>`;
};

test('wraps the heads of figure columns, so a word and two figures fit 288px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    for (const headed of [true, false]) {
        const where = headed ? 'heads in the head' : 'heads in the body';
        await servePage(page, {
            title: 'Totals',
            body: `<main><h1>Totals</h1>${totals(headed)}</main>`,
            css: 'main { width: 288px; }',
        });
        const region = page.getByRole('region', { name: 'Totals' });
        const widths = await region.evaluate((element) => ({
            scroll: element.scrollWidth,
            client: element.clientWidth,
        }));
        expect(widths.client, `the frame, ${where}`).toBe(288);
        expect(widths.scroll, `the table is no wider than its frame, ${where}`).toBeLessThanOrEqual(
            widths.client
        );
    }
});

/** A code block whose one line runs past a phone's width. */
const CODE = `<p class="dk-code-title" id="install">Install</p>
<pre class="dk-code" role="region" aria-labelledby="install" tabindex="0" translate="no"><code>npm install @jasonsdevspace/design-kit --save-exact --workspace packages/site</code></pre>`;

/** How wide the page scrolls, against how wide it shows. */
const pageWidths = (page: Page): Promise<{ scroll: number; client: number }> =>
    page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
    }));

const HIDDEN = '<span class="dk-visually-hidden">Hidden words</span>';

test('keeps hidden words inside a frame or a code block, so the page never scrolls sideways', async ({
    page,
}) => {
    for (const dir of ['ltr', 'rtl'] as const) {
        await open(page, { attach: false, dir });
        await page
            .locator('tbody td')
            .last()
            .evaluate((cell, words) => {
                cell.insertAdjacentHTML('beforeend', words);
            }, HIDDEN);
        const table = await pageWidths(page);
        expect(table.scroll, `the page with a table, ${dir}`).toBeLessThanOrEqual(table.client);
        await page.setViewportSize({ width: 320, height: 700 });
        await servePage(page, {
            title: 'Install',
            body: `<main class="dk-page"><h1>Install</h1>${CODE.replace('</code>', `${HIDDEN}</code>`)}</main>`,
            dir,
        });
        const code = await pageWidths(page);
        expect(code.scroll, `the page with a code block, ${dir}`).toBeLessThanOrEqual(code.client);
    }
});

/**
 * A list of rows, each with the kit's hidden pause after its title and after its words, and a live
 * callout that waits for its words, marked empty and not.
 */
const ROWS =
    `<ul class="dk-rows" role="list" aria-label="Games">${['Flip 7', 'Skyjo', 'Wizard']
        .map(
            (name) =>
                `<li><a class="dk-row" href="#${name}"><span class="dk-row-text"><span class="dk-row-title">${name}</span>` +
                `<span class="dk-visually-hidden">,</span> <span class="dk-row-detail">Four players</span></span>` +
                `<span class="dk-visually-hidden">,</span> <span class="dk-row-figure">212 <span class="dk-visually-hidden">points</span></span></a></li>`
        )
        .join('')}</ul>` +
    '<div class="dk-callout" data-empty><div class="dk-callout-body" role="status"></div></div>' +
    '<div class="dk-callout"><div class="dk-callout-body" role="status"></div></div>';

/** How far the page scrolls sideways and down. */
const pageScroll = (page: Page): Promise<{ sideways: number; down: number }> =>
    page.evaluate(() => {
        const root = document.documentElement;
        return {
            sideways: root.scrollWidth - root.clientWidth,
            down: root.scrollHeight - root.clientHeight,
        };
    });

test('keeps hidden words from scrolling the page, either way the page and its section read', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    for (const dir of ['ltr', 'rtl'] as const) {
        for (const section of ['ltr', 'rtl'] as const)
            for (const on of ['section', 'main'] as const) {
                await servePage(page, {
                    title: 'History',
                    dir,
                    body:
                        on === 'main'
                            ? `<main class="dk-page" dir="${section}"><h1>History</h1>${ROWS}</main>`
                            : `<main class="dk-page"><h1>History</h1><section dir="${section}">${ROWS}</section></main>`,
                });
                expect
                    .soft(
                        await pageScroll(page),
                        `a ${dir} page with ${section} rows, dir on its ${on}`
                    )
                    .toEqual({ sideways: 0, down: 0 });
            }
    }
});

/** A table of one row, in a frame that reads the way given, its caption and cells the other way. */
const mixedTable = (dir: 'ltr' | 'rtl', other: 'ltr' | 'rtl', pinned: boolean): string =>
    `<div class="dk-table-scroll" dir="${dir}" role="region" aria-label="Scores" tabindex="0">` +
    `<table class="dk-table${pinned ? ' dk-table-pinned' : ''}"><caption dir="${other}">Scores${HIDDEN}</caption>` +
    `<tbody><tr><th scope="row" dir="${other}">Ana${HIDDEN}</th><td dir="${other}">12${HIDDEN}</td></tr></tbody></table></div>`;

test("keeps hidden words in a frame's caption or cells written the other way from scrolling the frame or the page", async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    for (const dir of ['ltr', 'rtl'] as const)
        for (const pinned of [false, true])
            // The kit's frame holds no position of its own, so a page may give it one.
            for (const css of ['', '.dk-table-scroll { position: relative; }']) {
                const other = dir === 'ltr' ? 'rtl' : 'ltr';
                await servePage(page, {
                    title: 'Scores',
                    dir,
                    css,
                    body: `<main class="dk-page"><h1>Scores</h1>${mixedTable(dir, other, pinned)}</main>`,
                });
                const where = `a ${dir} frame${pinned ? ' with a pinned column' : ''}${css ? ' the page positions' : ''}, its words ${other}`;
                expect
                    .soft(
                        await frame(page).evaluate(
                            (element) => element.scrollWidth - element.clientWidth
                        ),
                        `${where}, the frame`
                    )
                    .toBe(0);
                expect.soft((await pageScroll(page)).sideways, `${where}, the page`).toBe(0);
            }
});

test("keeps hidden words last in a page's own scrolling frame from scrolling it down", async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    for (const dir of ['ltr', 'rtl'] as const) {
        await servePage(page, {
            title: 'Players',
            dir,
            css: '.frame { position: relative; overflow: auto; }',
            body:
                '<main class="dk-page"><h1>Players</h1>' +
                `<div class="frame" id="after-block"><p>Ana and Ben</p>${HIDDEN}</div>` +
                '<div class="frame" id="as-block"><p>Ana and Ben</p><p class="dk-visually-hidden">Hidden words</p></div></main>',
        });
        for (const id of ['after-block', 'as-block'])
            expect
                .soft(
                    await page
                        .locator(`#${id}`)
                        .evaluate((frame) => frame.scrollHeight - frame.clientHeight),
                    `hidden words ${id === 'as-block' ? 'as a block' : 'after a block'}, ${dir}`
                )
                .toBe(0);
    }
});

test("leaves a page's own piece placed absolutely in a cell hanging over the page, not the frame", async ({
    page,
}) => {
    await open(page, {
        attach: false,
        css: '.menu { position: absolute; width: 4rem; height: 20rem; }',
    });
    await page
        .locator('tbody td')
        .first()
        .evaluate((cell) => {
            cell.insertAdjacentHTML('beforeend', '<div class="menu"></div>');
        });
    const heights = await frame(page).evaluate((element) => ({
        scroll: element.scrollHeight,
        client: element.clientHeight,
    }));
    expect(heights.scroll, 'the frame scrolls no further down').toBeLessThanOrEqual(heights.client);
});

test('shades a code block that runs a pixel past its frame only once it scrolls', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await servePage(page, {
        title: 'Install',
        body: `<main class="dk-page"><h1>Install</h1>${CODE}</main>`,
        css: '.dk-code code { display: inline-block; overflow: hidden; vertical-align: top; }',
    });
    const block = page.getByRole('region', { name: 'Install' });
    // The line narrowed until the block scrolls by a single pixel.
    const over = await block.evaluate((element) => {
        const line = element.querySelector('code');
        if (!line) return 0;
        for (let step = 0; step < 4; step += 1) {
            const by = element.scrollWidth - element.clientWidth;
            line.style.width = `${String(line.getBoundingClientRect().width - (by - 1))}px`;
        }
        return element.scrollWidth - element.clientWidth;
    });
    expect(over, 'the block scrolls by a pixel').toBe(1);
    const more: Shade = (await drawsShade(page)) ? 'shaded' : 'none';
    await expectShades(page, { start: 'none', end: more }, 'at the start', { scroller: block });
    await scrollTo(page, 'end', block);
    await expectShades(page, { start: more, end: 'none' }, 'at the end', { scroller: block });
});

test('shades the edges a code block scrolls toward, either way it reads, on its own ground', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 700 });
    for (const dir of ['ltr', 'rtl'] as const) {
        await servePage(page, {
            title: 'Install',
            body: `<main class="dk-page"><h1>Install</h1>${CODE}</main>`,
            dir,
        });
        const block = page.getByRole('region', { name: 'Install' });
        // Where the browser cannot tie an animation to a scroll, no edge is shaded at all.
        const more: Shade = (await drawsShade(page)) ? 'shaded' : 'none';
        await expectShades(page, { start: 'none', end: more }, `${dir} at the start`, {
            dir,
            scroller: block,
        });
        await scrollTo(page, 'middle', block);
        await expectShades(page, { start: more, end: more }, `${dir} in the middle`, {
            dir,
            scroller: block,
        });
        await scrollTo(page, 'end', block);
        await expectShades(page, { start: more, end: 'none' }, `${dir} at the end`, {
            dir,
            scroller: block,
        });
        // The block's middle against the page's ground in the gutter beside it.
        const drawn = await box(block, 'the code block');
        const [ground = [], middle = []] = await drawnAt(
            page,
            { x: 0, y: drawn.y + 3, width: 320 },
            [1, Math.round(drawn.x + drawn.width / 2)]
        );
        expect(strays(ground, middle), `the block's own ground, ${dir}`).toBeGreaterThan(NONE);
    }
});

/** A page's own column, padded in its own sheet and marked as padded. */
const COLUMN_CSS = '.results { padding-inline: var(--dk-space-4-held); }';

/** Each container that pads its content, written around what it holds. */
const PADDED = [
    ['an explainer', (held: string) => `<main class="dk-explainer"><h1>Games</h1>${held}</main>`],
    ['a content page', (held: string) => `<main class="dk-page"><h1>Games</h1>${held}</main>`],
    [
        'a band',
        (held: string) => `<main><section class="dk-band"><h1>Games</h1>${held}</section></main>`,
    ],
    ['a panel', (held: string) => `<main><h1>Games</h1><div class="dk-panel">${held}</div></main>`],
    [
        'a callout',
        (held: string) =>
            `<main><h1>Games</h1><div class="dk-callout"><div class="dk-callout-body">${held}</div></div></main>`,
    ],
    [
        "an app's body",
        (held: string) =>
            `<div class="dk-app"><main class="dk-app-body"><h1>Games</h1>${held}</main></div>`,
    ],
    [
        'a modal dialog',
        (held: string) =>
            '<main><h1>Games</h1></main><dialog class="dk-dialog" id="modal" aria-labelledby="modal-title">' +
            `<h2 class="dk-dialog-title" id="modal-title">Games</h2>${held}</dialog>`,
    ],
    [
        'a column marked dk-padded',
        (held: string) => `<main class="results dk-padded"><h1>Games</h1>${held}</main>`,
    ],
] as const;

/**
 * A list of one link row, its title short so a narrow table still fits its frame, with the
 * attributes given on the list and on the row.
 */
const listOf = (title: string, { list = '', row = '' } = {}): string =>
    `<ul class="dk-rows" role="list" aria-label="${title} games"${list}><li><a class="dk-row" href="#${title}"${row}>` +
    `<span class="dk-row-text"><span class="dk-row-title">${title}</span></span>` +
    '<span class="dk-row-sign" aria-hidden="true">›</span></a></li></ul>';

/** An empty state with the words given, and the attributes given on it and on its button. */
const emptyOf = (words = 'None yet.', attributes = '', button = ''): string =>
    `<div class="dk-empty"${attributes}><p>${words}</p><button type="button" class="dk-button"${button}>Add</button></div>`;

const EMPTY = emptyOf();

/**
 * A framed table of three columns with the cells given in its one body row, and the attributes
 * given on the table.
 */
const framed = (cells: string, { pinned = false, table = '' } = {}): string =>
    '<div class="dk-table-scroll" role="region" aria-label="Games" tabindex="0">' +
    `<table class="dk-table${pinned ? ' dk-table-pinned' : ''}"${table}>` +
    '<thead><tr><th scope="col" id="h1">Game</th><th scope="col" id="h2">Won</th><th scope="col" id="h3">Next</th></tr></thead>' +
    `<tbody><tr>${cells}</tr></tbody></table></div>`;

/** Opens the modal dialog where the page holds one, as a page opens it. */
const showModal = (page: Page): Promise<void> =>
    page.evaluate(() => {
        document.querySelector<HTMLDialogElement>('#modal')?.showModal();
    });

/**
 * A twentieth of a pixel, within which a piece meets the frame's edge, since WebKit and Firefox
 * place a box to a sixty-fourth of a pixel where the frame's width is a whole one.
 */
const EDGE = 0.05;

/**
 * How far the frame scrolls past the larger of its own width and its table's, how far a row, an
 * empty state or the one in focus, grown by its ring, reaches past the frame's sides, or past its
 * table's where the table is the wider, as at twice the text size on a phone, and for a row in
 * focus whether its ring is drawn and how far it stands outside the row, which the sheet draws
 * inside it.
 */
const reach = (
    page: Page
): Promise<{
    scrolls: number;
    past: number;
    ring: { drawn: boolean; outside: number } | null;
}> =>
    page.evaluate(() => {
        const frame = document.querySelector<HTMLElement>('.dk-table-scroll');
        const table = frame?.querySelector('table');
        if (!frame || !table) throw new Error('expected a framed table');
        const drawn = table.getBoundingClientRect();
        const left = frame.getBoundingClientRect().left + frame.clientLeft;
        const start = Math.min(left, drawn.left);
        const end = Math.max(left + frame.clientWidth, drawn.right);
        const focused = document.activeElement;
        const past = [...frame.querySelectorAll('.dk-row, .dk-empty, .dk-empty .dk-button')].map(
            (piece) => {
                const edge = piece.getBoundingClientRect();
                const kept = getComputedStyle(piece);
                const ring =
                    piece === focused && kept.outlineStyle !== 'none'
                        ? Math.max(
                              0,
                              Number.parseFloat(kept.outlineWidth) +
                                  Number.parseFloat(kept.outlineOffset)
                          )
                        : 0;
                return Math.max(0, start - (edge.left - ring), edge.right + ring - end);
            }
        );
        const row = focused?.matches('.dk-row') ? getComputedStyle(focused) : null;
        return {
            scrolls: frame.scrollWidth - Math.max(frame.clientWidth, Math.ceil(drawn.width)),
            past: Math.max(0, ...past),
            ring: row && {
                drawn: row.outlineStyle !== 'none',
                outside: Number.parseFloat(row.outlineWidth) + Number.parseFloat(row.outlineOffset),
            },
        };
    });

/**
 * Expects the frame to scroll no further than its table, each piece inside it, and a row in focus
 * to draw its ring inside itself, so the ring is inside the frame as well.
 */
const expectInsideFrame = async (page: Page, what: string): Promise<void> => {
    const { scrolls, past, ring } = await reach(page);
    expect.soft(scrolls, `how far the frame scrolls, ${what}`).toBeLessThanOrEqual(0);
    expect.soft(past, `how far a piece reaches past the frame, ${what}`).toBeLessThan(EDGE);
    if (ring) {
        expect.soft(ring.drawn, `a row's ring drawn, ${what}`).toBe(true);
        expect
            .soft(ring.outside, `how far a row's ring stands outside it, ${what}`)
            .toBeLessThanOrEqual(0);
    }
};

for (const [where, hold] of PADDED)
    // Kept in WebKit for the ring reached by the keyboard, which Safari's focus scroll brings into
    // the frame its own way. The containment failed the same way in every engine.
    test(
        `keeps a row and an empty state in a table's outer cells inside its frame, ring and all, in ${where}`,
        { tag: '@no-firefox' },
        async ({ page, browserName }) => {
            for (const dir of ['ltr', 'rtl'] as const)
                for (const [width, twice] of [
                    [390, false],
                    [320, true],
                ] as const)
                    for (const rowFirst of [true, false]) {
                        const [first, last] = rowFirst
                            ? [listOf('Skyjo'), EMPTY]
                            : [EMPTY, listOf('Skyjo')];
                        await page.setViewportSize({ width, height: 700 });
                        await servePage(page, {
                            title: 'Games',
                            dir,
                            css: COLUMN_CSS,
                            body: hold(framed(`<td>${first}</td><td>4</td><td>${last}</td>`)),
                        });
                        await showModal(page);
                        if (twice) await doubled(page, browserName);
                        const what = `${dir} at ${String(width)}${twice ? ' and twice the text' : ''}, the ${rowFirst ? 'row' : 'empty state'} first`;
                        for (const piece of [
                            page.locator('.dk-row'),
                            page.locator('.dk-empty .dk-button'),
                        ]) {
                            await ringByKeyboard(piece, browserName);
                            await expectInsideFrame(page, what);
                        }
                    }
        }
    );

/** A theme switch as the reference writes it, shown, its first choice chosen. */
const THEME_SWITCH =
    '<div class="dk-theme-switch"><span class="dk-theme-switch-name" id="theme-name">Theme</span>' +
    '<button type="button" class="dk-theme-switch-button" id="theme-button" aria-labelledby="theme-name theme-button" aria-expanded="false" aria-controls="theme-choices">System</button>' +
    '<div class="dk-theme-switch-choices" id="theme-choices" role="radiogroup" aria-labelledby="theme-name">' +
    ['System', 'Light', 'Dark']
        .map(
            (name, index) =>
                `<label class="dk-theme-switch-choice"><input type="radio" name="theme" value="${name.toLowerCase()}"${index === 0 ? ' checked' : ''}><span>${name}</span></label>`
        )
        .join('') +
    '</div></div>';

/** The theme switch written for the place given, its ids and its choices' name its own. */
const switchIn = (place: number): string =>
    THEME_SWITCH.replace(/\btheme-(name|button|choices)\b/g, `theme-$1-${String(place)}`).replace(
        'name="theme"',
        `name="theme-${String(place)}"`
    );

/** Where the words of each element given start along the line, in from the page's start side. */
const wordsStart = (page: Page, selectors: readonly string[]): Promise<number[]> =>
    page.evaluate((wanted) => {
        const rtl = getComputedStyle(document.documentElement).direction === 'rtl';
        return wanted.map((selector) => {
            const found = document.querySelector(selector);
            if (!found) throw new Error(`expected ${selector}`);
            const range = document.createRange();
            range.selectNodeContents(found);
            const drawn = range.getBoundingClientRect();
            return rtl ? -drawn.right : drawn.left;
        });
    }, selectors);

test("starts a row's words and a theme switch's name on its column's header line in a framed inner and last cell and every cell of a frameless table, and in by the ring's room in a framed first cell", async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    const pieces = [
        [
            "a row's words",
            `<td>${listOf('Flip')}</td><td>${listOf('Skyjo')}</td><td>${listOf('Wizard')}</td>`,
            [
                'a[href="#Flip"] .dk-row-title',
                'a[href="#Skyjo"] .dk-row-title',
                'a[href="#Wizard"] .dk-row-title',
            ],
        ],
        [
            "a theme switch's name",
            [1, 2, 3].map((place) => `<td>${switchIn(place)}</td>`).join(''),
            [1, 2, 3].map((place) => `td:nth-child(${String(place)}) .dk-theme-switch-name`),
        ],
    ] as const;
    for (const dir of ['ltr', 'rtl'] as const)
        for (const frameless of [false, true])
            for (const [piece, cells, titles] of pieces) {
                const table = framed(cells);
                await servePage(page, {
                    title: 'Games',
                    dir,
                    body: `<main class="dk-page"><h1>Games</h1>${
                        frameless ? table.replace(/^<div[^>]*>/, '').replace(/<\/div>$/, '') : table
                    }</main>`,
                });
                // The ring's room, its width and its offset, as a length the page draws.
                const ring = await page.evaluate(() => {
                    const probe = document.createElement('div');
                    probe.style.width = 'calc(var(--dk-ring-width) + var(--dk-ring-offset))';
                    document.body.append(probe);
                    const found = probe.getBoundingClientRect().width;
                    probe.remove();
                    return found;
                });
                const heads = await wordsStart(page, ['#h1', '#h2', '#h3']);
                const words = await wordsStart(page, titles);
                const kind = frameless ? 'a frameless table' : 'a framed table';
                const expected = frameless ? heads : [(heads[0] ?? 0) + ring, heads[1], heads[2]];
                ['first', 'inner', 'last'].forEach((cell, index) => {
                    expect
                        .soft(words[index], `${piece} in the ${cell} cell of ${kind}, ${dir}`)
                        .toBeCloseTo(expected[index] ?? 0, 0);
                });
            }
});

test('keeps an empty state spanning the table, a row in a pinned first cell and the cell after it, and a row in a header cell first in its row inside the frame', async ({
    page,
    browserName,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    for (const dir of ['ltr', 'rtl'] as const)
        for (const [what, table] of [
            ['an empty state spanning the table', framed(`<td colspan="3">${EMPTY}</td>`)],
            [
                'a row in a pinned first cell and the cell after it',
                framed(`<td>${listOf('Flip')}</td><td>${listOf('Skyjo')}</td><td>4</td>`, {
                    pinned: true,
                }),
            ],
            [
                'a row in a header cell first in its row',
                framed(`<th scope="row">${listOf('Flip')}</th><td>4</td><td>5</td>`),
            ],
        ] as const) {
            await servePage(page, {
                title: 'Games',
                dir,
                body: `<main class="dk-page"><h1>Games</h1>${table}</main>`,
            });
            const pieces = page.locator('.dk-row, .dk-empty .dk-button');
            for (let index = 0; index < (await pieces.count()); index += 1) {
                await ringByKeyboard(pieces.nth(index), browserName);
                await expectInsideFrame(page, `${what}, ${dir}`);
            }
        }
});

test("starts a row's words on the line of a modal dialog and of a callout written in a table's inner cell, either way the page reads", async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    for (const dir of ['ltr', 'rtl'] as const)
        for (const [what, held, line] of [
            [
                'a modal dialog',
                '<dialog class="dk-dialog" id="modal" aria-labelledby="modal-title"><h2 class="dk-dialog-title" id="modal-title">Games</h2>LIST</dialog>',
                '#modal',
            ],
            [
                'a callout',
                '<div class="dk-callout"><div class="dk-callout-body" id="body">LIST</div></div>',
                '#body',
            ],
        ] as const) {
            await servePage(page, {
                title: 'Games',
                dir,
                body: `<main class="dk-page"><h1>Games</h1>${framed(
                    `<td>4</td><td>${held.replace('LIST', listOf('Skyjo'))}</td><td>5</td>`
                )}</main>`,
            });
            await showModal(page);
            // Each measured in from the side the line starts on, the right where the page reads
            // right to left.
            const [title, start] = await page.evaluate((holder) => {
                const found = document.querySelector('.dk-row-title');
                const container = document.querySelector(holder);
                if (!found || !container) throw new Error('expected a row in a container');
                const range = document.createRange();
                range.selectNodeContents(found);
                const words = range.getBoundingClientRect();
                const drawn = container.getBoundingClientRect();
                const kept = getComputedStyle(container);
                return kept.direction === 'rtl'
                    ? ([
                          -words.right,
                          -(
                              drawn.right -
                              Number.parseFloat(kept.borderRightWidth) -
                              Number.parseFloat(kept.paddingRight)
                          ),
                      ] as const)
                    : ([
                          words.left,
                          drawn.left +
                              Number.parseFloat(kept.borderLeftWidth) +
                              Number.parseFloat(kept.paddingLeft),
                      ] as const);
            }, line);
            expect.soft(title, `the row's words in ${what}, ${dir}`).toBeCloseTo(start, 0);
        }
});

// Kept in WebKit for the ring reached by the keyboard, which Safari's focus scroll brings into the
// frame its own way. The containment failed the same way in every engine.
test(
    "keeps a row and an empty state in a table's outer cells inside its frame when the cell, the list or the row reads the other way from the table",
    { tag: '@no-firefox' },
    async ({ page, browserName }) => {
        await page.setViewportSize({ width: 390, height: 700 });
        for (const dir of ['ltr', 'rtl'] as const) {
            const other = dir === 'ltr' ? 'rtl' : 'ltr';
            // Words that read the other way from the table, so dir="auto" turns what holds them.
            const words = dir === 'ltr' ? '&#1513;&#1495;&#1502;&#1496;' : 'Skyjo';
            const cases = [other, 'auto'].flatMap((value) => {
                const turned = value === 'auto' ? 'marked auto, by its words' : `marked ${value}`;
                return [
                    [`the cell ${turned}`, ` dir="${value}"`, listOf(words), emptyOf(words)],
                    [
                        `the list ${turned}`,
                        '',
                        listOf(words, { list: ` dir="${value}"` }),
                        emptyOf(words, ` dir="${value}"`),
                    ],
                    [
                        `the row ${turned}`,
                        '',
                        listOf(words, { row: ` dir="${value}"` }),
                        emptyOf(words, '', ` dir="${value}"`),
                    ],
                ] as const;
            });
            for (const [what, cell, row, empty] of cases)
                for (const rowFirst of [true, false]) {
                    const [first, last] = rowFirst ? [row, empty] : [empty, row];
                    await servePage(page, {
                        title: 'Games',
                        dir,
                        body: `<main class="dk-page"><h1>Games</h1>${framed(
                            `<td${cell}>${first}</td><td>4</td><td${cell}>${last}</td>`
                        )}</main>`,
                    });
                    for (const piece of [
                        page.locator('.dk-row'),
                        page.locator('.dk-empty .dk-button'),
                    ]) {
                        await ringByKeyboard(piece, browserName);
                        await expectInsideFrame(
                            page,
                            `${what} in a table read ${dir}, the ${rowFirst ? 'row' : 'empty state'} first`
                        );
                    }
                }
            // A table that reads the other way from the page, with nothing in it turned, takes its
            // sides from the table.
            for (const rowFirst of [true, false]) {
                const [first, last] = rowFirst
                    ? [listOf('Skyjo'), EMPTY]
                    : [EMPTY, listOf('Skyjo')];
                await servePage(page, {
                    title: 'Games',
                    dir,
                    body: `<main class="dk-page"><h1>Games</h1>${framed(
                        `<td>${first}</td><td>4</td><td>${last}</td>`,
                        { table: ` dir="${other}"` }
                    )}</main>`,
                });
                for (const piece of [
                    page.locator('.dk-row'),
                    page.locator('.dk-empty .dk-button'),
                ]) {
                    await ringByKeyboard(piece, browserName);
                    await expectInsideFrame(
                        page,
                        `a table marked ${other} in a page read ${dir}, the ${rowFirst ? 'row' : 'empty state'} first`
                    );
                }
            }
        }
    }
);

/**
 * How far each element the selector finds, grown by its focus ring where one is drawn, reaches past
 * the frame's sides, the most of any, and how far the frame scrolls past its table.
 */
const ringReach = (page: Page, selector: string): Promise<{ scrolls: number; past: number }> =>
    page.evaluate((wanted) => {
        const frame = document.querySelector<HTMLElement>('.dk-table-scroll');
        const table = frame?.querySelector('table');
        if (!frame || !table) throw new Error('expected a framed table');
        const drawn = table.getBoundingClientRect();
        const left = frame.getBoundingClientRect().left + frame.clientLeft;
        const start = Math.min(left, drawn.left);
        const end = Math.max(left + frame.clientWidth, drawn.right);
        const past = [...frame.querySelectorAll(wanted)].map((piece) => {
            const edge = piece.getBoundingClientRect();
            const kept = getComputedStyle(piece);
            const ring =
                kept.outlineStyle === 'none'
                    ? 0
                    : Math.max(
                          0,
                          Number.parseFloat(kept.outlineWidth) +
                              Number.parseFloat(kept.outlineOffset)
                      );
            return Math.max(0, start - (edge.left - ring), edge.right + ring - end);
        });
        return {
            scrolls: frame.scrollWidth - Math.max(frame.clientWidth, Math.ceil(drawn.width)),
            past: Math.max(0, ...past),
        };
    }, selector);

/** Expects the frame to scroll no further than its table, and each piece and its ring inside it. */
const expectRingsInside = async (page: Page, selector: string, what: string): Promise<void> => {
    const { scrolls, past } = await ringReach(page, selector);
    expect.soft(scrolls, `how far the frame scrolls, ${what}`).toBeLessThanOrEqual(0);
    expect
        .soft(past, `how far a piece or its ring reaches past the frame, ${what}`)
        .toBeLessThan(EDGE);
};

/**
 * Opens the one page the cells of a framed table share, empty, at the width given, reading the way
 * given, and at twice the text size where asked, which holds for every cell drawn on it.
 */
const openAt = async (
    page: Page,
    browserName: string,
    { width, twice, dir }: { width: number; twice: boolean; dir: 'ltr' | 'rtl' }
): Promise<void> => {
    await page.setViewportSize({ width, height: 700 });
    await servePage(page, { title: 'Games', dir, css: COLUMN_CSS, body: '<main></main>' });
    if (twice) await doubled(page, browserName);
    // Each case fails within its own wait, so one that hangs leaves time for the cases after it.
    page.setDefaultTimeout(5_000);
    test.setTimeout(60_000);
};

/**
 * Draws a cell's case on the open page, its modal dialog open where it holds one, and hands back
 * the framed table as the page holds it, so a test can tell that each of its cases was drawn.
 */
const drawCell = async (page: Page, dir: 'ltr' | 'rtl', body: string): Promise<string> => {
    await drawCase(page, { body, dir });
    await showModal(page);
    return page.locator('.dk-table-scroll').innerHTML();
};

/**
 * Brings each of the switch's choices into focus by keyboard in turn, since where the choices wrap
 * each starts a line, and expects its ring inside the frame.
 */
const expectEachChoiceRingInside = async (
    page: Page,
    browserName: string,
    what: string
): Promise<void> => {
    for (const value of ['system', 'light', 'dark']) {
        await page.locator(`.dk-theme-switch input[value="${value}"]`).check();
        await ringByKeyboard(page.locator('.dk-theme-switch input:checked'), browserName);
        await expectRingsInside(
            page,
            '.dk-theme-switch-choice > span',
            `${what}, ${value} in focus`
        );
    }
};

for (const [where, hold] of PADDED)
    for (const dir of ['ltr', 'rtl'] as const) {
        const other = dir === 'ltr' ? 'rtl' : 'ltr';
        const cases = [
            ['first', `<td>${THEME_SWITCH}</td><td>4</td><td>5</td>`, false],
            ['last', `<td>4</td><td>5</td><td>${THEME_SWITCH}</td>`, false],
            ['spanning', `<td colspan="3">${THEME_SWITCH}</td>`, false],
            [
                'first, reading the other way',
                `<td>${THEME_SWITCH.replace('class="dk-theme-switch"', `class="dk-theme-switch" dir="${other}"`)}</td><td>4</td><td>5</td>`,
                false,
            ],
            [
                'first, in a cell reading the other way',
                `<td dir="${other}">${THEME_SWITCH}</td><td>4</td><td>5</td>`,
                false,
            ],
            [
                'last, in a cell reading the other way',
                `<td>4</td><td>5</td><td dir="${other}">${THEME_SWITCH}</td>`,
                false,
            ],
            [
                'first, in a table reading the other way from the page',
                `<td>${THEME_SWITCH}</td><td>4</td><td>5</td>`,
                true,
            ],
            [
                'last, in a table reading the other way from the page',
                `<td>4</td><td>5</td><td>${THEME_SWITCH}</td>`,
                true,
            ],
        ] as const;
        for (const [width, twice] of [
            [390, false],
            [320, true],
        ] as const) {
            const place = `${where}, ${dir} at ${String(width)}${twice ? ' and twice the text' : ''}`;
            // Kept in WebKit for each choice's ring reached by the keyboard, which Safari's focus
            // scroll brings into the frame its own way. The containment failed the same way in
            // every engine.
            test(
                `keeps a theme switch in a table's outer cells inside its frame, every choice's ring and all, in ${place}`,
                { tag: '@no-firefox' },
                async ({ page, browserName }) => {
                    await openAt(page, browserName, { width, twice, dir });
                    const drawn = new Set<string>();
                    for (const [at, cells, turned] of cases) {
                        const what = `${place}, the switch in the ${at} cell`;
                        await softly(what, async () => {
                            const table = framed(cells, { table: turned ? ` dir="${other}"` : '' });
                            drawn.add(await drawCell(page, dir, hold(table)));
                            await expectRingsInside(page, '.dk-theme-switch', what);
                            // The switch scrolls sideways itself, so a ring cut at its own edge
                            // would pass the frame's check.
                            expect
                                .soft(
                                    await page
                                        .locator('.dk-theme-switch')
                                        .evaluate((found) => found.scrollWidth - found.clientWidth),
                                    `how far the switch scrolls, ${what}`
                                )
                                .toBeLessThanOrEqual(0);
                            await expectEachChoiceRingInside(page, browserName, what);
                        });
                    }
                    expect(drawn.size, 'the cells drawn, each its own').toBe(cases.length);
                }
            );
        }
    }

/** A list of one tile, its title short so a narrow table still fits its frame. */
const TILES =
    '<ul class="dk-rows dk-rows-tiles" role="list" aria-label="Games"><li><a class="dk-row" href="#flip">' +
    '<span class="dk-row-text"><span class="dk-row-title">Flip</span></span>' +
    '<span class="dk-row-sign" aria-hidden="true">›</span></a></li></ul>';

for (const [where, hold] of [
    ['a bare edge', (held: string) => `<main><h1>Games</h1>${held}</main>`],
    ...PADDED,
] as const)
    for (const dir of ['ltr', 'rtl'] as const) {
        const other = dir === 'ltr' ? 'rtl' : 'ltr';
        const cases = [
            ['first', framed(`<td>${TILES}</td><td>4</td><td>5</td>`)],
            ['last', framed(`<td>4</td><td>5</td><td>${TILES}</td>`)],
            ['spanning', framed(`<td colspan="3">${TILES}</td>`)],
            ['pinned first', framed(`<td>${TILES}</td><td>4</td><td>5</td>`, { pinned: true })],
            [
                'first, reading the other way',
                framed(`<td dir="${other}">${TILES}</td><td>4</td><td>5</td>`),
            ],
            [
                'first, its list reading the other way',
                framed(
                    `<td>${TILES.replace('role="list"', `role="list" dir="${other}"`)}</td><td>4</td><td>5</td>`
                ),
            ],
        ] as const;
        // Kept in WebKit for the ring reached by the keyboard, which Safari's focus scroll brings
        // into the frame its own way. The containment failed the same way in every engine.
        test(
            `draws a focused tile's whole ring inside a table's frame, ${where === 'a bare edge' ? 'at' : 'in'} ${where}, ${dir} at 390`,
            { tag: '@no-firefox' },
            async ({ page, browserName }) => {
                await openAt(page, browserName, { width: 390, twice: false, dir });
                const drawn = new Set<string>();
                for (const [at, table] of cases) {
                    const what = `${where}, ${dir} at 390, the tile in the ${at} cell`;
                    await softly(what, async () => {
                        drawn.add(await drawCell(page, dir, hold(table)));
                        await ringByKeyboard(page.locator('.dk-rows-tiles .dk-row'), browserName);
                        await expectRingsInside(page, '.dk-rows-tiles .dk-row', what);
                    });
                }
                expect(drawn.size, 'the cells drawn, each its own').toBe(cases.length);
            }
        );
    }

test("starts a tile's edge on its column's header line in a framed inner cell, and in by its ring's room in a framed first cell", async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    for (const dir of ['ltr', 'rtl'] as const)
        for (const [at, index, cells] of [
            ['first', 0, `<td>${TILES}</td><td>4</td><td>5</td>`],
            ['inner', 1, `<td>4</td><td>${TILES}</td><td>5</td>`],
        ] as const) {
            await servePage(page, {
                title: 'Games',
                dir,
                body: `<main class="dk-page"><h1>Games</h1>${framed(cells)}</main>`,
            });
            const [edge, head, room] = await page.evaluate((column) => {
                const rtl = document.documentElement.dir === 'rtl';
                const tile = document.querySelector('.dk-rows-tiles .dk-row');
                const header = document.querySelector(`#h${String(column + 1)}`);
                if (!tile || !header) throw new Error('expected a tile and its header');
                const drawn = tile.getBoundingClientRect();
                const range = document.createRange();
                range.selectNodeContents(header);
                const words = range.getBoundingClientRect();
                const probe = document.createElement('div');
                probe.style.width = 'calc(var(--dk-ring-width) + var(--dk-ring-offset))';
                document.body.append(probe);
                const found = probe.getBoundingClientRect().width;
                probe.remove();
                return rtl ? [-drawn.right, -words.right, found] : [drawn.left, words.left, found];
            }, index);
            expect
                .soft(edge, `the tile's edge in the ${at} cell, ${dir}`)
                .toBeCloseTo(at === 'first' ? head + room : head, 0);
        }
});

test("drops a table's outer cell padding on the table's outer side whichever way the cell reads, so its box keeps its header's and a row stays inside it, pinned or not", async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    for (const dir of ['ltr', 'rtl'] as const) {
        const other = dir === 'ltr' ? 'rtl' : 'ltr';
        // Words that read the other way from the table, so dir="auto" turns the cell.
        const words = dir === 'ltr' ? '&#1513;&#1495;&#1502;&#1496;' : 'Skyjo';
        const row = listOf(words);
        for (const [what, cells, { pinned = false, tr = '', tbody = '' }] of [
            [
                'the first cell marked the other way',
                `<td dir="${other}">${row}</td><td>4</td><td>${row}</td>`,
                {},
            ],
            [
                'the last cell marked the other way',
                `<td>${row}</td><td>4</td><td dir="${other}">${row}</td>`,
                {},
            ],
            [
                'the first cell marked auto, by its words',
                `<td dir="auto">${row}</td><td>4</td><td>${row}</td>`,
                {},
            ],
            [
                'a row marked the other way',
                `<td>${row}</td><td>4</td><td>${row}</td>`,
                { tr: other },
            ],
            [
                'a body marked the other way',
                `<td>${row}</td><td>4</td><td>${row}</td>`,
                { tbody: other },
            ],
            [
                'a pinned first cell marked the other way',
                `<td dir="${other}">${row}</td><td>4</td><td>${row}</td>`,
                { pinned: true },
            ],
            [
                'a pinned row marked the other way',
                `<td>${row}</td><td>4</td><td>${row}</td>`,
                { pinned: true, tr: other },
            ],
        ] as const)
            for (const frameless of [false, true]) {
                let table = framed(cells, { pinned }).replace(
                    '<tbody><tr>',
                    `<tbody${tbody ? ` dir="${tbody}"` : ''}><tr${tr ? ` dir="${tr}"` : ''}>`
                );
                if (frameless) table = table.replace(/^<div[^>]*>/, '').replace(/<\/div>$/, '');
                await servePage(page, {
                    title: 'Games',
                    dir,
                    body: `<main class="dk-page"><h1>Games</h1>${table}</main>`,
                });
                const found = await page.evaluate(() => {
                    const inner = (cell: Element): { left: number; right: number } => {
                        const drawn = cell.getBoundingClientRect();
                        const kept = getComputedStyle(cell);
                        return {
                            left:
                                drawn.left +
                                Number.parseFloat(kept.borderLeftWidth) +
                                Number.parseFloat(kept.paddingLeft),
                            right:
                                drawn.right -
                                Number.parseFloat(kept.borderRightWidth) -
                                Number.parseFloat(kept.paddingRight),
                        };
                    };
                    const heads = [...document.querySelectorAll('thead th')];
                    const probe = document.createElement('div');
                    probe.style.width = 'calc(var(--dk-ring-width) + var(--dk-ring-offset))';
                    document.body.append(probe);
                    const room = probe.getBoundingClientRect().width;
                    probe.remove();
                    const cells = [...document.querySelectorAll('tbody td')].map((cell, index) => {
                        const head = heads[index];
                        if (!head) throw new Error('expected a header over each cell');
                        const own = inner(cell);
                        const over = inner(head);
                        const drawn = cell.getBoundingClientRect();
                        const listed = cell.querySelector('.dk-row')?.getBoundingClientRect();
                        return {
                            left: own.left - over.left,
                            right: own.right - over.right,
                            past: listed
                                ? Math.max(drawn.left - listed.left, listed.right - drawn.right)
                                : 0,
                        };
                    });
                    return { room, cells };
                });
                const kind = `${what}, ${frameless ? 'frameless' : 'framed'}, in a table read ${dir}`;
                found.cells.forEach(({ left, right, past }, index) => {
                    const cell = `cell ${String(index + 1)}`;
                    expect
                        .soft(left, `${cell}'s box from its header's left, ${kind}`)
                        .toBeCloseTo(0, 0);
                    expect
                        .soft(right, `${cell}'s box from its header's right, ${kind}`)
                        .toBeCloseTo(0, 0);
                    // A frameless table's outer row reaches into the page's padding by the ring's
                    // room by design, so that room is not a tolerance. A turned cell's row
                    // reaching past its inner side is caught by the box checks above.
                    expect
                        .soft(past, `how far ${cell}'s row reaches past it, ${kind}`)
                        .toBeLessThan(frameless ? found.room + EDGE : EDGE);
                });
            }
    }
});

test("keeps a pinned first cell that reads the other way from its table pinned at the frame's start, its rule on its inner side, as the header beside it", async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    for (const dir of ['ltr', 'rtl'] as const) {
        const other = dir === 'ltr' ? 'rtl' : 'ltr';
        const rounds = Array.from({ length: 10 }, (_, round) => `Round&nbsp;${String(round + 1)}`);
        await servePage(page, {
            title: 'Games',
            dir,
            body:
                '<main class="dk-page"><h1>Games</h1><div class="dk-table-scroll" role="region" aria-label="Games" tabindex="0">' +
                '<table class="dk-table dk-table-pinned"><thead><tr><th scope="col">Player</th>' +
                rounds.map((round) => `<th scope="col">${round}</th>`).join('') +
                `</tr></thead><tbody><tr><th scope="row" dir="${other}">Ana</th>` +
                rounds.map((round) => `<td>${round}</td>`).join('') +
                '</tr></tbody></table></div></main>',
        });
        const found = await page.evaluate(async (rtl) => {
            const frame = document.querySelector<HTMLElement>('.dk-table-scroll');
            if (!frame) throw new Error('expected a frame');
            frame.scrollLeft = rtl ? -150 : 150;
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            const edge = frame.getBoundingClientRect();
            return [
                ['the turned cell', 'tbody th'],
                ['the header beside it', 'thead th'],
            ].map(([which, selector]) => {
                const cell = document.querySelector(selector ?? '');
                if (!cell) throw new Error(`expected ${String(which)}`);
                const drawn = cell.getBoundingClientRect();
                const kept = getComputedStyle(cell);
                const framing = getComputedStyle(frame);
                return {
                    which: String(which),
                    from: rtl
                        ? edge.right - Number.parseFloat(framing.borderRightWidth) - drawn.right
                        : drawn.left - edge.left - Number.parseFloat(framing.borderLeftWidth),
                    rule: Number.parseFloat(rtl ? kept.borderLeftWidth : kept.borderRightWidth),
                    outer: Number.parseFloat(rtl ? kept.borderRightWidth : kept.borderLeftWidth),
                };
            });
        }, dir === 'rtl');
        for (const { which, from, rule, outer } of found) {
            expect
                .soft(from, `how far ${which} stands from the frame's start, ${dir}`)
                .toBeCloseTo(0, 0);
            expect.soft(rule, `${which}'s rule on its inner side, ${dir}`).toBe(1);
            expect.soft(outer, `${which}'s rule on the frame's side, ${dir}`).toBe(0);
        }
    }
});
