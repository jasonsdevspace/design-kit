import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

import * as kit from 'design-kit-release/react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import {
    elementOf,
    HIDDEN_UNTIL_ATTACHED,
    hiddenUntilAttached,
    isModule,
    unattached,
} from '../../design-kit/examples/elements.js';
import { APP, CHROME, EXPLAINER, LAYOUTS, SKIP_LINK } from '../../design-kit/examples/pieces.js';
import { CONTROLS } from '../../design-kit/examples/states.js';
import { BEHAVIORS, REACT } from './behavior.js';
import { OWN_PIECES } from './own-palette.js';

/** The package a page imports the kit from, as the React shown names it. */
const PACKAGE = REACT.replace(/\/react$/, '');

/*
 * The React the site shows beside each state, held to the version of the kit the site pins, since
 * the site shows it beside the markup that version draws. The kit's own test holds the same React
 * to its sources, so a change in the sources before a release fails one of the two.
 */

const shown = [...CONTROLS, ...APP, ...LAYOUTS, ...CHROME, SKIP_LINK, OWN_PIECES]
    .flatMap((control) => control.states)
    .filter((state) => state.react !== undefined);

describe('the React each state shows', () => {
    it('draws what the pinned version draws for the state', () => {
        expect(shown.length).toBeGreaterThan(0);
        for (const state of shown) {
            expect(renderToStaticMarkup(elementOf(state.react ?? '', kit)), state.name).toBe(
                renderToStaticMarkup(state.draw(kit, (name) => name))
            );
        }
    });

    it('attaches each piece it draws that the kit keeps hidden until it is attached', () => {
        // The pieces are read from the kit's sources, so a piece that starts waiting for its
        // attach function before a release is held here as soon as it does.
        const pieces = hiddenUntilAttached();
        expect(Object.fromEntries(pieces)).toMatchObject(HIDDEN_UNTIL_ATTACHED);
        for (const state of shown) {
            expect(unattached(state.react ?? '', pieces), state.name).toEqual([]);
        }
    });
});

/**
 * Each behavior's React, and each state's that is a module, as a module of its own beside this
 * file, so it finds the site's React.
 */
const modules = new Map(
    [...BEHAVIORS, ...shown.filter((state) => isModule(state.react ?? ''))].map((shows, index) => [
        fileURLToPath(new URL(`shown-${String(index)}.shown.tsx`, import.meta.url)),
        { name: shows.name, react: shows.react ?? '' },
    ])
);

describe('the React each behavior and each state of a module shows', () => {
    it('type-checks against the pinned version, its imports from the package included', () => {
        const options: ts.CompilerOptions = {
            strict: true,
            noEmit: true,
            noUncheckedIndexedAccess: true,
            skipLibCheck: true,
            jsx: ts.JsxEmit.ReactJSX,
            module: ts.ModuleKind.ESNext,
            moduleResolution: ts.ModuleResolutionKind.Bundler,
            target: ts.ScriptTarget.ES2022,
            lib: ['lib.es2023.d.ts', 'lib.dom.d.ts'],
            types: [],
            // The entries a page imports, as the React names them, are the version the site pins.
            paths: {
                [`${PACKAGE}/controls`]: [
                    fileURLToPath(
                        new URL(
                            'dist/controls.d.ts',
                            pathToFileURL(
                                createRequire(import.meta.url).resolve(
                                    'design-kit-release/package.json'
                                )
                            )
                        )
                    ),
                ],
                [REACT]: [
                    fileURLToPath(
                        new URL(
                            'dist/react.d.ts',
                            pathToFileURL(
                                createRequire(import.meta.url).resolve(
                                    'design-kit-release/package.json'
                                )
                            )
                        )
                    ),
                ],
            },
        };
        const host = ts.createCompilerHost(options);
        const read = host.readFile.bind(host);
        const exists = host.fileExists.bind(host);
        const sourceOf = host.getSourceFile.bind(host);
        host.readFile = (file) => modules.get(file)?.react ?? read(file);
        host.fileExists = (file) => modules.has(file) || exists(file);
        host.getSourceFile = (file, language) => {
            const behavior = modules.get(file);
            return behavior === undefined
                ? sourceOf(file, language)
                : ts.createSourceFile(file, behavior.react, language, true, ts.ScriptKind.TSX);
        };
        const program = ts.createProgram([...modules.keys()], options, host);
        const errors = ts.getPreEmitDiagnostics(program).map((diagnostic) => {
            const behavior = diagnostic.file && modules.get(diagnostic.file.fileName);
            const words = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
            return `${behavior?.name ?? diagnostic.file?.fileName ?? ''}: ${words}`;
        });
        expect(modules.size).toBeGreaterThan(0);
        expect(errors).toEqual([]);
    });
});

/** The pinned version's sheets, as a page that loads the kit loads them. */
const kitSheets = ['tokens.css', 'base.css', 'components.css']
    .map((sheet) =>
        readFileSync(createRequire(import.meta.url).resolve(`design-kit-release/${sheet}`), 'utf8')
    )
    .join('\n');
const siteSheet = readFileSync(new URL('site.css', import.meta.url), 'utf8');

/**
 * The kit's class names the pinned version's modules write in their strings, such as the classes
 * a stepper gives the buttons and the words it draws, which no sheet styles by that name. Each
 * module is parsed, so a name in a comment or an identifier is not counted, only one in a string
 * or a template's text, and only a name the kit's prefix starts.
 */
const kitModules = new URL(
    'dist/',
    pathToFileURL(createRequire(import.meta.url).resolve('design-kit-release/package.json'))
);
const written = new Set(
    readdirSync(kitModules)
        .filter((file) => file.endsWith('.js'))
        .flatMap((file) => {
            const source = ts.createSourceFile(
                file,
                readFileSync(new URL(file, kitModules), 'utf8'),
                ts.ScriptTarget.Latest,
                true,
                ts.ScriptKind.JS
            );
            const texts: string[] = [];
            const visit = (node: ts.Node): void => {
                if (
                    ts.isStringLiteral(node) ||
                    ts.isNoSubstitutionTemplateLiteral(node) ||
                    ts.isTemplateHead(node) ||
                    ts.isTemplateMiddle(node) ||
                    ts.isTemplateTail(node)
                ) {
                    texts.push(node.text);
                }
                ts.forEachChild(node, visit);
            };
            visit(source);
            return texts.flatMap((text) =>
                [...text.matchAll(/(?<![\w-])dk-[\w-]+/g)].map((match) => match[0])
            );
        })
);

/** A name as written, not as a pattern. */
const literal = (name: string) => name.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Whether a sheet writes a rule for a class, its comments left out, so a class a comment only names
 * is not counted, and the name matched as written, not as a pattern.
 */
const styles = (sheet: string, name: string) =>
    new RegExp(`\\.${literal(name)}(?![\\w-])`).test(sheet.replaceAll(/\/\*[\s\S]*?\*\//g, ''));

/** Every state a page of states shows, on every such page. */
const pagesOfStates = [
    ...CONTROLS,
    ...APP,
    ...LAYOUTS,
    ...CHROME,
    SKIP_LINK,
    ...EXPLAINER,
    OWN_PIECES,
].flatMap((control) => control.states);

describe('the classes each state shows', () => {
    it('are the kit’s or written in the rule shown with the state, never the site’s own', () => {
        expect(pagesOfStates.length).toBeGreaterThan(0);
        // Each state's strays, gathered before the one check, so a failure names every state.
        const strays = pagesOfStates.flatMap((state) => {
            const markup = renderToStaticMarkup(state.draw(kit, (name) => name));
            const names = [...markup.matchAll(/ class="([^"]*)"/g)].flatMap(
                (match) => match[1]?.split(/\s+/).filter((name) => name !== '') ?? []
            );
            const missing = names.filter(
                (name) =>
                    !styles(kitSheets, name) && !written.has(name) && !styles(state.css ?? '', name)
            );
            return missing.length === 0 ? [] : [`${state.name}: ${missing.join(' ')}`];
        });
        expect(strays).toEqual([]);
    });

    it('draw the rule each shows as the site’s picture of it draws it', () => {
        const shown = pagesOfStates.filter((state) => state.css !== undefined);
        expect(shown.length).toBeGreaterThan(0);
        for (const state of shown) expect(siteSheet, state.name).toContain(state.css);
    });
});
