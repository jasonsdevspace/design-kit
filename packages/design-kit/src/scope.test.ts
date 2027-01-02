import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { CONTAINER_GROUNDS, OLDER_NAMES, withoutComments } from '../examples/palette.js';
import { NAME, sourceSheet } from '../scripts/source-sheets.mjs';
import { OUT_OF_SIGHT as HIDDEN } from './out-of-sight.js';

/*
 * The kit loads beside a demo's own styles, so what it styles is held to what it means to. Every
 * rule sits in one of the kit's layers, so a page's own rule outside a layer wins over the kit's,
 * and a page that names its layers sets where the kit's go among them. Inside its layers, a sheet
 * styles the kit's own classes, and otherwise only inside one :where() followed at most by a focus
 * pseudo-class. The base alone may follow its :where() with a pseudo-element instead, since a
 * pseudo-element inside a :where() matches nothing, and a rule meant for every element has to reach
 * it too. The components may follow theirs with a number field's own spin buttons, a dialog's
 * backdrop, a progress bar's track and fill or a slider's track, thumb and filled part, the parts
 * of a browser's own element a component has to draw or take away and only a pseudo-element
 * reaches, and a busy button may follow its own with ::after, where it draws the dots that show it
 * at work. That mark holds no words and is placed absolutely, which the tests below hold it to. A
 * choice that marks its words follows its own with ::before, where it draws a strut of no width
 * that holds its box beside the words' first line, and with ::after, where it places a mark a page
 * draws there and draws nothing of its own. So only those classes, the focus rules and those
 * pseudo-elements carry any weight, and none of it counts against a page's own rule outside a
 * layer.
 */

/** The kit's layers, in the order the tokens declare them. Each sheet fills the one it names. */
const LAYERS = ['dk.tokens', 'dk.base', 'dk.components'];
const layerOf = (sheet: string) => `dk.${sheet.replace(/\.css$/, '')}`;
const ORDER = `@layer ${LAYERS.join(', ')};`;

/**
 * What a sheet holds at its top level: each statement, and each block's header. A quoted string is
 * read as empty first, so a brace or a semicolon inside one is text, not structure.
 */
const topLevel = (css: string): string[] => {
    const found: string[] = [];
    let depth = 0;
    let text = '';
    for (const character of withoutComments(css).replace(/"[^"]*"|'[^']*'/g, "''")) {
        if (depth === 0 && (character === '{' || character === ';')) {
            found.push(`${text.replace(/\s+/g, ' ').trim()}${character === ';' ? ';' : ''}`);
            text = '';
        } else if (depth === 0) text += character;
        if (character === '{') depth += 1;
        if (character === '}') depth -= 1;
    }
    return found;
};

const folder = new URL('./', import.meta.url);
const sheets = readdirSync(folder).filter((name) => name.endsWith('.css'));

/**
 * Each rule's selector list, from a sheet with its comments, statements and at-rules left out, and
 * an animation's frames, whose from and to name points in time rather than anything on the page.
 */
const selectorsOf = (css: string): string[] =>
    [
        ...withoutComments(css)
            .replace(/@[\w-]+[^{};]*;/g, '')
            .replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
            .matchAll(/([^{}]+)\{/g),
    ]
        .map(([, selector = '']) => selector.replace(/\s+/g, ' ').trim())
        .filter((selector) => !selector.startsWith('@'));

/** A selector list's selectors, split at the commas outside any parentheses. */
const split = (list: string): string[] => {
    const parts = [''];
    let depth = 0;
    for (const character of list) {
        if (character === '(') depth += 1;
        if (character === ')') depth -= 1;
        if (character === ',' && depth === 0) parts.push('');
        else parts[parts.length - 1] += character;
    }
    return parts.map((part) => part.trim());
};

/** Where the parenthesis opened at the index given closes, or -1 when it never does. */
const closing = (text: string, open: number): number => {
    let depth = 0;
    for (let at = open; at < text.length; at += 1) {
        if (text[at] === '(') depth += 1;
        if (text[at] === ')') depth -= 1;
        if (depth === 0) return at;
    }
    return -1;
};

/**
 * The parts of a browser's own element a component may reach, a number field's spin buttons, a
 * dialog's backdrop and a progress bar's track and fill.
 */
const CONTROL_PARTS = [
    '::-webkit-inner-spin-button',
    '::-webkit-outer-spin-button',
    '::backdrop',
    '::-webkit-progress-bar',
    '::-webkit-progress-value',
    '::-moz-progress-bar',
];

/**
 * The parts of a browser's own element only one piece may reach, each with the piece it belongs
 * to, matched against the whole class at the start of its :where(), so a slider's thumb is reached
 * from `.dk-slider` and its states alone, never from `.dk-slider-words` or another piece.
 */
const PIECE_PARTS: readonly (readonly [RegExp, readonly string[]])[] = [
    [
        /^\.dk-slider(?=$|:)/,
        [
            '::-webkit-slider-runnable-track',
            '::-webkit-slider-thumb',
            '::-moz-range-track',
            '::-moz-range-progress',
            '::-moz-range-thumb',
        ],
    ],
];

/** A breadcrumb's item in sight, one hidden until focused among them while its link has focus. */
const ITEM_IN_SIGHT = `li:is(:not(${HIDDEN}), .dk-hidden-until-focus:focus-within)`;

/**
 * The pseudo-elements a component draws a mark of its state in, each with the one selector it is
 * drawn on, a busy button's dots of work, set lower on a current one, the focus ring of a quiet
 * Close that ends a row, the press area of a link that covers a card, and the slash between two
 * items of a breadcrumb, and the properties its rule in forced colors keeps.
 */
const DRAWN: Readonly<Record<string, readonly string[]>> = {
    ":where(.dk-button[data-busy]:is(:disabled, [aria-disabled='true']))::after": [
        'animation',
        'color',
        'forced-color-adjust',
    ],
    ':where(.dk-button-quiet.dk-button-end:focus-visible > [aria-hidden])::after': [
        'outline-color',
    ],
    ":where( .dk-button[data-busy][aria-current]:not( .dk-button-text, [aria-current='false'], [aria-current=''] ) )::after":
        [],
    ':where(.dk-covered .dk-cover)::after': [],
    ':where(.dk-rows-tiles .dk-row.dk-covered .dk-cover)::after': [],
    [`:where( .dk-breadcrumb ${ITEM_IN_SIGHT} ~ ${ITEM_IN_SIGHT} )::before`]: [],
};

/**
 * The pseudo-elements a component sets in its grid to place its parts, each with the one selector
 * it is placed on: the strut of a choice that marks its words, and a mark a page draws after
 * them.
 */
const PLACED = [
    ':where(.dk-choice:has(> .dk-choice-words))::before',
    ':where(.dk-choice:has(> .dk-choice-words))::after',
];

/**
 * The strut's whole rule: a space of no width, then the same space with an empty alternative,
 * which leaves it out of names where an engine reads the alternative and is dropped where one does
 * not know its syntax, and the cell it stands in, with nothing else.
 */
const STRUT =
    /:where\(\.dk-choice:has\(> \.dk-choice-words\)\)::before \{\s*content: '\\200b';\s*content: '\\200b' \/ '';\s*grid-area: 1 \/ 1;\s*\}/;

/**
 * The ellipsis a gap in a row of page numbers draws, its whole rule: the glyph, then the same
 * glyph with an empty alternative, so a screen reader reads the gap's own words and never the
 * glyph, and nothing else.
 */
const GAP = ':where(.dk-page-gap)::before';
const GAP_RULE =
    /:where\(\.dk-page-gap\)::before \{\s*content: '\\2026';\s*content: '\\2026' \/ '';\s*\}/;

/** The rule for forced colors, the one place a drawn mark may set its colors alone. */
const FORCED = '@media (forced-colors: active)';

/**
 * Each rule in a sheet, with its selector list, its declarations and the at-rules it sits inside,
 * outermost first. A quoted string is read as empty, so `content: ''` reads as written.
 */
const rulesOf = (css: string) => {
    const found: { selector: string; body: string; within: string[] }[] = [];
    const open: string[] = [];
    let text = '';
    for (const character of withoutComments(css).replace(/"[^"]*"|'[^']*'/g, "''")) {
        if (character === '{') {
            open.push((text.split(';').pop() ?? '').replace(/\s+/g, ' ').trim());
            text = '';
        } else if (character === '}') {
            const head = open.pop() ?? '';
            const within = open.filter((at) => at.startsWith('@'));
            if (!head.startsWith('@') && !within.some((at) => at.startsWith('@keyframes')))
                found.push({ selector: head, body: text, within });
            text = '';
        } else text += character;
    }
    return found;
};

/** The properties a rule's declarations set, in order. */
const propertiesOf = (body: string): string[] =>
    body
        .split(';')
        .map((declaration) => declaration.split(':')[0]?.trim() ?? '')
        .filter(Boolean);

/**
 * What a selector may be: the kit's own class alone, or one :where() around anything but a
 * pseudo-element, followed by at most a focus pseudo-class, so nothing outside it but the focus
 * adds weight. A sheet whose rules have to reach every part of a page, the base alone, may follow
 * the :where() with a pseudo-element instead, and the components with one of the parts given, a
 * number field's spin buttons, a dialog's backdrop or a progress bar's track and fill, or with a
 * part of one piece's own element from that piece alone, a slider's track, thumb and filled part. A
 * quoted string is read as empty first, so a :: inside one is text.
 */

const scoped = (
    selector: string,
    {
        pseudo = false,
        parts = [],
        pieceParts = [],
    }: {
        readonly pseudo?: boolean;
        readonly parts?: readonly string[];
        readonly pieceParts?: readonly (readonly [RegExp, readonly string[]])[];
    } = {}
): boolean => {
    if (/^\.dk-[\w-]+$/.test(selector)) return true;
    if (!selector.startsWith(':where(')) return false;
    const end = closing(selector, ':where'.length);
    if (
        end < 0 ||
        selector
            .slice(0, end)
            .replace(/"[^"]*"|'[^']*'/g, "''")
            .includes('::')
    )
        return false;
    const focus = '(?::focus(?:-visible|-within)?)';
    const after = pseudo ? `(?:${focus}|::[\\w-]+(?:\\([^)]*\\))?)` : focus;
    const rest = selector.slice(end + 1);
    const inside = selector.slice(':where('.length, end);
    return (
        parts.includes(rest) ||
        pieceParts.some(([piece, reached]) => piece.test(inside) && reached.includes(rest)) ||
        new RegExp(`^${after}?$`).test(rest)
    );
};

describe('what the sheets style', () => {
    it('finds the sheets', () => {
        expect(sheets).toEqual(
            expect.arrayContaining(['tokens.css', 'base.css', 'components.css'])
        );
    });

    it("declares the order of the kit's layers before any rule, in the tokens alone", () => {
        const tokens = sourceSheet('tokens.css');
        expect(topLevel(tokens)[0]).toBe(ORDER);
        // Any other statement at a sheet's top level, a layer order or an import, would bring in
        // rules or an order the kit does not mean.
        const statements = sheets.flatMap((name) =>
            topLevel(sourceSheet(name))
                .filter((part) => part.endsWith(';'))
                .map((part) => `${name}: ${part}`)
        );
        expect(statements).toEqual([`tokens.css: ${ORDER}`]);
    });

    it("passes over an animation's frames, and reads the rules after them", () => {
        expect(
            selectorsOf(
                '@keyframes rise { from { opacity: 0; } to { opacity: 1; } } .dk-a { b: c; }'
            )
        ).toEqual(['.dk-a']);
    });

    it('reads a brace or a semicolon inside a quoted string as text', () => {
        expect(
            topLevel('@layer dk.base { a::after { content: \'}\' } } b { content: ";" }')
        ).toEqual(['@layer dk.base', 'b']);
    });

    for (const name of sheets) {
        it(`puts every rule in ${name} in its own layer of the kit's`, () => {
            expect(LAYERS).toContain(layerOf(name));
            const css = sourceSheet(name);
            const blocks = topLevel(css).filter((part) => !part.endsWith(';'));
            expect(blocks.length).toBeGreaterThan(0);
            expect(blocks.filter((header) => header !== `@layer ${layerOf(name)}`)).toEqual([]);
        });

        it(`styles in ${name} only its own classes and what it wraps in :where()`, () => {
            const css = sourceSheet(name);
            expect(
                selectorsOf(css)
                    .flatMap(split)
                    .filter(
                        (selector) =>
                            !scoped(selector, {
                                pseudo: layerOf(name) === 'dk.base',
                                parts: layerOf(name) === 'dk.components' ? CONTROL_PARTS : [],
                                pieceParts: layerOf(name) === 'dk.components' ? PIECE_PARTS : [],
                            }) &&
                            !(
                                layerOf(name) === 'dk.components' &&
                                [...Object.keys(DRAWN), ...PLACED, GAP].includes(selector)
                            )
                    )
            ).toEqual([]);
        });
    }

    it('draws each mark it names in DRAWN, and nothing else there', () => {
        const rules = rulesOf(sourceSheet('components.css'));
        // The rules read a quoted string as empty, so the name is read the same way.
        const on = (drawn: string) =>
            rules.filter(({ selector }) =>
                split(selector).includes(drawn.replace(/"[^"]*"|'[^']*'/g, "''"))
            );
        expect(Object.keys(DRAWN).filter((drawn) => on(drawn).length === 0)).toEqual([]);
        for (const [drawn, kept] of Object.entries(DRAWN)) {
            for (const { body, within } of on(drawn)) {
                if (within.includes(FORCED)) {
                    // In forced colors the mark only keeps its colors, as the system's, and a wait.
                    expect(propertiesOf(body).sort()).toEqual(kept);
                } else {
                    // A mark holds no words, so no name changes, and takes no place in the row.
                    const flat = body.replace(/\s+/g, ' ');
                    expect(flat).toContain("content: ''");
                    expect(flat).toContain('position: absolute');
                }
            }
        }
    });

    it("keeps a covered card's link ring where a browser has no :has()", () => {
        const rules = rulesOf(sourceSheet('components.css'));
        const supports = '@supports selector(:has(*))';
        // A rule that takes the outline off the covering link, which only a browser that draws the
        // card's ring in its place may read.
        const off = rules.filter(
            ({ selector, body }) =>
                split(selector).some((part) => /\.dk-cover(?![\w-])/.test(part)) &&
                /(?:^|;)\s*outline(?:-style)?:\s*(?:0|none)\s*(?:;|$)/.test(body)
        );
        expect(off.length).toBeGreaterThan(0);
        expect(off.filter(({ within }) => !within.includes(supports))).toEqual([]);
        // The card's ring is written with :has() outside that block, so the pair holds together.
        const ring = rules.filter(
            ({ selector, body }) =>
                split(selector).some((part) => part.startsWith(':where(.dk-covered:has(')) &&
                propertiesOf(body).includes('outline')
        );
        expect(ring.length).toBeGreaterThan(0);
        expect(ring.filter(({ within }) => within.includes(supports))).toEqual([]);
    });

    it('places each part it names in PLACED, drawing no words, the strut alone holding a space of no width', () => {
        const css = sourceSheet('components.css');
        const rules = rulesOf(css);
        // The rules read a quoted string as empty, so the name is read the same way.
        const on = (placed: string) =>
            rules.filter(({ selector }) =>
                split(selector).includes(placed.replace(/"[^"]*"|'[^']*'/g, "''"))
            );
        expect(PLACED.filter((placed) => on(placed).length === 0)).toEqual([]);
        for (const placed of PLACED) {
            for (const { body } of on(placed)) {
                const properties = propertiesOf(body).filter((property) => property !== 'content');
                expect(
                    properties.every((property) => property.startsWith('grid-')),
                    placed
                ).toBe(true);
                // Only the strut draws, and only a space of no width with an empty alternative,
                // written first without one for an engine that drops the alternative's syntax.
                if (propertiesOf(body).includes('content')) {
                    expect(placed).toBe(':where(.dk-choice:has(> .dk-choice-words))::before');
                }
            }
        }
        expect(withoutComments(css)).toMatch(STRUT);
    });

    it("draws a page gap's ellipsis with an empty alternative in one rule, and nothing else there", () => {
        const css = sourceSheet('components.css');
        expect(rulesOf(css).filter(({ selector }) => split(selector).includes(GAP))).toHaveLength(
            1
        );
        expect(withoutComments(css)).toMatch(GAP_RULE);
    });

    it('reads a rule inside forced colors apart from the same rule outside it', () => {
        expect(
            rulesOf(
                `.dk-a { content: ''; } ${FORCED} { .dk-a { color: GrayText; } } ` +
                    '@keyframes b { to { opacity: 0; } }'
            )
        ).toEqual([
            { selector: '.dk-a', body: " content: ''; ", within: [] },
            { selector: '.dk-a', body: ' color: GrayText; ', within: [FORCED] },
        ]);
    });

    it('tells a selector that adds weight from one that does not', () => {
        expect(
            [
                '.dk-visually-hidden',
                ':where(a[href], [tabindex]:not([tabindex="-1"])):focus-visible',
                ':where(:root[data-theme="dark"])',
                '.dk-card p',
                ':root',
                'body',
                ':where(a) h1:where(b)',
                ':where(a',
                ':where(a):hover',
            ].filter((selector) => scoped(selector))
        ).toEqual([
            '.dk-visually-hidden',
            ':where(a[href], [tabindex]:not([tabindex="-1"])):focus-visible',
            ':where(:root[data-theme="dark"])',
        ]);
    });

    it('refuses a pseudo-element inside a :where(), which would match nothing', () => {
        const candidates = [
            ':where(*, *::before)',
            ':where(*)::before',
            ':where(*)::backdrop',
            ':where(:root)::view-transition-group(*)',
            ':where(*)::before:hover',
        ];
        expect(candidates.filter((selector) => scoped(selector, { pseudo: true }))).toEqual([
            ':where(*)::before',
            ':where(*)::backdrop',
            ':where(:root)::view-transition-group(*)',
        ]);
        // A component styles no pseudo-element, so its arrows and marks are elements of their own,
        // but a number field's spin buttons, a dialog's backdrop and a progress bar's track and
        // fill, which only a pseudo-element reaches, a busy button's ::after, the ring of a quiet
        // Close that ends a row and the press area of a covering link, named in DRAWN, and a
        // choice's ::before and ::after, named in PLACED.
        expect(candidates.filter((selector) => scoped(selector))).toEqual([]);
        expect(
            [
                ':where(.dk-stepper-value)::-webkit-inner-spin-button',
                ':where(.dk-stepper-value)::-webkit-outer-spin-button',
                ':where(.dk-stepper-value)::before',
                ':where(.dk-stepper-value)::-webkit-inner-spin-button:hover',
                ':where(.dk-progress)::-webkit-progress-bar',
                ':where(.dk-progress)::-webkit-progress-value',
                ':where(.dk-progress)::-moz-progress-bar',
                ':where(.dk-progress)::-webkit-progress-inner-element',
                ':where(.dk-progress)::-moz-range-track',
            ].filter((selector) => scoped(selector, { parts: CONTROL_PARTS }))
        ).toEqual([
            ':where(.dk-stepper-value)::-webkit-inner-spin-button',
            ':where(.dk-stepper-value)::-webkit-outer-spin-button',
            ':where(.dk-progress)::-webkit-progress-bar',
            ':where(.dk-progress)::-webkit-progress-value',
            ':where(.dk-progress)::-moz-progress-bar',
        ]);
        // A slider's parts are reached from the slider and its states alone, never from a class
        // that only starts the same or from another piece.
        expect(
            [
                ':where(.dk-slider)::-webkit-slider-thumb',
                ':where(.dk-slider:dir(rtl))::-webkit-slider-thumb',
                ':where(.dk-slider)::-moz-range-progress',
                ':where(.dk-slider-words)::-webkit-slider-thumb',
                ':where(.dk-progress)::-webkit-slider-thumb',
                ':where(.dk-progress)::-moz-range-track',
                ':where(.dk-slider)::before',
            ].filter((selector) =>
                scoped(selector, { parts: CONTROL_PARTS, pieceParts: PIECE_PARTS })
            )
        ).toEqual([
            ':where(.dk-slider)::-webkit-slider-thumb',
            ':where(.dk-slider:dir(rtl))::-webkit-slider-thumb',
            ':where(.dk-slider)::-moz-range-progress',
        ]);
        // A :: inside a quoted value is text, not a pseudo-element.
        expect(scoped(':where([data-sep="::"])')).toBe(true);
    });

    it('draws every rule past the page chrome in a :where(), so the sheet order decides', () => {
        // A resting look written as a bare class would outweigh every state written in :where()
        // after it, so pressed, invalid and off would never show, and a bare layout class would
        // outweigh the pieces set inside it. Only the page chrome, which has no state but focus,
        // styles a bare class of its own.
        const chrome = [
            '.dk-skip',
            '.dk-strip',
            '.dk-strip-links',
            '.dk-strip-tools',
            '.dk-footer',
            '.dk-footer-aside',
        ];
        const css = sourceSheet('components.css');
        expect(
            selectorsOf(css)
                .flatMap(split)
                .filter((selector) => selector.startsWith('.') && !chrome.includes(selector))
        ).toEqual([]);
    });

    it('lists every property a page may set in the reference, with its default and its duty', () => {
        // A property the sheets read with a fallback is one a page sets, so the table names each,
        // but for the grounds the kit's containers set, which a piece falls back from where none
        // holds it.
        const fallbacks = new Map<string, string[]>();
        for (const name of sheets) {
            const css = withoutComments(sourceSheet(name));
            for (const { index, 0: read, 1: property = '' } of css.matchAll(
                /var\(\s*(--dk-[\w-]+)\s*,/g
            )) {
                if (CONTAINER_GROUNDS.has(property)) continue;
                const fallback = css.slice(index + read.length, closing(css, index + 3)).trim();
                fallbacks.set(property, [...(fallbacks.get(property) ?? []), fallback]);
            }
        }
        const reference = readFileSync(new URL('../REFERENCE.md', folder), 'utf8');
        const start = reference.indexOf('### Properties a page sets');
        const end = reference.indexOf('\n#', start + 1);
        const table = reference.slice(start, end === -1 ? undefined : end);
        const rows = new Map(
            [...table.matchAll(/^\| `(--dk-[\w-]+)` *\| *([^|]*?) *\| *([^|]*?) *\|$/gm)].map(
                ([, name = '', fallback = '', duty = '']) => [name, { fallback, duty }]
            )
        );
        expect(start).toBeGreaterThan(-1);
        // A property's older name has no row of its own, and is named in its new one's.
        const older = [...OLDER_NAMES.values()];
        expect(
            [...fallbacks.keys()].filter((name) => !rows.has(name) && !older.includes(name)).sort()
        ).toEqual([]);
        expect(older.filter((name) => rows.has(name))).toEqual([]);
        for (const [name, old] of OLDER_NAMES) {
            expect(rows.get(name)?.duty, name).toContain(`\`${old}\``);
            for (const fallback of fallbacks.get(name) ?? [])
                expect(fallback, name).toMatch(new RegExp(`^var\\(\\s*${old}\\s*,`));
        }
        expect([...rows.keys()].filter((name) => !fallbacks.has(name)).sort()).toEqual([]);
        for (const [name, row] of rows) {
            expect(row.fallback, name).not.toBe('');
            expect(row.duty, name).not.toBe('');
            // A default the table writes as a number is the fallback the sheets read, through the
            // property's older name where it has one.
            const number = /^\d[\w.]*/.exec(row.fallback)?.[0];
            if (number)
                expect(fallbacks.get(OLDER_NAMES.get(name) ?? name), name).toContain(number);
        }
    });

    /** Every sheet without its comments, its runs of space as one, read once for the tests below. */
    const flat = sheets
        .map((name) => withoutComments(sourceSheet(name)))
        .join('\n')
        .replace(/\s+/g, ' ')
        .replace(/ ?, ?/g, ', ')
        .replace(/\( /g, '(')
        .replace(/ \)/g, ')');

    /** One line of a sheet, as the tests below read them all: runs of space as one. */
    const flatOf = (css: string): string =>
        withoutComments(css)
            .replace(/\s+/g, ' ')
            .replace(/ ?, ?/g, ', ')
            .replace(/\( /g, '(')
            .replace(/ \)/g, ')');

    /**
     * Each list of an app's places that is written in no form the sheets keep, in the sheet text
     * given, and the forms themselves. A list is read whole, so the frames named inside one are
     * not read as a list of their own.
     */
    const placesIn = (css: string): { astray: string[]; lists: string[]; forms: string[] } => {
        const text = flatOf(css);
        // A live frame or page that ends in a tab bar, a dialog beside one, as a sibling before or
        // after it, which no rule asks the root for, and a dialog whose class says it is an app's.
        const picture = ':not(.dk-picture, .dk-picture *)';
        const bare = '.dk-app, .dk-tabbar-page';
        const live = `:is(${bare})${picture}`;
        const beside = `${live} ~ .dk-dialog, .dk-dialog:has(~ ${live}), .dk-dialog-app`;
        // The base list, the one form a piece keeps a phone's size by.
        const forms = [`${bare}, ${beside}`];
        // The pieces that keep a phone's size there too.
        const added = new Set(['.dk-toast']);
        /** Whether the place given is inside a `:has()`, whose frames tell a page rather than size a piece. */
        const inHas = (at: number): boolean => {
            let depth = 0;
            for (let from = at - 1; from >= 0; from -= 1) {
                if (text[from] === ')') depth += 1;
                if (text[from] === '(' && depth > 0) depth -= 1;
                else if (text[from] === '(' && text.slice(0, from).endsWith(':has')) return true;
                if (text[from] === '{' || text[from] === '}') return false;
            }
            return false;
        };
        const lists: string[] = [];
        const astray: string[] = [];
        for (let at = text.indexOf(':is('); at >= 0;) {
            const end = closing(text, at + ':is'.length);
            const list = text.slice(at + ':is('.length, end);
            const named = list.includes('.dk-tabbar-page');
            if (named) {
                lists.push(list);
                const form = forms.find((held) => list.startsWith(held));
                const rest = form === undefined ? '' : list.slice(form.length);
                // The two frames alone tell a page apart inside a :has(), or name the live ones
                // with a picture left out, and never size a piece by themselves.
                const told =
                    list === bare && (inHas(at) || text.slice(end + 1).startsWith(picture));
                const kept =
                    form !== undefined &&
                    (rest === '' ||
                        (rest.startsWith(',') &&
                            rest
                                .slice(1)
                                .split(',')
                                .every((piece) => added.has(piece.trim()))));
                if (!told && !kept) astray.push(list);
            }
            at = text.indexOf(':is(', named ? end : at + 1);
        }
        return { astray, lists, forms };
    };

    it("tells a list of an app's places in a form the sheets keep from one that drifts", () => {
        const live = ':is(.dk-app, .dk-tabbar-page):not(.dk-picture, .dk-picture *)';
        const whole = `.dk-app, .dk-tabbar-page, ${live} ~ .dk-dialog, .dk-dialog:has(~ ${live}), .dk-dialog-app`;
        expect(
            placesIn(`
                :where(:is(${whole}) .dk-a) { color: red; }
                :where(:is(${whole}, .dk-toast) .dk-b) { color: red; }
                :where(:root:has(:is(.dk-app, .dk-tabbar-page) > .dk-c)) { color: red; }
                :where(${live} > .dk-d) { color: red; }
                :where(:is(.dk-app, .dk-tabbar-page) .dk-new-piece) { color: red; }
                :where(:is(.dk-app, .dk-tabbar-page, .dk-dialog) .dk-e) { color: red; }
                :where(:is(${whole}, .dk-panel) .dk-f) { color: red; }
            `).astray
        ).toEqual([
            '.dk-app, .dk-tabbar-page',
            '.dk-app, .dk-tabbar-page, .dk-dialog',
            `${whole}, .dk-panel`,
        ]);
    });

    it("names the app's places in one form wherever a piece keeps a phone's size there", () => {
        const { astray, lists, forms } = placesIn(texts.join('\n'));
        expect(lists.length).toBeGreaterThan(0);
        expect(astray).toEqual([]);
        // Each form is written somewhere, so a list that drifts from both fails above.
        expect(forms.filter((form) => !lists.some((list) => list.startsWith(form)))).toEqual([]);
    });

    /**
     * Each selector that writes a `:has()` on an element that holds the page, the root, the body,
     * an app's frame or a page that ends in a tab bar, where that element is not what the rule
     * draws. Chromium restyles everything inside such an element for every element or word the
     * page adds, as record 27 sets out. A picture of a frame, which is inert and holds a few
     * elements, may be told by what it holds.
     */
    const hasOnHolder = (css: string): string[] => {
        /** A selector's compounds, split at the combinators outside any parentheses or brackets. */
        const compoundsOf = (selector: string): string[] => {
            const parts = [''];
            let depth = 0;
            for (const sign of selector) {
                if (sign === '(' || sign === '[') depth += 1;
                if (sign === ')' || sign === ']') depth -= 1;
                if (depth === 0 && ' >+~'.includes(sign)) parts.push('');
                else parts[parts.length - 1] += sign;
            }
            return parts.filter(Boolean);
        };
        /** A compound's `:is()` and `:where()` lists, and the compound with them and what a `:has()` or `:not()` holds taken out. */
        const opened = (compound: string): { own: string; lists: string[]; names: string } => {
            const lists: string[] = [];
            let own = '';
            let names = '';
            for (let at = 0; at < compound.length;) {
                const group = /^:(is|where|has|not)\(/.exec(compound.slice(at));
                if (!group) {
                    own += compound[at];
                    names += compound[at];
                    at += 1;
                    continue;
                }
                const open = at + group[0].length - 1;
                const end = closing(compound, open);
                const held = compound.slice(open + 1, end);
                if (group[1] === 'is' || group[1] === 'where') {
                    lists.push(held);
                    names += ` ${held} `;
                } else {
                    own += `:${group[1] ?? ''}()`;
                    // A :not() that holds a :has() writes one on the compound as well.
                    if (group[1] === 'not' && held.includes(':has(')) own += ':has()';
                }
                at = end + 1;
            }
            return { own, lists, names };
        };
        const HOLDER =
            /(?:^|[\s,(])(?::root|html|body)(?![\w-])|\.dk-app(?![\w-])|\.dk-tabbar-page(?![\w-])/;
        const PICTURED = ':is(.dk-picture, .dk-picture *)';
        const astray = (selector: string, drawn: boolean): boolean => {
            const compounds = compoundsOf(selector);
            return compounds.some((compound, at) => {
                const subject = drawn && at === compounds.length - 1;
                const { own, lists, names } = opened(compound);
                if (
                    !subject &&
                    own.includes(':has()') &&
                    HOLDER.test(names) &&
                    !compound.includes(PICTURED)
                )
                    return true;
                return lists.some((list) => split(list).some((member) => astray(member, subject)));
            });
        };
        return rulesOf(css)
            .flatMap(({ selector }) => split(selector))
            .filter((selector) => astray(selector, true));
    };

    it('tells a :has() on an element that holds the page from one on the element a rule draws', () => {
        expect(
            hasOnHolder(`
                :where(:root:has(.a)) { color: red; }
                :where(:root:has(.a) > body) { color: red; }
                :where(body:has(.a):not(:has(.dk-app))) { color: red; }
                :where(body:not(:has(.a)) .b) { color: red; }
                :where(.dk-app:has(.a) > .dk-app-body) { color: red; }
                :where(.dk-app > .dk-app-toast:has(> .a)) { color: red; }
                :where(.dk-app-body:has(.a) > .b) { color: red; }
                :where(:is(.dk-app, :root:has(.a) .dk-dialog) .b) { color: red; }
                :where(:is(.dk-app, .dk-tabbar-page):has(.a) .b) { color: red; }
                :where(:is(.c, .dk-tabbar-page:has(.a))) { color: red; }
                :where(.dk-app:is(.dk-picture, .dk-picture *):has(.a) > .b) { color: red; }
                :where(.dk-dialog:has(~ .dk-app) .b, .dk-tabbar-page:has(.a) .b) { color: red; }
                :where(.dk-app[data-toast-rows~=x] > .dk-app-body:has(.a)) { color: red; }
                :where(body[class~=x]:has(.a) > .b) { color: red; }
            `)
        ).toEqual([
            ':where(:root:has(.a) > body)',
            ':where(body:not(:has(.a)) .b)',
            ':where(.dk-app:has(.a) > .dk-app-body)',
            ':where(:is(.dk-app, :root:has(.a) .dk-dialog) .b)',
            ':where(:is(.dk-app, .dk-tabbar-page):has(.a) .b)',
            ':where(.dk-dialog:has(~ .dk-app) .b, .dk-tabbar-page:has(.a) .b)',
            ':where(body[class~=x]:has(.a) > .b)',
        ]);
    });

    it('writes a :has() on the root, the body, a frame or a page that ends in a tab bar only where the rule draws that element', () => {
        const astray = sheets.flatMap((name) =>
            hasOnHolder(sourceSheet(name)).map((selector) => `${name}: ${selector}`)
        );
        expect(astray).toEqual([]);
    });

    it('writes no :has() in the rule for hidden, which an inert picture leaves its waiting controls out of', () => {
        const hiding = sheets
            .flatMap((name) => rulesOf(sourceSheet(name)))
            .filter(
                ({ selector, body, within }) =>
                    selector.includes("[class*=''])[hidden]") &&
                    within.every((at) => at.startsWith('@layer')) &&
                    /^\s*display: none !important;\s*$/.test(body)
            );
        expect(hiding).toHaveLength(1);
        const [rule] = hiding;
        expect(rule?.selector).toContain('.dk-picture[inert]');
        expect(rule?.selector).not.toContain(':has(');
    });

    it("leaves a picture out wherever the sheets draw a page as an app's", () => {
        // Each condition on the root or the body, and each the toast's room sets aside, read whole.
        const conditions = [
            ...flat.matchAll(/:root:has\(|(?<![\w-])body(?::not\([^()]*\))?:has\(|:not\(:has\(/g),
        ].map(({ index }) => {
            const open = flat.indexOf('(', flat.indexOf('has(', index));
            let depth = 0;
            let end = open;
            for (; end < flat.length; end++) {
                if (flat[end] === '(') depth++;
                if (flat[end] === ')' && --depth === 0) break;
            }
            return flat.slice(open + 1, end);
        });
        const app = conditions.filter((held) =>
            /\.dk-app\b(?!-)|\.dk-tabbar-page|\.dk-toast\[data-shown/.test(held)
        );
        expect(app.length).toBeGreaterThan(0);
        // One compound each, so a list of frames can't leave one of them out of the exclusion.
        const topLevelComma = (held: string) => {
            let depth = 0;
            for (const sign of held) {
                if (sign === '(') depth++;
                if (sign === ')') depth--;
                if (sign === ',' && depth === 0) return true;
            }
            return false;
        };
        expect(app.filter(topLevelComma)).toEqual([]);
        expect(app.filter((held) => !held.endsWith(':not(.dk-picture, .dk-picture *)'))).toEqual(
            []
        );
    });

    it('reads each formula copied to change in step from its token', () => {
        // Each formula the tokens hold, in either order, left nowhere else in the sheets.
        const held = [
            ['var(--dk-space-4)', '16px'],
            ['var(--dk-space-5)', '24px'],
            ['var(--dk-field-inline)', '12px'],
        ];
        const copies = held.flatMap(([token = '', cap = '']) => {
            const written = [`min(${token}, ${cap})`, `min(${cap}, ${token})`]
                .map((formula) => flat.split(formula).length - 1)
                .reduce((sum, times) => sum + times, 0);
            // The token is the one place each formula is written.
            return written === 1 ? [] : [`min(${token}, ${cap}), written ${String(written)} times`];
        });
        expect(copies).toEqual([]);
    });

    it('asks a page for no style attribute, which the strict policy the kit draws under refuses', () => {
        const reference = readFileSync(new URL('../REFERENCE.md', folder), 'utf8');
        const readme = readFileSync(new URL('../README.md', folder), 'utf8');
        for (const [name, text] of Object.entries({ reference, readme })) {
            // Advice to write one, in the prose or in the markup a page copies.
            expect(
                text.match(/\bin\s+(?:its|the|a)\s+style\s+attribute\b|<[a-z][^>]*\sstyle="/gi),
                name
            ).toBeNull();
        }
    });

    it("names a property declared for a piece as the reference names it, or as the kit's own", () => {
        // The root's rule, which a shadow root's host and a widget's container share, holds the
        // tokens. A rule for a piece declares a property the reference
        // names, a token it sets again or one a page sets, or a working value of the kit's own,
        // whose name starts with --_dk- so a page and the tokens page can tell it from a token.
        const tokens = withoutComments(sourceSheet('tokens.css'));
        const reference = readFileSync(new URL('../REFERENCE.md', folder), 'utf8');
        /** The names a part of the reference gives in code, from its heading to the end given. */
        const namedIn = (from: string, to: string): string[] => {
            const start = reference.indexOf(from);
            expect(start, from).toBeGreaterThan(-1);
            const part = reference.slice(start, reference.indexOf(to, start + from.length));
            return [...part.matchAll(/`(--dk-[\w-]+)`/g)].map(([, name = '']) => name);
        };
        // The reference's table of every token and its table of properties a page sets.
        const named = new Set([
            ...namedIn('<summary>Every token', '</details>'),
            ...namedIn('### Properties a page sets', '\n#'),
        ]);
        const unnamed = [...tokens.matchAll(/([^{};]*)\{([^{}]*)\}/g)]
            .filter(
                ([, selector = '']) =>
                    !/^:where\(\s*:root\s*,\s*:host\s*,\s*\.dk-widget\s*\)$/.test(selector.trim())
            )
            .flatMap(([, , body = '']) => [...body.matchAll(/(--[\w-]+)\s*:/g)])
            .map(([, name = '']) => name)
            .filter((name) => !name.startsWith('--_dk-') && !named.has(name));
        expect([...new Set(unnamed)]).toEqual([]);
        expect(reference.match(/--_dk-[\w-]+/g) ?? []).toEqual([]);
    });

    /**
     * The compound a selector styles, the last one, past every combinator outside parentheses and
     * square brackets, so a `~=` inside an attribute selector is not read as a combinator.
     */
    const subjectOf = (selector: string): string => {
        let depth = 0;
        let start = 0;
        [...selector].forEach((sign, at) => {
            if (sign === '(' || sign === '[') depth += 1;
            if (sign === ')' || sign === ']') depth -= 1;
            if (depth === 0 && ' >+~'.includes(sign)) start = at + 1;
        });
        return selector.slice(start);
    };

    /**
     * A rule's selectors with the `:where()` each is wrapped in taken off, and what follows the
     * `:where()` kept on each, a pseudo-element or a combinator and more, since that decides what
     * the selector draws.
     */
    const membersOf = (selector: string): string[] =>
        split(selector).flatMap((member) => {
            if (!member.startsWith(':where(')) return [member];
            const end = closing(member, ':where'.length);
            const tail = member.slice(end + 1);
            return split(member.slice(':where('.length, end)).map((inner) => inner + tail);
        });

    /**
     * Whether a selector draws the root itself: its subject is the root, by either name, and not a
     * pseudo-element of it, which is a box of its own.
     */
    const isRoot = (member: string): boolean => {
        const subject = subjectOf(member);
        return /^(?::root|html)\b/.test(subject) && !subject.includes('::');
    };

    /** Each declaration of a rule, as its name and its value. */
    const declarationsOf = (body: string): [string, string][] =>
        body
            .split(';')
            .map((declaration): [string, string] => {
                const colon = declaration.indexOf(':');
                return [
                    declaration.slice(0, colon).trim(),
                    declaration
                        .slice(colon + 1)
                        .replace(/\s+/g, ' ')
                        .trim(),
                ];
            })
            .filter(([name]) => name !== '');

    /** Each declaration of a rule's own, a custom property's left out. */
    const ownOf = (body: string): [string, string][] =>
        declarationsOf(body).filter(([name]) => !name.startsWith('--'));

    /**
     * Each custom property a rule with the root among its subjects declares, in the sheets given,
     * with every value it is given, since the root reads a property whichever sheet sets it there.
     */
    const declaredOnRoot = (css: readonly string[]): Map<string, string[]> => {
        const found = new Map<string, string[]>();
        for (const { selector, body } of css.flatMap(rulesOf)) {
            if (!membersOf(selector).some(isRoot)) continue;
            for (const [name, value] of declarationsOf(body))
                if (name.startsWith('--')) found.set(name, [...(found.get(name) ?? []), value]);
        }
        return found;
    };

    const texts = sheets.map(sourceSheet);
    const rootTokens = declaredOnRoot(texts);

    /** Whether a value holds a length in rem, itself or through a property the root declares. */
    const inRem = (
        value: string,
        declared: ReadonlyMap<string, string[]>,
        seen: readonly string[] = []
    ): boolean =>
        /\d\s*rem\b/.test(value) ||
        [...value.matchAll(/var\(\s*(--[\w-]+)/g)].some(
            ([, name = '']) =>
                !seen.includes(name) &&
                (declared.get(name) ?? []).some((held) => inRem(held, declared, [...seen, name]))
        );

    /** The properties a value reads with no fallback that no rule on the root declares. */
    const unknownIn = (value: string, declared: ReadonlyMap<string, string[]>): string[] =>
        [...value.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)]
            .map(([, name = '']) => name)
            .filter((name) => !declared.has(name));

    /**
     * Each declaration on the root itself that reads a rem, in the sheet text given, or reads a
     * property no rule on the root declares and gives no fallback, whose unit nothing here can
     * tell.
     */
    const remOnRoot = (
        css: string,
        declared: ReadonlyMap<string, string[]> = rootTokens
    ): string[] =>
        rulesOf(css)
            .filter(({ selector }) => membersOf(selector).some(isRoot))
            .flatMap(({ selector, body }) =>
                ownOf(body).flatMap(([name, value]) => [
                    ...(inRem(value, declared) ? [`${selector} sets ${name} in rem`] : []),
                    ...unknownIn(value, declared).map(
                        (read) =>
                            `${selector} sets ${name} from ${read}, which no root rule declares`
                    ),
                ])
            );

    /** The custom properties a sheet given registers as a length, which compute to px. */
    const lengthsIn = (css: string): Set<string> =>
        new Set(
            [...css.matchAll(/@property\s+(--[\w-]+)\s*\{[^}]*syntax:\s*'<length>'/g)].map(
                ([, name = '']) => name
            )
        );

    /**
     * Each rule that reads one of the root's twins in em anywhere but in a property of the root's
     * own: in a rule that draws another element, where an em is that element's text size, or in a
     * custom property, which hands the em on to whatever reads it. A property registered as a
     * length and declared on the root alone is worked out to px there, so it hands on no em.
     */
    const twinsAstray = (css: string, lengths: ReadonlySet<string> = lengthsIn(css)): string[] =>
        rulesOf(css).flatMap(({ selector, body }) =>
            declarationsOf(body)
                .filter(([, value]) => value.includes('--_dk-root-'))
                .filter(([name]) =>
                    membersOf(selector).every(isRoot)
                        ? name.startsWith('--') && !lengths.has(name)
                        : true
                )
                .map(([name]) => `${selector} reads a twin in ${name}`)
        );

    it('tells a rule on the root that reads a rem from one that reads an em or sits elsewhere', () => {
        expect(rootTokens.get('--dk-target')).toEqual(['2.75rem']);
        expect(
            remOnRoot(`
                :where(:root:has(.a)) { scroll-padding-bottom: calc(2 * var(--dk-target) + 1px); }
                :where(.b, html) { padding: 1rem; --dk-own: 2rem; }
                :where(:root:has(.c)) { scroll-padding-bottom: var(--_dk-root-target); }
                :where(:root:has(.d) > body) { padding-bottom: var(--dk-target); }
                :where(.e :root) { margin: 0 1em; }
            `)
        ).toEqual([
            ':where(:root:has(.a)) sets scroll-padding-bottom in rem',
            ':where(.b, html) sets padding in rem',
        ]);
    });

    it('reads what follows a :where() as part of its selector, so a pseudo-element or a child of the root is not the root', () => {
        expect(membersOf(':where(:root, .a)::view-transition-new(*)')).toEqual([
            ':root::view-transition-new(*)',
            '.a::view-transition-new(*)',
        ]);
        expect(
            remOnRoot(`
                :where(:root)::view-transition-new(*) { margin: 1rem; }
                :where(:root:has(.x)) > body { padding-bottom: var(--dk-target); }
                :where(html)::before { height: 2rem; }
                :where(:root:has(.y)) { scroll-padding-top: 1rem; }
            `)
        ).toEqual([':where(:root:has(.y)) sets scroll-padding-top in rem']);
    });

    it('reads a combinator sign inside an attribute selector as part of the attribute', () => {
        expect(subjectOf(":root[class~='a b']")).toBe(":root[class~='a b']");
        expect(subjectOf('.a > html[data-x~=y]:has(.b ~ .c)')).toBe('html[data-x~=y]:has(.b ~ .c)');
        expect(
            remOnRoot(':where(:root[data-theme~=dark]) { scroll-padding-bottom: 1rem; }')
        ).toEqual([':where(:root[data-theme~=dark]) sets scroll-padding-bottom in rem']);
    });

    it('follows a property to its rem whichever sheet declares it on the root, and fails one it cannot find', () => {
        const declared = declaredOnRoot([
            ':where(:root) { --dk-a: 1rem; --dk-c: 2em; }',
            ':where(.p) { --dk-piece: 1rem; }',
            '@media (width <= 1px) { :where(html:has(.late)) { --dk-b: calc(2 * var(--dk-a)); } }',
        ]);
        expect([...declared.keys()]).toEqual(['--dk-a', '--dk-c', '--dk-b']);
        expect(
            remOnRoot(
                `
                :where(:root) { scroll-padding-top: var(--dk-b); }
                :where(:root) { scroll-padding-bottom: var(--dk-c); }
                :where(:root) { scroll-padding-left: var(--dk-piece); }
                :where(:root) { scroll-padding-right: var(--dk-page, 1em); }
                :where(:root) { scroll-margin-top: var(--dk-page, 1rem); }
            `,
                declared
            )
        ).toEqual([
            ':where(:root) sets scroll-padding-top in rem',
            ':where(:root) sets scroll-padding-left from --dk-piece, which no root rule declares',
            ':where(:root) sets scroll-margin-top in rem',
        ]);
        // A property a later sheet declares on the root is followed in the kit's own sheets too.
        expect(rootTokens.size).toBeGreaterThanOrEqual(
            declaredOnRoot([sourceSheet('tokens.css')]).size
        );
    });

    it("tells a twin read by the root's own property from one read elsewhere or handed on", () => {
        expect(
            twinsAstray(`
                :where(:root) { --_dk-root-target: 2.75em; }
                :where(:root:has(.a)) { scroll-padding-bottom: var(--_dk-root-target); }
                :where(html) { scroll-padding-top: calc(2 * var(--_dk-root-space-1)); }
                :where(.b) { padding: var(--_dk-root-target); }
                :where(:root, .c) { margin: var(--_dk-root-target); }
                :where(:root)::before { height: var(--_dk-root-target); }
                :where(:root:has(.d)) > body { padding: var(--_dk-root-target); }
                :where(:root) { --dk-room: calc(2 * var(--_dk-root-target)); }
                :where(.e) { --_dk-own: var(--_dk-root-space-4); }
                @property --dk-held { syntax: '<length>'; inherits: true; initial-value: 0px; }
                @property --dk-any { syntax: '*'; inherits: true; }
                :where(:root:has(.f)) { --dk-held: var(--_dk-root-target); }
                :where(:root:has(.f)) { --dk-any: var(--_dk-root-target); }
                :where(.g) { --dk-held: var(--_dk-root-target); }
            `)
        ).toEqual([
            ':where(.b) reads a twin in padding',
            ':where(:root, .c) reads a twin in margin',
            ':where(:root)::before reads a twin in height',
            ':where(:root:has(.d)) > body reads a twin in padding',
            ':where(:root) reads a twin in --dk-room',
            ':where(.e) reads a twin in --_dk-own',
            ':where(:root:has(.f)) reads a twin in --dk-any',
            ':where(.g) reads a twin in --dk-held',
        ]);
    });

    it("reads no rem in a property of the root's own, which Safari draws from 16px at any root size", () => {
        const astray = sheets.flatMap((name, at) =>
            remOnRoot(texts[at] ?? '').map((found) => `${name}: ${found}`)
        );
        expect(astray).toEqual([]);
    });

    /** A value with each `var()` in it taken out, its fallback included. */
    const outsideVar = (value: string): string => {
        let rest = value;
        for (let at = rest.indexOf('var('); at >= 0; at = rest.indexOf('var(')) {
            const end = closing(rest, at + 'var'.length);
            rest = rest.slice(0, at) + (end < 0 ? '' : rest.slice(end + 1));
        }
        return rest;
    };

    /**
     * Each declaration that writes a length in rem outside a token, in a rule whose subject is a
     * button of any kind, a pseudo-element of one included. A widget sets the kit's tokens again
     * in em to keep its size whatever the host page's root, so a rem written straight into a rule
     * a button reads would follow that root.
     */
    const buttonRem = (css: string): string[] =>
        rulesOf(css)
            .filter(({ selector }) =>
                membersOf(selector).some((member) => /\.dk-button\b/.test(subjectOf(member)))
            )
            .flatMap(({ selector, body }) =>
                declarationsOf(body)
                    .filter(([, value]) => /\d\s*rem\b/.test(outsideVar(value)))
                    .map(([name, value]) => `${selector} sets ${name}: ${value}`)
            );

    it('tells a rem a button rule writes from one a token carries, or one in another rule', () => {
        expect(outsideVar('calc(var(--a, 1rem) + var(--b) / 3)')).toBe('calc( +  / 3)');
        expect(
            buttonRem(
                [
                    ':where(.dk-button) { padding: 0.375rem var(--dk-space-3); }',
                    ':where(.dk-button-text.dk-button-small)::after { width: 1.125rem; }',
                    ':where(.dk-button) { margin: var(--dk-gap, 1rem); }',
                    ':where(.dk-button .dk-icon) { width: 1rem; }',
                    ':where(.dk-close) { inset: calc(1.5rem + var(--dk-target)); }',
                ].join('\n')
            )
        ).toEqual([
            ':where(.dk-button) sets padding: 0.375rem var(--dk-space-3)',
            ':where(.dk-button-text.dk-button-small)::after sets width: 1.125rem',
        ]);
    });

    it("writes no rem length outside a token in a button's own rules", () => {
        const components = texts[sheets.indexOf('components.css')] ?? '';
        expect(components).toContain('.dk-button');
        expect(buttonRem(components)).toEqual([]);
    });

    it("gives each of the root's twins in em the number its token holds in rem", () => {
        const twins = [...rootTokens].filter(([name]) => name.startsWith('--_dk-root-'));
        expect(twins.length).toBeGreaterThan(0);
        const astray = twins.filter(([name, values]) => {
            const token = rootTokens.get(name.replace('--_dk-root-', '--dk-')) ?? [];
            return (
                token.length !== 1 ||
                values.length !== 1 ||
                !/^[\d.]+rem$/.test(token[0] ?? '') ||
                values[0] !== (token[0] ?? '').replace(/rem$/, 'em')
            );
        });
        expect(astray).toEqual([]);
        // A twin is read by a property of the root's own alone, since an em elsewhere is that
        // element's text size.
        expect(
            sheets.flatMap((name, at) =>
                twinsAstray(texts[at] ?? '', lengthsIn(texts.join('\n'))).map(
                    (found) => `${name}: ${found}`
                )
            )
        ).toEqual([]);
    });

    it('declares custom properties only in the tokens', () => {
        const elsewhere = sheets
            .filter((name) => name !== 'tokens.css')
            .filter((name) => /--[\w-]+\s*:/.test(sourceSheet(name)));
        expect(elsewhere).toEqual([]);
    });
});

/**
 * The rules that take a box out of sight by clipping it away: the source every other copies, which
 * also hides a link until it takes focus, the empty callout's two forms and a link back to a page's
 * contents beside the column that copy it, and the skip link, placed at the page's top and shown
 * again on focus, which keeps a place of its own.
 */
const SOURCE = '.dk-visually-hidden, :where(.dk-hidden-until-focus:not(:focus-within))';

const OUT_OF_SIGHT = {
    [SOURCE]: 'source',
    ':where(.dk-callout[data-empty])': 'copy',
    ':where( .dk-callout:has(> .dk-callout-body:empty):not( :has(> .dk-callout-actions, > .dk-callout-detail) ) )':
        'copy',
    ':where( .dk-page:not(.dk-picture, .dk-picture *, .dk-app *, .dk-tabbar-page *) > .dk-contents ~ * .dk-contents-back:not(:focus-within), .dk-page:not(.dk-picture, .dk-picture *, .dk-app *, .dk-tabbar-page *) > .dk-contents ~ .dk-contents-back:not(:focus-within) )':
        'copy',
    '.dk-skip': 'placed reveal',
} as const;

/** A rule's declarations, each as written on one line, in order. */
const declarationsOf = (body: string): string[] =>
    body
        .split(';')
        .map((declaration) => declaration.replace(/\s+/g, ' ').trim())
        .filter(Boolean);

/** A list's parts, split at the spaces and commas outside any parentheses. */
const partsOf = (list: string): string[] => {
    const parts = [''];
    let depth = 0;
    for (const character of list.trim()) {
        if (character === '(') depth += 1;
        if (character === ')') depth -= 1;
        if (depth === 0 && /[\s,]/.test(character)) parts.push('');
        else parts[parts.length - 1] += character;
    }
    return parts.filter(Boolean);
};

/**
 * A side's number, read by the unit given or as a bare zero, or nothing where it cannot be read,
 * such as a calc(), a var() or another unit, which then counts as clipping the box away.
 */
const sideOf = (side: string, unit: '%' | 'px'): number | undefined => {
    if (side === '0') return 0;
    const found = new RegExp(`^(-?[\\d.]+)${unit}$`).exec(side);
    return found ? Number(found[1]) : undefined;
};

/** Whether an inset's sides, one to four as written in percentages, may meet across the box. */
const insetMeets = (written: string): boolean => {
    const sides = partsOf(written).map((side) => sideOf(side, '%'));
    if (sides.length === 0 || sides.includes(undefined)) return true;
    const [top = 0, right = top, bottom = top, left = right] = sides as number[];
    return top + bottom >= 100 || left + right >= 100;
};

/** Whether a rectangle's edges, top, right, bottom and left, in px, may leave it no area. */
const rectIsEmpty = (written: string): boolean => {
    const sides = partsOf(written).map((side) => sideOf(side, 'px'));
    if (sides.length !== 4 || sides.includes(undefined)) return true;
    const [top = 0, right = 0, bottom = 0, left = 0] = sides as number[];
    return bottom <= top || right <= left;
};

/** The boxes a clip path may name before or after its shape, or alone. */
const REFERENCE_BOX = /^(?:margin|border|padding|content|fill|stroke|view)-box$/i;

/**
 * Whether a clip path may take its box away whole. Only `none` and a readable inset whose opposite
 * sides do not meet, with or without a box named beside it, leave the box in sight. Any other
 * shape, a url(), a box alone, a var() or an inset it cannot read may, so it has to be listed.
 */
const pathClipsAway = (value: string): boolean => {
    if (/^none$/i.test(value)) return false;
    const parts = partsOf(value).filter((part) => !REFERENCE_BOX.test(part));
    const inset = parts.length === 1 ? /^inset\((.*)\)$/is.exec(parts[0] ?? '') : null;
    return inset ? insetMeets((inset[1] ?? '').split(/\sround\s/i)[0] ?? '') : true;
};

/**
 * Whether a declaration may clip its box away whole: `clip-path`, its `-webkit-` form or the older
 * `clip`, with any spacing and marked important or not. A clip path is read as above. A clip does
 * as a rectangle with no area, such as `rect(0 0 0 0)`, or a var(), which has to be listed.
 */
const clipsAway = (declaration: string): boolean => {
    const found = /^(-webkit-clip-path|clip-path|clip)\s*:\s*(.*?)\s*(?:!\s*important)?$/is.exec(
        declaration.trim()
    );
    const property = found?.[1]?.toLowerCase();
    const value = found?.[2] ?? '';
    if (!property) return false;
    if (property !== 'clip') return pathClipsAway(value);
    if (/^var\(/i.test(value)) return true;
    const rect = /^rect\((.*)\)$/is.exec(value);
    return rect ? rectIsEmpty(rect[1] ?? '') : false;
};

describe('out of sight', () => {
    const rules = sheets.flatMap((name) => rulesOf(sourceSheet(name)));
    const clipped = rules.filter(({ body }) => declarationsOf(body).some(clipsAway));

    it('reads a clip that takes the whole box away, however it is written', () => {
        expect(
            [
                'clip-path: inset(50%)',
                'clip-path:inset(50%) !important',
                'CLIP-PATH : inset( 50% )',
                'clip-path: inset(0 0 100% 0)',
                'clip-path: inset(0 50% 0 50%)',
                'clip: rect(0 0 0 0)',
                'clip: rect(0, 0, 0, 0) !important',
                'clip: rect(1px 1px 1px 1px)',
                'clip-path: inset(calc(25% + 25%))',
                'clip-path: inset(var(--hide))',
                'clip-path: var(--hide)',
                'clip-path: inset(50px)',
                '-webkit-clip-path: inset(50%)',
                'clip-path: inset(50%) border-box',
                'clip-path: padding-box inset(0 0 100% 0)',
                'clip-path: circle(0)',
                'clip-path: ellipse(0 0)',
                'clip-path: polygon(0 0, 0 0, 0 0)',
                "clip-path: path('M0 0')",
                'clip-path: url(#nothing)',
                'clip-path: content-box',
                'clip-path: inherit',
            ].filter((declaration) => !clipsAway(declaration))
        ).toEqual([]);
        expect(
            [
                'clip-path: none',
                'clip-path: inset(10%)',
                'clip-path: inset(0 0 50% 0)',
                'clip-path: inset(10%) border-box',
                '-webkit-clip-path: none',
                'CLIP-PATH: NONE !important',
                'clip: auto',
                'clip: rect(0 10px 10px 0)',
            ].filter(clipsAway)
        ).toEqual([]);
    });

    it('clips a box away only in the rules it names', () => {
        expect(clipped.map(({ selector }) => selector).sort()).toEqual(
            Object.keys(OUT_OF_SIGHT).sort()
        );
    });

    it("gives each copy the source's declarations, and only `background: none` besides", () => {
        const source = clipped.filter(({ selector }) => selector === SOURCE);
        expect(source).toHaveLength(1);
        const declarations = declarationsOf(source[0]?.body ?? '');
        for (const [selector, kind] of Object.entries(OUT_OF_SIGHT)) {
            if (kind !== 'copy') continue;
            const copies = rules.filter((rule) => rule.selector === selector);
            expect(copies.length, selector).toBeGreaterThan(0);
            for (const { body, within } of copies)
                expect(
                    declarationsOf(body).filter(
                        (declaration) => declaration !== 'background: none'
                    ),
                    [selector, ...within].join(' in ')
                ).toEqual(declarations);
        }
    });
});

/** What a selector's compound may end at, looking back or forward from a combinator. */
const BOUNDS = new Set([' ', ',', '>', '(', ')']);

/**
 * A hero's list of what it does not count among its parts: the pieces out of sight, and the
 * elements a page may write inside it that draw no box.
 */
const HERO_HIDDEN = `${HIDDEN}, script, style, template, link`;

/**
 * The same list for a hero of words alone, with a link hidden until focused left out whether it
 * holds focus or not, so focusing one never takes the words out of the whole row.
 */
const HERO_WORDS_HIDDEN = HERO_HIDDEN.replace(
    '.dk-hidden-until-focus:not(:focus)',
    '.dk-hidden-until-focus'
);

/**
 * The list on paper, for the section step and a page's end alone, with a piece the page marks
 * hidden in print added, since it is in sight on screen and gone on paper.
 */
const PRINT_HIDDEN = `${HIDDEN}, .dk-hidden-in-print`;

/**
 * Each place a selector reaches a neighbor, by `+` or `~`, or a first or last piece, by
 * `:first-child`, `:last-child`, `:nth-child()` or `:nth-last-child()`, as the compound on each
 * side of the combinator, or the compound that holds the pseudo-class, with the hidden list
 * written as HIDDEN. A quoted string and an attribute's brackets are read as text, so a `~=` or a
 * `+` inside one is not a combinator.
 */
const neighborsOf = (selector: string): string[] => {
    const text = selector.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')');
    const blank = (match: string) => '_'.repeat(match.length);
    // The argument of an :nth-child() up to its `of` is a count, so its `+` is no combinator.
    const bare = text
        .replace(/"[^"]*"|'[^']*'/g, blank)
        .replace(/\[[^\]]*\]/g, blank)
        .replace(/(?<=:nth-(?:last-)?(?:child|of-type)\()[^)]*?(?= of |\))/g, blank);
    const back = (from: number) => {
        let at = from;
        let depth = 0;
        while (at > 0) {
            const character = text[at - 1] ?? '';
            if (character === ')') depth += 1;
            else if (character === '(' && depth === 0) break;
            else if (character === '(') depth -= 1;
            else if (depth === 0 && BOUNDS.has(character)) break;
            at -= 1;
        }
        return text.slice(at, from);
    };
    const forward = (from: number) => {
        let at = from;
        let depth = 0;
        while (at < text.length) {
            const character = text[at] ?? '';
            if (character === '(') depth += 1;
            else if (character === ')' && depth === 0) break;
            else if (character === ')') depth -= 1;
            else if (depth === 0 && BOUNDS.has(character)) break;
            at += 1;
        }
        return text.slice(from, at);
    };
    const found: string[] = [];
    for (const { index } of bare.matchAll(/(?<=[\s(])[+~](?= )/g)) {
        // A combinator that opens a :has() reaches forward from the element the :has() is on.
        const left =
            text[index - 1] === '('
                ? text.slice(text.lastIndexOf(':', index), index)
                : `${back(index - 1)} `;
        found.push(`${left}${text[index] ?? ''} ${forward(index + 2)}`);
    }
    for (const { index } of bare.matchAll(/:(?:first-child|last-child|nth-(?:last-)?child\()/g))
        found.push(back(index) + forward(index));
    return found.map((place) =>
        place
            .replaceAll(HERO_HIDDEN, 'HERO_HIDDEN')
            .replaceAll(HERO_WORDS_HIDDEN, 'HERO_WORDS_HIDDEN')
            .replaceAll(PRINT_HIDDEN, 'PRINT_HIDDEN')
            .replaceAll(HIDDEN, 'HIDDEN')
            .trim()
    );
};

/**
 * Every place the sheets reach a neighbor or a first or last piece, each with why. A place that
 * passes over HIDDEN steps from, or draws, the nearest piece in sight. Every other place says why a
 * piece out of sight cannot come between: a `~` passes over anything between, or the reference
 * writes the two pieces together.
 */
const PASSES = 'passes over a piece out of sight';
const ANYTHING = 'reaches past anything between, a piece out of sight too';
const NEIGHBORS: Readonly<Record<string, string>> = {
    // The flow, the room above a page's sections, a section's subheading, a pair's and a heading's
    // stack, a plain form.
    ':not(HIDDEN) ~ :not(dialog, [popover])': PASSES,
    ':not(HIDDEN) ~ :is(section, .dk-sections)': PASSES,
    // The room above a group of sections in an app's body.
    ':not(HIDDEN) ~ .dk-sections': PASSES,
    ':not(HIDDEN) ~ h3': PASSES,
    // A dialog an inert picture draws open in its place, which no modal centers.
    ':not(HIDDEN) ~ .dk-dialog': PASSES,
    ':not(HIDDEN) ~ .dk-dialog.dk-picture[inert]': PASSES,
    ':is(.dk-field, .dk-field-intro, .dk-fields, .dk-actions, .dk-callout):not(HIDDEN) ~ :is(.dk-field, .dk-field-intro, .dk-fields, .dk-actions, .dk-callout):not(HIDDEN)':
        PASSES,
    // The steps that differ, each from the piece in sight before, over one out of sight between.
    ':is(:is(.dk-explainer, .dk-page, .dk-band, .dk-stack) > h1, .dk-table-title, :not(.dk-code-head) > .dk-code-title, .dk-code-head):not(HIDDEN) + :is(HIDDEN)':
        PASSES,
    ':is(:is(.dk-explainer, .dk-page, .dk-band, .dk-stack) > h1, .dk-table-title, :not(.dk-code-head) > .dk-code-title, .dk-code-head):not(HIDDEN) + :not(dialog, [popover])':
        PASSES,
    // A button right after a content page's or a band's section or group, or an app body's group,
    // over one piece out of sight between, drawn as a block so its step folds into the room under
    // them. It sets a display and no step, so whatever the page hides between moves no step.
    ':is(:is(.dk-page, .dk-band) > :is(section:not(.dk-band), .dk-sections), .dk-app-body > .dk-sections) + :is(HIDDEN)':
        PASSES,
    ':is(HIDDEN) + :is(.dk-button:not(.dk-button-full), .dk-hidden-until-focus:focus-within)':
        PASSES,
    ':is(:is(.dk-page, .dk-band) > :is(section:not(.dk-band), .dk-sections), .dk-app-body > .dk-sections) + :is(.dk-button:not(.dk-button-full), .dk-hidden-until-focus:focus-within)':
        'a section or a group and the button right after it, the section needing no guard, since a section the browser does not draw leaves the fold to the boxes it does',
    ':is(h2, h3):not(HIDDEN) + :is(HIDDEN)': PASSES,
    ':is(h2, h3):not(HIDDEN) + .dk-sections': PASSES,
    ':is(h2, h3):not(HIDDEN) + section': PASSES,
    ':is(h2, h3):not(HIDDEN) + :not(dialog, [popover])': PASSES,
    'h2:not(HIDDEN) + :is(HIDDEN)': PASSES,
    'h2:not(HIDDEN) + :not(dialog, [popover])': PASSES,
    'h3:not(HIDDEN) + :is(HIDDEN)': PASSES,
    'h3:not(HIDDEN) + :not(dialog, [popover])': PASSES,
    '.dk-field-intro:not(HIDDEN) + :is(HIDDEN)': PASSES,
    '.dk-field-intro:not(HIDDEN) + .dk-field': PASSES,
    '.dk-explainer-number:not(HIDDEN) + :is(HIDDEN)': PASSES,
    '.dk-explainer-number:not(HIDDEN) + h2': PASSES,
    ':is(.dk-eyebrow, .dk-breadcrumb):not(HIDDEN) + :is(HIDDEN)': PASSES,
    ':is(.dk-eyebrow, .dk-breadcrumb):not(HIDDEN) + :is(h1, h2, h3, h4, h5, h6, :is(header, .dk-split, .dk-stack):not(.dk-panel, .dk-band):has(> :is(h1, h2, h3, h4, h5, h6):nth-child(1 of :not(HIDDEN))))':
        PASSES,
    ':is(HIDDEN) + :not(dialog, [popover])': PASSES,
    ':is(HIDDEN) + .dk-sections': PASSES,
    ':is(HIDDEN) + section': PASSES,
    ':is(HIDDEN) + .dk-field': PASSES,
    ':is(HIDDEN) + h2': PASSES,
    ':is(HIDDEN) + :is(h1, h2, h3, h4, h5, h6, :is(header, .dk-split, .dk-stack):not(.dk-panel, .dk-band):has(> :is(h1, h2, h3, h4, h5, h6):nth-child(1 of :not(HIDDEN))))':
        PASSES,
    // A first or last piece in sight: the footer's text, a table's edge cells, a dock's pair, the
    // room kept for a toast and the heading that opens a row under a trail. The rule between rows
    // passes over a hidden row. One that is a selector's last part names its parent again there.
    // The bare two stand in the footer's :not() and reach on to a tab at a flush row's end.
    ':nth-child(1 of :not(HIDDEN))': PASSES,
    ':where(.dk-tabs-flush > *):nth-child(1 of :not(HIDDEN))': PASSES,
    ':where(.dk-tabs-flush > *):nth-last-child(1 of :not(HIDDEN))': PASSES,
    ':where(.dk-app-body > *):nth-last-child(1 of :not(HIDDEN))': PASSES,
    ':where(.dk-app-dock-inline > *):nth-child(1 of :not(HIDDEN))': PASSES,
    ':where(.dk-app-dock-inline > *):nth-last-child(1 of :not(HIDDEN))': PASSES,
    ':where(main > *):nth-last-child(1 of :not(HIDDEN))': PASSES,
    ':where(:is(.dk-page, .dk-explainer) > *):nth-last-child(1 of :not(HIDDEN))': PASSES,
    ':is(h1, h2, h3, h4, h5, h6):nth-child(1 of :not(HIDDEN))': PASSES,
    ':nth-last-child(1 of :not(HIDDEN))': PASSES,
    // An explainer that ends a page's main.
    '.dk-explainer:nth-last-child(1 of :not(HIDDEN))': PASSES,
    // The same explainer and a page's last piece on paper, a band keeping its own room there.
    '.dk-explainer:nth-last-child(1 of :not(PRINT_HIDDEN))': PASSES,
    ':where(:is(.dk-page, .dk-explainer) > *):nth-last-child(1 of :not(PRINT_HIDDEN)):not(.dk-page > .dk-band)':
        PASSES,
    // A dock's main action that holds its words in a label.
    ':where(.dk-app-dock-inline > *):nth-last-child(1 of :not(HIDDEN)):has(> .dk-button-label)':
        PASSES,
    ':is(th, td):nth-child(1 of :not(HIDDEN))': PASSES,
    ':is(th, td):nth-last-child(1 of :not(HIDDEN))': PASSES,
    'li:not(HIDDEN) ~ li': PASSES,
    // The rule between a description list's pairs, from any pair in sight before.
    'div:not(HIDDEN) ~ div:not(HIDDEN)': PASSES,
    // The slash and the room before a breadcrumb's item in sight, from any item in sight before.
    'li:is(:not(HIDDEN), .dk-hidden-until-focus:focus-within) ~ li:is(:not(HIDDEN), .dk-hidden-until-focus:focus-within)':
        PASSES,
    // The button grid's counts of its keys, each matched by a key in sight at that place and none
    // past it, so a key out of sight leaves the columns as they were.
    ':nth-child(4 of :not(HIDDEN))': PASSES,
    ':nth-child(5 of :not(HIDDEN))': PASSES,
    ':nth-child(6 of :not(HIDDEN))': PASSES,
    ':nth-child(7 of :not(HIDDEN))': PASSES,
    ':nth-child(8 of :not(HIDDEN))': PASSES,
    ':nth-child(9 of :not(HIDDEN))': PASSES,
    ':nth-child(10 of :not(HIDDEN))': PASSES,
    ':nth-child(11 of :not(HIDDEN))': PASSES,
    ':nth-child(12 of :not(HIDDEN))': PASSES,
    ':nth-child(13 of :not(HIDDEN))': PASSES,
    // A hero's parts from 48rem, each counted among the pieces in sight, with a script, a style, a
    // template or a link not counted either, so none of them leaves a hero of two parts otherwise,
    // nor gives a hero of words alone a second part.
    ':where(.dk-band-hero > *):nth-child(2 of :not(HERO_HIDDEN)):nth-last-child(n + 2 of :not(HERO_HIDDEN))':
        PASSES,
    ':where(.dk-band-hero > *):nth-child(1 of :not(HERO_HIDDEN)):nth-last-child(n + 3 of :not(HERO_HIDDEN))':
        PASSES,
    '.dk-stack:nth-child(1 of :not(HERO_WORDS_HIDDEN)):nth-last-child(1 of :not(HERO_WORDS_HIDDEN))':
        PASSES,
    ':where(.dk-band-hero > *):nth-child(3 of :not(HERO_HIDDEN))': PASSES,
    // A `~` that reaches past anything between.
    ':has(~ .dk-tabbar:not([hidden])': ANYTHING,
    ':is(.dk-app, .dk-tabbar-page):not(.dk-picture, .dk-picture *) ~ .dk-dialog': ANYTHING,
    ':has(~ :is(.dk-app, .dk-tabbar-page):not(.dk-picture, .dk-picture *)': ANYTHING,
    // The scrim a leaving dialog drops as a dialog before or after it opens.
    '.dk-dialog:modal ~ .dk-dialog:not([open])': ANYTHING,
    ':has(~ .dk-dialog:modal': ANYTHING,
    ':is(.dk-field, .dk-fields) ~ .dk-callout': ANYTHING,
    ':has(~ :is(.dk-field, .dk-fields)': ANYTHING,
    ':is(.dk-choice, .dk-choices) ~ .dk-field-hint': ANYTHING,
    ':has(~ .dk-app-tabs': ANYTHING,
    ':has(~ .dk-app-dock': ANYTHING,
    '~ .dk-app-tabs': ANYTHING,
    ':has(~ .dk-close': ANYTHING,
    ':has(~ nav': ANYTHING,
    '.dk-tabs ~ .dk-copy': ANYTHING,
    // The room a content page's section keeps under it while any piece in sight follows, which
    // folds into the next piece's own step, so the nearest piece in sight takes it.
    ':has(~ :not(HIDDEN):not(script, style, template, link)': ANYTHING,
    // The same room on paper, which a section keeps only while a piece that prints follows it.
    ':has(~ :not(PRINT_HIDDEN):not(script, style, template, link)': ANYTHING,
    // A link back after a page's list, in a section or in the page, which the test below holds to
    // the link back alone.
    '.dk-contents ~ *': ANYTHING,
    '.dk-contents ~ .dk-contents-back:not(:focus-within)': ANYTHING,
    // Pieces written together, with nothing between, or whose rule sets nothing a piece between
    // could move.
    '* + *': "a hero's pieces, each set to no margin, which nothing between can change",
    'input + span': "a choice's box and the words the reference writes right after it",
    ".dk-choice-words + :not(HIDDEN):not([type='hidden'])":
        "a choice's words and the mark a page writes right after them, a piece out of sight there never counting as one",
    'input:checked + span': "a theme switch's box and the word the kit writes right after it",
    'input:not(:checked) + span': "a theme switch's box and the word the kit writes right after it",
    'input:focus-visible + span': "a theme switch's box and the word the kit writes right after it",
    'input:checked:focus-visible + span':
        "a theme switch's box and the word the kit writes right after it",
    ".dk-theme-switch-button[aria-expanded='true'] + .dk-theme-switch-choices":
        "the switch's button and the choices the kit writes right after it",
    ':has(+ .dk-popover:popover-open':
        'a button and the panel the reference writes right after it, which opens under it',
    '.dk-app-title + *': "an app bar's title and the action the reference writes right after it",
    ':has(+ .dk-row-sign': "a row's figure and the sign the kit writes right after it",
    '.dk-row-figure + .dk-row-sign': "a row's figure and the sign the kit writes right after it",
    '.dk-callout-body:empty:not(HIDDEN) + :is(.dk-callout-detail, .dk-callout-actions)':
        "a callout's empty message and the part the kit writes right after it, a message out of sight taking no row",
    ':has(+ .dk-close': 'the title and the Close the reference writes right after it',
};

/**
 * The pieces the browser draws out of the flow, which the flow's steps never land on, so a modal or
 * a popover keeps the place the browser gives it.
 */
const DRAWN_APART = 'dialog, [popover]';

/** Each list in a :not() or an :is() that names a piece out of sight among others. */
const hiddenListsOf = (selector: string): string[] => {
    const text = selector.replace(/\s+/g, ' ');
    const found: string[] = [];
    for (const { index } of text.matchAll(/:(?:not|is)\(/g)) {
        const open = text.indexOf('(', index);
        const members = split(text.slice(open + 1, closing(text, open)));
        if (
            members.length > 1 &&
            members.some((member) =>
                [
                    '.dk-visually-hidden',
                    '.dk-hidden-until-focus:not(:focus)',
                    '[hidden]',
                    "[hidden]:not([hidden='until-found' i])",
                    '[data-empty]',
                    '.dk-callout[data-empty]',
                    'dialog',
                ].includes(member)
            )
        )
            found.push(members.join(', '));
    }
    return found;
};

/** Each rule of a source sheet, read unfilled, that writes out the list it should name. */
const writtenOut = (sheet: string, css: string): string[] =>
    selectorsOf(css)
        .filter((selector) => selector.includes(HIDDEN))
        .map((selector) => `${sheet}: ${selector}`);

/**
 * What a sheet gets wrong of the places it reaches a neighbor: each place not in the list, and
 * each list of pieces out of sight spelled other than HIDDEN, DRAWN_APART where a step lands on no
 * piece the browser draws apart, PRINT_HIDDEN on paper, or HERO_HIDDEN or HERO_WORDS_HIDDEN in a
 * hero's rule.
 */
const neighborProblems = (css: string): string[] => {
    const selectors = selectorsOf(css);
    return [
        ...selectors
            .flatMap(neighborsOf)
            .filter((place) => !(place in NEIGHBORS))
            .map((place) => `not listed: ${place}`),
        ...selectors
            .flatMap((selector) =>
                hiddenListsOf(selector).filter(
                    (list) =>
                        list !== HIDDEN &&
                        list !== DRAWN_APART &&
                        list !== PRINT_HIDDEN &&
                        !(
                            [HERO_HIDDEN, HERO_WORDS_HIDDEN].includes(list) &&
                            selector.includes('.dk-band-hero')
                        )
                )
            )
            .map((list) => `spelled otherwise: ${list}`),
    ];
};

/**
 * Each selector that reaches past a page's list to anything but a link back, since its place in
 * the list above names any element after the list.
 */
const pastContents = (css: string): string[] =>
    selectorsOf(css).filter((selector) =>
        [...selector.replace(/\s+/g, ' ').matchAll(/\.dk-contents ~ (?:\* )?([^\s,)]+)/g)].some(
            ([, target = '']) => !/^\.dk-contents-back\b/.test(target)
        )
    );

describe('neighbors', () => {
    const kit = sheets.map(sourceSheet).join('\n');

    it('reaches a neighbor or a first or last piece only at the places it lists', () => {
        expect(neighborProblems(kit)).toEqual([]);
        const places = new Set(selectorsOf(kit).flatMap(neighborsOf));
        expect(Object.keys(NEIGHBORS).filter((place) => !places.has(place))).toEqual([]);
    });

    it('names the list of pieces out of sight in the source, and writes it out by hand nowhere', () => {
        const written = sheets.map((name): [string, string] => [
            name,
            readFileSync(new URL(name, folder), 'utf8'),
        ]);
        // The headers spell the name too, and selectorsOf reads no comment.
        const naming = written.filter(([, css]) =>
            selectorsOf(css).some((selector) => selector.includes(NAME))
        );
        expect(naming.map(([name]) => name).sort()).toEqual(['components.css', 'tokens.css']);
        expect(written.flatMap(([name, css]) => writtenOut(name, css))).toEqual([]);
        const rule = `:where(.dk-stack > :not(${HIDDEN}, script) + p)`;
        expect(writtenOut('components.css', `${rule.replaceAll(', ', ',\n')} {}`)).toEqual([
            `components.css: ${rule}`,
        ]);
    });

    it("reaches past a page's list only to a link back", () => {
        expect(pastContents(kit)).toEqual([]);
        expect(pastContents(':where(.dk-page > .dk-contents ~ * p) { margin: 0; }')).toEqual([
            ':where(.dk-page > .dk-contents ~ * p)',
        ]);
    });

    it('passes over a piece out of sight wherever a place says it does', () => {
        for (const [place, why] of Object.entries(NEIGHBORS))
            if (why === PASSES) expect(place, place).toContain('HIDDEN');
    });

    it('steps no dialog, which the browser places in the middle of the screen once it opens', () => {
        for (const [place, why] of Object.entries(NEIGHBORS)) {
            const target = /[+~] (.*)$/.exec(place)?.[1];
            if (why === PASSES && target !== undefined)
                expect(target === '*' || target.startsWith(':not(:'), place).toBe(false);
        }
    });

    it('reads the count of an :nth-child() as a count, with no combinator in it', () => {
        expect(neighborsOf(':where(.dk-grid > :nth-child(2n + 1))')).toEqual([
            ':nth-child(2n + 1)',
        ]);
        expect(neighborsOf(':where(.dk-grid > :nth-last-child(-n + 2 of :not(HIDDEN)))')).toEqual([
            ':nth-last-child(-n + 2 of :not(HIDDEN))',
        ]);
    });

    it('fails a step added without its guard, and a list of pieces out of sight spelled otherwise', () => {
        expect(
            neighborProblems(`${kit}\n:where(.dk-stack > h2 + p) { margin-block-start: 0; }`)
        ).toEqual(['not listed: h2 + p']);
        expect(
            neighborProblems(`${kit}\n:where(.dk-stack > p:first-child) { margin: 0; }`)
        ).toEqual(['not listed: p:first-child']);
        expect(
            neighborProblems(
                `${kit}\n:where(.dk-stack > h3:not(${HIDDEN}) + *) { margin-block-start: 0; }`
            )
        ).toEqual([`not listed: h3:not(HIDDEN) + *`]);
        expect(
            neighborProblems(
                `${kit}\n:where(.dk-page > :not([hidden], .dk-visually-hidden) ~ *) { margin: 0; }`
            )
        ).toEqual([
            'not listed: :not([hidden], .dk-visually-hidden) ~ *',
            'spelled otherwise: [hidden], .dk-visually-hidden',
        ]);
    });

    it("copies the section step and a page's end onto paper with dk-hidden-in-print in the list, and hides the class on paper alone", () => {
        const rules = sheets.flatMap((name) => rulesOf(sourceSheet(name)));
        // Spaced and quoted as rulesOf reads a selector, so a list compares whole.
        const flat = (selector: string) =>
            selector
                .replace(/"[^"]*"|'[^']*'/g, "''")
                .replace(/\s+/g, ' ')
                .replace(/\( /g, '(')
                .replace(/ \)/g, ')');
        const onPaper = rules.filter(({ selector }) => flat(selector).includes(flat(PRINT_HIDDEN)));
        expect(onPaper.map(({ within }) => within.at(-1))).toEqual([
            '@media print',
            '@media print',
            '@media print',
        ]);
        const onScreen = new Set(
            rules
                .filter(({ within }) => !within.some((at) => at.startsWith('@media')))
                .map(({ selector }) => flat(selector))
        );
        // Each copy is its screen rule with the list on paper, the section step turned to the
        // section with no piece after it that prints, and a band in a content page left to its own
        // room.
        const screenOf = (selector: string) => {
            const listed = flat(selector).replaceAll(flat(PRINT_HIDDEN), flat(HIDDEN));
            return listed.includes(':not(:has(')
                ? listed.replace(':not(:has(', ':has(').slice(0, -1)
                : listed.replace(/\):not\(\.dk-page > \.dk-band\)\)$/, '))');
        };
        for (const { selector } of onPaper)
            expect(onScreen.has(screenOf(selector)), selector).toBe(true);
        const hiding = rules.filter(
            ({ selector }) =>
                selector.includes('.dk-hidden-in-print') &&
                !flat(selector).includes(flat(PRINT_HIDDEN))
        );
        expect(
            hiding.map(({ selector, body, within }) => [selector, body.trim(), within.at(-1)])
        ).toEqual([[':where(.dk-hidden-in-print)', 'display: none !important;', '@media print']]);
    });

    it('draws a button after a section or a group as a block after the very pieces that keep the room under them, on screen and on paper', () => {
        const tidy = (selector: string) =>
            selector.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')');
        const rules = rulesOf(sourceSheet('components.css')).map(({ selector, body }) => ({
            selector: tidy(selector),
            body: body.replace(/\s+/g, ' ').trim(),
        }));
        // What each branch of a rule's :where() names first, the pieces it draws or steps from.
        const anchors = (selector: string) =>
            split(selector.slice(':where('.length, -1)).map((branch) =>
                branch.slice(0, closing(branch, branch.indexOf('(')) + 1)
            );
        const ruled = (body: string) =>
            rules
                .filter((rule) => rule.body === body && rule.selector.includes('.dk-app-body >'))
                .map(({ selector }) => anchors(selector));
        const [room, ...more] = ruled('margin-block-end: var(--dk-space-7);').flat();
        expect(room).toBeDefined();
        expect(more).toEqual([]);
        expect(ruled('margin-block-end: 0;')).toEqual([[room]]);
        expect(ruled('display: flex; inline-size: fit-content;')).toEqual([[room, room]]);
    });

    it("fails a button grid's count of its keys in the tokens with its list spelled otherwise", () => {
        const count =
            /(:nth-child\(\s*4\s+of\s+:not\(\s*\.dk-visually-hidden,\s*)\.dk-hidden-until-focus:not\(:focus\),\s*/g;
        const tokens = sourceSheet('tokens.css');
        expect(tokens.match(count)).toHaveLength(1);
        const short = split(HIDDEN)
            .filter((entry) => entry !== '.dk-hidden-until-focus:not(:focus)')
            .join(', ');
        expect(neighborProblems(tokens.replace(count, '$1'))).toEqual([
            `not listed: :nth-child(4 of :not(${short}))`,
            `spelled otherwise: ${short}`,
        ]);
    });
});
