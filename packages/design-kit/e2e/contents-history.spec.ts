import { expect, type Page, test } from '@playwright/test';

import { frames, servePage } from './page.js';

/*
 * Where a page with a contents list comes to rest as the visitor moves on in the middle of a
 * press's smooth scroll. Chrome drops the place it is to go to next unless something measures the
 * page as the hash changes, so nothing here may measure it for the list. Playwright's trace does at
 * every step, so it is off for this file, which is why these tests stand apart from the list's
 * others, and each lets frames go by before it reads where the page is.
 */

test.use({ trace: 'off' });

const WORDS = `<p>${'A round of the game, scored by every player. '.repeat(60)}</p>`.repeat(4);

const NAMES = ['One', 'Two', 'Three'];

const BODY =
    '<main id="main-content" tabindex="-1" class="dk-page"><h1>Rounds</h1>' +
    '<p class="dk-lead">How a night of cards is scored.</p>' +
    '<nav class="dk-contents" id="contents" tabindex="-1" aria-labelledby="contents-name">' +
    '<div class="dk-contents-list"><p class="dk-eyebrow" id="contents-name">On this page</p>' +
    `<ul role="list">${NAMES.map((name) => `<li><a href="#${name}">${name}</a></li>`).join('')}` +
    `</ul></div></nav>${WORDS}` +
    NAMES.map((name) => `<section><h2 id="${name}">${name}</h2>${WORDS}</section>`).join('') +
    '</main>';

const SMOOTH = ':root { scroll-behavior: smooth; }';

const open = async (page: Page, css = SMOOTH): Promise<void> => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await servePage(page, {
        title: 'Rounds',
        theme: 'light',
        css,
        body: BODY,
        script: `import { attachContents } from './controls.js';
window.held = new AbortController();
attachContents(document.querySelector('.dk-contents'), { signal: window.held.signal });
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await frames(page);
};

const press = (page: Page, name: string): Promise<void> =>
    page.locator('.dk-contents').getByRole('link', { name, exact: true }).click();

const scrolled = (page: Page): Promise<number> => page.evaluate(() => Math.round(scrollY));

/** Where the page comes to rest, once it has stood still for a quarter of a second. */
const rest = async (page: Page): Promise<number> => {
    await page.evaluate(
        () =>
            new Promise<void>((done) => {
                let last = scrollY;
                let since = performance.now();
                const look = () => {
                    if (scrollY !== last) {
                        last = scrollY;
                        since = performance.now();
                    }
                    if (performance.now() - since > 250) done();
                    else requestAnimationFrame(look);
                };
                look();
            })
    );
    return scrolled(page);
};

/** Waits until a scroll is under way, away from where it began. */
const underWay = (page: Page, from: number): Promise<void> =>
    expect.poll(async () => Math.abs((await scrolled(page)) - from)).toBeGreaterThan(20);

const marked = (page: Page): Promise<string[]> =>
    page.locator('.dk-contents a[aria-current]').allTextContents();

/** Scrolls the page at once, as a visitor does who then reads there. */
const readAt = async (page: Page, top: number): Promise<void> => {
    await page.evaluate((to) => {
        scrollTo({ top: to, behavior: 'instant' });
    }, top);
    await rest(page);
};

// Each of these goes wrong in Chrome with no help from the list.

test('goes back to where the visitor was as Back lands in the middle of a smooth scroll', async ({
    page,
}) => {
    await open(page);
    await press(page, 'Three');
    await underWay(page, 0);
    await page.goBack();
    await frames(page, 6);
    expect(await rest(page)).toBe(0);
    expect(await marked(page)).toEqual([]);
});

test('goes back partway down the page as Back lands in the middle of a smooth scroll', async ({
    page,
}) => {
    await open(page);
    await readAt(page, 900);
    await press(page, 'Three');
    await underWay(page, 900);
    await page.goBack();
    await frames(page, 6);
    expect(await rest(page)).toBe(900);
});

test('goes on to the section as Forward lands in the middle of the scroll back', async ({
    page,
}) => {
    await open(page);
    await press(page, 'Three');
    const there = await rest(page);
    await page.goBack();
    await underWay(page, there);
    await page.goForward();
    await frames(page, 6);
    expect(Math.abs((await rest(page)) - there)).toBeLessThanOrEqual(1);
    expect(await marked(page)).toEqual(['Three']);
});

test('goes back to the section before, left on the way there, as Back lands after a second press', async ({
    page,
}) => {
    await open(page);
    await press(page, 'Two');
    await underWay(page, 0);
    await press(page, 'Three');
    await frames(page, 6);
    await page.goBack();
    await frames(page, 6);
    await rest(page);
    await expect(page.locator('#Two')).toBeInViewport();
    expect(await marked(page)).toEqual(['Two']);
});

test('goes back to where a wheel had the page as a link was pressed', async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
        document.querySelector('.dk-contents')?.addEventListener('click', () => {
            document.body.dataset['left'] = String(Math.round(scrollY));
        });
    });
    await page.mouse.move(900, 400);
    await page.mouse.wheel(0, 900);
    await underWay(page, 0);
    await press(page, 'Three');
    await frames(page, 6);
    await page.goBack();
    await frames(page, 6);
    const left = Number(await page.locator('body').getAttribute('data-left'));
    expect(left).toBeGreaterThan(0);
    expect(Math.abs((await rest(page)) - left)).toBeLessThanOrEqual(1);
});

test('marks the section a visitor scrolls to by hand just after Back', async ({ page }) => {
    await open(page);
    const one = await page
        .locator('#One')
        .evaluate((heading) => heading.getBoundingClientRect().top + scrollY);
    await press(page, 'Three');
    await underWay(page, 0);
    await page.goBack();
    await frames(page, 2);
    await page.mouse.move(900, 400);
    await page.mouse.wheel(0, one);
    await rest(page);
    await expect(page.locator('#One')).toBeInViewport();
    await expect.poll(() => marked(page)).toEqual(['One']);
});

// Each of these goes right without the list, and the list leaves it so.

for (const [where, top] of [
    ['to the top', 0],
    ['partway down', 900],
] as const)
    test(`goes back ${where} once the smooth scroll has ended`, async ({ page }) => {
        await open(page);
        await readAt(page, top);
        await press(page, 'Three');
        await rest(page);
        await page.goBack();
        await frames(page, 6);
        expect(await rest(page)).toBe(top);
        expect(await marked(page)).toEqual([]);
    });

for (const [what, css, reducedMotion] of [
    ['with no smooth scrolling', '', 'no-preference'],
    ['for a visitor who asks for reduced motion', SMOOTH, 'reduce'],
] as const)
    test(`goes back and on again ${what}`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion });
        await open(page, css);
        await readAt(page, 900);
        await press(page, 'Three');
        await frames(page, 6);
        const there = await scrolled(page);
        await page.goBack();
        await frames(page, 6);
        expect(await scrolled(page)).toBe(900);
        await page.goForward();
        await frames(page, 6);
        expect(await scrolled(page)).toBe(there);
        expect(await marked(page)).toEqual(['Three']);
    });

test('leaves a page that restores its own scroll to it', async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
        history.scrollRestoration = 'manual';
        const put = window.scrollTo.bind(window);
        window.scrollTo = ((to: ScrollToOptions) => {
            document.body.dataset['put'] = 'true';
            put(to);
        }) as typeof window.scrollTo;
    });
    await press(page, 'Three');
    await underWay(page, 0);
    await page.goBack();
    await frames(page, 6);
    await rest(page);
    expect(await page.locator('body').getAttribute('data-put')).toBeNull();
});

test('moves nothing once taken down', async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
        const put = window.scrollTo.bind(window);
        window.scrollTo = ((to: ScrollToOptions) => {
            document.body.dataset['put'] = 'true';
            put(to);
        }) as typeof window.scrollTo;
        // Taken down as Back lands, before the frame that would put the page back.
        window.navigation.addEventListener('currententrychange', ({ navigationType }) => {
            if (navigationType === 'traverse')
                (window as unknown as { held: AbortController }).held.abort();
        });
    });
    await press(page, 'Three');
    await underWay(page, 0);
    await page.goBack();
    await frames(page, 6);
    await rest(page);
    expect(await page.locator('body').getAttribute('data-put')).toBeNull();
});
