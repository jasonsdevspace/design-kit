/**
 * The source sheets as the build reads them. A rule that passes over the pieces out of sight names
 * their list as `:--out-of-sight`, the spelling of a custom selector in the CSS Extensions draft.
 * No browser reads the name, so the list `src/out-of-sight.ts` holds is put in its place, as plain
 * text, before anything else reads a sheet. A test or a benchmark of the rules a page
 * gets reads a source sheet through here. A test of what the source itself writes reads the file.
 * Record 60 holds the choice.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { OUT_OF_SIGHT } from '../src/out-of-sight.ts';

const sources = join(import.meta.dirname, '../src');

/** The sheets in the order a page loads them. */
export const SHEETS = ['tokens.css', 'base.css', 'components.css'];

/** The name a source sheet writes for the list of pieces out of sight. */
export const NAME = ':--out-of-sight';

/**
 * A sheet's text with the list in place of each name. It stops on any other name that starts with
 * `:--`, such as a misspelled one, which a browser would drop with its selector and no error. The
 * list is one line, so each line of the sheet keeps its number.
 *
 * @param {string} sheet The sheet's file name, for the message.
 * @param {string} css
 */
export const filled = (sheet, css) =>
    css.replace(/:--[\w-]*/g, (name, /** @type {number} */ at) => {
        if (name === NAME) return OUT_OF_SIGHT;
        const line = css.slice(0, at).split('\n').length;
        throw new Error(
            `${sheet}:${String(line)} names ${name}, and the build fills in ${NAME} alone.`
        );
    });

/**
 * A source sheet with its lists filled in. It takes the name alone, since `SHEETS.map(sourceSheet)`
 * would hand a second parameter the index.
 *
 * @param {string} name
 */
export const sourceSheet = (name) => filled(name, readFileSync(join(sources, name), 'utf8'));
