/**
 * Writes the three sheets into the build compact: without their comments, indentation and blank
 * lines, which stay in the source for its readers. A page that links a sheet, or loads its text into
 * a shadow root, downloads every byte it ships, and no browser reads a comment or an indent.
 *
 * In `base.css` and `components.css` it also opens each selector. A browser passes over a rule by the
 * last part of its selector and by the classes around an element, and it can read neither through a
 * list or a chain inside one `:where()`, the form record 2 asks of the source. So
 * `:where(.a, .b > .c)` ships as `:where(.a), :where(.b) > :where(.c)`, where each part still weighs
 * nothing and matches what it did. In the same two it takes out each space a selector or a value
 * reads the same without, beside a comma or a combinator and just inside parentheses. `tokens.css`
 * keeps its selectors and its spaces, since apps read it as text and it has almost nothing to gain.
 * Record 58 holds the figures and what takes the opened selectors out again.
 *
 * Vite's own PostCSS reads each sheet, with the list of pieces out of sight already in place of its
 * name, as `source-sheets.mjs` puts it. No value or order changes, and no rule's weight, where a
 * minifier rewrites rules and can drop a fallback. Three things stay for code that reads a sheet as
 * text and for a person who opens one: each block's last semicolon, the space after a declaration's
 * colon, and a line for each rule. Vite would also rewrite a `url()` and inline an `@import` as it
 * reads a sheet, and the sheets hold neither, as `smoke/sheets.test.ts` shows by holding each
 * shipped sheet to its source. Run as a script, it writes into the folder it is given.
 */
import { readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { preprocessCSS, resolveConfig } from 'vite';

import { isRunDirectly } from '../../../scripts/repository.mjs';
import { SHEETS, sourceSheet } from './source-sheets.mjs';

const sources = join(import.meta.dirname, '../src');

/**
 * Text written over several lines, on one.
 *
 * @param {string} text
 */
const joined = (text) => text.replace(/\s*\n\s*/g, ' ');

const ESCAPE_OR_STRING = String.raw`\\.|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'`;

/**
 * A function that takes the white space out of a text from around each mark given and from just
 * inside each parenthesis, but for any in an escape or a string. A mark is one that means the same
 * with no space beside it.
 *
 * @param {string} [marks]
 */
const without = (marks = '') => {
    const spaced = new RegExp(
        String.raw`(${ESCAPE_OR_STRING})|\s*([${marks}])\s*|(\()\s+|\s+(?=\))`,
        'gs'
    );
    return (/** @type {string} */ text) => text.replace(spaced, '$1$2$3');
};

/** A selector with no space just inside its parentheses, and every other left. */
const closedUp = without();

/**
 * A selector with no space beside a comma or a combinator. The one between an element and what is
 * inside it is a combinator itself, so it stays.
 */
const tightSelector = without(',>+~');

/**
 * A value with no space beside a comma. Those around a plus or a minus stay, since a browser drops
 * a declaration whose sum has none there.
 */
const tightValue = without(',');

/** An escape, a quoted string, a comma or a combinator with the space round it, or one character. */
const TOKEN = new RegExp(String.raw`${ESCAPE_OR_STRING}|\s*[,>+~]\s*|\s+|.`, 'gs');

/**
 * A selector's tokens, each with how many brackets it stands inside. A bracket counts itself as
 * outside, so the one that closes a bracket opened before the text stands at -1.
 *
 * @param {string} text
 */
const tokensOf = function* (text) {
    let depth = 0;
    for (const [token] of text.matchAll(TOKEN)) {
        if (token === ')' || token === ']') depth -= 1;
        yield { token, depth };
        if (token === '(' || token === '[') depth += 1;
    }
};

const COMMA = [','];
const COMBINATORS = [' ', '>', '+', '~'];

/**
 * A selector's parts, cut at each comma or combinator given that stands outside brackets and
 * strings, and what each cut was made at.
 *
 * @param {string} text
 * @param {readonly string[]} cuts
 */
const partsOf = (text, cuts) => {
    const parts = [''];
    /** @type {string[]} */
    const joins = [];
    for (const { token, depth } of tokensOf(text)) {
        const join = token.trim() || ' ';
        if (depth === 0 && cuts.includes(join)) {
            joins.push(join);
            parts.push('');
        } else parts.push(`${parts.pop() ?? ''}${token}`);
    }
    return { parts, joins };
};

/**
 * What stands inside the `:where()` or `:is()` a part opens with, and what follows it, or nothing
 * where it opens with neither.
 *
 * @param {string} part
 */
const listOf = (part) => {
    const [name] = /^:(?:where|is)\(/.exec(part) ?? [];
    if (name === undefined) return undefined;
    const text = part.slice(name.length);
    let inside = '';
    for (const { token, depth } of tokensOf(text)) {
        if (depth < 0) break;
        inside += token;
    }
    return { inside, rest: text.slice(inside.length + 1) };
};

/**
 * Whether a list holds one selector alone and that selector is a chain.
 *
 * @param {string} inside
 */
const isChain = (inside) =>
    partsOf(inside, COMMA).joins.length === 0 && partsOf(inside, COMBINATORS).joins.length > 0;

/**
 * One part of a chain, in a `:where()` of its own, so it weighs nothing and one a browser does not
 * know still matches nothing. A `*` weighs nothing as it is.
 *
 * @param {string} part
 * @param {boolean} first Whether the part opens its chain.
 * @returns {string}
 */
const weightless = (part, first) => {
    if (part === '*') return part;
    const list = listOf(part);
    if (list?.rest === '') return `:where(${list.inside})`;
    // A chain in an `:is()` is the chain itself, with what follows the `:is()` on its last part, but
    // only where nothing stands before it, which each part of the chain could reach past.
    if (first && list && isChain(list.inside)) return opened(`${list.inside}${list.rest}`);
    return `:where(${part})`;
};

/**
 * One selector from inside a `:where()`, with each part of its chain in a `:where()` of its own.
 *
 * @param {string} selector
 * @returns {string}
 */
const opened = (selector) => {
    const { parts, joins } = partsOf(selector.trim(), COMBINATORS);
    return parts.map((part, at) => `${joins[at - 1] ?? ''}${weightless(part, at === 0)}`).join('');
};

/**
 * A rule's selectors, with each list inside one `:where()` split into selectors of its own and each
 * chain opened, and with what follows the `:where()`, a focus pseudo-class or a pseudo-element, on
 * the end of each.
 *
 * @param {string} selectors
 */
export const openSelectors = (selectors) =>
    partsOf(selectors, COMMA)
        .parts.flatMap((selector) => {
            const list = selector.startsWith(':where(') ? listOf(selector) : undefined;
            if (!list || partsOf(list.rest, COMBINATORS).joins.length > 0) return [selector];
            return partsOf(list.inside, COMMA).parts.map((one) => `${opened(one)}${list.rest}`);
        })
        .join(',');

/**
 * Stops the build on a rule inside another rule or an `&`, whose parent selector a browser reads as
 * one `:is()`, so opening either rule's chain would change what both match.
 *
 * @param {import('postcss').Rule} rule
 */
const refuseNested = (rule) => {
    /** @type {import('postcss').Node | undefined} */
    let around = rule.parent;
    while (around && around.type !== 'rule') around = around.parent;
    const names = [...tokensOf(rule.selector)].some(({ token }) => token === '&');
    if (around || names)
        throw rule.error(
            'The sheets are shipped with their selectors opened, so write this rule out in full, ' +
                'with no nesting and no &.'
        );
};

/**
 * Whether a rule is a step of an animation, named for a moment and not for an element.
 *
 * @param {import('postcss').Rule} rule
 */
const isStep = ({ parent }) =>
    parent?.type === 'atrule' &&
    /** @type {import('postcss').AtRule} */ (parent).name.endsWith('keyframes');

/**
 * Takes the comments out of a sheet and sets the space between its parts. Unless it holds the
 * tokens, it also opens its selectors and takes out the spaces they and its values read the
 * same without.
 *
 * @param {import('postcss').Root} root
 */
export const compact = (root) => {
    const opens = basename(root.source?.input.file ?? '') !== 'tokens.css';
    const [inSelector, inValue] = opens ? [tightSelector, tightValue] : [closedUp, joined];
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
            else node.value = inValue(joined(node.value));
        }
        if (node.type === 'rule') {
            refuseNested(node);
            // Prettier breaks a long list inside parentheses, which leaves a space at either end.
            node.selector = inSelector(joined(node.selector));
            if (opens && !isStep(node)) node.selector = openSelectors(node.selector);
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
        const { code } = await preprocessCSS(sourceSheet(name), path, config);
        writeFileSync(join(into, name), code);
    }
};

if (isRunDirectly(import.meta.url)) {
    const [into] = process.argv.slice(2);
    if (into === undefined) throw new Error('Name the folder the sheets are written into.');
    await writeSheets(into);
}
