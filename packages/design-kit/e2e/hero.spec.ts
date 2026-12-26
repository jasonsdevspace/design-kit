import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { bands, command, heroDrawing, heroThird } from '../examples/examples.js';
import { expectNoFindings } from './audit.js';
import {
    box,
    contrast,
    forceColors,
    lengthOf,
    sideways,
    style,
    tabKey,
    writePage,
} from './page.js';
import { brokenWords, cutOff, SPACED } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * A hero, a band's words beside its picture: the words first and the picture after, one over the
 * other a step apart on a phone, side by side and centered on each other from 48rem, the picture at
 * --dk-band-hero-picture and never past 45% of the row, the title at the display size on a phone
 * and at the hero's own size from 48rem, or at a size a page names at every width, a display
 * heading at 48rem broken between words only, a picture filling its cell in its own proportions, a
 * drawing as wide as a picture in its place and whole, within the window where the hero is one
 * column and in the contrast theme's own scheme, an icon at its own size, a third part after the
 * picture under the words beside it from 48rem and after the picture on a phone, in the order
 * written, the same spacing written on a band or a content page as inside one,
 * nothing pushed sideways on a 320px phone at twice the text size or under wider spacing, a hero of
 * words alone taking the whole row with its lead held to the measure, and no audit findings in
 * either theme or in forced colors.
 */

/** A picture made at 800 by 600, drawn in a flat color. */
const PICTURE =
    'data:image/svg+xml,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#888"/></svg>'
    );

const hero = (words = 'Keep score for any card game on one phone.') =>
    '<main><section class="dk-band" aria-labelledby="title"><div class="dk-band-hero">' +
    '<div class="dk-stack" id="words"><p class="dk-eyebrow">For game night</p>' +
    `<h1 id="title">Scorekeeper</h1><p class="dk-lead">${words}</p></div>` +
    `<img id="picture" src="${PICTURE}" width="800" height="600" alt="Cards laid out on a table" />` +
    '</div></section></main>';

/** A hero of words alone, with no picture, and what else is written after the words. */
const wordsAlone = (after = '') => hero().replace(/<img id="picture"[^>]*>/, after);

/** The command that installs the kit, as the reference writes it, for a hero's third part. */
const PART = renderToStaticMarkup(command)
    .replace('<div class="dk-command">', '<div class="dk-command" id="part">')
    .replace('<pre ', '<pre id="command" ')
    .replace('<button ', '<button id="copy" ');

/** A picture in a figure whose caption holds a link. */
const FIGURE =
    `<figure id="picture"><img src="${PICTURE}" width="800" height="600" alt="Cards laid out on a table" />` +
    '<figcaption>The table after <a id="caption-link" href="#round">a round</a>.</figcaption></figure>';

/**
 * A hero of three parts, its words with a link, its picture, as an img or in a figure, and the
 * command after them, a visually hidden heading written first where one is asked for.
 */
const heroOfThree = ({
    figure = false,
    hiddenHeading = false,
    dir = 'ltr',
}: {
    readonly figure?: boolean;
    readonly hiddenHeading?: boolean;
    readonly dir?: 'ltr' | 'rtl';
} = {}) =>
    `<main dir="${dir}"><section class="dk-band" aria-labelledby="title"><div class="dk-band-hero">` +
    (hiddenHeading ? '<h2 class="dk-visually-hidden">Start here</h2>' : '') +
    '<div class="dk-stack" id="words"><p class="dk-eyebrow">For game night</p>' +
    '<h1 id="title" tabindex="-1">Scorekeeper</h1><p class="dk-lead">Keep score for any card game on one phone.</p>' +
    '<p><a class="dk-button dk-button-accent" id="start" href="#start">Start a game</a></p></div>' +
    (figure
        ? FIGURE
        : `<img id="picture" src="${PICTURE}" width="800" height="600" alt="Cards laid out on a table" />`) +
    PART +
    '</div></section></main>';

/** Shows a hero's copy button, as attaching it does, so a keyboard reaches it. */
const showCopy = (page: Page): Promise<void> =>
    page
        .locator('.dk-copy')
        .evaluateAll((buttons) => buttons.forEach((button) => button.removeAttribute('hidden')));

const draw = async (
    page: Page,
    width: number,
    {
        body = hero(),
        theme = 'light',
        css = '',
    }: { readonly body?: string; readonly theme?: 'light' | 'dark'; readonly css?: string } = {}
) => {
    await writePage(page, { title: 'Hero', body, theme, css, width });
    await page.waitForFunction(() => [...document.images].every((image) => image.complete));
};

test('sets the words beside the picture from 48rem, centered, the picture at 28rem', async ({
    page,
}) => {
    await draw(page, 1280);
    const row = await box(page.locator('.dk-band-hero'));
    const words = await box(page.locator('#words'));
    const picture = await box(page.locator('#picture'));
    expect(words.x).toBeCloseTo(row.x, 0);
    expect(picture.x + picture.width).toBeCloseTo(row.x + row.width, 0);
    expect(Math.round(picture.width)).toBe(await lengthOf(page, '28rem'));
    expect(Math.round(picture.x - (words.x + words.width))).toBe(
        await lengthOf(page, 'var(--dk-space-6)')
    );
    expect(
        Math.abs(words.y + words.height / 2 - (picture.y + picture.height / 2))
    ).toBeLessThanOrEqual(1);
});

test('stands a third part under the words beside the picture from 48rem, and after the picture on a phone, in the order written', async ({
    page,
}) => {
    for (const figure of [false, true]) {
        for (const width of [390, 767]) {
            const at = `${figure ? 'figure' : 'img'} at ${String(width)}`;
            await draw(page, width, { body: heroOfThree({ figure }) });
            const gap = await lengthOf(page, 'var(--dk-space-6)');
            const words = await box(page.locator('#words'));
            const picture = await box(page.locator('#picture'));
            const part = await box(page.locator('#part'));
            expect(Math.round(picture.y - (words.y + words.height)), at).toBe(gap);
            expect(picture.height, at).toBeGreaterThan(0);
            expect(Math.round(part.y - (picture.y + picture.height)), at).toBe(gap);
        }
        for (const width of [768, 1280]) {
            for (const dir of ['ltr', 'rtl'] as const) {
                const at = `${figure ? 'figure' : 'img'} at ${String(width)}, ${dir}`;
                await draw(page, width, { body: heroOfThree({ figure, dir }) });
                const gap = await lengthOf(page, 'var(--dk-space-6)');
                const words = await box(page.locator('#words'));
                const picture = await box(page.locator('#picture'));
                const part = await box(page.locator('#part'));
                if (dir === 'ltr') {
                    expect(part.x, at).toBeCloseTo(words.x, 0);
                    expect(part.x + part.width, at).toBeLessThanOrEqual(picture.x);
                } else {
                    expect(part.x + part.width, at).toBeCloseTo(words.x + words.width, 0);
                    expect(part.x, at).toBeGreaterThanOrEqual(picture.x + picture.width);
                }
                expect(Math.round(part.y - (words.y + words.height)), at).toBe(gap);
                expect(
                    Math.abs(
                        (words.y + part.y + part.height) / 2 - (picture.y + picture.height / 2)
                    ),
                    at
                ).toBeLessThanOrEqual(1);
            }
        }
    }

    // A visually hidden heading written first is no part, so the three stand as they do without it.
    await draw(page, 1280, { body: heroOfThree({ hiddenHeading: true }) });
    {
        const gap = await lengthOf(page, 'var(--dk-space-6)');
        const words = await box(page.locator('#words'));
        const picture = await box(page.locator('#picture'));
        const part = await box(page.locator('#part'));
        expect(part.x, 'with a hidden heading').toBeCloseTo(words.x, 0);
        expect(Math.round(part.y - (words.y + words.height)), 'with a hidden heading').toBe(gap);
        expect(
            Math.abs((words.y + part.y + part.height) / 2 - (picture.y + picture.height / 2)),
            'with a hidden heading'
        ).toBeLessThanOrEqual(1);
    }

    // A hidden child after the picture is no part, nor an element that draws no box, so a hero of
    // two keeps its words centered.
    for (const after of [
        '<p hidden>Later</p>',
        '<script>void 0;</script>',
        '<style>.later { color: inherit; }</style>',
        '<template><p>Later</p></template>',
        '<link rel="help" href="#help">',
    ]) {
        await draw(page, 1280, {
            body: hero().replace('</div></section></main>', `${after}</div></section></main>`),
        });
        const words = await box(page.locator('#words'));
        const picture = await box(page.locator('#picture'));
        expect(
            Math.abs(words.y + words.height / 2 - (picture.y + picture.height / 2)),
            `with ${after} after the picture`
        ).toBeLessThanOrEqual(1);
    }
});

/** Where the words of a hero stand in its row, and how wide its lead is beside the measure. */
const wordsInRow = async (page: Page, at: string) => {
    const row = await box(page.locator('.dk-band-hero'));
    const words = await box(page.locator('#words'));
    expect(words.x, at).toBeCloseTo(row.x, 0);
    expect(words.width, at).toBeCloseTo(row.width, 0);
    expect((await box(page.locator('.dk-lead'))).width, at).toBeLessThanOrEqual(
        (await lengthOf(page, 'var(--dk-measure)')) + 0.5
    );
};

test('gives a hero of words alone the whole row from 48rem, its lead held to the measure', async ({
    page,
}) => {
    // A part out of sight, an element that draws no box, a heading written first for a screen
    // reader and a picture for the other theme leave the words the hero's only part.
    for (const [name, body, theme] of [
        ['nothing else', wordsAlone(), 'light'],
        ['a script', wordsAlone('<script>void 0;</script>'), 'light'],
        ['a hidden part', wordsAlone('<p hidden>Later</p>'), 'light'],
        [
            'a visually hidden heading first',
            wordsAlone().replace(
                '<div class="dk-band-hero">',
                '<div class="dk-band-hero"><h2 class="dk-visually-hidden">Start here</h2>'
            ),
            'light',
        ],
        [
            'a picture for the dark theme',
            wordsAlone(
                `<img class="dk-only-dark" src="${PICTURE}" width="800" height="600" alt="" />`
            ),
            'light',
        ],
        ['right to left', wordsAlone().replace('<main>', '<main dir="rtl">'), 'light'],
    ] as const) {
        for (const width of [800, 1280]) {
            await draw(page, width, { body, theme });
            await wordsInRow(page, `${name} at ${String(width)}`);
        }
    }
});

test('gives a hero of words alone the whole row on a phone, as before', async ({ page }) => {
    await draw(page, 320, { body: wordsAlone() });
    await wordsInRow(page, 'at 320');
});

test('keeps a hero of a picture alone in the column it takes today', async ({ page }) => {
    const body = hero().replace(/<div class="dk-stack" id="words">.*?<\/div>/, '');
    // Fails loudly if the fixture changes and still holds the words.
    expect(body).not.toContain('id="words"');
    await draw(page, 1280, { body });
    const row = await box(page.locator('.dk-band-hero'));
    const picture = await box(page.locator('#picture'));
    const column = Math.min(await lengthOf(page, '28rem'), row.width * 0.45);
    expect(picture.width).toBeCloseTo(
        row.width - (await lengthOf(page, 'var(--dk-space-6)')) - column,
        0
    );
});

test('keeps a hero of words alone across the row while a link hidden until focused holds focus', async ({
    page,
}) => {
    const body = wordsAlone().replace(
        '<div class="dk-band-hero">',
        '<div class="dk-band-hero"><a class="dk-hidden-until-focus" id="skip" href="#title">Skip the picture</a>'
    );
    await draw(page, 1280, { body });
    await wordsInRow(page, 'before focus');
    await page.locator('#skip').focus();
    await expect(page.locator('#skip')).toBeFocused();
    await wordsInRow(page, 'with the link focused');
});

test('draws a hero with a picture, of two parts or three, as before at 320, 768 and 1280', async ({
    page,
}) => {
    for (const [name, body] of [
        ['two parts', hero()],
        ['three parts', heroOfThree()],
    ] as const) {
        for (const width of [320, 768, 1280]) {
            const at = `${name} at ${String(width)}`;
            await draw(page, width, { body });
            const gap = await lengthOf(page, 'var(--dk-space-6)');
            const row = await box(page.locator('.dk-band-hero'));
            const words = await box(page.locator('#words'));
            const picture = await box(page.locator('#picture'));
            expect(words.x, at).toBeCloseTo(row.x, 0);
            if (width === 320) {
                expect(words.width, at).toBeCloseTo(row.width, 0);
                expect(picture.width, at).toBeCloseTo(row.width, 0);
                expect(Math.round(picture.y - (words.y + words.height)), at).toBe(gap);
            } else {
                const column = Math.min(await lengthOf(page, '28rem'), row.width * 0.45);
                expect(picture.width, at).toBeCloseTo(column, 0);
                expect(picture.x + picture.width, at).toBeCloseTo(row.x + row.width, 0);
                expect(words.width, at).toBeCloseTo(row.width - gap - column, 0);
            }
            if (name === 'three parts') {
                const part = await box(page.locator('#part'));
                expect(part.x, at).toBeCloseTo(words.x, 0);
                expect(part.width, at).toBeCloseTo(words.width, 0);
            }
        }
    }
});

test('fits a hero of words alone from 320 to wide at twice the text size and under wider spacing', async ({
    page,
    browserName,
}) => {
    for (const width of [320, 768, 1280]) {
        const at = `at ${String(width)}`;
        await draw(page, width, { body: wordsAlone() });
        await doubled(page, browserName);
        const row = await box(page.locator('.dk-band-hero'));
        expect((await box(page.locator('#words'))).width, `${at}, doubled`).toBeCloseTo(
            row.width,
            0
        );
        expect(await sideways(page), `${at}, doubled`).toBe(0);
        expect(await cutOff(page, '#words, #words > *'), `${at}, doubled`).toEqual([]);
        await draw(page, width, { body: wordsAlone(), css: SPACED });
        expect((await box(page.locator('#words'))).width, `${at}, spaced`).toBeCloseTo(
            (await box(page.locator('.dk-band-hero'))).width,
            0
        );
        expect(await sideways(page), `${at}, spaced`).toBe(0);
        expect(await cutOff(page, '#words, #words > *'), `${at}, spaced`).toEqual([]);
    }
});

test("reaches a hero's third part by the keyboard after its words and its picture, at every width", async ({
    page,
    browserName,
}) => {
    for (const figure of [false, true]) {
        for (const width of [390, 1280]) {
            const at = `${figure ? 'figure' : 'img'} at ${String(width)}`;
            await draw(page, width, { body: heroOfThree({ figure }) });
            await showCopy(page);
            await page.locator('#title').focus();
            const reached: string[] = [];
            for (let stop = 0; stop < (figure ? 4 : 3); stop += 1) {
                await page.keyboard.press(tabKey(browserName));
                reached.push(await page.evaluate(() => document.activeElement?.id ?? ''));
            }
            expect(reached, at).toEqual([
                'start',
                ...(figure ? ['caption-link'] : []),
                'command',
                'copy',
            ]);
        }
    }
    await draw(page, 1280, { body: heroOfThree({ figure: true }) });
    await showCopy(page);
    await expect(page.locator('.dk-band-hero')).toMatchAriaSnapshot(`
      - paragraph: For game night
      - heading "Scorekeeper" [level=1]
      - paragraph: Keep score for any card game on one phone.
      - paragraph:
        - link "Start a game"
      - figure "The table after a round.":
        - img "Cards laid out on a table"
        - text: The table after
        - link "a round"
        - text: .
      - region "The install command":
        - code: npm install @jasonsdevspace/design-kit
      - button "Copy install command"
    `);
});

for (const [width, size] of [
    [390, '--dk-text-display'],
    [767, '--dk-text-display'],
    [768, '--dk-text-hero'],
    [1280, '--dk-text-hero'],
] as const)
    test(`sets the title at ${size} at ${String(width)} wide`, async ({ page }) => {
        await draw(page, width);
        const hero = await lengthOf(page, 'var(--dk-text-hero)');
        expect(hero).toBeGreaterThan(await lengthOf(page, 'var(--dk-text-display)'));
        expect(
            Number.parseFloat((await style(page.locator('#title'), 'font-size'))['font-size'] ?? '')
        ).toBe(await lengthOf(page, `var(${size})`));
    });

test('holds the picture to 45% of the row, and breaks a display heading between words only, at 48rem', async ({
    page,
}) => {
    await draw(page, 768);
    const row = await box(page.locator('.dk-band-hero'));
    const words = await box(page.locator('#words'));
    const picture = await box(page.locator('#picture'));
    expect(picture.y).toBeLessThan(words.y + words.height);
    expect(picture.width).toBeLessThanOrEqual(row.width * 0.45 + 1);
    expect(await brokenWords(page, '#words > *')).toEqual([]);
    expect(await sideways(page)).toBe(0);
});

test('sets the picture at the width a page names, held to 45% of the row', async ({ page }) => {
    await draw(page, 1280, { css: '.dk-band-hero { --dk-band-hero-picture: 20rem; }' });
    expect(Math.round((await box(page.locator('#picture'))).width)).toBe(
        await lengthOf(page, '20rem')
    );
    await draw(page, 1280, { css: '.dk-band-hero { --dk-band-hero-picture: 60rem; }' });
    const row = await box(page.locator('.dk-band-hero'));
    expect(Math.round((await box(page.locator('#picture'))).width)).toBe(
        Math.round(row.width * 0.45)
    );
});

test('reads the size of the picture by its new name first, then its older one, and keeps both out of a widget', async ({
    page,
}) => {
    const NEW = '--dk-hero-picture-size: 20rem;';
    const OLD = '--dk-band-hero-picture: 14rem;';
    const markup = hero();
    const body = `${markup}<div class="dk-widget">${markup.replace(/<\/?main>/g, '').replace(/ id="[^"]*"| aria-labelledby="[^"]*"/g, '')}</div>`;
    // The picture's width beside the words, and the height it is held to over them on a phone.
    for (const [width, side] of [
        [1280, 'width'],
        [767, 'height'],
    ] as const) {
        const sizes = async (css: string) => {
            await draw(page, width, { css, body });
            const pictures = page.locator('.dk-band-hero > img');
            return [await box(pictures.nth(0)), await box(pictures.nth(1))].map((one) =>
                Math.round(one[side])
            );
        };
        const at = `the ${side} at ${String(width)}`;
        const [own, widget] = await sizes('');
        const old = await sizes(`:root { ${OLD} }`);
        const next = await sizes(`:root { ${NEW} }`);
        const both = await sizes(`:root { ${NEW} } main { ${OLD} }`);
        const [twenty, fourteen] = [await lengthOf(page, '20rem'), await lengthOf(page, '14rem')];
        expect(own, `${at}, neither`).toBeGreaterThan(twenty);
        expect(old, `${at}, the older name`).toEqual([fourteen, widget]);
        expect(next, `${at}, the new name`).toEqual([twenty, widget]);
        expect(both, `${at}, both, the older one nearer`).toEqual([twenty, widget]);
    }
});

test('sets the title at the size a page names, at every width', async ({ page, browserName }) => {
    const title = async () =>
        Number.parseFloat((await style(page.locator('#title'), 'font-size'))['font-size'] ?? '');
    const size = 'clamp(3rem, 2rem + 5vw, 5rem)';
    for (const width of [390, 1280]) {
        await draw(page, width, { css: `:root { --dk-hero-title-size: ${size}; }` });
        expect(await title(), `the hero's own size at ${String(width)}`).toBe(
            await lengthOf(page, size)
        );
        await draw(page, width, { css: ':root { --dk-page-title-size: 3rem; }' });
        expect(await title(), `a page title's size at ${String(width)}`).toBe(
            await lengthOf(page, '3rem')
        );
    }
    // A page title set smaller than the hero's own size leaves the hero's from 48rem.
    await draw(page, 1280, { css: ':root { --dk-page-title-size: 2rem; }' });
    expect(await title(), 'the hero size over a smaller page title').toBe(
        await lengthOf(page, 'var(--dk-text-hero)')
    );
    await draw(page, 320, { css: `:root { --dk-hero-title-size: ${size}; }` });
    await doubled(page, browserName);
    expect(await sideways(page)).toBe(0);
});

test('sets a title written outside a stack at the display size on a phone and the hero size from 48rem', async ({
    page,
}) => {
    const body = hero().replace('<div class="dk-stack" id="words">', '<div id="words">');
    // Fails loudly if the fixture changes and the title is still in a stack.
    expect(body).not.toContain('dk-stack');
    for (const [width, size] of [
        [390, '--dk-text-display'],
        [1280, '--dk-text-hero'],
    ] as const) {
        await draw(page, width, { body });
        expect(
            Number.parseFloat(
                (await style(page.locator('#title'), 'font-size'))['font-size'] ?? ''
            ),
            `at ${String(width)}`
        ).toBe(await lengthOf(page, `var(${size})`));
    }
});

test('stands the words over the picture a step apart on a phone, in their own proportions', async ({
    page,
}) => {
    await draw(page, 400);
    const words = await box(page.locator('#words'));
    const picture = await box(page.locator('#picture'));
    expect(Math.round(picture.y - (words.y + words.height))).toBe(
        await lengthOf(page, 'var(--dk-space-6)')
    );
    expect(picture.x).toBe(words.x);
    expect(picture.height / picture.width).toBeCloseTo(600 / 800, 2);
});

for (const holder of ['dk-band', 'dk-page'] as const) {
    test(`keeps its own spacing written on a ${holder === 'dk-band' ? 'band' : 'content page'}`, async ({
        page,
    }) => {
        const on = hero()
            .replace(
                '<section class="dk-band" aria-labelledby="title"><div class="dk-band-hero">',
                `<section class="${holder} dk-band-hero" aria-labelledby="title">`
            )
            .replace('</div></section></main>', '</section></main>');
        // Fails loudly if the fixture changes and the hero is no longer written on its holder.
        expect(on).toContain(`class="${holder} dk-band-hero"`);
        for (const width of [400, 1280]) {
            await draw(page, width, { body: on });
            expect(await style(page.locator('#picture'), 'margin-block-start')).toEqual({
                'margin-block-start': '0px',
            });
            if (holder === 'dk-band')
                expect(
                    Number.parseFloat(
                        (await style(page.locator('.dk-band-hero'), 'padding-top'))[
                            'padding-top'
                        ] ?? ''
                    )
                ).toBe(await lengthOf(page, 'var(--dk-space-7)'));
            const words = await box(page.locator('#words'));
            const picture = await box(page.locator('#picture'));
            if (width === 400)
                expect(Math.round(picture.y - (words.y + words.height))).toBe(
                    await lengthOf(page, 'var(--dk-space-6)')
                );
            else
                expect(
                    Math.abs(words.y + words.height / 2 - (picture.y + picture.height / 2))
                ).toBeLessThanOrEqual(1);
        }
    });
}

test('holds the picture to its named height on a wider phone, cropped', async ({ page }) => {
    await draw(page, 767);
    const picture = await box(page.locator('#picture'));
    expect(Math.round(picture.height)).toBe(await lengthOf(page, '28rem'));
    expect(picture.width).toBeGreaterThan(picture.height);
    await draw(page, 767, { css: '.dk-band-hero { --dk-band-hero-picture: 16rem; }' });
    expect(Math.round((await box(page.locator('#picture'))).height)).toBe(
        await lengthOf(page, '16rem')
    );
});

for (const [kind, markup] of [
    [
        'picture',
        `<picture id="cell"><source srcset="${PICTURE}" /><img id="inner" src="${PICTURE}" width="800" height="600" alt="" /></picture>`,
    ],
    [
        'figure',
        `<figure id="cell"><img id="inner" src="${PICTURE}" width="800" height="600" alt="" /><figcaption>The table after a round.</figcaption></figure>`,
    ],
] as const)
    test(`fits a picture in a ${kind} to its cell at every width`, async ({ page }) => {
        for (const width of [400, 1280]) {
            await draw(page, width, {
                body: hero()
                    .replace(/<img id="picture"[^>]*>/, markup)
                    .replace('#picture', '#inner'),
            });
            const cell = await box(page.locator('#cell'));
            const inner = await box(page.locator('#inner'));
            expect(inner.width).toBeLessThanOrEqual(cell.width + 1);
            expect(inner.x).toBeGreaterThanOrEqual(cell.x - 1);
            expect(await sideways(page)).toBe(0);
        }
    });

/** A drawing whose one shape fills its viewBox, so the shape's box shows how much of it is drawn. */
const drawing = (width: number, height: number, attributes = '') =>
    `<svg id="picture" viewBox="0 0 ${String(width)} ${String(height)}" ${attributes} role="img" ` +
    `aria-label="Cards laid out on a table"><rect id="drawn" width="${String(width)}" ` +
    `height="${String(height)}" fill="#888" /></svg>`;

const inFigure = (markup: string) =>
    `<figure>${markup}<figcaption id="caption">The table after a round.</figcaption></figure>`;

for (const [place, placed] of [
    ['straight in the hero', (markup: string) => markup],
    ['in its figure', inFigure],
] as const)
    test(`draws an svg ${place} as wide as an img there, or as the window's height allows, and whole, once and twice the text size`, async ({
        page,
        browserName,
    }) => {
        const measure = async (picture: string, width: number, scale: number) => {
            await draw(page, width, {
                body: hero().replace(/<img id="picture"[^>]*>/, () => placed(picture)),
            });
            if (scale === 2) await doubled(page, browserName);
            const drawn = await box(page.locator('#picture'));
            // How far the caption starts under the picture, nothing where there is no figure.
            const caption = page.locator('#caption');
            const under =
                (await caption.count()) > 0 ? (await box(caption)).y - drawn.y - drawn.height : 0;
            return { ...drawn, under };
        };
        for (const width of [320, 390, 768, 1280])
            for (const scale of [1, 2]) {
                // Chromium's own setting outlasts the page, so the usual size is put back.
                await textSize(page, 1);
                const img = await measure(
                    `<img id="picture" src="${PICTURE}" width="800" height="600" alt="" />`,
                    width,
                    scale
                );
                for (const [name, svg, shape] of [
                    ['by its viewBox', drawing(800, 600), 600 / 800],
                    [
                        'with a width and height',
                        drawing(800, 600, 'width="200" height="150"'),
                        600 / 800,
                    ],
                    ['taller than wide', drawing(300, 800), 800 / 300],
                ] as const) {
                    const at = `${name} at ${String(width)}, ${String(scale)} times the text size`;
                    await textSize(page, 1);
                    const drawn = await measure(svg, width, scale);
                    // Where the hero is one column, the window's height holds a drawing too.
                    const limit = await page.evaluate(() =>
                        matchMedia('(width >= 48rem)').matches ? Infinity : innerHeight * 0.75
                    );
                    const wide = Math.min(img.width, limit / shape);
                    // One that names a size keeps its cell's width where it is held.
                    const named = name === 'with a width and height';
                    expect(drawn.width, `the width, ${at}`).toBeCloseTo(
                        named ? img.width : wide,
                        0
                    );
                    expect(drawn.x, `where it starts, ${at}`).toBeCloseTo(img.x, 0);
                    expect(drawn.under, `the room over the caption, ${at}`).toBeCloseTo(
                        img.under,
                        0
                    );
                    const whole = await box(page.locator('#drawn'));
                    expect(whole.height / whole.width, `its shape, ${at}`).toBeCloseTo(shape, 1);
                    expect(whole.width, `the width of what is drawn, ${at}`).toBeCloseTo(wide, 0);
                    expect(whole.height, `the height of what is drawn, ${at}`).toBeCloseTo(
                        drawn.height,
                        0
                    );
                    expect(await sideways(page), at).toBe(0);
                }
            }
    });

/**
 * A drawing three quarters of the window tall is whole in it with room over for its caption. The
 * size of the text is the browser's own setting, since it is what stacks the hero in a wide window.
 */
for (const [place, placed] of [
    ['straight in the hero', (markup: string) => markup],
    ['in its figure', inFigure],
] as const)
    test(`holds an svg ${place} within the window where the hero is one column, level with the words`, async ({
        page,
    }) => {
        for (const [width, height, scale] of [
            [1280, 800, 2],
            [1024, 768, 1.5],
            [667, 375, 1],
        ] as const)
            for (const [name, svg, named] of [
                ['by its viewBox', drawing(400, 318), false],
                ['with a width and height', drawing(400, 318, 'width="200" height="159"'), true],
                ['no wider than the page asks', drawing(400, 318, 'class="own"'), false],
            ] as const) {
                const at = `${name} at ${String(width)} by ${String(height)}, ${String(scale)} times the text size`;
                await textSize(page, 1);
                await draw(page, width, {
                    body: hero().replace(/<img id="picture"[^>]*>/, () => placed(svg)),
                    css: '.own { max-width: 36rem; }',
                });
                await page.setViewportSize({ width, height });
                await textSize(page, scale);
                const words = await box(page.locator('#words'));
                const drawn = await box(page.locator('#picture'));
                const whole = await box(page.locator('#drawn'));
                expect(drawn.y, `one column, ${at}`).toBeGreaterThan(words.y + words.height);
                expect(drawn.height, `the height, ${at}`).toBeCloseTo(height * 0.75, 0);
                expect(whole.height, `the height of what is drawn, ${at}`).toBeCloseTo(
                    drawn.height,
                    0
                );
                expect(whole.width / whole.height, `its shape, ${at}`).toBeCloseTo(400 / 318, 1);
                expect(drawn.x, `where it starts, ${at}`).toBeCloseTo(words.x, 0);
                // One that names a size keeps the cell's width, and the others narrow with their
                // height.
                expect(drawn.width, `the width, ${at}`).toBeCloseTo(
                    named ? words.width : whole.width,
                    0
                );
                expect(await sideways(page), at).toBe(0);
            }
    });

/**
 * A contrast theme draws the page's ground in the system's colors whichever theme the page has
 * saved, so the tokens of a drawing written on it have to follow the system too. A shape in the
 * text's color follows it already, and outside a contrast theme the saved theme is the one drawn.
 */
for (const [place, wrap] of [
    ['straight in a hero', (svg: string) => `<div class="dk-band-hero">${svg}</div>`],
    ["in a hero's figure", (svg: string) => `<div class="dk-band-hero">${inFigure(svg)}</div>`],
    [
        'in a subject',
        (svg: string) =>
            `<div class="dk-subject">${svg}<div class="dk-stack"><h1>Hearts</h1></div></div>`,
    ],
] as const)
    test(`keeps every shape of a drawing ${place} at 3 to 1 in a contrast theme, whichever theme is saved`, async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'chromium', 'Chromium alone draws both contrast themes here');
        const svg =
            '<svg viewBox="0 0 300 200" role="img" aria-label="Three cards">' +
            '<rect id="shape" width="80" height="200" fill="var(--dk-fg)" />' +
            '<rect id="edge" x="100" width="80" height="200" fill="var(--dk-control)" />' +
            '<rect id="text" x="200" width="80" height="200" fill="currentColor" /></svg>';
        const fill = async (id: string) => (await style(page.locator(id), 'fill'))['fill'] ?? '';
        for (const system of ['light', 'dark'] as const)
            for (const theme of ['light', 'dark'] as const) {
                const at = `${theme} saved, ${system} system`;
                await page.emulateMedia({ colorScheme: system, forcedColors: 'none' });
                await draw(page, 1280, { body: `<main>${wrap(svg)}</main>`, theme });
                const plain = await fill('#shape');
                await page.emulateMedia({ colorScheme: system, forcedColors: 'active' });
                const { 'background-color': ground = '', color = '' } = await style(
                    page.locator('body'),
                    'background-color',
                    'color'
                );
                expect(await fill('#text'), `the text's color, ${at}`).toBe(color);
                for (const id of ['#shape', '#edge'])
                    expect(
                        contrast(await fill(id), ground),
                        `${id} on its ground, ${at}`
                    ).toBeGreaterThanOrEqual(3);
                await page.emulateMedia({ colorScheme: system, forcedColors: 'none' });
                expect(await fill('#shape'), `out of a contrast theme, ${at}`).toBe(plain);
                const body = await style(page.locator('body'), 'color');
                expect(plain, `the saved theme's own, ${at}`).toBe(body['color']);
            }
    });

test('keeps an icon, an svg out of sight or with no viewBox, and a drawing the page sizes at their own size in a hero', async ({
    page,
}) => {
    const icon =
        '<svg id="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 12h16" /></svg>';
    const classed = icon.replace('<svg ', '<svg class="dk-icon" ');
    const own = icon.replace('<svg ', '<svg class="own" ');
    const mark = icon.replace('<svg ', '<svg class="dk-site-mark" ');
    const unseen = '<svg id="icon" class="dk-visually-hidden" viewBox="0 0 800 600"></svg>';
    const boxless = '<svg id="icon" width="100" height="50"><path d="M4 12h16" /></svg>';
    const picture = /<img id="picture"[^>]*>/;
    for (const [name, body, size, tall] of [
        [
            'in a button',
            hero().replace(
                '</p></div>',
                `</p><p><button class="dk-button" type="button">${icon} Start</button></p></div>`
            ),
        ],
        [
            'in a link in a figure',
            hero().replace(picture, inFigure(`<a href="#round">${icon} The round</a>`)),
        ],
        [
            'in a caption',
            hero().replace(picture, inFigure('').replace('The table', `${icon} The table`)),
        ],
        [
            'in a demo in a figure',
            hero().replace(picture, inFigure(`<div><p>${icon} Ana</p></div>`)),
        ],
        ['dk-icon, straight in the hero', hero().replace(picture, classed), '1rem'],
        ['dk-icon, straight in a figure', hero().replace(picture, inFigure(classed)), '1rem'],
        ["by the page's rule, straight in the hero", hero().replace(picture, own), '5rem'],
        [
            "by the page's rule, straight in a figure",
            hero().replace(picture, inFigure(own)),
            '5rem',
        ],
        ['out of sight, straight in the hero', hero().replace(picture, unseen), '0px', '1px'],
        [
            'out of sight, straight in a figure',
            hero().replace(picture, inFigure(unseen)),
            '0px',
            '1px',
        ],
        [
            'with no viewBox, straight in the hero',
            hero().replace(picture, boxless),
            '100px',
            '50px',
        ],
        [
            'with no viewBox, straight in a figure',
            hero().replace(picture, inFigure(boxless)),
            '100px',
            '50px',
        ],
        ["a site's mark, straight in the hero", hero().replace(picture, mark), '1.75rem'],
        ["a site's mark, straight in a figure", hero().replace(picture, inFigure(mark)), '1.75rem'],
    ] as const)
        for (const width of [390, 1280]) {
            await draw(page, width, { body, css: '.own { width: 5rem; }' });
            const drawn = await box(page.locator('#icon'));
            const wide = size ?? '24px';
            const at = `${name} at ${String(width)}`;
            expect(drawn.width, at).toBeCloseTo(await lengthOf(page, wide), 0);
            expect(drawn.height, at).toBeCloseTo(await lengthOf(page, tall ?? wide), 0);
            expect(await sideways(page), at).toBe(0);
        }
});

for (const [name, example] of [
    ['band example', renderToStaticMarkup(bands)],
    ['hero of three parts', `<main>${renderToStaticMarkup(heroThird)}</main>`],
    ['hero with a drawing', `<main>${renderToStaticMarkup(heroDrawing)}</main>`],
] as const)
    test(`lays out the reference's ${name} with nothing pushed sideways`, async ({ page }) => {
        for (const width of [320, 1280]) {
            await writePage(page, { title: 'Bands', body: example, width });
            expect(await sideways(page)).toBe(0);
            const picture = await box(page.locator('.dk-band-hero > :is(img, svg)'));
            expect(picture.height).toBeGreaterThan(0);
        }
        await expectNoFindings(page);
    });

test('fills its cell beside taller words by cropping the picture, never stretching it', async ({
    page,
}) => {
    await draw(page, 1280, {
        body: hero('Keep score for any card game on one phone. '.repeat(40)),
    });
    const words = await box(page.locator('#words'));
    const picture = await box(page.locator('#picture'));
    expect(Math.round(picture.height)).toBe(Math.round(words.height));
    expect((await style(page.locator('#picture'), 'object-fit'))['object-fit']).toBe('cover');
});

test('pushes nothing sideways on a 320px phone at twice the text size', async ({
    page,
    browserName,
}) => {
    for (const body of [hero(), heroOfThree()]) {
        await draw(page, 320, { body });
        await doubled(page, browserName);
        expect(await sideways(page)).toBe(0);
        expect(await cutOff(page, '#words, #words > *')).toEqual([]);
    }
});

test("keeps a third part after the picture at 1024 wide and twice the browser's text size", async ({
    page,
    browserName,
}) => {
    // The 48rem switch moves with the browser's text size to 1536px, so the three stand one over
    // the other.
    await draw(page, 1024, { body: heroOfThree() });
    await doubled(page, browserName, { setting: true });
    const words = await box(page.locator('#words'));
    const picture = await box(page.locator('#picture'));
    const part = await box(page.locator('#part'));
    expect(picture.y).toBeGreaterThan(words.y + words.height);
    expect(part.y).toBeGreaterThan(picture.y + picture.height);
    expect(await sideways(page)).toBe(0);
});

test('pushes nothing sideways written on a content page at 320px and twice the text size', async ({
    page,
    browserName,
}) => {
    const on = hero()
        .replace(
            '<section class="dk-band" aria-labelledby="title"><div class="dk-band-hero">',
            '<section class="dk-page dk-band-hero" aria-labelledby="title">'
        )
        .replace('</div></section></main>', '</section></main>');
    expect(on).toContain('class="dk-page dk-band-hero"');
    await draw(page, 320, { body: on });
    await doubled(page, browserName);
    expect(await sideways(page)).toBe(0);
    expect(await cutOff(page, '#words, #words > *')).toEqual([]);
    await expectNoFindings(page);
});

test('pushes nothing sideways under wider text spacing at 48rem', async ({ page }) => {
    for (const body of [hero(), heroOfThree()]) {
        await draw(page, 768, { body, css: SPACED });
        expect(await sideways(page)).toBe(0);
        expect(await cutOff(page, '#words, #words > *')).toEqual([]);
    }
});

for (const colors of ['light', 'dark', 'forced'] as const) {
    test(`has no audit findings in ${colors === 'forced' ? 'forced colors' : `the ${colors} theme`}`, async ({
        page,
    }) => {
        if (colors === 'forced') await forceColors(page);
        for (const body of [hero(), heroOfThree({ figure: true })]) {
            await draw(page, 1280, { body, theme: colors === 'dark' ? 'dark' : 'light' });
            await showCopy(page);
            await expectNoFindings(page);
        }
    });
}
