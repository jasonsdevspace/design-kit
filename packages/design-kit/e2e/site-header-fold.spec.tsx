import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { siteHeaderTools } from '../examples/examples.js';
import {
    box,
    contrast,
    folding,
    frames,
    groundOf,
    lengthOf,
    servePage,
    sideways,
    style,
    tabKey,
} from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { textSize } from './text-size.js';

/*
 * A site header that folds, by dk-site-header-fold, as each engine draws it: its pages behind their
 * button under 40rem and in view from there, and a header without the class with its pages in view
 * down to 20rem. The open list is inside the screen, each page a thumb tall and the current one
 * marked, scrolling in itself on a short screen, right to left, under the wider spacing and at a
 * larger text size too, with no audit findings in either theme. With script off it closes on
 * Escape, on a tap outside and on a second press, and one left open as a phone turns keeps its ground
 * and its place inside the screen until it closes. The theme switch's list and the pages' list are
 * never open together. What the fold shares with a header under 20rem is held beside it, in the
 * specs for the page chrome, the attach functions, paper, a dark part and a shadow root.
 */

const NAMES = ['Tokens', 'Controls', 'App pieces', 'Layouts', 'Page chrome', 'Explainer pieces'];
const CURRENT = 'Page chrome';

/** The reference's header with its tools, holding as many pages as wrap onto lines of their own. */
const PLAIN = renderToStaticMarkup(
    <>
        {siteHeaderTools}
        <main className="dk-page">
            <h1>{CURRENT}</h1>
            <p id="words">Keep score for any card game.</p>
            <p>
                <a href="#words">How it works</a>
            </p>
        </main>
    </>
).replace(
    /(<ul class="dk-pills"[^>]*>).*?(<\/ul>)/s,
    `$1${NAMES.map(
        (name) =>
            `<li><a class="dk-pill" href="#words"${name === CURRENT ? ' aria-current="page"' : ''}>${name}</a></li>`
    ).join('')}$2`
);
const FOLDED = folding(PLAIN);

/** The page's script, as a site attaches its switch and its pages. */
const ATTACH = `import { attachSitePages, attachThemeSwitch } from './controls.js';
attachThemeSwitch(document.querySelector('.dk-site-header-tools'));
attachSitePages(document.querySelector('.dk-site-pages-button'));
window.ready = true;`;

const open = async (
    page: Page,
    {
        width,
        height = 844,
        body = FOLDED,
        ...options
    }: {
        readonly width: number;
        readonly height?: number;
        readonly body?: string;
        readonly css?: string;
        readonly theme?: 'light' | 'dark';
        readonly dir?: 'ltr' | 'rtl';
    }
) => {
    await page.setViewportSize({ width, height });
    await servePage(page, { title: CURRENT, body, script: ATTACH, ...options });
    await page.waitForFunction(() => 'ready' in window);
    return partsOf(page);
};

/** The header's parts, the pages' button and list and the theme switch's. */
const partsOf = (page: Page) => {
    const theme = page.locator('.dk-site-header-tools > .dk-theme-switch');
    return {
        button: page.locator('.dk-site-pages-button'),
        list: page.locator('.dk-site-header .dk-pills'),
        links: page.locator('.dk-site-header .dk-pill'),
        theme: theme.locator('.dk-theme-switch-button'),
        choices: theme.locator('.dk-theme-switch-choices'),
    };
};

/** What holds of an open list wherever it opens: under its button, inside the screen and whole. */
const heldOpen = async (page: Page, where: string) => {
    const { button, list, links, theme } = partsOf(page);
    await expect(list, where).toBeVisible();
    await frames(page);
    const [held, drawn] = await Promise.all([box(button), box(list)]);
    const screen = page.viewportSize() ?? { width: 0, height: 0 };
    expect(drawn.y, where).toBeGreaterThanOrEqual(held.y + held.height);
    // Flush with the button at its start, or at its end where the list has no room from its start.
    const off = [held.x - drawn.x, held.x + held.width - (drawn.x + drawn.width)].map(Math.abs);
    expect(Math.min(...off), where).toBeLessThanOrEqual(1);
    expect(drawn.x, where).toBeGreaterThanOrEqual(0);
    expect(drawn.x + drawn.width, where).toBeLessThanOrEqual(screen.width);
    expect(drawn.y + drawn.height, where).toBeLessThanOrEqual(screen.height);
    await expect(links).toHaveCount(NAMES.length);
    let above = Number.NEGATIVE_INFINITY;
    for (const link of await links.all()) {
        const { y, height } = await box(link);
        expect(height, where).toBeGreaterThanOrEqual(44);
        // One page to a line.
        expect(y, where).toBeGreaterThanOrEqual(above);
        above = y + height;
    }
    // The button is a pill a thumb tall, as the switch's is.
    expect(held.height, where).toBeGreaterThanOrEqual(44);
    expect(await style(button, 'border-top-left-radius'), where).toEqual(
        await style(theme, 'border-top-left-radius')
    );
    expect(await cutOff(page, '.dk-site-header .dk-pill'), where).toEqual([]);
    expect(await sideways(page), where).toBe(0);
};

test('puts the pages behind their button under 40rem with the class, and draws them in the header from there', async ({
    page,
}) => {
    for (const width of [320, 390, 639, 640, 768]) {
        const { button, links } = await open(page, { width });
        const folded = width < 640;
        const at = `${String(width)}px`;
        const header = page.locator('.dk-site-header');
        await expect(button, at).toBeVisible({ visible: folded });
        await expect(links).toHaveCount(NAMES.length);
        const drawn = await box(header);
        for (const link of await links.all()) {
            await expect(link, at).toBeVisible({ visible: !folded });
            if (folded) continue;
            // In the header, on its own rows, rather than over the page.
            const { y, height } = await box(link);
            expect(y, at).toBeGreaterThanOrEqual(drawn.y);
            expect(y + height, at).toBeLessThanOrEqual(drawn.y + drawn.height);
        }
        // Less room across while it folds, so the brand, the switch and the button share a row.
        const gap = await lengthOf(page, `var(--dk-space-${folded ? '3' : '5'})`);
        expect(await style(header, 'column-gap'), at).toEqual({ 'column-gap': `${String(gap)}px` });
        expect(await sideways(page), at).toBe(0);
    }
});

test('leaves a header without the class with its pages in view from 20rem and its room across', async ({
    page,
}) => {
    for (const width of [300, 319, 320, 390, 639]) {
        const { button, links } = await open(page, { width, body: PLAIN });
        const folded = width < 320;
        const at = `${String(width)}px`;
        await expect(button, at).toBeVisible({ visible: folded });
        for (const link of await links.all())
            await expect(link, at).toBeVisible({ visible: !folded });
        expect(await style(page.locator('.dk-site-header'), 'column-gap'), at).toEqual({
            'column-gap': `${String(await lengthOf(page, 'var(--dk-space-5)'))}px`,
        });
    }
});

test('takes at least two lines of pages off a header on a phone', async ({ page }) => {
    for (const width of [320, 390]) {
        await open(page, { width, body: PLAIN });
        const header = page.locator('.dk-site-header');
        const before = (await box(header)).height;
        await open(page, { width });
        expect((await box(header)).height, `${String(width)}px`).toBeLessThanOrEqual(
            before - 2 * 44
        );
    }
});

test('opens the list inside the screen, each page a thumb tall and the current one marked, and scrolls it in itself on a short screen', async ({
    page,
}) => {
    for (const [width, height] of [
        [320, 844],
        [390, 844],
        [568, 320],
    ] as const) {
        const { button, list, links } = await open(page, { width, height });
        const at = `${String(width)} by ${String(height)}`;
        await button.click();
        await heldOpen(page, at);
        // The current page stands apart by its ground and its weight.
        const look = (name: string) =>
            style(links.filter({ hasText: name }), 'background-color', 'font-weight');
        const [current, other] = [await look(CURRENT), await look('Layouts')];
        expect(current['background-color'], at).not.toBe(other['background-color']);
        expect(Number(current['font-weight']), at).toBeGreaterThan(Number(other['font-weight']));
        const scrolls = await list.evaluate(
            (element) => element.scrollHeight > element.clientHeight
        );
        expect(scrolls, at).toBe(height === 320);
        // The last page comes into the list's own view, with the page under it left where it is.
        await links.last().focus();
        await frames(page);
        const [frame, last] = await Promise.all([box(list), box(links.last())]);
        expect(last.y, at).toBeGreaterThanOrEqual(frame.y);
        expect(last.y + last.height, at).toBeLessThanOrEqual(frame.y + frame.height);
        expect(await page.evaluate(() => window.scrollY), at).toBe(0);
    }
});

test('opens the list right to left and under the wider spacing, on a phone', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const)
        for (const css of ['', SPACED])
            for (const width of [320, 390]) {
                const { button } = await open(page, { width, dir, css });
                await button.click();
                await heldOpen(page, `${dir} at ${String(width)}px${css ? ', spaced' : ''}`);
            }
});

test(
    'folds at twice the text size on a screen under 40rem of it',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        // The first is folded by either rule and the second by the class alone.
        for (const width of [390, 768]) {
            const { button } = await open(page, { width });
            await textSize(page, 2);
            await button.click();
            await heldOpen(page, `${String(width)}px`);
        }
    }
);

for (const theme of ['light', 'dark'] as const)
    test(`has no audit findings with the list open in the ${theme} theme`, async ({ page }) => {
        for (const width of [320, 390]) {
            const { button, list } = await open(page, { width, theme });
            // The switch as it draws attached follows the system, so the page's theme is set again.
            await page.evaluate((to) => {
                document.documentElement.dataset['theme'] = to;
            }, theme);
            await button.click();
            await expect(list).toBeVisible();
            const { violations } = await new AxeBuilder({ page }).analyze();
            expect(
                violations.map(({ id }) => id),
                `${String(width)}px`
            ).toEqual([]);
        }
    });

test('closes with script off on Escape, on a tap outside and on a second press, Escape leaving focus on the button', async ({
    browser,
    browserName,
}) => {
    const context = await browser.newContext({
        javaScriptEnabled: false,
        viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await servePage(page, { title: CURRENT, body: FOLDED });
    const { button, list } = partsOf(page);
    await expect(button).toBeVisible();
    await expect(list).toBeHidden();
    // By the keyboard, closed from the button and from a page in the list.
    for (const stops of [0, 2]) {
        await button.focus();
        await page.keyboard.press('Enter');
        await expect(list).toBeVisible();
        for (let step = 0; step < stops; step += 1) await page.keyboard.press(tabKey(browserName));
        if (stops > 0) await expect(button).not.toBeFocused();
        await page.keyboard.press('Escape');
        await expect(list).toBeHidden();
        await expect(button).toBeFocused();
    }
    await button.click();
    await expect(list).toBeVisible();
    await page.mouse.click(20, 700);
    await expect(list).toBeHidden();
    await button.click();
    await expect(list).toBeVisible();
    await button.click();
    await expect(list).toBeHidden();
    await context.close();
});

for (const { what, body, from, to } of [
    { what: 'that folds', body: FOLDED, from: [390, 844], to: [844, 390] },
    { what: 'without the class', body: PLAIN, from: [300, 640], to: [640, 300] },
] as const)
    test(`keeps an open list on its own ground as a phone turns with script off, in a header ${what}, and draws its pages in the header once it closes`, async ({
        browser,
    }) => {
        const context = await browser.newContext({ javaScriptEnabled: false });
        const page = await context.newPage();
        for (const theme of ['light', 'dark'] as const)
            for (const part of ['', 'dk-look dk-look-dark'])
                for (const close of ['Escape', 'a tap outside']) {
                    const at = `${theme}${part ? ' in a dark part' : ''}, closed by ${close}`;
                    await page.setViewportSize({ width: from[0], height: from[1] });
                    await servePage(page, {
                        title: CURRENT,
                        body: body.replace(/<header.*<\/header>/s, `<div class="${part}">$&</div>`),
                        theme,
                    });
                    const { button, list, links } = partsOf(page);
                    await button.click();
                    await expect(list, at).toBeVisible();
                    const look = () => style(list, 'background-color', 'color', 'border-top-width');
                    const before = await look();
                    await page.setViewportSize({ width: to[0], height: to[1] });
                    await expect(button, at).toBeHidden();
                    await expect(list, at).toBeVisible();
                    // The ground, the words' color and the edge it opened with, which cover the page.
                    expect(await look(), at).toEqual(before);
                    expect(await groundOf(list), at).toBe(before['background-color']);
                    expect(
                        contrast(before['color'] ?? '', before['background-color'] ?? ''),
                        at
                    ).toBeGreaterThanOrEqual(4.5);
                    const drawn = await box(list);
                    expect(drawn.x, at).toBeGreaterThanOrEqual(0);
                    expect(drawn.y, at).toBeGreaterThanOrEqual(0);
                    expect(drawn.x + drawn.width, at).toBeLessThanOrEqual(to[0]);
                    expect(drawn.y + drawn.height, at).toBeLessThanOrEqual(to[1]);
                    // One page to a line.
                    let above = Number.NEGATIVE_INFINITY;
                    for (const link of await links.all()) {
                        const { y, height } = await box(link);
                        expect(y, at).toBeGreaterThanOrEqual(above);
                        above = y + height;
                    }
                    if (close === 'Escape') await page.keyboard.press('Escape');
                    // Beside the list, wherever the engine leaves it once its button is gone.
                    else await page.mouse.click(to[0] / 2, to[1] - 10);
                    // Closed, the pages are in the header, on no ground of the list's own.
                    await expect(list, at).toHaveCSS('position', 'static');
                    const header = await box(page.locator('.dk-site-header'));
                    for (const link of await links.all()) {
                        const { y, height } = await box(link);
                        expect(y, at).toBeGreaterThanOrEqual(header.y);
                        expect(y + height, at).toBeLessThanOrEqual(header.y + header.height);
                    }
                }
        await context.close();
    });

test("never holds the theme switch's list and the pages' list open together, by pointer and by keyboard", async ({
    page,
    browserName,
}) => {
    const { button, list, theme, choices } = await open(page, { width: 390 });
    const tab = tabKey(browserName);
    const only = async (shown: 'pages' | 'theme' | 'neither', when: string) => {
        await expect(list, when).toBeVisible({ visible: shown === 'pages' });
        await expect(choices, when).toBeVisible({ visible: shown === 'theme' });
    };
    // By pointer, each over the other.
    await theme.click();
    await only('theme', 'the switch pressed');
    await button.click();
    await only('pages', 'the pages pressed after the switch');
    await theme.click();
    await only('theme', 'the switch pressed after the pages');
    await page.keyboard.press('Escape');
    await only('neither', 'closed by Escape');
    // By keyboard, the pages' button after the switch's open list, then back.
    await theme.focus();
    await page.keyboard.press('Enter');
    await only('theme', 'the switch opened by Enter');
    for (let step = 0; step < 4; step += 1) {
        await page.keyboard.press(tab);
        if (await button.evaluate((own) => own === document.activeElement)) break;
    }
    await expect(button).toBeFocused();
    await page.keyboard.press('Enter');
    await only('pages', 'the pages opened by Enter');
    await page.keyboard.press(`Shift+${tab}`);
    await expect(theme).toBeFocused();
    await page.keyboard.press('Enter');
    await only('theme', 'the switch opened by Enter after the pages');
});
