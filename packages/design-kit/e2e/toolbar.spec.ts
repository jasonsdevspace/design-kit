import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { remote, tabBar, toolbar } from '../examples/examples.js';
import { FENCES, plainOf } from '../examples/fences.js';
import { expectNoFindings } from './audit.js';
import { capture, forceColors, frames, servePage, settle, sideways, tabKey } from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { textSize } from './text-size.js';

/*
 * A toolbar as the reference writes it, over a remote screen, in every engine: its tools in one row
 * from 40rem of its own width, each as wide as its words with the state's words at the row's end,
 * and one button under that, which opens the same tools in the same order as a sheet at the
 * window's foot over a scrim. The arrow keys move among the tools in the row and in the sheet, a
 * tool's panel opens over the sheet and keeps it open, and Escape, Done and Close hand focus back
 * to the tool with the sheet still open, then to the button. The sheet closes as focus leaves it
 * and on a tap on its scrim, a tool or the button pressed in control gives control back, and a
 * phone turned with the sheet open keeps it inside the window. Nothing scrolls sideways or is cut
 * off at any width, under text spacing and, in Chromium, at twice the text size. It fills a flex
 * row, a centered grid and a float's 20rem, keeps its own height in design-kit's column pages, and
 * in a page's own column outside Firefox, has no audit findings in either theme, and keeps its
 * state at the inline end right to left. On a touch screen a tap on words outside a tool's panel
 * leaves focus where it lands, and a tap on a second tool in the sheet opens its panel with focus
 * on that tool. The sheet closes at once in every engine. In Chromium, the row's tools stay still
 * as the toolbar narrows and its list folds away, and what a screen reader is given and forced
 * colors.
 */

const TOOLBAR = renderToStaticMarkup(toolbar);

/** The reference's remote screen with the toolbar as its first child and a status line as its last. */
const CONSOLE = renderToStaticMarkup(remote)
    .replace(
        '<div class="dk-remote dk-look dk-look-dark">',
        `<div class="dk-remote dk-look dk-look-dark" id="pc">${TOOLBAR}`
    )
    .replace(
        /<\/div>$/,
        '<div class="dk-visually-hidden screen-status" role="log" aria-relevant="additions"></div></div>'
    );

const ATTACH = plainOf('toolbar').js.replace(
    '@jasonsdevspace/design-kit/controls',
    './controls.js'
);

/** The reference's script that puts the remote screen in full screen. */
const FULL = FENCES.find(
    ({ language, code }) => language === 'js' && code.includes('requestFullscreen')
)?.code;
if (FULL === undefined) throw new Error('the reference shows no script for full screen');

const SCRIPT = `${ATTACH}
import { attachRemoteScreen } from './controls.js';
window.sent = [];
attachRemoteScreen(document.querySelector('.dk-remote'), {
    onKey: (key) => window.sent.push(key),
    onPointer: () => undefined,
    status: document.querySelector('.screen-status'),
});
${FULL}
window.ready = true;`;

/** A content page with the console and a link after it. */
const PAGE = `<main class="dk-page">${CONSOLE}<p><a href="#after" id="after">After the console</a></p></main>`;

const open = async (
    page: Page,
    width: number,
    {
        height = 800,
        css = '',
        dir,
        theme = 'light',
        body = PAGE,
        script = SCRIPT,
    }: {
        readonly height?: number;
        readonly css?: string;
        readonly dir?: 'rtl';
        readonly theme?: 'light' | 'dark';
        readonly body?: string;
        readonly script?: string;
    } = {}
) => {
    await page.setViewportSize({ width, height });
    await servePage(page, { title: 'Office PC', theme, body, script, css, ...(dir && { dir }) });
    await page.waitForFunction(() => 'ready' in window);
};

const list = (page: Page) => page.locator('.dk-toolbar-tools');
const fold = (page: Page) => page.getByRole('button', { name: 'Tools', exact: true });

/** The ids of the popovers open, outermost first. */
const opened = (page: Page) =>
    page.evaluate(() => [...document.querySelectorAll(':popover-open')].map(({ id }) => id));

/** Opens the sheet from its button and waits for its rise to end. */
const openSheet = async (page: Page) => {
    await fold(page).click();
    await expect.poll(() => opened(page)).toEqual(['pc-tools']);
    await settle(list(page));
};

/** The tools' words in order, as the tree gives them. */
const names = (page: Page) =>
    page
        .getByRole('toolbar', { name: 'Tools for Office PC' })
        .getByRole('button')
        .allTextContents();

/** Each tool drawn, with its box and whether it is as wide as its words. */
const tools = (page: Page) =>
    list(page).evaluate((element) =>
        [...element.querySelectorAll<HTMLElement>(':scope > button')]
            .filter((tool) => tool.getBoundingClientRect().width > 0)
            .map((tool) => {
                const { top, width } = tool.getBoundingClientRect();
                const before = tool.style.width;
                tool.style.width = 'max-content';
                const words = tool.getBoundingClientRect().width;
                tool.style.width = before;
                return { name: tool.textContent, top, width, words };
            })
    );

/** The toolbar's content box, its fold button's box and its state's box. */
const boxes = (page: Page) =>
    page.locator('.dk-toolbar').evaluate((bar) => {
        const style = getComputedStyle(bar);
        const { left, right } = bar.getBoundingClientRect();
        const rect = (selector: string) => {
            const { top, bottom, left, right, width } = bar
                .querySelector(selector)
                ?.getBoundingClientRect() ?? { top: 0, bottom: 0, left: 0, right: 0, width: 0 };
            return { top, bottom, left, right, width };
        };
        return {
            start: left + Number.parseFloat(style.paddingLeft),
            end: right - Number.parseFloat(style.paddingRight),
            fold: rect('.dk-toolbar-fold'),
            state: rect('.dk-toolbar-state'),
        };
    });

/** The list a frame after it closes or folds away: whether it is open, drawn or moving. */
const closing = (page: Page) =>
    list(page).evaluate(async (element) => {
        await new Promise(requestAnimationFrame);
        return {
            open: element.matches(':popover-open'),
            display: getComputedStyle(element).display,
            moving: element.getAnimations().length > 0,
        };
    });

test('draws the tools in one row from 40rem, each as wide as its words, the state at the end, and moves among them by the arrows', async ({
    page,
}) => {
    await open(page, 1024);
    const drawn = await tools(page);
    expect(drawn.map(({ name }) => name)).toEqual(await names(page));
    expect(new Set(drawn.map(({ top }) => Math.round(top))).size).toBe(1);
    for (const { name, width, words } of drawn) expect(width, name).toBeCloseTo(words, 0);
    const { fold: button, state, end } = await boxes(page);
    expect(button.width).toBe(0);
    expect(state.right).toBeCloseTo(end, 0);
    expect(await sideways(page)).toBe(0);
    await page.getByRole('button', { name: 'Paste' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: 'Shortcuts' })).toBeFocused();
    expect(
        await list(page).evaluate(
            (element) => element.querySelectorAll(':scope > button[tabindex="0"]').length
        )
    ).toBe(1);
});

for (const width of [320, 360, 390])
    test(`folds the tools behind one button at ${String(width)} pixels, and opens the same tools in the same order as a sheet at the window's foot over a scrim`, async ({
        page,
    }) => {
        await open(page, 1024);
        const row = await names(page);
        await open(page, width);
        expect(await tools(page)).toEqual([]);
        const { fold: button, state } = await boxes(page);
        expect(button.width).toBeGreaterThan(0);
        expect(state.left).toBeGreaterThan(button.right);
        expect(state.top).toBeLessThan(button.bottom);
        expect(state.bottom).toBeGreaterThan(button.top);
        expect(await sideways(page)).toBe(0);
        await openSheet(page);
        const sheet = await list(page).boundingBox();
        expect((sheet?.y ?? 0) + (sheet?.height ?? 0)).toBeCloseTo(800, 0);
        expect(await names(page)).toEqual(row);
        expect(
            await list(page).evaluate(
                (element) => getComputedStyle(element, '::backdrop').backgroundColor
            )
        ).not.toBe('rgba(0, 0, 0, 0)');
        expect(await sideways(page)).toBe(0);
    });

test('takes Tab from its button into the sheet, and the arrows down the sheet', async ({
    page,
    browserName,
}) => {
    await open(page, 360);
    await openSheet(page);
    await fold(page).focus();
    // The roving stop is placed a frame after the sheet opens.
    await frames(page);
    await page.keyboard.press(tabKey(browserName));
    await expect(page.getByRole('button', { name: 'Paste' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('button', { name: 'Shortcuts' })).toBeFocused();
});

test("opens a tool's panel over the sheet and keeps both open as its field is typed in", async ({
    page,
}) => {
    await open(page, 360);
    await openSheet(page);
    await page.getByRole('button', { name: 'Paste' }).click();
    expect(await opened(page)).toEqual(['pc-tools', 'pc-paste']);
    const panel = await page.locator('#pc-paste').evaluate((element) => {
        const { top, bottom, left, right } = element.getBoundingClientRect();
        const over = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        return {
            on: over?.closest('[popover]')?.id,
            inside: top >= 0 && left >= 0 && right <= innerWidth && bottom <= innerHeight,
        };
    });
    expect(panel).toEqual({ on: 'pc-paste', inside: true });
    await page.locator('#pc-text').click();
    await page.keyboard.type('hello');
    expect(await opened(page)).toEqual(['pc-tools', 'pc-paste']);
});

test('hands focus to the tool on Escape in its panel with the sheet kept open, then to the button on Escape in the sheet', async ({
    page,
}) => {
    await open(page, 360);
    await openSheet(page);
    await page.getByRole('button', { name: 'Paste' }).click();
    await page.locator('#pc-text').focus();
    await page.keyboard.press('Escape');
    await expect.poll(() => opened(page)).toEqual(['pc-tools']);
    await expect(page.getByRole('button', { name: 'Paste' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect.poll(() => opened(page)).toEqual([]);
    await expect(fold(page)).toBeFocused();
});

for (const { tool, close } of [
    { tool: 'Power', close: 'Done' },
    { tool: 'Paste', close: 'Close' },
])
    test(`hands focus to ${tool} on Enter on its panel's ${close}, with the sheet kept open`, async ({
        page,
    }) => {
        await open(page, 360);
        await openSheet(page);
        await page.getByRole('button', { name: tool, exact: true }).click();
        await page.locator('.dk-popover:popover-open').getByRole('button', { name: close }).focus();
        await page.keyboard.press('Enter');
        await expect.poll(() => opened(page)).toEqual(['pc-tools']);
        await expect(page.getByRole('button', { name: tool, exact: true })).toBeFocused();
    });

test('closes the sheet as focus moves to the screen, and on a tap on its scrim', async ({
    page,
}) => {
    await open(page, 360);
    await openSheet(page);
    await page.getByRole('button', { name: 'Paste' }).focus();
    await page.locator('.dk-remote-screen').focus();
    await expect.poll(() => opened(page)).toEqual([]);
    await openSheet(page);
    const sheet = await list(page).boundingBox();
    await page.mouse.click(180, (sheet?.y ?? 0) / 2);
    await expect.poll(() => opened(page)).toEqual([]);
});

test('gives control back and opens the sheet or the panel as Tools or a tool is pressed in control, sending no key', async ({
    page,
}) => {
    const held = () =>
        page.locator('.dk-remote').evaluate((part) => part.hasAttribute('data-control'));
    const sent = () => page.evaluate(() => (window as unknown as { sent: unknown[] }).sent.length);
    await open(page, 360);
    await page.locator('.dk-remote-screen').click();
    expect(await held()).toBe(true);
    await fold(page).click();
    await expect.poll(() => opened(page)).toEqual(['pc-tools']);
    expect(await held()).toBe(false);
    expect(await sent()).toBe(0);
    await open(page, 1024);
    await page.locator('.dk-remote-screen').click();
    expect(await held()).toBe(true);
    await page.getByRole('button', { name: 'Paste' }).click();
    await expect.poll(() => opened(page)).toEqual(['pc-paste']);
    expect(await held()).toBe(false);
    expect(await sent()).toBe(0);
});

test('keeps the sheet open inside the window as a phone turns, and hands focus to the tool in the row on Escape', async ({
    page,
}) => {
    await open(page, 390, { height: 844 });
    await openSheet(page);
    await page.getByRole('button', { name: 'Paste' }).focus();
    await page.setViewportSize({ width: 844, height: 390 });
    await frames(page);
    expect(await opened(page)).toEqual(['pc-tools']);
    const sheet = await list(page).evaluate((element) => {
        const { top, bottom } = element.getBoundingClientRect();
        return top >= 0 && bottom <= innerHeight + 0.5;
    });
    expect(sheet).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(() => opened(page)).toEqual([]);
    await expect(page.getByRole('button', { name: 'Paste' })).toBeFocused();
    expect(new Set((await tools(page)).map(({ top }) => Math.round(top))).size).toBe(1);
    expect(await sideways(page)).toBe(0);
});

for (const scale of [1, 2])
    for (const width of [320, 768, 1280, 1600])
        test(`scrolls nothing sideways and cuts no tool off at ${String(width)} pixels and ${String(scale)} times the text size, with and without text spacing${scale === 2 ? ' @no-webkit @no-firefox' : ''}`, async ({
            page,
        }) => {
            for (const css of ['', SPACED]) {
                const at = css ? 'spaced' : 'plain';
                await open(page, width, { css });
                await textSize(page, scale);
                await frames(page);
                const folded = (await boxes(page)).fold.width > 0;
                if (scale === 2 && width === 1280) expect(folded, at).toBe(true);
                if (width === 1600) expect(folded, at).toBe(false);
                expect(await sideways(page), at).toBe(0);
                expect(await cutOff(page, '.dk-toolbar button'), at).toEqual([]);
                if (folded) {
                    await openSheet(page);
                    expect(await sideways(page), at).toBe(0);
                    expect(await cutOff(page, '.dk-toolbar-tools > button'), at).toEqual([]);
                    const inside = await list(page).evaluate((element) => {
                        const { top, bottom } = element.getBoundingClientRect();
                        return top >= 0 && bottom <= innerHeight + 0.5;
                    });
                    expect(inside, at).toBe(true);
                }
            }
        });

/** A page holding the toolbar alone, in the holder given. */
const held = (holder: string) => `<main class="dk-page">${holder}</main>`;

for (const width of [1280, 360])
    test(`fills a flex row beside an aside, a centered grid and a float's 20rem at ${String(width)} pixels`, async ({
        page,
    }) => {
        const measure = () =>
            page.locator('.dk-toolbar').evaluate((bar) => {
                const holder = bar.parentElement?.getBoundingClientRect().width ?? 0;
                const aside = bar.previousElementSibling?.getBoundingClientRect().width ?? 0;
                const gap = Number.parseFloat(
                    getComputedStyle(bar.parentElement ?? bar).columnGap || '0'
                );
                return {
                    width: bar.getBoundingClientRect().width,
                    rest: holder - (aside ? aside + gap : 0),
                    rem: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
                    folded:
                        (bar.querySelector('.dk-toolbar-fold')?.getBoundingClientRect().width ??
                            0) > 0,
                };
            });
        await open(page, width, {
            body: held(
                `<div style="display: flex; gap: 16px"><aside style="width: 200px">Aside</aside>${TOOLBAR}</div>`
            ),
            script: `${ATTACH}\nwindow.ready = true;`,
        });
        const row = await measure();
        expect(row.width).toBeCloseTo(row.rest, 0);
        expect(row.folded).toBe(width === 360);
        await open(page, width, {
            body: held(`<div style="display: grid; place-items: center">${TOOLBAR}</div>`),
            script: `${ATTACH}\nwindow.ready = true;`,
        });
        const grid = await measure();
        expect(grid.width).toBeCloseTo(grid.rest, 0);
        await open(page, width, {
            body: held(`<div style="float: left">${TOOLBAR}</div>`),
            script: `${ATTACH}\nwindow.ready = true;`,
        });
        const float = await measure();
        expect(float.width).toBeCloseTo(Math.min(20 * float.rem, width - 64), 0);
        expect(float.folded).toBe(true);
    });

/** The toolbar's height beside the height of what it holds, at a short screen's 600 pixels. */
const heights = async (page: Page, body: string) => {
    await open(page, 390, { height: 600, body, script: `${ATTACH}\nwindow.ready = true;` });
    return page.locator('.dk-toolbar').evaluate((bar) => {
        const { top, height } = bar.getBoundingClientRect();
        const drawn = [...bar.children].map((child) => child.getBoundingClientRect().bottom);
        return { height, content: Math.max(...drawn) - top };
    });
};

const TAB_BAR = renderToStaticMarkup(tabBar);

for (const [name, body] of [
    [
        'a tab bar page',
        `<div class="dk-tabbar-page">${TOOLBAR}<main class="dk-app-body"><h1>Office PC</h1></main>${TAB_BAR}</div>`,
    ],
    [
        'a page that ends in a footer',
        `<div class="dk-footer-page">${TOOLBAR}<main><h1>Office PC</h1></main><footer>Footer</footer></div>`,
    ],
] as const)
    test(`keeps the height of what it holds as a child of ${name}`, async ({ page }) => {
        const { height, content } = await heights(page, body);
        expect(height).toBeCloseTo(content, 0);
    });

test("keeps the height of what it holds in a page's own flex column @no-firefox", async ({
    page,
}) => {
    // Firefox reads no max-content in a maximum height, Bugzilla 1672559, so it grows the toolbar there.
    const { height, content } = await heights(
        page,
        `<div style="display: flex; flex-direction: column; min-height: 100dvh">${TOOLBAR}<p>After</p></div>`
    );
    expect(height).toBeCloseTo(content, 0);
});

for (const theme of ['light', 'dark'] as const)
    test(`has no audit findings in the row or in the open sheet, in the ${theme} theme`, async ({
        page,
    }) => {
        await open(page, 1024, { theme });
        await expectNoFindings(page, { include: '.dk-toolbar', at: 'in the row' });
        await open(page, 360, { theme });
        await openSheet(page);
        await expectNoFindings(page, { include: '.dk-toolbar', at: 'in the sheet' });
    });

test('keeps the state at the inline end right to left', async ({ page }) => {
    await open(page, 1024, { dir: 'rtl' });
    const { state, start } = await boxes(page);
    expect(state.left).toBeCloseTo(start, 0);
    expect(await sideways(page)).toBe(0);
});

/** What Chromium's accessibility tree gives the element the selector finds. */
const given = async (page: Page, selector: string) => {
    const session = await page.context().newCDPSession(page);
    const { nodes } = await session.send('Accessibility.getFullAXTree');
    const { root } = await session.send('DOM.getDocument');
    const { nodeId } = await session.send('DOM.querySelector', { nodeId: root.nodeId, selector });
    const { node } = await session.send('DOM.describeNode', { nodeId });
    const own = nodes.find(({ backendDOMNodeId }) => backendDOMNodeId === node.backendNodeId);
    await session.detach();
    return own?.properties?.find(({ name }) => name === 'expanded')?.value.value as unknown;
};

const TOOLS = `
  - button "Paste"
  - button "Shortcuts"
  - button "Drive"
  - button "Power"
  - button "Choose computer"
  - button "Full screen" [pressed=false]`;

test('gives a screen reader the button, collapsed and then expanded, and the toolbar by its name with its tools in order @no-webkit @no-firefox', async ({
    page,
}) => {
    await open(page, 360);
    const bar = page.locator('.dk-toolbar');
    await expect(bar).toMatchAriaSnapshot('- button "Tools"\n- paragraph: Good signal. No drive.');
    expect(await given(page, '.dk-toolbar-fold')).toBe(false);
    await openSheet(page);
    await expect(bar).toMatchAriaSnapshot(
        `- button "Tools"\n- toolbar "Tools for Office PC":${TOOLS}`
    );
    expect(await given(page, '.dk-toolbar-fold')).toBe(true);
    await open(page, 1024);
    await expect(bar).toMatchAriaSnapshot(
        `- toolbar "Tools for Office PC":${TOOLS}\n- paragraph: Good signal. No drive.`
    );
});

/** Whether the pixel on an element's top edge differs from the one just above it, in a picture. */
const edgeDrawn = async (page: Page, shot: Buffer, part: Locator) => {
    const rect = await part.boundingBox();
    if (rect === null) throw new Error('expected the part drawn');
    return page.evaluate(
        async ({ data, x, y }) => {
            const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
            const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext('2d');
            context?.drawImage(image, 0, 0);
            const at = (top: number) => [...(context?.getImageData(x, top, 1, 1).data ?? [])];
            return at(y).join() !== at(y - 3).join();
        },
        {
            data: shot.toString('base64'),
            x: Math.round(rect.x + rect.width / 2),
            y: Math.ceil(rect.y),
        }
    );
};

test('draws every tool, Tools and the sheet with an edge in forced colors, and the open Tools on the selection @no-webkit @no-firefox', async ({
    page,
}) => {
    await open(page, 1024);
    await forceColors(page);
    const row = await capture(page);
    for (const name of ['Paste', 'Shortcuts', 'Drive', 'Power', 'Choose computer'])
        expect(await edgeDrawn(page, row, page.getByRole('button', { name }))).toBe(true);
    await open(page, 360);
    await forceColors(page);
    const closed = await fold(page).evaluate(
        (element) => getComputedStyle(element).backgroundColor
    );
    await openSheet(page);
    await page.mouse.move(0, 0);
    const sheet = await capture(page);
    expect(await edgeDrawn(page, sheet, fold(page))).toBe(true);
    expect(await edgeDrawn(page, sheet, list(page))).toBe(true);
    expect(await edgeDrawn(page, sheet, page.getByRole('button', { name: 'Paste' }))).toBe(true);
    expect(
        await fold(page).evaluate((element) => getComputedStyle(element).backgroundColor)
    ).not.toBe(closed);
});

test.describe('on a touch screen', () => {
    test.use({ hasTouch: true });

    for (const width of [1024, 360])
        test(`leaves focus where a tap on plain words outside puts it as a tool's panel closes, at ${String(width)} pixels`, async ({
            page,
        }) => {
            await open(page, width);
            if (width < 640) await openSheet(page);
            await page.getByRole('button', { name: 'Drive' }).click();
            await page.locator('#pc-drive').getByRole('button', { name: 'Done' }).focus();
            const words = await page.getByRole('heading', { name: 'Office PC' }).boundingBox();
            await page.touchscreen.tap((words?.x ?? 0) + 10, (words?.y ?? 0) + 10);
            await expect.poll(() => opened(page)).toEqual([]);
            await frames(page);
            await expect(page.locator('#pc-tools > [popovertarget="pc-drive"]')).not.toBeFocused();
            if (width < 640) await expect(fold(page)).not.toBeFocused();
        });

    test("opens a second tool's panel on a tap with the first one open in the sheet, and keeps focus on the second tool", async ({
        page,
    }) => {
        await open(page, 360);
        await openSheet(page);
        await page.getByRole('button', { name: 'Drive' }).tap();
        await page.locator('#pc-drive').getByRole('button', { name: 'Done' }).focus();
        await page.getByRole('button', { name: 'Paste' }).tap();
        await expect.poll(() => opened(page)).toEqual(['pc-tools', 'pc-paste']);
        await frames(page);
        await expect(page.getByRole('button', { name: 'Paste' })).toBeFocused();
    });
});

test('closes the sheet at once in every engine', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, 360);
    await openSheet(page);
    await page.keyboard.press('Escape');
    expect(await closing(page)).toEqual({ open: false, display: 'none', moving: false });
});

test('keeps the row still as the toolbar narrows and its list folds away @no-webkit @no-firefox', async ({
    page,
}) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, 1024);
    await page.setViewportSize({ width: 360, height: 800 });
    expect(await closing(page)).toEqual({ open: false, display: 'none', moving: false });
});
