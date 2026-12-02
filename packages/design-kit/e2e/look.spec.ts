import { expect, type Locator, test } from '@playwright/test';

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
