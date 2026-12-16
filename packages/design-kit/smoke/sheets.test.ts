import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { SHEETS, writeSheets } from '../scripts/sheets.mjs';

/** Where a comment stood, a private character no sheet holds. */
const MARK = '\uE000';

/**
 * A sheet with its comments taken out, the lines they took, and the blank lines they leave: two in a
 * row, one that opens the sheet, and one just inside a block's braces. Prettier writes none of those
 * in a sheet, as the test below holds, so no blank line of the source's own is taken.
 */
const withoutComments = (sheet: string): string =>
    sheet
        .replace(/\/\*[\s\S]*?\*\//g, MARK)
        .split('\n')
        .filter((line) => !line.includes(MARK) || line.replaceAll(MARK, '').trim() !== '')
        .map((line) => line.replace(/[ \t]*\uE000/g, ''))
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/^\n+/, '')
        .replace(/\{\n\n/g, '{\n')
        .replace(/\n\n(?=[ \t]*\})/g, '\n');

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

    it.each(SHEETS)('ships %s as its source with only its comments taken out', (name) => {
        expect(shipped(name)).toBe(withoutComments(source(name)));
    });

    it.each(SHEETS)('ships %s with no comment in it', (name) => {
        expect(shipped(name)).not.toContain('/*');
    });

    it.each(SHEETS)('writes no blank line in %s that a comment could leave', (name) => {
        expect(source(name)).not.toMatch(/\n\n\n|^\n|\{\n\n|\n\n[ \t]*\}/);
    });
});
