import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { stacks } from '../examples/examples.js';
import { box, forceColors, KIT, lengthOf, sideways, style, withoutHas, writePage } from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { doubled } from './text-size.js';

/*
 * A stack's steps, as the reference draws them on a content page: a label a pair's step over its
 * value, a heading a heading's step over the list it heads and the list's items at that step, a
 * plain stack at the step of what holds it or a whole step where nothing does, a stack in a pair at
 * the pair's step, a named step kept under a title and a section's heading, a step class with no
 * stack doing nothing, no step for a piece hidden or visually hidden, a stack on a list with no
 * marker, indent or room of its own, the example's role kept and a list nested in an item keeping
 * its markers, and the example with a long name whole on a 320px phone at twice the text size and
 * under wider spacing, with no audit findings in either theme or in forced colors. A field in a
 * wide stack, a page or a band holds to the measure, a form's too, its button beside its control,
 * and a callout in the form ends where its fields end, as one before or after a field with no form
 * does, while a callout with no field beside it, a field a page widens and one in a dialog or a
 * popover a page widens take the width they are given.
 */

const EXAMPLE = renderToStaticMarkup(stacks);

const draw = (
    page: Page,
    body: string,
    {
        theme = 'light',
        css = '',
        width = 1280,
    }: { readonly theme?: 'light' | 'dark'; readonly css?: string; readonly width?: number } = {}
) =>
    writePage(page, {
        title: 'Stacks',
        body: `<main class="dk-page"><h1>Scores</h1>${body}</main>`,
        theme,
        css,
        width,
    });

/** The space between the bottom of one piece and the top of the next, in whole pixels. */
const between = async (first: Locator, second: Locator) => {
    const above = await box(first);
    const below = await box(second);
    return Math.round(below.y - (above.y + above.height));
};

test(
    "spaces a pair, a heading's stack and its list at their steps",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await draw(page, EXAMPLE);
        const heading = await lengthOf(page, 'var(--dk-space-3)');
        const pair = page.locator('.dk-stack-pair > p');
        expect(await between(pair.nth(0), pair.nth(1))).toBe(
            await lengthOf(page, 'var(--dk-space-2)')
        );
        expect(await between(page.locator('h2'), page.locator('ul'))).toBe(heading);
        const items = page.locator('li');
        expect(await between(items.nth(0), items.nth(1))).toBe(heading);
    }
);

test(
    'spaces a plain stack at the step of what holds it, and a stack in a pair at the pair step',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await draw(
            page,
            '<div class="dk-stack" id="plain"><p id="a">One</p><p id="b">Two</p></div>' +
                '<div class="dk-stack dk-stack-pair"><p id="c">Name</p>' +
                '<div class="dk-stack" id="inner"><p id="d">Three</p><p id="e">Four</p></div></div>'
        );
        expect(await between(page.locator('#a'), page.locator('#b'))).toBe(
            await lengthOf(page, 'var(--dk-space-4)')
        );
        const pair = await lengthOf(page, 'var(--dk-space-2)');
        expect(await between(page.locator('#c'), page.locator('#inner'))).toBe(pair);
        expect(await between(page.locator('#d'), page.locator('#e'))).toBe(pair);
    }
);

test(
    'keeps a named step under a title and under a page section heading',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await draw(
            page,
            '<div class="dk-stack dk-stack-heading"><h1 id="title">Round 3</h1><p id="a">Ann</p></div>' +
                '<section class="dk-stack dk-stack-pair"><h2 id="name">Next to play</h2><p id="b">Ann</p></section>'
        );
        expect(await between(page.locator('#title'), page.locator('#a'))).toBe(
            await lengthOf(page, 'var(--dk-space-3)')
        );
        expect(await between(page.locator('#name'), page.locator('#b'))).toBe(
            await lengthOf(page, 'var(--dk-space-2)')
        );
    }
);

test(
    'gives a step class alone nothing, and a stack outside any container only its named step',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await writePage(page, {
            title: 'Stacks',
            body:
                '<div class="dk-stack dk-stack-pair"><p id="a">Next to play</p><p id="b">Ann</p></div>' +
                '<main class="dk-page"><div class="dk-stack-pair"><div class="dk-stack">' +
                '<p id="c">One</p><p id="d">Two</p></div></div></main>',
        });
        expect(await between(page.locator('#a'), page.locator('#b'))).toBe(
            await lengthOf(page, 'var(--dk-space-2)')
        );
        expect(await between(page.locator('#c'), page.locator('#d'))).toBe(
            await lengthOf(page, 'var(--dk-space-4)')
        );
    }
);

for (const step of ['', 'dk-stack-pair', 'dk-stack-heading'])
    test(
        `adds no step for a hidden piece in a ${step || 'plain'} stack`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            await draw(
                page,
                `<div class="dk-stack ${step}" id="shown"><p id="a">One</p><p id="b">Two</p></div>` +
                    `<div class="dk-stack ${step}" id="hiding"><p hidden>Gone</p><p id="c">One</p>` +
                    '<p class="dk-visually-hidden">Unseen</p><p hidden>Gone</p><p id="d">Two</p></div>'
            );
            expect(await between(page.locator('#c'), page.locator('#d'))).toBe(
                await between(page.locator('#a'), page.locator('#b'))
            );
            expect((await box(page.locator('#c'))).y).toBe((await box(page.locator('#hiding'))).y);
        }
    );

test('draws a stack on a list with no marker, indent or room of its own', async ({ page }) => {
    await writePage(page, {
        title: 'Stacks',
        body:
            '<ol class="dk-stack" role="list" id="alone"><li>Ann</li>' +
            '<li>Ben<ul id="nested"><li>Ten points</li></ul></li></ol>',
    });
    const list = page.locator('#alone');
    expect(
        await style(list, 'list-style-type', 'padding-inline-start', 'margin-top', 'margin-bottom')
    ).toEqual({
        'list-style-type': 'none',
        'padding-inline-start': '0px',
        'margin-top': '0px',
        'margin-bottom': '0px',
    });
    expect((await box(list.locator('li').first())).x).toBe((await box(list)).x);
    // A list nested in an item keeps its own markers and indent.
    const nested = await style(page.locator('#nested'), 'list-style-type', 'padding-inline-start');
    expect(nested['list-style-type']).not.toBe('none');
    expect(nested['padding-inline-start']).not.toBe('0px');
});

test("writes the list's role in the example, which Safari drops with the markers", async ({
    page,
}) => {
    await draw(page, EXAMPLE);
    await expect(page.locator('ul.dk-stack')).toHaveAttribute('role', 'list');
});

/** The example with a name too long for a phone's line, so its pair wraps. */
const LONG = EXAMPLE.replace('<p>Ann</p>', '<p id="long">Bartholomew-Featherstonehaugh Smythe</p>');

test('stays whole on a 320px phone at twice the text size, a wrapped pair at its step', async ({
    page,
    browserName,
}) => {
    await draw(page, LONG, { width: 320 });
    await doubled(page, browserName);
    expect(await sideways(page)).toBe(0);
    expect(await cutOff(page, 'div, ul, li, p, h2')).toEqual([]);
    const pair = page.locator('.dk-stack-pair > p');
    expect(await between(pair.nth(0), pair.nth(1))).toBe(await lengthOf(page, 'var(--dk-space-2)'));
});

test('keeps its steps between the pieces under wider text spacing', async ({ page }) => {
    await draw(page, LONG, { css: SPACED, width: 320 });
    expect(await sideways(page)).toBe(0);
    expect(await cutOff(page, 'div, ul, li, p, h2')).toEqual([]);
    const pair = page.locator('.dk-stack-pair > p');
    // The reader's own room under a paragraph is added to the step, never taken away.
    expect(await between(pair.nth(0), pair.nth(1))).toBeGreaterThanOrEqual(
        await lengthOf(page, 'var(--dk-space-2)')
    );
});

for (const colors of ['light', 'dark', 'forced'] as const) {
    test(
        `has no audit findings in ${colors === 'forced' ? 'forced colors' : `the ${colors} theme`}`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            if (colors === 'forced') await forceColors(page);
            await draw(page, EXAMPLE, { theme: colors === 'dark' ? 'dark' : 'light' });
            const results = await new AxeBuilder({ page }).analyze();
            expect(results.violations.map(({ id }) => id)).toEqual([]);
        }
    );
}

/** A field with a label and a control, given an id and the attributes the case asks for. */
const field = (id: string, attributes = ''): string =>
    `<div class="dk-field" id="${id}"${attributes}><label class="dk-field-label" for="${id}-input">Name</label>` +
    `<input class="dk-input" id="${id}-input" /></div>`;

test(
    'holds a field and a callout in its form to the measure in a wide stack, a page or a band, and a field a page, a dialog or a popover widens to its column',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await writePage(page, {
            title: 'Fields',
            body:
                '<main><section class="dk-band" id="band">' +
                field('band-field') +
                '</section><div class="dk-page" id="page">' +
                field('page-field') +
                '<div class="dk-stack" id="stack"><form>' +
                field('stack-field') +
                '<div class="dk-field" id="action-field"><label class="dk-field-label" for="q">Search</label>' +
                '<div class="dk-field-action"><input class="dk-input" id="q" type="search" />' +
                '<button type="button" class="dk-button">Search</button></div></div>' +
                field('wide-field', ' style="--dk-field-measure: none"') +
                '<div class="dk-callout dk-callout-danger" id="form-callout"><div class="dk-callout-body">' +
                '<p>Enter a name.</p></div></div>' +
                '</form><div class="dk-callout" id="callout"><div class="dk-callout-body">' +
                '<p>Saved.</p></div></div>' +
                '<dialog class="dk-dialog" id="dialog" open style="--dk-dialog-width: 48rem"><form>' +
                field('dialog-field') +
                '</form></dialog><dialog id="native" open style="width: 48rem"><form>' +
                field('native-field') +
                '</form></dialog><div popover id="popover" style="width: 48rem"><form>' +
                field('popover-field') +
                '</form></div></div></div></main>',
        });
        await page.locator('#popover').evaluate((popover: HTMLElement) => {
            popover.showPopover();
        });
        const measure = await lengthOf(page, 'var(--dk-measure)');
        const stack = await box(page.locator('#stack'));
        expect(stack.width).toBeGreaterThan(measure);
        for (const id of ['#band-field', '#page-field', '#stack-field', '#action-field']) {
            const drawn = await box(page.locator(id));
            expect(Math.round(drawn.width), id).toBe(measure);
            expect(Math.round(drawn.x), id).toBe(Math.round(stack.x));
        }
        // The button beside the search stays on its line, at the end of the field.
        const action = await box(page.locator('#action-field'));
        const button = await box(page.locator('#action-field .dk-button'));
        expect(Math.round(button.x + button.width)).toBe(Math.round(action.x + action.width));
        expect(Math.round(button.y)).toBe(Math.round((await box(page.locator('#q'))).y));
        const wide = await box(page.locator('#wide-field'));
        expect(Math.round(wide.width)).toBe(Math.round(stack.width));
        // A callout in the form ends where its fields end, and one outside a form takes the column.
        const formCallout = await box(page.locator('#form-callout'));
        const stackField = await box(page.locator('#stack-field'));
        expect(Math.round(formCallout.width)).toBe(measure);
        expect(Math.round(formCallout.x + formCallout.width)).toBe(
            Math.round(stackField.x + stackField.width)
        );
        expect(Math.round((await box(page.locator('#callout'))).width)).toBe(
            Math.round(stack.width)
        );
        // A dialog or a popover a page widens past the measure lays its field across its own width.
        for (const [holder, id] of [
            ['#dialog', '#dialog-field'],
            ['#native', '#native-field'],
            ['#popover', '#popover-field'],
        ] as const) {
            const inside = await page.locator(holder).evaluate((element) => {
                const { paddingLeft, paddingRight } = getComputedStyle(element);
                return element.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
            });
            expect(inside, holder).toBeGreaterThan(measure);
            expect(Math.round((await box(page.locator(id))).width), id).toBe(Math.round(inside));
        }
    }
);

for (const has of [true, false]) {
    test(
        `ends a callout beside a field with no form where the fields end, and runs one with no field beside it the column${has ? '' : ', without :has()'}`,
        { tag: '@no-webkit' },
        async ({ page }) => {
            const callout = (id: string): string =>
                `<div class="dk-callout dk-callout-danger" id="${id}"><div class="dk-callout-body">` +
                '<p>Enter a name.</p></div></div>';
            await page.setViewportSize({ width: 1280, height: 900 });
            await page.setContent(
                '<!doctype html><html lang="en"><head><title>Fields</title>' +
                    `<style>${KIT}</style></head><body>` +
                    '<main class="dk-page"><div class="dk-stack" id="stack">' +
                    callout('before') +
                    field('first') +
                    callout('between') +
                    field('second') +
                    '</div><div class="dk-stack">' +
                    `<div class="dk-fields" id="row">${field('left')}${field('right')}</div>` +
                    callout('after-row') +
                    '</div><div class="dk-stack"><p>Round 3</p>' +
                    callout('alone') +
                    '<p>Ann leads.</p></div><div class="dk-stack">' +
                    field('tabled') +
                    '<p id="prose">Scores so far.</p>' +
                    '<table id="table" style="width: 100%"><tbody><tr><td>Ann</td><td>42</td></tr></tbody></table>' +
                    callout('after-table') +
                    '</div><dialog class="dk-dialog" id="dialog" open style="--dk-dialog-width: 48rem">' +
                    field('dialog-field') +
                    callout('in-dialog') +
                    '</dialog></main></body></html>'
            );
            // Without :has(), a selector naming it is left unknown, as an older browser reads it.
            if (!has) await withoutHas(page);
            const measure = await lengthOf(page, 'var(--dk-measure)');
            const stack = await box(page.locator('#stack'));
            expect(stack.width).toBeGreaterThan(measure);
            const end = async (id: string) => {
                const drawn = await box(page.locator(id));
                return Math.round(drawn.x + drawn.width);
            };
            // Between two fields, and after a row of them, the callout ends at their right edge.
            expect(await end('#between')).toBe(await end('#first'));
            expect(await end('#between')).toBe(await end('#second'));
            expect(await end('#between')).toBeLessThan(Math.round(stack.x + stack.width) - 100);
            expect(await end('#after-row')).toBe(await end('#row'));
            // Before the first field it ends there too, and runs the column without :has().
            expect(await end('#before')).toBe(
                has ? await end('#first') : Math.round(stack.x + stack.width)
            );
            // With no field beside it, it runs the column.
            expect(Math.round((await box(page.locator('#alone'))).width)).toBe(
                Math.round(stack.width)
            );
            // After a field and a table that takes the column, it ends at the measure, as the prose
            // there does, which is meant: among fields a callout reads as part of the column of them.
            expect((await box(page.locator('#table'))).width).toBeGreaterThan(measure);
            expect(await end('#after-table')).toBe(await end('#prose'));
            expect(await end('#after-table')).toBe(await end('#tabled'));
            // A dialog sets its own width, which a field and a callout in it both take.
            expect(Math.round((await box(page.locator('#in-dialog'))).width)).toBe(
                Math.round((await box(page.locator('#dialog-field'))).width)
            );
            expect((await box(page.locator('#in-dialog'))).width).toBeGreaterThan(measure);
        }
    );
}

/*
 * A description list, dk-terms, in each container that spaces it: the container's step above it,
 * no rule over the first pair, a rule in the line color halfway between later pairs, a description
 * a small step under its term with no indent, the term at the medium weight, and the list held to
 * the measure on a page and a band, in either direction. A pair out of sight adds no rule and takes
 * none away, a screen reader meets each term before its descriptions, and a long term wraps inside
 * the column at twice the text size and under wider spacing.
 */
const pair = (term: string, ...descriptions: string[]) =>
    `<div><dt>${term}</dt>${descriptions.map((words) => `<dd>${words}</dd>`).join('')}</div>`;
const TERMS =
    '<p id="before">The game, in short.</p><dl class="dk-terms" id="terms">' +
    pair('Players', 'Three to six') +
    pair('Rounds', 'Ten, with one more card dealt each round') +
    pair('Scoring', 'Twenty for a bid made', 'Ten off for each trick over or under') +
    '</dl>';

/** How a pair of the list is drawn: its rule, the room above it, and its descriptions' margins. */
const drawnPairs = (page: Page) =>
    page.locator('#terms > div').evaluateAll((pairs) =>
        pairs.map((element) => {
            const style = getComputedStyle(element);
            const probe = document.createElement('span');
            probe.style.color = 'var(--dk-line)';
            element.append(probe);
            const line = getComputedStyle(probe).color;
            probe.remove();
            return {
                rule: style.borderTopWidth,
                ruleStyle: style.borderTopStyle,
                ruleInLine: style.borderTopColor === line,
                margin: style.marginTop,
                padding: style.paddingTop,
                weight: getComputedStyle(element.querySelector('dt') ?? element).fontWeight,
                descriptions: [...element.querySelectorAll('dd')].map((dd) => {
                    const own = getComputedStyle(dd);
                    return [own.marginTop, own.marginLeft, own.marginRight].join(' ');
                }),
            };
        })
    );

for (const dir of ['ltr', 'rtl'] as const)
    for (const [where, body, measured] of [
        ['a content page', `<main class="dk-page" dir="${dir}">${TERMS}</main>`, true],
        [
            'a band set apart',
            `<main dir="${dir}"><section class="dk-band dk-band-apart">${TERMS}</section></main>`,
            true,
        ],
        ['a panel', `<main dir="${dir}"><div class="dk-panel">${TERMS}</div></main>`, false],
        [
            'a dialog',
            `<main dir="${dir}"><dialog class="dk-dialog" open><h2>Rules</h2>${TERMS}</dialog></main>`,
            false,
        ],
    ] as const)
        test(`rules a description list's pairs apart in ${where}, ${dir}`, async ({ page }) => {
            await writePage(page, { title: 'Terms', body });
            const terms = page.locator('#terms');
            // The container's step above it, since it has no margin of its own.
            const step = await terms.evaluate((list) =>
                Math.round(parseFloat(getComputedStyle(list).marginTop))
            );
            expect(step).toBeGreaterThan(0);
            expect(await between(page.locator('#before'), terms)).toBe(step);
            const space = async (name: string) =>
                `${String(await lengthOf(page, `var(${name})`))}px`;
            const medium = await page.evaluate(() =>
                getComputedStyle(document.documentElement)
                    .getPropertyValue('--dk-weight-medium')
                    .trim()
            );
            const small = await space('--dk-space-1');
            const pairs = await drawnPairs(page);
            expect(pairs[0]).toMatchObject({ rule: '0px', margin: '0px', padding: '0px' });
            for (const later of pairs.slice(1))
                expect(later).toMatchObject({
                    rule: '1px',
                    ruleStyle: 'solid',
                    ruleInLine: true,
                    margin: await space('--dk-space-4'),
                    padding: await space('--dk-space-4'),
                });
            for (const drawn of pairs) {
                expect(drawn.weight).toBe(medium);
                for (const margins of drawn.descriptions) expect(margins).toBe(`${small} 0px 0px`);
            }
            // A description starts on the term's edge, its start in either direction.
            const list = await box(terms);
            const description = await box(page.locator('#terms dd').first());
            if (dir === 'ltr') expect(Math.round(description.x)).toBe(Math.round(list.x));
            else
                expect(Math.round(description.x + description.width)).toBe(
                    Math.round(list.x + list.width)
                );
            const maxWidth = (await style(terms, 'max-width'))['max-width'];
            if (measured)
                expect(maxWidth).toBe(`${String(await lengthOf(page, 'var(--dk-measure)'))}px`);
            else expect(maxWidth).toBe('none');
        });

for (const [kind, hide] of [
    ['hidden', ' hidden'],
    ['visually hidden', ' class="dk-visually-hidden"'],
] as const)
    for (const [place, at, count] of [
        ['between two others', 1, 1],
        ['first', 0, 1],
        ['two together between two others', 1, 2],
        ['two together first', 0, 2],
    ] as const)
        test(`rules the pairs as if ${count === 1 ? 'a pair' : 'pairs'} ${kind} ${place} were not there`, async ({
            page,
        }) => {
            const pairs = [
                pair('Players', 'Three to six'),
                pair('Rounds', 'Ten'),
                pair('Scoring', 'Twenty for a bid made'),
            ];
            const out = pair('Dealer', 'The player left of the last').replace(
                '<div>',
                `<div${hide}>`
            );
            const drawnWith = async (list: string[]) => {
                await writePage(page, {
                    title: 'Terms',
                    body: `<main class="dk-page"><p>Before.</p><dl class="dk-terms" id="terms">${list.join('')}</dl></main>`,
                });
                return page.locator('#terms > div').evaluateAll((all) =>
                    all
                        .filter((element) => !element.matches('[hidden], .dk-visually-hidden'))
                        .map((element) => {
                            const { borderTopWidth, marginTop, paddingTop } =
                                getComputedStyle(element);
                            return [borderTopWidth, marginTop, paddingTop].join(' ');
                        })
                );
            };
            const without = await drawnWith(pairs);
            expect(without[0]).toBe('0px 0px 0px');
            expect(without[1]).not.toBe('0px 0px 0px');
            expect(
                await drawnWith(pairs.toSpliced(at, 0, ...Array<string>(count).fill(out)))
            ).toEqual(without);
        });

test("reads each term before its descriptions, a term's link included", async ({ page }) => {
    await draw(
        page,
        '<dl class="dk-terms" id="terms">' +
            pair('<a href="#rules">Scoring</a>', 'Twenty for a bid made', 'Ten off a trick over') +
            pair('Rounds', 'Ten') +
            '</dl>'
    );
    // Each term, the link in it included, and then its descriptions, in the markup's order.
    expect(await page.locator('#terms').ariaSnapshot()).toBe(
        [
            '- term:',
            '  - link "Scoring":',
            '    - /url: "#rules"',
            '- definition: Twenty for a bid made',
            '- definition: Ten off a trick over',
            '- term: Rounds',
            '- definition: Ten',
        ].join('\n')
    );
});

test('keeps a long term and its descriptions inside the column at twice the text size and under wider spacing', async ({
    page,
    browserName,
}) => {
    const long = `<dl class="dk-terms" id="terms">${pair('Points for every trick taken past the bid', 'Ten off each')}</dl>`;
    for (const css of ['', SPACED]) {
        await draw(page, long, { width: 320, css });
        if (!css) await doubled(page, browserName);
        expect(await cutOff(page, '#terms dt, #terms dd'), css).toEqual([]);
        expect(await sideways(page), css).toBe(0);
    }
});
