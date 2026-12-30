import { expect, type Page, test } from '@playwright/test';

import { box, drawCase, lengthOf, softly, writePage } from './page.js';
import { textSize } from './text-size.js';

/*
 * Every rule of the kit's that steps a piece from the one before it, keeps room under the last one
 * or draws a first or last piece its own way, drawn with a piece out of sight before, between and
 * after the pieces it spaces, and with each of those pieces out of sight in turn. A piece out of
 * sight is one visually hidden, a link hidden until focused while it has no focus, one hidden, a
 * live callout marked empty while it waits for its words, or a dialog or a popover, which the
 * browser draws out of the flow. Each piece in sight stands where it stands with the piece out of
 * sight left out, and what holds them keeps its length, so a piece out of sight never adds a step,
 * takes one away or moves a step onto another piece. With nothing out of sight, each rule's pieces
 * stand the step the reference gives them, so a rule that stops matching fails here rather than
 * passing on both sides of the comparison.
 */

const FIELD = (id: string) =>
    `<div class="dk-field"><label class="dk-field-label" for="${id}">Name</label><input class="dk-input" id="${id}"></div>`;
const TABLE =
    '<div class="dk-table-scroll" role="region" aria-labelledby="t" tabindex="0"><table class="dk-table"><tbody><tr><td>12</td></tr></tbody></table></div>';
const CODE = '<pre class="dk-code"><code>npm i</code></pre>';
const SECTION = '<section><p>Add it to the home screen.</p></section>';
const GROUP =
    '<div class="dk-sections"><section><h3>On a phone</h3><p>Add it to the home screen.</p></section></div>';
const TWO = '<p>Ana</p><p>Ben</p>';
const LINK = '<a class="dk-hidden-until-focus" href="#contents">Back to contents</a>';
/** A stack takes the step of what holds it, so each stack here sits in a content page. */
const inPage = (inner: string) => `<main class="dk-page">${inner}</main>`;

/**
 * Each rule, by what it spaces, drawn with the pieces it spaces in what is marked held: the steps
 * between those pieces with nothing out of sight, top to bottom, or the styles the rule gives a
 * piece, each a length the page resolves or a value as the browser reads it. The pieces of a row
 * of cells are cells, and those of a list are its items.
 */
const RULES: Readonly<
    Record<
        string,
        {
            readonly body: string;
            readonly width?: number;
            readonly steps?: readonly string[];
            readonly styles?: Readonly<Record<string, Readonly<Record<string, string>>>>;
            readonly pieces?: 'td' | 'li';
        }
    >
> = {
    'the flow in a content page': {
        body: `<main class="dk-page" id="held">${TWO}</main>`,
        steps: ['var(--dk-space-4)'],
    },
    'the flow in a band': {
        body: `<section class="dk-band" id="held">${TWO}</section>`,
        steps: ['var(--dk-space-4)'],
    },
    'the flow in a stack': {
        body: inPage(`<div class="dk-stack" id="held">${TWO}</div>`),
        steps: ['var(--dk-space-4)'],
    },
    'the flow in an explainer': {
        body: `<main class="dk-explainer" id="held">${TWO}</main>`,
        steps: ['var(--dk-space-4)'],
    },
    "the flow in a content page's section": {
        body: `<main class="dk-page"><section id="held">${TWO}</section></main>`,
        steps: ['var(--dk-space-4)'],
    },
    "the flow in a group's section": {
        body: `<div class="dk-sections"><section id="held">${TWO}</section></div>`,
        steps: ['var(--dk-space-4)'],
    },
    'the flow in a panel': {
        body: `<div class="dk-panel" id="held">${TWO}</div>`,
        steps: ['var(--dk-space-3)'],
    },
    "the flow in an app's body": {
        body: `<div class="dk-app"><main class="dk-app-body" id="held">${TWO}</main></div>`,
        width: 390,
        steps: ['var(--dk-space-4)'],
    },
    'the flow in a dialog': {
        body: `<dialog class="dk-dialog" id="held" open>${TWO}</dialog>`,
        steps: ['var(--dk-space-3)'],
    },
    'the flow in a plain form': {
        body: `<form id="held">${FIELD('a')}${FIELD('b')}</form>`,
        steps: ['var(--dk-space-4)'],
    },
    "the short step under a content page's title": {
        body: '<main class="dk-page" id="held"><h1>Players</h1><p>Ana</p></main>',
        steps: ['var(--dk-space-2)'],
    },
    "the short step under a band's title": {
        body: '<section class="dk-band" id="held"><h1>Players</h1><p>Ana</p></section>',
        steps: ['var(--dk-space-2)'],
    },
    "the short step under a stack's title": {
        body: inPage('<div class="dk-stack" id="held"><h1>Players</h1><p>Ana</p></div>'),
        steps: ['var(--dk-space-2)'],
    },
    "the short step under a table's title": {
        body: inPage(
            `<div class="dk-stack" id="held"><p class="dk-table-title" id="t">Scores</p>${TABLE}</div>`
        ),
        steps: ['var(--dk-space-2)'],
    },
    "the short step under a code block's title": {
        body: inPage(
            `<div class="dk-stack" id="held"><p class="dk-code-title">Install</p>${CODE}</div>`
        ),
        steps: ['var(--dk-space-2)'],
    },
    "the short step under a code block's head": {
        body: inPage(
            `<div class="dk-stack" id="held"><div class="dk-code-head"><p class="dk-code-title">Install</p></div>${CODE}</div>`
        ),
        steps: ['var(--dk-space-2)'],
    },
    "the short step under a code block's title outside a flow container": {
        body: `<div id="held"><p class="dk-code-title">Install</p>${CODE}</div>`,
        steps: ['var(--dk-space-2)'],
    },
    "the short step under a code block's head outside a flow container": {
        body: `<div id="held"><div class="dk-code-head"><p class="dk-code-title">Install</p></div>${CODE}</div>`,
        steps: ['var(--dk-space-2)'],
    },
    "the room above a content page's section": {
        body: `<main class="dk-page" id="held"><p>Ana</p>${SECTION}</main>`,
        steps: ['var(--dk-space-7)'],
    },
    "a button after a content page's group, drawn as a block": {
        body: `<main class="dk-page" id="held"><p>Ana</p>${GROUP}<button type="button" class="dk-button">Start</button><p>Ben</p></main>`,
        steps: ['var(--dk-space-7)', 'var(--dk-space-7)', 'var(--dk-space-4)'],
    },
    "the room above a band's group": {
        body: `<section class="dk-band" id="held"><p>Ana</p>${GROUP}</section>`,
        steps: ['var(--dk-space-7)'],
    },
    "a group under a band's heading": {
        body: `<section class="dk-band" id="held"><h2>Install it</h2>${GROUP}</section>`,
        steps: ['var(--dk-space-4)'],
    },
    "a section under a band's heading": {
        body: `<section class="dk-band" id="held"><h2>Install it</h2>${SECTION}</section>`,
        steps: ['var(--dk-space-4)'],
    },
    "a group under a content page's heading": {
        body: `<main class="dk-page" id="held"><p>Ana</p><h2>Install it</h2>${GROUP}</main>`,
        steps: ['var(--dk-space-4)', 'var(--dk-space-4)'],
    },
    "the step under a section's heading": {
        body: '<main class="dk-page"><section id="held"><h2>Rounds</h2><p>Ana</p></section></main>',
        steps: ['var(--dk-space-3)'],
    },
    "the step under a group's section heading": {
        body: '<div class="dk-sections"><section id="held"><h3>Rounds</h3><p>Ana</p></section></div>',
        steps: ['var(--dk-space-3)'],
    },
    "the smallest step under a section's subheading": {
        body: '<main class="dk-page"><section id="held"><h2>Rounds</h2><p>Ana</p><h3>Scores</h3><p>Ben</p></section></main>',
        steps: ['var(--dk-space-3)', 'var(--dk-space-5)', 'var(--dk-space-1)'],
    },
    "the smallest step under an explainer section's number": {
        body: '<main class="dk-explainer"><section id="held"><p class="dk-explainer-number" aria-hidden="true">01</p><h2>Orders</h2><p>Ana</p></section></main>',
        steps: ['var(--dk-space-1)', 'var(--dk-space-3)'],
    },
    'the smallest step under an eyebrow': {
        body: inPage(
            '<div class="dk-stack" id="held"><p class="dk-eyebrow">Round 3</p><h2>Scores</h2></div>'
        ),
        steps: ['var(--dk-space-1)'],
    },
    'the smallest step under a breadcrumb': {
        body: inPage(
            '<div class="dk-stack" id="held"><nav class="dk-breadcrumb" aria-label="Breadcrumb"><ol role="list"><li><a href="/">Rounds</a></li></ol></nav><h2>Scores</h2></div>'
        ),
        steps: ['var(--dk-space-1)'],
    },
    'the smallest step above a title row under a breadcrumb': {
        body: inPage(
            '<div class="dk-stack" id="held"><nav class="dk-breadcrumb" aria-label="Breadcrumb"><ol role="list"><li><a href="/">Rounds</a></li></ol></nav><div class="dk-split"><h2>Scores</h2><button class="dk-button" type="button">Add a round</button></div></div>'
        ),
        steps: ['var(--dk-space-1)'],
    },
    "a pair stack's step": {
        body: inPage(
            '<div class="dk-stack dk-stack-pair" id="held"><h2>Next</h2><p>Ana</p><p>Ben</p></div>'
        ),
        steps: ['var(--dk-space-2)', 'var(--dk-space-2)'],
    },
    "a heading stack's step": {
        body: inPage(
            '<div class="dk-stack dk-stack-heading" id="held"><h2>Next</h2><p>Ana</p><p>Ben</p></div>'
        ),
        steps: ['var(--dk-space-3)', 'var(--dk-space-3)'],
    },
    "the short step under a field's intro in a stack": {
        body: inPage(
            `<div class="dk-stack" id="held"><p class="dk-field-intro">Who plays?</p>${FIELD('i')}</div>`
        ),
        steps: ['var(--dk-space-2)'],
    },
    "the short step under a field's intro in a plain form": {
        body: `<form id="held"><p class="dk-field-intro">Who plays?</p>${FIELD('i')}</form>`,
        steps: ['var(--dk-space-2)'],
    },
    "the room kept for a toast under an app body's last piece": {
        body: `<div class="dk-app" data-toast-rows="2"><main class="dk-app-body" id="held">${TWO}</main></div>`,
        width: 390,
        steps: ['var(--dk-space-4)'],
        styles: {
            '#held > :last-child': {
                'margin-bottom':
                    'calc(2 * var(--dk-target) + 2 * var(--dk-space-1) + 3px + 2 * var(--dk-space-2))',
            },
        },
    },
    "the footer's text beside its aside": {
        body: '<footer class="dk-footer" id="held"><p>Made for game night.</p><p class="dk-footer-aside">Built at abc1234.</p></footer>',
        styles: {
            '#held > :first-child': { 'flex-basis': 'auto' },
            '#held > :last-child': { 'flex-basis': 'auto' },
        },
    },
    "a dock's compact action at its own width beside its main one": {
        body: '<div class="dk-app"><div class="dk-app-dock"><div class="dk-app-dock-inline" id="held"><button type="button" class="dk-button">Undo</button><button type="button" class="dk-button dk-button-accent">Next round</button></div></div></div>',
        width: 390,
        styles: {
            '#held > :first-child': { 'flex-grow': '0' },
            '#held > :last-child': { 'flex-grow': '1' },
        },
    },
    "a flush row's first and last tab against the row's ends": {
        body: inPage(
            '<div class="dk-tabs dk-tabs-flush" role="tablist" aria-label="Views" id="held"><button type="button" role="tab" class="dk-tab" aria-selected="true">All</button><button type="button" role="tab" class="dk-tab" aria-selected="false">Books</button><button type="button" role="tab" class="dk-tab" aria-selected="false">Games</button></div>'
        ),
        styles: {
            '#held > :first-child': { 'justify-content': 'start' },
            '#held > :nth-child(2)': { 'justify-content': 'center' },
            '#held > :last-child': { 'justify-content': 'end' },
        },
    },
    "the rule between a list's rows": {
        body: inPage(
            '<ul class="dk-rows" role="list" id="held"><li><a class="dk-row" href="#a"><span class="dk-row-text"><span class="dk-row-title">Ana</span></span></a></li><li><a class="dk-row" href="#b"><span class="dk-row-text"><span class="dk-row-title">Ben</span></span></a></li></ul>'
        ),
        pieces: 'li',
        styles: {
            '#held > :first-child': { 'border-top-width': '0px' },
            '#held > :last-child': { 'border-top-width': '1px' },
        },
    },
    "a table's first and last cell at the frame's edges, the first pinned": {
        body: '<div class="dk-table-scroll" role="region" aria-label="Scores" tabindex="0"><table class="dk-table dk-table-pinned"><tbody><tr id="held"><th scope="row">Ana</th><td>12</td><td>9</td></tr></tbody></table></div>',
        pieces: 'td',
        styles: {
            '#held > :first-child': { 'padding-inline-start': '0px', position: 'sticky' },
            '#held > :last-child': { 'padding-inline-end': '0px' },
        },
    },
};

/**
 * Each way a piece is out of sight, as a piece of its own, or as a cell of a row or an item of a
 * list where it is one of those, and as a mark on a piece in sight, in the theme on the root that
 * puts it out of sight, light unless it names one.
 */
const OUT_OF_SIGHT: Readonly<
    Record<
        string,
        {
            readonly piece: (tag: 'p' | 'td' | 'li') => string | null;
            readonly mark: 'class' | 'hidden' | null;
            readonly theme?: 'light' | 'dark';
        }
    >
> = {
    'visually hidden': {
        piece: (tag) => `<${tag} class="dk-visually-hidden">Unseen</${tag}>`,
        mark: 'class',
    },
    // A link is no cell of a row or item of a list, and a link marked so is the piece itself.
    'a link hidden until focused': { piece: (tag) => (tag === 'p' ? LINK : null), mark: null },
    hidden: { piece: (tag) => `<${tag} hidden>Gone</${tag}>`, mark: 'hidden' },
    // Only a callout is marked empty, and a callout of its own is the piece, so none is marked.
    // A callout or a dialog is no cell of a row or item of a list.
    'an empty live callout': {
        piece: (tag) =>
            tag === 'p'
                ? '<div class="dk-callout" data-empty><div class="dk-callout-body" role="status"></div></div>'
                : null,
        mark: null,
    },
    'a picture for the dark theme in the light theme': {
        piece: (tag) => `<${tag} class="dk-only-dark">Night</${tag}>`,
        mark: null,
    },
    'a picture for the light theme in the dark theme': {
        piece: (tag) => `<${tag} class="dk-only-light">Day</${tag}>`,
        mark: null,
        theme: 'dark',
    },
    'a closed dialog': {
        piece: (tag) => (tag === 'p' ? '<dialog class="dk-dialog"><p>Later.</p></dialog>' : null),
        mark: null,
    },
    'an open dialog': {
        piece: (tag) =>
            tag === 'p' ? '<dialog class="dk-dialog" open><p>Now.</p></dialog>' : null,
        mark: null,
    },
    // A popover is no cell of a row or item of a list, and one open needs a script once the page
    // is drawn, so the tests further down open one.
    'a closed popover': {
        piece: (tag) => (tag === 'p' ? '<div popover><p>Later.</p></div>' : null),
        mark: null,
    },
};

/**
 * Where each piece in sight in what is held stands, with the piece out of sight placed at each
 * gap and set on each piece in turn, against where it stands with the piece left out. Lists every
 * place that differs.
 */
const misses = (page: Page, piece: string, mark: 'class' | 'hidden' | null) =>
    page.locator('#held').evaluate(
        (held, [piece, mark]) => {
            const written = held.innerHTML;
            const nameOf = (element: Element) =>
                element.className || element.localName || 'a piece';
            // Each piece in sight, by where it stands from the corner of what holds it, its size
            // and how it is placed, then where what holds them stands, its length and all it
            // scrolls to.
            const places = () => {
                const corner = held.getBoundingClientRect();
                return [
                    ...[...held.children]
                        .filter((child) => !child.hasAttribute('data-unseen'))
                        .map((child) => {
                            const { left, top, width, height } = child.getBoundingClientRect();
                            const at = [left - corner.left, top - corner.top, width, height];
                            const placed = getComputedStyle(child).position;
                            return `${nameOf(child)} ${at.map((length) => String(Math.round(length))).join(' ')} ${placed}`;
                        }),
                    // Where what holds them stands on the page too, since a first piece's step can
                    // run through its top and move it down.
                    `held ${String(Math.round(corner.top + window.scrollY))} ${String(Math.round(corner.height))} ${String(held.scrollHeight)}`,
                ];
            };
            const found: string[] = [];
            const compare = (where: string, wanted: string[]) => {
                const drawn = places();
                if (JSON.stringify(drawn) !== JSON.stringify(wanted))
                    found.push(`${where}: ${drawn.join(', ')} for ${wanted.join(', ')}`);
            };
            const alone = places();
            const count = held.children.length;
            if (count === 0) throw new Error('expected pieces in sight');
            for (let gap = 0; gap <= count; gap += 1) {
                held.innerHTML = written;
                const before = held.children[gap] ?? null;
                const where =
                    gap === 0
                        ? 'before the first piece'
                        : `after ${nameOf(held.children[gap - 1] ?? held)}`;
                // A cell is read in a row, as a template hands over only a cell inside one.
                const template = document.createElement('template');
                template.innerHTML = held.localName === 'tr' ? `<tr>${piece}</tr>` : piece;
                const unseen =
                    held.localName === 'tr'
                        ? template.content.firstElementChild?.firstElementChild
                        : template.content.firstElementChild;
                if (!unseen) throw new Error('expected a piece out of sight');
                unseen.setAttribute('data-unseen', '');
                held.insertBefore(unseen, before);
                compare(where, alone);
            }
            if (mark)
                for (let index = 0; index < count; index += 1) {
                    held.innerHTML = written;
                    held.children[index]?.remove();
                    const without = places();
                    held.innerHTML = written;
                    const marked = held.children[index];
                    if (!marked) continue;
                    if (mark === 'class') marked.classList.add('dk-visually-hidden');
                    else marked.setAttribute('hidden', '');
                    marked.setAttribute('data-unseen', '');
                    compare(`${nameOf(marked)} out of sight`, without);
                }
            held.innerHTML = written;
            return found;
        },
        [piece, mark] as const
    );

/** The space between each piece held and the one before it, top to bottom, in whole pixels. */
const stepsIn = (page: Page) =>
    page.locator('#held').evaluate((held) =>
        [...held.children].slice(1).map((child) => {
            const before = child.previousElementSibling?.getBoundingClientRect();
            const top = child.getBoundingClientRect().top;
            return Math.round(top - (before?.bottom ?? top));
        })
    );

/** A length the page resolves, in whole pixels as a browser reads it back, or a value as given. */
const resolved = async (page: Page, value: string) =>
    /var\(|calc\(/.test(value) ? `${String(Math.round(await lengthOf(page, value)))}px` : value;

for (const [rule, { body, width = 1280, steps = [], styles = {} }] of Object.entries(RULES))
    // Each rule's steps and styles, margins the HTML rendering rules give alike, which failed the
    // same way in every engine.
    test(
        `draws ${rule} with nothing out of sight`,
        { tag: ['@no-webkit', '@no-firefox'] },
        async ({ page }) => {
            await writePage(page, { title: 'In sight', width, height: 800, body });
            if (steps.length > 0)
                expect(await stepsIn(page)).toEqual(
                    await Promise.all(
                        steps.map(async (step) => Math.round(await lengthOf(page, step)))
                    )
                );
            for (const [selector, wanted] of Object.entries(styles))
                for (const [property, value] of Object.entries(wanted)) {
                    const read = await page
                        .locator(selector)
                        .evaluate(
                            (element, name) => getComputedStyle(element).getPropertyValue(name),
                            property
                        );
                    const expected = await resolved(page, value);
                    const drawn = expected.endsWith('px')
                        ? `${String(Math.round(Number.parseFloat(read)))}px`
                        : read;
                    expect.soft(drawn, `${selector} ${property}`).toBe(expected);
                }
        }
    );

/** How a frame keeps room for a shown toast, by a mark on a live one and the toast in a picture. */
const TOASTED: Readonly<Record<string, (rows: string, inside: string) => string>> = {
    'a frame': (rows, inside) =>
        `<div class="dk-app" data-toast-rows="${rows}"><main class="dk-app-body">${inside}</main></div>`,
    'a picture of a frame': (rows, inside) =>
        `<div class="dk-app dk-picture" inert><main class="dk-app-body">${inside}</main><div class="dk-app-toast"><div class="dk-toast" data-shown data-rows="${rows}"><p class="dk-toast-message">Saved.</p></div></div></div>`,
};

// A margin the rules set alike in every engine, one rule for each count.
test(
    "keeps the room for a toast of each count of rows under a body's last piece in sight, in a frame and a picture of one",
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await writePage(page, { title: 'Room', width: 390, height: 800, body: '' });
        for (const [where, frame] of Object.entries(TOASTED))
            for (const rows of ['', '1', '2', '3', '4', '5'])
                await softly(`${where}, rows "${rows}"`, async () => {
                    const room = Math.round(
                        await lengthOf(
                            page,
                            `calc(${rows || '2'} * var(--dk-target) + 2 * var(--dk-space-1) + 3px + 2 * var(--dk-space-2))`
                        )
                    );
                    for (const [inside, wanted] of [
                        [TWO, [0, room]],
                        ['<p>Ana</p><p>Ben</p><p hidden>Cy</p>', [0, room, 0]],
                    ] as const) {
                        await drawCase(page, { body: frame(rows, inside) });
                        const margins = await page
                            .locator('.dk-app-body > *')
                            .evaluateAll((pieces) =>
                                pieces.map((piece) =>
                                    Math.round(
                                        Number.parseFloat(getComputedStyle(piece).marginBottom)
                                    )
                                )
                            );
                        expect.soft(margins, inside).toEqual(wanted);
                    }
                });
    }
);

/**
 * The ways each engine draws or reaches as its own, a dialog, closed or open, a closed popover and a
 * link hidden until focused, which run in every engine. The other pieces pass over margins the HTML
 * rendering rules give alike, which failed the same way in every engine, so they run in Chromium
 * alone.
 */
const EACH_ENGINES_OWN: readonly string[] = [
    'a link hidden until focused',
    'a closed dialog',
    'an open dialog',
    'a closed popover',
];

for (const [rule, { body, width = 1280, pieces = 'p' }] of Object.entries(RULES)) {
    const ways = Object.entries(OUT_OF_SIGHT).flatMap(([way, { piece, mark, theme = 'light' }]) => {
        const drawn = piece(pieces);
        // An open dialog inside a dialog adds its own box to what the outer one scrolls to, which
        // is the box and no step of the kit's.
        return drawn === null || (way === 'an open dialog' && rule === 'the flow in a dialog')
            ? []
            : [{ way, drawn, mark, theme }];
    });
    // A row's cells and a list's items are out of sight only in the ways that run in Chromium.
    const everywhere = ways.some(({ way }) => EACH_ENGINES_OWN.includes(way));
    test(
        `passes over a piece out of sight, whichever way, as over none, in ${rule}`,
        { tag: everywhere ? [] : ['@no-webkit', '@no-firefox'] },
        async ({ page, browserName }) => {
            const cases = ways.filter(
                ({ way }) => browserName === 'chromium' || EACH_ENGINES_OWN.includes(way)
            );
            expect(cases.length, 'the ways this engine draws').toBeGreaterThan(0);
            await writePage(page, { title: 'Out of sight', width, height: 800, body: '' });
            for (const { way, drawn, mark, theme } of cases) {
                const what = `a piece ${way}, in ${rule}`;
                await softly(what, async () => {
                    await drawCase(page, { body, theme });
                    expect.soft(await misses(page, drawn, mark), what).toEqual([]);
                });
            }
        }
    );
}

/**
 * Where each piece in sight held stands from the corner of what holds it, then where what holds
 * them stands on the page and its length.
 */
const inSight = (page: Page) =>
    page.locator('#held').evaluate((held) => {
        const corner = held.getBoundingClientRect();
        return [
            ...[...held.querySelectorAll(':scope > :not(.dk-visually-hidden, a)')].map((child) => {
                const { left, top, width, height } = child.getBoundingClientRect();
                return [left - corner.left, top - corner.top, width, height].map(Math.round);
            }),
            [corner.top + window.scrollY, corner.height].map(Math.round),
        ];
    });

for (const rule of Object.keys(RULES).filter((name) => name.startsWith('the flow in ')))
    // A visually hidden paragraph's margins collapsing before the link, which failed the same way
    // in every engine.
    test(
        `passes over a link hidden until focused right after a piece visually hidden, both first, in ${rule}`,
        { tag: ['@no-webkit', '@no-firefox'] },
        async ({ page }) => {
            const { body, width = 1280 } = RULES[rule] ?? { body: '' };
            const at = body.indexOf('>', body.indexOf('id="held"')) + 1;
            const draw = (first: string) =>
                writePage(page, {
                    title: 'Two out of sight',
                    width,
                    height: 800,
                    body: `${body.slice(0, at)}${first}${body.slice(at)}`,
                });
            await draw('');
            const alone = await inSight(page);
            await draw(`<p class="dk-visually-hidden">Unseen</p>${LINK}`);
            expect(await inSight(page)).toEqual(alone);
        }
    );

for (const [pair, pieces] of [
    [
        'a closed popover, then a dialog',
        '<div popover><p>Later.</p></div><dialog><p>Later.</p></dialog>',
    ],
    [
        'a dialog, then a closed popover',
        '<dialog><p>Later.</p></dialog><div popover><p>Later.</p></div>',
    ],
    ['a closed popover, then a piece hidden', '<div popover><p>Later.</p></div><p hidden>Gone</p>'],
    ['a piece hidden, then a closed popover', '<p hidden>Gone</p><div popover><p>Later.</p></div>'],
] as const)
    // A title's step, a margin the HTML rendering rules give alike, which failed the same way in
    // every engine.
    test(
        `steps a piece after ${pair} under a content page's title as after any other piece`,
        { tag: ['@no-webkit', '@no-firefox'] },
        async ({ page }) => {
            await writePage(page, {
                title: 'Two out of sight',
                body: `<main class="dk-page"><h1 id="title">Players</h1>${pieces}<p id="after">Ana</p></main>`,
            });
            const step = await page.evaluate(() => {
                const title = document.querySelector('#title')?.getBoundingClientRect();
                const after = document.querySelector('#after')?.getBoundingClientRect();
                if (!title || !after) throw new Error('expected a title and a piece after it');
                return Math.round(after.top - title.bottom);
            });
            // A step passes over one piece out of sight, so after two the flow's own step stands.
            expect(step).toBe(Math.round(await lengthOf(page, 'var(--dk-space-4)')));
        }
    );

/**
 * Each rule a focused link hidden until focused is drawn in, with the piece it is written after,
 * none where it is the first piece: the flow of every container that steps its pieces, and the
 * steps under a title, a heading and an eyebrow.
 */
const FOCUSED_IN: readonly (readonly [string, string])[] = [
    ...Object.keys(RULES)
        .filter((rule) => rule.startsWith('the flow in ') && rule !== 'the flow in a plain form')
        .map((rule) => [rule, ''] as const),
    ["the short step under a content page's title", '<h1>Players</h1>'],
    ["the step under a section's heading", '<h2>Rounds</h2>'],
    ['the smallest step under an eyebrow', '<p class="dk-eyebrow">Round 3</p>'],
    [
        'the smallest step under a breadcrumb',
        '<nav class="dk-breadcrumb" aria-label="Breadcrumb"><ol role="list"><li><a href="/">Rounds</a></li></ol></nav>',
    ],
];

/** Where the link held and the piece after it stand from the corner of what holds them. */
const linkAndNext = (page: Page) =>
    page.locator('#held').evaluate((held) => {
        const corner = held.getBoundingClientRect();
        const link = held.querySelector(':scope > a');
        const next = link?.nextElementSibling;
        if (!link || !next) throw new Error('expected a link and a piece after it');
        return [link, next].map((element) => {
            const { left, top, width, height } = element.getBoundingClientRect();
            return [left - corner.left, top - corner.top, width, height].map(Math.round);
        });
    });

for (const [rule, after] of FOCUSED_IN)
    test(`stands a focused link hidden until focused as a link in sight of its box, in ${rule}`, async ({
        page,
    }) => {
        const { body, width = 1280 } = RULES[rule] ?? { body: '' };
        // The link goes right after what is held opens, and after the piece named.
        const at = body.indexOf('>', body.indexOf('id="held"')) + 1 + after.length;
        expect(body.slice(at - after.length, at)).toBe(after);
        const draw = (link: string) =>
            writePage(page, {
                title: 'Focused',
                width,
                height: 800,
                body: `${body.slice(0, at)}${link}${body.slice(at)}`,
            });
        await draw(LINK);
        const link = page.locator('#held > .dk-hidden-until-focus');
        // A key pressed first, so the browser takes focus a script moves as the keyboard's.
        await page.keyboard.press('Shift');
        await link.evaluate((element) => {
            if (element instanceof HTMLElement) element.focus();
        });
        await expect(link).toBeFocused();
        const height = await link.evaluate((element) => element.getBoundingClientRect().height);
        const focused = await linkAndNext(page);
        await draw(
            `<a href="#contents" style="display: inline-flex; align-items: center; min-height: ${String(height)}px">Back to contents</a>`
        );
        expect(await linkAndNext(page)).toEqual(focused);
    });

/** How far the first piece of the kind given stands below the padding edge of what is held. */
const belowPadding = (page: Page, piece: string) =>
    page.locator('#held').evaluate((held, wanted) => {
        const style = getComputedStyle(held);
        const edge =
            held.getBoundingClientRect().top +
            Number.parseFloat(style.borderTopWidth) +
            Number.parseFloat(style.paddingTop);
        const found = held.querySelector(`:scope > ${wanted}`);
        if (!found) throw new Error(`expected ${wanted} to measure`);
        return Math.round(found.getBoundingClientRect().top - edge);
    }, piece);

for (const [holder, open, close] of [
    ['a band', '<section class="dk-band" id="held">', '</section>'],
    ['a content page', '<main class="dk-page" id="held">', '</main>'],
] as const)
    for (const [what, piece, markup] of [
        ['a group of sections', '.dk-sections', GROUP],
        ['a section', 'section', SECTION],
    ] as const)
        // A heading out of sight and the margins collapsing past it, which failed the same way in
        // every engine.
        test(
            `stands ${what} at the room of ${holder} under a heading out of sight, and a step under one in sight`,
            { tag: ['@no-webkit', '@no-firefox'] },
            async ({ page }) => {
                const draw = (heading: string) =>
                    writePage(page, {
                        title: 'Headings',
                        body: `${open}${heading}${markup}${close}`,
                    });
                await draw('');
                const room = await belowPadding(page, piece);
                expect(room).toBe(0);
                for (const heading of [
                    '<h2 class="dk-visually-hidden">Install it</h2>',
                    '<h2 hidden>Install it</h2>',
                ]) {
                    await draw(heading);
                    expect(await belowPadding(page, piece), heading).toBe(room);
                }
                await draw('<h2>Install it</h2>');
                const heading = await page.locator('#held > h2').boundingBox();
                const under = (await belowPadding(page, piece)) - Math.round(heading?.height ?? 0);
                // A band's group and section, and a content page's group, the flow's step in either
                // under the heading, and a content page's section the room between its sections.
                const step =
                    holder === 'a content page' && piece === 'section'
                        ? 'var(--dk-space-7)'
                        : 'var(--dk-space-4)';
                expect(under).toBe(await lengthOf(page, step));
            }
        );

/**
 * A section of each kind that holds a subheading, its opening piece written in place of OPEN, and
 * the edge its opening piece is measured from: the padding edge of what is marked held, or the
 * bottom of a band's heading, under which a section stands the flow's step.
 */
const OPENINGS = {
    "a content page's section": {
        body: '<main class="dk-page" id="held"><section>OPEN<p>Steps for room.</p></section></main>',
        edge: 'padding',
        room: '0px',
    },
    "a band's section": {
        body: '<section class="dk-band"><h2 id="held">Games</h2><section>OPEN<p>Flip until you stop.</p></section></section>',
        edge: 'bottom',
        room: 'var(--dk-space-4)',
    },
    "an explainer's section": {
        body: '<main class="dk-explainer"><section id="held">OPEN<p>Steps for room.</p></section></main>',
        edge: 'padding',
        room: '0px',
    },
} as const;

/** How far the piece marked first stands below the edge given of what is marked held. */
const belowEdge = (page: Page, edge: 'padding' | 'bottom') =>
    page.evaluate((side) => {
        const held = document.querySelector('#held');
        const first = document.querySelector('#first');
        if (!held || !first) throw new Error('expected a holder and a first piece to measure');
        const style = getComputedStyle(held);
        const box = held.getBoundingClientRect();
        const from =
            side === 'bottom'
                ? box.bottom
                : box.top +
                  Number.parseFloat(style.borderTopWidth) +
                  Number.parseFloat(style.paddingTop);
        return Math.round(first.getBoundingClientRect().top - from);
    }, edge);

for (const [kind, { body, edge, room }] of Object.entries(OPENINGS))
    // A subheading's margins against a paragraph's at the opening of a box, which failed the same
    // way in every engine.
    test(
        `stands a subheading that opens ${kind} where a paragraph opening it stands, and a subheading's step after a paragraph`,
        { tag: ['@no-webkit', '@no-firefox'] },
        async ({ page }) => {
            const draw = (opening: string, theme?: 'light' | 'dark') =>
                writePage(page, {
                    title: 'Subheading',
                    body: body.replace('OPEN', opening),
                    ...(theme ? { theme } : {}),
                });
            await draw('<p id="first">Add it to the home screen.</p>');
            const paragraph = await belowEdge(page, edge);
            expect(paragraph).toBe(Math.round(await lengthOf(page, room)));
            // The subheading alone, then after a piece out of sight of each way.
            const subheading = '<h3 id="first">On a phone</h3>';
            for (const [opening, theme] of [
                [subheading, undefined] as const,
                ...Object.values(OUT_OF_SIGHT).map(
                    ({ piece, theme: hiddenIn }) =>
                        [`${piece('p') ?? ''}${subheading}`, hiddenIn] as const
                ),
            ]) {
                await draw(opening, theme);
                expect(await belowEdge(page, edge), opening).toBe(paragraph);
            }
            await draw(
                '<p id="before">Add it to the home screen.</p><h3 id="first">On a phone</h3>'
            );
            const step = await page.evaluate(() => {
                const before = document.querySelector('#before')?.getBoundingClientRect();
                const first = document.querySelector('#first')?.getBoundingClientRect();
                if (!before || !first) throw new Error('expected a paragraph and a subheading');
                return Math.round(first.top - before.bottom);
            });
            expect(step).toBe(Math.round(await lengthOf(page, 'var(--dk-space-5)')));
        }
    );

// Margins a block and its titles drop in plain CSS, which failed the same way in every engine.
test(
    'draws a code block, the titles of a block and a table, and a list of steps with no margin of their own outside a flow container, and no step after a hidden head',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await writePage(page, {
            title: 'Code',
            body:
                `<div><pre class="dk-code" id="lone"><code>npm i</code></pre></div>` +
                `<div><p class="dk-code-title" id="code-title">Install</p><pre class="dk-code" id="titled"><code>npm i</code></pre></div>` +
                `<div><p class="dk-table-title" id="table-title">Scores</p></div>` +
                `<div><ol class="dk-steps" role="list" id="steps"><li><strong class="dk-steps-title">The order comes in.</strong></li></ol></div>` +
                `<div><div class="dk-code-head" hidden><p class="dk-code-title">Install</p></div><pre class="dk-code" id="headless"><code>npm i</code></pre></div>` +
                `<div class="dk-stack"><div class="dk-code-head" hidden><p class="dk-code-title">Install</p></div><pre class="dk-code" id="stacked"><code>npm i</code></pre></div>`,
        });
        const margins = (id: string) =>
            page.locator(`#${id}`).evaluate((element) => {
                const style = getComputedStyle(element);
                return `${style.marginTop} ${style.marginRight} ${style.marginBottom} ${style.marginLeft}`;
            });
        for (const id of ['lone', 'code-title', 'table-title', 'steps', 'headless', 'stacked'])
            expect.soft(await margins(id), id).toBe('0px 0px 0px 0px');
        // The block under its title stands only the title's short step below it.
        const short = await lengthOf(page, 'var(--dk-space-2)');
        expect(await margins('titled')).toBe(`${String(short)}px 0px 0px 0px`);
    }
);

/**
 * Where each piece in what is held stands, with a piece hidden until found placed at each gap,
 * against where each stands with the same piece in sight there, its words skipped as the browser
 * skips those of one hidden until found. Lists every place that differs.
 */
const foundMisses = (page: Page) =>
    page.locator('#held').evaluate((held) => {
        const written = held.innerHTML;
        const places = (wrote: string) => {
            held.innerHTML = wrote;
            const corner = held.getBoundingClientRect();
            return [
                ...[...held.children].map((child) => {
                    const { left, top, width, height } = child.getBoundingClientRect();
                    const at = [left - corner.left, top - corner.top, width, height];
                    return `${child.localName} ${at.map((length) => String(Math.round(length))).join(' ')}`;
                }),
                `held ${String(Math.round(corner.height))} ${String(held.scrollHeight)}`,
            ];
        };
        const found: string[] = [];
        const count = held.children.length;
        for (let gap = 0; gap <= count; gap += 1) {
            const at = (piece: string) => {
                held.innerHTML = written;
                const template = document.createElement('template');
                template.innerHTML = piece;
                const added = template.content.firstElementChild;
                if (!added) throw new Error('expected a piece');
                held.insertBefore(added, held.children[gap] ?? null);
                return held.innerHTML;
            };
            const drawn = places(at('<p hidden="until-found">Found</p>'));
            const wanted = places(at('<p style="content-visibility: hidden">Found</p>'));
            if (JSON.stringify(drawn) !== JSON.stringify(wanted))
                found.push(`at gap ${String(gap)}: ${drawn.join(', ')} for ${wanted.join(', ')}`);
        }
        held.innerHTML = written;
        return found;
    });

/** Whether the browser draws a piece hidden until found as a box, as the HTML standard says. */
const drawsUntilFound = (page: Page) =>
    page.evaluate(() => {
        const found = document.createElement('p');
        found.setAttribute('hidden', 'until-found');
        document.body.append(found);
        const drawn = getComputedStyle(found).display !== 'none';
        found.remove();
        return drawn;
    });

for (const [rule, { body, width = 1280, pieces = 'p' }] of Object.entries(RULES)) {
    if (pieces !== 'p') continue;
    test(`steps a piece hidden until found as one in sight, in ${rule}`, async ({ page }) => {
        await writePage(page, { title: 'Until found', width, height: 800, body });
        test.skip(!(await drawsUntilFound(page)), 'the browser hides it as any hidden element');
        expect(await foundMisses(page)).toEqual([]);
    });
}

/**
 * Each place a step is taken from the piece before, with a dialog written right after that piece,
 * or after one piece out of sight that follows it, where DIALOG stands.
 */
const STEPPED_FROM: Readonly<Record<string, string>> = {
    "a content page's title": '<main class="dk-page"><h1>Players</h1>DIALOG</main>',
    "a band's title": '<section class="dk-band"><h1>Players</h1>DIALOG</section>',
    "a stack's title": inPage('<div class="dk-stack"><h1>Players</h1>DIALOG</div>'),
    "a table's title": inPage(
        `<div class="dk-stack"><p class="dk-table-title" id="t">Scores</p>DIALOG${TABLE}</div>`
    ),
    "a code block's title": `<div><p class="dk-code-title">Install</p>DIALOG${CODE}</div>`,
    "a code block's head": `<div><div class="dk-code-head"><p class="dk-code-title">Install</p></div>DIALOG${CODE}</div>`,
    "a band's heading": `<section class="dk-band"><h2>Install it</h2>DIALOG${SECTION}</section>`,
    "a section's heading":
        '<main class="dk-page"><section><h2>Rounds</h2>DIALOG<p>Ana</p></section></main>',
    "a group's section heading":
        '<div class="dk-sections"><section><h3>Rounds</h3>DIALOG<p>Ana</p></section></div>',
    "a section's subheading":
        '<main class="dk-page"><section><h2>Rounds</h2><p>Ana</p><h3>Scores</h3>DIALOG<p>Ben</p></section></main>',
    "an explainer section's number":
        '<main class="dk-explainer"><section><p class="dk-explainer-number" aria-hidden="true">01</p>DIALOG<h2>Orders</h2></section></main>',
    'an eyebrow': inPage(
        '<div class="dk-stack"><p class="dk-eyebrow">Round 3</p>DIALOG<h2>Scores</h2></div>'
    ),
    'a breadcrumb': inPage(
        '<div class="dk-stack"><nav class="dk-breadcrumb" aria-label="Breadcrumb"><ol role="list"><li><a href="/">Rounds</a></li></ol></nav>DIALOG<h2>Scores</h2></div>'
    ),
    "a field's intro": inPage(
        `<div class="dk-stack"><p class="dk-field-intro">Who plays?</p>DIALOG${FIELD('i')}</div>`
    ),
};

/** A dialog or a popover written where DIALOG stands, which the test opens. */
const OPENED = {
    dialog: '<dialog class="dk-dialog" id="modal"><p>Now.</p></dialog>',
    popover: '<div id="modal" popover><p>Now.</p></div>',
} as const;

for (const [kind, markup] of Object.entries(OPENED))
    for (const [place, body] of Object.entries(STEPPED_FROM))
        for (const [between, before] of [
            ['right after', ''],
            ['after a piece hidden after', '<p hidden>Gone</p>'],
        ] as const)
            test(`opens a ${kind} written ${between} ${place} in the middle of the screen`, async ({
                page,
            }) => {
                await writePage(page, {
                    title: 'Modal',
                    width: 1280,
                    height: 800,
                    body: body.replace('DIALOG', `${before}${markup}`),
                });
                const off = await page.locator('#modal').evaluate((element, opened) => {
                    if (opened === 'dialog') {
                        if (!(element instanceof HTMLDialogElement))
                            throw new Error('expected a dialog');
                        element.showModal();
                    } else if (element instanceof HTMLElement) element.showPopover();
                    const { left, top, width, height } = element.getBoundingClientRect();
                    return [
                        Math.round(left - (window.innerWidth - width) / 2),
                        Math.round(top - (window.innerHeight - height) / 2),
                    ];
                }, kind);
                for (const [axis, by] of [
                    ['across', off[0] ?? 0],
                    ['down', off[1] ?? 0],
                ] as const)
                    expect(Math.abs(by), axis).toBeLessThanOrEqual(1);
            });

test('opens a popover anchored to its button in a content page against the button', async ({
    page,
}) => {
    await writePage(page, {
        title: 'Anchored',
        width: 1280,
        height: 800,
        body: '<main class="dk-page"><h1>Players</h1><p><button type="button" class="dk-button" id="opener" popovertarget="list" style="anchor-name: --opener">Players</button></p><div id="list" popover style="position-anchor: --opener; position-area: block-end span-inline-end"><p>Ana</p></div></main>',
    });
    await page.locator('#opener').click();
    await expect(page.locator('#list')).toBeVisible();
    const button = await box(page.locator('#opener'));
    const list = await box(page.locator('#list'));
    // The browser places it by its anchor, touching the button, with no step of the flow above it.
    expect(Math.round(list.y - (button.y + button.height))).toBe(0);
});

test('flips a popover anchored to a button near the bottom of the screen above it, whole', async ({
    page,
}) => {
    const items = Array.from({ length: 8 }, (_, index) => `<p>Player ${String(index + 1)}</p>`);
    await writePage(page, {
        title: 'Anchored',
        width: 1280,
        height: 800,
        body: `<main class="dk-page"><h1>Players</h1><p style="position: fixed; inset-block-end: 4px"><button type="button" class="dk-button" id="opener" popovertarget="list" style="anchor-name: --opener">Players</button></p><div id="list" popover style="position-anchor: --opener; position-area: block-end span-inline-end; position-try-fallbacks: flip-block">${items.join('')}</div></main>`,
    });
    await page.locator('#opener').click();
    await expect(page.locator('#list')).toBeVisible();
    const button = await box(page.locator('#opener'));
    const list = await page.locator('#list').evaluate((element) => ({
        bottom: Math.round(element.getBoundingClientRect().bottom),
        height: element.clientHeight,
        content: element.scrollHeight,
    }));
    // Too tall for the room below, it takes the room above, ending on the button with all of
    // its items in sight, rather than squeezed into the room below.
    expect(list.bottom).toBe(Math.round(button.y));
    expect(list.height).toBe(list.content);
});

for (const [where, write] of [
    ['in a content page', (popover: string) => popover],
    [
        "inside an element of the page's own in a section",
        (popover: string) => `<section><h2>Rounds</h2><div>${popover}</div></section>`,
    ],
] as const)
    test(`opens a popover taller than a 320px phone at twice the text size from the top of the screen, scrolling inside it, ${where}`, async ({
        page,
    }) => {
        const words = Array.from({ length: 40 }, (_, index) => `<p>Round ${String(index + 1)}</p>`);
        await writePage(page, {
            title: 'Tall',
            width: 320,
            height: 640,
            body: `<main class="dk-page"><h1>Players</h1>${write(`<div id="tall" popover>${words.join('')}</div>`)}</main>`,
        });
        await textSize(page, 2);
        const drawn = await page.locator('#tall').evaluate((element) => {
            if (!(element instanceof HTMLElement)) throw new Error('expected a popover');
            element.showPopover();
            const { top, bottom } = element.getBoundingClientRect();
            const before = element.scrollTop;
            element.scrollTop = element.scrollHeight;
            return {
                top: Math.round(top),
                bottom: Math.round(bottom),
                screen: window.innerHeight,
                scrolled: element.scrollTop > before,
            };
        });
        expect(drawn.top).toBeGreaterThanOrEqual(0);
        expect(drawn.bottom).toBeLessThanOrEqual(drawn.screen);
        expect(drawn.scrolled).toBe(true);
    });
