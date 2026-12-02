import { expect, type Locator, type Page, test } from '@playwright/test';

import { colorOf, declaredIn } from '../examples/palette.js';
import { KIT, style, writePage } from './page.js';

/*
 * A container that wears dk-look and sets the kit's tokens takes a look of its own: its ground and
 * the text it holds follow its tokens as the page's follow the page's, a link that inherits its
 * text and a field that inherits its type among them, while the page outside keeps its own. A look
 * inside a panel is its own ground too, so a code block in it steps from the look's ground rather
 * than the panel's.
 */

const THEMES = ['light', 'dark'] as const;

/** The tokens as the kit declares them on the root, which the page outside the look keeps. */
const DECLARED = declaredIn(KIT);

/** A color the kit declares, in the theme given, as the browser writes a computed color. */
const kitColor = (role: string, theme: (typeof THEMES)[number]): string => {
    const hex = colorOf(DECLARED, role, theme);
    const [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
    return `rgb(${String(red)}, ${String(green)}, ${String(blue)})`;
};

/** A list of faces without its quotes, which each engine writes in a computed one its own way. */
const faces = (list: string): string => list.replaceAll(/["']/g, '');

/** The text the element the locator finds draws, its faces without their quotes. */
const textOf = async (
    locator: Locator,
    ...names: string[]
): Promise<Record<string, string | undefined>> => {
    const read = await style(locator, ...names);
    return { ...read, 'font-family': faces(read['font-family'] ?? '') };
};

/** The second look's values, as the browser draws each in each theme. */
const SECOND = {
    bg: { light: 'rgb(253, 248, 240)', dark: 'rgb(28, 24, 20)' },
    surface: { light: 'rgb(240, 230, 215)', dark: 'rgb(45, 38, 30)' },
    fg: { light: 'rgb(40, 30, 20)', dark: 'rgb(245, 236, 222)' },
} as const;
const FACE = 'Georgia, serif';

/** The second look's tokens, set on each container by the page's own rule, as a page sets them. */
const CSS = `.second {
    --dk-bg: light-dark(${SECOND.bg.light}, ${SECOND.bg.dark});
    --dk-surface: light-dark(${SECOND.surface.light}, ${SECOND.surface.dark});
    --dk-fg: light-dark(${SECOND.fg.light}, ${SECOND.fg.dark});
    --dk-font-sans: ${FACE};
    --dk-text-body: 1.25rem;
    --dk-leading-body: 1.75;
}`;

const ROWS = `<ul class="dk-rows" role="list"><li><a class="dk-row" href="#game"><span class="dk-row-text">
<span class="dk-row-title">Flip 7</span><span class="dk-row-detail">Four players</span></span></a></li></ul>`;

const FIELD = `<div class="dk-field"><label class="dk-field-label" for="name">Name</label>
<input class="dk-input" id="name"></div>`;

const BODY = `<main class="dk-page">
<p id="outside">The page's own text.</p>
<section class="dk-look second" id="look"><p id="plain">The look's own text.</p>${ROWS}${FIELD}</section>
<div class="dk-panel"><div class="dk-look second" id="in-panel"><pre class="dk-code" id="code"><code>deal(7)</code></pre></div></div>
</main>`;

for (const theme of THEMES) {
    test.describe(`in the ${theme} theme`, () => {
        test.beforeEach(async ({ page }) => {
            await writePage(page, { theme, title: 'A look of its own', body: BODY, css: CSS });
        });

        test('a container wearing the look takes its ground, its text and its type from its tokens', async ({
            page,
        }) => {
            expect(await style(page.locator('#look'), 'background-color')).toEqual({
                'background-color': SECOND.bg[theme],
            });
            for (const at of ['#look', '#plain', '.dk-row', '.dk-row-title', '#name']) {
                expect(
                    await style(page.locator(at), 'color', 'font-family'),
                    `the text of ${at}`
                ).toEqual({ color: SECOND.fg[theme], 'font-family': FACE });
            }
            expect(
                await style(page.locator('#plain'), 'font-size', 'line-height'),
                'the size and leading of plain text'
            ).toEqual({ 'font-size': '20px', 'line-height': '35px' });
        });

        test("the page outside the look keeps the kit's own text and ground", async ({ page }) => {
            const kit = {
                color: kitColor('fg', theme),
                'font-family': faces(DECLARED.get('--dk-font-sans') ?? ''),
                'font-size': '16px',
                'line-height': '24px',
            };
            expect(
                await textOf(page.locator('body'), 'background-color', ...Object.keys(kit))
            ).toEqual({ 'background-color': kitColor('bg', theme), ...kit });
            expect(await textOf(page.locator('#outside'), ...Object.keys(kit))).toEqual(kit);
        });

        test("a code block in a look inside a panel steps from the look's ground", async ({
            page,
        }) => {
            expect(await style(page.locator('#in-panel'), 'background-color')).toEqual({
                'background-color': SECOND.bg[theme],
            });
            expect(await style(page.locator('#code'), 'background-color')).toEqual({
                'background-color': SECOND.surface[theme],
            });
        });
    });
}

/*
 * The spacing the kit works out from its scale, a held step, a band's sides or a card's inset among
 * them, is worked out again on a look from the tokens set on it, in each place the kit works it
 * out another way, while the page outside keeps the kit's own. Each value is read as the padding of
 * a probe set in a box of the same width inside the look and outside it.
 */

/**
 * The look's scale, under each held step's size, and its columns, each narrower than the kit's and
 * unlike each other, so a value that reads the wrong column draws another length.
 */
const SCALE = `.scale {
    --dk-space-4: 0.875rem;
    --dk-space-5: 1.25rem;
    --dk-field-inline: 0.5rem;
    --dk-column: 20rem;
    --dk-app-column: 24rem;
}
.box { width: 1200px; }
.own { --dk-card-inset: 30px; }`;

/** What a probe in each box reads, in pixels, inside the look and outside it. */
interface Worked {
    readonly name: string;
    readonly inside: number;
    readonly outside: number;
}

/** A box inside the look and one outside it, each holding a probe for every value given. */
const boxes = (worked: readonly Worked[]): string =>
    [
        { id: 'inside', look: ' dk-look scale' },
        { id: 'outside', look: '' },
    ]
        .map(
            ({ id, look }) =>
                `<div class="box${look}" id="${id}">${worked
                    .map(({ name }) => `<div style="padding-left: var(${name})"></div>`)
                    .join('')}</div>`
        )
        .join('');

/** The values each probe in the box draws, by the value it reads. */
const probed = (page: Page, box: string): Promise<Record<string, number>> =>
    page
        .locator(box)
        .evaluate((element) =>
            Object.fromEntries(
                [...element.children].map((probe) => [
                    /var\((--[\w-]+)\)/.exec(probe.getAttribute('style') ?? '')?.[1] ?? '',
                    Number.parseFloat(getComputedStyle(probe).paddingLeft),
                ])
            )
        );

/** Each value as the boxes inside and outside the look should draw it. */
const expected = (worked: readonly Worked[], side: 'inside' | 'outside') =>
    Object.fromEntries(worked.map((one) => [one.name, one[side]]));

const PLACES: readonly {
    readonly name: string;
    readonly width: number;
    readonly body: (probes: string) => string;
    readonly worked: readonly Worked[];
}[] = [
    {
        // The look's steps are 14px and 20px, its field's padding 8px and its columns 320px and
        // 384px, at 1280px wide in a box 1200px wide, where the kit's are 16px, 24px, 12px, 1152px
        // and 448px.
        name: 'on a wide page',
        width: 1280,
        body: (probes) => probes,
        worked: [
            { name: '--dk-space-4-held', inside: 14, outside: 16 },
            { name: '--dk-space-5-held', inside: 20, outside: 24 },
            { name: '--dk-field-inline-held', inside: 8, outside: 12 },
            { name: '--dk-app-side', inside: 14, outside: 16 },
            { name: '--dk-column-inset', inside: 440, outside: 24 },
            { name: '--dk-app-inset', inside: 448, outside: 416 },
            { name: '--dk-band-left', inside: 454, outside: 40 },
            { name: '--dk-band-right', inside: 454, outside: 40 },
            { name: '--dk-card-inset', inside: 20, outside: 24 },
            { name: '--dk-dialog-inset', inside: 20, outside: 24 },
        ],
    },
    {
        name: 'on a narrow page',
        width: 600,
        body: (probes) => probes,
        worked: [
            { name: '--dk-card-inset', inside: 14, outside: 16 },
            { name: '--dk-dialog-inset', inside: 14, outside: 16 },
        ],
    },
    {
        // Inside an app's frame a band's sides stand the frame's side in from the column's inset.
        name: "in an app's frame",
        width: 1280,
        body: (probes) => `<div class="dk-app">${probes}</div>`,
        worked: [
            { name: '--dk-band-left', inside: 454, outside: 40 },
            { name: '--dk-band-right', inside: 454, outside: 40 },
            { name: '--dk-card-inset', inside: 14, outside: 16 },
            { name: '--dk-dialog-inset', inside: 14, outside: 16 },
        ],
    },
    {
        // Outside the frame on its page, a band's sides stand the frame's side in from its column.
        name: "beside an app's frame",
        width: 1280,
        body: (probes) => `<div class="dk-app"></div>${probes}`,
        worked: [
            { name: '--dk-band-left', inside: 462, outside: 432 },
            { name: '--dk-band-right', inside: 462, outside: 432 },
        ],
    },
    {
        // A page that ends in a tab bar holds its content as an app's frame does.
        name: 'on a page that ends in a tab bar',
        width: 1280,
        body: (probes) => `<div class="dk-tabbar-page"><main>${probes}</main></div>`,
        worked: [
            { name: '--dk-band-left', inside: 454, outside: 40 },
            { name: '--dk-band-right', inside: 454, outside: 40 },
            { name: '--dk-card-inset', inside: 14, outside: 16 },
            { name: '--dk-dialog-inset', inside: 14, outside: 16 },
        ],
    },
    {
        // A dialog beside an app's frame takes the frame's insets, and sits outside its column.
        name: "in a dialog beside an app's frame",
        width: 1280,
        body: (probes) =>
            `<div class="dk-app"></div><dialog class="dk-dialog" open>${probes}</dialog>`,
        worked: [
            { name: '--dk-band-left', inside: 462, outside: 432 },
            { name: '--dk-band-right', inside: 462, outside: 432 },
            { name: '--dk-card-inset', inside: 14, outside: 16 },
            { name: '--dk-dialog-inset', inside: 14, outside: 16 },
        ],
    },
    {
        // A picture of a screen on a page with an app's frame touches no edge of the visitor's
        // screen, so a look in it starts a band's content a step in from its column, past no side
        // a phone keeps, rather than from the screen's width as the page's frame does.
        name: "in a picture on a page with an app's frame",
        width: 1280,
        body: (probes) => `<div class="dk-app"></div><div class="dk-picture">${probes}</div>`,
        worked: [
            { name: '--dk-band-left', inside: 454, outside: 432 },
            { name: '--dk-band-right', inside: 454, outside: 432 },
        ],
    },
];

test.describe('the spacing a look works out from its scale', () => {
    for (const { name, width, body, worked } of PLACES) {
        test(`follows the look's scale inside it and the kit's outside, ${name}`, async ({
            page,
        }) => {
            await writePage(page, {
                width,
                title: 'Spacing of its own',
                body: body(boxes(worked)),
                css: SCALE,
            });
            expect(await probed(page, '#inside'), 'inside the look').toEqual(
                expected(worked, 'inside')
            );
            expect(await probed(page, '#outside'), 'outside the look').toEqual(
                expected(worked, 'outside')
            );
        });
    }

    test("moves the band's sides and the panel's inset that read them, and a page still sets one itself", async ({
        page,
    }) => {
        const pieces = '<div class="dk-band"></div><div class="dk-panel"></div>';
        await writePage(page, {
            title: 'Spacing of its own',
            body: `<div class="box" id="outside">${pieces}</div>
<div class="box dk-look scale" id="inside">${pieces}</div>
<div class="box dk-look scale own" id="own">${pieces}</div>`,
            css: SCALE,
        });
        for (const [box, band, panel] of [
            ['#outside', 40, 24],
            ['#inside', 454, 20],
            ['#own', 454, 30],
        ] as const) {
            expect(
                await style(page.locator(`${box} .dk-band`), 'padding-left', 'padding-right'),
                `the band in ${box}`
            ).toEqual({
                'padding-left': `${String(band)}px`,
                'padding-right': `${String(band)}px`,
            });
            expect(
                await style(page.locator(`${box} .dk-panel`), 'padding-left'),
                `the panel in ${box}`
            ).toEqual({ 'padding-left': `${String(panel)}px` });
        }
    });
});
