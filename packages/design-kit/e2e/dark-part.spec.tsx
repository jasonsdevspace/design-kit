import { readFileSync } from 'node:fs';

import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { remote, remoteHeld, toolbar } from '../examples/examples.js';
import { bundle } from './bundle.js';
import {
    box,
    capture,
    contrast,
    folding,
    forceColors,
    groundOf as layered,
    ringByKeyboard,
    servePage,
    style,
} from './page.js';

/*
 * A part of a page that wears dk-look-dark draws in the dark colors on any page, and what opens from
 * it draws as it would from a page with no dark part: design-kit's panel, dialog and side panel, a
 * popover and pills of the page's own, a site header's pages, a toolbar's tools and the theme
 * switch's choices. Each is held to its twin, the same piece read again with the part's class taken
 * off, in each theme, as the theme changes while it is open and as it closes with a transition. A
 * site header's pages and a toolbar's tools are dark where they sit in their row. Every page is
 * served from an address, since WebKit 27.2 takes the system's scheme for light-dark() on a page
 * written straight into the browser.
 */

const PART = 'dk-look dk-look-dark masthead';

/** The ground the reference gives the part. */
const GROUND = '.masthead { --dk-ground: light-dark(var(--dk-bg), #171812); }';
const GROUND_DARK = 'rgb(23, 24, 18)';

const WHITE = 'rgb(255, 255, 255)';
const PAGE_DARK = 'rgb(18, 18, 18)';

/** No movement, so a color read after a change is the one it ends on. */
const STILL = '*, *::before, *::after { transition: none !important; animation: none !important; }';

const HEADER = `<header class="dk-site-header"><a class="dk-site-brand" href="#top">Store</a>
<nav aria-label="Site"><button type="button" class="dk-button dk-site-pages-button" popovertarget="pages">Pages</button>
<ul class="dk-pills" id="pages" popover><li><a class="dk-pill" href="#mugs" aria-current="page">Mugs</a></li><li><a class="dk-pill" href="#plates">Plates</a></li></ul></nav>
<div class="dk-site-header-tools"><div class="dk-theme-switch"><span class="dk-theme-switch-name" id="theme-name">Theme</span>
<button type="button" class="dk-theme-switch-button" id="theme-button" aria-labelledby="theme-name theme-button" aria-expanded="false" aria-controls="choices">System</button>
<div class="dk-theme-switch-choices" id="choices" role="radiogroup" aria-labelledby="theme-name"><label class="dk-theme-switch-choice"><input type="radio" name="theme" checked><span>System</span></label>
<label class="dk-theme-switch-choice"><input type="radio" name="theme"><span>Dark</span></label></div></div></div></header>`;

const FIELD = (id: string) =>
    `<div class="dk-field"><label class="dk-field-label" for="${id}">Name</label><input class="dk-input" id="${id}" placeholder="Mugs"></div>`;

const OPENS = `<div class="dk-panel dk-popover" id="panel" popover role="group" aria-label="Color"><p>Pick a <a href="#color">color</a></p>${FIELD('in-panel')}<button type="button" class="dk-button">Apply</button></div>
<div id="own" class="own" popover><p>A panel of the page's own, with <a href="#more">a link</a></p>${FIELD('in-own')}</div>
<ul id="own-pills" class="dk-pills" style="margin: auto" popover><li><a class="dk-pill" href="#one">One</a></li><li>Two</li></ul>
<dialog class="dk-dialog" id="dialog" aria-labelledby="dialog-title"><h2 class="dk-dialog-title" id="dialog-title">Edit</h2><p>Words</p>${FIELD('in-dialog')}<div class="dk-panel"><p>A panel</p></div></dialog>
<dialog class="dk-dialog dk-dialog-side" id="side" aria-labelledby="side-title"><h2 class="dk-dialog-title" id="side-title">Filters</h2><p>Words</p></dialog>`;

const BODY = `<section class="${PART}" id="part">${HEADER}<p id="text">Words and <a href="#more" id="link">a link</a></p>
${FIELD('field')}<p id="muted" style="color: var(--dk-muted)">Muted</p>${OPENS}</section><main class="dk-page"><h1>Mugs</h1></main>`;

const PIECES = ['panel', 'own', 'own-pills', 'dialog', 'side', 'choices'] as const;
type Piece = (typeof PIECES)[number] | 'pages' | 'pc-tools';

/** The theme the page names on its root, or none, and the system's. */
const THEMES = [
    { system: 'light' },
    { system: 'dark' },
    { system: 'dark', theme: 'light' },
    { system: 'light', theme: 'dark' },
] as const;

const open = async (
    page: Page,
    {
        system = 'light',
        theme,
        css = '',
        body = BODY,
        width = 1000,
    }: {
        readonly system?: 'light' | 'dark';
        readonly theme?: 'light' | 'dark';
        readonly css?: string;
        readonly body?: string;
        readonly width?: number;
    } = {}
): Promise<void> => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ colorScheme: system });
    await servePage(page, {
        title: 'Store',
        css: `.own { background: var(--dk-raised); } ${css}`,
        body,
        ...(theme ? { theme } : {}),
    });
};

/** Opens or closes a piece as the browser or the theme switch does. */
const set = (page: Page, id: Piece, shown: boolean): Promise<void> =>
    page.evaluate(
        ([id, shown]) => {
            const piece = document.getElementById(id);
            if (!piece) throw new Error(`expected ${id}`);
            if (id === 'choices')
                document
                    .getElementById('theme-button')
                    ?.setAttribute('aria-expanded', String(shown));
            else if (piece instanceof HTMLDialogElement) {
                if (shown) piece.showModal();
                else piece.close();
            } else if (shown) piece.showPopover();
            else piece.hidePopover();
        },
        [id, shown] as const
    );

/** The colors a piece and everything in it are drawn in, and those of a dialog's scrim. */
const colors = (page: Page, id: Piece): Promise<string[]> =>
    page.locator(`#${id}`).evaluate((piece) => [
        ...[piece, ...piece.querySelectorAll('*')].map((part) => {
            const drawn = getComputedStyle(part);
            return [
                part.tagName,
                drawn.color,
                drawn.backgroundColor,
                drawn.borderTopColor,
                drawn.boxShadow,
                drawn.outlineColor,
            ].join(' ');
        }),
        getComputedStyle(piece, '::backdrop').backgroundColor,
    ]);

/**
 * The ground a piece is painted on, from a picture of a spot inside its edge, and the colors of what
 * it holds, for a theme that changes while it is open. Firefox paints an open list its new ground
 * and goes on reporting the old one, on a page with no dark part too.
 */
const painted = async (page: Page, id: Piece): Promise<readonly [string, readonly string[]]> => {
    const { x, y, height } = await box(page.locator(`#${id}`), id);
    const clip = { x: Math.round(x) + 3, y: Math.round(y + height / 2), width: 1, height: 1 };
    const spot = await capture(page, { clip });
    return [spot.toString('base64'), (await colors(page, id)).slice(1)];
};

/** What is read of a piece with the part's class taken off, as a page with no dark part draws it. */
const twin = async <T,>(
    page: Page,
    id: Piece,
    read: (page: Page, id: Piece) => Promise<T>
): Promise<T> => {
    const wear = (name: string) =>
        page.locator('#part').evaluate((part, to) => {
            part.setAttribute('class', to);
        }, name);
    await wear('');
    const drawn = await read(page, id);
    await wear(PART);
    return drawn;
};

const groundOf = async (page: Page, at: string): Promise<string> =>
    (await style(page.locator(at), 'background-color'))['background-color'] ?? '';
const textOf = async (page: Page, at: string): Promise<string> =>
    (await style(page.locator(at), 'color'))['color'] ?? '';

for (const [named, css, ground] of [
    ["on design-kit's ground", '', PAGE_DARK],
    ["on the reference's ground", GROUND, GROUND_DARK],
] as const)
    test(`draws a part in the dark colors, at their contrast, on a light page and a dark one, ${named}`, async ({
        page,
        browserName,
    }) => {
        for (const theme of ['light', 'dark'] as const) {
            await open(page, { theme, css: `${STILL} ${css}` });
            expect(await groundOf(page, 'body')).toBe(theme === 'light' ? WHITE : PAGE_DARK);
            expect(await groundOf(page, '#part')).toBe(ground);
            for (const at of ['#text', '#link', '#muted', '.dk-field-label[for="field"]'])
                expect(
                    contrast(await textOf(page, at), ground),
                    `${at} on a ${theme} page`
                ).toBeGreaterThanOrEqual(4.5);
            const field = page.locator('#field');
            const { 'border-top-color': edge = '', 'background-color': inner = '' } = await style(
                field,
                'border-top-color',
                'background-color'
            );
            expect(contrast(edge, ground), `a field's edge`).toBeGreaterThanOrEqual(3);
            expect(contrast(await textOf(page, '#field'), inner)).toBeGreaterThanOrEqual(4.5);
            await ringByKeyboard(field, browserName);
            const { 'outline-color': ring = '', 'outline-style': drawn } = await style(
                field,
                'outline-color',
                'outline-style'
            );
            expect(drawn).toBe('solid');
            expect(contrast(ring, ground), 'the focus ring').toBeGreaterThanOrEqual(3);
        }
    });

test("draws a remote screen on the dark part, its words, edge and the button's ring at their contrast, on a light page and a dark one", async ({
    page,
    browserName,
}) => {
    for (const theme of ['light', 'dark'] as const)
        for (const [state, screen] of [
            ['at rest', renderToStaticMarkup(remote)],
            ['in control', renderToStaticMarkup(remoteHeld)],
        ] as const) {
            const what = `${state} on a ${theme} page`;
            await open(page, { theme, css: STILL, body: `<main class="dk-page">${screen}</main>` });
            expect(await groundOf(page, '.dk-remote'), what).toBe(PAGE_DARK);
            const ground = await layered(page.locator('.dk-remote-strip'));
            expect(
                contrast(await textOf(page, '.dk-remote-strip p'), ground),
                `the strip's words ${what}`
            ).toBeGreaterThanOrEqual(4.5);
            const { 'border-top-color': edge = '' } = await style(
                page.locator('.dk-remote-screen'),
                'border-top-color'
            );
            if (state === 'in control')
                expect(contrast(edge, PAGE_DARK), `the edge ${what}`).toBeGreaterThanOrEqual(3);
            else expect(edge, `the edge ${what}`).toBe(await lineOf(page));
            const button = page.locator('.dk-remote-strip .dk-button');
            const { color: label = '', 'border-top-color': buttonEdge = '' } = await style(
                button,
                'color',
                'border-top-color'
            );
            expect(
                contrast(label, await layered(button)),
                `the button's label ${what}`
            ).toBeGreaterThanOrEqual(4.5);
            expect(
                contrast(buttonEdge, ground),
                `the button's edge ${what}`
            ).toBeGreaterThanOrEqual(3);
            await ringByKeyboard(button, browserName);
            const { 'outline-color': ring = '' } = await style(button, 'outline-color');
            expect(contrast(ring, ground), `the button's ring ${what}`).toBeGreaterThanOrEqual(3);
        }
});

/** The dark part's line color, read from an element in the part asked to take it. */
const lineOf = (page: Page): Promise<string> =>
    page.locator('.dk-remote').evaluate((part) => {
        const probe = part.appendChild(document.createElement('i'));
        probe.style.color = 'var(--dk-line)';
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
    });

test("leaves a plain look on the page's ground, whatever ground is set on it", async ({ page }) => {
    await open(page, {
        css: GROUND.replace('light-dark(var(--dk-bg), #171812)', '#171812'),
        body: '<section class="dk-look masthead" id="part"><p>Words</p></section>',
    });
    expect(await groundOf(page, '#part')).toBe(WHITE);
});

/*
 * The pieces that draw a ground of their own over the page's, to cover what scrolls under them, each
 * as a whole part and inside one. Inside an app's frame are its bar and the place its toast floats.
 */
const COVERS = [
    [
        'a pinned site header',
        (name: string) =>
            `<header class="dk-site-header dk-site-header-pinned ${name}" id="cover"><a class="dk-site-brand" href="#top">Store</a></header>`,
        (cover: string) => cover,
    ],
    [
        'a tab bar',
        (name: string) =>
            `<nav class="dk-tabbar ${name}" id="cover" aria-label="Sections"><ul class="dk-tabs"><li><a class="dk-tab" href="#home">Home</a></li></ul></nav>`,
        (cover: string) => cover,
    ],
    [
        "an app's bar",
        (name: string) =>
            `<header class="dk-app-bar ${name}" id="cover"><p class="dk-app-title">Scores</p></header>`,
        (cover: string) => `<div class="dk-app">${cover}<main class="dk-app-body"></main></div>`,
    ],
    [
        "the place an app's toast floats",
        (name: string) => `<div class="dk-app-toast ${name}" id="cover"></div>`,
        (cover: string) => `<div class="dk-app"><main class="dk-app-body"></main>${cover}</div>`,
    ],
] as const;

for (const [piece, cover, held] of COVERS) {
    test(`draws ${piece} on the part's ground, as the part and inside one`, async ({ page }) => {
        for (const theme of ['light', 'dark'] as const)
            for (const body of [
                held(cover(PART)),
                `<section class="${PART}">${held(cover(''))}</section>`,
            ]) {
                await open(page, { theme, css: GROUND, body });
                expect(await groundOf(page, '#cover'), body).toBe(GROUND_DARK);
            }
        await open(page, {
            theme: 'light',
            css: '.masthead { --dk-ground: #171812; }',
            body: held(cover(PART)),
        });
        await page.emulateMedia({ media: 'print' });
        expect(await groundOf(page, '#cover')).not.toBe(GROUND_DARK);
    });

    test(`leaves ${piece} on the page's ground with no dark part`, async ({ page }) => {
        for (const body of [
            held(cover('')),
            held(cover('dk-look masthead')),
            `<section class="dk-look masthead">${held(cover(''))}</section>`,
            `<section class="dk-panel masthead">${held(cover(''))}</section>`,
        ]) {
            await open(page, { css: '.masthead { --dk-ground: #171812; }', body });
            expect(await groundOf(page, '#cover'), body).toBe(WHITE);
        }
    });
}

test("leaves a header of the part's that scrolls away with no ground of its own", async ({
    page,
}) => {
    const [, cover] = COVERS[0];
    const clear = async (body: string) => {
        await open(page, { theme: 'light', css: GROUND, body });
        return groundOf(page, '#cover');
    };
    const header = cover('').replace('id=', 'data-unpinned id=');
    expect(await clear(`<section class="${PART}">${header}</section>`)).toBe(await clear(header));
});

for (const at of THEMES) {
    const theme = 'theme' in at ? at.theme : undefined;
    test(`draws what opens from the part as the page does, and as the theme changes while it is open, ${theme ? `the page ${theme} and ` : ''}the system ${at.system}`, async ({
        page,
    }) => {
        const dark = (theme ?? at.system) === 'dark';
        const cases: readonly { id: Piece; width?: number; body?: string }[] = [
            ...PIECES.map((id) => ({ id })),
            { id: 'pages', width: 300 },
            // The same list where the class alone folds the header.
            { id: 'pages', width: 390, body: folding(BODY) },
        ];
        for (const { id, width = 1000, body = BODY } of cases) {
            const what = id === 'pages' ? `pages at ${String(width)} wide` : id;
            await open(page, { ...at, css: STILL + GROUND, width, body });
            await set(page, id, true);
            // The part is dark, so a page whose class does nothing is not taken for a match.
            expect(await groundOf(page, '#part')).toBe(GROUND_DARK);
            expect(await colors(page, id), what).toEqual(await twin(page, id, colors));
            const before = await painted(page, id);
            if (theme)
                await page.evaluate(
                    (to) => {
                        document.documentElement.dataset['theme'] = to;
                    },
                    dark ? 'light' : 'dark'
                );
            else await page.emulateMedia({ colorScheme: dark ? 'light' : 'dark' });
            await expect.poll(async () => (await painted(page, id))[0], what).not.toBe(before[0]);
            expect(await painted(page, id), `${what} as the theme changes`).toEqual(
                await twin(page, id, painted)
            );
        }
    });
}

test("keeps what opens in the page's colors as it closes with a transition of the page's own", async ({
    page,
}) => {
    const leaving = `:is([popover], dialog) { transition: display 5s allow-discrete, overlay 5s allow-discrete; }`;
    await open(page, { theme: 'light', css: leaving });
    for (const id of ['panel', 'own', 'own-pills', 'dialog', 'side'] as const) {
        await set(page, id, true);
        const ground = await groundOf(page, `#${id}`);
        await set(page, id, false);
        // Safari's engine takes focus, and its ring, out of a closing dialog a moment later.
        await expect(page.locator(`#${id} :focus`)).toHaveCount(0);
        expect(await groundOf(page, `#${id}`), id).toBe(ground);
        expect(await colors(page, id), id).toEqual(await twin(page, id, colors));
    }
});

for (const { width, fold } of [
    { width: 300, fold: false },
    { width: 390, fold: true },
])
    test(`keeps a site header's pages dark in the header, and an open list in the page's colors until it closes, as a phone ${String(width)} wide is turned${fold ? ', where the header folds' : ''}`, async ({
        page,
    }) => {
        const body = fold ? folding(BODY) : BODY;
        await open(page, { theme: 'light', css: STILL, body, width: 1000 });
        // In the header, the pages are the part's own, so their words read on its ground.
        expect(
            contrast(await textOf(page, '#pages [href="#plates"]'), PAGE_DARK)
        ).toBeGreaterThanOrEqual(4.5);
        const inline = await colors(page, 'pages');
        await open(page, { theme: 'light', css: STILL, body, width });
        await set(page, 'pages', true);
        expect(await groundOf(page, '#pages')).toBe(WHITE);
        // Turned with no script, the list is still open over the page, so it keeps its colors.
        const opened = await colors(page, 'pages');
        await page.setViewportSize({ width: 1000, height: 800 });
        await expect(page.locator('.dk-site-pages-button')).toBeHidden();
        expect(await colors(page, 'pages')).toEqual(opened);
        // Closed, the pages are the part's own again.
        await set(page, 'pages', false);
        await expect.poll(() => colors(page, 'pages')).toEqual(inline);
    });

test("keeps a toolbar's tools dark in the row, and its opened sheet in the page's colors", async ({
    page,
}) => {
    const body = `<section class="${PART}" id="part">${renderToStaticMarkup(toolbar)}</section><main class="dk-page"><h1>Office PC</h1></main>`;
    await open(page, { theme: 'light', css: STILL, body, width: 1024 });
    // In the row, the tools are the part's own, so their words read on its ground.
    expect(
        contrast(await textOf(page, '#pc-tools > [popovertarget="pc-paste"]'), PAGE_DARK)
    ).toBeGreaterThanOrEqual(4.5);
    await open(page, { theme: 'light', css: STILL, body, width: 360 });
    await set(page, 'pc-tools', true);
    expect(await groundOf(page, '#pc-tools')).toBe(WHITE);
    expect(await colors(page, 'pc-tools')).toEqual(await twin(page, 'pc-tools', colors));
});

test("keeps a popover the page draws in place dark where it takes the part's scheme", async ({
    page,
}) => {
    const place = '#own { display: block; position: static; color: inherit; background: none;';
    await open(page, { theme: 'light', css: `${STILL} ${place} color-scheme: inherit; }` });
    expect(contrast(await textOf(page, '#own a'), PAGE_DARK)).toBeGreaterThanOrEqual(4.5);
});

test('draws a dark part dark inside a dialog that opened from one', async ({ page }) => {
    await open(page, {
        theme: 'light',
        body: `<section class="dk-look dk-look-dark"><dialog class="dk-dialog" id="dialog" aria-label="Edit"><p id="words">Words</p>
<section class="dk-look dk-look-dark" id="inner"><p id="inner-words">Words</p><div id="own" popover>Words</div></section></dialog>
<div class="dk-look dk-look-dark" id="itself" popover><p>Words</p></div></section>`,
    });
    await page.locator('#dialog').evaluate((dialog: HTMLDialogElement) => {
        dialog.showModal();
    });
    expect(await groundOf(page, '#dialog')).toBe(WHITE);
    expect(await groundOf(page, '#inner')).toBe(PAGE_DARK);
    expect(contrast(await textOf(page, '#inner-words'), PAGE_DARK)).toBeGreaterThanOrEqual(4.5);
    await set(page, 'own', true);
    expect(await groundOf(page, '#own')).toBe(WHITE);
    await page.locator('#itself').evaluate((popover: HTMLElement) => {
        popover.showPopover();
    });
    expect(await groundOf(page, '#itself')).toBe(PAGE_DARK);
});

test('prints the part as the page prints, whatever ground it is given', async ({ page }) => {
    for (const ground of [GROUND, '.masthead { --dk-ground: #171812; }'])
        for (const theme of ['light', 'dark'] as const) {
            await open(page, { theme, css: STILL + ground });
            await page.emulateMedia({ media: 'print' });
            expect(await groundOf(page, '#part')).toBe(WHITE);
            for (const at of ['#text', '#link', '#muted'])
                expect(
                    contrast(await textOf(page, at), WHITE),
                    `${at} from a ${theme} page`
                ).toBeGreaterThanOrEqual(4.5);
            await page.emulateMedia({ media: 'screen' });
        }
});

test('draws the part in forced colors as a plain look', async ({ page }) => {
    await open(page, { theme: 'light', css: STILL + GROUND });
    await forceColors(page);
    const drawn = () =>
        page.locator('#part').evaluate((part) =>
            [part, ...part.querySelectorAll('*')].map((each) => {
                const at = getComputedStyle(each);
                return [at.color, at.backgroundColor, at.borderTopColor, at.colorScheme].join();
            })
        );
    const dark = await drawn();
    await page.locator('#part').evaluate((part) => {
        part.classList.remove('dk-look-dark');
    });
    expect(dark).toEqual(await drawn());
});

test.describe("the reference's dark band", () => {
    const reference = readFileSync(new URL('../REFERENCE.md', import.meta.url), 'utf8');
    const section = reference.split('#### A dark part of a page\n')[1]?.split('\n### ')[0] ?? '';
    const fence = (language: string): string =>
        new RegExp(`\`\`\`${language}\\n([\\s\\S]*?)\`\`\``).exec(section)?.[1] ?? '';
    let drawnByReact = '';
    test.beforeAll(async () => {
        drawnByReact = await bundle('./masthead.tsx', {
            source: `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
${fence('tsx')}
createRoot(document.getElementById('root')).render(<StrictMode><Masthead /></StrictMode>);`,
        });
    });

    for (const by of ['plain HTML', 'React'] as const)
        test(`is dark with a panel in the page's colors that opens by its button, in ${by}`, async ({
            page,
        }) => {
            for (const text of [fence('html'), fence('css'), fence('js'), fence('tsx')])
                expect(text.trim()).not.toBe('');
            await page.setViewportSize({ width: 390, height: 800 });
            await servePage(page, {
                title: 'Store',
                theme: 'light',
                css: STILL + fence('css'),
                body: by === 'React' ? '<div id="root"></div>' : fence('html'),
                script:
                    by === 'React'
                        ? drawnByReact
                        : fence('js').replace(
                              '@jasonsdevspace/design-kit/controls',
                              './controls.js'
                          ),
            });
            expect(await groundOf(page, '.masthead')).toBe(GROUND_DARK);
            const field = page.getByRole('searchbox', { name: 'Search the products' });
            await expect(field).toBeVisible();
            await page.getByRole('button', { name: 'Color' }).click();
            const panel = page.getByRole('group', { name: 'Filter by color' });
            await expect(panel).toBeVisible();
            expect(await groundOf(page, '#color')).toBe(WHITE);
            expect(
                contrast(await textOf(page, '#color .dk-choice-words >> nth=0'), WHITE)
            ).toBeGreaterThanOrEqual(4.5);
            // Focus back in the band closes it, as design-kit's script does.
            await field.focus();
            await expect(panel).toBeHidden();
            expect(
                await page.evaluate(
                    () =>
                        document.documentElement.scrollWidth > document.documentElement.clientWidth
                )
            ).toBe(false);
        });
});
