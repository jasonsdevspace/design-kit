/**
 * Writes the three sheets into the build compact: without their comments, indentation and blank
 * lines, which stay in the source for its readers. A page that links a sheet, or loads its text into
 * a shadow root, downloads every byte it ships, and no browser reads a comment or an indent.
 *
 * Vite's own PostCSS reads each sheet, and only the space between its parts is set here, so no
 * selector, value or order changes, where a minifier rewrites rules and can drop a fallback. Three
 * things stay for code that reads a sheet as text and for a person who opens one: each block's last
 * semicolon, the space after a declaration's colon, and a line for each rule. Vite would also
 * rewrite a `url()` and inline an `@import` as it reads a sheet, and the sheets hold neither, as
 * `smoke/sheets.test.ts` shows by holding each shipped sheet to its source. Run as a script, it
 * writes into the folder it is given.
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
 * Text written over several lines, on one.
 *
 * @param {string} text
 */
const joined = (text) => text.replace(/\s*\n\s*/g, ' ');

/**
 * Takes the comments out of a sheet and sets the space between its parts.
 *
 * @param {import('postcss').Root} root
 */
const compact = (root) => {
    root.walkComments((comment) => {
        comment.remove();
    });
    root.walk((node) => {
        const opensSheet = node.parent === root && !node.prev();
        node.raws.before = node.type === 'decl' || opensSheet ? '' : '\n';
        if (node.type === 'decl') {
            node.raws.between = ': ';
            // An empty value is one space, which a custom property needs to count as set.
            if (node.value.trim() === '') node.raws.between = ':';
            else node.value = joined(node.value);
        }
        if (node.type === 'rule') {
            // Prettier breaks a long list inside parentheses, which leaves a space at either end.
            node.selector = joined(node.selector).replace(/\( /g, '(').replace(/ \)/g, ')');
        }
        if (node.type === 'atrule') {
            node.raws.afterName = ' ';
            node.params = joined(node.params);
        }
        if ((node.type === 'rule' || node.type === 'atrule') && node.nodes) {
            node.raws.between = '';
            node.raws.semicolon = true;
            node.raws.after = node.nodes.some(({ type }) => type !== 'decl') ? '\n' : '';
        }
    });
    root.raws.after = '\n';
};

/**
 * Writes each sheet into the folder given, compact.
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
                            postcssPlugin: 'design-kit-compact',
                            Once: compact,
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
