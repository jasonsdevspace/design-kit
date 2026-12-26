import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Rule } from 'postcss';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { declaredIn, withoutComments } from '../examples/palette.js';
import { compact, writeSheets } from '../scripts/sheets.mjs';
import { filled, NAME, SHEETS } from '../scripts/source-sheets.mjs';
import { OUT_OF_SIGHT } from '../src/out-of-sight.js';
import { lightningcssFloor } from '../src/vite.js';
import { countsUnnamed, holdsClosed, parse, plainChains, transform } from './chains.js';

/** A sheet as Lightning CSS minifies it, for the browser floor or for no browser in particular. */
const minified = (sheet: string, floor: boolean): string =>
    new TextDecoder().decode(
        transform({
            filename: 'sheet.css',
            code: new TextEncoder().encode(sheet),
            minify: true,
            ...(floor ? { targets: lightningcssFloor() } : {}),
        }).code
    );

/** A sheet's text with no comment, no white space and no semicolon that only ends a block. */
const textOf = (sheet: string): string =>
    withoutComments(sheet)
        .replace(/\s+/g, '')
        .replace(/;(?=\})/g, '');

/**
 * A minified sheet with no space after a comma outside a string. Lightning CSS keeps one as written
 * in a value that reads a property, so its own output shows a space the build may take.
 */
const withoutCommaSpace = (sheet: string): string =>
    sheet.replace(/("(?:\\.|[^"\\])*")|, /g, (_, quoted?: string) => quoted ?? ',');

/** Every token the sheets declare and its value, each run of white space in it read as one space. */
const tokensIn = (sheets: string): readonly (readonly [string, string])[] =>
    [...declaredIn(sheets)].map(([name, value]) => [name, value.replace(/\s+/g, ' ')]);

/**
 * A source sheet with the list of pieces out of sight put in place of its name here, and never by
 * the build's own reader, so a mistake in that one is not made on both sides.
 */
const source = (name: string): string =>
    readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8').replaceAll(NAME, OUT_OF_SIGHT);

/** The sheets whose selectors the build opens. The tokens keep theirs as the source writes them. */
const OPENED = ['base.css', 'components.css'];

/** A sheet's style rules in order, without the steps of an animation, which name no element. */
const rulesOf = (root: ReturnType<typeof parse>): Rule[] => {
    const rules: Rule[] = [];
    root.walkRules((rule) => {
        const { parent } = rule;
        const step = parent?.type === 'atrule' && 'name' in parent && parent.name === 'keyframes';
        if (!step) rules.push(rule);
    });
    return rules;
};

const selectorsOf = (sheet: string): string[] =>
    rulesOf(parse(withoutComments(sheet))).map(({ selector }) => selector);

/**
 * A shipped sheet with the selectors of its source put back, each by its place in the sheet, so all
 * the build leaves alone can be held to the source character by character. `plainChains` holds the
 * selectors themselves. The tokens ship theirs as the source writes them, so none is put back.
 */
const withSelectorsOf = (name: string, shipped: string, from: string): string => {
    if (!OPENED.includes(name)) return shipped;
    const root = parse(shipped);
    const rules = rulesOf(root);
    const selectors = selectorsOf(from);
    if (rules.length !== selectors.length)
        throw new Error(
            `${name} ships ${String(rules.length)} rules, and its source has ${String(selectors.length)}`
        );
    rules.forEach((rule, at) => {
        rule.selector = selectors[at] ?? '';
    });
    return root.toString();
};

describe('the sheets the package ships', () => {
    let into = '';
    beforeAll(async () => {
        into = mkdtempSync(join(tmpdir(), 'design-kit-sheets-'));
        await writeSheets(into);
    });
    afterAll(() => {
        rmSync(into, { recursive: true, force: true });
    });

    const shipped = (name: string): string => readFileSync(join(into, name), 'utf8');
    const spliced = (name: string): string => withSelectorsOf(name, shipped(name), source(name));

    it('writes every sheet the source holds', () => {
        const sheets = readdirSync(new URL('../src', import.meta.url)).filter((name) =>
            name.endsWith('.css')
        );
        expect([...SHEETS].sort()).toEqual(sheets.sort());
    });

    it.each(SHEETS)(
        'ships %s with every character of its source but its comments, its space and the selectors it opens',
        (name) => {
            expect(textOf(spliced(name))).toBe(textOf(source(name)));
        }
    );

    // The comparison above reads no white space, so this one finds a space that carries meaning, as
    // between two selectors or round a sign in a calculation.
    it.each(SHEETS.flatMap((name) => [true, false].map((floor) => ({ name, floor }))))(
        'gives the same rules from $name as from its source, its selectors put back, with the browser floor $floor',
        ({ name, floor }) => {
            expect(withoutCommaSpace(minified(spliced(name), floor))).toBe(
                withoutCommaSpace(minified(source(name), floor))
            );
        }
    );

    // The two tests above read the shipped sheet with its source's selectors, so this one reads its
    // own, as a page gets them with no build and from a site's build with a floor and without one.
    it.each(
        OPENED.flatMap((name) => [
            { name, how: 'as it ships', read: (sheet: string) => sheet },
            { name, how: 'minified', read: (sheet: string) => minified(sheet, false) },
            { name, how: 'minified for the floor', read: (sheet: string) => minified(sheet, true) },
        ])
    )(
        'gives each rule of $name the chains and the weight its source gives it, $how',
        ({ name, read }) => {
            const sources = selectorsOf(read(source(name)));
            const ships = selectorsOf(read(shipped(name)));
            expect(sources.length).toBeGreaterThan(0);
            expect(ships).toHaveLength(sources.length);
            expect(ships.map(plainChains)).toEqual(sources.map(plainChains));
        }
    );

    // The tests above pass on a sheet the build left as its source writes it.
    it.each(OPENED)('ships %s with no list or chain left whole in one :where()', (name) => {
        expect(selectorsOf(source(name)).filter(holdsClosed)).not.toEqual([]);
        expect(selectorsOf(shipped(name)).filter(holdsClosed)).toEqual([]);
    });

    // After a change a browser tries every element of the page against such a part, and WebKit
    // counts each one's neighbors before it checks the parent. The build can take a name out of the
    // last part that the source keeps in it, so this reads the sheets as they ship.
    it.each(SHEETS)(
        'ships %s with a class or an element named in each last part that counts neighbors or looks ahead to one',
        (name) => {
            const unnamed = rulesOf(parse(shipped(name)))
                .flatMap(({ selectors }) => selectors)
                .filter(countsUnnamed);
            expect(unnamed).toEqual([]);
        }
    );

    it.each([
        [':where(.a) > :where(:nth-last-child(1 of :not(.b)))', true],
        [':where(.a) > :where(:not(:nth-child(1 of :not(.b)), .c))', true],
        [':where(.a) > :where(*:has(~ .b))', true],
        [':where(.a) > :where(*:has(+ .b))', true],
        [':where(.a) > :where(:is(p, *):nth-child(2))', true],
        [':where(.a) > :where(:where(.a > *):nth-last-child(1 of :not(.b)))', false],
        [':where(.a) > :where(:where(.a > *):has(~ .b))', false],
        [':where(.a) :where(:is(th, td):nth-child(1 of :not(.b)))', false],
        [':where(.a) > :where(:nth-child(1 of :not(.b))) > :where(.c)', false],
        [':where(.a) > :where(*:has(> .b))', false],
    ])('reads whether the last part of %s counts with nothing named: %s', (selector, unnamed) => {
        expect(countsUnnamed(selector)).toBe(unnamed);
    });

    // So do they on one it left with the spaces a selector or a value reads the same without.
    it.each(OPENED)(
        'ships %s with no space beside a comma, a combinator or a parenthesis',
        (name) => {
            const root = parse(shipped(name));
            const spaced: string[] = [];
            root.walkRules(({ selector }) => {
                if (/\s[,>+~)]|[,>+~(]\s/.test(selector)) spaced.push(selector);
            });
            root.walkDecls((declaration) => {
                if (/\s[,)]|[,(]\s/.test(declaration.value)) spaced.push(String(declaration));
            });
            expect(spaced).toEqual([]);
        }
    );

    // The sheets hold no string or escape a space could be lost from, so these stand for them.
    it.each([
        ['a string in a selector', `[title='a , b > ( c )'] .d {}`],
        ['an escaped parenthesis before a descendant', String.raw`.a\( .b {}`],
        ['a string in a value', `.a {content: 'a , ( b )' attr(title);}`],
        ['an address in quotes', `.a {background: url('a , b.png') 0 0;}`],
    ])('keeps every space of %s', (_, css) => {
        const root = parse(css, { from: 'base.css' });
        compact(root);
        expect(root.toString().replace(/\s*\{/, ' {').trim()).toBe(css);
    });

    // In this form Chromium works out the style of nearly every element twice.
    it.each(OPENED)('ships %s with no selection rule inside a :where(*)', (name) => {
        expect(shipped(name)).not.toContain(':where(*)::selection');
    });

    it.each([
        ['a rule inside a rule', '.a { .b { color: red } }'],
        ['a rule in a condition inside a rule', '.a { @media print { .b { color: red } } }'],
        ['an &', ':where(& > .b) { color: red }'],
    ])('stops on %s, which opening a chain would change', (_, css) => {
        expect(() => {
            compact(parse(css, { from: 'base.css' }));
        }).toThrow(/write this rule out in full/);
    });

    it('takes an & in a quoted value', () => {
        expect(() => {
            compact(parse(`:where([title='a & b']) { color: red }`));
        }).not.toThrow();
    });

    it('gives code that reads the sheets as text the same tokens and values as their source', () => {
        const sources = tokensIn(SHEETS.map(source).join('\n'));
        expect(sources.length).toBeGreaterThan(0);
        expect(tokensIn(SHEETS.map(shipped).join('\n'))).toEqual(sources);
    });

    it.each(SHEETS)('ships %s with no name left for the build to fill in', (name) => {
        expect(shipped(name)).not.toContain(':--');
    });

    it('fills in the list of pieces out of sight, and stops on another name with its sheet and line', () => {
        expect(filled('base.css', `:where(p:not(${NAME})) {}`)).toBe(
            `:where(p:not(${OUT_OF_SIGHT})) {}`
        );
        const { length } = source('components.css').split('\n');
        const misspelled = readFileSync(new URL('../src/components.css', import.meta.url), 'utf8');
        expect(() =>
            filled('components.css', `${misspelled}:where(p:not(:--out-of-site)) {}`)
        ).toThrow(`components.css:${String(length)} names :--out-of-site,`);
        expect(() => filled('tokens.css', `\n:where(p:not(${NAME}-in-print)) {}`)).toThrow(
            `tokens.css:2 names ${NAME}-in-print,`
        );
    });

    it.each(SHEETS)('ships %s with no comment in it', (name) => {
        expect(shipped(name)).not.toContain('/*');
    });

    it.each(SHEETS)(
        'ships %s with a line for each rule, none of them indented or blank',
        (name) => {
            const lines = shipped(name).trimEnd().split('\n');
            expect(lines.filter((line) => /^\s|^$|\{.*\{|\}[^}]*\{/.test(line))).toEqual([]);
        }
    );

    // A page's own test may look for a property and its colon as the source writes them.
    it.each(SHEETS)('ships %s with a space after the colon of each declaration', (name) => {
        expect(shipped(name).match(/[;{][\w-]+:(?! )/g) ?? []).toEqual([]);
    });
});
