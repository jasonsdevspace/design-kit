import { expect, type Page, test } from '@playwright/test';

import { colorOf, declaredIn, type Theme } from '../examples/palette.js';
import { KIT, sheet, writePage } from './page.js';

/*
 * A widget drawn inside a shadow root on another site's page, with the kit's three sheets adopted
 * there as one constructed sheet. Its button, field, eyebrow, heading and hidden text compute as
 * they do on a page that loads the kit, in an open and a closed root, on a host page that loads no
 * kit sheet. A host page's own values on its root never reach a widget, a rule of its own on the
 * host element and a property a page sets do where the widget's container leaves out dk-widget,
 * and neither does where it writes it. The widget draws in its host page's scheme, light where the
 * host names none, keeps its own band sides on an app's page, and its own rules on its container,
 * which sit outside the kit's layers, win over the kit's there. A placeholder takes the widget's
 * own quiet text.
 */

const MODES = ['open', 'closed'] as const;
type Mode = (typeof MODES)[number];

/** What a search widget draws: an eyebrow over its heading, a field, two buttons and hidden text. */
const PIECES = `<p class="dk-eyebrow">Search</p>
<h2>Find a product</h2>
<div class="dk-field"><label class="dk-field-label" for="q">Name or code</label>
<input class="dk-input" type="search" id="q"></div>
<button type="button" class="dk-button"><span class="dk-button-label">Clear</span></button>
<button type="button" class="dk-button dk-button-accent"><span class="dk-button-label">Search</span></button>
<span class="dk-visually-hidden">3 products</span>`;

/** Each piece measured, by a selector that finds it on the page and in the widget alike. */
const MEASURED = [
    '.dk-eyebrow',
    'h2',
    '.dk-field-label',
    '.dk-input',
    '.dk-button:not(.dk-button-accent)',
    '.dk-button-accent',
    '.dk-visually-hidden',
] as const;

/** What each piece draws that no width of what holds it changes. */
const DRAWN = [
    'color',
    'background-color',
    'border-top-color',
    'border-top-width',
    'border-top-left-radius',
    'padding-top',
    'padding-left',
    'font-family',
    'font-size',
    'font-weight',
    'line-height',
    'letter-spacing',
    'text-transform',
    'min-height',
    'height',
    'position',
    'clip-path',
    'white-space',
] as const;

const tokens = declaredIn(sheet('tokens.css'));

/**
 * A kit color role in the theme given, as the browser reports a color it computes. `colorOf` reads
 * only a six-digit hex and throws on any other, so the channels are always at the same places.
 */
const kitColor = (role: string, theme: Theme): string => {
    const hex = colorOf(tokens, role, theme);
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
    return `rgb(${String(r)}, ${String(g)}, ${String(b)})`;
};

/** A host page that loads no kit sheet of its own, with the CSS given, holding the widget's host. */
const host = (page: Page, css = '', body = '') =>
    page.setContent(
        `<!doctype html><html lang="en"><head><title>Shop</title><style>${css}</style></head>` +
            `<body>${body}<main><h1>Shop</h1><div id="widget"></div></main></body></html>`
    );

/**
 * Attaches the widget's shadow root, open or closed, adopts the kit's sheets there as one
 * constructed sheet, and writes the widget's markup into it. The root is kept on the window, so a
 * test reads a closed one too.
 */
const mount = (page: Page, mode: Mode, html: string, own = '') =>
    page.evaluate(
        ([kit, shadow, markup, css]) => {
            const widget = document.querySelector('#widget');
            if (!widget) throw new Error('expected the host element');
            const root = widget.attachShadow({ mode: shadow });
            const sheet = new CSSStyleSheet();
            sheet.replaceSync(kit + css);
            root.adoptedStyleSheets = [sheet];
            root.innerHTML = markup;
            (window as unknown as { widget: ShadowRoot }).widget = root;
        },
        [KIT, mode, html, own] as const
    );

/** The computed values named, of the first element in the widget that matches each selector. */
const inWidget = (page: Page, selectors: readonly string[], names: readonly string[]) =>
    page.evaluate(
        ([wanted, properties]) => {
            const { widget } = window as unknown as { widget: ShadowRoot };
            return wanted.map((selector) => {
                const element = widget.querySelector(selector);
                if (!element) throw new Error(`expected ${selector} in the widget`);
                const style = getComputedStyle(element);
                return properties.map((name) =>
                    `${name}: ${style.getPropertyValue(name).trim()}`.trim()
                );
            });
        },
        [selectors, names] as const
    );

/** The same values of the same pieces on a page that loads the kit and draws them in its body. */
const onPage = async (page: Page) => {
    await writePage(page, { title: 'Shop', body: PIECES });
    return page.evaluate(
        ([wanted, properties]) =>
            wanted.map((selector) => {
                const element = document.querySelector(selector);
                if (!element) throw new Error(`expected ${selector} on the page`);
                const style = getComputedStyle(element);
                return properties.map((name) =>
                    `${name}: ${style.getPropertyValue(name).trim()}`.trim()
                );
            }),
        [MEASURED, DRAWN] as const
    );
};

for (const mode of MODES) {
    test(`draws a widget's pieces as a page draws them, in a ${mode} shadow root`, async ({
        page,
    }) => {
        const drawn = await onPage(page);
        await host(page);
        await mount(page, mode, `<div class="dk-widget dk-look">${PIECES}</div>`);
        expect(await inWidget(page, MEASURED, DRAWN)).toEqual(drawn);
    });

    test(`keeps out a host page's values in a ${mode} shadow root, its root's always and the rest with dk-widget`, async ({
        page,
    }) => {
        const HOSTED = `:root { --dk-accent: #ff0000; --dk-focus: #0000ff; }
#widget { --dk-bg: #00ff00; }`;
        const GREEN = 'rgb(0, 255, 0)';
        await host(page, HOSTED);
        // The open form: a container with no dk-widget, so the host element's rule and a property a
        // page sets reach it, and the host page's root does not.
        await mount(
            page,
            mode,
            `<div class="dk-look plain">${PIECES}</div><div class="dk-widget dk-look kept">${PIECES}</div>`
        );
        const [plain, kept] = await inWidget(
            page,
            ['.plain .dk-button-accent', '.kept .dk-button-accent'],
            ['background-color', '--dk-focus']
        );
        const [plainGround, keptGround] = await inWidget(
            page,
            ['.plain', '.kept'],
            ['background-color']
        );
        expect(plain).toEqual([
            `background-color: ${kitColor('accent', 'light')}`,
            '--dk-focus: #0000ff',
        ]);
        expect(plainGround).toEqual([`background-color: ${GREEN}`]);
        expect(kept).toEqual([`background-color: ${kitColor('accent', 'light')}`, '--dk-focus:']);
        expect(keptGround).toEqual([`background-color: ${kitColor('bg', 'light')}`]);
    });
}

for (const [scheme, theme] of [
    ['light', 'light'],
    ['dark', 'dark'],
    [null, 'light'],
] as const) {
    test(`draws a widget in its host page's scheme, ${scheme ?? 'none named'}`, async ({
        page,
    }) => {
        await host(page, scheme ? `:root { color-scheme: ${scheme}; }` : '');
        await mount(page, 'closed', `<div class="dk-widget dk-look">${PIECES}</div>`);
        expect(
            await inWidget(page, ['.dk-widget', '.dk-button-accent'], ['background-color'])
        ).toEqual([
            [`background-color: ${kitColor('bg', theme)}`],
            [`background-color: ${kitColor('accent', theme)}`],
        ]);
    });
}

/** The text properties a container inherits from its host, each set by the host page below. */
const TEXT = [
    'font-style',
    'font-weight',
    'font-variant-caps',
    'letter-spacing',
    'word-spacing',
    'text-align',
    'text-indent',
    'text-transform',
    'text-shadow',
    'white-space-collapse',
] as const;

test("keeps a host page's text out of a dk-widget container, and keeps the host's direction", async ({
    page,
}) => {
    const drawn = await onPage(page);
    await host(
        page,
        `#widget { font-style: italic; font-weight: 700; font-variant-caps: small-caps;
letter-spacing: 3px; word-spacing: 5px; text-align: center; text-indent: 2em;
text-transform: uppercase; text-shadow: 1px 1px red; white-space: pre; direction: rtl; }`
    );
    await mount(page, 'closed', `<div class="dk-widget dk-look">${PIECES}</div>`);
    expect(await inWidget(page, MEASURED, DRAWN)).toEqual(drawn);
    expect(await inWidget(page, ['.dk-widget'], [...TEXT, 'direction'])).toEqual([
        [
            'font-style: normal',
            'font-weight: 400',
            'font-variant-caps: normal',
            'letter-spacing: normal',
            'word-spacing: 0px',
            'text-align: start',
            'text-indent: 0px',
            'text-transform: none',
            'text-shadow: none',
            'white-space-collapse: collapse',
            'direction: rtl',
        ],
    ]);
});

test("keeps a widget's own band sides on a host that is an app's page", async ({ page }) => {
    // The host is narrower than the column, so a band's sides are the kit's side step alone, where
    // an app's are worked out from the screen's width.
    const NARROW = '#widget { width: 400px; }';
    const BAND =
        '<div class="dk-widget dk-look"><section class="dk-band"><p>Picks</p></section></div>';
    const sides = ['padding-left: 16px', 'padding-right: 16px'];
    await page.setViewportSize({ width: 1280, height: 900 });
    await host(page, NARROW);
    await mount(page, 'open', BAND);
    expect(await inWidget(page, ['.dk-band'], ['padding-left', 'padding-right'])).toEqual([sides]);
    await page.setContent(
        `<!doctype html><html lang="en"><head><title>Shop</title><style>${KIT}${NARROW}</style>` +
            '</head><body><div class="dk-app"><main><h1>Shop</h1><div id="widget"></div></main>' +
            '</div></body></html>'
    );
    await mount(page, 'open', BAND);
    expect(await inWidget(page, ['.dk-band'], ['padding-left', 'padding-right'])).toEqual([sides]);
});

test("draws a placeholder in a widget's own quiet text", async ({ page }) => {
    await host(page);
    await mount(
        page,
        'open',
        '<div class="dk-widget dk-look shelf"><input class="dk-input" placeholder="Search"></div>',
        '.shelf { --dk-muted: rgb(90, 60, 30); }'
    );
    expect(
        await page.evaluate(() => {
            const field = (window as unknown as { widget: ShadowRoot }).widget.querySelector(
                'input'
            );
            return field && getComputedStyle(field, '::placeholder').color;
        })
    ).toBe('rgb(90, 60, 30)');
});

test("lets a widget's own rules on its container win over the kit's", async ({ page }) => {
    await host(page);
    await mount(
        page,
        'closed',
        `<div class="dk-widget dk-look shelf">${PIECES}</div>`,
        '.shelf { --dk-accent: #ff0000; --dk-focus: #0000ff; --dk-eyebrow-color: var(--dk-fg); }'
    );
    expect(
        await inWidget(
            page,
            ['.dk-button-accent', '.dk-eyebrow'],
            ['background-color', 'color', '--dk-focus']
        )
    ).toEqual([
        ['background-color: rgb(255, 0, 0)', expect.any(String), '--dk-focus: #0000ff'],
        [expect.any(String), `color: ${kitColor('fg', 'light')}`, '--dk-focus: #0000ff'],
    ]);
});

/** A small text button with one letter, narrower than its least width, and a plain one. */
const BUTTONS = `<button type="button" class="dk-button dk-button-text dk-button-small">X</button>
<button type="button" class="dk-button plain">Search</button>`;

/** What a small text button and a plain button read from the lengths a button keeps. */
const BAND = ['padding-top', 'padding-bottom', 'min-width'] as const;

/**
 * The tokens a widget writes again in em to keep its size whatever its host's root, each at the
 * number the kit holds in rem, on a container whose text size is the browser's own.
 */
const IN_EM = `.shelf { font-size: medium; ${[
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((step) => `space-${String(step)}`),
    'field-height',
    'text-small',
    'button-block',
    'target-small',
]
    .map((name) => {
        const value = tokens.get(`--dk-${name}`) ?? '';
        if (!value.endsWith('rem')) throw new Error(`expected --dk-${name} in rem`);
        return `--dk-${name}: ${value.replace(/rem$/, 'em')};`;
    })
    .join(' ')} }`;

/** The band and box of the small text button and the plain button in the widget. */
const buttonsIn = (page: Page) =>
    page.evaluate((names) => {
        const { widget } = window as unknown as { widget: ShadowRoot };
        return ['.dk-button-small', '.plain'].map((selector) => {
            const element = widget.querySelector(selector);
            if (!element) throw new Error(`expected ${selector} in the widget`);
            const style = getComputedStyle(element);
            const { width, height } = element.getBoundingClientRect();
            return { band: names.map((name) => style.getPropertyValue(name)), width, height };
        });
    }, BAND);

test("keeps a small text button's padding, least width and 24 pixel target in a widget that sets the tokens again in em, whatever the host's root", async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'the lengths are plain rules every engine reads alike');
    const drawn = [];
    for (const root of ['10px', '16px']) {
        await host(page, `:root { font-size: ${root}; }`);
        await mount(page, 'closed', `<div class="dk-widget dk-look shelf">${BUTTONS}</div>`, IN_EM);
        const [small, plain] = await buttonsIn(page);
        expect(small?.band[2], root).toBe('24px');
        expect(small?.width, root).toBeGreaterThanOrEqual(24);
        expect(small?.height, root).toBeGreaterThanOrEqual(24);
        drawn.push([small?.band, plain?.band[0]]);
    }
    expect(drawn[0]).toEqual(drawn[1]);
    // A small text button outside a widget keeps its 24 pixel target under a smaller root too, on a
    // wide screen, where no larger target for a phone or an app applies.
    await page.setViewportSize({ width: 1280, height: 800 });
    await writePage(page, {
        title: 'Shop',
        body: BUTTONS,
        css: ':root { font-size: 10px; }',
    });
    const small = page.locator('.dk-button-small');
    expect(await small.evaluate((element) => getComputedStyle(element).minWidth)).toBe('24px');
    const drawnBox = await small.boundingBox();
    expect(drawnBox?.width).toBeGreaterThanOrEqual(24);
    expect(drawnBox?.height).toBeGreaterThanOrEqual(24);
});
