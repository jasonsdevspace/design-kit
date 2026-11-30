import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

import * as kit from 'design-kit-release/react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { elementOf } from '../../design-kit/examples/elements.js';
import { APP, CHROME, EXPLAINER, LAYOUTS } from '../../design-kit/examples/pieces.js';
import { CONTROLS } from '../../design-kit/examples/states.js';
import { BEHAVIORS, REACT } from './behavior.js';
import { OWN_PIECES } from './own-palette.js';

/*
 * The React the site shows beside each state, held to the version of the kit the site pins, since
 * the site shows it beside the markup that version draws. The kit's own test holds the same React
 * to its sources, so a change in the sources before a release fails one of the two.
 */

const shown = [...CONTROLS, ...APP, ...LAYOUTS, ...CHROME, OWN_PIECES]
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
});

/** Each behavior's React, as a module of its own beside this file, so it finds the site's React. */
const modules = new Map(
    BEHAVIORS.map((behavior, index) => [
        fileURLToPath(new URL(`behavior-${String(index)}.shown.tsx`, import.meta.url)),
        behavior,
    ])
);

describe('the React each behavior shows', () => {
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
            // The entry a page imports, as the React names it, is the version the site pins.
            paths: {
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

/** The pinned version's modules, which write the classes of the parts a component draws. */
const kitModules = new URL(
    'dist/',
    pathToFileURL(createRequire(import.meta.url).resolve('design-kit-release/package.json'))
);
const kitScripts = readdirSync(kitModules)
    .filter((file) => file.endsWith('.js'))
    .map((file) => readFileSync(new URL(file, kitModules), 'utf8'))
    .join('\n');

/** A name as written, not as a pattern. */
const literal = (name: string) => name.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Whether a sheet writes a rule for a class, its comments left out, so a class a comment only names
 * is not counted, and the name matched as written, not as a pattern.
 */
const styles = (sheet: string, name: string) =>
    new RegExp(`\\.${literal(name)}(?![\\w-])`).test(sheet.replaceAll(/\/\*[\s\S]*?\*\//g, ''));

/**
 * Whether the kit's modules write or find a class, as a stepper writes the classes of the buttons
 * and the words it draws, which no sheet styles by that name.
 */
const writes = (name: string) =>
    new RegExp(`(?<![\\w-])${literal(name)}(?![\\w-])`).test(kitScripts);

/** Every state a page of states shows, on every such page. */
const pagesOfStates = [
    ...CONTROLS,
    ...APP,
    ...LAYOUTS,
    ...CHROME,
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
                    !styles(kitSheets, name) && !writes(name) && !styles(state.css ?? '', name)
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
