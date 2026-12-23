import { expect, type Locator, type Page, test } from '@playwright/test';

import { themeScript } from '../src/theme.js';
import { servePage, tabKey } from './page.js';

/*
 * Where Tab goes after a press on plain text in a main content written as the reference shows it,
 * with a tabindex of -1: on from the press in every browser, where Chrome without the theme script
 * goes back to the main content's first control. The press still gives the main content focus, which
 * a page's code and the controls count on, and the skip link still leads to its first control. The
 * pages are served from a secure origin, since Chrome gives a page its brands, by which the script
 * knows it, only there. It runs in each engine, since each picks where Tab starts its own way, and
 * the blur that mends Chrome would send Tab to the top in the others.
 */

const SCRIPT = `<script>${themeScript}</script>`;
const SKIP = '<a class="dk-skip" href="#main-content">Skip to content</a>';

/** Paragraphs enough to scroll, each a line of plain text over a link. */
const WORDS = Array.from({ length: 40 }, (_, index) => {
    const at = String(index);
    return `<p id="words-${at}">Round ${at}</p><p><a href="#" id="link-${at}">Notes</a></p>`;
}).join('');

const mainOf = (inner: string) =>
    `<main id="main-content" tabindex="-1" class="dk-page">${inner}</main>`;
const MAIN = mainOf(WORDS);

const open = async (
    page: Page,
    body: string,
    { head = SCRIPT, script }: { head?: string; script?: string } = {}
) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await servePage(page, {
        title: 'Rounds',
        head,
        body,
        script: `${script ?? ''}\nwindow.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
};

const main = (page: Page) => page.locator('#main-content');
const words = (page: Page) => page.locator('#words-20');
const scrolled = (page: Page) => page.evaluate(() => window.scrollY);

/** Follows the skip link by keyboard, onto the main content. */
const skip = async (page: Page) => {
    await page.locator('.dk-skip').focus();
    await page.keyboard.press('Enter');
    await expect(main(page)).toBeFocused();
};

test('runs in a Chromium that gives a page its brands', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Chromium alone gives them');
    await open(page, MAIN);
    const brands = await page.evaluate(() =>
        (
            navigator as unknown as { userAgentData: { brands: { brand: string }[] } }
        ).userAgentData.brands.map(({ brand }) => brand)
    );
    expect(brands).toContain('Chromium');
});

/**
 * The ways a visitor presses plain text, what the page is around them, and the engine whose own
 * rule for one differs: Firefox keeps no place for a right press, and WebKit steps back a control
 * where the words are gone. The script leaves both as they are.
 */
const PRESSES: Record<
    string,
    { body?: string; press: (page: Page) => Promise<unknown>; not?: string }
> = {
    'a click': { press: (page) => words(page).click() },
    'a right press': {
        press: (page) => words(page).click({ button: 'right' }),
        not: 'firefox',
    },
    'a click once the skip link has given the main content focus': {
        press: async (page) => {
            await skip(page);
            await words(page).click();
        },
    },
    'a click inside an element with a tabindex around the main content': {
        body: `<div tabindex="-1"><a href="#" id="home">Home</a>${MAIN}</div>`,
        press: (page) => words(page).click(),
    },
    'a click on words the page then removes': {
        press: async (page) => {
            await words(page).click();
            await words(page).evaluate((pressed) => {
                pressed.remove();
            });
        },
        not: 'webkit',
    },
    'a click, and then the page focusing the main content': {
        press: async (page) => {
            await words(page).click();
            await main(page).evaluate((held) => {
                held.focus({ preventScroll: true });
            });
        },
    },
};

for (const [what, { body = MAIN, press, not }] of Object.entries(PRESSES))
    test(`goes on from the press by Tab and by Shift+Tab after ${what}`, async ({
        page,
        browserName,
    }) => {
        test.skip(browserName === not, 'the engine has a rule of its own here');
        for (const [key, next] of [
            [tabKey(browserName), 'link-20'],
            [`Shift+${tabKey(browserName)}`, 'link-19'],
        ] as const) {
            await open(page, SKIP + body);
            await press(page);
            // The press gives the main content focus, as it does without the script.
            await expect(main(page), key).toBeFocused();
            const before = await scrolled(page);
            expect(before).toBeGreaterThan(0);
            await page.keyboard.press(key);
            await expect(page.locator(`#${next}`), key).toBeFocused();
            expect(await scrolled(page), key).toBe(before);
        }
    });

test('goes on from a tap by Tab and by Shift+Tab', async ({ browser, browserName }) => {
    test.skip(browserName === 'firefox', 'Playwright emulates no phone in Firefox');
    const context = await browser.newContext({ hasTouch: true, isMobile: true });
    const page = await context.newPage();
    for (const [key, next] of [
        [tabKey(browserName), 'link-20'],
        [`Shift+${tabKey(browserName)}`, 'link-19'],
    ] as const) {
        await open(page, MAIN);
        await words(page).tap();
        await expect(main(page), key).toBeFocused();
        await page.keyboard.press(key);
        await expect(page.locator(`#${next}`), key).toBeFocused();
    }
    await context.close();
});

for (const [how, head] of [
    ['with the theme script', SCRIPT],
    ['with no script', ''],
] as const)
    test(`leads from the skip link to the main content and then its first control, ${how}`, async ({
        page,
        browserName,
    }) => {
        await open(page, SKIP + MAIN, { head });
        await skip(page);
        await page.keyboard.press(tabKey(browserName));
        await expect(page.locator('#link-0')).toBeFocused();
    });

test('leads from the skip link to the first control where the page scrolls a link elsewhere into view', async ({
    page,
    browserName,
}) => {
    await open(page, `${SKIP}${MAIN}<aside><a href="#" id="rail">Rules</a></aside>`);
    // A click first, so the skip link has to end what the press began.
    await words(page).click();
    await skip(page);
    // Chrome moves the place Tab starts from here too, once nothing has focus.
    await page.locator('#rail').evaluate((rail) => {
        rail.scrollIntoView({ block: 'nearest' });
    });
    await page.keyboard.press(tabKey(browserName));
    await expect(page.locator('#link-0')).toBeFocused();
});

test('goes on into the main content from a button that removes itself and focuses it', async ({
    page,
    browserName,
}) => {
    await open(
        page,
        SKIP + mainOf('<button type="button">Remove</button><a href="#" id="after">Next</a>'),
        {
            script: `document.querySelector('button').addEventListener('click', ({ currentTarget }) => {
    currentTarget.remove();
    document.querySelector('main').focus();
});`,
        }
    );
    await page.getByRole('button', { name: 'Remove' }).click();
    await expect(main(page)).toBeFocused();
    await page.keyboard.press(tabKey(browserName));
    await expect(page.locator('#after')).toBeFocused();
});

test('keeps focus on the main content for a Tab the page cancels, or one that moves no focus', async ({
    page,
    browserName,
}) => {
    await open(page, MAIN, {
        script: `document.addEventListener('keydown', (event) => {
    if (event.key === 'Tab' && !event.ctrlKey && !event.metaKey) event.preventDefault();
});`,
    });
    // Control and Command with Tab are the browser's and the system's own.
    const keys = browserName === 'chromium' ? ['Control+Tab', 'Meta+Tab'] : [];
    for (const key of [tabKey(browserName), ...keys]) {
        await words(page).click();
        await page.keyboard.press(key);
        await expect(main(page), key).toBeFocused();
    }
});

test('leaves a visitor who has clicked elsewhere where they are as a late moveFocus lands', async ({
    page,
}) => {
    await open(page, mainOf(`<button type="button" tabindex="0">Load</button>${WORDS}`), {
        script: `import { moveFocus } from './controls.js';
const from = document.querySelector('button');
window.land = () => moveFocus('link-3', { from });`,
    });
    await page.getByRole('button', { name: 'Load' }).click();
    await words(page).click();
    await page.evaluate(async () => {
        (window as unknown as { land: () => void }).land();
        // The request lands in the next frame, so it has by the second.
        for (let frame = 0; frame < 2; frame += 1)
            await new Promise((done) => requestAnimationFrame(done));
    });
    await expect(main(page)).toBeFocused();
});

for (const [what, press] of [
    ['a right press', { button: 'right' as const }],
    ['a Control-click', { modifiers: ['Control' as const] }],
] satisfies [string, Parameters<Locator['click']>[0]][])
    test(`leaves focus where ${what} outside a panel put it, as the page's code closes the panel`, async ({
        page,
    }) => {
        await open(
            page,
            mainOf(
                '<button type="button" class="dk-button" aria-controls="filters">Filter</button>' +
                    `<div id="filters" class="dk-panel" hidden><input aria-label="Player" /></div>${WORDS}`
            ),
            {
                script: `import { attachPanel } from './controls.js';
const { set } = attachPanel(document.querySelector('button'));
window.shut = () => set(false);`,
            }
        );
        await page.getByRole('button', { name: 'Filter' }).click();
        await page.getByRole('textbox', { name: 'Player' }).focus();
        await words(page).click(press);
        await page.evaluate(() => {
            (window as unknown as { shut: () => void }).shut();
        });
        await expect(page.locator('#filters')).toBeHidden();
        await expect(main(page)).toBeFocused();
    });

/*
 * Safari gives a pressed button no focus, so a widget's own main content takes it, and the controls
 * look an id up from where focus is. Were focus on nothing, each would find the page's heading of
 * the same id.
 */
for (const call of ['focusOnArrival', 'moveFocus'] as const)
    test(`lands ${call} by an id on a widget's own heading after a press on its button`, async ({
        page,
    }) => {
        await open(page, mainOf('<h2 id="title" tabindex="-1">Shop</h2><div id="widget"></div>'), {
            script: `import { ${call} } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = '<main tabindex="-1"><h2 id="title" tabindex="-1">Your list</h2><button type="button">Go</button></main>';
root.querySelector('button').addEventListener('click', () => ${call}('title'));`,
        });
        await page.getByRole('button', { name: 'Go' }).click();
        await expect(page.getByRole('heading', { name: 'Your list' })).toBeFocused();
    });

for (const [what, data] of [
    ['no userAgentData, as over plain HTTP', undefined],
    ['a userAgentData without brands', {}],
] as const)
    test(`leaves Tab to the browser, with no error, on a page with ${what}`, async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'chromium', 'the other engines have none, and run the rest here');
        const errors: string[] = [];
        page.on('pageerror', ({ message }) => errors.push(message));
        await page.addInitScript((given) => {
            Object.defineProperty(navigator, 'userAgentData', { value: given });
        }, data);
        await open(page, MAIN);
        await words(page).click();
        await page.keyboard.press('Tab');
        await expect(page.locator('#link-0')).toBeFocused();
        expect(errors).toEqual([]);
    });

test('lets a page answer the skip link itself, its address and its history unchanged', async ({
    page,
    browserName,
}) => {
    await open(page, SKIP + MAIN, {
        script: `document.querySelector('.dk-skip').addEventListener('click', (event) => {
    event.preventDefault();
    document.querySelector('#main-content').focus();
});`,
    });
    const place = () => page.evaluate(() => [location.href, history.length]);
    const before = await place();
    await skip(page);
    await page.keyboard.press(tabKey(browserName));
    await expect(page.locator('#link-0')).toBeFocused();
    expect(await place()).toEqual(before);
});
