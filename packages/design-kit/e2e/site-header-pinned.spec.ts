import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

import { box, forceColors, frames, ORIGIN, servePage, style, tabKey } from './page.js';
import { SPACED } from './spacing.js';
import { doubled } from './text-size.js';

/*
 * A site header the page pins, as a browser draws it: at the top of the screen while a long page
 * scrolls, and a header without the class scrolling away, an in-page link and a page opened at one
 * landing the part clear of it, Tab and Shift+Tab never leaving focus under it with six pages on a
 * phone, or with those pages behind their button, whose open list stays under it as the page
 * scrolls, the room it keeps following it under text spacing or the header letting go, scrolling
 * with the page on a phone at twice the text size and under 20rem, the skip link drawn over it,
 * --dk-sticky-top worked out once on the root, a header in a picture left where it is drawn, the
 * room before the script and after its teardown, right to left, forced colors and no audit
 * findings.
 */

const THREE = ['Home', 'About', 'Open the app'];
const SIX = ['Home', 'Projects', 'Writing', 'Talks', 'About', 'Contact'];
const LONG_BRAND = 'The Weekly Scorekeeper of Card Nights';
const SECTIONS = 8;
const NOTES = 4;

/** A site header as the reference writes it, with the pages and brand given. */
const siteHeader = (
    pages: readonly string[],
    {
        brand = 'Scorekeeper',
        pinned = true,
        fold = false,
    }: { readonly brand?: string; readonly pinned?: boolean; readonly fold?: boolean }
): string =>
    `<header class="dk-site-header${pinned ? ' dk-site-header-pinned' : ''}${fold ? ' dk-site-header-fold' : ''}">` +
    '<a class="dk-site-brand" href="/"><svg class="dk-site-mark" aria-hidden="true" focusable="false" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="currentColor"></rect></svg>' +
    `${brand}</a><nav aria-label="Site"><button type="button" class="dk-button dk-site-pages-button" popovertarget="site-pages">Pages</button>` +
    `<ul class="dk-pills" role="list" id="site-pages" popover="">${pages
        .map(
            (name, index) =>
                `<li><a class="dk-pill" href="/${index === 0 ? '' : `${name.toLowerCase().replaceAll(' ', '-')}/`}"${index === 0 ? ' aria-current="page"' : ''}>${name}</a></li>`
        )
        .join('')}</ul></nav></header>`;

/** A long page of sections, each with a heading and a link in each note, and a list of them first. */
const sections = (): string =>
    `<nav aria-label="Contents"><ul>${Array.from(
        { length: SECTIONS },
        (_, index) => `<li><a href="#s${String(index + 1)}">Section ${String(index + 1)}</a></li>`
    ).join('')}</ul></nav>` +
    Array.from({ length: SECTIONS }, (_, index) => {
        const n = String(index + 1);
        return (
            `<section id="s${n}" aria-labelledby="h${n}"><h2 id="h${n}">Section ${n}</h2>` +
            '<p>A round of the game, scored by every player at the table.</p>'.repeat(2) +
            Array.from(
                { length: NOTES },
                (_, note) =>
                    `<p>A note on round ${n}, <a href="#n${n}-${String(note + 1)}">note ${String(note + 1)}</a>.</p>`
            ).join('') +
            '</section>'
        );
    }).join('');

/** The page's last link. */
const LAST = `#n${String(SECTIONS)}-${String(NOTES)}`;

/** What the page's script does: attach the header, or nothing. */
const ATTACH = `import { attachSiteHeader } from './controls.js';
window.detach = attachSiteHeader(document.querySelector('.dk-site-header-pinned'));
window.ready = true;`;
const NOTHING = 'window.ready = true;';

/** A long page under a header of the pages given, served with the kit's controls. */
const open = async (
    page: Page,
    {
        width = 390,
        height = 844,
        pages = THREE,
        brand,
        pinned = true,
        fold = false,
        attach = true,
        css = '',
        dir,
        theme = 'light',
        before = '',
    }: {
        readonly width?: number;
        readonly height?: number;
        readonly pages?: readonly string[];
        readonly brand?: string;
        readonly pinned?: boolean;
        readonly fold?: boolean;
        readonly attach?: boolean;
        readonly css?: string;
        readonly dir?: 'ltr' | 'rtl';
        readonly theme?: 'light' | 'dark';
        readonly before?: string;
    } = {}
): Promise<void> => {
    await page.setViewportSize({ width, height });
    await servePage(page, {
        title: 'Rounds',
        theme,
        css,
        ...(dir ? { dir } : {}),
        body:
            `${before}<a class="dk-skip" href="#main-content">Skip to content</a>` +
            siteHeader(pages, { pinned, fold, ...(brand ? { brand } : {}) }) +
            `<main id="main-content" tabindex="-1" class="dk-page"><h1>Rounds</h1>${sections()}</main>`,
        script: attach && pinned ? ATTACH : NOTHING,
    });
    await page.waitForFunction(() => 'ready' in window);
    await frames(page);
};

const header = (page: Page): Locator => page.locator('.dk-site-header').first();

/** Where the header ends down the screen. */
const headerBottom = async (page: Page): Promise<number> => {
    const drawn = await box(header(page), 'the header');
    return drawn.y + drawn.height;
};

/** The room the root keeps at the top of what scrolls into view, in pixels. */
const room = (page: Page): Promise<number> =>
    page.evaluate(() =>
        Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
    );

/** The root's --dk-sticky-top, as a computed length. */
const stickyTop = (page: Page): Promise<string> =>
    page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--dk-sticky-top').trim()
    );

/** The top of what the locator finds, on the screen. */
const topOf = async (locator: Locator, what: string): Promise<number> =>
    (await box(locator, what)).y;

test('stays at the top of the screen as a long page scrolls, and a header without the class scrolls away', async ({
    page,
}) => {
    await open(page);
    await expect(header(page)).toHaveCSS('position', 'sticky');
    await page.evaluate(() => {
        window.scrollTo(0, 2000);
    });
    await expect.poll(async () => topOf(header(page), 'the header')).toBe(0);
    // Drawn on the page's ground, with its rule under it, over what scrolls under it.
    const drawn = await style(header(page), 'background-color', 'border-bottom-style', 'z-index');
    expect(drawn['background-color']).toBe(
        await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    );
    expect(drawn['border-bottom-style']).toBe('solid');
    expect(Number(drawn['z-index'])).toBeGreaterThan(0);

    await open(page, { pinned: false });
    await expect(header(page)).toHaveCSS('position', 'static');
    expect(await stickyTop(page)).toBe('0px');
    await page.evaluate(() => {
        window.scrollTo(0, 2000);
    });
    await expect.poll(async () => topOf(header(page), 'the header')).toBeLessThan(-1000);
});

test('lands the part an in-page link names clear of the header, a long brand included', async ({
    page,
}) => {
    await open(page, { brand: LONG_BRAND });
    await page.getByRole('link', { name: 'Section 4' }).click();
    await expect(page).toHaveURL(/#s4$/);
    const bottom = await headerBottom(page);
    await expect
        .poll(async () => topOf(page.locator('#h4'), 'the heading'))
        .toBeGreaterThanOrEqual(bottom);
    // Scrolled to it, rather than left at the top of the page.
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test(
    'lands the part an in-page link names clear of the header at twice the text size on a wide screen',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page, browserName }) => {
        await open(page, { width: 1280, height: 900, pages: SIX });
        await doubled(page, browserName, { setting: true });
        await frames(page);
        await expect(header(page)).toHaveCSS('position', 'sticky');
        await page.getByRole('link', { name: 'Section 4' }).click();
        const bottom = await headerBottom(page);
        await expect
            .poll(async () => topOf(page.locator('#h4'), 'the heading'))
            .toBeGreaterThanOrEqual(bottom);
        expect(await room(page)).toBeGreaterThanOrEqual(bottom);
    }
);

test('lands the part named by the address a page opens at clear of the header', async ({
    page,
}) => {
    await open(page, { brand: LONG_BRAND });
    await page.goto(`${ORIGIN}/#s4`);
    await page.waitForFunction(() => 'ready' in window);
    await frames(page);
    const bottom = await headerBottom(page);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect
        .poll(async () => topOf(page.locator('#h4'), 'the heading'))
        .toBeGreaterThanOrEqual(bottom);
});

// WebKit follows the address's part again on a reload rather than restoring the scroll.
test(
    'leaves a part the visitor scrolled under the header where a reload restores it',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page, { brand: LONG_BRAND });
        await page.goto(`${ORIGIN}/#s4`);
        await page.waitForFunction(() => 'ready' in window);
        await frames(page);
        // The visitor scrolls on, so the heading passes under the header.
        await page.evaluate(() => {
            window.scrollBy(0, 40);
        });
        await frames(page);
        const bottom = await headerBottom(page);
        const scrolled = await page.evaluate(() => window.scrollY);
        expect(await topOf(page.locator('#h4'), 'the heading')).toBeLessThan(bottom);
        await page.reload();
        await page.waitForFunction(() => 'ready' in window);
        await frames(page);
        expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    }
);

test('leaves a part the visitor scrolled under the header where it is on a late attach', async ({
    page,
}) => {
    await open(page, { brand: LONG_BRAND, attach: false });
    await page.goto(`${ORIGIN}/#s4`);
    await page.waitForFunction(() => 'ready' in window);
    await page.evaluate(() => {
        window.scrollBy(0, 40);
    });
    await frames(page);
    const before = await page.evaluate(() => window.scrollY);
    await page.evaluate(async () => {
        const controls = '/controls.js';
        const kit = (await import(controls)) as {
            attachSiteHeader: (header: HTMLElement) => () => void;
        };
        kit.attachSiteHeader(document.querySelector<HTMLElement>('.dk-site-header-pinned')!);
    });
    await frames(page);
    expect(
        await page.evaluate(() =>
            document.documentElement.style.getPropertyValue('--_dk-site-header')
        )
    ).not.toBe('');
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test('keeps the height of the newest header attached when an older one leaves the page and is taken down', async ({
    page,
}) => {
    await open(page);
    const height = await page.evaluate(async () => {
        const controls = '/controls.js';
        const kit = (await import(controls)) as {
            attachSiteHeader: (header: HTMLElement) => () => void;
        };
        const old = document.querySelector<HTMLElement>('.dk-site-header-pinned')!;
        const newer = old.cloneNode(true) as HTMLElement;
        newer
            .querySelector('ul')
            ?.insertAdjacentHTML(
                'beforeend',
                '<li><a class="dk-pill" href="/rules/">The rules of every game</a></li>'
            );
        newer.id = 'newer';
        old.after(newer);
        kit.attachSiteHeader(newer);
        return newer.getBoundingClientRect().height;
    });
    const written = () =>
        page.evaluate(() => document.documentElement.style.getPropertyValue('--_dk-site-header'));
    expect(await written()).toBe(`${String(height)}px`);
    // The older header taken out of the page, where its observer reports it at no size.
    await page.evaluate(() => {
        document.querySelector('.dk-site-header-pinned:not(#newer)')?.remove();
    });
    await frames(page);
    expect(await written()).toBe(`${String(height)}px`);
    await page.evaluate(() => {
        (window as unknown as { detach: () => void }).detach();
    });
    expect(await written()).toBe(`${String(height)}px`);
});

/**
 * Each place the keyboard stops in the page that a press of Tab, or of Shift+Tab backward, leaves
 * under the header, read once the browser has scrolled it, from where focus is until it reaches
 * the last link of the page going forward or the header going backward.
 */
const coveredByKeys = async (
    page: Page,
    browserName: string,
    backward: boolean
): Promise<string[]> => {
    const key = `${backward ? 'Shift+' : ''}${tabKey(browserName)}`;
    const covered: string[] = [];
    let stops = 0;
    for (; stops < 100; stops++) {
        await page.keyboard.press(key);
        await frames(page);
        const at = await page.evaluate(() => {
            const focused = document.activeElement;
            const bar = document.querySelector('.dk-site-header');
            if (!focused || !bar) throw new Error('expected focus and a header');
            return {
                name: focused.getAttribute('href') ?? focused.localName,
                // The skip link draws over the header, as a test below holds.
                inHeader: bar.contains(focused) || focused.matches('.dk-skip'),
                top: focused.getBoundingClientRect().top,
                bottom: bar.getBoundingClientRect().bottom,
            };
        });
        if (backward && at.inHeader) break;
        if (!at.inHeader && at.top < at.bottom)
            covered.push(`${at.name} at ${String(at.top)} under ${String(at.bottom)}`);
        if (!backward && at.name === LAST) break;
    }
    // Every link of the page passed through, the contents' and each note's, rather than a run cut
    // short.
    expect(stops).toBeGreaterThanOrEqual((NOTES + 1) * SECTIONS - 1);
    expect(stops).toBeLessThan(100);
    return covered;
};

test('never leaves focus under the header as Tab and Shift+Tab move through a page with six pages', async ({
    page,
    browserName,
}) => {
    await open(page, { pages: SIX });
    // Six pages wrap the header past the room the sheet alone keeps on a phone.
    expect(await box(header(page), 'the header')).toMatchObject({ y: 0 });
    await expect(header(page)).toHaveCSS('position', 'sticky');
    expect(await coveredByKeys(page, browserName, false)).toEqual([]);
    // From the foot of the page back up to the header.
    await page.locator(`a[href="${LAST}"]`).focus();
    expect(await coveredByKeys(page, browserName, true)).toEqual([]);
});

// A brand of one line that leaves the button no room beside it at 320, and a short one at 390.
for (const { width, height, brand } of [
    { width: 320, height: 568, brand: 'Weekly Scorekeeper Nights' },
    { width: 390, height: 844, brand: 'Scorekeeper' },
])
    for (const attach of [true, false])
        test(`keeps a header that folds pinned with its open list under its button, and no focus under it, at ${String(width)} by ${String(height)}${attach ? '' : ', with no script'}`, async ({
            page,
            browserName,
        }) => {
            await open(page, { width, height, pages: SIX, brand, fold: true, attach });
            await expect(header(page)).toHaveCSS('position', 'sticky');
            const button = page.getByRole('button', { name: 'Pages' });
            const list = page.locator('.dk-site-header .dk-pills');
            await expect(button).toBeVisible();
            await expect(list).toBeHidden();
            const [name, below] = await Promise.all([
                box(page.locator('.dk-site-brand')),
                box(button),
            ]);
            // The brand on one line, no taller than the button, which is under it or beside it.
            expect(name.height).toBeLessThanOrEqual(below.height);
            if (width === 320) expect(below.y).toBeGreaterThanOrEqual(name.y + name.height);
            else expect(below.y).toBeLessThan(name.y + name.height);
            // The room kept for the header covers it, so what is scrolled to stops clear of it.
            const drawn = await box(header(page), 'the header');
            expect(await room(page)).toBeGreaterThanOrEqual(drawn.height);
            await button.click();
            await expect(list).toBeVisible();
            for (const top of [0, 900, 2000]) {
                await page.evaluate((to) => {
                    window.scrollTo(0, to);
                }, top);
                await expect.poll(async () => topOf(header(page), 'the header')).toBe(0);
                await frames(page);
                await expect(list).toBeVisible();
                const [held, open] = await Promise.all([box(button), box(list)]);
                const at = `scrolled to ${String(top)}`;
                // Right under the button, no further off than the button is tall.
                expect(open.y, at).toBeGreaterThanOrEqual(held.y + held.height);
                expect(open.y, at).toBeLessThan(held.y + 2 * held.height);
                expect(open.y + open.height, at).toBeLessThanOrEqual(height);
            }
            await page.keyboard.press('Escape');
            await expect(list).toBeHidden();
            await page.evaluate(() => {
                window.scrollTo(0, 0);
            });
            await page.locator('.dk-site-brand').focus();
            expect(await coveredByKeys(page, browserName, false)).toEqual([]);
            expect(await coveredByKeys(page, browserName, true)).toEqual([]);
        });

for (const [width, height] of [
    [320, 568],
    [360, 740],
] as const) {
    test(`keeps room for the header under text spacing at ${String(width)} by ${String(height)}, or lets it scroll with the page`, async ({
        page,
    }) => {
        await open(page, { width, height, css: SPACED });
        const drawn = await box(header(page), 'the header');
        const position = (await style(header(page), 'position'))['position'];
        if (position === 'sticky') {
            expect(await room(page)).toBeGreaterThanOrEqual(drawn.height);
        } else {
            expect(position).toBe('static');
            expect(drawn.height * 3).toBeGreaterThan(height);
            expect(await stickyTop(page)).toBe('0px');
        }
    });
}

test(
    'scrolls with the page on a phone at twice the text size',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page, browserName }) => {
        await open(page, { width: 390, height: 900 });
        await doubled(page, browserName, { setting: true });
        await frames(page);
        await expect(header(page)).toHaveCSS('position', 'static');
        expect(await stickyTop(page)).toBe('0px');
    }
);

for (const [width, height] of [
    [300, 700],
    [640, 360],
] as const) {
    test(`scrolls with the page at ${String(width)} by ${String(height)}, with no script`, async ({
        page,
    }) => {
        await open(page, { width, height, attach: false });
        await expect(header(page)).toHaveCSS('position', 'static');
        expect(await stickyTop(page)).toBe('0px');
    });
}

test('holds the header pinned as a phone shows its address bar, by the screen with its bars put away', async ({
    page,
}) => {
    await open(page, { width: 360, height: 900, pages: SIX, brand: LONG_BRAND });
    const tall = Math.ceil((await box(header(page), 'the header')).height * 3) + 40;
    // The screen with its bars away, which a phone keeps as its bar shows and hides.
    await page.addStyleTag({ content: `:root { --_dk-screen-height: ${String(tall)}px; }` });
    await page.setViewportSize({ width: 360, height: tall });
    await frames(page);
    await expect(header(page)).not.toHaveAttribute('data-unpinned');
    // The bar shown, taking 80 pixels, which would put the header past a third of the window.
    await page.setViewportSize({ width: 360, height: tall - 80 });
    await frames(page);
    await expect(header(page)).not.toHaveAttribute('data-unpinned');
    await expect(header(page)).toHaveCSS('position', 'sticky');
});

test('lets the header scroll with the page where it covers more than a third of the screen', async ({
    page,
}) => {
    await open(page, { width: 360, height: 400, pages: SIX, brand: LONG_BRAND });
    const drawn = await box(header(page), 'the header');
    expect(drawn.height * 3).toBeGreaterThan(400);
    await expect(header(page)).toHaveAttribute('data-unpinned', '');
    await expect(header(page)).toHaveCSS('position', 'static');
    expect(await stickyTop(page)).toBe('0px');
});

test('draws the focused skip link over the header', async ({ page, browserName }) => {
    await open(page);
    await page.evaluate(() => {
        window.scrollTo(0, 1500);
    });
    await page.keyboard.press(tabKey(browserName));
    const skip = page.locator('.dk-skip');
    await expect(skip).toBeFocused();
    const drawn = await box(skip, 'the skip link');
    expect(
        await page.evaluate(
            ([x, y]) => document.elementFromPoint(x ?? 0, y ?? 0)?.closest('.dk-skip') !== null,
            [drawn.x + drawn.width / 2, drawn.y + drawn.height / 2]
        )
    ).toBe(true);
});

test('works --dk-sticky-top out once on the root, so a part in smaller words reads the same length', async ({
    page,
}) => {
    // With no script, the room the sheet keeps, written in em, is worked out at the root's size.
    await open(page, {
        attach: false,
        css: '.probe { position: relative; top: var(--dk-sticky-top); font-size: 0.5rem; }',
        before: '<p class="probe">A note in smaller words.</p>',
    });
    const root = Number.parseFloat(await stickyTop(page));
    expect(root).toBeGreaterThan(0);
    const probe = Number.parseFloat((await style(page.locator('.probe'), 'top'))['top'] ?? 'NaN');
    expect(probe).toBeCloseTo(root, 1);
});

test('keeps the room of the reference header with no script, and the drawn height with it', async ({
    page,
}) => {
    await open(page, { attach: false });
    const drawn = await box(header(page), 'the header');
    // The reference's header, two rows on a phone, fits the room the sheet keeps for it.
    expect(Number.parseFloat(await stickyTop(page))).toBeGreaterThanOrEqual(drawn.height);
    expect(await room(page)).toBeGreaterThanOrEqual(drawn.height);

    await open(page, { pages: SIX });
    const six = await box(header(page), 'the header');
    expect(Number.parseFloat(await stickyTop(page))).toBeCloseTo(six.height, 1);
    // Its teardown leaves the sheet's own room, with nothing written on the root or the header.
    await page.evaluate(() => {
        (window as unknown as { detach: () => void }).detach();
    });
    expect(
        await page.evaluate(() =>
            document.documentElement.style.getPropertyValue('--_dk-site-header')
        )
    ).toBe('');
    await expect(header(page)).not.toHaveAttribute('data-unpinned');
    await open(page, { pages: SIX, attach: false });
    const estimate = await stickyTop(page);
    await open(page, { pages: SIX });
    await page.evaluate(() => {
        (window as unknown as { detach: () => void }).detach();
    });
    expect(await stickyTop(page)).toBe(estimate);
});

test('leaves a pinned header in a picture where it is drawn, keeping no room', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await servePage(page, {
        title: 'Picture',
        body: `<div class="dk-picture">${siteHeader(THREE, {})}</div><main>${sections()}</main>`,
        script: NOTHING,
    });
    await expect(header(page)).toHaveCSS('position', 'static');
    expect(await stickyTop(page)).toBe('0px');
});

test('stays at the top from right to left', async ({ page }) => {
    await open(page, { dir: 'rtl' });
    await page.evaluate(() => {
        window.scrollTo(0, 2000);
    });
    await expect.poll(async () => topOf(header(page), 'the header')).toBe(0);
    await page.getByRole('link', { name: 'Section 4' }).click();
    const bottom = await headerBottom(page);
    await expect
        .poll(async () => topOf(page.locator('#h4'), 'the heading'))
        .toBeGreaterThanOrEqual(bottom);
});

test('draws its ground in the system color in forced colors', async ({ page }) => {
    await open(page);
    await forceColors(page);
    const canvas = await page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement('span'));
        probe.style.backgroundColor = 'Canvas';
        const color = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return color;
    });
    expect((await style(header(page), 'background-color'))['background-color']).toBe(canvas);
});

for (const theme of ['light', 'dark'] as const) {
    test(`has no audit findings in the ${theme} theme, scrolled under the header`, async ({
        page,
    }) => {
        await open(page, { theme });
        await page.evaluate(() => {
            window.scrollTo(0, 1500);
        });
        const results = await new AxeBuilder({ page }).include('.dk-site-header').analyze();
        expect(results.violations).toEqual([]);
    });
}
