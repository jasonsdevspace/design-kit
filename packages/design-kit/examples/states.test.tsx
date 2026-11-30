import { readFileSync } from 'node:fs';

import { format, resolveConfig } from 'prettier';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import * as kit from '../src/react.js';
import { elementOf } from './elements.js';
import { bands, contentPage } from './examples.js';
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
            const laid = await format(`${state.react ?? ''};`, { ...config, parser: 'typescript' });
            expect(state.react, state.name).toBe(laid.trimEnd().replace(/;$/, ''));
        }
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

    it('import nothing of the kit but its types', () => {
        for (const module of ['states.tsx', 'pieces.tsx']) {
            const source = readFileSync(new URL(module, import.meta.url), 'utf8');
            // Every import, however it is wrapped: React's types, and the kit's by any path or
            // name.
            const imports = [...source.matchAll(/^import\s+([\s\S]*?)\s+from\s+'([^']+)';/gm)];
            const fromKit = imports.filter(([, , from]) => from !== 'react');
            expect(fromKit.length, module).toBeGreaterThan(0);
            expect(
                fromKit.filter(([, what]) => !what?.startsWith('type ')),
                module
            ).toEqual([]);
        }
    });
});
