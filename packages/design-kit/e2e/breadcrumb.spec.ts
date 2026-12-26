import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { breadcrumb } from '../examples/examples.js';
import { expectNoFindings } from './audit.js';
import { box, colorOf, forceColors, lengthOf, sideways, style, writePage } from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { doubled } from './text-size.js';

/*
 * A breadcrumb, a nav the page names around an ordered list of links: a row of links muted at the
 * small size with a slash drawn between each pair that no screen reader hears, the current page in
 * the page's text with no underline, wrapping with nothing pushed sideways at 320 at twice the text
 * size and under wider spacing, each link at least 24 pixels square, the slash between the items'
 * boxes in either direction and shown in forced colors, a heading after it at the eyebrow's step,
 * as is a title row that starts with the heading while a part of the page or a box keeps its step,
 * its face a page's own where it names one, and no audit findings in either theme or in forced
 * colors. The names and roles are the ones Playwright works out from the markup, alike in every
 * engine and never read from an engine's own accessibility tree, so they cannot show a role Safari
 * drops. Safari keeps the role of a list in a nav, with its markers or without.
 */

/** The reference's trail and the title under it, in a content page, as a page writes them. */
const TRAIL = renderToStaticMarkup(breadcrumb);

/** The reference's trail with a link marked as not the current page, which draws as any other. */
const NOT_CURRENT = TRAIL.replace(
    '<a href="/kitchen/">',
    '<a href="/kitchen/" id="not-current" aria-current="false">'
);

/** A trail of long names, which wraps on a phone, with the current page as plain words. */
const LONG =
    '<nav class="dk-breadcrumb" aria-label="Breadcrumb"><ol role="list">' +
    '<li><a href="/">Everything in the shop</a></li>' +
    '<li><a href="/kitchen/">Kitchen and dining</a></li>' +
    '<li><a href="/kitchen/small/">Small appliances for the counter</a></li>' +
    '<li><a href="/kitchen/small/toasters/">Toasters, toaster ovens and grills</a></li>' +
    '<li><span aria-current="page">Supercalifragilisticexpialidociousness</span></li>' +
    '</ol></nav><h1>Toasters</h1>';

const draw = (
    page: Page,
    {
        body = TRAIL,
        width = 1280,
        theme = 'light',
        css = '',
        dir = 'ltr',
        within = 'page',
    }: {
        readonly body?: string;
        readonly width?: number;
        readonly theme?: 'light' | 'dark';
        readonly css?: string;
        readonly dir?: 'ltr' | 'rtl';
        readonly within?: 'page' | 'section';
    } = {}
) =>
    writePage(page, {
        title: 'Breadcrumb',
        body:
            within === 'page'
                ? `<main id="main-content" dir="${dir}"><div class="dk-page">${body}</div></main>`
                : `<main id="main-content" dir="${dir}"><section>${body}</section></main>`,
        width,
        theme,
        css,
    });

/** Where the slash before an item stands across the line, from its drawn edge's offset. */
const slashAt = (page: Page, item: number): Promise<number> =>
    page
        .locator('.dk-breadcrumb li')
        .nth(item)
        .evaluate((element) => {
            const drawn = getComputedStyle(element, '::before');
            const { left, right } = element.getBoundingClientRect();
            return getComputedStyle(element).direction === 'rtl'
                ? right - Number.parseFloat(drawn.right) - 0.5
                : left + Number.parseFloat(drawn.left) + 0.5;
        });

test('holds its links in a named list, with no slash in what a screen reader hears', async ({
    page,
}) => {
    await draw(page);
    const nav = page.locator('.dk-breadcrumb');
    await expect(nav).toMatchAriaSnapshot(`
      - navigation "Category":
        - list:
          - listitem:
            - link "All products"
          - listitem:
            - link "Kitchen"
          - listitem:
            - link "Toasters"
    `);
    // Each address is a path, so only the lines that are not one are read for a slash.
    const heard = (await nav.ariaSnapshot())
        .split('\n')
        .filter((line) => !line.trim().startsWith('- /url:'));
    expect(heard.join('\n')).not.toContain('/');
    // The slash is drawn, an empty pseudo-element, before every item but the first.
    const slashes = await page
        .locator('.dk-breadcrumb li')
        .evaluateAll((items) =>
            items.map((item) => [
                getComputedStyle(item, '::before').content,
                getComputedStyle(item, '::before').borderInlineStartStyle,
            ])
        );
    expect(slashes).toEqual([
        ['none', 'none'],
        ['""', 'solid'],
        ['""', 'solid'],
    ]);
});

test('draws no slash before the first item in sight, an item out of sight before it passed over', async ({
    page,
}) => {
    for (const hidden of [
        '<li hidden><a href="/">Home</a></li>',
        '<li class="dk-visually-hidden"><a href="/">Home</a></li>',
        '<li class="dk-hidden-until-focus"><a href="/">Home</a></li>',
    ]) {
        await draw(page, { body: TRAIL.replace('<ol role="list">', `<ol role="list">${hidden}`) });
        const slashes = await page
            .locator('.dk-breadcrumb li:not([hidden], .dk-visually-hidden, .dk-hidden-until-focus)')
            .evaluateAll((items) =>
                items.map((item) => [
                    getComputedStyle(item, '::before').content,
                    getComputedStyle(item).paddingInlineStart,
                ])
            );
        expect(slashes[0], hidden).toEqual(['none', '0px']);
        expect(
            slashes.slice(1).map(([content]) => content),
            hidden
        ).toEqual(['""', '""']);
        const first = await box(
            page.locator('.dk-breadcrumb a').filter({ hasText: 'All products' })
        );
        expect(first.x, hidden).toBeCloseTo((await box(page.locator('.dk-breadcrumb ol'))).x, 0);
    }
});

test('counts an item hidden until focused as in sight while the link in it has focus', async ({
    page,
}) => {
    await draw(page, {
        body: TRAIL.replace(
            '<ol role="list">',
            '<ol role="list"><li class="dk-hidden-until-focus"><a href="/">Home</a></li>'
        ),
    });
    const second = page.locator('.dk-breadcrumb li').nth(1);
    const slash = () => second.evaluate((item) => getComputedStyle(item, '::before').content);
    expect(await slash()).toBe('none');
    await page.getByRole('link', { name: 'Home' }).focus();
    expect(await slash()).toBe('""');
    // The item shown stands before the slash and takes none of its own.
    const first = page.locator('.dk-breadcrumb li').first();
    expect(await first.evaluate((item) => getComputedStyle(item, '::before').content)).toBe('none');
});

test('draws one slash between two items in sight with an item out of sight between them', async ({
    page,
}) => {
    for (const hidden of [
        '<li hidden><a href="/kitchen/small/">Small</a></li>',
        '<li class="dk-visually-hidden"><a href="/kitchen/small/">Small</a></li>',
    ]) {
        await draw(page, {
            body: TRAIL.replace(
                '<li><a href="/kitchen/toasters/"',
                `${hidden}<li><a href="/kitchen/toasters/"`
            ),
        });
        const hiddenItem = page.locator('.dk-breadcrumb li').nth(2);
        expect(
            await hiddenItem.evaluate((item) => [
                getComputedStyle(item, '::before').content,
                getComputedStyle(item).paddingInlineStart,
            ]),
            hidden
        ).toEqual(['none', '0px']);
        // The item after it stands as far from the one before as with nothing between.
        const kitchen = await box(page.locator('.dk-breadcrumb a').nth(1));
        const toasters = await box(page.locator('.dk-breadcrumb a').nth(3));
        await draw(page);
        const kitchenAlone = await box(page.locator('.dk-breadcrumb a').nth(1));
        const toastersAlone = await box(page.locator('.dk-breadcrumb a').nth(2));
        expect(toasters.x - (kitchen.x + kitchen.width), hidden).toBeCloseTo(
            toastersAlone.x - (kitchenAlone.x + kitchenAlone.width),
            0
        );
    }
});

for (const theme of ['light', 'dark'] as const) {
    test(`draws the current page apart from the other links in the ${theme} theme`, async ({
        page,
    }) => {
        for (const body of [NOT_CURRENT, LONG]) {
            await draw(page, { body, theme });
            const muted = await colorOf(page, 'var(--dk-muted)');
            const text = await colorOf(page, 'var(--dk-fg)');
            expect(muted).not.toBe(text);
            const current = page.locator('.dk-breadcrumb [aria-current="page"]');
            expect(await style(current, 'color', 'text-decoration-line')).toEqual({
                color: text,
                'text-decoration-line': 'none',
            });
            for (const link of await page
                .locator('.dk-breadcrumb a:not([aria-current]), #not-current')
                .all())
                expect(await style(link, 'color', 'text-decoration-line')).toEqual({
                    color: muted,
                    'text-decoration-line': 'underline',
                });
            // The slash takes the trail's muted text.
            expect(
                await page
                    .locator('.dk-breadcrumb li')
                    .nth(1)
                    .evaluate((item) => getComputedStyle(item, '::before').borderInlineStartColor)
            ).toBe(muted);
        }
    });
}

test('wraps a long trail at 320 wide with nothing pushed sideways, at twice the text size and under wider spacing', async ({
    page,
    browserName,
}) => {
    for (const spaced of [false, true]) {
        await draw(page, { body: LONG, width: 320, css: spaced ? SPACED : '' });
        if (!spaced) await doubled(page, browserName);
        const at = spaced ? 'spaced' : 'doubled';
        expect(await sideways(page), at).toBe(0);
        expect(await cutOff(page, '.dk-breadcrumb, .dk-breadcrumb li'), at).toEqual([]);
        const list = await box(page.locator('.dk-breadcrumb ol'));
        const nav = await box(page.locator('.dk-breadcrumb'));
        expect(list.x + list.width, at).toBeLessThanOrEqual(nav.x + nav.width + 0.5);
        const tops = await page
            .locator('.dk-breadcrumb li')
            .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().top));
        expect(new Set(tops.map(Math.round)).size, `${at}, the items on lines of their own`).toBe(
            tops.length
        );
    }
});

test('gives each link and the current page a target of at least 24 by 24', async ({
    page,
    browserName,
}) => {
    for (const [at, css, twice] of [
        ['at one times the text size', '', false],
        ['under wider spacing', SPACED, false],
        ['at twice the text size', '', true],
    ] as const) {
        for (const body of [TRAIL, LONG]) {
            await draw(page, { body, width: 320, css });
            if (twice) await doubled(page, browserName);
            for (const target of await page.locator('.dk-breadcrumb li > *').all()) {
                const { width, height } = await box(target);
                expect(width, at).toBeGreaterThanOrEqual(24);
                expect(height, at).toBeGreaterThanOrEqual(24);
            }
        }
    }
});

for (const dir of ['ltr', 'rtl'] as const)
    test(`draws each slash between two items' boxes, ${dir === 'rtl' ? 'right to left' : 'left to right'}`, async ({
        page,
    }) => {
        await draw(page, { dir });
        const links = page.locator('.dk-breadcrumb li > *');
        for (const item of [1, 2]) {
            const before = await box(links.nth(item - 1));
            const after = await box(links.nth(item));
            const slash = await slashAt(page, item);
            if (dir === 'ltr') {
                expect(slash).toBeGreaterThan(before.x + before.width);
                expect(slash).toBeLessThan(after.x);
            } else {
                expect(slash).toBeGreaterThan(after.x + after.width);
                expect(slash).toBeLessThan(before.x);
            }
        }
        expect(await sideways(page)).toBe(0);
    });

test('shows the slash and the links in forced colors, the current page without its underline', async ({
    page,
    browserName,
}) => {
    await forceColors(page);
    await draw(page);
    const text = await colorOf(page, 'CanvasText');
    const ground = await colorOf(page, 'Canvas');
    const slash = await page
        .locator('.dk-breadcrumb li')
        .nth(1)
        .evaluate((item) => {
            const drawn = getComputedStyle(item, '::before');
            return [drawn.borderInlineStartStyle, drawn.borderInlineStartColor];
        });
    expect(slash[0]).toBe('solid');
    expect(slash[1]).not.toBe('rgba(0, 0, 0, 0)');
    expect(slash[1]).not.toBe(ground);
    // WebKit's emulation of forced colors keeps the page's own colors, so only the engines that
    // draw the system's colors are held to its text.
    if (browserName !== 'webkit') expect(slash[1]).toBe(text);
    for (const link of await page.locator('.dk-breadcrumb a').all())
        await expect(link).toBeVisible();
    expect(
        await style(page.locator('.dk-breadcrumb [aria-current="page"]'), 'text-decoration-line')
    ).toEqual({ 'text-decoration-line': 'none' });
    expect(
        await style(
            page.locator('.dk-breadcrumb a:not([aria-current])').first(),
            'text-decoration-line'
        )
    ).toEqual({ 'text-decoration-line': 'underline' });
});

test("stands a heading after the trail the eyebrow's step under it, a piece out of sight between them too", async ({
    page,
}) => {
    const step = await (async () => {
        await draw(page);
        return lengthOf(page, 'var(--dk-space-1)');
    })();
    for (const between of ['', '<p hidden>Later</p>', '<p class="dk-visually-hidden">Shop</p>']) {
        await draw(page, { body: TRAIL.replace('<h1>', `${between}<h1>`) });
        const trail = await box(page.locator('.dk-breadcrumb'));
        const title = await box(page.locator('h1'));
        expect(
            await style(page.locator('h1'), 'margin-block-start'),
            between || 'nothing between'
        ).toEqual({ 'margin-block-start': `${String(step)}px` });
        expect(Math.round(title.y - (trail.y + trail.height)), between || 'nothing between').toBe(
            step
        );
    }
});

/** The reference's trail alone, with no heading after it. */
const NAV = TRAIL.replace('<h1>Toasters</h1>', '');

/**
 * A title row after the trail, the heading and its actions, with a piece out of sight before the
 * heading: a split as the kit draws it, and a header a page lays out as a results page does, its
 * pieces centered on one another. The step stands between the trail and the row's top, and the
 * row's own alignment places the heading within it.
 */
const ROWS = [
    {
        row:
            '<div class="dk-split row"><span hidden>Results</span><h1>Toasters</h1>' +
            '<button class="dk-button" type="button">Sort by price</button></div>',
        css: '',
    },
    {
        row:
            '<header class="row"><span hidden>Results</span><h1>Toasters</h1>' +
            '<button class="dk-button" type="button">Sort by price</button></header>',
        css: '.row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--dk-space-2); }',
    },
];

/** A page that sets the heading's own margin in the row, as a results page does. */
const HEADING_MARGIN = '.row h1 { margin: 0 auto 0 0; }';

/**
 * Each way a row is drawn: a split or a header, with nothing between it and what is above it or a
 * piece out of sight there, with the heading's margin the kit's or the page's own, at 1280 and at
 * 320 with twice the text size.
 */
const ROW_CASES = ROWS.flatMap(({ row, css }) =>
    ['', '<p hidden>Later</p>', '<p class="dk-visually-hidden">Shop</p>'].flatMap((between) =>
        ['', HEADING_MARGIN].flatMap((own) =>
            [
                [1280, false],
                [320, true],
            ].map(([width, twice]) => ({
                after: `${between}${row}`,
                css: `${css}${own}`,
                width: Number(width),
                twice: Boolean(twice),
                what: `${row.slice(0, row.indexOf('>') + 1)}, ${between || 'nothing between'}, ${own || 'plain'}, ${String(width)}`,
            }))
        )
    )
);

/**
 * The row's top margin, and the gap from the bottom of what is above it to the row's top, beside
 * the eyebrow's step resolved at the size the page is drawn.
 */
const rowStep = async (page: Page, above: string) => {
    const over = await box(page.locator(above));
    const row = await box(page.locator('.row'));
    const step = await lengthOf(page, 'var(--dk-space-1)');
    return {
        found: {
            margin: (await style(page.locator('.row'), 'margin-block-start'))['margin-block-start'],
            gap: Math.round(row.y - (over.y + over.height)),
        },
        wanted: { margin: `${String(step)}px`, gap: step },
    };
};

test("stands a row that starts with the heading the eyebrow's step under the trail, inside a flow container and outside one", async ({
    page,
    browserName,
}) => {
    for (const within of ['page', 'section'] as const)
        for (const { after, css, width, twice, what } of ROW_CASES) {
            await draw(page, { body: `${NAV}${after}`, width, within, css });
            if (twice) await doubled(page, browserName);
            const { found, wanted } = await rowStep(page, '.dk-breadcrumb');
            expect(found, `${within}, ${what}`).toEqual(wanted);
        }
});

test("stands a row that starts with the heading the eyebrow's step under an eyebrow, inside a flow container and outside one", async ({
    page,
    browserName,
}) => {
    for (const within of ['page', 'section'] as const)
        for (const { after, css, width, twice, what } of ROW_CASES) {
            await draw(page, {
                body: `<p class="dk-eyebrow">Kitchen</p>${after}`,
                width,
                within,
                css,
            });
            if (twice) await doubled(page, browserName);
            const { found, wanted } = await rowStep(page, '.dk-eyebrow');
            expect(found, `${within}, ${what}`).toEqual(wanted);
        }
});

test("keeps each piece's own step after a trail where the piece is no title row", async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'one selector in every engine, tested in Chromium');
    const marginOf = async (above: string, piece: string) => {
        await draw(page, { body: `${above}${piece}` });
        return (await style(page.locator('#piece'), 'margin-block-start'))['margin-block-start'];
    };
    // A part of the page, a box with an edge, a block that is no title row and a row that opens
    // with anything else keep the step they take after a plain paragraph.
    for (const piece of [
        '<div id="piece"><h2>Toasters</h2><p>Every toaster we stock.</p></div>',
        '<div id="piece" style="border: 1px solid; padding: 1rem"><h2>Toasters</h2><p>Every toaster we stock.</p></div>',
        '<div id="piece" class="dk-split"><p>Every toaster we stock.</p><h2>Toasters</h2></div>',
        '<div id="piece" class="dk-panel"><h2>Toasters</h2><p>Every toaster we stock.</p></div>',
        '<div id="piece" class="dk-band"><h2>Toasters</h2><p>Every toaster we stock.</p></div>',
        '<section id="piece"><h2>Toasters</h2><p>Every toaster we stock.</p></section>',
        '<article id="piece"><h2>Toasters</h2><p>Every toaster we stock.</p></article>',
        '<aside id="piece"><h2>Toasters</h2><p>Every toaster we stock.</p></aside>',
    ])
        expect(await marginOf(NAV, piece), piece).toBe(await marginOf('<p>Kitchen</p>', piece));
    // A stack or a split that opens with its heading is a title row.
    for (const piece of [
        '<div id="piece" class="dk-stack"><h2>Toasters</h2><p>Every toaster we stock.</p></div>',
        '<div id="piece" class="dk-split"><h2>Toasters</h2><a href="/new/">New in</a></div>',
    ]) {
        const margin = await marginOf(NAV, piece);
        expect(margin, piece).toBe(`${String(await lengthOf(page, 'var(--dk-space-1)'))}px`);
    }
});

test('draws in the face around it, or the face a page names for it', async ({ page }) => {
    await draw(page);
    const face = async () =>
        (await style(page.locator('.dk-breadcrumb ol'), 'font-family'))['font-family'];
    expect(await face()).toBe(
        (await style(page.locator('.dk-page'), 'font-family'))['font-family']
    );
    await draw(page, { css: ':root, .dk-look { --dk-breadcrumb-font: var(--dk-font-mono); }' });
    const mono = await page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.fontFamily = 'var(--dk-font-mono)';
        document.body.append(probe);
        const face = getComputedStyle(probe).fontFamily;
        probe.remove();
        return face;
    });
    expect(await face()).toBe(mono);
    // The links and the current page take the trail's face.
    expect(
        (await style(page.locator('.dk-breadcrumb [aria-current="page"]'), 'font-family'))[
            'font-family'
        ]
    ).toBe(mono);
});

for (const colors of ['light', 'dark', 'forced'] as const) {
    test(`has no audit findings in ${colors === 'forced' ? 'forced colors' : `the ${colors} theme`}`, async ({
        page,
    }) => {
        if (colors === 'forced') await forceColors(page);
        for (const body of [TRAIL, LONG]) {
            await draw(page, { body, theme: colors === 'dark' ? 'dark' : 'light' });
            await expectNoFindings(page);
        }
    });
}
