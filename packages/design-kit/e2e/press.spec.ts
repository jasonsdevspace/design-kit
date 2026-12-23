import { expect, type Page, test } from '@playwright/test';

import { themeScript } from '../src/theme.js';
import { servePage, tabKey, writePage } from './page.js';

/*
 * What the theme script does to a press: a page's main content written as the reference shows it,
 * with a tabindex of -1, takes no focus from a press on its plain text, so Tab goes on from the
 * press rather than from the top of the main content, and it still takes focus from the skip link
 * and from a click's own handler. A widget's main content in a shadow root is left alone. It runs in
 * each engine, since each picks what a press focuses, and where Tab starts, its own way.
 */

const SCRIPT = `<script>${themeScript}</script>`;
const SKIP = '<a class="dk-skip" href="#main-content">Skip to content</a>';

/** Paragraphs enough to scroll, each a line of plain text over a link. */
const WORDS = Array.from(
    { length: 40 },
    (_, at) => `<p id="words-${String(at)}">Round ${String(at)}</p><p><a href="#">Notes</a></p>`
).join('');

const MAIN = `<main id="main-content" tabindex="-1" class="dk-page">${WORDS}</main>`;

const open = (page: Page, body: string) => writePage(page, { height: 600, title: 'Rounds', body });

/** The middle of the first word of a paragraph, once the page has scrolled to it. */
const wordAt = async (page: Page, id = 'words-20') => {
    const words = page.locator(`#${id}`);
    await words.scrollIntoViewIfNeeded();
    const drawn = await words.boundingBox();
    if (!drawn) throw new Error(`expected ${id} to be drawn`);
    return { x: drawn.x + 12, y: drawn.y + drawn.height / 2 };
};

const tabindexOf = (page: Page) => page.locator('main').getAttribute('tabindex');

/** Notes the main content's tabindex, in the page, as each event given reaches the window. */
const noteAt = (page: Page, ...types: string[]) =>
    page.evaluate((names) => {
        const noted: (string | null)[] = [];
        Object.assign(window, { noted });
        for (const name of names)
            window.addEventListener(name, () => {
                noted.push(document.querySelector('main')?.getAttribute('tabindex') ?? null);
            });
    }, types);
const noted = (page: Page) =>
    page.evaluate(() => (window as unknown as { noted: (string | null)[] }).noted);

for (const [where, skipped] of [
    ['', false],
    [' once the skip link has given the main content focus', true],
] as const)
    test(`goes on by Tab from a click on plain text, with the page where it was${where}`, async ({
        page,
        browserName,
    }) => {
        await open(page, SCRIPT + SKIP + MAIN);
        if (skipped) {
            await page.locator('.dk-skip').focus();
            await page.keyboard.press('Enter');
            await expect(page.locator('main')).toBeFocused();
        }
        const { x, y } = await wordAt(page);
        const before = await page.evaluate(() => window.scrollY);
        expect(before).toBeGreaterThan(0);
        await page.mouse.click(x, y);
        await page.keyboard.press(tabKey(browserName));
        await expect(page.locator('#words-20 + p > a')).toBeFocused();
        expect(await page.evaluate(() => window.scrollY)).toBe(before);
        await page.mouse.click(x, y);
        await page.keyboard.press(`Shift+${tabKey(browserName)}`);
        await expect(page.locator('#words-19 + p > a')).toBeFocused();
    });

test('gives the tabindex back by the click, and while a press is held', async ({ page }) => {
    await open(page, SCRIPT + MAIN);
    const { x, y } = await wordAt(page);
    await noteAt(page, 'mousedown', 'mouseup', 'click');
    await page.mouse.click(x, y);
    expect(await noted(page)).toEqual([null, '-1', '-1']);
    await page.mouse.down();
    // The press is held, so only the task after it can have given the tabindex back.
    await expect.poll(() => tabindexOf(page)).toBe('-1');
    // Dragged past the window's edge and let go there, with the words between them selected.
    await page.mouse.move(-20, y + 60, { steps: 4 });
    await page.mouse.up();
    expect(await tabindexOf(page)).toBe('-1');
    expect(await page.evaluate(() => String(getSelection()).trim())).not.toBe('');
});

test('gives the tabindex back by the click of a tap', async ({ browser, browserName }) => {
    test.skip(browserName === 'firefox', 'Playwright emulates no phone in Firefox');
    const context = await browser.newContext({ hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await open(page, SCRIPT + MAIN);
    const { x, y } = await wordAt(page);
    await noteAt(page, 'mousedown', 'mouseup', 'click');
    await page.touchscreen.tap(x, y);
    await expect.poll(() => noted(page)).toEqual([null, '-1', '-1']);
    await context.close();
});

test("leaves a click's own handler to focus the main content, or to take its tabindex away", async ({
    page,
}) => {
    await open(
        page,
        `${SCRIPT}<main id="main-content" tabindex="-1"><button type="button">Remove</button></main>`
    );
    const button = page.getByRole('button', { name: 'Remove' });
    await page.evaluate(() => {
        const main = document.querySelector('main');
        main?.querySelector('button')?.addEventListener('click', ({ currentTarget }) => {
            (currentTarget as Element).remove();
            main.focus();
        });
    });
    await button.click();
    await expect(page.locator('main')).toBeFocused();
    // A handler that runs in the press's own task, as a tap's click does, takes it away for good.
    await page.evaluate(async () => {
        const main = document.querySelector('main');
        if (!main) throw new Error('expected the main content');
        for (const type of ['mousedown', 'mouseup'])
            main.dispatchEvent(new MouseEvent(type, { bubbles: true }));
        main.removeAttribute('tabindex');
        await new Promise((done) => setTimeout(done, 20));
    });
    expect(await tabindexOf(page)).toBeNull();
});

test('leaves alone a press the page cancels and any other tabindex', async ({ page }) => {
    const cases = {
        'a press the page cancels': [
            `<main tabindex="-1" onmousedown="event.preventDefault()"><p id="words">Words</p></main>`,
            'main',
            '-1',
        ],
        'a main content that is a stop': [
            '<main tabindex="0"><p id="words">Words</p></main>',
            'main',
            '0',
        ],
        'a section': [
            '<main><section tabindex="-1"><p id="words">Words</p></section></main>',
            'section',
            '-1',
        ],
    } as const;
    for (const [what, [body, holder, value]] of Object.entries(cases)) {
        await open(page, SCRIPT + body);
        await page.evaluate((selector) => {
            const held = document.querySelector(selector);
            window.addEventListener('mousedown', () => {
                document.documentElement.dataset['seen'] = held?.getAttribute('tabindex') ?? 'none';
            });
        }, holder);
        const { x, y } = await wordAt(page, 'words');
        await page.mouse.click(x, y);
        await expect(page.locator('html'), what).toHaveAttribute('data-seen', value);
        await expect(page.locator(holder), what).toHaveAttribute('tabindex', value);
        // A place the page made to take focus still takes it from a press.
        if (!what.includes('cancels')) await expect(page.locator(holder), what).toBeFocused();
    }
    // A value the page sets during the press is the page's.
    await open(page, SCRIPT + MAIN);
    await page.evaluate(() => {
        window.addEventListener('mousedown', () => {
            document.querySelector('main')?.setAttribute('tabindex', '0');
        });
    });
    const { x, y } = await wordAt(page);
    await page.mouse.click(x, y);
    expect(await tabindexOf(page)).toBe('0');
});

test('goes back no further by Tab where an element around the main content has a tabindex', async ({
    page,
    browserName,
}) => {
    await open(page, `${SCRIPT}<div tabindex="-1"><a href="#" id="home">Home</a>${MAIN}</div>`);
    const { x, y } = await wordAt(page);
    await page.mouse.click(x, y);
    await expect(page.locator('main')).toBeFocused();
    await page.keyboard.press(tabKey(browserName));
    await expect(page.locator('main a:focus')).toHaveCount(1);
});

test("leaves focus where a right press outside a panel put it, as the page's code closes the panel", async ({
    page,
}) => {
    await servePage(page, {
        title: 'Rounds',
        head: SCRIPT,
        body: `<main tabindex="-1"><button type="button" class="dk-button" aria-controls="filters">Filter</button><div id="filters" class="dk-panel" hidden><input aria-label="Player" /></div><p id="words">Words</p></main>`,
        script: `import { attachPanel } from './controls.js';
const { set } = attachPanel(document.querySelector('button'));
Object.assign(window, { ready: true, shut: () => set(false) });`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.getByRole('button', { name: 'Filter' }).click();
    await page.getByRole('textbox', { name: 'Player' }).focus();
    await page.locator('#words').click({ button: 'right' });
    await page.evaluate(() => {
        (window as unknown as { shut: () => void }).shut();
    });
    await expect(page.locator('#filters')).toBeHidden();
    await expect(page.locator('main')).toBeFocused();
});

/** A widget's own main content, in an open shadow root inside the page's. */
const WIDGET =
    '<main id="home" tabindex="-1"><h2 id="title" tabindex="-1">Your list</h2>' +
    '<p id="words">Words</p><button type="button">Go</button></main>';

test("leaves a widget's own main content alone, and takes the page's around it out of the press", async ({
    page,
}) => {
    await open(
        page,
        `${SCRIPT}<main tabindex="-1"><div id="widget"><p id="slotted">In</p></div></main>`
    );
    await page.evaluate((widget) => {
        const main = document.querySelector('main');
        const root = document.querySelector('#widget')?.attachShadow({ mode: 'open' });
        if (!root) throw new Error('expected the widget');
        root.innerHTML = `${widget}<slot></slot>`;
        const seen: (string | null | undefined)[][] = [];
        Object.assign(window, { seen });
        window.addEventListener('mousedown', () => {
            seen.push(
                [main, root.querySelector('main')].map((held) => held?.getAttribute('tabindex'))
            );
        });
    }, WIDGET);
    // Words the widget draws itself, then words the page hands it through a slot.
    for (const id of ['words', 'slotted']) {
        const { x, y } = await wordAt(page, id);
        await page.mouse.click(x, y);
    }
    expect(await page.evaluate(() => (window as unknown as { seen: unknown }).seen)).toEqual([
        [null, '-1'],
        [null, '-1'],
    ]);
    await expect(page.locator('main').first()).toHaveAttribute('tabindex', '-1');
});

/*
 * Safari gives a pressed button no focus, so the widget's main content takes it, and the controls
 * look an id up from where focus is. Were its tabindex taken off for the press, each would find the
 * page's heading of the same id.
 */
for (const call of ['focusOnArrival', 'moveFocus'] as const)
    test(`lands ${call} by an id on the widget's own heading after a press on its button`, async ({
        page,
    }) => {
        await servePage(page, {
            title: 'Shop',
            head: SCRIPT,
            body: '<main tabindex="-1"><h2 id="title" tabindex="-1">Shop</h2><div id="widget"></div></main>',
            script: `import { ${call} } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = ${JSON.stringify(WIDGET)};
root.querySelector('button').addEventListener('click', () => ${call}('title'));
window.ready = true;`,
        });
        await page.waitForFunction(() => 'ready' in window);
        await page.getByRole('button', { name: 'Go' }).click();
        await expect(page.getByRole('heading', { name: 'Your list' })).toBeFocused();
    });

for (const [how, script] of [
    ['with the theme script', SCRIPT],
    ['with no script', ''],
] as const)
    test(`leads from the skip link to the main content and then its first control, ${how}`, async ({
        page,
        browserName,
    }) => {
        await open(page, script + SKIP + MAIN);
        await page.locator('.dk-skip').focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('main')).toBeFocused();
        await page.keyboard.press(tabKey(browserName));
        await expect(page.locator('main a').first()).toBeFocused();
    });

test('lets a page answer the skip link itself, its address and its history unchanged', async ({
    page,
    browserName,
}) => {
    await open(
        page,
        `${SCRIPT}${SKIP}${MAIN}<script>
            document.querySelector('.dk-skip').addEventListener('click', function (event) {
                event.preventDefault();
                document.querySelector('#main-content').focus();
            });
        </script>`
    );
    const place = () => page.evaluate(() => [location.href, history.length]);
    const before = await place();
    await page.locator('.dk-skip').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
    await page.keyboard.press(tabKey(browserName));
    await expect(page.locator('main a').first()).toBeFocused();
    expect(await place()).toEqual(before);
});
