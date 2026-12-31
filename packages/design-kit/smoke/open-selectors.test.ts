// @vitest-environment jsdom
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { openSelectors } from '../scripts/sheets.mjs';
import { plainChains } from './chains.js';

/*
 * The build opens every selector of two sheets, and the tests of those sheets hold the ones they
 * have today. These hold the opening itself, over selectors made from the forms a sheet may come to
 * use: matched against small trees made beside them, the opened form has to find the same elements,
 * and it has to stand for the same chains at the same weight. Each run is the same, from one seed,
 * and a failure is shrunk to the shortest selector that shows it.
 */

const RUNS = { numRuns: 1000, seed: 1463 } as const;

/** What one part of a chain may ask besides a type, commas and brackets inside quotes among them. */
const ASKS = [
    '.a',
    '.b',
    '.c',
    '[hidden]',
    ':not(.a)',
    ':not(.a, .b *)',
    ':has(> .b)',
    ':first-child',
    ':nth-child(1 of :not(.a))',
    '[title="a, b > c"]',
    '[title="a) b"]',
    ':-dk-unknown',
    ':not(:-dk-unknown)',
];

/** One selector, a chain of up to 3 parts, with lists nested inside its parts. */
const { chain } = fc.letrec<{ part: string; chain: string }>((tie) => ({
    part: fc.oneof(
        { maxDepth: 2 },
        {
            weight: 5,
            arbitrary: fc
                .tuple(
                    fc.constantFrom('', 'p', '*'),
                    fc.array(fc.constantFrom(...ASKS), { minLength: 1, maxLength: 2 })
                )
                .map(([type, asks]) => type + asks.join('')),
        },
        { weight: 1, arbitrary: fc.constant('*') },
        {
            weight: 3,
            arbitrary: fc
                .tuple(
                    fc.constantFrom(':is', ':where'),
                    fc.array(tie('chain'), { minLength: 1, maxLength: 3 }),
                    fc.constantFrom('', '.a', ':not(.b)')
                )
                .map(([name, list, rest]) => `${name}(${list.join(', ')})${rest}`),
        }
    ),
    chain: fc
        .tuple(
            tie('part'),
            fc.array(fc.tuple(fc.constantFrom(' ', ' > ', ' + ', ' ~ '), tie('part')), {
                maxLength: 2,
            })
        )
        .map(([part, more]) => part + more.flat().join('')),
}));

/** A rule's selectors as a sheet's source writes them, each one `:where()` and what may follow it. */
const selectors = fc
    .array(
        fc
            .tuple(
                fc.array(chain, { minLength: 1, maxLength: 3 }),
                fc.constantFrom('', ':first-child')
            )
            .map(([list, rest]) => `:where(${list.join(', ')})${rest}`),
        { minLength: 1, maxLength: 2 }
    )
    .map((list) => list.join(', '));

interface Tree {
    readonly type: string;
    readonly classes: readonly string[];
    readonly hidden: boolean;
    readonly title: string;
    readonly inside: readonly Tree[];
}

const { tree } = fc.letrec<{ tree: Tree }>((tie) => ({
    tree: fc.record({
        type: fc.constantFrom('p', 'i'),
        classes: fc.subarray(['a', 'b', 'c']),
        hidden: fc.boolean(),
        title: fc.constantFrom('', 'a, b > c', 'a) b'),
        inside: fc.oneof(
            { maxDepth: 3 },
            fc.constant([]),
            fc.array(tie('tree'), { minLength: 1, maxLength: 3 })
        ),
    }),
}));

const drawn = ({ type, classes, hidden, title, inside }: Tree): HTMLElement => {
    const element = document.createElement(type);
    element.className = classes.join(' ');
    element.hidden = hidden;
    if (title !== '') element.title = title;
    element.append(...inside.map(drawn));
    return element;
};

describe('a selector the build opens', () => {
    it('finds the elements it found', async () => {
        let found = 0;
        await fc.assert(
            fc.property(
                selectors,
                fc.array(tree, { minLength: 1, maxLength: 4 }),
                (list, trees) => {
                    const root = document.createElement('div');
                    root.append(...trees.map(drawn));
                    const before = [...root.querySelectorAll(list)];
                    if (before.length > 0) found += 1;
                    const after = [...root.querySelectorAll(openSelectors(list))];
                    // By identity, since two elements can be alike.
                    expect(after.length).toBe(before.length);
                    expect(after.every((element, at) => element === before[at])).toBe(true);
                }
            ),
            RUNS
        );
        // Runs that find nothing on either side would pass however a selector was opened.
        expect(found).toBeGreaterThan(RUNS.numRuns / 4);
    });

    it('keeps its chains and its weight', async () => {
        await fc.assert(
            fc.property(selectors, (list) => {
                expect(plainChains(openSelectors(list))).toEqual(plainChains(list));
            }),
            RUNS
        );
    });
});
