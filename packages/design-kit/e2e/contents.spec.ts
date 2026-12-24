import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

import { box, frames, lengthOf, ringByKeyboard, servePage, style, tabKey } from './page.js';
import { textSize } from './text-size.js';

/*
 * A page's contents as a browser draws them: in the page's flow after the lead on a phone, its
 * links the target tall, and from 64rem in a gutter at the page's start, its words level with the
 * title, staying in sight as the page scrolls and scrolling within itself on a short window with a
 * focused link's ring clear of its edges. The function marks the section in view as the page
 * scrolls, the last at the page's end, nothing above the first, on a phone or once taken down, and
 * a link pressed until the visitor scrolls, however short its section, and with scripts off the
 * list draws with nothing marked. Mirrored right to left, under a pinned header's room, with a
 * script and a fixed region after the page, on paper without its back links, and with no audit
 * findings.
 */

const NAMES = ['One', 'Two', 'Three', 'Four'];

const WORDS =
    '<p>A round of the game, scored by every player at the table, then added to the total.</p>';

/**
 * A content page with its contents after the lead and words before its first section, each
 * section with two groups and a link back to the list at its end, the last section short, and a
 * footer after the page.
 */
const body = (after = ''): string =>
    '<main id="main-content" tabindex="-1" class="dk-page"><h1>Rounds</h1>' +
    '<p class="dk-lead">How a night of cards is scored.</p>' +
    '<nav class="dk-contents" id="contents" tabindex="-1" aria-labelledby="contents-name">' +
    '<div class="dk-contents-list"><p class="dk-eyebrow" id="contents-name">On this page</p>' +
    `<ul role="list">${NAMES.map(
        (name) =>
            `<li><a href="#${name}">${name}</a><ul role="list">` +
            `<li><a href="#${name}-a">${name}, first</a></li>` +
            `<li><a href="#${name}-b">${name}, second</a></li></ul></li>`
    ).join('')}</ul></div></nav>${WORDS.repeat(6)}` +
    NAMES.map((name, index) => {
        const last = index === NAMES.length - 1;
        return (
            `<section><h2 id="${name}">${name}</h2>` +
            `<h3 id="${name}-a">${name}, first</h3>${WORDS.repeat(last ? 1 : 6)}` +
            `<h3 id="${name}-b">${name}, second</h3>${WORDS.repeat(last ? 0 : 6)}` +
            '<p class="dk-contents-back"><a href="#contents">Back to contents</a></p></section>'
        );
    }).join('') +
    `</main>${after}<footer class="dk-footer"><p>Made for a night of cards.</p></footer>`;

/** What the page's script does: attach the contents, held by a signal the test can abort. */
const ATTACH = `import { attachContents } from './controls.js';
window.held = new AbortController();
attachContents(document.querySelector('.dk-contents'), { signal: window.held.signal });
window.ready = true;`;

const open = async (
    page: Page,
    {
        width = 1280,
        height = 900,
        css = '',
        dir,
        after,
        before = '',
        around = (markup: string) => markup,
        script = ATTACH,
    }: {
        readonly width?: number;
        readonly height?: number;
        readonly css?: string;
        readonly dir?: 'ltr' | 'rtl';
        readonly after?: string;
        readonly before?: string;
        readonly around?: (markup: string) => string;
        readonly script?: string | null;
    } = {}
): Promise<void> => {
    await page.setViewportSize({ width, height });
    await servePage(page, {
        title: 'Rounds',
        theme: 'light',
        css,
        ...(dir ? { dir } : {}),
        body: before + around(body(after)),
        script: script ?? undefined,
    });
    // A page without script runs no frames to wait on, so only a page with one waits.
    if (script === null) return;
    await page.waitForFunction(() => 'ready' in window);
    await frames(page);
};

/** The words of each link marked as the section in view. */
const marked = (page: Page): Promise<string[]> =>
    page
        .locator('.dk-contents a[aria-current]')
        .evaluateAll((links) =>
            links.map((link) => `${link.textContent} ${link.getAttribute('aria-current') ?? ''}`)
        );

/** The line the function marks by, a third of the way down what shows under the scroll padding. */
const lineOf = (page: Page): Promise<number> =>
    page.evaluate(() => {
        const pinned =
            Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) ||
            0;
        return Math.round(pinned + (innerHeight - pinned) / 3);
    });

/** Scrolls the page so the section's top stands the given distance under the line, or above it. */
const sectionAt = async (page: Page, name: string, under: number): Promise<void> => {
    const line = await lineOf(page);
    await page.evaluate(
        ([id, at]) => {
            const top = document
                .getElementById(id)
                ?.closest('section')
                ?.getBoundingClientRect().top;
            if (top === undefined) throw new Error(`expected the section ${id}`);
            scrollTo(0, scrollY + top - at);
        },
        [name, line + under] as const
    );
    await frames(page);
};

const toEnd = async (page: Page): Promise<void> => {
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await frames(page);
};

const toTop = async (page: Page): Promise<void> => {
    await page.evaluate(() => scrollTo(0, 0));
    await frames(page);
};

/** The page's main holding the content page, with the footer after the main. */
const WRAPPED = (markup: string): string =>
    markup
        .replace(
            '<main id="main-content" tabindex="-1" class="dk-page">',
            '<main id="main-content" tabindex="-1"><div class="dk-page">'
        )
        .replace('</main>', '</div></main>');

/** The content page in an app's frame, as the app's body holds it. */
const IN_APP = (markup: string): string =>
    '<div class="dk-app"><header class="dk-app-bar"><p class="dk-app-title">Scores</p></header>' +
    markup
        .replace(
            '<main id="main-content" tabindex="-1" class="dk-page">',
            '<main class="dk-app-body" id="main-content" tabindex="0"><div class="dk-page">'
        )
        .replace(/<\/main>.*$/s, '</div></main></div>');

/** Scrolls the page so the top of what follows it stands the given distance below the window. */
const footerBelow = async (page: Page, below: number): Promise<void> => {
    await page.evaluate((gap) => {
        const top = document.querySelector('footer')?.getBoundingClientRect().top;
        if (top === undefined) throw new Error('expected the footer');
        scrollTo(0, scrollY + top - innerHeight - gap);
    }, below);
    await frames(page);
};

/** The page's scroll padding and --dk-sticky-top at 80px, the room a pinned header keeps. */
const PINNED = ':root { --dk-sticky-top: 80px; scroll-padding-block-start: 80px; }';

test('draws the list in the flow after the lead on a phone, its links the target tall', async ({
    page,
}) => {
    await open(page, { width: 375, height: 812 });
    const lead = await box(page.locator('.dk-lead'), 'the lead');
    const nav = await box(page.locator('.dk-contents'), 'the contents');
    expect(nav.x).toBeCloseTo(lead.x, 0);
    expect(nav.y).toBeGreaterThan(lead.y + lead.height);
    expect(await style(page.locator('.dk-contents-list'), 'position')).toEqual({
        position: 'static',
    });
    const target = await lengthOf(page, 'var(--dk-target)');
    for (const height of await page
        .locator('.dk-contents a')
        .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height)))
        expect(height).toBeGreaterThanOrEqual(target - 0.5);
    // The links back to the list are in sight, as tall as its links.
    const back = page.locator('.dk-contents-back a').first();
    await expect(back).toBeVisible();
    expect((await box(back, 'a link back')).height).toBeGreaterThanOrEqual(target - 0.5);
});

test('draws the list in a gutter at the start from 64rem, its words level with the title', async ({
    page,
}) => {
    await open(page);
    const title = await box(page.locator('h1'), 'the title');
    const nav = await box(page.locator('.dk-contents'), 'the contents');
    const eyebrow = await box(page.locator('.dk-contents .dk-eyebrow'), 'the eyebrow');
    const step = await lengthOf(page, 'var(--dk-space-6)');
    expect(nav.x).toBeGreaterThanOrEqual(0);
    expect(nav.x + nav.width).toBeLessThanOrEqual(title.x - step + 0.5);
    expect(eyebrow.y).toBeCloseTo(title.y, 0);
    // The links back to the list wait out of sight until they have focus.
    const back = page.locator('.dk-contents-back').first();
    expect((await box(back, 'a link back')).width).toBeLessThanOrEqual(1);
    await back.locator('a').focus();
    expect((await box(back, 'a focused link back')).width).toBeGreaterThan(1);
});

test('keeps the list in sight under the top as the page scrolls', async ({ page }) => {
    await open(page);
    const room = await lengthOf(page, 'var(--dk-space-4)');
    await sectionAt(page, 'Three', 0);
    expect((await box(page.locator('.dk-contents-list'), 'the list')).y).toBeCloseTo(room, 0);
});

for (const [width, scale] of [
    [1536, 1.5],
    [2048, 2],
] as const)
    test(`keeps a link's whole ring on the screen beside the page at ${String(width)} wide and ${String(scale)} times the text size, its words under the list's name`, async ({
        page,
        browserName,
    }) => {
        await open(page, { width });
        await textSize(page, scale);
        const title = await box(page.locator('h1'), 'the title');
        const nav = await box(page.locator('.dk-contents'), 'the contents');
        expect(nav.x + nav.width, 'the list beside the column').toBeLessThan(title.x);
        const link = page.locator('.dk-contents a').first();
        await ringByKeyboard(link, browserName);
        const ring = await lengthOf(page, 'calc(var(--dk-ring-width) + var(--dk-ring-offset))');
        const drawn = await box(link, 'the link');
        expect(drawn.x).toBeGreaterThanOrEqual(ring);
        // The box that scrolls the list cuts what runs past it, so the ring stays inside it too.
        const list = await box(page.locator('.dk-contents-list'), 'the list');
        expect(drawn.x - list.x).toBeGreaterThanOrEqual(ring);
        expect(list.x + list.width - (drawn.x + drawn.width)).toBeGreaterThanOrEqual(ring);
        const words = await page.locator('.dk-contents').evaluate((contents) =>
            ['.dk-eyebrow', 'a'].map((selector) => {
                const range = document.createRange();
                range.selectNodeContents(contents.querySelector(selector) ?? contents);
                return Math.round(range.getBoundingClientRect().x);
            })
        );
        expect(words[0], "the list's name over its links' words").toBe(words[1]);
    });

test("scrolls the list within itself on a short window, the last link's ring inside it", async ({
    page,
    browserName,
}) => {
    await open(page, { height: 400 });
    const links = page.locator('.dk-contents a');
    const count = await links.count();
    await links.first().focus();
    for (let at = 1; at < count; at += 1) await page.keyboard.press(tabKey(browserName));
    await expect(links.last()).toBeFocused();
    const ring = await lengthOf(page, 'calc(var(--dk-ring-width) + var(--dk-ring-offset))');
    const fit = await page.locator('.dk-contents-list').evaluate((list) => {
        const own = list.getBoundingClientRect();
        const link = document.activeElement?.getBoundingClientRect();
        return {
            scrolls: list.scrollHeight > list.clientHeight,
            top: (link?.top ?? 0) - own.top,
            bottom: own.bottom - (link?.bottom ?? 0),
            start: (link?.left ?? 0) - own.left,
            end: own.right - (link?.right ?? 0),
        };
    });
    expect(fit.scrolls).toBe(true);
    for (const side of [fit.top, fit.bottom, fit.start, fit.end])
        expect(side).toBeGreaterThanOrEqual(ring - 0.5);
});

test('marks the section in view as the page scrolls, the last at the end, and nothing above the first', async ({
    page,
}) => {
    await open(page);
    await expect.poll(() => marked(page)).toEqual([]);
    for (const name of NAMES.slice(0, 3)) {
        await sectionAt(page, name, -20);
        await expect.poll(() => marked(page)).toEqual([`${name} location`]);
        // Between two sections the mark stays.
        await sectionAt(page, name, -200);
        await expect.poll(() => marked(page)).toEqual([`${name} location`]);
    }
    await toEnd(page);
    await expect.poll(() => marked(page)).toEqual(['Four location']);
    await toTop(page);
    await expect.poll(() => marked(page)).toEqual([]);
    // Taken down by its signal, the mark goes and none comes back.
    await sectionAt(page, 'Two', -20);
    await expect.poll(() => marked(page)).toEqual(['Two location']);
    await page.evaluate(() => {
        (window as unknown as { held: AbortController }).held.abort();
    });
    await expect.poll(() => marked(page)).toEqual([]);
    await sectionAt(page, 'Three', -20);
    expect(await marked(page)).toEqual([]);
});

test('marks nothing on a phone, where the list is in the flow', async ({ page }) => {
    await open(page, { width: 375, height: 812 });
    for (const name of NAMES) {
        await sectionAt(page, name, -20);
        expect(await marked(page)).toEqual([]);
    }
    await toEnd(page);
    expect(await marked(page)).toEqual([]);
});

test('draws the list in both forms with nothing marked, with scripts off', async ({ browser }) => {
    const plain = await browser.newContext({ javaScriptEnabled: false });
    try {
        const page = await plain.newPage();
        await open(page, { width: 375, height: 812, script: null });
        await expect(page.locator('.dk-contents a').first()).toBeVisible();
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.locator('#Three').scrollIntoViewIfNeeded();
        const list = await box(page.locator('.dk-contents-list'), 'the list');
        expect(list.y).toBeCloseTo(await lengthOf(page, 'var(--dk-space-4)'), 0);
        expect(await marked(page)).toEqual([]);
    } finally {
        await plain.close();
    }
});

test('mirrors the gutter right to left', async ({ page }) => {
    await open(page, { dir: 'rtl' });
    const title = await box(page.locator('h1'), 'the title');
    const nav = await box(page.locator('.dk-contents'), 'the contents');
    const eyebrow = await box(page.locator('.dk-contents .dk-eyebrow'), 'the eyebrow');
    const step = await lengthOf(page, 'var(--dk-space-6)');
    const width = await page.evaluate(() => document.documentElement.clientWidth);
    expect(nav.x + nav.width).toBeLessThanOrEqual(width);
    expect(nav.x).toBeGreaterThanOrEqual(title.x + title.width + step - 0.5);
    expect(eyebrow.y).toBeCloseTo(title.y, 0);
    await sectionAt(page, 'Two', -20);
    await expect.poll(() => marked(page)).toEqual(['Two location']);
});

test("sticks the list under a pinned header's room and marks by the line below it", async ({
    page,
}) => {
    await open(page, { css: PINNED });
    const room = await lengthOf(page, 'var(--dk-space-4)');
    await sectionAt(page, 'Three', 0);
    expect((await box(page.locator('.dk-contents-list'), 'the list')).y).toBeCloseTo(80 + room, 0);
    // A third of the way down what shows under the header, past where the line would be without it.
    const line = await lineOf(page);
    expect(line).toBe(Math.round(80 + (900 - 80) / 3));
    await sectionAt(page, 'One', -10);
    await expect.poll(() => marked(page)).toEqual(['One location']);
    await sectionAt(page, 'One', 10);
    await expect.poll(() => marked(page)).toEqual([]);
});

test('finds the page end at the footer past a script and a fixed region after the page', async ({
    page,
}) => {
    await open(page, {
        after:
            '<script type="application/json">{}</script>' +
            '<div role="status" style="position: fixed; inset-block-end: 0">Saved.</div>',
    });
    await sectionAt(page, 'Three', -20);
    await expect.poll(() => marked(page)).toEqual(['Three location']);
    await toEnd(page);
    await expect.poll(() => marked(page)).toEqual(['Four location']);
});

test('prints the list without its links back', async ({ page }) => {
    await open(page, { width: 375, height: 812 });
    await expect(page.locator('.dk-contents-back').first()).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    for (const back of await page.locator('.dk-contents-back').all())
        await expect(back).toBeHidden();
    await expect(page.locator('.dk-contents a').first()).toBeVisible();
});

for (const width of [375, 1280]) {
    test(`has no audit findings at ${String(width)} wide`, async ({ page }) => {
        await open(page, { width });
        await sectionAt(page, 'Two', -20);
        const results = await new AxeBuilder({ page }).include('.dk-page').analyze();
        expect(results.violations).toEqual([]);
    });
}

test("keeps the list in the flow at every width in an app's frame", async ({ page }) => {
    await open(page, { around: IN_APP });
    const lead = await box(page.locator('.dk-lead'), 'the lead');
    const nav = await box(page.locator('.dk-contents'), 'the contents');
    expect(nav.x).toBeCloseTo(lead.x, 0);
    expect(nav.y).toBeGreaterThan(lead.y + lead.height);
    expect(await style(page.locator('.dk-contents-list'), 'position')).toEqual({
        position: 'static',
    });
    await expect(page.locator('.dk-contents-back').first()).toBeVisible();
});

test('prints the list in the flow on wide paper, without its links back', async ({ page }) => {
    await open(page);
    await page.emulateMedia({ media: 'print' });
    expect(await style(page.locator('.dk-contents-list'), 'position')).toEqual({
        position: 'static',
    });
    const lead = await box(page.locator('.dk-lead'), 'the lead');
    const nav = await box(page.locator('.dk-contents'), 'the contents');
    expect(nav.y).toBeGreaterThan(lead.y + lead.height);
    for (const back of await page.locator('.dk-contents-back').all())
        expect(await style(back, 'display')).toEqual({ display: 'none' });
});

test('moves the line as a pinned header attached after the list grows', async ({ page }) => {
    await open(page, {
        before:
            '<header class="dk-site-header dk-site-header-pinned" id="site-header">' +
            '<a class="dk-site-brand" href="/">Scorekeeper</a></header>',
        script: `import { attachContents, attachSiteHeader } from './controls.js';
attachContents(document.querySelector('.dk-contents'));
attachSiteHeader(document.querySelector('#site-header'));
window.ready = true;`,
    });
    const before = await lineOf(page);
    await page.locator('#site-header').evaluate((header) => {
        header.append(Object.assign(document.createElement('div'), { className: 'grown' }));
    });
    await page.addStyleTag({ content: '.grown { block-size: 160px; }' });
    await expect.poll(() => lineOf(page)).toBeGreaterThan(before + 40);
    const line = await lineOf(page);
    // Just above the moved line, and below where the line was at attach.
    expect(line - 10).toBeGreaterThan(before);
    await sectionAt(page, 'One', -10);
    await expect.poll(() => marked(page)).toEqual(['One location']);
});

test('marks the last section at the end with a footer taller than the window', async ({ page }) => {
    await open(page, { height: 400, css: '.dk-footer { min-block-size: 600px; }' });
    await sectionAt(page, 'Three', -20);
    await expect.poll(() => marked(page)).toEqual(['Three location']);
    await toEnd(page);
    await expect.poll(() => marked(page)).toEqual(['Four location']);
});

test('finds the page end past the main that holds the page', async ({ page }) => {
    await open(page, { around: WRAPPED });
    // The last section wholly in sight with the footer still below the window.
    await footerBelow(page, 40);
    await expect.poll(() => marked(page)).toEqual(['Three location']);
    await toEnd(page);
    await expect.poll(() => marked(page)).toEqual(['Four location']);
});

test('finds the page end past a hidden form whose control named nextElementSibling stands before it', async ({
    page,
}) => {
    // A form gives a control named for one of its own properties in place of that property, so a
    // walk along the page's elements that read it off the form would never end, and would hold the
    // page, so the test fails at its own time rather than hang.
    test.setTimeout(15_000);
    await open(page, {
        after:
            '<input type="hidden" form="named" name="nextElementSibling">' +
            '<form id="named" hidden></form>',
    });
    expect(
        await page.evaluate(
            () =>
                (document.querySelector('#named') as unknown as { nextElementSibling: Element })
                    .nextElementSibling.localName
        )
    ).toBe('input');
    await sectionAt(page, 'Three', -20);
    await expect.poll(() => marked(page)).toEqual(['Three location']);
    await toEnd(page);
    await expect.poll(() => marked(page)).toEqual(['Four location']);
});

/** The content page with many more sections, each ending in its link back. */
const LONG = (markup: string): string =>
    markup.replace(
        '</main>',
        `${Array.from(
            { length: 60 },
            (_, index) =>
                `<section><h2 id="more-${String(index)}">More ${String(index)}</h2>` +
                `${WORDS.repeat(30)}` +
                '<p class="dk-contents-back"><a href="#contents">Back to contents</a></p></section>'
        ).join('')}</main>`
    );

/** The same long markup with no content page around it, so none of the page's rules apply. */
const LONG_PLAIN = (markup: string): string =>
    LONG(markup).replace(
        '<main id="main-content" tabindex="-1" class="dk-page">',
        '<main id="main-content" tabindex="-1">'
    );

/**
 * The time a page takes to add a span after each of fifty paragraphs, read its style and take it
 * away again, the fastest of a few rounds, so a pause in the browser does not count. The plain
 * page takes tens of milliseconds, far above the timer's step.
 */
const addingCost = (page: Page): Promise<number> =>
    page.evaluate(() => {
        const spots = [...document.querySelectorAll('section > p')].slice(0, 50);
        let fastest = Number.POSITIVE_INFINITY;
        for (let round = 0; round < 5; round++) {
            const start = performance.now();
            for (const spot of spots) {
                const probe = document.createElement('span');
                spot.after(probe);
                if (!getComputedStyle(probe).color) throw new Error('expected a color');
                probe.remove();
            }
            fastest = Math.min(fastest, performance.now() - start);
        }
        return fastest;
    });

test('restyles only what changed when a node is added to a long page with a list', async ({
    page,
}) => {
    // The same markup without the content page around it is the measure, so a slow runner, which
    // slows both alike, keeps the ratio. A rule that makes each node added restyle the whole page
    // costs many times the measure on a page this long. Both open wide enough for the gutter and
    // without script, so the page's rules are all that differ.
    await open(page, { width: 1280, height: 800, around: LONG_PLAIN, script: null });
    await expect(page.locator('.dk-page')).toHaveCount(0);
    const plain = await addingCost(page);
    await open(page, { width: 1280, height: 800, around: LONG, script: null });
    await expect(page.locator('.dk-page > .dk-contents')).toHaveCount(1);
    expect(
        (await box(page.locator('.dk-contents-back').first(), 'a link back')).width
    ).toBeLessThanOrEqual(1);
    const kept = await addingCost(page);
    expect(kept / plain, `${String(kept)}ms against ${String(plain)}ms`).toBeLessThan(4);
});

test('keeps a link back written in the page itself after the list out of sight until focus', async ({
    page,
}) => {
    await open(page, {
        around: (markup) =>
            markup.replace(
                '</main>',
                '<p class="dk-contents-back" id="in-page"><a href="#contents">Back to contents</a></p></main>'
            ),
    });
    const back = page.locator('#in-page');
    expect((await box(back, 'the link back')).width).toBeLessThanOrEqual(1);
    await back.locator('a').focus();
    expect((await box(back, 'the focused link back')).width).toBeGreaterThan(1);
});

/** The page with the sections named cut to their headings, each far shorter than the line. */
const SHORT =
    (...names: readonly string[]) =>
    (markup: string): string =>
        names.reduce(
            (written, name) =>
                written.replace(
                    new RegExp(`<section><h2 id="${name}">.*?</section>`, 's'),
                    (section) => section.replaceAll(WORDS, '')
                ),
            markup
        );

/** Presses a link of the list, the one whose words are exactly those given. */
const press = (page: Page, name: string): Promise<void> =>
    page.locator('.dk-contents').getByRole('link', { name, exact: true }).click();

/** Waits until the page has stood still for longer than a press's own scroll is waited on. */
const still = (page: Page): Promise<void> =>
    page.evaluate(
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

/** How a page goes to a section, at once or by a smooth scroll. */
const SMOOTH = ':root { scroll-behavior: smooth; }';

for (const [how, css] of [
    ['at once', ''],
    ['by a smooth scroll', SMOOTH],
] as const) {
    test(`marks the link pressed for a section shorter than the line, going there ${how}, until the visitor scrolls`, async ({
        page,
    }) => {
        await open(page, { css, around: SHORT('Two') });
        await press(page, 'Two');
        expect(await marked(page)).toEqual(['Two location']);
        await still(page);
        // The section after it has passed the line as well, so a scroll alone would mark that one.
        const line = await lineOf(page);
        expect(
            await page.evaluate(() => document.getElementById('Three')?.getBoundingClientRect().top)
        ).toBeLessThan(line);
        expect(await marked(page)).toEqual(['Two location']);
        await page.mouse.move(900, 400);
        await page.mouse.wheel(0, 40);
        await expect.poll(() => marked(page)).toEqual(['Three location']);
    });

    test(`marks the link pressed for the section before the last with the footer in sight, going there ${how}`, async ({
        page,
    }) => {
        await open(page, { css, around: SHORT('Three', 'Four') });
        await press(page, 'Three');
        await still(page);
        await expect(page.locator('footer')).toBeInViewport({ ratio: 0.99 });
        expect(await marked(page)).toEqual(['Three location']);
        // The page is at its end, so this link moves nothing, and is marked all the same.
        await press(page, 'Four');
        await still(page);
        expect(await marked(page)).toEqual(['Four location']);
        await press(page, 'Three');
        await still(page);
        expect(await marked(page)).toEqual(['Three location']);
        // A drag of the scrollbar, which sends the page no event but its scroll.
        await page.evaluate(() => {
            scrollBy({ top: -60, behavior: 'instant' });
        });
        await expect.poll(() => marked(page)).not.toEqual(['Three location']);
    });
}

test('marks the second of two links pressed in quick turn, and lets go for a key pressed in the scroll', async ({
    page,
}) => {
    await open(page, { css: SMOOTH, around: SHORT('Two', 'Three') });
    await press(page, 'Three');
    await frames(page, 4);
    await press(page, 'Two');
    await still(page);
    expect(await marked(page)).toEqual(['Two location']);
    await toTop(page);
    await still(page);
    await press(page, 'Two');
    await frames(page, 4);
    await page.keyboard.press('End');
    await still(page);
    expect(await marked(page)).toEqual(['Four location']);
});

test("marks a group's section for a press in the group, nothing for one that opens elsewhere, and the section in view after Back", async ({
    page,
}) => {
    await open(page, { around: SHORT('Two') });
    await press(page, 'Two, second');
    await still(page);
    expect(await marked(page)).toEqual(['Two location']);
    await press(page, 'Four');
    await still(page);
    expect(await marked(page)).toEqual(['Four location']);
    // Back moves the page as a visitor's scroll does, so the section in view is marked again.
    await page.goBack();
    await expect.poll(() => marked(page)).toEqual(['Three location']);
    // Held with a key that opens a link in another tab, the press leaves this page as it is. An
    // engine may follow a click a script makes whatever key it holds, so the page refuses it.
    await page.evaluate(() => {
        document.addEventListener('click', (event) => {
            event.preventDefault();
        });
    });
    await page
        .locator('.dk-contents')
        .getByRole('link', { name: 'One', exact: true })
        .dispatchEvent('click', { ctrlKey: true, metaKey: true });
    expect(await marked(page)).toEqual(['Three location']);
});

test('keeps the link pressed marked while a picture above its section arrives, and takes it off once taken down', async ({
    page,
}) => {
    await open(page, { around: SHORT('Two') });
    await press(page, 'Two');
    await still(page);
    const from = await page.evaluate(() => scrollY);
    await page.locator('#One-a').evaluate((heading) => {
        const picture = document.createElement('div');
        picture.style.height = '300px';
        heading.after(picture);
    });
    // The browser scrolls the page to hold the section where it was.
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(from + 200);
    await still(page);
    expect(await marked(page)).toEqual(['Two location']);
    await page.evaluate(() => {
        (window as unknown as { held: AbortController }).held.abort();
    });
    await expect.poll(() => marked(page)).toEqual([]);
});

test('keeps the link pressed marked as the list scrolls within itself', async ({ page }) => {
    await open(page, { height: 400, around: SHORT('Two') });
    await press(page, 'Two');
    await still(page);
    const from = await page.evaluate(() => scrollY);
    const list = page.locator('.dk-contents-list');
    const before = await list.evaluate((own) => own.scrollTop);
    await list.evaluate((own) => {
        own.scrollTop = own.scrollTop > 0 ? 0 : own.scrollHeight;
    });
    await frames(page, 4);
    expect(await list.evaluate((own) => own.scrollTop)).not.toBe(before);
    expect(await page.evaluate(() => scrollY)).toBe(from);
    expect(await marked(page)).toEqual(['Two location']);
});

/** Where a section's heading stands from the window's top, in whole pixels. */
const topOf = (page: Page, name: string): Promise<number> =>
    page
        .locator(`[id="${name}"]`)
        .evaluate((heading) => Math.round(heading.getBoundingClientRect().top));

test("holds the reader's place beside the list as something above it loads", async ({ page }) => {
    await open(page);
    await sectionAt(page, 'Three', -20);
    const before = await topOf(page, 'Three');
    await page.locator('#One-a').evaluate((heading) => {
        const picture = document.createElement('div');
        picture.style.height = '300px';
        heading.after(picture);
    });
    await still(page);
    expect(Math.abs((await topOf(page, 'Three')) - before)).toBeLessThanOrEqual(1);
});

for (const key of ['Tab', 'Control'])
    test(`keeps the link pressed marked through ${key} in the middle of a smooth scroll`, async ({
        page,
    }) => {
        await open(page, { css: SMOOTH, around: SHORT('Two') });
        await press(page, 'Two');
        await frames(page, 4);
        await page.keyboard.press(key);
        await still(page);
        expect(await marked(page)).toEqual(['Two location']);
    });

/** Something a visitor does to the page in the middle of a press's smooth scroll. */
const TAKEN: Readonly<Record<string, (page: Page) => Promise<unknown>>> = {
    // A drag of the scrollbar, which sends the page no event but its scroll.
    'a jump of the scrollbar': (page) =>
        page.evaluate(() => {
            scrollTo({ top: 0, behavior: 'instant' });
        }),
    'another link in the page': (page) =>
        page.evaluate(() => {
            document.querySelector<HTMLElement>('#to-top')?.click();
        }),
};

for (const [what, take] of Object.entries(TAKEN))
    test(`lets the link pressed go as ${what} takes the page over in the middle of a smooth scroll`, async ({
        page,
    }) => {
        await open(page, {
            height: 700,
            css: SMOOTH,
            around: (markup) =>
                `<p><a id="to-top" href="#main-content">Top</a></p>${SHORT('Two')(markup)}`,
        });
        await press(page, 'Two');
        await frames(page, 4);
        await take(page);
        await still(page);
        expect(await page.evaluate(() => scrollY)).toBeLessThan(200);
        await expect.poll(() => marked(page)).toEqual([]);
    });

test('keeps the link pressed marked through a press on plain words in the middle of a smooth scroll', async ({
    page,
}) => {
    await open(page, { css: SMOOTH, around: SHORT('Two') });
    await press(page, 'Two');
    await frames(page, 4);
    await page.mouse.click(900, 400);
    await still(page);
    expect(await marked(page)).toEqual(['Two location']);
});

test("leaves the link pressed marked for a scroll that cannot move its section, the list's own and a ticker's", async ({
    page,
}) => {
    // The page holds no place here, as Safari holds none, so what loads above moves the section.
    await open(page, {
        height: 400,
        css: 'html { overflow-anchor: none; }',
        around: SHORT('Two'),
        after: '<div id="ticker" style="height: 20px; overflow: hidden"><div style="height: 4000px"></div></div>',
        script: `${ATTACH}
const tick = () => {
    const ticker = document.querySelector('#ticker');
    ticker.scrollTop += 1;
    requestAnimationFrame(tick);
};
tick();`,
    });
    await press(page, 'Two');
    await still(page);
    await page.locator('#One-a').evaluate((heading) => {
        const picture = document.createElement('div');
        picture.style.height = '30px';
        heading.after(picture);
    });
    await page.locator('.dk-contents-list').evaluate((own) => {
        own.scrollTop = own.scrollTop > 0 ? 0 : own.scrollHeight;
    });
    await frames(page, 4);
    expect(await marked(page)).toEqual(['Two location']);
    // The ticker never stops, and the visitor's own scroll still ends the press.
    await page.evaluate(() => {
        scrollTo(0, 0);
    });
    await expect.poll(() => marked(page)).toEqual([]);
});

test('lets the link pressed go as a scroller inside a shadow root moves the page', async ({
    page,
}) => {
    await open(page, {
        around: SHORT('Two'),
        script: `import { attachContents } from './controls.js';
const host = document.createElement('div');
const root = host.attachShadow({ mode: 'open' });
const scroller = document.createElement('div');
scroller.id = 'scroller';
scroller.style.cssText = 'height: 100vh; overflow: auto';
scroller.append(...document.body.querySelectorAll('main, footer'));
root.append(document.querySelector('link').cloneNode(), scroller);
root.firstChild.addEventListener('load', () => {
    attachContents(root.querySelector('.dk-contents'));
    window.ready = true;
});
document.body.append(host);`,
    });
    await press(page, 'Two');
    await frames(page, 20);
    expect(await marked(page)).toEqual(['Two location']);
    await page.locator('#scroller').evaluate((scroller) => {
        const next = scroller.querySelector('#Three')?.getBoundingClientRect().top ?? 0;
        scroller.scrollTop += next - 100;
    });
    await expect.poll(() => marked(page)).toEqual(['Three location']);
});

test('marks a section by the first of two links to it when the second is pressed', async ({
    page,
}) => {
    await open(page, {
        around: (markup) =>
            SHORT('Two')(markup).replace(
                '</ul></div></nav>',
                '<li><a href="#Two">Two again</a></li></ul></div></nav>'
            ),
    });
    await press(page, 'Four');
    await still(page);
    await press(page, 'Two again');
    await still(page);
    expect(await marked(page)).toEqual(['Two location']);
});
