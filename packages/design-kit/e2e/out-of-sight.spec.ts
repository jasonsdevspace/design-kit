import { expect, type Page, test } from '@playwright/test';

import { lengthOf, writePage } from './page.js';

/*
 * Every rule of the kit's that steps a piece from the one before it, or keeps room under the last
 * one, drawn with a piece out of sight before, between and after the pieces it spaces, and with
 * each of those pieces out of sight in turn. A piece out of sight is one visually hidden, one
 * hidden, or a live callout marked empty while it waits for its words. Each piece in sight stands
 * where it stands with the piece out of sight left out, and what holds them keeps its length, so a
 * piece out of sight never adds a step, takes one away or moves a step onto another piece.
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

/** Each rule, by what it spaces, drawn with the pieces it spaces in what is marked held. */
const RULES: Readonly<Record<string, { readonly body: string; readonly width?: number }>> = {
    'the flow in a content page': { body: `<main class="dk-page" id="held">${TWO}</main>` },
    'the flow in a band': { body: `<section class="dk-band" id="held">${TWO}</section>` },
    'the flow in a stack': { body: `<div class="dk-stack" id="held">${TWO}</div>` },
    'the flow in an explainer': { body: `<main class="dk-explainer" id="held">${TWO}</main>` },
    "the flow in a content page's section": {
        body: `<main class="dk-page"><section id="held">${TWO}</section></main>`,
    },
    "the flow in a group's section": {
        body: `<div class="dk-sections"><section id="held">${TWO}</section></div>`,
    },
    'the flow in a panel': { body: `<div class="dk-panel" id="held">${TWO}</div>` },
    "the flow in an app's body": {
        body: `<div class="dk-app"><main class="dk-app-body" id="held">${TWO}</main></div>`,
        width: 390,
    },
    'the flow in a dialog': { body: `<dialog class="dk-dialog" id="held" open>${TWO}</dialog>` },
    'the flow in a plain form': { body: `<form id="held">${FIELD('a')}${FIELD('b')}</form>` },
    "the short step under a content page's title": {
        body: '<main class="dk-page" id="held"><h1>Players</h1><p>Ana</p></main>',
    },
    "the short step under a band's title": {
        body: '<section class="dk-band" id="held"><h1>Players</h1><p>Ana</p></section>',
    },
    "the short step under a stack's title": {
        body: '<div class="dk-stack" id="held"><h1>Players</h1><p>Ana</p></div>',
    },
    "the short step under a table's title": {
        body: `<div class="dk-stack" id="held"><p class="dk-table-title" id="t">Scores</p>${TABLE}</div>`,
    },
    "the short step under a code block's title": {
        body: `<div class="dk-stack" id="held"><p class="dk-code-title">Install</p>${CODE}</div>`,
    },
    "the short step under a code block's head": {
        body: `<div class="dk-stack" id="held"><div class="dk-code-head"><p class="dk-code-title">Install</p></div>${CODE}</div>`,
    },
    "the short step under a code block's title outside a flow container": {
        body: `<div id="held"><p class="dk-code-title">Install</p>${CODE}</div>`,
    },
    "the short step under a code block's head outside a flow container": {
        body: `<div id="held"><div class="dk-code-head"><p class="dk-code-title">Install</p></div>${CODE}</div>`,
    },
    "the room above a content page's section": {
        body: `<main class="dk-page" id="held"><p>Ana</p>${SECTION}</main>`,
    },
    "the room above a band's group": {
        body: `<section class="dk-band" id="held"><p>Ana</p>${GROUP}</section>`,
    },
    "a group under a band's heading": {
        body: `<section class="dk-band" id="held"><h2>Install it</h2>${GROUP}</section>`,
    },
    "a section under a band's heading": {
        body: `<section class="dk-band" id="held"><h2>Install it</h2>${SECTION}</section>`,
    },
    "a group under a content page's heading": {
        body: `<main class="dk-page" id="held"><p>Ana</p><h2>Install it</h2>${GROUP}</main>`,
    },
    "the step under a section's heading": {
        body: '<main class="dk-page"><section id="held"><h2>Rounds</h2><p>Ana</p></section></main>',
    },
    "the step under a group's section heading": {
        body: '<div class="dk-sections"><section id="held"><h3>Rounds</h3><p>Ana</p></section></div>',
    },
    "the smallest step under a section's subheading": {
        body: '<main class="dk-page"><section id="held"><h2>Rounds</h2><p>Ana</p><h3>Scores</h3><p>Ben</p></section></main>',
    },
    "the smallest step under an explainer section's number": {
        body: '<main class="dk-explainer"><section id="held"><p class="dk-explainer-number" aria-hidden="true">01</p><h2>Orders</h2><p>Ana</p></section></main>',
    },
    'the smallest step under an eyebrow': {
        body: '<div class="dk-stack" id="held"><p class="dk-eyebrow">Round 3</p><h2>Scores</h2></div>',
    },
    "a pair stack's step": {
        body: '<div class="dk-stack dk-stack-pair" id="held"><h2>Next</h2><p>Ana</p><p>Ben</p></div>',
    },
    "a heading stack's step": {
        body: '<div class="dk-stack dk-stack-heading" id="held"><h2>Next</h2><p>Ana</p><p>Ben</p></div>',
    },
    "the short step under a field's intro in a stack": {
        body: `<div class="dk-stack" id="held"><p class="dk-field-intro">Who plays?</p>${FIELD('i')}</div>`,
    },
    "the short step under a field's intro in a plain form": {
        body: `<form id="held"><p class="dk-field-intro">Who plays?</p>${FIELD('i')}</form>`,
    },
    "the room kept for a toast under an app body's last piece": {
        body: `<div class="dk-app" data-toast-rows="2"><main class="dk-app-body" id="held">${TWO}</main></div>`,
        width: 390,
    },
};

/** Each way a piece is out of sight, as a piece of its own and as a mark on a piece in sight. */
const OUT_OF_SIGHT = {
    'visually hidden': { piece: '<p class="dk-visually-hidden">Unseen</p>', mark: 'class' },
    hidden: { piece: '<p hidden>Gone</p>', mark: 'hidden' },
    'an empty live callout': {
        piece: '<div class="dk-callout" data-empty><div class="dk-callout-body" role="status"></div></div>',
        // Only a callout is marked empty, and a callout of its own is the piece above.
        mark: null,
    },
} as const;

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
            // Each piece in sight, by where it stands from the corner of what holds it, and its
            // size, then the length of what holds it and all it scrolls to.
            const places = () => {
                const corner = held.getBoundingClientRect();
                return [
                    ...[...held.children]
                        .filter((child) => !child.hasAttribute('data-unseen'))
                        .map((child) => {
                            const { left, top, width, height } = child.getBoundingClientRect();
                            const at = [left - corner.left, top - corner.top, width, height];
                            return `${nameOf(child)} ${at.map((length) => String(Math.round(length))).join(' ')}`;
                        }),
                    `held ${String(Math.round(corner.height))} ${String(held.scrollHeight)}`,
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
            for (let gap = 0; gap <= count; gap += 1) {
                held.innerHTML = written;
                const before = held.children[gap] ?? null;
                const where =
                    gap === 0
                        ? 'before the first piece'
                        : `after ${nameOf(held.children[gap - 1] ?? held)}`;
                const template = document.createElement('template');
                template.innerHTML = piece;
                const unseen = template.content.firstElementChild;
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

for (const [rule, { body, width = 1280 }] of Object.entries(RULES))
    for (const [way, { piece, mark }] of Object.entries(OUT_OF_SIGHT))
        test(`passes over a piece ${way} as over none, in ${rule}`, async ({ page }) => {
            await writePage(page, { title: 'Out of sight', width, height: 800, body });
            expect(await misses(page, piece, mark)).toEqual([]);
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
        test(`stands ${what} at the room of ${holder} under a heading out of sight, and a step under one in sight`, async ({
            page,
        }) => {
            const draw = (heading: string) =>
                writePage(page, { title: 'Headings', body: `${open}${heading}${markup}${close}` });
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
        });

test('draws a code block and the titles of a block and a table with no margin of their own outside a flow container, and no step after a hidden head', async ({
    page,
}) => {
    await writePage(page, {
        title: 'Code',
        body:
            `<div><pre class="dk-code" id="lone"><code>npm i</code></pre></div>` +
            `<div><p class="dk-code-title" id="code-title">Install</p><pre class="dk-code" id="titled"><code>npm i</code></pre></div>` +
            `<div><p class="dk-table-title" id="table-title">Scores</p></div>` +
            `<div><div class="dk-code-head" hidden><p class="dk-code-title">Install</p></div><pre class="dk-code" id="headless"><code>npm i</code></pre></div>` +
            `<div class="dk-stack"><div class="dk-code-head" hidden><p class="dk-code-title">Install</p></div><pre class="dk-code" id="stacked"><code>npm i</code></pre></div>`,
    });
    const margins = (id: string) =>
        page.locator(`#${id}`).evaluate((element) => {
            const style = getComputedStyle(element);
            return `${style.marginTop} ${style.marginRight} ${style.marginBottom} ${style.marginLeft}`;
        });
    for (const id of ['lone', 'code-title', 'table-title', 'headless', 'stacked'])
        expect.soft(await margins(id), id).toBe('0px 0px 0px 0px');
    // The block under its title stands only the title's short step below it.
    const short = await lengthOf(page, 'var(--dk-space-2)');
    expect(await margins('titled')).toBe(`${String(short)}px 0px 0px 0px`);
});
