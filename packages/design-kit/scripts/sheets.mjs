/**
 * Writes the three sheets into the build without their comments, which stay in the source for its
 * readers. A page that links a sheet, or loads its text into a shadow root, downloads every byte it
 * ships, and no browser reads a comment.
 *
 * Vite's own PostCSS reads each sheet and takes out its comment nodes, and prints the rest as the
 * source writes it, with nothing minified or moved. Vite would also rewrite a `url()` and inline an
 * `@import` as it reads a sheet, and the sheets hold neither, as `smoke/sheets.test.ts` shows by
 * holding each shipped sheet to its source. Run as a script, it writes into the folder it is given.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { preprocessCSS, resolveConfig } from 'vite';

import { isRunDirectly } from '../../../scripts/repository.mjs';

/** The sheets in the order a page loads them. */
export const SHEETS = ['tokens.css', 'base.css', 'components.css'];

const sources = fileURLToPath(new URL('../src', import.meta.url));

/**
 * Writes each sheet into the folder given without its comments.
 *
 * @param {string} into
 */
export const writeSheets = async (into) => {
    // A sheet added to the source and not named here would ship nowhere, so the build stops.
    const held = readdirSync(sources).filter((name) => name.endsWith('.css'));
    const missing = held.filter((name) => !SHEETS.includes(name));
    if (missing.length > 0) throw new Error(`Name ${missing.join(', ')} in SHEETS to ship it.`);
    const config = await resolveConfig(
        {
            configFile: false,
            logLevel: 'silent',
            root: sources,
            css: {
                postcss: {
                    plugins: [
                        {
                            postcssPlugin: 'design-kit-without-comments',
                            Once(root) {
                                root.walkComments((comment) => {
                                    // A comment on lines of its own hands the space before it to
                                    // what follows, so the blank line that set it apart stays and
                                    // the lines it took go, and one that opens the sheet hands on
                                    // its empty space, so the sheet opens on its first rule. One
                                    // after code on its line goes with the space before it.
                                    const before = comment.raws.before ?? '';
                                    const next = comment.next();
                                    const opensSheet = comment.parent === root && !comment.prev();
                                    if (next && (before.includes('\n') || opensSheet)) {
                                        next.raws.before = before;
                                    }
                                    comment.remove();
                                });
                            },
                        },
                    ],
                },
            },
        },
        'build'
    );
    for (const name of SHEETS) {
        const path = join(sources, name);
        const { code } = await preprocessCSS(readFileSync(path, 'utf8'), path, config);
        writeFileSync(join(into, name), code);
    }
};

if (isRunDirectly(import.meta.url)) {
    const [into] = process.argv.slice(2);
    if (into === undefined) throw new Error('Name the folder the sheets are written into.');
    await writeSheets(into);
}
