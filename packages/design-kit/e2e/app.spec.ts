import { expect, type Locator, type Page, test } from '@playwright/test';

import { sourceSheet } from '../scripts/source-sheets.mjs';
import { expectNoFindings } from './audit.js';
import {
    box,
    colorOf,
    filling,
    forceColors,
    height,
    lengthOf,
    settle,
    shadowOf,
    sideways,
    style,
    tabKey,
    writePage,
} from './page.js';
import { brokenWords, cutOff, footRoom, lineTops, SPACED } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * An app's frame as a browser draws it, in Chromium and in WebKit, since a bar that stays put and a
 * height that follows the browser's own bars are where Safari differs: the bar, the body and the
 * dock in view with only the body scrolling, the bar clear of the top safe area and the last row
 * clear of the bottom one, one top heading, the body's last line scrolled clear of everything below
 * it at a doubled text size with a few lines kept for the body, the page scrolled whole where a
 * doubled text size leaves too little height, nothing out of sight lengthening the page, a toast's
 * place above the dock whatever the dock holds, the frame as tall as the screen at any height and a
 * picture of one as tall as what it holds, clear of no safe area, a column in the middle of a wide
 * screen and the full width of a phone, a long title wrapping, one long word breaking inside the
 * bar on a 320px phone at twice the text size, an action moved to a row of its own before it breaks
 * a word of the title, the keyboard going bar, body, dock, the frame printing whole, a full button
 * filling the body's column with each line of its words centered, a group of sections standing a
 * section's step from the pieces around it as in a page, and no audit findings in either theme.
 */

/** What the phone keeps at each edge, set as a page sets the kit's tokens. */
const SAFE = { top: 47, right: 12, bottom: 34, left: 10 };
const SAFE_CSS = `:root {
    --dk-safe-top: ${String(SAFE.top)}px;
    --dk-safe-right: ${String(SAFE.right)}px;
    --dk-safe-bottom: ${String(SAFE.bottom)}px;
    --dk-safe-left: ${String(SAFE.left)}px;
}`;

const LINES = Array.from(
    { length: 40 },
    (_, index) => `<p>Round ${String(index + 1)} of the game so far.</p>`
).join('');

/** A screen in the frame, with the parts asked for. */
const screen = ({
    title = 'Round 3',
    dock = 1,
    toast = false,
    tabs = false,
}: {
    readonly title?: string;
    readonly dock?: 0 | 1 | 2;
    readonly toast?: boolean;
    readonly tabs?: boolean;
} = {}): string => `<div class="dk-app"${toast ? ' data-toast-rows' : ''}>
<header class="dk-app-bar">
<h1 class="dk-app-title">${title}</h1>
<button type="button" class="dk-button dk-button-text">Scores</button>
</header>
<main class="dk-app-body" id="main-content" tabindex="0">
<p><a href="#rules">How a round is scored</a></p>
${LINES}
<p id="last">The last line.</p>
</main>
${
    toast
        ? '<div class="dk-app-toast"><div class="dk-toast" data-shown id="toast"><p class="dk-toast-message" aria-hidden="true">Round saved.</p><div class="dk-visually-hidden dk-toast-status" role="log" aria-relevant="additions"><span>Round saved. Undo is available.</span></div><div class="dk-toast-buttons"><button type="button" class="dk-button dk-button-text dk-toast-action">Undo</button><button type="button" class="dk-button dk-button-text dk-button-quiet dk-toast-close" aria-label="Close">×</button></div></div></div>'
        : ''
}
${
    dock > 0
        ? `<section class="dk-app-dock" aria-label="Actions">
<button type="button" class="dk-button dk-button-accent dk-button-tall">Save the round</button>
${dock > 1 ? '<button type="button" class="dk-button dk-button-tall">Skip a player</button>' : ''}
</section>`
        : ''
}
${
    tabs
        ? '<nav class="dk-app-tabs" aria-label="Sections"><a href="#game">Game</a> <a href="#history">History</a></nav>'
        : ''
}
</div>`;

const open = async (
    page: Page,
    {
        width = 390,
        height = 700,
        theme = 'light',
        css = '',
        ...parts
    }: Parameters<typeof screen>[0] & {
        readonly width?: number;
        readonly height?: number;
        readonly theme?: 'light' | 'dark';
        readonly css?: string;
    } = {}
): Promise<void> => {
    await writePage(page, { width, height, theme, css, title: 'Round 3', body: screen(parts) });
    // A shown toast rises into place, so a test reads it once it has arrived, wherever a browser
    // would otherwise catch it on the way.
    if (parts.toast) await settle(page.locator('#toast'));
};

const bar = (page: Page) => page.locator('.dk-app-bar');
const body = (page: Page) => page.locator('.dk-app-body');
const dock = (page: Page) => page.locator('.dk-app-dock');

/** Where a drawn element ends, down the page. */
const bottom = (drawn: { y: number; height: number }): number => drawn.y + drawn.height;

/** The body scrolled as far as it goes. */
const scrollToEnd = (page: Page): Promise<void> =>
    body(page).evaluate((element) => {
        element.scrollTop = element.scrollHeight;
    });

/** How far the page itself scrolls down, which is nothing when only the body does. */
const pageScroll = (page: Page): Promise<number> =>
    page.evaluate(
        () => document.documentElement.scrollHeight - document.documentElement.clientHeight
    );

test('shows the bar, the body and the dock, and scrolls only the body', async ({ page }) => {
    await open(page);
    const before = {
        bar: await box(bar(page), 'the bar'),
        dock: await box(dock(page), 'the dock'),
    };
    expect(before.bar.y).toBe(0);
    expect(bottom(before.dock)).toBe(700);
    expect(await pageScroll(page)).toBe(0);
    await expect(page.locator('#last')).not.toBeInViewport();

    await scrollToEnd(page);
    expect(await body(page).evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await expect(page.locator('#last')).toBeInViewport();
    expect(await box(bar(page), 'the bar')).toEqual(before.bar);
    expect(await box(dock(page), 'the dock')).toEqual(before.dock);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('clears what the phone keeps at each edge, by the safe area tokens', async ({ page }) => {
    await open(page, { css: SAFE_CSS });
    const top = await box(bar(page), 'the bar');
    // The bar's ground runs up under the notch, and its words start below it.
    expect(top.y).toBe(0);
    expect(top.height).toBe(SAFE.top + 64 + 1);
    expect((await box(page.locator('.dk-app-title'), 'the title')).y).toBeGreaterThanOrEqual(
        SAFE.top
    );
    // The last part's ground runs down under the home indicator, and what it holds ends above it.
    const low = await box(dock(page), 'the dock');
    expect(bottom(low)).toBe(700);
    expect(low.x).toBe(SAFE.left);
    expect(low.x + low.width).toBe(390 - SAFE.right);
    const save = await box(page.getByRole('button', { name: 'Save the round' }), 'the button');
    expect(bottom(save)).toBeLessThanOrEqual(700 - SAFE.bottom);

    // With a tab bar in its place, that is the row at the edge, and the dock sits on it.
    await open(page, { css: SAFE_CSS, tabs: true });
    const tabs = await box(page.locator('.dk-app-tabs'), 'the tab bar');
    expect(bottom(tabs)).toBe(700);
    expect(bottom(await box(page.locator('.dk-app-tabs a').first(), 'a link'))).toBeLessThanOrEqual(
        700 - SAFE.bottom
    );
    expect(bottom(await box(dock(page), 'the dock'))).toBe(tabs.y);

    // With neither, the body scrolls its last line clear of the edge the phone keeps.
    await open(page, { css: SAFE_CSS, dock: 0 });
    expect(bottom(await box(body(page), 'the body'))).toBe(700);
    await scrollToEnd(page);
    expect(bottom(await box(page.locator('#last'), 'the last line'))).toBeLessThanOrEqual(
        700 - SAFE.bottom
    );
});

test("has one top heading, the bar's title", { tag: '@no-webkit' }, async ({ page }) => {
    await open(page);
    const headings = page.getByRole('heading', { level: 1 });
    await expect(headings).toHaveCount(1);
    await expect(headings).toHaveClass('dk-app-title');
    await expect(headings).toHaveText('Round 3');
});

test("scrolls the body's last line clear of everything below it, at a doubled text size", async ({
    page,
    browserName,
}) => {
    // A phone held upright, tall enough at twice the text size to keep the frame, with a title
    // long enough to take two lines.
    await open(page, {
        height: 844,
        title: 'Round 3 of the game at the cabin',
        dock: 2,
        toast: true,
        tabs: true,
    });
    await doubled(page, browserName);
    await scrollToEnd(page);
    const last = await box(page.locator('#last'), 'the last line');
    for (const below of ['.dk-app-toast', '.dk-app-dock', '.dk-app-tabs']) {
        expect(bottom(last), below).toBeLessThanOrEqual((await box(page.locator(below), below)).y);
    }
    // The body keeps a few lines of its own, its least height at twice the text size, however much
    // the rows around it hold, and the page scrolls to whatever no longer fits.
    expect((await box(body(page), 'the body')).height).toBeGreaterThanOrEqual(
        await lengthOf(page, 'var(--dk-app-body)')
    );
    // The page scrolls to whatever the rows leave below the screen, the tab bar included.
    const tabs = await box(page.locator('.dk-app-tabs'), 'the tab bar');
    expect(await pageScroll(page)).toBeGreaterThanOrEqual(bottom(tabs) - 844);
});

test('carries a swipe that reaches the end of the body on to the page, and ends clear of the home indicator', async ({
    page,
    browserName,
}) => {
    // A title long enough that the rows come to more than the screen and the page scrolls whole.
    await open(page, {
        height: 844,
        css: SAFE_CSS,
        title: 'The seventeenth round of a very long game of Wizard. '.repeat(3),
        dock: 2,
        toast: true,
        tabs: true,
    });
    await doubled(page, browserName);
    expect(await pageScroll(page)).toBeGreaterThan(0);
    const drawn = await box(body(page), 'the body');
    await page.mouse.move(drawn.x + drawn.width / 2, drawn.y + drawn.height / 2);
    // Wheel turns over the body, past its end, until the page has scrolled as far as it goes.
    for (let turn = 0; turn < 60; turn += 1) await page.mouse.wheel(0, 400);
    await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThanOrEqual((await pageScroll(page)) - 1);
    // The bar's ground runs to the screen's edge, and its links end clear of the home indicator.
    expect(Math.round(bottom(await box(page.locator('.dk-app-tabs'), 'the tab bar')))).toBe(844);
    expect(bottom(await box(page.locator('.dk-app-tabs a').first(), 'a link'))).toBeLessThanOrEqual(
        844 - SAFE.bottom + 1
    );
});

test(
    'scrolls the page whole on a phone too short at a doubled text size for a body between the bar and the dock',
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        await open(page, { height: 700, dock: 2, toast: true, tabs: true });
        await doubled(page, browserName, { setting: true });
        // 700px is under 24rem at twice the text size, so the frame is as long as what it holds.
        expect(await body(page).evaluate((element) => getComputedStyle(element).overflowY)).toBe(
            'visible'
        );
        expect(await pageScroll(page)).toBeGreaterThan(0);
        const last = await box(page.locator('#last'), 'the last line');
        expect(bottom(last)).toBeLessThanOrEqual(
            (await box(page.locator('.dk-app-toast'), 'toast')).y
        );
    }
);

test('keeps what the body holds out of sight from lengthening the page', async ({ page }) => {
    await open(page);
    // Words for a screen reader alone, as a row or a stepper carries, low in the body.
    await body(page).evaluate((element) => {
        const hidden = document.createElement('span');
        hidden.className = 'dk-visually-hidden';
        hidden.textContent = ' points';
        element.append(hidden);
    });
    expect(await pageScroll(page)).toBe(0);
});

test("sets a toast above the dock and clear of the body's last line, with a dock of one row and of two", async ({
    page,
}) => {
    for (const rows of [1, 2] as const) {
        await open(page, { dock: rows, toast: true });
        await scrollToEnd(page);
        const toast = await box(page.locator('#toast'), 'the toast');
        const low = await box(dock(page), 'the dock');
        expect(bottom(toast), `${String(rows)} rows`).toBeLessThanOrEqual(low.y);
        expect(
            bottom(await box(page.locator('#last'), 'the last line')),
            `${String(rows)} rows`
        ).toBeLessThanOrEqual(toast.y);
        expect(bottom(low), `${String(rows)} rows`).toBe(700);
    }
    // A dock of two rows is taller, and the toast moved up by as much.
    await open(page, { dock: 1, toast: true });
    const one = await box(page.locator('#toast'), 'the toast');
    await open(page, { dock: 2, toast: true });
    expect((await box(page.locator('#toast'), 'the toast')).y).toBeLessThan(one.y);
});

test('is as tall as the screen at any height, by the dynamic height', async ({ page }) => {
    for (const height of [700, 500]) {
        await open(page, { height });
        const frame = await box(page.locator('.dk-app'), 'the frame');
        expect(frame.y, `${String(height)}px`).toBe(0);
        expect(frame.height, `${String(height)}px`).toBe(height);
    }
    // No test can move a phone browser's bars, so the unit itself is held: the dynamic height,
    // which every browser at the kit's floor reads.
    const rule = /:where\(\.dk-app\) \{[^}]*\}/.exec(sourceSheet('components.css'))?.[0] ?? '';
    expect(rule).toMatch(/height: 100dvh;/);
});

test(
    'is a column of 28rem in the middle of a wide screen, and the full width of a phone',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page, { width: 1280 });
        const wide = await box(page.locator('.dk-app'), 'the frame');
        expect(wide.width).toBe(448);
        expect(wide.x).toBe((1280 - 448) / 2);

        await open(page, { width: 320 });
        const narrow = await box(page.locator('.dk-app'), 'the frame');
        expect(narrow.x).toBe(0);
        expect(narrow.width).toBe(320);
        expect(await sideways(page)).toBe(0);
    }
);

test('wraps a long title at a large text size, and cuts nothing off', async ({
    page,
    browserName,
}) => {
    const title = 'The seventeenth round of a very long game of Wizard';
    await open(page, { width: 320, height: 900, title });
    await doubled(page, browserName);
    const heading = page.locator('.dk-app-title');
    const drawn = await box(heading, 'the title');
    const line = parseFloat((await style(heading, 'line-height'))['line-height'] ?? '');
    expect(drawn.height).toBeGreaterThan(line * 1.5);
    // The bar grew to hold every line, with the action still beside it and inside the screen.
    const top = await box(bar(page), 'the bar');
    expect(bottom(drawn)).toBeLessThanOrEqual(bottom(top));
    const action = await box(page.getByRole('button', { name: 'Scores' }), 'the action');
    expect(action.x + action.width).toBeLessThanOrEqual(320);
    expect(
        await heading.evaluate((element) => element.scrollWidth - element.clientWidth)
    ).toBeLessThanOrEqual(0);
    expect(await sideways(page)).toBe(0);
});

test(
    "gives the title the bar's whole width under its action on a phone at twice the text size",
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        await open(page, { width: 390, height: 844, title: 'Round 3 of the game at the cabin' });
        await doubled(page, browserName, { setting: true });
        const heading = page.locator('.dk-app-title');
        const title = await box(heading, 'the title');
        const action = await box(page.getByRole('button', { name: 'Scores' }), 'the action');
        // The action on a row of its own above, at the end, and the title across the bar below it.
        expect(bottom(action)).toBeLessThanOrEqual(title.y + 1);
        expect(action.x + action.width).toBeGreaterThan(390 - 64);
        const top = await box(bar(page), 'the bar');
        expect(title.width).toBeGreaterThan(top.width - 2 * 32 - 2);
        // Still the bar's first element, so a screen reader meets the title before the action.
        expect(await bar(page).evaluate((element) => element.firstElementChild?.className)).toBe(
            'dk-app-title'
        );
        expect(await sideways(page)).toBe(0);
    }
);

/** A mark for looks alone, as an app draws its own before its bar's title. */
const MARK =
    '<svg class="mark" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" style="flex: none"><rect width="32" height="32" /></svg>';

/** An app's frame whose bar holds what is given, or a picture of one. */
const barred = (held: string, picture = false): string => {
    const frame = `<div class="dk-app"><header class="dk-app-bar">${held}</header><main class="dk-app-body"${picture ? '' : ' tabindex="0"'}><p>Ana.</p></main></div>`;
    return picture ? `<div class="dk-picture" inert>${frame}</div>` : frame;
};

const heading = (words: string): string => `<h1 class="dk-app-title">${words}</h1>`;
const action = (words: string): string =>
    `<button type="button" class="dk-button dk-button-text">${words}</button>`;

/** How far the focus ring of a control that has focus reaches past its box. */
const ringReach = async (control: Locator): Promise<number> => {
    const ring = await style(control, 'outline-width', 'outline-offset');
    const reach =
        parseFloat(ring['outline-width'] ?? '') + parseFloat(ring['outline-offset'] ?? '');
    expect(reach, 'the ring is drawn outside the control').toBeGreaterThan(0);
    return reach;
};

/** The bar's parts as they are drawn, the title and what follows it. */
const barParts = async (page: Page) => ({
    title: await box(page.locator('.dk-app-title'), 'the title'),
    after: await box(page.locator('.dk-app-title + *'), 'the action'),
    top: await box(bar(page), 'the bar'),
});

test("moves an action to a row under the title rather than break the title's word, where the page sets twice the text size", async ({
    page,
}) => {
    await writePage(page, {
        width: 320,
        title: 'Previous games',
        // A root size reaches no media query.
        css: 'html { font-size: 200%; }',
        body: barred(MARK + heading('Previous games') + action('Scores')),
    });
    const { title, after } = await barParts(page);
    expect.soft(await brokenWords(page, '.dk-app-title'), 'words the title breaks').toEqual([]);
    expect(after.y, 'the action is under the title').toBeGreaterThanOrEqual(bottom(title) - 1);
    expect(await sideways(page)).toBe(0);
});

test(
    "keeps a phone's bar on one row at a text size its title and action still share",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await writePage(page, {
            width: 320,
            title: 'Round 3',
            body: barred(MARK + heading('Round 3') + action('Scores')),
        });
        await textSize(page, 1.25);
        const { title, after, top } = await barParts(page);
        expect(title.y).toBeLessThan(bottom(after));
        expect(bottom(title)).toBeGreaterThan(after.y);
        expect(title.x + title.width).toBeLessThanOrEqual(after.x);
        // As tall as its token, and the rule under it.
        const least = await lengthOf(page, 'var(--dk-app-bar)');
        expect(Math.abs(top.height - least)).toBeLessThan(2);
    }
);

test(
    "centers a title alone in the bar's least height at a large text size, with a step under it",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await writePage(page, { width: 320, title: 'Round 3', body: barred(heading('Round 3')) });
        await textSize(page, 1.5);
        const title = await box(page.locator('.dk-app-title'), 'the title');
        const top = await box(bar(page), 'the bar');
        const least = await lengthOf(page, 'var(--dk-app-bar)');
        const step = await lengthOf(page, 'var(--dk-space-3)');
        expect(Math.abs(title.y + title.height / 2 - (top.y + least / 2))).toBeLessThan(1);
        // Its least height, the step and the rule under it.
        expect(Math.abs(top.height - (least + step))).toBeLessThan(2);
    }
);

test(
    "gives a pictured bar's title a row of its own by the browser's text size",
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        await writePage(page, {
            width: 390,
            title: 'Pieces',
            body: barred(heading('Round 3') + action('Scores'), true),
        });
        await doubled(page, browserName, { setting: true });
        const { title, after, top } = await barParts(page);
        expect(title.y).toBeGreaterThanOrEqual(bottom(after) - 1);
        expect(bottom(title)).toBeLessThan(bottom(top));
        expect(after.x + after.width).toBeGreaterThan(title.x + title.width - 1);
    }
);

test('draws a picture in a flex row as wide as its bar asks for', async ({ page }) => {
    await writePage(page, {
        title: 'Pieces',
        body: `<div style="display: flex">${barred(heading('Previous games') + action('Scores'), true)}</div>`,
    });
    // The body's one short word asks for less than the bar, so a bar that gave the picture no width
    // would wrap its title.
    const { title } = await barParts(page);
    const line = parseFloat(
        (await style(page.locator('.dk-app-title'), 'line-height'))['line-height'] ?? ''
    );
    expect(title.height).toBeLessThan(line * 1.5);
});

test('draws a pictured bar in a flex row as wide as it asks for', async ({ page }) => {
    await writePage(page, {
        title: 'Pieces',
        body: `<div style="display: flex"><header class="dk-app-bar dk-picture" inert>${heading('Previous games')}${action('Scores')}</header></div>`,
    });
    const { title, after } = await barParts(page);
    expect(await brokenWords(page, '.dk-app-title')).toEqual([]);
    expect(title.y, 'on one row').toBeLessThan(bottom(after));
    expect(bottom(title)).toBeGreaterThan(after.y);
});

test("keeps a pictured bar's action beside its title where a live one would move it", async ({
    page,
}) => {
    await writePage(page, {
        width: 320,
        title: 'Pieces',
        body: barred(MARK + heading('Tournament') + action('Start a new game'), true),
    });
    const { title, after } = await barParts(page);
    expect(after.x).toBeGreaterThanOrEqual(title.x + title.width);
});

for (const [laid, css] of [
    ['a flex column', 'body { display: flex; flex-direction: column; }'],
    ['a grid', 'body { display: grid; }'],
] as const)
    test(`draws a frame in ${laid} no narrower than its bar asks for`, async ({ page }) => {
        // The body's one short word asks for less than the bar, so the bar gives the frame its width.
        await writePage(page, {
            width: 390,
            title: 'Previous games',
            css,
            body: barred(heading('Previous games') + action('Scores')),
        });
        const { title, after } = await barParts(page);
        expect(await lineTops(page.locator('.dk-app-title'))).toHaveLength(1);
        expect(title.x + title.width).toBeLessThanOrEqual(after.x);
    });

test('keeps an action beside a title the page wraps with a line of its own', async ({ page }) => {
    await writePage(page, {
        width: 320,
        title: 'Previous games',
        body: barred(
            `<div class="named">${heading('Previous games')}<p>Round 3 of the game at the cabin</p></div>${action('Scores')}`
        ),
    });
    const named = await box(page.locator('.named'), 'the title and its line');
    const after = await box(page.locator('.named + *'), 'the action');
    expect(after.x).toBeGreaterThanOrEqual(named.x + named.width);
    expect(after.y).toBeLessThan(bottom(named));
});

for (const { width, size, held } of [
    { width: 320, size: 100, held: MARK + heading('Tournament') + action('Start a new game') },
    {
        width: 390,
        size: 125,
        held: heading('Round 3 today') + action('See every score and all the past games'),
    },
])
    test(`moves an action that leaves less than the title's longest word, ${String(width)} wide at ${String(size)}%`, async ({
        page,
    }) => {
        await writePage(page, {
            width,
            title: 'Round 3',
            css: `html { font-size: ${String(size)}%; }`,
            body: barred(held),
        });
        expect(await brokenWords(page, '.dk-app-title')).toEqual([]);
        expect(await sideways(page)).toBe(0);
    });

test('breaks a title of one word longer than the bar', async ({ page }) => {
    await writePage(page, {
        width: 320,
        title: 'Round 3',
        body: barred(heading('Scorekeepingchampionshipfinalroundtonight') + action('Scores')),
    });
    expect(await cutOff(page, '.dk-app-title')).toEqual([]);
    expect(await sideways(page)).toBe(0);
});

test("keeps the ring of a control on the first of a bar's two rows clear of the screen's edge and of the row under it", async ({
    page,
    browserName,
}) => {
    await writePage(page, {
        width: 320,
        title: 'Tournament',
        body: barred(
            `<button type="button" class="dk-button">Back</button>${heading('Tournament')}<button type="button" class="dk-button dk-button-accent">Start a new game</button>`
        ),
    });
    const { title, after } = await barParts(page);
    expect(after.y, 'the bar has two rows').toBeGreaterThanOrEqual(bottom(title) - 1);
    await page.keyboard.press(tabKey(browserName));
    const button = page.getByRole('button', { name: 'Back' });
    await expect(button).toBeFocused();
    const reach = await ringReach(button);
    const back = await box(button, 'the way back');
    expect.soft(back.y, 'from the edge of the screen').toBeGreaterThanOrEqual(reach);
    expect(after.y - bottom(back), 'to the row under it').toBeGreaterThanOrEqual(reach);
});

for (const [where, safe] of [
    ['on a screen with no top safe area', 0],
    ['below the top safe area', SAFE.top],
] as const)
    test(`keeps the ring of a control over the title's own row whole under 16rem, ${where}`, async ({
        page,
        browserName,
    }) => {
        await writePage(page, {
            width: 150,
            title: 'Round 3',
            css: `:root { --dk-safe-top: ${String(safe)}px; }`,
            body: barred(action('Back') + heading('Round 3') + action('Scores')),
        });
        const title = await box(page.locator('.dk-app-title'), 'the title');
        for (const name of ['Back', 'Scores']) {
            await page.keyboard.press(tabKey(browserName));
            const button = page.getByRole('button', { name });
            await expect(button).toBeFocused();
            const reach = await ringReach(button);
            const drawn = await box(button, name);
            expect(title.y, `${name} is over the title`).toBeGreaterThanOrEqual(bottom(drawn) - 1);
            expect
                .soft(drawn.y - safe, `${name}, from the safe area's edge`)
                .toBeGreaterThanOrEqual(reach);
            expect
                .soft(title.y - bottom(drawn), `${name}, to the title`)
                .toBeGreaterThanOrEqual(reach);
        }
    });

test('keeps no room for a ring in a pictured bar under 16rem', async ({ page }) => {
    await writePage(page, {
        width: 150,
        title: 'Pieces',
        body: barred(heading('Round 3') + action('Scores'), true),
    });
    const { title, after, top } = await barParts(page);
    expect(Math.abs(after.y - top.y), 'from the top of the bar').toBeLessThan(1);
    expect(Math.abs(title.y - bottom(after)), 'to the title').toBeLessThan(1);
});

test("gives an action too long to share a row one of its own, and leaves the title's words whole", async ({
    page,
}) => {
    for (const dir of ['ltr', 'rtl'] as const) {
        await writePage(page, {
            width: 320,
            title: 'Round 3',
            css: 'html { font-size: 125%; }',
            body: `<div dir="${dir}">${barred(heading('Round 3 today') + action('See every score and all the past games'))}</div>`,
        });
        const { title, after, top } = await barParts(page);
        expect.soft(await brokenWords(page, '.dk-app-title'), dir).toEqual([]);
        expect(after.y, dir).toBeGreaterThanOrEqual(bottom(title) - 1);
        expect(after.x, dir).toBeGreaterThanOrEqual(top.x);
        expect(after.x + after.width, dir).toBeLessThanOrEqual(top.x + top.width);
        expect(await sideways(page), dir).toBe(0);
    }
});

/** A theme switch as the reference writes it, shown as its attach function leaves it. */
const SWITCH =
    `<div class="dk-theme-switch"><span class="dk-theme-switch-name" id="theme-name" aria-hidden="true">Theme</span>` +
    `<button type="button" class="dk-theme-switch-button" id="theme-button" aria-labelledby="theme-name theme-button" aria-expanded="false" aria-controls="theme-choices">System</button>` +
    `<div class="dk-theme-switch-choices" id="theme-choices" role="radiogroup" aria-labelledby="theme-name">` +
    ['System', 'Light', 'Dark']
        .map(
            (name) =>
                `<label class="dk-theme-switch-choice"><input type="radio" name="theme"${name === 'System' ? ' checked' : ''}><span>${name}</span></label>`
        )
        .join('') +
    `</div></div>`;

test('leaves what follows the title where it places itself, on a bar with room for both', async ({
    page,
}) => {
    await writePage(page, {
        width: 390,
        title: 'Round 3',
        body: barred(
            `${heading('Round 3')}<span style="position: absolute; top: 0; left: 0; right: 0; width: 8px; height: 8px"></span>`
        ),
    });
    const placed = await barParts(page);
    expect
        .soft(placed.after.x, 'a mark placed at both sides stays at the start')
        .toBeCloseTo(placed.top.x, 0);
    // A theme switch reaches out by its focus ring's room, so it stands nearer than the bar's gap.
    await writePage(page, {
        width: 390,
        title: 'Round 3',
        body: barred(`${heading('Round 3')}${SWITCH}`),
    });
    const { title, after } = await barParts(page);
    expect(after.x - (title.x + title.width), 'from the title to the switch').toBeLessThan(
        (await lengthOf(page, 'var(--dk-space-3)')) - 1
    );
});

test(
    "keeps the bar's rule in sight over a toast at twice the text size on a narrow phone",
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        await open(page, {
            width: 320,
            height: 844,
            title: 'Round 3 of the game at the cabin',
            toast: true,
        });
        await doubled(page, browserName, { setting: true });
        const top = await box(bar(page), 'the bar');
        // What is drawn on the bar's last pixel row, its rule, is the bar's own.
        expect(
            await page.evaluate(
                ([x, y]) => document.elementFromPoint(x, y)?.closest('.dk-app-bar') !== null,
                [top.x + top.width / 2, top.y + top.height - 0.5] as const
            )
        ).toBe(true);
        // The toast's place opens on a rule of its own, under which the body scrolls.
        await expect(page.locator('.dk-app-toast')).toHaveCSS('border-top-style', 'solid');
    }
);

test("keeps a floating toast's place to itself: over pinned cells, taking taps around the toast, and not on paper", async ({
    page,
}) => {
    await open(page, { toast: true });
    const place = page.locator('.dk-app-toast');
    // Over a pinned cell of the body's, which stands at the pinned order.
    await body(page).evaluate((element) => {
        const cell = document.createElement('p');
        cell.id = 'pinned';
        cell.style.position = 'relative';
        cell.style.zIndex = 'var(--dk-stack-pinned)';
        cell.textContent = 'Ana';
        element.prepend(cell);
    });
    const drawn = await box(place, "the toast's place");
    const card = await box(page.locator('#toast'), 'the toast');
    await page.locator('#pinned').evaluate((element, top) => {
        element.style.top = `${String(top - element.getBoundingClientRect().top)}px`;
    }, card.y + 4);
    const at = (x: number, y: number) =>
        page.evaluate(
            ([px, py]) =>
                document.elementFromPoint(px, py)?.closest('[class], [id]')?.className ?? '',
            [x, y] as const
        );
    expect(await at(card.x + card.width / 2, card.y + 2)).toContain('dk-toast');
    // A tap on the ground beside the toast lands on its place, never on the body hidden under it.
    expect(await at(drawn.x + 4, card.y + card.height / 2)).toBe('dk-app-toast');
    // The page under the frame neither bounces nor reloads on a pull.
    await expect(page.locator('html')).toHaveCSS('overscroll-behavior-y', 'none');
    // On paper the place keeps its row and draws no rule.
    await page.emulateMedia({ media: 'print' });
    await expect(place).toHaveCSS('border-top-style', 'none');
});

test('keeps a frame with no dock and no tab bar clear of the home indicator', async ({ page }) => {
    await open(page, { css: SAFE_CSS, dock: 0, toast: true });
    expect(bottom(await box(body(page), 'the body'))).toBe(700);
    await scrollToEnd(page);
    expect(bottom(await box(page.locator('#last'), 'the last line'))).toBeLessThanOrEqual(
        700 - SAFE.bottom
    );
});

test('squeezes no row where the bar and the dock come to more than the screen, and scrolls the page', async ({
    page,
    browserName,
}) => {
    const title = 'The seventeenth round of a very long game of Wizard. '.repeat(3);
    await open(page, { width: 320, height: 900, title, dock: 2 });
    await doubled(page, browserName);
    const top = await box(bar(page), 'the bar');
    expect(bottom(await box(page.locator('.dk-app-title'), 'the title'))).toBeLessThanOrEqual(
        bottom(top)
    );
    // The dock starts where the bar ends, whole, and the page scrolls down to it.
    const low = await box(dock(page), 'the dock');
    expect(low.y).toBeGreaterThanOrEqual(bottom(top));
    expect(bottom(low)).toBeGreaterThan(900);
    expect(await pageScroll(page)).toBeGreaterThanOrEqual(bottom(low) - 900);
    expect((await box(body(page), 'the body')).height).toBeGreaterThanOrEqual(
        await lengthOf(page, 'var(--dk-app-body)')
    );
});

test('takes the keyboard through the bar, then the body, then the dock', async ({
    page,
    browserName,
}) => {
    await open(page, { tabs: true });
    const tab = tabKey(browserName);
    const reached: string[] = [];
    for (let stop = 0; stop < 6; stop += 1) {
        await page.keyboard.press(tab);
        reached.push(
            await page.evaluate(() => {
                const at = document.activeElement;
                return at?.tagName === 'MAIN' ? 'the body' : (at?.textContent.trim() ?? 'nothing');
            })
        );
    }
    expect(reached).toEqual([
        'Scores',
        'the body',
        'How a round is scored',
        'Save the round',
        'Game',
        'History',
    ]);
});

test("scrolls the body by the keyboard once it has focus, with its ring inside the screen's edges", async ({
    page,
}) => {
    await open(page);
    await body(page).focus();
    await page.keyboard.press('End');
    await expect(page.locator('#last')).toBeInViewport();
    const ring = await style(body(page), 'outline-offset', 'outline-width');
    expect(parseFloat(ring['outline-offset'] ?? '')).toBe(-parseFloat(ring['outline-width'] ?? ''));
});

test('lets the page scroll whole on a screen too short for a body between the bar and the dock', async ({
    page,
}) => {
    // A window of 1280 by 1024 zoomed to four times, and a small phone on its side.
    for (const [width, height] of [
        [320, 256],
        [568, 320],
    ] as const) {
        await open(page, { width, height, dock: 2, toast: true, tabs: true });
        const size = `${String(width)} by ${String(height)}`;
        expect(await pageScroll(page), size).toBeGreaterThan(0);
        expect((await style(body(page), 'overflow-y'))['overflow-y'], size).toBe('visible');
        // Every line of the body is drawn, the first under the bar and the last over the toast.
        const held = await box(body(page), 'the body');
        expect(held.y, size).toBeGreaterThanOrEqual(bottom(await box(bar(page), 'the bar')));
        expect(bottom(await box(page.locator('#last'), 'the last line')), size).toBeLessThanOrEqual(
            (await box(page.locator('.dk-app-toast'), 'the toast')).y
        );
        expect(await sideways(page), size).toBe(0);
    }
    // One step taller and the frame holds the screen again.
    await open(page, { width: 568, height: 385 });
    expect(await pageScroll(page)).toBe(0);
});

test('pads past a side safe area only by what the column leaves uncleared, on a phone on its side', async ({
    page,
}) => {
    const sides = ':root { --dk-safe-left: 47px; --dk-safe-right: 47px; }';
    // The column's margin, 198px, clears the notch, so the dock is the column's full width.
    await open(page, { width: 844, height: 390, css: sides });
    const wide = await box(dock(page), 'the dock');
    expect(wide.x).toBe((844 - 448) / 2);
    expect(wide.width).toBe(448);
    // A margin of 20px clears that much of it, and the frame pads the rest.
    await open(page, { width: 488, height: 390, css: sides });
    expect((await box(dock(page), 'the dock')).x).toBe(47);
});

test('draws the skip link below the top safe area and past the side one', async ({ page }) => {
    await writePage(page, {
        width: 390,
        height: 700,
        css: SAFE_CSS,
        title: 'Round 3',
        body: `<a class="dk-skip" href="#main-content">Skip to content</a>${screen()}`,
    });
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await skip.focus();
    const drawn = await box(skip, 'the skip link');
    expect(drawn.y).toBeGreaterThanOrEqual(SAFE.top);
    // The side the phone keeps, then the inset every page's links start at.
    expect(drawn.x).toBeGreaterThanOrEqual(SAFE.left + 16);
});

for (const [frame, width] of [
    ['a tab bar', 390],
    ['a tab bar', 1440],
    ["an app's frame", 1440],
] as const)
    test(
        `draws the skip link where the strip's links start on a page with ${frame}, ${String(width)} wide`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            const strip =
                '<div class="dk-strip"><nav class="dk-strip-links" aria-label="Portfolio"><a href="#home">Jason Poteet</a></nav></div>';
            const tabbar =
                '<nav class="dk-tabbar" aria-label="Sections"><ul><li><a href="#play" aria-current="page">Play</a></li></ul></nav>';
            const skip = '<a class="dk-skip" href="#main-content">Skip to content</a>';
            const main = '<main id="main-content" tabindex="-1"><h1>Round 3</h1></main>';
            await writePage(page, {
                width,
                height: 700,
                css: SAFE_CSS,
                title: 'Round 3',
                body:
                    frame === 'a tab bar'
                        ? `${skip}${strip}${main}${tabbar}`
                        : `${skip}<div class="dk-app">${strip}${main}</div>`,
            });
            // A page that ends in a tab bar is its body, so the class goes on the body.
            if (frame === 'a tab bar')
                await page.evaluate(() => document.body.classList.add('dk-tabbar-page'));
            const link = page.getByRole('link', { name: 'Skip to content' });
            await link.focus();
            const at = (await box(link, 'the skip link')).x;
            // Past the side the phone keeps, and on the line the strip's first link starts on.
            expect(at).toBeGreaterThanOrEqual(SAFE.left + 16);
            const first = await box(page.getByRole('link', { name: 'Jason Poteet' }), 'the strip');
            expect(Math.round(at)).toBe(Math.round(first.x));
        }
    );

test(
    'prints as long and as wide as what it holds, with the body whole',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page, { width: 1280, css: SAFE_CSS });
        await page.emulateMedia({ media: 'print' });
        const frame = await box(page.locator('.dk-app'), 'the frame');
        expect(frame.height).toBeGreaterThan(700);
        expect(frame.width).toBeGreaterThan(448);
        expect(frame.x).toBeLessThan(100);
        expect((await style(body(page), 'overflow-y'))['overflow-y']).toBe('visible');
    }
);

for (const theme of ['light', 'dark'] as const) {
    test(`has no audit findings in the ${theme} theme`, { tag: '@no-webkit' }, async ({ page }) => {
        await open(page, { theme, toast: true, tabs: true, dock: 2 });
        await expectNoFindings(page);
    });
}

/** A control of each kind, as a screen of an app or a plain page holds them. */
const CONTROLS = `<button type="button" class="dk-button" data-kind="button">Undo</button>
<button type="button" class="dk-button dk-button-text" data-kind="text">Rules</button>
<button type="button" class="dk-button dk-button-text dk-button-quiet" data-kind="quiet"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button>
<button type="button" class="dk-button dk-button-tall" data-kind="tall">Next round</button>
<input class="dk-input" aria-label="Name" data-kind="field">
<select class="dk-select" aria-label="Game" data-kind="select"><option>Hearts</option></select>
<label class="dk-choice" data-kind="choice"><input type="checkbox"> Keep score</label>
<div class="dk-theme-switch" role="radiogroup" aria-label="Theme"><label class="dk-theme-switch-choice" data-kind="switch"><input type="radio" name="theme" checked><span>System</span></label></div>
<div class="dk-tabs" role="tablist" aria-label="Views"><button type="button" class="dk-tab" role="tab" aria-selected="true" data-kind="tab">All</button></div>
<ul class="dk-pills"><li><a class="dk-pill" href="#games" data-kind="pill">Games</a></li></ul>`;

/** The kinds that are the target tall in an app, and a field's height on a plain wide page. */
const HELD = ['button', 'quiet', 'field', 'select', 'choice', 'switch', 'tab', 'pill'];

type Sizes = Partial<Record<string, { readonly height: number; readonly width: number }>>;

/** The height and width of each kind of control in the element the selector finds. */
const sizes = (page: Page, within: string): Promise<Sizes> =>
    page.locator(`${within} [data-kind]`).evaluateAll((controls) =>
        Object.fromEntries(
            controls.map((control): [string, { height: number; width: number }] => {
                const drawn = control.getBoundingClientRect();
                return [
                    control.getAttribute('data-kind') ?? '',
                    { height: Math.round(drawn.height), width: Math.round(drawn.width) },
                ];
            })
        )
    );

test(
    'holds every control in an app to the target on a wide screen, and leaves the rest of a page as it was',
    { tag: '@no-webkit' },
    async ({ page }) => {
        for (const { name, body, bodyClass } of [
            {
                name: 'a frame',
                body: `<div class="dk-app"><main class="dk-app-body" id="in">${CONTROLS}</main></div>`,
                bodyClass: '',
            },
            {
                name: 'a page that ends in a tab bar',
                body: `<main id="in">${CONTROLS}</main><nav class="dk-tabbar" aria-label="Places"></nav>`,
                bodyClass: 'dk-tabbar-page',
            },
            {
                name: "a dialog beside an app's frame",
                body: `<div class="dk-app"><main class="dk-app-body"></main></div><dialog class="dk-dialog" open id="in">${CONTROLS}</dialog>`,
                bodyClass: '',
            },
        ]) {
            await writePage(page, { width: 1280, title: 'Round 3', body });
            if (bodyClass)
                await page.evaluate((added) => {
                    document.body.classList.add(added);
                }, bodyClass);
            const drawn = await sizes(page, '#in');
            for (const kind of HELD) expect(drawn[kind]?.height, `${name}, ${kind}`).toBe(44);
            // A text button keeps no least width, and a tall button its larger target.
            expect(drawn['text']?.height, `${name}, text`).toBe(44);
            expect(drawn['text']?.width, `${name}, text`).toBeLessThan(44);
            // A quiet button keeps a button's least width, so a × alone is the target across.
            expect(drawn['quiet']?.width, `${name}, quiet`).toBe(44);
            expect(drawn['tall']?.height, `${name}, tall`).toBe(56);
        }
        // Outside an app, a wide screen keeps the field's height for its controls.
        await writePage(page, {
            width: 1280,
            title: 'Round 3',
            body: `<main id="in">${CONTROLS}</main>`,
        });
        const plain = await sizes(page, '#in');
        for (const kind of HELD) expect(plain[kind]?.height, kind).toBeLessThan(44);
        expect([plain['quiet']?.width, plain['quiet']?.height], 'quiet').toEqual([36, 36]);
    }
);

test(
    "leaves a demo's strip as it is on a page that ends in a tab bar",
    { tag: '@no-webkit' },
    async ({ page }) => {
        const strip = `<header class="dk-strip" id="in"><button type="button" class="dk-button" data-kind="button">Tour</button><div class="dk-theme-switch" role="radiogroup" aria-label="Theme"><label class="dk-theme-switch-choice" data-kind="switch"><input type="radio" name="theme" checked><span>System</span></label></div></header>`;
        await writePage(page, { width: 1280, title: 'Round 3', body: `${strip}<main></main>` });
        const plain = await sizes(page, '#in');
        await page.evaluate(() => {
            document.body.classList.add('dk-tabbar-page');
        });
        expect(await sizes(page, '#in')).toEqual(plain);
    }
);

test(
    "draws the toast's close button at the target both ways on a wide screen, in a frame or not",
    { tag: '@no-webkit' },
    async ({ page }) => {
        const toast = `<div class="dk-toast" data-shown><p class="dk-toast-message" aria-hidden="true">Round saved.</p><div class="dk-visually-hidden dk-toast-status" role="log" aria-relevant="additions"></div><div class="dk-toast-buttons"><button type="button" class="dk-button dk-button-text dk-toast-action" hidden></button><button type="button" class="dk-button dk-button-text dk-button-quiet dk-toast-close"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button></div></div>`;
        // With its group of buttons, and as a toast written before the group drew it.
        const flat = toast
            .replace('<div class="dk-toast-buttons">', '')
            .replace('</div></div>', '</div>');
        for (const [kind, drawn] of [
            ['with the group', toast],
            ['without the group', flat],
        ] as const) {
            for (const [name, body] of [
                ['a page', `<main><h1>Round 3</h1></main>${drawn}`],
                [
                    'a frame',
                    `<div class="dk-app"><main class="dk-app-body"><h1>Round 3</h1></main><div class="dk-app-toast">${drawn}</div></div>`,
                ],
            ] as const) {
                await writePage(page, { width: 1280, title: 'Round 3', body });
                const close = await box(
                    page.getByRole('button', { name: 'Close' }),
                    'the close button'
                );
                expect(
                    [Math.round(close.width), Math.round(close.height)],
                    `${name} ${kind}`
                ).toEqual([44, 44]);
            }
        }
    }
);

test('breaks a title of one long word inside the bar on a 320px phone at twice the text size', async ({
    page,
    browserName,
}) => {
    await open(page, { width: 320, title: 'Scorekeepingchampionshipfinalround' });
    await doubled(page, browserName);
    const bar = await box(page.locator('.dk-app-bar'), 'the bar');
    const title = await box(page.locator('.dk-app-title'), 'the title');
    expect(title.x + title.width).toBeLessThanOrEqual(bar.x + bar.width + 0.5);
    // Its word breaks inside it, rather than run past its own box.
    expect(await cutOff(page, '.dk-app-title')).toEqual([]);
    expect(await sideways(page)).toBe(0);
});

/** A frame whose body holds a raised panel and a plain one, or the same two on a plain page. */
const panels = (framed: boolean): string => {
    const two =
        '<div class="dk-panel dk-panel-raised"><p class="dk-panel-title">Flip 7, round 4</p><p>Ana is next to score.</p></div>' +
        '<div class="dk-panel"><p>A plain panel.</p></div>';
    return framed
        ? `<div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">Play</h1></header><main class="dk-app-body" id="main-content" tabindex="0">${two}</main></div>`
        : `<main id="main-content">${two}</main>`;
};

for (const theme of ['light', 'dark'] as const)
    test(
        `draws a raised panel on the raised ground, lifted by the resting shadow or the page's own, in the ${theme} theme`,
        { tag: '@no-webkit' },
        async ({ page, browserName }) => {
            const raised = page.locator('.dk-panel-raised');
            const plain = page.locator('.dk-panel:not(.dk-panel-raised)');
            await writePage(page, { width: 390, theme, title: 'Play', body: panels(true) });
            expect((await style(raised, 'background-color'))['background-color']).toBe(
                await colorOf(page, 'var(--dk-raised)')
            );
            // The resting shadow lifts it with no shadow of the page's own, and a plain panel casts none.
            const resting = await shadowOf(page, 'var(--dk-shadow-resting)');
            expect(resting).not.toBe('none');
            expect((await style(raised, 'box-shadow'))['box-shadow']).toBe(resting);
            expect((await style(plain, 'box-shadow'))['box-shadow']).toBe('none');
            // Forced colors draw no shadow, where an engine draws them.
            if (browserName !== 'webkit') {
                await forceColors(page);
                expect((await style(raised, 'box-shadow'))['box-shadow']).toBe('none');
                await forceColors(page, false);
            }
            // A plain panel stays on the card ground.
            expect((await style(plain, 'background-color'))['background-color']).toBe(
                await colorOf(page, 'var(--dk-surface)')
            );

            await writePage(page, {
                width: 390,
                theme,
                css: ':root { --dk-panel-shadow: 0 2px 0 rgb(0 0 0 / 0.5); }',
                title: 'Play',
                body: panels(true),
            });
            expect((await style(raised, 'box-shadow'))['box-shadow']).toBe(
                await shadowOf(page, 'var(--dk-panel-shadow)')
            );
            expect((await style(plain, 'box-shadow'))['box-shadow']).toBe('none');
        }
    );

test(
    "pads a panel alike at every width in an app's frame, and by the page's width outside one",
    { tag: '@no-webkit' },
    async ({ page }) => {
        const panel = '<div class="dk-panel"><p>A panel.</p></div>';
        // Each place with how many panels it holds, so a panel left unfound fails rather than passes
        // unread.
        const places = {
            frame: [panels(true), 2],
            'tab bar page': [
                `<div class="dk-tabbar-page"><main id="main-content">${panel}</main><nav class="dk-tabbar" aria-label="Sections"><ul><li><a href="./">Play</a></li></ul></nav></div>`,
                1,
            ],
            'dialog over a frame': [
                `${panels(true)}<dialog class="dk-dialog" open aria-label="Options">${panel}</dialog>`,
                1,
            ],
            plain: [panels(false), 2],
            'dialog on a plain page': [
                `<main id="main-content"><p>A page.</p></main><dialog class="dk-dialog" open aria-label="Options">${panel}</dialog>`,
                1,
            ],
        } as const;
        for (const width of [320, 1280])
            for (const [name, [body, count]] of Object.entries(places)) {
                await writePage(page, { width, title: 'Play', body });
                const phone = name !== 'plain' && name !== 'dialog on a plain page';
                const scope = name.startsWith('dialog')
                    ? page.locator('.dk-dialog .dk-panel')
                    : page.locator('.dk-panel');
                await expect(scope, name).toHaveCount(count);
                for (const one of await scope.all())
                    expect(
                        (await style(one, 'padding-left'))['padding-left'],
                        `${name} ${String(width)}`
                    ).toBe(phone || width === 320 ? '16px' : '24px');
            }
    }
);

test(
    "pads the frame's bar, body, toast and dock by a phone's step on a 320px phone at twice the text size",
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        await open(page, { width: 320, height: 900, toast: true });
        await doubled(page, browserName);
        for (const part of ['.dk-app-bar', '.dk-app-body', '.dk-app-toast', '.dk-app-dock']) {
            const sides = await style(page.locator(part), 'padding-left', 'padding-right');
            expect(sides, part).toEqual({ 'padding-left': '16px', 'padding-right': '16px' });
        }
    }
);

test(
    "pads the frame's sides by a phone's step at the default text size",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page, { width: 390, toast: true });
        for (const part of ['.dk-app-bar', '.dk-app-body', '.dk-app-toast', '.dk-app-dock']) {
            const sides = await style(page.locator(part), 'padding-left', 'padding-right');
            expect(sides, part).toEqual({ 'padding-left': '16px', 'padding-right': '16px' });
        }
    }
);

test(
    "starts the skip link where the frame's words start, on a 320px phone at twice the text size",
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        await writePage(page, {
            width: 320,
            height: 900,
            title: 'Round 3',
            body: `<a class="dk-skip" href="#main-content">Skip to content</a>${screen()}`,
        });
        await doubled(page, browserName);
        await page.locator('.dk-skip').focus();
        const skip = await box(page.locator('.dk-skip'));
        const words = await page
            .locator('.dk-app-body > p')
            .first()
            .evaluate((line) => {
                const range = document.createRange();
                range.selectNodeContents(line);
                return range.getBoundingClientRect().left;
            });
        expect(Math.round(skip.x)).toBe(Math.round(words));
    }
);

test(
    "keeps a panel in an app's frame to a phone's padding at twice the text size",
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        await writePage(page, { width: 390, title: 'Play', body: panels(true) });
        await doubled(page, browserName);
        await expect(page.locator('.dk-panel')).toHaveCount(2);
        for (const panel of await page.locator('.dk-panel').all())
            expect((await style(panel, 'padding-left'))['padding-left']).toBe('16px');
    }
);

test(
    'keeps a pinned column and a code block apart from a raised panel on grounds of their own',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await writePage(page, {
            width: 390,
            title: 'Play',
            body: '<main id="main-content"><div class="dk-panel dk-panel-raised"><div class="dk-table-scroll"><table class="dk-table dk-table-pinned"><tbody><tr><th scope="row">Ana</th><td>12</td></tr></tbody></table></div><pre class="dk-code"><code>npm run e2e</code></pre></div></main>',
        });
        const ground = async (selector: string) =>
            (await style(page.locator(selector), 'background-color'))['background-color'];
        expect(await ground('.dk-table-pinned th')).toBe('rgb(255, 255, 255)');
        expect(await ground('.dk-panel-raised .dk-code')).toBe('rgb(245, 245, 245)');
    }
);

test(
    'gives a piece the ground of the nearest container that holds it, however they nest',
    { tag: '@no-webkit' },
    async ({ page }) => {
        const pinned =
            '<div class="dk-table-scroll"><table class="dk-table dk-table-pinned"><tbody><tr><th scope="row">Ana</th><td>12</td></tr></tbody></table></div>';
        const code = '<pre class="dk-code"><code>npm run e2e</code></pre>';
        const tile =
            '<ul class="dk-rows dk-rows-tiles" role="list" aria-label="Games"><li><a class="dk-row" href="#flip"><span class="dk-row-text"><span class="dk-row-title">Flip 7</span></span></a></li></ul>';
        await writePage(page, {
            width: 390,
            title: 'Play',
            body:
                `<main id="main-content"><div class="dk-panel"><dialog class="dk-dialog" open aria-label="Options">${pinned}${code}${tile}</dialog></div>` +
                `<div class="dk-panel dk-panel-raised"><div class="dk-panel">${code}</div></div>` +
                `<section aria-label="Promo" style="--dk-bg: rgb(255, 250, 230); --dk-surface: rgb(250, 240, 210);">${pinned}${code}</section></main>`,
        });
        const ground = async (locator: Locator) =>
            (await style(locator, 'background-color'))['background-color'];
        // A dialog inside a panel gives its pinned cells its own raised ground, not the panel's.
        expect(await ground(page.locator('.dk-dialog .dk-table-pinned th'))).toBe(
            await colorOf(page, 'var(--dk-raised)')
        );
        // Its code block and its tile step to the card's, as in a dialog on the page, not the panel's.
        for (const piece of ['.dk-dialog .dk-code', '.dk-dialog .dk-row'])
            expect(await ground(page.locator(piece)), piece).toBe(
                await colorOf(page, 'var(--dk-surface)')
            );
        // A plain panel inside a raised one gives its code block the page's ground, a step off its own.
        expect(await ground(page.locator('.dk-panel-raised .dk-panel .dk-code'))).toBe(
            await colorOf(page, 'var(--dk-bg)')
        );
        // A palette a page sets on a container reaches the grounds its pieces take inside it.
        const promo = page.getByRole('region', { name: 'Promo' });
        expect(await ground(promo.locator('.dk-table-pinned th'))).toBe('rgb(255, 250, 230)');
        expect(await ground(promo.locator('.dk-code'))).toBe('rgb(250, 240, 210)');
    }
);

test(
    "draws a panel's title as a heading as it draws it as a paragraph, so either reads alike",
    { tag: '@no-webkit' },
    async ({ page }) => {
        const title = (tag: string, raised: string) =>
            `<div class="dk-panel${raised}"><${tag} class="dk-panel-title">Flip 7, round 4</${tag}><p>Ana is next to score.</p></div>`;
        for (const raised of ['', ' dk-panel-raised']) {
            await writePage(page, {
                width: 390,
                title: 'Play',
                body: `<main id="main-content"><h1>Play</h1>${title('p', raised)}${title('h2', raised)}</main>`,
            });
            const [asParagraph, asHeading] = await Promise.all(
                ['p', 'h2'].map((tag) =>
                    style(
                        page.locator(`${tag}.dk-panel-title`),
                        'font-size',
                        'font-weight',
                        'line-height',
                        'margin-top',
                        'margin-bottom'
                    )
                )
            );
            expect(asHeading, raised || 'plain').toEqual(asParagraph);
        }
    }
);

/** A picture of an app's screen, a page that ends in a tab bar and a shown toast, as a page shows one. */
const PICTURE =
    `<div class="dk-picture" inert><div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">Round 3</h1></header>` +
    `<main class="dk-app-body" tabindex="0"><p>Ana leads.</p></main>` +
    `<div class="dk-app-toast"><div class="dk-toast" data-shown data-rows="3"><p class="dk-toast-message">Saved.</p></div></div></div>` +
    `<div class="dk-tabbar-page"><main><p>Games</p></main><nav class="dk-tabbar" aria-label="Sections"><ul><li><a href="#a">Play</a></li></ul></nav></div></div>`;

/** The same pictures with the class on each frame, the tab bar's page and a lone shown toast. */
const PICTURED_ITSELF =
    `<div class="dk-app dk-picture" inert><header class="dk-app-bar"><h1 class="dk-app-title">Round 3</h1></header>` +
    `<main class="dk-app-body" tabindex="0"><p>Ana leads.</p></main></div>` +
    `<div class="dk-tabbar-page dk-picture" inert><main><p>Games</p></main><nav class="dk-tabbar" aria-label="Sections"><ul><li><a href="#a">Play</a></li></ul></nav></div>` +
    `<div class="dk-toast dk-picture" inert data-shown data-rows="3"><p class="dk-toast-message">Saved.</p></div>`;

/** A dialog with an action, a field and a choice, each of which takes a phone's size in an app. */
const DIALOG =
    `<dialog class="dk-dialog" aria-labelledby="d-title"><h2 class="dk-dialog-title" id="d-title">Options</h2>` +
    `<div class="dk-field"><label class="dk-field-label" for="d-name">Name</label><input class="dk-input" id="d-name"></div>` +
    `<label class="dk-choice"><input type="checkbox"> Keep scores</label>` +
    `<div class="dk-dialog-actions"><button type="button" class="dk-button dk-button-accent">Save</button></div></dialog>`;

/** What the page draws that an app's frame of its own changes, read with the dialog open. */
const pageDrawn = async (page: Page, body: string) => {
    await writePage(page, { width: 1280, title: 'Pieces', body });
    await page.locator('dialog').evaluate((dialog: HTMLDialogElement) => dialog.showModal());
    return page.evaluate(() => {
        const read = (selector: string, ...names: string[]) => {
            const found = document.querySelector(selector);
            if (found === null) throw new Error(`no ${selector}`);
            const drawn = getComputedStyle(found);
            return names.map((name) => `${selector} ${name} ${drawn.getPropertyValue(name)}`);
        };
        return [
            ...read('.dk-strip', 'padding-left', 'padding-right'),
            ...read('body > main', 'padding-left', 'padding-right'),
            ...read('.dk-footer', 'padding-left', 'padding-bottom'),
            ...read('.dk-dialog', 'padding-left', 'padding-top'),
            ...read('.dk-dialog .dk-input', 'min-height'),
            ...read('.dk-dialog .dk-choice', 'min-height'),
            ...read('.dk-dialog-actions > .dk-button', 'min-height', 'flex-grow'),
            ...read('html', 'overscroll-behavior-y', 'scroll-padding-bottom'),
            ...read('body', 'padding-bottom'),
        ];
    });
};

/** A content page with a strip, a footer and a dialog, holding what `inside` adds to its content. */
const contentPage = (inside: string, after = '') =>
    `<div class="dk-strip"><nav class="dk-strip-links" aria-label="Portfolio"><a href="#home">Home</a></nav></div>` +
    `<main class="dk-page"><h1>Pieces</h1><p>Each piece in both themes.</p>${inside}</main>` +
    `<footer class="dk-footer"><p>A footer.</p></footer>${DIALOG}${after}`;

/** A toast shown on the page itself, as a content page's own. */
const LIVE_TOAST = `<div class="dk-toast" data-shown data-rows="3"><p class="dk-toast-message">Copied.</p></div>`;

test(
    'draws a content page the same with a picture of an app and its toast as without one',
    { tag: '@no-webkit' },
    async ({ page }) => {
        const plain = await pageDrawn(page, contentPage(''));
        expect(await pageDrawn(page, contentPage(PICTURE))).toEqual(plain);
        expect(await pageDrawn(page, contentPage(PICTURED_ITSELF))).toEqual(plain);
        // A toast of the page's own keeps its room at the page's foot beside a picture, as without one.
        const toasted = await pageDrawn(page, contentPage('', LIVE_TOAST));
        expect(toasted).not.toEqual(plain);
        expect(await pageDrawn(page, contentPage(PICTURE, LIVE_TOAST))).toEqual(toasted);
        expect(await pageDrawn(page, contentPage(PICTURED_ITSELF, LIVE_TOAST))).toEqual(toasted);
        // A pictured toast sits in its place, as one in a frame does, rather than over the screen's foot.
        await pageDrawn(page, contentPage(PICTURED_ITSELF));
        await expect(page.locator('.dk-toast.dk-picture')).toHaveCSS('position', 'static');
        await pageDrawn(page, contentPage(PICTURE));
        await expect(page.locator('.dk-picture > .dk-app .dk-toast')).toHaveCSS(
            'position',
            'static'
        );
    }
);

test(
    "draws a dialog in a picture of an app's frame open in its place in the body, at an app's sizes",
    { tag: '@no-webkit' },
    async ({ page }) => {
        const pictured =
            `<div class="dk-picture" inert><div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">Round 3</h1></header>` +
            `<main class="dk-app-body" tabindex="0"><p>Ana leads.</p>${DIALOG}</main></div></div>`;
        await writePage(page, { width: 1280, title: 'Pieces', body: contentPage(pictured) });
        const body = page.locator('.dk-picture .dk-app-body');
        const dialog = body.locator('.dk-dialog');
        await expect(dialog).toBeVisible();
        expect(await dialog.evaluate((element) => element.matches(':modal'))).toBe(false);
        const held = await box(body, "the pictured frame's body");
        const drawn = await box(dialog, 'the pictured dialog');
        const words = await box(body.locator('p').first(), 'the words before the dialog');
        // In the body's flow, the body's step under the words before it, inside its sides.
        expect(drawn.y - (words.y + words.height)).toBeCloseTo(
            await lengthOf(page, 'var(--dk-space-4)'),
            0
        );
        expect(drawn.x).toBeGreaterThanOrEqual(held.x);
        expect(drawn.x + drawn.width).toBeLessThanOrEqual(held.x + held.width);
        // Its field and its actions take a phone's size, as in a live frame, whatever the width.
        await expect(dialog.locator('.dk-dialog-actions > .dk-button')).toHaveCSS('flex-grow', '1');
        const target = await lengthOf(page, 'var(--dk-target)');
        expect(await height(dialog.locator('.dk-input'))).toBeGreaterThanOrEqual(
            Math.floor(target)
        );
        // The live page around the picture keeps its dialog closed and its own place.
        await expect(page.locator('body > dialog')).toBeHidden();
        // First in the body, it starts at the body's padding, with nothing to stand a step under.
        await writePage(page, {
            width: 1280,
            title: 'Pieces',
            body: contentPage(pictured.replace('<p>Ana leads.</p>', '')),
        });
        const top = await body.evaluate(
            (element) =>
                element.getBoundingClientRect().top +
                element.clientTop +
                Number.parseFloat(getComputedStyle(element).paddingTop)
        );
        expect((await box(dialog, 'the first pictured dialog')).y).toBeCloseTo(top, 0);
    }
);

test(
    "keeps a pictured frame's room for its shown toast under a dialog drawn last in its body",
    { tag: '@no-webkit' },
    async ({ page }) => {
        const framed = (inside: string) =>
            `<div class="dk-picture" inert><div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">Round 3</h1></header>` +
            `<main class="dk-app-body" tabindex="0"><p>Ana leads.</p>${inside}</main>` +
            `<div class="dk-app-toast"><div class="dk-toast" data-shown data-rows="3"><p class="dk-toast-message">Saved.</p></div></div></div></div>`;
        const bottom = (selector: string) =>
            page
                .locator(selector)
                .evaluate((element) => Number.parseFloat(getComputedStyle(element).marginBottom));
        await writePage(page, { width: 1280, title: 'Pieces', body: contentPage(framed('')) });
        const room = await bottom('.dk-picture .dk-app-body > p');
        expect(room).toBeGreaterThan(0);
        await writePage(page, { width: 1280, title: 'Pieces', body: contentPage(framed(DIALOG)) });
        // The dialog is drawn last, so the room is under it, not under the words before it.
        expect(await bottom('.dk-picture .dk-app-body > .dk-dialog')).toBeCloseTo(room, 1);
        expect(await bottom('.dk-picture .dk-app-body > p')).toBe(0);
    }
);

test(
    "draws a page with an app's frame of its own as an app's, a picture of another beside it or not",
    { tag: '@no-webkit' },
    async ({ page }) => {
        const own =
            `<div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">Play</h1></header>` +
            `<main class="dk-app-body" tabindex="0"><p>Pick a game.</p></main></div>`;
        const app = (inside: string) =>
            `<div class="dk-strip"><nav class="dk-strip-links" aria-label="Portfolio"><a href="#home">Home</a></nav></div>` +
            `${own}${inside}<footer class="dk-footer"><p>A footer.</p></footer>${DIALOG}`;
        const read = async (body: string) => {
            await writePage(page, { width: 1280, title: 'Play', body });
            await page
                .locator('dialog')
                .evaluate((dialog: HTMLDialogElement) => dialog.showModal());
            return page.evaluate(() =>
                ['.dk-strip', '.dk-footer', '.dk-dialog'].map(
                    (selector) =>
                        `${selector} ${getComputedStyle(document.querySelector(selector) ?? document.body).paddingLeft}`
                )
            );
        };
        const alone = await read(app(''));
        expect(await read(app(PICTURE))).toEqual(alone);
        expect(await read(app(PICTURED_ITSELF))).toEqual(alone);
        // The app's page draws apart from a content page, so the comparison above tests something.
        expect(alone).not.toEqual(await read(contentPage('')));
    }
);

test(
    "draws a dialog as an app's where it sits inside a frame or beside one, and as a content page's set apart from it",
    { tag: '@no-webkit' },
    async ({ page }) => {
        const frame = (inside = '', picture = '') =>
            `<div class="dk-app${picture}"><header class="dk-app-bar"><h1 class="dk-app-title">Play</h1></header>` +
            `<main class="dk-app-body" tabindex="0"><p>Pick a game.</p></main>${inside}</div>`;
        const tabbed = (inside = '') =>
            `<div class="dk-tabbar-page"><main><p>Games</p></main>${inside}` +
            `<nav class="dk-tabbar" aria-label="Sections"><ul><li><a href="#a">Play</a></li></ul></nav></div>`;
        const content = '<main class="dk-page"><h1>Pieces</h1><p>Each piece.</p></main>';
        // On a wide screen, where a content page's dialog and an app's are drawn apart.
        const read = async (body: string) => {
            await writePage(page, { width: 1280, title: 'Play', body });
            await page
                .locator('dialog')
                .evaluate((dialog: HTMLDialogElement) => dialog.showModal());
            return page.evaluate(() =>
                (
                    [
                        ['.dk-dialog', 'padding-left'],
                        ['.dk-dialog .dk-input', 'min-height'],
                        ['.dk-dialog .dk-choice', 'min-height'],
                        ['.dk-dialog-actions > .dk-button', 'min-height'],
                        ['.dk-dialog-actions > .dk-button', 'flex-grow'],
                    ] as const
                ).map(([selector, name]) => {
                    const found = document.querySelector(selector);
                    if (found === null) throw new Error(`no ${selector}`);
                    return `${selector} ${name} ${getComputedStyle(found).getPropertyValue(name)}`;
                })
            );
        };
        const apps = [
            '.dk-dialog padding-left 16px',
            '.dk-dialog .dk-input min-height 44px',
            '.dk-dialog .dk-choice min-height 44px',
            '.dk-dialog-actions > .dk-button min-height 44px',
            '.dk-dialog-actions > .dk-button flex-grow 1',
        ];
        const pages = [
            '.dk-dialog padding-left 24px',
            '.dk-dialog .dk-input min-height 36px',
            '.dk-dialog .dk-choice min-height 36px',
            '.dk-dialog-actions > .dk-button min-height 36px',
            '.dk-dialog-actions > .dk-button flex-grow 0',
        ];
        expect(await read(content + DIALOG), 'on a content page').toEqual(pages);
        for (const [where, body] of [
            ['after a frame', frame() + DIALOG],
            [
                'after a frame, past its footer',
                `${frame()}<footer class="dk-footer"></footer>${DIALOG}`,
            ],
            ['before a frame', DIALOG + frame()],
            ['inside a frame', frame(DIALOG)],
            ['after a page that ends in a tab bar', tabbed() + DIALOG],
            ['before a page that ends in a tab bar', DIALOG + tabbed()],
            ['inside a page that ends in a tab bar', tabbed(DIALOG)],
            [
                'in a wrapper beside a frame, with the class that says so',
                `${frame()}<div>${DIALOG.replace('class="dk-dialog"', 'class="dk-dialog dk-dialog-app"')}</div>`,
            ],
        ] as const) {
            expect(await read(body), where).toEqual(apps);
        }
        for (const [where, body] of [
            ['in a wrapper beside a frame', `${frame()}<div>${DIALOG}</div>`],
            ['beside a wrapper that holds a frame', `<div>${frame()}</div>${DIALOG}`],
            ['after a picture of a frame', content + frame('', ' dk-picture') + DIALOG],
            ['before a picture of a frame', content + DIALOG + frame('', ' dk-picture')],
        ] as const) {
            expect(await read(body), where).toEqual(pages);
        }
    }
);

/** A picture of a frame with a bar, a body, a dock and a tab row, and of a page that ends in a tab bar. */
const PICTURED_SCREEN =
    `<div class="dk-picture" inert><div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">Round 3</h1></header>` +
    `<main class="dk-app-body" tabindex="0"><p>Ana leads.</p></main>` +
    `<section class="dk-app-dock" aria-label="Actions"><button type="button" class="dk-button dk-button-accent dk-button-tall">Save the round</button></section>` +
    `<nav class="dk-app-tabs dk-tabbar" aria-label="Sections"><ul><li><a href="#a" aria-current="page">Play</a></li><li><a href="#b">Games</a></li></ul></nav></div></div>` +
    `<div class="dk-tabbar-page dk-picture" inert><main><p>Games</p></main><nav class="dk-tabbar" aria-label="Places"><ul><li><a href="#a">Play</a></li></ul></nav></div>`;

test('gives a pictured frame drawn taller than what it holds the room in its body, its bars at its foot', async ({
    page,
}) => {
    await writePage(page, {
        width: 390,
        title: 'Pieces',
        css: '.dk-picture .dk-app { height: 40rem; }',
        body: contentPage(PICTURED_SCREEN),
    });
    // Measured to the frame's border, since the bars sit at its very foot.
    const foot = await page.locator('.dk-picture .dk-app').evaluate((frame) => {
        const last = frame.lastElementChild?.getBoundingClientRect();
        if (!last) throw new Error('expected the frame to hold its bars');
        const box = frame.getBoundingClientRect();
        return (
            box.bottom - Number.parseFloat(getComputedStyle(frame).borderBottomWidth) - last.bottom
        );
    });
    expect(Math.abs(foot)).toBeLessThanOrEqual(1);
});

for (const [width, height] of [
    [390, 800],
    [1280, 500],
] as const)
    test(`draws a pictured frame and a pictured page that ends in a tab bar at what they hold, their bars in place and clear of no safe area, ${String(width)} by ${String(height)}`, async ({
        page,
    }) => {
        await writePage(page, {
            width,
            height,
            title: 'Pieces',
            css: `:root { --dk-safe-top: ${String(SAFE.top)}px; --dk-safe-right: ${String(SAFE.right)}px; --dk-safe-bottom: ${String(SAFE.bottom)}px; --dk-safe-left: ${String(SAFE.left)}px; }`,
            body: contentPage(PICTURED_SCREEN),
        });
        const drawn = await page.evaluate(() =>
            [...document.querySelectorAll('.dk-app, .dk-tabbar-page')].map((picture) => {
                const box = picture.getBoundingClientRect();
                // Each row it holds, the toast's place left out, which floats over the body.
                const held = [...picture.children]
                    .filter(
                        (child) =>
                            !child.matches('.dk-app-toast') &&
                            getComputedStyle(child).display !== 'none'
                    )
                    .reduce((sum, child) => sum + child.getBoundingClientRect().height, 0);
                const last = picture.lastElementChild;
                const bar = picture.querySelector(':scope > .dk-app-bar');
                return {
                    kind: picture.className,
                    height: box.height,
                    held,
                    lastEnd: Math.round((last?.getBoundingClientRect().bottom ?? 0) - box.bottom),
                    lastPosition: last === null ? '' : getComputedStyle(last).position,
                    lastPad: last === null ? 0 : parseFloat(getComputedStyle(last).paddingBottom),
                    barPad: bar === null ? 0 : parseFloat(getComputedStyle(bar).paddingTop),
                };
            })
        );
        expect(drawn).toHaveLength(2);
        for (const picture of drawn) {
            const at = `${picture.kind}, ${String(width)} by ${String(height)}`;
            // As tall as what it holds, give or take its rows' gaps, and never the screen's height.
            expect(picture.height, at).toBeLessThan(height);
            expect(picture.height - picture.held, at).toBeGreaterThanOrEqual(-0.5);
            expect(picture.height - picture.held, at).toBeLessThan(32);
            // Its last row, the tab bar, ends at its foot, in its place rather than held to the
            // screen, with none of the room a phone keeps at its foot.
            expect(picture.lastEnd, at).toBe(0);
            expect(picture.lastPosition, at).toBe('static');
            expect(picture.lastPad, at).toBeLessThan(SAFE.bottom);
            expect(picture.barPad, at).toBeLessThan(SAFE.top);
        }
        // What a frame's body holds ends one padding above its foot, with no room left over for
        // lines a picture cannot scroll to. A tab bar's page spaces its own main.
        expect(
            Math.abs(await footRoom(page.locator('.dk-picture .dk-app > .dk-app-body'))),
            `the body, ${String(width)} by ${String(height)}`
        ).toBeLessThanOrEqual(1);
    });

test("fills the app body's column with a full button, its wrapped words centered, in either direction", async ({
    page,
    browserName,
}) => {
    // Twice the text size last, since Chromium keeps the setting for the rest of the page's life.
    for (const [width, doubling] of [
        [1280, false],
        [320, true],
    ] as const) {
        for (const dir of ['ltr', 'rtl'] as const) {
            await writePage(page, {
                width,
                title: 'Round 3',
                body: `<div class="dk-app" dir="${dir}"><header class="dk-app-bar"><h1 class="dk-app-title">Round 3</h1></header><main class="dk-app-body"><p>Ana leads.</p><button type="button" class="dk-button dk-button-accent dk-button-full" id="full">Continue the game with Ana, Ben and Cleo</button></main></div>`,
            });
            if (doubling) await doubled(page, browserName);
            expect(
                await page.evaluate(() => getComputedStyle(document.documentElement).fontSize),
                'the text size'
            ).toBe(doubling ? '32px' : '16px');
            const at = `${dir} at ${String(width)}px${doubling ? ', twice the text size' : ''}`;
            const drawn = await filling(page.locator('#full'));
            expect(drawn.width, at).toBeCloseTo(drawn.inner, 0);
            expect(drawn.off, at).toBeLessThan(1);
            if (doubling) expect(drawn.lines, at).toBeGreaterThan(1);
        }
    }
});

/**
 * A group of three sections, each a heading and a line, as the reference writes one: an `h2` under
 * the app bar's `h1`, or an `h3` under a heading that names the group.
 */
const group = (level: 'h2' | 'h3' = 'h2'): string =>
    `<div class="dk-sections" id="group">${['Scores', 'Players', 'Rules']
        .map(
            (name) =>
                `<section><${level}>${name}</${level}><p>What the round holds for ${name}.</p></section>`
        )
        .join('')}</div>`;

/** A frame whose body holds the pieces given. */
const holding = (held: string): string =>
    `<div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">Round 3</h1></header><main class="dk-app-body">${held}</main></div>`;

/** The three that space a group of sections alike, each holding the pieces given. */
const GROUP_HOLDERS = [
    ['a page', (held: string) => `<main class="dk-page">${held}</main>`],
    [
        'a band',
        (held: string) =>
            `<main class="dk-page"><section class="dk-band" aria-label="Rounds">${held}</section></main>`,
    ],
    ["an app's body", holding],
] as const;

/**
 * The gaps down the holder: before the group, between those of its sections that stand one under
 * another, and after it.
 */
const groupGaps = (page: Page) =>
    page.evaluate(() => {
        const edge = (selector: string) => {
            const found = document.querySelector(selector);
            if (!found) throw new Error(`expected ${selector} drawn`);
            return found.getBoundingClientRect();
        };
        const sections = [...document.querySelectorAll('#group > section')].map((section) =>
            section.getBoundingClientRect()
        );
        return {
            before: edge('#group').top - edge('#before').bottom,
            between: sections.slice(1).flatMap((section, index) => {
                const above = sections[index];
                return above && Math.abs(section.top - above.top) >= 1
                    ? [section.top - above.bottom]
                    : [];
            }),
            after: edge('#after').top - edge('#group').bottom,
        };
    });

test("stands a group of sections in a page, a band or an app's body a section's step from the pieces before and after it, a button too, as its sections stand apart", async ({
    page,
    browserName,
}) => {
    // Twice the text size last, since Chromium keeps the setting for the rest of the page's life.
    for (const [width, doubling, css] of [
        [1280, false, ''],
        [320, false, ''],
        [320, false, SPACED],
        [1280, true, ''],
        [320, true, ''],
    ] as const)
        for (const [holder, hold] of GROUP_HOLDERS)
            for (const [next, after] of [
                [
                    'a fieldset',
                    '<fieldset id="after"><legend>Theme</legend><p>Light or dark.</p></fieldset>',
                ],
                [
                    'a fieldset past a template',
                    '<template><p>Row</p></template><fieldset id="after"><legend>Theme</legend></fieldset>',
                ],
                [
                    'a fieldset past a hidden piece',
                    '<p hidden>Kept for later.</p><fieldset id="after"><legend>Theme</legend></fieldset>',
                ],
                ['a paragraph', '<p id="after">Ana leads the round.</p>'],
                [
                    'a button',
                    '<button type="button" class="dk-button" id="after">Start a round</button>',
                ],
                [
                    'a link button',
                    '<a class="dk-button" href="#rounds" id="after">See the rounds</a>',
                ],
                [
                    'a button past a hidden piece',
                    '<p hidden>Kept for later.</p><button type="button" class="dk-button" id="after">Start a round</button>',
                ],
                [
                    'a button past a closed dialog',
                    '<dialog class="dk-dialog"><p>Sure?</p></dialog><button type="button" class="dk-button" id="after">Start a round</button>',
                ],
            ] as const) {
                await writePage(page, {
                    width,
                    title: 'Round 3',
                    body: hold(`<p id="before">Ana leads the round.</p>${group()}${after}`),
                    css,
                });
                if (doubling) await doubled(page, browserName);
                const at = `${next} in ${holder} at ${String(width)}px${doubling ? ', twice the text size' : ''}${css ? ', wider text spacing' : ''}`;
                const step = await lengthOf(page, 'var(--dk-space-7)');
                const gaps = await groupGaps(page);
                for (const between of gaps.between) expect(between, at).toBeCloseTo(step, 0);
                expect(gaps.before, at).toBeCloseTo(step, 0);
                expect(gaps.after, at).toBeCloseTo(step, 0);
            }
});

/** A group written hidden, which the browser does not draw. */
const hiddenGroup = (): string => group().replace('id="group"', 'id="group" hidden');

const START = '<button type="button" class="dk-button" id="after">Start a round</button>';

/** A page's own rule that hides the piece marked gone, as a utility class such as Tailwind's does. */
const GONE = '#gone { display: none }';

const SECTION = '<section id="next"><h2>Rules</h2><p>Two decks.</p></section>';

for (const { kind, held, from, step, css = '', medium = 'screen' } of [
    {
        kind: 'a button after a group written hidden, a section before it, in a page',
        held: `<main class="dk-page"><section id="from"><h2>Scores</h2><p>Ana leads.</p></section>${hiddenGroup()}${START}</main>`,
        from: '#from',
        step: 'var(--dk-space-7)',
    },
    {
        kind: 'a button after a group written hidden, a section before it, in a band',
        held: `<main class="dk-page"><section class="dk-band" aria-label="Rounds"><section id="from"><h2>Scores</h2><p>Ana leads.</p></section>${hiddenGroup()}${START}</section></main>`,
        from: '#from',
        step: 'var(--dk-space-7)',
    },
    {
        kind: "a button after a group written hidden, a paragraph before it, in an app's body",
        held: holding(`<p id="from">Ana leads.</p>${hiddenGroup()}${START}`),
        from: '#from',
        step: 'var(--dk-space-4)',
    },
    {
        kind: 'a link hidden until focused after a group, once it takes focus, in a page',
        held: `<main class="dk-page"><p>Ana leads.</p>${group()}<a class="dk-hidden-until-focus" href="#rounds" id="after">Skip to the rounds</a><p>Round 3.</p></main>`,
        from: '#group',
        step: 'var(--dk-space-7)',
    },
    {
        kind: 'a section after a section hidden in print, on paper, a lead before them, in a page',
        held: `<main class="dk-page"><p class="dk-lead" id="from">Ana leads.</p><section class="dk-hidden-in-print"><h2>Scores</h2><p>Ana leads.</p></section>${SECTION.replace('id="next"', 'id="after"')}</main>`,
        from: '#from',
        step: 'var(--dk-space-7)',
        medium: 'print',
    },
    {
        kind: "a paragraph after a group hidden in print, on paper, in an app's body",
        held: holding(
            `<p id="from">Ana leads.</p>${group().replace('class="dk-sections"', 'class="dk-sections dk-hidden-in-print"')}<p id="after">Round 3.</p>`
        ),
        from: '#from',
        step: 'var(--dk-space-4)',
        medium: 'print',
    },
    {
        kind: "a paragraph after a group the page's own rule hides, in an app's body",
        held: holding(
            `<p id="from">Ana leads.</p>${group().replace('id="group"', 'id="gone"')}<p id="after">Round 3.</p>`
        ),
        from: '#from',
        step: 'var(--dk-space-4)',
        css: GONE,
    },
    {
        kind: "a section after a section the page's own rule hides, in a page",
        held: `<main class="dk-page"><p id="from">Ana leads.</p><section id="gone"><h2>Scores</h2><p>Ana leads.</p></section>${SECTION.replace('id="next"', 'id="after"')}</main>`,
        from: '#from',
        step: 'var(--dk-space-7)',
        css: GONE,
    },
    {
        kind: "a button after a group the page's own rule hides, in a page",
        held: `<main class="dk-page"><p id="from">Ana leads.</p>${group().replace('id="group"', 'id="gone"')}${START}</main>`,
        from: '#from',
        step: 'var(--dk-space-4)',
        css: GONE,
    },
] as const)
    test(`stands ${kind} the step from the piece in sight before it`, async ({ page }) => {
        await page.emulateMedia({ media: medium });
        await writePage(page, { width: 390, title: 'Round 3', body: held, css });
        if (kind.includes('focus')) await page.locator('#after').focus();
        const gap = await page.evaluate(
            (above) =>
                (document.querySelector('#after')?.getBoundingClientRect().top ?? Number.NaN) -
                (document.querySelector(above)?.getBoundingClientRect().bottom ?? Number.NaN),
            from
        );
        expect(gap).toBeCloseTo(await lengthOf(page, step), 0);
    });

test("stands each of two bare buttons after a group on a line of its own, the first a section's step below the group", async ({
    page,
}) => {
    await writePage(page, {
        width: 1280,
        title: 'Round 3',
        body: `<main class="dk-page"><p>Ana leads.</p>${group()}${START} <button type="button" class="dk-button" id="second">Skip a round</button></main>`,
    });
    const [after, second, drawn] = await Promise.all([
        box(page.locator('#after')),
        box(page.locator('#second')),
        box(page.locator('#group')),
    ]);
    expect(after.y - (drawn.y + drawn.height)).toBeCloseTo(
        await lengthOf(page, 'var(--dk-space-7)'),
        0
    );
    expect(second.y).toBeGreaterThanOrEqual(after.y + after.height);
});

test('keeps a full button after a group as wide as what holds it', async ({ page }) => {
    for (const [holder, hold] of GROUP_HOLDERS) {
        await writePage(page, {
            width: 390,
            title: 'Round 3',
            body: hold(
                `<p id="before">Ana leads.</p>${group()}<button type="button" class="dk-button dk-button-full" id="after">Start a round</button>`
            ),
        });
        const widths = await page.locator('#after').evaluate((button) => {
            const holder = button.parentElement;
            if (!holder) throw new Error('expected the button held');
            const style = getComputedStyle(holder);
            return {
                button: button.getBoundingClientRect().width,
                room:
                    holder.clientWidth -
                    Number.parseFloat(style.paddingLeft) -
                    Number.parseFloat(style.paddingRight),
            };
        });
        expect(widths.button, holder).toBeCloseTo(widths.room, 0);
    }
});

/** What can follow a group and leave it the last piece in sight, each with the media where it does. */
const ENDS = [
    ['last in what holds it', '', ['screen', 'print']],
    ['followed only by a hidden piece', '<p hidden>Kept for later.</p>', ['screen', 'print']],
    [
        'followed only by a closed dialog',
        '<dialog class="dk-dialog"><p>Sure?</p></dialog>',
        ['screen', 'print'],
    ],
    [
        'followed only by an empty live callout',
        '<div class="dk-callout" role="status" data-empty></div>',
        ['screen', 'print'],
    ],
    [
        'followed only by a piece hidden in print',
        '<p class="dk-hidden-in-print">Get in touch.</p>',
        ['print'],
    ],
] as const;

for (const [last, after, media] of ENDS)
    for (const medium of media)
        test(`keeps no step under a group of sections ${last} in an app's body, on ${medium === 'print' ? 'paper' : 'screen'}`, async ({
            page,
        }) => {
            await page.emulateMedia({ media: medium });
            await writePage(page, {
                width: 390,
                height: 500,
                title: 'Round 3',
                body: holding(`${LINES}${group()}${after}`),
            });
            // The body scrolls, so what it holds ends where its scroll height says, past the
            // body's own padding, and a margin under the group would lengthen it.
            const room = await page.locator('.dk-app-body').evaluate((body) => {
                const group = body.querySelector('#group');
                if (!group) throw new Error('expected the group drawn');
                const style = getComputedStyle(body);
                const end =
                    group.getBoundingClientRect().bottom -
                    body.getBoundingClientRect().top -
                    Number.parseFloat(style.borderTopWidth) +
                    body.scrollTop;
                return body.scrollHeight - end - Number.parseFloat(style.paddingBottom);
            });
            expect(Math.abs(room)).toBeLessThanOrEqual(1);
        });

for (const [holder, hold] of GROUP_HOLDERS.slice(0, 2))
    for (const [last, after, media] of ENDS.slice(1))
        for (const medium of media)
            test(`keeps no step under a group of sections ${last} in ${holder}, on ${medium === 'print' ? 'paper' : 'screen'}`, async ({
                page,
            }) => {
                await page.emulateMedia({ media: medium });
                const toFooter = async (held: string): Promise<number> => {
                    await writePage(page, {
                        width: 390,
                        title: 'Round 3',
                        body: `${hold(`<p>Ana leads the round.</p>${group()}${held}`)}<footer class="dk-footer" id="page-footer"><p>Game Table Tally</p></footer>`,
                    });
                    return page.evaluate(
                        () =>
                            (document.querySelector('#page-footer')?.getBoundingClientRect().top ??
                                Number.NaN) -
                            (document.querySelector('#group')?.getBoundingClientRect().bottom ??
                                Number.NaN)
                    );
                };
                const alone = await toFooter('');
                expect(await toFooter(after)).toBeCloseTo(alone, 0);
            });

test("stands a group of sections under the heading that names it at the flow's step, in an app's body as in a page", async ({
    page,
}) => {
    const under = async (body: string): Promise<number> => {
        await writePage(page, { width: 1280, title: 'Round 3', body });
        return page.evaluate(() => {
            const heading = document.querySelector('#before');
            const group = document.querySelector('#group');
            if (!heading || !group) throw new Error('expected the heading and the group drawn');
            return group.getBoundingClientRect().top - heading.getBoundingClientRect().bottom;
        });
    };
    const held = `<h2 id="before">This round</h2>${group('h3')}`;
    const inPage = await under(`<main class="dk-page">${held}</main>`);
    const inBody = await under(holding(held));
    expect(inBody).toBeCloseTo(inPage, 0);
    expect(inBody).toBeLessThan(await lengthOf(page, 'var(--dk-space-7)'));
});

test("keeps no step under a group of sections in an app's body on paper, where only a piece hidden in print follows it", async ({
    page,
}) => {
    await writePage(page, {
        width: 390,
        title: 'Round 3',
        body: holding(
            `<p>Ana leads the round.</p>${group()}<p class="dk-hidden-in-print">On screen alone.</p>`
        ),
    });
    await page.emulateMedia({ media: 'print' });
    // The body prints whole, so what it holds ends one padding above its foot.
    const room = await page.locator('.dk-app-body').evaluate((body) => {
        const held = body.querySelector('#group');
        if (!held) throw new Error('expected the group drawn');
        const style = getComputedStyle(body);
        return (
            body.getBoundingClientRect().bottom -
            Number.parseFloat(style.borderBottomWidth) -
            Number.parseFloat(style.paddingBottom) -
            held.getBoundingClientRect().bottom
        );
    });
    expect(Math.abs(room)).toBeLessThanOrEqual(1);
});
