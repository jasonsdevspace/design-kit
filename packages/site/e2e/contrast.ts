import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { expect, type Page } from '@playwright/test';

import {
    colorOf,
    contrast,
    declaredIn,
    PAIRS,
    type Theme,
    THEMES,
} from '../../design-kit/examples/palette.js';
import { rolesIn } from '../src/tokens.js';

/*
 * The tokens of the version the site pins, and the check of a contrast grid drawn from a set of
 * tokens, which the tokens page and the own palette page each show.
 */

/** The sheets of the version the site pins, joined as the site's build joins them. */
const RELEASED_SHEETS = ['tokens.css', 'base.css', 'components.css']
    .map((name) =>
        readFileSync(createRequire(import.meta.url).resolve(`design-kit-release/${name}`), 'utf8')
    )
    .join('\n');

/** The tokens of the version the site pins, as the tokens page reads them. */
export const RELEASED = declaredIn(RELEASED_SHEETS);

/**
 * Checks a contrast grid against the tokens given, as a reader meets it: a native table with its
 * corner naming the grounds, each drawn color a column and each ground a row by its full name,
 * which may break after its prefix, what each color needs in the first row, and in each cell the
 * figure for that pairing rounded down, at or above what its color needs, or a dash a screen reader
 * hears as no pairing. The colors and the grounds run from the least to spare to the most.
 */
export const expectGrid = async (
    page: Page,
    name: string,
    declared: ReadonlyMap<string, string>,
    theme: Theme
) => {
    const read = await page.getByRole('table', { name, exact: true }).evaluate((table) => {
        const text = (cell: Element | null | undefined) => cell?.textContent.trim() ?? '';
        const header = (cell: Element | null | undefined) => ({
            name: text(cell),
            scope: cell?.getAttribute('scope') ?? '',
            breaks: cell?.querySelector(':scope > code > wbr') !== null,
        });
        const [corner, ...columns] = [...table.querySelectorAll('thead th')];
        const [needs, ...rows] = [...table.querySelectorAll('tbody tr')];
        return {
            role: table.getAttribute('role'),
            corner: { name: text(corner), scope: corner?.getAttribute('scope') ?? '' },
            columns: columns.map(header),
            needs: {
                name: text(needs?.querySelector('th')),
                scope: needs?.querySelector('th')?.getAttribute('scope') ?? '',
                cells: [...(needs?.querySelectorAll('td') ?? [])].map(text),
            },
            rows: rows.map((row) => ({
                ...header(row.querySelector('th')),
                cells: [...row.querySelectorAll('td')].map((cell) => {
                    const dash = cell.querySelector('[aria-hidden="true"]');
                    return dash === null
                        ? { figure: text(cell) }
                        : {
                              dash: text(dash),
                              said: text(cell.querySelector('.dk-visually-hidden')),
                              rest: [...cell.childNodes].length,
                          };
                }),
            })),
        };
    });
    // The pairings the page measures, picked by the page's own rule for a color role.
    const roles = new Set(rolesIn(declared).map(({ role }) => role));
    const pairs = PAIRS.filter(([front, back]) => roles.has(front) && roles.has(back));
    const figureOf = (front: string, back: string, each: Theme) =>
        Math.floor(contrast(colorOf(declared, front, each), colorOf(declared, back, each)) * 100) /
        100;
    const margin = (front: string, back: string, needs: number) =>
        Math.min(...THEMES.map((each) => figureOf(front, back, each))) / needs;
    const fronts = new Set(pairs.map(([front]) => front));
    const backs = new Set(pairs.map(([, back]) => back));
    const at = name;
    expect(read.role, at).toBeNull();
    expect(read.corner, at).toEqual({ name: 'Ground', scope: 'col' });
    expect(
        read.columns.map((column) => column.name),
        at
    ).toEqual(expect.arrayContaining([...fronts].map((front) => `--dk-${front}`)));
    expect(read.columns.length, at).toBe(fronts.size);
    expect(
        read.columns.filter(({ scope, breaks }) => scope !== 'col' || !breaks),
        at
    ).toEqual([]);
    expect({ name: read.needs.name, scope: read.needs.scope }, at).toEqual({
        name: 'Needs',
        scope: 'row',
    });
    expect(read.rows.length, at).toBe(backs.size);
    expect(
        read.rows.filter(
            ({ name: ground, scope, breaks }) =>
                scope !== 'row' || !breaks || !backs.has(ground.replace(/^--dk-/, ''))
        ),
        at
    ).toEqual([]);
    const columns = read.columns.map((column) => column.name.replace(/^--dk-/, ''));
    const wrong = read.rows.flatMap((row) => {
        const back = row.name.replace(/^--dk-/, '');
        return row.cells.flatMap((cell, index) => {
            const front = columns[index] ?? '';
            const pair = pairs.find(([one, other]) => one === front && other === back);
            const where = `--dk-${front} on ${row.name}`;
            if (!pair) {
                return 'figure' in cell ||
                    cell.dash !== '–' ||
                    cell.said !== 'Not a pairing' ||
                    cell.rest !== 2
                    ? [`${where}: ${JSON.stringify(cell)}, not a dash`]
                    : [];
            }
            const shown = figureOf(front, back, theme);
            if (!('figure' in cell) || cell.figure !== shown.toFixed(2)) {
                return [`${where}: ${JSON.stringify(cell)}, not ${shown.toFixed(2)}`];
            }
            const needs = read.needs.cells[index] ?? '';
            return needs === pair[2].toFixed(2) && shown >= pair[2]
                ? []
                : [`${where}: ${cell.figure} against ${needs}`];
        });
    });
    expect(wrong, at).toEqual([]);
    // Every pairing is in the grid once, so none is left out.
    expect(
        read.rows.flatMap((row) => row.cells).filter((cell) => 'figure' in cell).length,
        at
    ).toBe(pairs.length);
    // Each color's tightest pairing, and each ground's, in the order the grid gives them.
    const tightest = (of: (pair: (typeof pairs)[number]) => boolean) =>
        Math.min(...pairs.filter(of).map(([front, back, needs]) => margin(front, back, needs)));
    const across = columns.map((front) => tightest(([one]) => one === front));
    const down = read.rows.map((row) => tightest(([, back]) => `--dk-${back}` === row.name));
    expect(across, at).toEqual([...across].sort((a, b) => a - b));
    expect(down, at).toEqual([...down].sort((a, b) => a - b));
};
