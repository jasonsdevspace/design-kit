import { readdirSync, readFileSync } from 'node:fs';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { sourceSheet } from '../scripts/source-sheets.mjs';
import { complaintsOf, ENTRIES, type Shown } from './compile.js';
import { type Fence, FENCES } from './fences.js';
import { withoutComments } from './palette.js';

/*
 * The code the reference and the READMEs show, held to the package's sources. Each block is a
 * module of its own, as a reader copies one block and not those around it.
 */

/** Every node of a file. */
const nodesOf = (source: ts.SourceFile): ts.Node[] => {
    const found: ts.Node[] = [];
    const visit = (node: ts.Node): void => {
        found.push(node);
        ts.forEachChild(node, visit);
    };
    visit(source);
    return found;
};

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const parse = (file: string, text: string) =>
    ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);

/** The names of a page's values, which a block sees only where its opening comment names them. */
const PAGE_VALUES = nodesOf(parse('page-values.ts', read('page-values.ts')))
    .filter(ts.isVariableDeclaration)
    .map(({ name }) => name.getText());

/** The names a block's opening comment gives in backticks that the shared file declares. */
const listedBy = (code: string): string[] => {
    const comments = ts.getLeadingCommentRanges(code, 0) ?? [];
    const words = comments.map(({ pos, end }) => code.slice(pos, end)).join('\n');
    return PAGE_VALUES.filter((name) => words.includes(`\`${name}\``));
};

const at = ({ document, line }: Fence) => `${document}:${String(line)}`;

const isCode = (language: string): language is Shown['language'] =>
    ['tsx', 'ts', 'js'].includes(language);

const CODE = FENCES.flatMap(({ document, line, language, code }) => {
    if (!isCode(language)) return [];
    const listed = listedBy(code);
    const values = `import { ${listed.join(', ')} } from './page-values.js';\n`;
    return [
        {
            name: document,
            language,
            listed,
            // Moved down to its own line of the document, so the compiler counts lines as it does.
            code: `${'\n'.repeat(line - 1)}${code}${listed.length > 0 ? values : ''}`,
            written: code,
        },
    ];
});

/**
 * What a query finds, as a script that knows its own page's markup takes it: the kind the call
 * asks for, or else an element with what any of the kinds the blocks look up have.
 */
const QUERIES = `
type Found = HTMLDialogElement & HTMLInputElement & HTMLSelectElement;
interface ParentNode {
    querySelector<K extends keyof HTMLElementTagNameMap>(selectors: K): HTMLElementTagNameMap[K];
    querySelector<E extends Element = Found>(selectors: string): E;
    querySelectorAll<E extends Element = Found>(selectors: string): NodeListOf<E>;
}
interface Element {
    closest<E extends Element = Found>(selectors: string): E;
}
`;

describe('the code the reference and the READMEs show', () => {
    it('is in a language the checks below read, or a command', () => {
        const read = new Set(['tsx', 'ts', 'js', 'html', 'css', 'sh', 'bash']);
        const others = FENCES.filter(({ language }) => !read.has(language));
        expect(others.map((fence) => `${at(fence)}: ${fence.language}`)).toEqual([]);
        expect(new Set(CODE.map(({ language }) => language))).toEqual(new Set(['tsx', 'ts', 'js']));
    });

    it('compiles against the sources in React and TypeScript', () => {
        const typed = CODE.filter(({ language }) => language !== 'js');
        // The sheet the README's Vite page has of its own.
        const declarations = "declare module '*/style.css';";
        expect(complaintsOf(typed, { declarations })).toEqual([]);
    });

    it('compiles against the sources in plain JavaScript, its option names and calls included', () => {
        const plain = CODE.filter(({ language }) => language === 'js');
        const complaints = complaintsOf(plain, {
            declarations: QUERIES,
            // A page's script writes no types, and knows its own markup is there.
            noImplicitAny: false,
            strictNullChecks: false,
            exactOptionalPropertyTypes: false,
        });
        expect(complaints).toEqual([]);
    });

    it('names only entries the package exports, its sheets included', () => {
        const strays = FENCES.flatMap((fence) =>
            [...fence.code.matchAll(/(?<=['"])@jasonsdevspace\/design-kit[^'"]*/g)]
                .filter(([entry]) => !ENTRIES.includes(entry))
                .map(([entry]) => `${at(fence)}: ${entry}`)
        );
        expect(strays).toEqual([]);
    });

    it('uses every value the shared file declares for a page', () => {
        const used = new Set(
            CODE.flatMap(({ listed, written }) => {
                const names = nodesOf(parse('block.tsx', written)).filter(ts.isIdentifier);
                return listed.filter((name) => names.some(({ text }) => text === name));
            })
        );
        expect(PAGE_VALUES.filter((name) => !used.has(name))).toEqual([]);
    });
});

/** A class or a property of design-kit's, a working one of its own included. */
const NAMES = /(?<![\w-])(?:--_?)?dk-[\w-]+/g;

const src = new URL('../src/', import.meta.url);

/** Each class and property the sheets style, set or read. */
const styled = readdirSync(src)
    .filter((file) => file.endsWith('.css'))
    .flatMap((file) => [
        ...withoutComments(sourceSheet(file)).matchAll(/(?<=\.)dk-[\w-]+|--dk-[\w-]+/g),
    ])
    .map(([name]) => name);

/**
 * Each class and property a control or a component writes or looks for, from its strings alone, so
 * a name in a comment is not one. An event's name is a string too, but no class.
 */
const written = readdirSync(src)
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .flatMap((file) => nodesOf(parse(file, readFileSync(new URL(file, src), 'utf8'))))
    .filter(
        (node) =>
            (ts.isStringLiteral(node) || ts.isTemplateLiteralToken(node)) &&
            !ts.isNewExpression(node.parent) &&
            !ts.isPropertySignature(node.parent)
    )
    .flatMap((node) => node.getText().match(NAMES) ?? []);

/** The names a page may write, so no working one and no start of a name built in a template. */
const KNOWN = new Set([...styled, ...written].filter((name) => !/^--_|-$/.test(name)));

/** The names in a block, but for an event's where it is listened for and a class in a template. */
const namesIn = (code: string) =>
    [...code.matchAll(NAMES)].filter(
        ({ 0: name, index }) =>
            !/(?:add|remove)EventListener\(\s*'$/.test(code.slice(0, index)) &&
            !code.startsWith('${', index + name.length)
    );

describe('the classes and properties the reference and the READMEs show', () => {
    it("are the sheets', or ones a control or a component writes or reads", () => {
        const strays = FENCES.flatMap(({ document, line, code }) =>
            namesIn(code)
                .filter(([name]) => !KNOWN.has(name))
                .map(({ 0: name, index }) => {
                    const below = code.slice(0, index).split('\n').length - 1;
                    return `${document}:${String(line + below)}: ${name}`;
                })
        );
        expect(strays).toEqual([]);
    });
});
