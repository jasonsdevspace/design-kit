import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { bands, steps } from '../examples/examples.js';
import { asWritten, LAYOUTS } from '../examples/pieces.js';
import * as kit from '../src/react.js';
import { expectNoFindings } from './audit.js';
import {
    box,
    colorOf,
    contrast,
    groundOf,
    lengthOf,
    pixels,
    sideways,
    style,
    writePage,
} from './page.js';
import { brokenWords, cutOff, SPACED } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * A landing page's bands and a group of sections: every title and a band's heading in the face, the
 * weight and the size a page names, a band lining its content up with the column and spacing it by
 * the flow, its room above and below its own unless a page sets --dk-band-room, its prose and a
 * list of steps at the measure, a row and a switch in it reaching past its column by their ring,
 * its sides held on an app's page, nothing cut off on a narrow phone at twice the text size, a grid
 * in a band spacing its items by its gap alone, a stack in a grid's cell spacing what it holds by
 * the flow, a group of sections side by side on a wide page and one to a row on a phone, each
 * section with a page section's heading and steps, the group a section's step from what comes
 * before it, a section's subheading sized and spaced as an explainer's, a band set apart painted on
 * the card's ground with its words in contrast, a long word of a section's heading or a page's
 * title whole on a narrow phone at twice the text size, every heading in its level's order there,
 * over the body's text and no smaller as the text grows, the page's parts starting on one line, and
 * no audit findings.
 */

const BODY = `<main id="main-content">
<section class="dk-band" id="hero" aria-labelledby="title">
<div id="grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: 2rem; align-items: start">
<div class="dk-stack" id="stack"><p class="dk-eyebrow">For game night</p><h1 id="title">Game Table Tally</h1><p id="lead">Keep the score.</p><p id="stack-text">One phone passed around the table.</p><p><a href="#open">Open the app</a></p></div>
<div id="picture">A picture of the table.</div>
</div>
</section>
<section class="dk-band" id="games" aria-labelledby="games-title" style="--dk-band-room: 2rem">
<p class="dk-eyebrow">Your table</p><h2 id="games-title">The games it scores</h2><p id="games-text">Three games, each by its own rules.</p>
<section aria-labelledby="more"><h2 id="more">More to come</h2><p id="more-text">Each game by its own rules.</p></section>
</section>
<section class="dk-band" id="kinds-band" aria-labelledby="kinds-title"><h2 id="kinds-title">The kinds of game</h2>
<div class="dk-sections" id="kinds"><section aria-labelledby="cards"><h3 id="cards">Card games</h3><p id="cards-text">Flip 7 and Skyjo.</p></section></div>
</section>
<div class="dk-page" id="install">
<h1>Install the app</h1>
<p id="install-lead">Put it on your home screen.</p>
<div class="dk-sections" id="ways">
<section aria-labelledby="iphone"><h2 id="iphone">On an iPhone</h2><p id="iphone-text">Open it in Safari.</p></section>
<section aria-labelledby="android"><h2 id="android">On an Android phone</h2><p id="android-text">Open it in Chrome.</p></section>
</div>
<section aria-labelledby="offline"><h2 id="offline">With no connection</h2><p>It works with none.</p></section>
<h2 id="updates">Updates</h2>
<section id="updates-section" aria-labelledby="updates"><p>It updates itself.</p></section>
</div>
<section class="dk-band" id="reach" aria-labelledby="reach-title"><h2 id="reach-title">Recent games</h2>
<ul class="dk-rows" role="list" aria-label="Games"><li><a class="dk-row" id="band-row" href="#game">Flip 7</a></li></ul>
<div class="dk-theme-switch" id="band-switch" role="radiogroup" aria-label="Theme"><label class="dk-theme-switch-choice"><input type="radio" name="theme" checked><span>System</span></label><label class="dk-theme-switch-choice"><input type="radio" name="theme"><span>Light</span></label></div>
</section>
<div class="dk-page" id="reach-page"><h1>Menu</h1>
<ul class="dk-rows" role="list" aria-label="Places"><li><a class="dk-row" id="page-row" href="#home">Home</a></li></ul>
<div class="dk-theme-switch" id="page-switch" role="radiogroup" aria-label="Page theme"><label class="dk-theme-switch-choice"><input type="radio" name="page-theme" checked><span>System</span></label><label class="dk-theme-switch-choice"><input type="radio" name="page-theme"><span>Dark</span></label></div>
</div>
</main>`;

const open = (page: Page, width: number) => writePage(page, { width, title: 'Bands', body: BODY });

/** A length the element the locator finds computes, in pixels, to compare with a token's. */
const read = async (locator: Locator, name: string): Promise<number> =>
    pixels((await style(locator, name))[name]);

test("sizes a band's title, its heading and its sections, and keeps a group under the heading that names it", async ({
    page,
}) => {
    await open(page, 1280);
    const display = await lengthOf(page, 'var(--dk-text-display)');
    const heading = await lengthOf(page, 'var(--dk-text-heading)');
    const title = await lengthOf(page, 'var(--dk-text-title)');
    const under = await lengthOf(page, 'var(--dk-space-3)');
    expect(await read(page.locator('#title'), 'font-size')).toBe(display);
    expect(await read(page.locator('#games-title'), 'font-size')).toBe(heading);
    expect(await read(page.locator('#cards'), 'font-size')).toBe(title);
    expect(await read(page.locator('#cards-text'), 'margin-top')).toBe(under);
    // A group under the heading that names it stands the flow's step, and a section after text a
    // section's.
    expect(await read(page.locator('#kinds'), 'margin-top')).toBe(
        await lengthOf(page, 'var(--dk-space-4)')
    );
    expect(await read(page.locator('section:has(> #more)'), 'margin-top')).toBe(
        await lengthOf(page, 'var(--dk-space-7)')
    );
    expect(await read(page.locator('#more'), 'font-size')).toBe(title);
    expect(await read(page.locator('#more-text'), 'margin-top')).toBe(under);
    expect((await style(page.locator('#more-text'), 'margin-bottom'))['margin-bottom']).toBe('0px');
});

/**
 * Every title the kit sets, a band's heading and a section's in a band, inside a part of the page
 * marked by a class of the page's own, then a page's title and a band's heading outside it and a
 * title and a band's heading in a look with faces of its own.
 */
const TITLES = `<main id="main-content">
<div class="display-part">
<div class="dk-page"><h1 id="page-title">Install the app</h1></div>
<div class="dk-explainer"><h1 id="explainer-title">How the score is kept</h1></div>
<section class="dk-band" aria-labelledby="band-title"><h1 id="band-title">Game Table Tally</h1><h2 id="band-heading">The games it scores</h2><section aria-labelledby="section-heading"><h2 id="section-heading">Flip 7</h2></section></section>
<section class="dk-band" aria-labelledby="hero-title"><div class="dk-band-hero"><div class="dk-stack"><h1 id="hero-title">Keep score for any card game on one phone</h1></div><div>A picture of the table.</div></div></section>
<section class="dk-band" aria-labelledby="split-heading"><div class="dk-band-split"><div class="dk-stack"><h2 id="split-heading">Good company, great games</h2></div><p class="dk-actions"><a class="dk-button" href="#open">Open the app</a></p></div></section>
</div>
<div class="dk-page"><h1 id="outside-title">About</h1></div>
<section class="dk-band" aria-labelledby="outside-heading"><h2 id="outside-heading">Questions</h2></section>
<section class="dk-look" style="--dk-font-sans: Georgia, serif; --dk-font-mono: 'Courier New', monospace"><div class="dk-page"><h1 id="look-title">In a look</h1></div><section class="dk-band" aria-labelledby="look-heading"><h2 id="look-heading">Rules</h2></section></section>
</main>`;

const INSIDE_TITLES = ['page-title', 'explainer-title', 'band-title', 'hero-title'] as const;
const HEADINGS = ['band-heading', 'split-heading'] as const;
const OUTSIDE_TITLES = ['outside-title', 'look-title'] as const;
const SECTION_HEADING = 'section-heading';
const OUTSIDE_HEADING = 'outside-heading';
const LOOK_HEADING = 'look-heading';

/**
 * Each title's and heading's face, weight, size and line wrapping beside its parent's face, and
 * the faces and the weight a value computes to where it stands, read from a probe set in its
 * parent, since a token's text quotes differently from the face it computes to.
 */
const titles = (page: Page) =>
    page.evaluate(
        (ids) =>
            ids.map((id) => {
                const element = document.getElementById(id);
                if (!element?.parentElement) throw new Error(`expected #${id} drawn`);
                const parent = element.parentElement;
                const probe = (property: string, value: string) => {
                    const span = parent.appendChild(document.createElement('span'));
                    span.style.setProperty(property, value);
                    const computed = getComputedStyle(span).getPropertyValue(property);
                    span.remove();
                    return computed;
                };
                const style = getComputedStyle(element);
                return {
                    id,
                    face: style.fontFamily,
                    weight: style.fontWeight,
                    size: Number.parseFloat(style.fontSize),
                    wrap: style.getPropertyValue('text-wrap-style'),
                    around: getComputedStyle(parent).fontFamily,
                    display: probe('font-family', 'var(--dk-display-font)'),
                    mono: probe('font-family', 'var(--dk-font-mono)'),
                    strong: probe('font-weight', 'var(--dk-weight-strong)'),
                };
            }),
        [
            ...INSIDE_TITLES,
            ...HEADINGS,
            ...OUTSIDE_TITLES,
            SECTION_HEADING,
            OUTSIDE_HEADING,
            LOOK_HEADING,
        ]
    );

type Line = Awaited<ReturnType<typeof titles>>[number];

/** The lines among those read whose ids are listed. */
const among = (lines: readonly Line[], ids: readonly string[]): Line[] =>
    lines.filter((line) => ids.includes(line.id));

/** The line read for an id, or a failure that names it. */
const lineOf = (lines: readonly Line[], id: string): Line => {
    const line = lines.find((each) => each.id === id);
    if (!line) throw new Error(`expected #${id} read`);
    return line;
};

test('sets the titles in the face, the weight and the size a page names', async ({ page }) => {
    const draw = (css = '') =>
        writePage(page, { width: 1280, title: 'Titles', body: TITLES, css }).then(() =>
            titles(page)
        );
    // Nothing set: each line in the face around it at the heading's weight, the titles balanced.
    const unset = await draw();
    const display = await lengthOf(page, 'var(--dk-text-display)');
    const heading = await lengthOf(page, 'var(--dk-text-heading)');
    const title = await lengthOf(page, 'var(--dk-text-title)');
    for (const line of among(unset, [
        ...INSIDE_TITLES,
        ...HEADINGS,
        ...OUTSIDE_TITLES,
        OUTSIDE_HEADING,
    ])) {
        expect(line.face, line.id).toBe(line.around);
        expect(line.weight, line.id).toBe(line.strong);
    }
    for (const line of among(unset, [...INSIDE_TITLES, ...OUTSIDE_TITLES]))
        expect(line.wrap, line.id).toBe('balance');
    for (const line of among(unset, [
        'page-title',
        'explainer-title',
        'band-title',
        ...OUTSIDE_TITLES,
    ]))
        expect(line.size, line.id).toBe(display);
    expect(lineOf(unset, 'hero-title').size).toBe(await lengthOf(page, 'var(--dk-text-hero)'));
    for (const line of among(unset, [...HEADINGS, OUTSIDE_HEADING]))
        expect(line.size, line.id).toBe(heading);
    expect(lineOf(unset, SECTION_HEADING).size).toBe(title);
    expect(lineOf(unset, 'look-title').face, 'the look draws in a face of its own').not.toBe(
        lineOf(unset, 'outside-title').face
    );

    // Set on a part of the page by its own class: the lines inside it take the face and the
    // weight, its titles the size, and a title outside it keeps the sans at the display size.
    const part = await draw(
        '.display-part { --dk-display-font: Georgia, serif; --dk-display-weight: 400; --dk-page-title-size: 3rem; }'
    );
    const named = await lengthOf(page, '3rem');
    for (const line of among(part, [...INSIDE_TITLES, ...HEADINGS])) {
        expect(line.face, line.id).toBe(line.display);
        expect(line.face, line.id).not.toBe(line.around);
        expect(line.weight, line.id).toBe('400');
    }
    for (const line of among(part, INSIDE_TITLES)) expect(line.size, line.id).toBe(named);
    // A title's size never reaches a band's heading, which keeps the heading size.
    for (const line of among(part, [...HEADINGS, OUTSIDE_HEADING]))
        expect(line.size, line.id).toBe(heading);
    expect(lineOf(part, SECTION_HEADING).size).toBe(title);
    // A section's heading is not a band's, so it keeps the face around it.
    expect(lineOf(part, SECTION_HEADING).face).toBe(lineOf(part, SECTION_HEADING).around);
    for (const line of among(part, OUTSIDE_TITLES)) {
        expect(line.face, line.id).toBe(line.around);
        expect(line.weight, line.id).toBe(line.strong);
        expect(line.size, line.id).toBe(display);
    }

    // A band's heading size set on the part: its band's and its split band's headings take it, and
    // a section's heading, every title and a band's heading outside the part keep their sizes.
    const sized = await draw('.display-part { --dk-band-heading-size: 2.5rem; }');
    const band = await lengthOf(page, '2.5rem');
    for (const line of among(sized, HEADINGS)) expect(line.size, line.id).toBe(band);
    expect(lineOf(sized, OUTSIDE_HEADING).size).toBe(heading);
    expect(lineOf(sized, SECTION_HEADING).size).toBe(title);
    for (const line of among(sized, INSIDE_TITLES))
        expect(line.size, line.id).toBe(lineOf(unset, line.id).size);
    for (const line of among(sized, OUTSIDE_TITLES)) expect(line.size, line.id).toBe(display);

    // As the reference writes it, at a page title's size on the root and a look, so a look with a
    // page title size of its own draws its band headings at that size.
    const matched = await draw(
        ':root, .dk-look { --dk-page-title-size: 3rem; --dk-band-heading-size: var(--dk-page-title-size); } .dk-look { --dk-page-title-size: 2.25rem; }'
    );
    for (const line of among(matched, [...HEADINGS, OUTSIDE_HEADING]))
        expect(line.size, line.id).toBe(await lengthOf(page, '3rem'));
    expect(lineOf(matched, LOOK_HEADING).size).toBe(await lengthOf(page, '2.25rem'));
    expect(lineOf(matched, SECTION_HEADING).size).toBe(title);

    // Set on the root and a look, as the reference writes it, each look works the face out from
    // its own token, so a look with a mono face of its own draws its titles in it.
    const rooted = await draw(':root, .dk-look { --dk-display-font: var(--dk-font-mono); }');
    for (const line of rooted.filter(({ id }) => id !== SECTION_HEADING))
        expect(line.face, line.id).toBe(line.mono);
    expect(lineOf(rooted, 'look-title').face, 'the look keeps a mono face of its own').not.toBe(
        lineOf(rooted, 'outside-title').face
    );
});

/**
 * The size from which a band's heading gives way: where a word 7em wide fills a phone's column, the
 * screen less its two held side steps, and never under the body's size.
 */
const headingRoom = (page: Page): Promise<number> =>
    fontSizeOf(page, 'max(var(--dk-text-body), (100vw - 2 * var(--dk-space-4-held)) / 7)');

test("keeps a band's heading at a display size a page sets wherever a long word fits, and gives way under the title where it does not", async ({
    page,
}) => {
    const css = ':root, .dk-look { --dk-band-heading-size: clamp(2rem, 1.6rem + 2vw, 3rem); }';
    const ids = [...HEADINGS, OUTSIDE_HEADING, LOOK_HEADING];
    const headings = `#${ids.join(', #')}`;
    // The usual text size first, since another engine skips the rest at twice the size.
    for (const [width, scale] of [
        [320, 1],
        [390, 1],
        [1280, 1],
        [768, 2],
        [320, 2],
    ] as const) {
        await writePage(page, { width, title: 'Titles', body: TITLES, css });
        await textSize(page, scale);
        const at = `${String(width)} wide at ${String(scale)}x`;
        const own = await fontSizeOf(page, 'var(--dk-band-heading-size)');
        const lines = await titles(page);
        const fits = own <= (await headingRoom(page));
        // This width and text size is the one where the page's size does not fit, so a room that
        // came to fit it fails here, where the test would otherwise pass with the branch below
        // never run.
        if (width === 320 && scale === 2) expect(fits, `the page's size fits at ${at}`).toBe(false);
        if (fits)
            for (const line of among(lines, ids))
                expect(line.size, `${line.id} at ${at}`).toBe(own);
        else {
            // Where the page's size would break a long word, each heading gives way, its words
            // whole, no larger than the title it follows and no smaller than the body's text.
            const title = lineOf(lines, 'band-title').size;
            const body = await fontSizeOf(page, 'var(--dk-text-body)');
            for (const line of among(lines, [...ids, SECTION_HEADING])) {
                expect(line.size, `${line.id} at ${at}`).toBeLessThanOrEqual(title);
                expect(
                    line.size,
                    `${line.id} over the body's text at ${at}`
                ).toBeGreaterThanOrEqual(body);
            }
            expect(await brokenWords(page, headings), at).toEqual([]);
        }
        expect(await cutOff(page, headings), at).toEqual([]);
        expect(await sideways(page), at).toBe(0);
    }
});

test("lines a band's content up with the column and spaces it by the flow", async ({ page }) => {
    await open(page, 1280);
    // The column stands in the middle of 1280px, and content starts a step in from it.
    const side =
        (1280 - (await lengthOf(page, 'var(--dk-column)'))) / 2 +
        (await lengthOf(page, 'var(--dk-space-4)'));
    const sides = await style(page.locator('#games'), 'padding-left', 'padding-right');
    expect(sides).toEqual({
        'padding-left': `${String(side)}px`,
        'padding-right': `${String(side)}px`,
    });
    expect(await read(page.locator('#hero'), 'padding-top')).toBe(
        await lengthOf(page, 'var(--dk-space-7)')
    );
    // A page's own room above and below, set by its property, wins.
    expect((await style(page.locator('#games'), 'padding-top'))['padding-top']).toBe('32px');
    const eyebrow = await box(page.locator('#games .dk-eyebrow'));
    const heading = await box(page.locator('#games-title'));
    const text = await box(page.locator('#games-text'));
    expect(Math.round(heading.y - (eyebrow.y + eyebrow.height))).toBe(
        await lengthOf(page, 'var(--dk-space-1)')
    );
    expect(Math.round(text.y - (heading.y + heading.height))).toBe(
        await lengthOf(page, 'var(--dk-space-4)')
    );
});

test("spaces a grid's items in a band by its gap alone, and a stack's pieces by the flow", async ({
    page,
}) => {
    await open(page, 1280);
    const stack = await box(page.locator('#stack'));
    const picture = await box(page.locator('#picture'));
    expect(picture.y).toBe(stack.y);
    expect((await style(page.locator('#picture'), 'margin-top'))['margin-top']).toBe('0px');
    const title = await box(page.locator('#title'));
    const lead = await box(page.locator('#lead'));
    expect(Math.round(lead.y - (title.y + title.height))).toBe(
        await lengthOf(page, 'var(--dk-space-2)')
    );
    expect(await read(page.locator('#stack > p:last-child'), 'margin-top')).toBe(
        await lengthOf(page, 'var(--dk-space-4)')
    );
});

for (const [width, columns] of [
    [1280, 2],
    [390, 1],
] as const)
    test(`sets a group of sections ${String(columns)} to a row at ${String(width)} wide, each with a page section's heading and steps`, async ({
        page,
    }) => {
        await open(page, width);
        const iphone = await box(page.locator('#iphone'));
        const android = await box(page.locator('#android'));
        expect(iphone.y === android.y).toBe(columns === 2);
        for (const id of ['iphone', 'android']) {
            expect(await read(page.locator(`#${id}`), 'font-size')).toBe(
                await lengthOf(page, 'var(--dk-text-title)')
            );
            expect(await read(page.locator(`#${id}-text`), 'margin-top'), id).toBe(
                await lengthOf(page, 'var(--dk-space-3)')
            );
        }
        // The group stands a section's step under the lead, as the section after it does.
        expect(await read(page.locator('#ways'), 'margin-top')).toBe(
            await lengthOf(page, 'var(--dk-space-7)')
        );
    });

test('has no audit findings', async ({ page }) => {
    await open(page, 390);
    await expectNoFindings(page);
});

test("holds a band's and a stack's own prose to the measure, as a content page's", async ({
    page,
}) => {
    await open(page, 1280);
    const measure = (await style(page.locator('#install-lead'), 'max-width'))['max-width'];
    expect(measure).not.toBe('none');
    for (const id of ['#games-text', '#more-text', '#cards-text', '#stack-text'])
        expect((await style(page.locator(id), 'max-width'))['max-width'], id).toBe(measure);
});

/** The steps the reference shows, after a paragraph long enough to fill the measure. */
const PROSE_AND_STEPS = `<p id="prose">${'Each step waits for the one before it. '.repeat(6)}</p>${renderToStaticMarkup(steps).replace('<ol ', '<ol id="steps" ')}`;

for (const [where, write, widths] of [
    ['a page', (inner: string) => `<main class="dk-page">${inner}</main>`, [768, 1280]],
    [
        "a page's section",
        (inner: string) => `<main class="dk-page"><section>${inner}</section></main>`,
        [768, 1280, 320],
    ],
    ['a stack', (inner: string) => `<main class="dk-stack">${inner}</main>`, [768, 1280]],
    ['a band', (inner: string) => `<main><div class="dk-band">${inner}</div></main>`, [768, 1280]],
    [
        'a section of a group',
        (inner: string) => `<main class="dk-sections"><section>${inner}</section></main>`,
        [1280],
    ],
    [
        'an explainer',
        (inner: string) => `<main class="dk-explainer"><section>${inner}</section></main>`,
        [1280],
    ],
] as const)
    test(`holds a list of steps in ${where} to the width of the prose beside it`, async ({
        page,
        browserName,
    }) => {
        for (const width of widths) {
            await writePage(page, { width, title: 'Steps', body: write(PROSE_AND_STEPS) });
            const same = async (what: string) => {
                const prose = await box(page.locator('#prose'));
                const list = await box(page.locator('#steps'));
                expect(list.width, what).toBeCloseTo(prose.width, 0);
                expect(await sideways(page), what).toBe(0);
            };
            await same(`${String(width)} wide`);
            if (width !== 320) continue;
            await doubled(page, browserName);
            await same('320 wide at twice the text size');
        }
    });

test('gives a list of steps the column where a page sets --dk-measure on it', async ({ page }) => {
    const body = `<main class="dk-page"><section id="column">${PROSE_AND_STEPS.replace('<ol ', '<ol style="--dk-measure: none" ')}</section></main>`;
    await writePage(page, { width: 1280, title: 'Steps', body });
    const column = await box(page.locator('#column'));
    expect((await box(page.locator('#steps'))).width).toBeCloseTo(column.width, 0);
    expect((await box(page.locator('#prose'))).width).toBeLessThan(column.width);
});

/**
 * The kinds of page that end on a band's room, each as it writes its main around what it holds: a
 * content page, an explainer that is the page's main, and an explainer straight in a plain main.
 */
const PAGE_KINDS = [
    [
        'a content page',
        (inner: string) => `<main id="main-content" class="dk-page">${inner}</main>`,
    ],
    [
        'an explainer as main',
        (inner: string) => `<main id="main-content" class="dk-explainer">${inner}</main>`,
    ],
    [
        'an explainer in main',
        (inner: string) =>
            `<main id="main-content"><div class="dk-explainer">${inner}</div></main>`,
    ],
] as const;

/**
 * A page of the kind given and then a band, each the last piece before a footer, the page's last
 * piece followed by what is given, such as a piece out of sight.
 */
const ends = (
    after: string,
    write: (inner: string) => string = PAGE_KINDS[0][1]
) => `${write(`<h1>About</h1><p id="page-last">It keeps the score.</p>${after}`)}
<footer class="dk-footer" id="page-footer"><p>Game Table Tally</p></footer>
<div><section class="dk-band" id="end-band" aria-label="Install"><h2>Install it</h2><p id="band-last">Put it on your home screen.</p></section></div>
<footer class="dk-footer" id="band-footer"><p>Game Table Tally</p></footer>`;

for (const [kind, write] of PAGE_KINDS)
    for (const room of ['', '4rem'])
        for (const [last, after] of [
            ['', ''],
            [', its last piece out of sight', '<p hidden>Later rounds.</p>'],
        ] as const)
            test(`ends ${kind} on a band's room before the footer${room ? ` with --dk-band-room at ${room}` : ''}${last}`, async ({
                page,
            }) => {
                await writePage(page, {
                    width: 1280,
                    title: 'Ends',
                    body: ends(after, write),
                    css: room ? `:root { --dk-band-room: ${room} }` : '',
                });
                // The room from the last piece to the footer's rule is a band's room and the
                // footer's step, after the page as after the band.
                const gap = async (piece: string, footer: string): Promise<number> => {
                    const end = await box(page.locator(piece));
                    return Math.round((await box(page.locator(footer))).y - (end.y + end.height));
                };
                const expected = Math.round(
                    (await lengthOf(page, room || 'var(--dk-space-7)')) +
                        (await lengthOf(page, 'var(--dk-space-6)'))
                );
                expect(await gap('#band-last', '#band-footer')).toBe(expected);
                expect(await gap('#page-last', '#page-footer')).toBe(expected);
            });

/** A page's markup as given, in a footer page with the class on the body or a root. */
const inFooterPage = async (
    page: Page,
    mount: 'body' | 'root',
    inner: string,
    room: string
): Promise<void> => {
    // A screen shorter than the page, so the column's height moves nothing.
    await writePage(page, {
        width: 1280,
        height: 100,
        title: 'Ends',
        body: mount === 'root' ? `<div class="dk-footer-page">${inner}</div>` : inner,
        css: room ? `:root { --dk-band-room: ${room} }` : '',
    });
    if (mount === 'body')
        await page.evaluate(() => {
            document.body.className = 'dk-footer-page';
        });
};

/** The room from the piece to the footer's rule, to the pixel. */
const gapOf = async (page: Page, piece: string, footer: string): Promise<number> => {
    const end = await box(page.locator(piece));
    return Math.round((await box(page.locator(footer))).y - (end.y + end.height));
};

/** A band's room, as set or as the page sets it, and the footer's step, to the pixel. */
const endRoom = async (page: Page, room: string): Promise<number> =>
    Math.round(
        (await lengthOf(page, room || 'var(--dk-space-7)')) +
            (await lengthOf(page, 'var(--dk-space-6)'))
    );

for (const [kind, write] of PAGE_KINDS)
    for (const mount of ['body', 'root'] as const)
        for (const room of ['', '4rem'])
            for (const [last, after] of [
                ['', ''],
                [', its last piece out of sight', '<p hidden>Later rounds.</p>'],
            ] as const)
                test(`ends ${kind} in a footer page on a band's room before the footer, the class on the ${mount}${room ? `, with --dk-band-room at ${room}` : ''}${last}`, async ({
                    page,
                }) => {
                    await inFooterPage(page, mount, ends(after, write), room);
                    expect(await gapOf(page, '#page-last', '#page-footer')).toBe(
                        await endRoom(page, room)
                    );
                });

for (const mount of ['body', 'root'] as const)
    test(`ends a content page inside a footer page's main on a band's room before the footer, the class on the ${mount}`, async ({
        page,
    }) => {
        await inFooterPage(
            page,
            mount,
            `<main id="main-content"><div class="dk-page"><h1>About</h1><p id="page-last">It keeps the score.</p></div></main>
<footer class="dk-footer" id="page-footer"><p>Game Table Tally</p></footer>`,
            ''
        );
        expect(await gapOf(page, '#page-last', '#page-footer')).toBe(await endRoom(page, ''));
    });

test('ends an explainer with no footer after it as a content page with no footer ends', async ({
    page,
}) => {
    const ends = async (write: (inner: string) => string): Promise<number> => {
        await writePage(page, {
            width: 1280,
            title: 'Ends',
            body: write('<h1>About</h1><p id="page-last">It keeps the score.</p>'),
        });
        return read(page.locator('#page-last'), 'margin-bottom');
    };
    const content = await ends(PAGE_KINDS[0][1]);
    expect(content).toBe(await endRoom(page, ''));
    for (const [kind, write] of PAGE_KINDS.slice(1)) expect(await ends(write), kind).toBe(content);
});

test("ends an explainer last in sight in main, a piece out of sight after it, on a band's room before the footer", async ({
    page,
}) => {
    await writePage(page, {
        width: 1280,
        title: 'Ends',
        body: `<main id="main-content"><div class="dk-explainer"><h1>About</h1><p id="page-last">It keeps the score.</p></div><p hidden>Later rounds.</p></main>
<footer class="dk-footer" id="page-footer"><p>Game Table Tally</p></footer>`,
    });
    expect(await gapOf(page, '#page-last', '#page-footer')).toBe(await endRoom(page, ''));
});

for (const [where, write] of [
    [
        'with a piece after it in main',
        (inner: string) =>
            `<main id="main-content"><div class="dk-explainer">${inner}</div><p id="after">Later rounds.</p></main>`,
    ],
    [
        'with a piece after it in a content page as main',
        (inner: string) =>
            `<main id="main-content" class="dk-page"><div class="dk-explainer">${inner}</div><p id="after">Later rounds.</p></main>`,
    ],
    [
        "wrapped in an element of the page's own in main",
        (inner: string) =>
            `<main id="main-content"><div><div class="dk-explainer">${inner}</div></div></main>`,
    ],
] as const)
    test(`ends an explainer ${where} at its last piece`, async ({ page }) => {
        await writePage(page, {
            width: 1280,
            title: 'Ends',
            body: `${write('<h1>About</h1><p id="page-last">It keeps the score.</p>')}
<footer class="dk-footer"><p>Game Table Tally</p></footer>`,
        });
        expect(await read(page.locator('#page-last'), 'margin-bottom')).toBe(0);
    });

test('ends an explainer drawn in a card, as the site draws its copies, at its last piece', async ({
    page,
}) => {
    await writePage(page, {
        width: 1280,
        title: 'Explainer pieces',
        body: `<main id="main-content" class="dk-page"><h1>Explainer pieces</h1><div class="dk-panel"><div class="site-explained dk-explainer" id="copy"><h2>Steps</h2><p id="copy-last">The order names a product.</p></div></div></main>
<footer class="dk-footer"><p>Design kit</p></footer>`,
    });
    expect(await read(page.locator('#copy-last'), 'margin-bottom')).toBe(0);
    const last = await box(page.locator('#copy-last'));
    const copy = await box(page.locator('#copy'));
    expect(Math.round(copy.y + copy.height)).toBe(Math.round(last.y + last.height));
});

test("ends a content page whose last piece is a band on the band's own room before the footer", async ({
    page,
}) => {
    await writePage(page, {
        width: 1280,
        title: 'Ends',
        body: `<main id="main-content" class="dk-page"><h1>About</h1><section class="dk-band" aria-label="Install"><h2>Install it</h2><p id="band-last">Put it on your home screen.</p></section></main>
<footer class="dk-footer" id="page-footer"><p>Game Table Tally</p></footer>`,
    });
    expect(await gapOf(page, '#band-last', '#page-footer')).toBe(await endRoom(page, ''));
});

test('ends a content page in a picture at its last piece, since no footer follows it there', async ({
    page,
}) => {
    await writePage(page, {
        width: 1280,
        title: 'A picture',
        body: `<main><div class="dk-picture" id="picture" inert><div class="dk-page" id="pictured"><h1>About</h1><p id="pictured-last">It keeps the score.</p></div></div></main>`,
    });
    expect(await read(page.locator('#pictured-last'), 'margin-bottom')).toBe(0);
    const last = await box(page.locator('#pictured-last'));
    const picture = await box(page.locator('#picture'));
    expect(Math.round(picture.y + picture.height)).toBe(Math.round(last.y + last.height));
});

test('ends a content page that is itself the picture at its last piece', async ({ page }) => {
    await writePage(page, {
        width: 1280,
        title: 'A picture',
        body: `<main><div class="dk-page dk-picture" id="picture" inert><h1>About</h1><p id="pictured-last">It keeps the score.</p></div></main>`,
    });
    expect(await read(page.locator('#pictured-last'), 'margin-bottom')).toBe(0);
    const last = await box(page.locator('#pictured-last'));
    const picture = await box(page.locator('#picture'));
    expect(Math.round(picture.y + picture.height)).toBe(Math.round(last.y + last.height));
});

test("keeps a content page's section a section's step under the page's own heading", async ({
    page,
}) => {
    await open(page, 1280);
    expect(await read(page.locator('#updates-section'), 'margin-top')).toBe(
        await lengthOf(page, 'var(--dk-space-7)')
    );
});

/** A section of a release, with its id, as a releases page writes one. */
const release = (id: string) =>
    `<section id="${id}" aria-labelledby="${id}-title"><h2 id="${id}-title">${id}</h2><p>What changed in it.</p></section>`;

/** A row of page numbers, as a releases page writes one after its last section. */
const PAGES = `<nav class="dk-actions" id="after" aria-label="Release pages"><a class="dk-button" href="#one" aria-label="Page 1">1</a><a class="dk-button" href="#two" aria-label="Page 2" aria-current="page">2</a></nav>`;

for (const where of ['content page', 'band'] as const)
    for (const [between, pieces] of [
        ['nothing', ''],
        ['a piece out of sight', '<span class="dk-visually-hidden">Pages follow.</span>'],
        [
            'a run of pieces out of sight',
            '<span class="dk-visually-hidden">Pages follow.</span><dialog aria-label="Notes"><p>Notes.</p></dialog>',
        ],
        ['a script', '<script type="application/json">{}</script>'],
    ] as const)
        test(`stands a piece after a ${where}'s last section a section's step from it, with ${between} between`, async ({
            page,
        }) => {
            const [open, close] =
                where === 'band'
                    ? ['<section class="dk-band" aria-label="Releases">', '</section>']
                    : ['<main class="dk-page">', '</main>'];
            await writePage(page, {
                width: 1280,
                title: 'Pages',
                body: `${open}<h1>Releases</h1>${release('first')}${release('second')}${pieces}${PAGES}<p id="then">Older versions are on GitHub.</p>${close}`,
            });
            expect(await gapOf(page, '#second', '#after')).toBe(
                Math.round(await lengthOf(page, 'var(--dk-space-7)'))
            );
            // Only the piece right after the section takes it, and the flow goes on by its own step.
            expect(await gapOf(page, '#after', '#then')).toBe(
                Math.round(await lengthOf(page, 'var(--dk-space-4)'))
            );
        });

test("keeps a content page's flow between its sections at the flow's step past the first piece after one", async ({
    page,
}) => {
    await writePage(page, {
        width: 1280,
        title: 'Pages',
        body: `<main class="dk-page"><h1>Releases</h1>${release('first')}<p id="one">The first line.</p><p id="two">The second line.</p>${release('second')}${PAGES}</main>`,
    });
    const section = Math.round(await lengthOf(page, 'var(--dk-space-7)'));
    const flow = Math.round(await lengthOf(page, 'var(--dk-space-4)'));
    expect(await gapOf(page, '#first', '#one')).toBe(section);
    expect(await gapOf(page, '#one', '#two')).toBe(flow);
    expect(await gapOf(page, '#two', '#second')).toBe(section);
    expect(await gapOf(page, '#second', '#after')).toBe(section);
});

test("stands a piece after a footer page's last section a section's step from it, the column keeping its own margins", async ({
    page,
}) => {
    await writePage(page, {
        width: 1280,
        title: 'Pages',
        body: `<main class="dk-page"><h1>Releases</h1>${release('first')}${release('second')}<span class="dk-visually-hidden">Pages follow.</span>${PAGES}</main><footer class="dk-footer"><p>The design kit</p></footer>`,
    });
    await page.evaluate(() => {
        document.body.className = 'dk-footer-page';
    });
    expect(await gapOf(page, '#second', '#after')).toBe(
        Math.round(await lengthOf(page, 'var(--dk-space-7)'))
    );
});

test("keeps the flow's step after a band on a content page, whose own room stands for the section's", async ({
    page,
}) => {
    await writePage(page, {
        width: 1280,
        title: 'Pages',
        body: `<main class="dk-page"><h1>About</h1><section class="dk-band" id="band" aria-label="Install"><h2>Install it</h2><p>Put it on your home screen.</p></section><p id="then">It works offline too.</p></main>`,
    });
    expect(await gapOf(page, '#band', '#then')).toBe(
        Math.round(await lengthOf(page, 'var(--dk-space-4)'))
    );
});

/** A group of two sections with the id given. */
const groupOf = (id: string) =>
    `<div class="dk-sections" id="${id}"><section><h2>Scores</h2><p>Ana leads.</p></section><section><h2>Rules</h2><p>Two decks.</p></section></div>`;

for (const [kind, held] of [
    ['a group after a section in a content page', `${release('first')}${groupOf('second')}`],
    ['a section after a group in a content page', `${groupOf('first')}${release('second')}`],
    [
        'a group after a group in a band',
        `<section class="dk-band" aria-label="Rounds">${groupOf('first')}${groupOf('second')}</section>`,
    ],
    [
        'a band after a section in a content page',
        `${release('first')}<section class="dk-band" id="second" aria-label="Install"><h2>Install it</h2><p>Put it on your home screen.</p></section>`,
    ],
] as const)
    test(`keeps ${kind} a section's step from it, at the usual and twice the text size`, async ({
        page,
        browserName,
    }) => {
        for (const [width, doubling] of [
            [1280, false],
            [320, true],
        ] as const) {
            await writePage(page, {
                width,
                title: 'Rounds',
                body: `<main class="dk-page"><h1>Rounds</h1>${held}</main>`,
            });
            if (doubling) await doubled(page, browserName);
            expect(await gapOf(page, '#first', '#second'), `at ${String(width)}px`).toBe(
                Math.round(await lengthOf(page, 'var(--dk-space-7)'))
            );
        }
    });

for (const [where, write] of [
    [
        'a content page',
        (popover: string) =>
            `<main id="main-content" class="dk-page"><h1>Releases</h1>${release('first')}${release('second')}${popover}</main>`,
    ],
    [
        'a band, the popover in the band',
        (popover: string) =>
            `<main id="main-content" class="dk-page"><h1>About</h1><section class="dk-band" aria-label="Releases"><h2>Releases</h2>${release('first')}${release('second')}${popover}</section></main>`,
    ],
    [
        'a band, the popover after it',
        (popover: string) =>
            `<main id="main-content" class="dk-page"><h1>About</h1><section class="dk-band" aria-label="Releases"><h2>Releases</h2>${release('first')}${release('second')}</section>${popover}</main>`,
    ],
] as const)
    test(`ends ${where} on the room it has with nothing after its last section, with a popover after it closed and open`, async ({
        page,
    }) => {
        const draw = (popover: string) =>
            writePage(page, {
                width: 1280,
                title: 'Ends',
                body: `${write(popover)}<footer class="dk-footer" id="page-footer"><p>Game Table Tally</p></footer>`,
            });
        await draw('');
        const alone = await gapOf(page, '#second', '#page-footer');
        expect(alone).toBe(await endRoom(page, ''));
        await draw('<div id="notes" popover><p>Notes.</p></div>');
        expect(await gapOf(page, '#second', '#page-footer'), 'closed').toBe(alone);
        await page.locator('#notes').evaluate((popover) => {
            if (popover instanceof HTMLElement) popover.showPopover();
        });
        await expect(page.locator('#notes')).toBeVisible();
        expect(await gapOf(page, '#second', '#page-footer'), 'open').toBe(alone);
    });

/** A piece a page shows on screen and leaves off paper, as a page writes an invitation. */
const MARKED = '<p class="dk-hidden-in-print" id="marked">Get in touch to talk about a role.</p>';

/**
 * Each page a piece marked hidden in print ends or sits in, written with MARKED where it stands,
 * the piece measured to the next, and whether a section's step stands under that piece's section
 * on screen. A footer page is drawn with the class on the body.
 */
const PRINTED: readonly {
    readonly kind: string;
    readonly body: string;
    readonly from: string;
    readonly to: string;
    readonly footerPage?: boolean;
}[] = [
    {
        kind: 'a content page, the piece last',
        body: `<main id="main-content" class="dk-page"><h1>Career</h1>${release('first')}${release('second')}MARKED</main>`,
        from: '#second',
        to: '#page-footer',
    },
    {
        kind: 'a content page, the piece before a popover',
        body: `<main id="main-content" class="dk-page"><h1>Career</h1>${release('first')}${release('second')}MARKED<div popover><p>Notes.</p></div></main>`,
        from: '#second',
        to: '#page-footer',
    },
    {
        kind: 'a band in a content page, the piece last in it',
        body: `<main id="main-content" class="dk-page"><h1>Career</h1><section class="dk-band" aria-label="Roles"><h2>Roles</h2>${release('first')}${release('second')}MARKED</section></main>`,
        from: '#second',
        to: '#page-footer',
    },
    {
        kind: 'a band last in a content page, the piece after it',
        body: `<main id="main-content" class="dk-page"><h1>Career</h1><section class="dk-band" id="band" aria-label="Roles"><h2>Roles</h2>${release('first')}</section>MARKED</main>`,
        from: '#band',
        to: '#page-footer',
    },
    {
        kind: 'a content page, the piece between two sections',
        body: `<main id="main-content" class="dk-page"><h1>Career</h1>${release('first')}MARKED${release('second')}</main>`,
        from: '#first',
        to: '#second',
    },
    {
        kind: 'an explainer as main, the piece last',
        body: `<main id="main-content" class="dk-explainer"><h1>Career</h1><section id="second"><h2>Roles</h2><p>What each role held.</p></section>MARKED</main>`,
        from: '#second',
        to: '#page-footer',
    },
    {
        kind: 'an explainer as main ending in a band, the piece after it',
        body: `<main id="main-content" class="dk-explainer"><h1>Career</h1><section class="dk-band" id="band" aria-label="Roles"><h2>Roles</h2><p>What each role held.</p></section>MARKED</main>`,
        from: '#band',
        to: '#page-footer',
    },
    {
        kind: 'an explainer last in main, the piece last in it',
        body: `<main id="main-content"><div class="dk-explainer"><h1>Career</h1><section id="second"><h2>Roles</h2><p>What each role held.</p></section>MARKED</div></main>`,
        from: '#second',
        to: '#page-footer',
    },
    {
        kind: 'a footer page, the piece last',
        body: `<main id="main-content" class="dk-page"><h1>Career</h1>${release('first')}${release('second')}MARKED</main>`,
        from: '#second',
        to: '#page-footer',
        footerPage: true,
    },
];

/** A page of PRINTED with the piece given in place of MARKED, in the medium given. */
const drawPrinted = async (
    page: Page,
    { body, footerPage = false }: (typeof PRINTED)[number],
    piece: string,
    { media, css = '' }: { readonly media: 'print' | 'screen'; readonly css?: string }
): Promise<void> => {
    await page.emulateMedia({ media });
    await writePage(page, {
        width: 1280,
        // A screen shorter than the page, so a footer page's column moves nothing.
        height: 100,
        title: 'Printed',
        body: `${body.replace('MARKED', piece)}<footer class="dk-footer" id="page-footer"><p>Game Table Tally</p></footer>`,
        css,
    });
    if (footerPage)
        await page.evaluate(() => {
            document.body.className = 'dk-footer-page';
        });
};

for (const printed of PRINTED)
    test(`passes over a piece hidden in print when it prints ${printed.kind}, and keeps it on screen`, async ({
        page,
    }) => {
        const { from, to } = printed;
        await drawPrinted(page, printed, '', { media: 'print' });
        const without = await gapOf(page, from, to);
        await drawPrinted(page, printed, MARKED, { media: 'print' });
        await expect(page.locator('#marked')).toBeHidden();
        expect(await gapOf(page, from, to), 'on paper').toBe(without);
        // On screen the piece is in sight, so it stands where any piece would.
        await drawPrinted(page, printed, '<p id="marked">Get in touch to talk about a role.</p>', {
            media: 'screen',
        });
        const shown = await gapOf(page, from, '#marked');
        await drawPrinted(page, printed, MARKED, { media: 'screen' });
        await expect(page.locator('#marked')).toBeVisible();
        expect(await gapOf(page, from, '#marked'), 'on screen').toBe(shown);
    });

test("leaves a piece hidden in print off paper whatever display the page's own rule gives it", async ({
    page,
}) => {
    const [first] = PRINTED;
    if (!first) throw new Error('expected a page to print');
    await drawPrinted(page, first, MARKED, { media: 'print', css: '#marked { display: grid }' });
    await expect(page.locator('#marked')).toBeHidden();
    await drawPrinted(page, first, MARKED, { media: 'screen', css: '#marked { display: grid }' });
    await expect(page.locator('#marked')).toBeVisible();
});

test('keeps focus on a Print button hidden in print as it is pressed, and leaves it off paper', async ({
    page,
}) => {
    const [first] = PRINTED;
    if (!first) throw new Error('expected a page to print');
    await drawPrinted(
        page,
        first,
        '<p class="dk-hidden-in-print"><button type="button" class="dk-button" id="print" onclick="window.print()">Print this page</button></p>',
        { media: 'screen' }
    );
    // The browser's own print dialog is stubbed and counted, so the press finishes at once.
    await page.evaluate(() => {
        Object.assign(window, { printed: 0 });
        window.print = () => {
            Object.assign(window, { printed: 1 });
        };
    });
    const button = page.locator('#print');
    await button.focus();
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
    await expect(button).toBeFocused();
    // Printing lays out a copy of the page and leaves the screen's alone, while emulating print
    // lays out the screen itself as paper, where a browser takes focus off a button it no longer
    // draws, so focus is read on screen and the button's absence under emulation.
    await page.emulateMedia({ media: 'print' });
    await expect(button).toBeHidden();
});

test("reaches a row and a switch past a band's column by their ring, as on a content page", async ({
    page,
}) => {
    await open(page, 1280);
    for (const [band, content] of [
        ['#band-row', '#page-row'],
        ['#band-switch', '#page-switch'],
    ] as const) {
        const margin = (await style(page.locator(content), 'margin-left'))['margin-left'];
        expect(margin).not.toBe('0px');
        expect((await style(page.locator(band), 'margin-left'))['margin-left'], band).toBe(margin);
    }
});

test('keeps every word whole and nothing sideways on a 320px phone at twice the text size', async ({
    page,
}) => {
    await open(page, 320);
    await textSize(page, 2);
    // A row reaches past its list by its ring, which shows rather than cuts, so the words are measured.
    expect(
        await cutOff(page, 'main :is(h1, h2, h3, p, .dk-row, .dk-theme-switch, section)')
    ).toEqual([]);
    expect(await brokenWords(page, 'main :is(h1, h2, h3, p)')).toEqual([]);
    expect(await sideways(page)).toBe(0);
});

test("holds a band's sides at a phone's step on an app's page at twice the text size", async ({
    page,
}) => {
    await writePage(page, {
        width: 320,
        title: 'Bands in an app',
        body: '<div class="dk-app"><section class="dk-band" id="app-band"><h2>Players</h2></section></div>',
    });
    await textSize(page, 2);
    const sides = await style(page.locator('#app-band'), 'padding-left', 'padding-right');
    expect(sides).toEqual({ 'padding-left': '16px', 'padding-right': '16px' });
});

test('names a band a visitor would jump to and no section inside a group, in the reference and on the site', async ({
    page,
}) => {
    const drawn = (name: string) => {
        const state = LAYOUTS.find((control) => control.name === name)?.states[0];
        if (state === undefined) throw new Error(`no state for ${name}`);
        return renderToStaticMarkup(state.draw(kit, asWritten));
    };
    // The hero opens the main content the skip link lands on, so it is no stop of its own, and
    // a group's sections are reached by their headings.
    for (const [name, body, regions] of [
        ['the reference', renderToStaticMarkup(bands), ['Install it']],
        ['Bands and a hero', drawn('Bands and a hero'), []],
        ['Groups of sections', drawn('Groups of sections'), ['Install it']],
    ] as const) {
        await writePage(page, { title: 'Bands', body });
        // Each region found by the name a screen reader gives it, and no other region.
        await expect(page.getByRole('region'), name).toHaveCount(regions.length);
        for (const region of regions)
            await expect(page.getByRole('region', { name: region, exact: true }), name).toHaveCount(
                1
            );
        await expect(page.locator('.dk-sections').getByRole('region'), name).toHaveCount(0);
    }
});

/** A content page and a band, each with a section that holds a subheading, and a band set apart. */
const SUBHEADINGS = `<main>
<div class="dk-page"><h1>Tokens</h1>
<section aria-labelledby="scale"><h2 id="scale">Scale</h2><p>Every size the kit sets.</p><h3 id="page-sub">Spacing</h3><p id="page-sub-text">Steps for room.</p></section>
</div>
<section class="dk-band" aria-labelledby="band-title"><h2 id="band-title">Games</h2>
<section aria-labelledby="cards-sub"><h2 id="cards-sub">Cards</h2><p>Played with a deck.</p><h3 id="band-sub">Flip 7</h3><p id="band-sub-text">Flip until you stop.</p></section>
</section>
<div class="dk-page"><h1>Install</h1><h2>Ways</h2><section class="dk-band" aria-labelledby="band-own"><h3 id="band-own">On a phone</h3><p id="band-own-text">Add it to the home screen.</p></section></div>
<section class="dk-band dk-band-apart" id="apart" aria-labelledby="apart-title"><h2 id="apart-title">Pass it around</h2><p id="apart-text">One phone keeps the whole table's score. <a href="#more">Read more</a></p><p class="dk-note" id="apart-quiet">Works with no connection.</p></section>
</main>`;

for (const theme of ['light', 'dark'] as const) {
    test(`sizes and spaces a section's subheading on a content page and a band as an explainer's in the ${theme} theme`, async ({
        page,
    }) => {
        await writePage(page, { title: 'Subheadings', body: SUBHEADINGS, theme });
        const body = await lengthOf(page, 'var(--dk-text-body)');
        for (const id of ['page-sub', 'band-sub']) {
            const heading = page.locator(`#${id}`);
            expect(await read(heading, 'font-size'), id).toBe(body);
            expect((await style(heading, 'font-weight'))['font-weight'], id).toBe('600');
            expect(await read(heading, 'margin-top'), id).toBe(
                await lengthOf(page, 'var(--dk-space-5)')
            );
            expect(await read(page.locator(`#${id}-text`), 'margin-top'), id).toBe(
                await lengthOf(page, 'var(--dk-space-1)')
            );
        }
        // A band's own heading, written in a content page, is no subheading of the page's section.
        const own = page.locator('#band-own');
        expect(await read(own, 'font-size')).not.toBe(body);
        expect(await read(own, 'margin-top')).toBe(0);
        // Its text stands the band's flow step under it, not a subheading's short step.
        expect(await read(page.locator('#band-own-text'), 'margin-top')).toBe(
            await lengthOf(page, 'var(--dk-space-4)')
        );
    });

    test(`paints a band set apart on the card's ground, its words in contrast, in the ${theme} theme`, async ({
        page,
    }) => {
        await writePage(page, { title: 'A band apart', body: SUBHEADINGS, theme });
        const surface = await colorOf(page, 'var(--dk-surface)');
        expect(surface).not.toBe(await colorOf(page, 'var(--dk-bg)'));
        const band = page.locator('#apart');
        expect((await style(band, 'background-color'))['background-color']).toBe(surface);
        // A piece in it, such as a tile or a code block, steps back to the page's ground.
        const grounds = await band.evaluate((element) => {
            const probe = document.createElement('span');
            element.append(probe);
            const colors = ['--dk-ground', '--dk-ground-step'].map((name) => {
                probe.style.color = `var(${name})`;
                return getComputedStyle(probe).color;
            });
            probe.remove();
            return colors;
        });
        expect(grounds).toEqual([surface, await colorOf(page, 'var(--dk-bg)')]);
        for (const id of ['#apart-title', '#apart-text', '#apart-text a', '#apart-quiet']) {
            const words = page.locator(id);
            const color = (await style(words, 'color'))['color'] ?? '';
            expect(contrast(color, await groundOf(words)), id).toBeGreaterThanOrEqual(4.5);
        }
        await expectNoFindings(page);
    });
}

/*
 * A band's heading with its action: written inside a band, on the band itself, inside a content
 * page, inside a panel and inside a stack in a panel, the row spans what holds it, its heading at a
 * band heading's size wherever a long word fits it and under the page's title where it does not,
 * every word whole, the heading's stack at its start and the action at its end, centered on the
 * stack, on one line, and the action under the heading at its start, the step of what holds the
 * row below it, where the two do not fit. A band written with the class inside a stack in a panel
 * stands the panel's step from the piece before it, and a heading with a word too long for the
 * line breaks it rather than push the page sideways.
 */
const SPLIT_ROW = (id: string, heading = 'Good company, great games') =>
    `<div class="dk-stack" id="${id}-stack"><p class="dk-eyebrow">Another round?</p><h2 id="${id}-heading">${heading}</h2></div>` +
    `<p class="dk-actions"><a class="dk-button dk-button-accent dk-button-large" id="${id}-button" href="/app/">Open the app</a></p>`;

const SPLITS = `<main id="main-content">
<div class="dk-page"><h1 id="splits-title">Another round</h1></div>
<section class="dk-band" id="in-band" aria-label="Inside a band"><div class="dk-band-split">${SPLIT_ROW('in-band')}</div></section>
<section class="dk-band dk-band-split" id="on-band" aria-label="On a band">${SPLIT_ROW('on-band')}</section>
<div class="dk-page" id="in-page"><div class="dk-band-split">${SPLIT_ROW('in-page')}</div></div>
<div class="dk-panel" id="in-panel"><div class="dk-band-split">${SPLIT_ROW('in-panel')}</div></div>
<div class="dk-panel"><div class="dk-stack" id="in-stack"><div class="dk-band-split">${SPLIT_ROW('in-stack')}</div></div></div>
<div class="dk-panel"><div class="dk-stack"><p id="before-band">Last round</p><section class="dk-band dk-band-split" id="stack-band" aria-label="A band in a stack">${SPLIT_ROW('stack-band')}</section></div></div>
<section class="dk-band" aria-label="A long word"><div class="dk-band-split">${SPLIT_ROW('long', 'Scorekeepingforeverygamenightatthetable')}</div></section>
</main>`;

for (const [width, scale] of [
    [320, 1],
    [1280, 1],
    [320, 2],
] as const) {
    test(`ends a band's heading row in its action at ${String(width)}px and ${String(scale)} times the text size, and puts it the step of what holds it under the heading where it wraps`, async ({
        page,
    }) => {
        // A heading size unlike a browser's own 1.5em, so a heading the kit does not size shows.
        await writePage(page, {
            width,
            title: "A band's heading row",
            body: SPLITS,
            css: ':root { --dk-text-heading: 2rem; }',
        });
        await textSize(page, scale);
        const heading = await lengthOf(page, 'var(--dk-text-heading)');
        // A heading keeps the size the page sets wherever a long word fits it, and gives way
        // under the page's title where it does not.
        const fits = heading <= (await headingRoom(page));
        // This width and text size is the one where the page's size does not fit, so a room that
        // came to fit it fails here, where the test would otherwise pass with the branch below
        // never run.
        if (width === 320 && scale === 2) expect(fits, "the page's size fits").toBe(false);
        const title = await read(page.locator('#splits-title'), 'font-size');
        const body = await lengthOf(page, 'var(--dk-text-body)');
        for (const [holder, step] of [
            ['in-band', 'var(--dk-space-4)'],
            ['on-band', 'var(--dk-space-4)'],
            ['in-page', 'var(--dk-space-4)'],
            ['in-panel', 'var(--dk-space-3)'],
            ['in-stack', 'var(--dk-space-3)'],
        ] as const) {
            const size = await read(page.locator(`#${holder}-heading`), 'font-size');
            if (fits)
                expect(size, `${holder}'s heading at a band heading's size`).toBeCloseTo(
                    heading,
                    1
                );
            else {
                expect(size, `${holder}'s heading under the title`).toBeLessThanOrEqual(title);
                expect(size, `${holder}'s heading over the body's text`).toBeGreaterThanOrEqual(
                    body
                );
            }
            const stack = await box(page.locator(`#${holder}-stack`), `${holder}'s stack`);
            const button = await box(page.locator(`#${holder}-button`), `${holder}'s button`);
            if (width === 1280) {
                const content = await page.locator(`#${holder}`).evaluate((element) => {
                    const own = getComputedStyle(element);
                    const frame = element.getBoundingClientRect();
                    return {
                        start:
                            frame.left +
                            Number.parseFloat(own.borderLeftWidth) +
                            Number.parseFloat(own.paddingLeft),
                        end:
                            frame.right -
                            Number.parseFloat(own.borderRightWidth) -
                            Number.parseFloat(own.paddingRight),
                    };
                });
                expect(stack.x, `${holder}'s stack at the start`).toBeCloseTo(content.start, 0);
                expect(button.x + button.width, `${holder}'s button at the end`).toBeCloseTo(
                    content.end,
                    0
                );
                expect(
                    Math.abs(button.y + button.height / 2 - (stack.y + stack.height / 2)),
                    `${holder}'s button centered on the stack`
                ).toBeLessThanOrEqual(1);
            } else {
                expect(button.y - (stack.y + stack.height), `${holder}'s step`).toBeCloseTo(
                    await lengthOf(page, step),
                    0
                );
                expect(button.x, `${holder}'s button at the start`).toBeCloseTo(stack.x, 0);
            }
        }
        const before = await box(page.locator('#before-band'), 'the piece before the band');
        const band = await box(page.locator('#stack-band'), 'the band in a stack');
        expect(band.y - (before.y + before.height), "the band's step in a panel").toBeCloseTo(
            await lengthOf(page, 'var(--dk-space-3)'),
            0
        );
        if (!fits)
            expect(
                await brokenWords(page, '[id$="-heading"]:not(#long-heading)'),
                'every word of a heading that gives way whole'
            ).toEqual([]);
        expect(await sideways(page)).toBe(0);
    });
}

/** Two headings with a word nearly as wide as a narrow phone's column at twice the text size. */
const LONG = ['Cloud and infrastructure', 'Observability'];

/** A section's heading in each place that draws it at the title size. */
const HEADED = {
    'a group of sections in a band': `<section class="dk-band" aria-label="Skills"><div class="dk-sections">${LONG.map((words) => `<section><h3>${words}</h3><p>Two years.</p></section>`).join('')}</div></section>`,
    "a content page's section": `<div class="dk-page">${LONG.map((words) => `<section><h2>${words}</h2><p>Two years.</p></section>`).join('')}</div>`,
    "an explainer's section": `<div class="dk-explainer">${LONG.map((words) => `<section><p class="dk-explainer-number">1</p><h2>${words}</h2><p>Two years.</p></section>`).join('')}</div>`,
    "a band's section": `<div class="dk-band">${LONG.map((words) => `<section><h2>${words}</h2><p>Two years.</p></section>`).join('')}</div>`,
};

/** The size of each section's heading, and the title size the page resolves beside it. */
const headingSizes = (page: Page) =>
    page.locator('main').evaluate((main) => {
        const probe = document.createElement('span');
        probe.style.fontSize = 'var(--dk-text-title)';
        main.append(probe);
        const title = Number.parseFloat(getComputedStyle(probe).fontSize);
        probe.remove();
        const sizes = [...main.querySelectorAll('section > :is(h2, h3)')].map((heading) =>
            Number.parseFloat(getComputedStyle(heading).fontSize)
        );
        return { title, sizes };
    });

for (const [where, markup] of Object.entries(HEADED))
    test(`keeps a long word of a heading whole in ${where}, at 320 wide and twice the text size @no-webkit @no-firefox`, async ({
        page,
    }) => {
        // A face whose widths match on every machine, its letters a little apart, so each word takes
        // most of the column at the size its heading draws.
        const css = `:root { --dk-font-sans: Arial, 'Liberation Sans', sans-serif }
            main :is(h2, h3) { letter-spacing: 0.01em }`;
        const body = `<main>${markup}</main>`;
        for (const width of [320, 390, 1280]) {
            await writePage(page, { title: 'Skills', width, body, css });
            const usual = await headingSizes(page);
            expect(usual.sizes, `${String(width)} wide`).toEqual(LONG.map(() => usual.title));
        }
        await writePage(page, { title: 'Skills', width: 390, body, css });
        await textSize(page, 2);
        const wider = await headingSizes(page);
        expect(wider.sizes, '390 wide at twice the text size').toEqual(LONG.map(() => wider.title));
        await writePage(page, { title: 'Skills', width: 320, body, css });
        await textSize(page, 2);
        expect(await brokenWords(page, 'section > :is(h2, h3)')).toEqual([]);
        expect(await sideways(page)).toBe(0);
    });

/** Words of ten to twelve letters, each a page's whole title. */
const TITLE_WORDS = ['Backgammon', 'Scorekeeper', 'Weatherproof'] as const;

/** A page's title in each place the kit draws one, by the word it holds. */
const TITLED = {
    'a content page': (word: string) => `<div class="dk-page"><h1>${word}</h1></div>`,
    'a stack in a band': (word: string) =>
        `<section class="dk-band" aria-label="Game"><div class="dk-stack"><h1>${word}</h1><p>Keep the score.</p></div></section>`,
    'a hero': (word: string) =>
        `<section class="dk-band" aria-label="Game"><div class="dk-band-hero"><div class="dk-stack"><h1>${word}</h1></div><div>A picture of the table.</div></div></section>`,
} as const;

/** A face whose widths match on every machine, so a word's width is the same in every run. */
const TITLE_FACE = ":root { --dk-font-sans: Arial, 'Liberation Sans', sans-serif }";

/**
 * A font size the page resolves, read as a font size, since an engine that rounds a length to its
 * layout units would read a size through a margin a fraction away from the text's.
 */
const fontSizeOf = (page: Page, value: string): Promise<number> =>
    page.evaluate((size) => {
        const probe = document.body.appendChild(document.createElement('span'));
        probe.style.fontSize = size;
        if (!probe.style.fontSize) throw new Error(`expected a font size, got ${size}`);
        const resolved = Number.parseFloat(getComputedStyle(probe).fontSize);
        probe.remove();
        return resolved;
    }, value);

/**
 * A band's heading and a section's heading after the title, each with a word of eleven or twelve
 * letters, so each is read beside the title it follows.
 */
const UNDER_TITLE = `<section class="dk-band" aria-labelledby="band-heading"><h2 id="band-heading">Scorekeeper</h2><section aria-labelledby="section-heading"><h2 id="section-heading">Weatherproof</h2><p>Each player moves fifteen checkers.</p></section></section>`;

/**
 * The size a page's title draws at where nothing gives way: a hero's wide size where the screen is
 * at least 48rem, as the media query reads the text size, and the page title's size otherwise.
 */
const titleSize = async (page: Page, where: string): Promise<number> => {
    const wide = await page.evaluate(() => matchMedia('(width >= 48rem)').matches);
    return fontSizeOf(
        page,
        where === 'a hero' && wide ? 'var(--dk-text-hero)' : 'var(--dk-text-display)'
    );
};

/**
 * The title's size, the size a page sets for it, and whether its word fits the column at that
 * size, so a test can tell a size that gives way where the word would not fit from one that gives
 * way where it would.
 */
const ownFit = (page: Page, where: string) =>
    page.locator('h1').evaluate((title, hero) => {
        const own = document.body.appendChild(document.createElement('span'));
        own.style.fontSize = hero ? 'var(--dk-hero-title-size)' : 'var(--dk-page-title-size)';
        const ownSize = Number.parseFloat(getComputedStyle(own).fontSize);
        own.remove();
        const style = getComputedStyle(title);
        const word = title.appendChild(document.createElement('span'));
        word.textContent = title.firstChild?.textContent ?? '';
        Object.assign(word.style, { position: 'absolute', whiteSpace: 'nowrap' });
        const width = word.getBoundingClientRect().width;
        word.remove();
        const size = Number.parseFloat(style.fontSize);
        // A hero's title from 48rem is the wide rule's, which keeps the page's size as it is.
        const wide = hero && matchMedia('(width >= 48rem)').matches;
        return {
            size,
            own: ownSize,
            fits: wide || (width * ownSize) / size <= title.clientWidth,
        };
    }, where === 'a hero');

/** Each heading's size, read from the page, with the body text's beside them. */
const titledSizes = (page: Page) =>
    page.evaluate(() => {
        const size = (selector: string) => {
            const element = document.querySelector(selector);
            if (!element) throw new Error(`expected ${selector} drawn`);
            return Number.parseFloat(getComputedStyle(element).fontSize);
        };
        return {
            title: size('h1'),
            band: size('#band-heading'),
            section: size('#section-heading'),
            body: size('#section-heading + p'),
        };
    });

/**
 * On a 320px phone at twice the text size, where every size gives way: each word of the title and
 * the headings under it whole, the title over a section's heading, a band's heading no larger than
 * the title it follows, neither heading smaller than the body's text, and nothing sideways.
 */
const wholeOnPhone = async (page: Page, browserName: string, body: string, css: string) => {
    await writePage(page, { title: 'Titles', width: 320, body, css });
    await doubled(page, browserName);
    expect(await brokenWords(page, 'h1, h2')).toEqual([]);
    const sizes = await titledSizes(page);
    expect(sizes.title, 'the title over a section heading').toBeGreaterThan(sizes.section);
    expect(sizes.band, "a band's heading under the title").toBeLessThanOrEqual(sizes.title);
    expect(sizes.band, "a band's heading over the body's text").toBeGreaterThanOrEqual(sizes.body);
    expect(sizes.section, "a section's heading over the body's text").toBeGreaterThanOrEqual(
        sizes.body
    );
    expect(await sideways(page)).toBe(0);
};

/** The widths and text sizes at which the sizes a page or the kit sets are read. */
const READ_AT = [
    [320, 1],
    [390, 1],
    [1280, 1],
    [768, 2],
] as const;

for (const [where, markup] of Object.entries(TITLED))
    for (const word of TITLE_WORDS)
        test(`keeps "${word}" whole as the title of ${where} at 320 wide and twice the text size, and at its size wherever that fits`, async ({
            page,
            browserName,
        }) => {
            const body = `<main>${markup(word)}${UNDER_TITLE}</main>`;
            for (const [width, scale] of READ_AT) {
                await writePage(page, { title: 'Titles', width, body, css: TITLE_FACE });
                if (scale === 2) await doubled(page, browserName);
                const at = `${String(width)} wide at ${String(scale)}x`;
                const sizes = await titledSizes(page);
                expect(sizes.title, at).toBe(await titleSize(page, where));
                expect(sizes.band, at).toBe(await fontSizeOf(page, 'var(--dk-text-heading)'));
                expect(sizes.section, at).toBe(await fontSizeOf(page, 'var(--dk-text-title)'));
            }
            await wholeOnPhone(page, browserName, body, TITLE_FACE);
        });

/**
 * Sizes a page with a display face of its own sets: ones that fit a long word at the usual text
 * size on the narrowest phone, and the reference's, whose hero title there is too large for one.
 */
const OWN_SIZES = {
    'sizes that fit': `:root { --dk-page-title-size: clamp(2rem, 1.6rem + 2vw, 3rem); --dk-hero-title-size: clamp(2.25rem, 1.5rem + 3.75vw, 4.5rem); --dk-band-heading-size: var(--dk-page-title-size) }`,
    "the reference's sizes": `:root { --dk-page-title-size: clamp(2rem, 1.6rem + 2vw, 3rem); --dk-hero-title-size: clamp(3rem, 2rem + 5vw, 5rem); --dk-band-heading-size: var(--dk-page-title-size) }`,
};

for (const [where, markup] of Object.entries(TITLED))
    for (const [sizes, own] of Object.entries(OWN_SIZES))
        test(`keeps ${sizes} for the title of ${where} wherever a long word fits`, async ({
            page,
            browserName,
        }) => {
            const body = `<main>${markup('Weatherproof')}${UNDER_TITLE}</main>`;
            const css = `${TITLE_FACE}${own}`;
            for (const [width, scale] of READ_AT) {
                await writePage(page, { title: 'Titles', width, body, css });
                if (scale === 2) await doubled(page, browserName);
                const at = `${String(width)} wide at ${String(scale)}x`;
                const fit = await ownFit(page, where);
                // The page's size holds wherever the word fits at it, and gives way only where the
                // word at that size is wider than the column.
                if (fit.fits) expect(fit.size, at).toBe(fit.own);
                else expect(fit.size, at).toBeLessThan(fit.own);
            }
            await wholeOnPhone(page, browserName, body, css);
        });

for (const [where, markup] of Object.entries(TITLED))
    test(`breaks a word too long for any size inside the title of ${where}, with nothing sideways`, async ({
        page,
        browserName,
    }) => {
        await writePage(page, {
            title: 'Titles',
            width: 320,
            body: `<main>${markup('Incomprehensibilities')}</main>`,
            css: TITLE_FACE,
        });
        await doubled(page, browserName);
        expect(await brokenWords(page, 'h1')).toEqual(['Incomprehensibilities']);
        expect(await cutOff(page, 'h1')).toEqual([]);
        expect(await sideways(page)).toBe(0);
    });

/** A panel with a title of the level given, and under an h2 an h3 no class sizes. */
const TITLED_PANEL = (level: 'h2' | 'h3') =>
    `<div class="dk-panel"><${level} class="dk-panel-title">Weatherproof</${level}><p>Kept dry.</p>${level === 'h2' ? '<h3>Shipping</h3><p>By post.</p>' : ''}</div>`;

/** A section's h2 with a panel and an h3 under it, as a page, an explainer and a band hold one. */
const SECTION = `<section><h2>Weatherproof</h2><p>Kept dry.</p>${TITLED_PANEL('h3')}<h3>Shipping</h3><p>By post.</p></section>`;

/** Headings no class sizes, a stack's heading over its text, and one a summary holds. */
const PLAIN = `<h2>Accessories</h2><p>What goes with it.</p><h3>Shipping</h3><p>By post.</p>
<div class="dk-stack dk-stack-heading"><h2>Accessories</h2><p>Round 3.</p></div>
<h2>Questions</h2><details><summary><h3>Returns</h3></summary><p>In thirty days.</p></details>`;

/** A group of sections, whose headings are its band's or its page's next level down. */
const GROUP = (level: 'h2' | 'h3') =>
    `<div class="dk-sections"><section><${level}>Weatherproof</${level}><p>Kept dry.</p></section></div>`;

/**
 * Each kind of page with every heading it can hold, from its title down. An explainer's panel title
 * draws at the body's size, for one under a section's heading, so it holds none at a section's level.
 */
const LADDERS = {
    'a content page': `<main class="dk-page"><h1>Backgammon</h1><p>Two players.</p>${SECTION}${PLAIN}${GROUP('h2')}${TITLED_PANEL('h2')}</main>`,
    'an explainer page': `<main class="dk-explainer"><h1>Backgammon</h1><p>Two players.</p>${SECTION}${PLAIN}${GROUP('h2')}</main>`,
    'a band': `<main><section class="dk-band"><h1>Backgammon</h1><h2>Scorekeeper</h2><p>Two players.</p>${GROUP('h3')}${SECTION}${PLAIN}${TITLED_PANEL('h2')}</section></main>`,
    'a hero': `<main><section class="dk-band"><div class="dk-band-hero"><div class="dk-stack"><h1>Backgammon</h1><p>Two players.</p></div><div>A picture of the table.</div></div></section><section class="dk-band"><h2>Scorekeeper</h2>${GROUP('h3')}${SECTION}${PLAIN}${TITLED_PANEL('h2')}</section></main>`,
} as const;

/** A title and a band's heading set large, at 48 pixels at the usual text size. */
const LARGE =
    ':root { --dk-page-title-size: 3rem; --dk-hero-title-size: 3rem; --dk-band-heading-size: 3rem }';

/**
 * A scale a fifth larger, set on a page's root and on a look, so the body's size, which every
 * heading's limit stops at, passes a limit on the narrowest phone at twice the text size.
 */
const LARGER = (holder: string) =>
    `${holder} { --dk-text-body: 1.2rem; --dk-text-title: 1.5rem; --dk-text-heading: 1.8rem; --dk-text-display: 2.1rem }`;
const LARGER_BODY = {
    'its root': { css: LARGER(':root'), around: (body: string) => body },
    'a look': {
        css: LARGER('.larger'),
        around: (body: string) => `<div class="dk-look larger">${body}</div>`,
    },
} as const;

/** A narrow phone's widths, and the text sizes a visitor asks for there, the usual one first. */
const PHONES = [320, 340, 360, 390] as const;
const TEXT_SIZES = [1, 1.5, 2] as const;

/** Every heading in the order written, by its tag, its class and its place, with its size. */
const ladder = (page: Page) =>
    page.locator('main').evaluate((main) => {
        const size = (element: Element) => Number.parseFloat(getComputedStyle(element).fontSize);
        const body = size(main);
        const headings = [...main.querySelectorAll('h1, h2, h3')].map((heading, index) => ({
            name: `${heading.localName}${heading.className ? `.${heading.className}` : ''} ${String(index)}`,
            level: Number(heading.localName.slice(1)),
            classed: heading.className !== '',
            size: size(heading),
        }));
        const summaries = [...main.querySelectorAll('summary > :is(h2, h3)')].map((heading) => ({
            size: size(heading),
            around: size(heading.parentElement ?? heading),
        }));
        return { body, headings, summaries };
    });

type Ladder = Awaited<ReturnType<typeof ladder>>;

/**
 * Each heading out of order: larger than the nearest one before it of a higher level, or, where
 * the levels must stand apart, an h3 with no class or at the body's size as large as the h2 it is
 * under. A hundredth of a pixel is an engine's rounding, not a difference.
 */
const outOfOrder = ({ body, headings }: Ladder, apart = true): string[] =>
    headings.flatMap((heading, index) => {
        const over = headings.slice(0, index).findLast(({ level }) => level < heading.level);
        if (!over) return [];
        const strict =
            apart &&
            heading.level === 3 &&
            over.level === 2 &&
            (!heading.classed || heading.size === body);
        const holds = strict ? heading.size < over.size - 0.01 : heading.size <= over.size + 0.01;
        return holds
            ? []
            : [
                  `${heading.name} at ${String(heading.size)} under ${over.name} at ${String(over.size)}`,
              ];
    });

/** Each heading that draws smaller than the body's text. */
const underBody = ({ body, headings }: Ladder): string[] =>
    headings
        .filter(({ size }) => size < body - 0.01)
        .map(({ name, size }) => `${name} at ${String(size)}`);

for (const [where, body] of Object.entries(LADDERS)) {
    for (const [sizes, css] of [
        ["design-kit's own sizes", ''],
        ['a large title', LARGE],
    ] as const)
        test(`keeps every heading of ${where} in its level's order on a narrow phone at every text size, with ${sizes}`, async ({
            page,
        }) => {
            await writePage(page, { width: 320, title: 'Headings', body, css });
            for (const scale of TEXT_SIZES) {
                await textSize(page, scale);
                for (const width of PHONES) {
                    await page.setViewportSize({ width, height: 900 });
                    const read = await ladder(page);
                    const at = `${String(width)} wide at ${String(scale)}x`;
                    expect.soft(outOfOrder(read), at).toEqual([]);
                    expect.soft(underBody(read), at).toEqual([]);
                    // A summary's heading keeps the summary's size, whatever its level's own.
                    for (const { size, around } of read.summaries)
                        expect.soft(size, `a summary's heading, ${at}`).toBe(around);
                }
            }
        });

    for (const [holder, { css, around }] of Object.entries(LARGER_BODY))
        test(`keeps every heading of ${where} in order and over a larger body's text set on ${holder}, on a narrow phone at every text size`, async ({
            page,
        }) => {
            await writePage(page, { width: 320, title: 'Headings', body: around(body), css });
            for (const scale of TEXT_SIZES) {
                await textSize(page, scale);
                for (const width of PHONES) {
                    await page.setViewportSize({ width, height: 900 });
                    const read = await ladder(page);
                    const at = `${String(width)} wide at ${String(scale)}x`;
                    // Two levels can meet at the body's size here, and neither goes under it.
                    expect.soft(outOfOrder(read, false), at).toEqual([]);
                    expect.soft(underBody(read), at).toEqual([]);
                }
            }
        });

    test(`draws no heading of ${where} smaller as the text grows on a narrow phone, a large title and a wider side step among them`, async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'chromium', 'the text size is set through Chromium');
        for (const [step, css] of [
            ['its own side step', LARGE],
            ['a wider side step', `${LARGE} :root { --dk-space-4: 1.5rem; }`],
        ] as const)
            for (const width of PHONES) {
                await writePage(page, { width, title: 'Headings', body, css });
                let before: Ladder['headings'] = [];
                for (const scale of [1, 1.25, 1.5, 1.75, 2]) {
                    await textSize(page, scale);
                    const { headings } = await ladder(page);
                    const smaller = headings.filter(
                        ({ size }, index) => size < (before[index]?.size ?? 0) - 0.01
                    );
                    expect
                        .soft(
                            smaller.map(({ name }) => name),
                            `${String(width)} wide at ${String(scale)}x, ${step}`
                        )
                        .toEqual([]);
                    before = headings;
                }
            }
    });

    test(`keeps the headings of ${where} in order and over the body's text in a window as narrow as a zoomed phone's`, async ({
        page,
    }) => {
        for (const css of ['', LARGE])
            // A phone 360 and 412 pixels wide zoomed to 200%, then one 360 wide at 300%, where every
            // heading can meet the body's size.
            for (const [width, apart] of [
                [180, true],
                [206, true],
                [120, false],
            ] as const) {
                await writePage(page, { width, title: 'Headings', body, css });
                const read = await ladder(page);
                expect.soft(outOfOrder(read, apart), `${String(width)} wide`).toEqual([]);
                expect.soft(underBody(read), `${String(width)} wide`).toEqual([]);
            }
    });

    test(`cuts nothing off ${where} and pushes nothing sideways under wider text spacing on a narrow phone at every text size`, async ({
        page,
    }) => {
        await writePage(page, { width: 320, title: 'Headings', body, css: LARGE + SPACED });
        for (const scale of TEXT_SIZES) {
            await textSize(page, scale);
            for (const width of PHONES) {
                await page.setViewportSize({ width, height: 900 });
                const at = `${String(width)} wide at ${String(scale)}x`;
                // A summary's heading is drawn inline, with no box to measure, so the summary is.
                expect(
                    await cutOff(page, 'h1, h2, h3:not(summary > h3), p, .dk-panel, summary'),
                    at
                ).toEqual([]);
                expect(await sideways(page), at).toBe(0);
            }
        }
    });
}

for (const [where, markup] of Object.entries(TITLED))
    // A hyphen is a break the browser may take, so each half of a name that holds one is a word.
    for (const word of ['ShelfLens', 'inventory-', 'reservations'])
        test(`keeps "${word}" whole as the title of ${where}, and a section's and a panel's long word, on every narrow phone at every text size`, async ({
            page,
        }) => {
            for (const css of [TITLE_FACE, TITLE_FACE + LARGE]) {
                await writePage(page, {
                    width: 320,
                    title: 'Titles',
                    body: `<main>${markup(word)}${UNDER_TITLE}<div class="dk-page">${TITLED_PANEL('h3')}</div></main>`,
                    css,
                });
                for (const scale of TEXT_SIZES) {
                    await textSize(page, scale);
                    for (const width of PHONES) {
                        await page.setViewportSize({ width, height: 900 });
                        expect(
                            await brokenWords(page, 'h1, #section-heading, .dk-panel-title'),
                            `${String(width)} wide at ${String(scale)}x`
                        ).toEqual([]);
                    }
                }
            }
        });

/** Where the words of each part named start, and a toast's box, from the screen's left. */
const starts = (page: Page) =>
    page.evaluate(() =>
        [...document.querySelectorAll('[data-start]')].map((part) => {
            const words = document.createRange();
            words.selectNodeContents(part);
            const drawn = part.matches('.dk-toast') ? part : words;
            return {
                part: part.getAttribute('data-start'),
                x: Math.round(drawn.getBoundingClientRect().x),
            };
        })
    );

const TOAST =
    '<div class="dk-toast" data-start="the toast" role="region" aria-label="Notice"><p>Saved.</p></div>';

/** A page's header and footer around its main, with a toast after them where one is given. */
const framed = (main: string, toast = TOAST) =>
    `<header class="dk-site-header"><a href="#home" data-start="the header">Tally</a></header>${main}` +
    `<footer class="dk-footer"><p data-start="the footer">Made for game night.</p></footer>${toast}`;

const PADDED =
    '<main><div class="dk-page"><h1 data-start="the title">Rounds</h1></div><div class="results dk-padded"><p data-start="the padded column">Games</p></div></main>';

const APP_BODY =
    '<main class="dk-app"><div class="dk-app-body"><h1 data-start="the title">Rounds</h1></div></main>';

/*
 * A toast on a page with no app's frame is centered at the app column's width, so on a wide screen
 * it shares the line only on an app's page.
 */
for (const [width, where, body] of [
    [320, 'a page with a toast', framed(PADDED)],
    [1280, 'a page', framed(PADDED, '')],
    [320, "an app's page with a toast", framed(APP_BODY)],
    [1280, "an app's page with a toast", framed(APP_BODY)],
] as const)
    test(`starts the parts of ${where} on one line at ${String(width)} wide and twice the text size`, async ({
        page,
        browserName,
    }) => {
        await writePage(page, {
            width,
            title: 'Rounds',
            body,
            css: '.results { padding-inline: var(--dk-space-4-held); }',
        });
        await doubled(page, browserName);
        const read = await starts(page);
        const title = read.find(({ part }) => part === 'the title')?.x;
        expect(title).toBeDefined();
        expect(read).toEqual(read.map(({ part }) => ({ part, x: title })));
    });

for (const [on, css, around] of [
    ['a page', '', (body: string) => body],
    [
        'a widget on a page with a smaller root',
        ':root { font-size: 10px }',
        (body: string) => `<div class="dk-widget">${body}</div>`,
    ],
] as const)
    test(`draws every heading at its own size, and the page's sides at the side step, at the usual text size, on ${on}`, async ({
        page,
    }) => {
        for (const [where, body] of Object.entries(LADDERS))
            for (const width of [320, 390, 1280]) {
                await writePage(page, { width, title: 'Headings', body: around(body), css });
                const at = `${where} at ${String(width)} wide`;
                const sizes = await page.locator('main').evaluate((main) => {
                    const all = (selector: string) =>
                        [...main.querySelectorAll(selector)].map((element) =>
                            Number.parseFloat(getComputedStyle(element).fontSize)
                        );
                    return {
                        title: all('h1'),
                        section: all(
                            ':is(.dk-page, .dk-explainer, .dk-band) > section > h2, .dk-sections :is(h2, h3)'
                        ),
                        band: all('.dk-band > h2'),
                        plain: all('.dk-stack-heading > h2'),
                        under: all(':is(.dk-page, .dk-explainer, .dk-band) > h3'),
                        panel: all('.dk-panel-title'),
                    };
                });
                const each = async (read: number[], value: string) => {
                    expect(read.length, `${value}, ${at}`).toBeGreaterThan(0);
                    const own = await fontSizeOf(page, value);
                    for (const size of read) expect(size, `${value}, ${at}`).toBeCloseTo(own, 1);
                };
                const hero = where === 'a hero' && width === 1280;
                await each(sizes.title, hero ? 'var(--dk-text-hero)' : 'var(--dk-text-display)');
                await each(sizes.section, 'var(--dk-text-title)');
                if (sizes.band.length > 0) await each(sizes.band, 'var(--dk-text-heading)');
                // A browser's own sizes for the two levels, which design-kit writes again.
                await each(sizes.plain, '1.5em');
                await each(sizes.under, '1.17em');
                await each(
                    sizes.panel,
                    where === 'an explainer page' ? 'var(--dk-text-body)' : 'var(--dk-text-title)'
                );
                expect(await lengthOf(page, 'var(--dk-space-4-held)'), at).toBe(
                    await lengthOf(page, 'var(--dk-space-4)')
                );
            }
    });
