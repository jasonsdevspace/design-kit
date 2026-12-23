import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { declaredIn, withoutComments } from '../examples/palette.js';
import { SHEETS, writeSheets } from '../scripts/sheets.mjs';
import { lightningcssFloor } from '../src/vite.js';

/** The part of Lightning CSS these tests call. */
interface LightningCss {
    readonly transform: (options: {
        readonly filename: string;
        readonly code: Uint8Array;
        readonly minify: boolean;
        readonly targets?: Readonly<Record<string, number>>;
    }) => { readonly code: Uint8Array };
}

/** Lightning CSS as Vite brings it, so it is the version a site's build runs. */
const { transform } = createRequire(import.meta.resolve('vite'))('lightningcss') as LightningCss;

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

/** Every token the sheets declare and its value, each run of white space in it read as one space. */
const tokensIn = (sheets: string): readonly (readonly [string, string])[] =>
    [...declaredIn(sheets)].map(([name, value]) => [name, value.replace(/\s+/g, ' ')]);

const source = (name: string): string =>
    readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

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

    it('writes every sheet the source holds', () => {
        const sheets = readdirSync(new URL('../src', import.meta.url)).filter((name) =>
            name.endsWith('.css')
        );
        expect([...SHEETS].sort()).toEqual(sheets.sort());
    });

    it.each(SHEETS)(
        'ships %s with every character of its source but its comments and space',
        (name) => {
            expect(textOf(shipped(name))).toBe(textOf(source(name)));
        }
    );

    // The comparison above reads no white space, so this one finds a space that carries meaning, as
    // between two selectors or round a sign in a calculation.
    it.each(SHEETS.flatMap((name) => [true, false].map((floor) => ({ name, floor }))))(
        'gives the same rules from $name as from its source, with the browser floor $floor',
        ({ name, floor }) => {
            expect(minified(shipped(name), floor)).toBe(minified(source(name), floor));
        }
    );

    it('gives code that reads the sheets as text the same tokens and values as their source', () => {
        const sources = tokensIn(SHEETS.map(source).join('\n'));
        expect(sources.length).toBeGreaterThan(0);
        expect(tokensIn(SHEETS.map(shipped).join('\n'))).toEqual(sources);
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

    // A page's own test may look for a declaration as its source writes it.
    it.each(SHEETS)('ships %s with a space after the colon of each declaration', (name) => {
        expect(shipped(name).match(/[;{][\w-]+:(?! )/g) ?? []).toEqual([]);
    });
});
