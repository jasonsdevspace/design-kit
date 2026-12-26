import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { format, resolveConfig } from 'prettier';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import * as controls from '../src/controls.js';
import * as kit from '../src/react.js';
import {
    elementOf,
    HIDDEN_UNTIL_ATTACHED,
    hiddenUntilAttached,
    isModule,
    unattached,
} from './elements.js';
import { bands, contentPage, EXAMPLES } from './examples.js';
import { reactExporting } from './fences.js';
import { APP, asWritten, CHROME, EXPLAINER, LAYOUTS, SKIP_LINK } from './pieces.js';
import { CONTROLS } from './states.js';

/*
 * The states a page shows, of the controls, an app's pieces, the layouts, the page chrome, the skip
 * link's code and an explainer's pieces, drawn from the kit's sources: each one draws the attribute
 * the page prints under it, and the modules take their components rather than importing them, so a
 * page can draw the states from the version of the kit it pins.
 */

const states = [...CONTROLS, ...APP, ...LAYOUTS, ...CHROME, SKIP_LINK, ...EXPLAINER].flatMap(
    (control) => control.states
);

/** An attribute React writes in the case JSX spells it, by the name HTML gives it. */
const REACT_CASE: Readonly<Record<string, string>> = { readonly: 'readOnly' };

describe('the states a page shows', () => {
    it('each draw the attribute printed under them', () => {
        expect(states.length).toBeGreaterThan(0);
        for (const state of states) {
            const markup = renderToStaticMarkup(state.draw(kit, asWritten));
            // An attribute with a value is found whole, its closing quote included, and one with
            // none by its own name where an attribute's name stands in a tag, with every quoted
            // value emptied first, so neither the end of another name such as aria-disabled, a
            // word of the text nor a word inside another attribute's value passes, in the case
            // HTML writes it or the one React writes.
            const names = [state.attribute, REACT_CASE[state.attribute]].filter(Boolean);
            const tags = markup.replaceAll(/"[^"]*"/g, '""');
            const drawn = state.attribute.includes('=')
                ? markup.includes(` ${state.attribute}`)
                : new RegExp(`<[^>]*\\s(${names.join('|')})(=""|[\\s/>])`).test(tags);
            expect(drawn, `${state.name}: ${state.attribute}`).toBe(true);
        }
    });

    it('draw what the React shown beside them draws', () => {
        const shown = states.filter((state) => state.react !== undefined);
        expect(shown.length).toBeGreaterThan(0);
        for (const state of shown) {
            expect(renderToStaticMarkup(elementOf(state.react ?? '', kit)), state.name).toBe(
                renderToStaticMarkup(state.draw(kit, asWritten))
            );
        }
    });

    it('show their React laid out as the repository lays out code', async () => {
        const config = (await resolveConfig(import.meta.filename)) ?? {};
        for (const state of states.filter((each) => each.react !== undefined)) {
            const react = state.react ?? '';
            // A module ends its own statements, where one element is laid out as a statement.
            if (isModule(react)) {
                const laid = await format(react, { ...config, parser: 'typescript' });
                expect(react, state.name).toBe(laid.trimEnd());
                continue;
            }
            const laid = await format(`${react};`, { ...config, parser: 'typescript' });
            expect(state.react, state.name).toBe(laid.trimEnd().replace(/;$/, ''));
        }
    });

    it('show their plain JavaScript laid out as the repository lays out code', async () => {
        const config = (await resolveConfig(import.meta.filename)) ?? {};
        const shown = states.flatMap(({ name, js }) => (js === undefined ? [] : [{ name, js }]));
        expect(shown.length).toBeGreaterThan(0);
        for (const { name, js } of shown) {
            const laid = await format(js, { ...config, parser: 'babel' });
            expect(js, name).toBe(laid.trimEnd());
        }
    });

    it('attach each piece their React draws that the kit keeps hidden until it is attached', () => {
        // Such a piece draws nothing until it is attached, so React copied without the attach
        // shows an empty place where the live copy shows the piece.
        const pieces = hiddenUntilAttached();
        expect(Object.fromEntries(pieces)).toMatchObject(HIDDEN_UNTIL_ATTACHED);
        for (const [piece, attach] of pieces) {
            expect(controls, `${piece}: ${attach}`).toHaveProperty(attach);
        }
        const drawing = states.filter((state) =>
            [...pieces.keys()].some((piece) => state.react?.includes(`<${piece}`))
        );
        expect(drawing.length).toBeGreaterThan(0);
        for (const state of drawing) {
            expect(unattached(state.react ?? '', pieces), state.name).toEqual([]);
        }
    });

    it("and the reference's attached pieces show React that type-checks against the sources", () => {
        const modules = [
            ...states.flatMap(({ name, react = '' }) => (isModule(react) ? [{ name, react }] : [])),
            ...['EndGame', 'Rounds', 'Code', 'Install', 'Strategies'].map((name) => ({
                name: `the reference's ${name}`,
                react: reactExporting(name),
            })),
        ];
        const shown = new Map(
            modules.map((each, index) => [
                fileURLToPath(new URL(`state-${String(index)}.shown.tsx`, import.meta.url)),
                each,
            ])
        );
        const source = (name: string) => fileURLToPath(new URL(`../src/${name}`, import.meta.url));
        const options: ts.CompilerOptions = {
            strict: true,
            exactOptionalPropertyTypes: true,
            noEmit: true,
            noUncheckedIndexedAccess: true,
            skipLibCheck: true,
            jsx: ts.JsxEmit.ReactJSX,
            module: ts.ModuleKind.ESNext,
            moduleResolution: ts.ModuleResolutionKind.Bundler,
            allowImportingTsExtensions: true,
            target: ts.ScriptTarget.ES2022,
            lib: ['lib.es2023.d.ts', 'lib.dom.d.ts'],
            types: [],
            // The entries a page imports, as the React names them, are the sources.
            paths: {
                '@jasonsdevspace/design-kit/react': [source('react.tsx')],
                '@jasonsdevspace/design-kit/controls': [source('controls.ts')],
            },
        };
        const host = ts.createCompilerHost(options);
        const read = host.readFile.bind(host);
        const exists = host.fileExists.bind(host);
        const sourceOf = host.getSourceFile.bind(host);
        host.readFile = (file) => shown.get(file)?.react ?? read(file);
        host.fileExists = (file) => shown.has(file) || exists(file);
        host.getSourceFile = (file, language) => {
            const state = shown.get(file);
            return state === undefined
                ? sourceOf(file, language)
                : ts.createSourceFile(file, state.react, language, true, ts.ScriptKind.TSX);
        };
        const program = ts.createProgram([...shown.keys()], options, host);
        const errors = ts.getPreEmitDiagnostics(program).map((diagnostic) => {
            const state = diagnostic.file && shown.get(diagnostic.file.fileName);
            const words = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
            return `${state?.name ?? diagnostic.file?.fileName ?? ''}: ${words}`;
        });
        expect(errors).toEqual([]);
    });

    it('drawn alone are one live state each', () => {
        const alone = [...CONTROLS, ...APP, ...LAYOUTS, ...CHROME, ...EXPLAINER].filter(
            (control) => control.alone === true
        );
        expect(alone.length).toBeGreaterThan(0);
        for (const control of alone) {
            expect(control.states, control.name).toHaveLength(1);
            expect(control.pictured, control.name).toBeUndefined();
            expect(
                control.states.filter((state) => state.pictured),
                control.name
            ).toEqual([]);
        }
    });

    it('give each copy ids of its own', () => {
        // The live copy, the picture in the visitor's theme and the copy in the other theme, as
        // the site names their ids.
        const suffixes = ['', '-yours', '-other'];
        for (const state of states) {
            const ids = suffixes.flatMap((suffix) =>
                [
                    ...renderToStaticMarkup(state.draw(kit, (name) => `${name}${suffix}`)).matchAll(
                        / id="([^"]+)"/g
                    ),
                ].map((match) => match[1] ?? '')
            );
            expect(
                ids.filter((id, index) => ids.indexOf(id) !== index),
                state.name
            ).toEqual([]);
        }
    });

    it('write a pictured page in the main the reference writes it in', () => {
        // The opening tag of each pictured layout's code is the reference's own, so a page copied
        // from either holds its main content in one main the skip link lands on. The hint React
        // writes ahead of a picture is left out, as a page that shows the code leaves it out.
        const opening = (element: ReactElement) =>
            /^<[^>]*>/.exec(
                renderToStaticMarkup(element).replace(
                    /^(<link rel="preload" as="image"[^>]*\/>)+/,
                    ''
                )
            )?.[0];
        const pages: Readonly<Record<string, ReactElement>> = {
            'Content page': contentPage,
            'Picture beside its facts': contentPage,
            'Bands and a hero': bands,
            'Groups of sections': bands,
        };
        const pictured = LAYOUTS.flatMap((control) =>
            control.states
                .filter((state) => (control.pictured ?? state.pictured) === true)
                .map((state) => ({ control, state }))
        );
        expect([...new Set(pictured.map(({ control }) => control.name))].sort()).toEqual(
            Object.keys(pages).sort()
        );
        for (const { control, state } of pictured) {
            const reference = pages[control.name];
            if (reference === undefined) throw new Error(`no reference page for ${control.name}`);
            expect(opening(reference), control.name).toMatch(
                /^<main id="main-content" tabindex="-1"/
            );
            expect(opening(state.draw(kit, (name) => name, asWritten)), state.name).toBe(
                opening(reference)
            );
        }
    });

    it("draw the page numbers as the reference's row of page numbers writes them", () => {
        // The site pictures the reference's row of page numbers, so the two never drift apart.
        const state = CONTROLS.find(({ name }) => name === 'Buttons')?.states.find(
            ({ name }) => name === 'Page numbers, one the current page'
        );
        if (state === undefined) throw new Error('no state for the page numbers');
        expect(renderToStaticMarkup(state.draw(kit, asWritten, asWritten))).toBe(
            renderToStaticMarkup(EXAMPLES.pageNumbers)
        );
    });

    it('name a row of toggles that is one choice as a group, in the reference and on the site', () => {
        // A screen reader hears each toggle on its own, so the row's name says what the one
        // choice is of.
        const drawn = [
            ...Object.entries(EXAMPLES).map(
                ([name, element]) => [name, renderToStaticMarkup(element)] as const
            ),
            ...states.map(
                (state) => [state.name, renderToStaticMarkup(state.draw(kit, asWritten))] as const
            ),
        ];
        // Any element whose class list holds dk-tabs, up to the tag that closes it.
        const rows = drawn.flatMap(([name, markup]) =>
            [
                ...markup.matchAll(
                    /<(\w+)((?:\s[^>]*)?\sclass="(?:[^"]*\s)?dk-tabs(?:\s[^"]*)?"[^>]*)>(.*?)<\/\1>/gs
                ),
            ]
                .filter(([, , , inside = '']) => inside.includes('aria-pressed'))
                .map(([, , attributes = '']) => [name, attributes] as const)
        );
        expect(rows.map(([name]) => name).sort()).toEqual(['Toggles in a row, one on', 'tabs']);
        for (const [name, attributes] of rows) {
            expect(attributes, name).toMatch(/ role="group"/);
            expect(attributes, name).toMatch(/ aria-label="[^"]+"/);
        }
    });

    it("title a panel on the site a heading under the state's own", () => {
        // A state's name is an h3, so a panel's title in its copy is an h4 or a paragraph.
        for (const state of states) {
            const markup = renderToStaticMarkup(state.draw(kit, asWritten));
            expect(markup, state.name).not.toMatch(/<h[1-3] class="dk-panel-title"/);
        }
    });

    it('import nothing of the kit but its types', () => {
        for (const module of ['states.tsx', 'pieces.tsx']) {
            const source = ts.createSourceFile(
                module,
                readFileSync(new URL(module, import.meta.url), 'utf8'),
                ts.ScriptTarget.Latest,
                true
            );
            // Every import, however it is wrapped, as the parser reads it, so the imports a module
            // of React shown as text writes are not counted: React's types, and the kit's by any
            // path or name.
            const fromKit = source.statements
                .filter(ts.isImportDeclaration)
                .filter((statement) => statement.moduleSpecifier.getText() !== "'react'");
            expect(fromKit.length, module).toBeGreaterThan(0);
            expect(
                fromKit
                    .filter((statement) => statement.importClause?.isTypeOnly !== true)
                    .map((statement) => statement.getText()),
                module
            ).toEqual([]);
        }
    });
});

describe('the sections a page shows', () => {
    it('each say what the piece is and when to use it, in a sentence or two', () => {
        const sections = [...CONTROLS, ...APP, ...LAYOUTS, SKIP_LINK, ...CHROME, ...EXPLAINER];
        for (const { name, lead } of sections) {
            // A sentence ends at a stop followed by a space or the end, so a class or a number
            // such as 0.5rem never ends one.
            const sentences = lead.trim().split(/(?<=[.!?])\s+/);
            for (const sentence of sentences) expect(sentence, name).toMatch(/^[A-Z].*[.!?]$/s);
            expect(sentences.length, name).toBeLessThanOrEqual(2);
        }
    });
});
