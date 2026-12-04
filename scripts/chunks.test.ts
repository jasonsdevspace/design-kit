import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bundledOf, chunksOf, packagedOf } from './parts.mjs';

/*
 * The controls in parts a site's bundler can split, as record 13 has them: a site that loads one
 * piece's code on one page sends it to that page alone, while every page shares one copy of the
 * kit's state, and a page that imports the entry bare is sent nothing. Each check reads the package laid out as npm ships it, so a bundler reads the
 * manifest's `sideEffects` as it does in a page's install.
 */

/** The modules the parts share, which import nothing but each other. */
const SHARED = [
    'find.js',
    'focus.js',
    'frames-held.js',
    'line.js',
    'marks.js',
    'out-of-sight.js',
    'presses.js',
    'put-in.js',
    'request.js',
    'state.js',
    'teardown.js',
    'theme.js',
    'words.js',
];

/** The modules that add listeners as they load, which the package names in `sideEffects`. */
const LISTENING = ['state.js', 'presses.js'];

/** The modules that are not internal: the entry that gathers the parts, and the build's plugin. */
const OUTSIDE = ['controls.js', 'vite.js'];

/**
 * A page of a site: the names it imports, the module only it reaches, and a word only that module's
 * code holds, so its code is looked for too. The word is a string or a property's name, which a
 * minifier keeps where it renames the module's functions.
 */
type Page = { readonly names: readonly string[]; readonly own: string; readonly held: string };

/** Pages built together that must share none of each other's code. */
const APART: readonly { readonly page: Page; readonly beside: Page }[] = [
    {
        page: { names: ['attachForm'], own: 'dist/form.js', held: 'formnovalidate' },
        beside: { names: ['attachTable'], own: 'dist/table.js', held: 'sticky' },
    },
    {
        page: { names: ['attachBusy'], own: 'dist/busy.js', held: 'transitionDelay' },
        beside: { names: ['attachToast'], own: 'dist/toast.js', held: 'toastRows' },
    },
    {
        page: { names: ['moveFocus'], own: 'dist/request.js', held: 'fallbacks' },
        beside: { names: ['attachDialog'], own: 'dist/dialog.js', held: 'showModal' },
    },
];

/** The modules each module of a folder imports, by the import and export lines of its code. */
const importsIn = (folder: string): Map<string, string[]> =>
    new Map(
        readdirSync(folder)
            .filter((file) => file.endsWith('.js'))
            .map((file) => [
                file,
                [
                    ...readFileSync(join(folder, file), 'utf8').matchAll(
                        /^(?:import|export)\b[^;]*?['"]\.\/([\w-]+\.js)['"]/gms
                    ),
                ].map(([, imported]) => imported ?? ''),
            ])
    );

/** A cycle among the imports given, as the modules it passes through, or nothing. */
const cycleIn = (imports: ReadonlyMap<string, readonly string[]>): string[] | null => {
    const done = new Set<string>();
    const walk = (file: string, path: readonly string[]): string[] | null => {
        if (path.includes(file)) return [...path.slice(path.indexOf(file)), file];
        if (done.has(file)) return null;
        for (const next of imports.get(file) ?? []) {
            const found = walk(next, [...path, file]);
            if (found) return found;
        }
        done.add(file);
        return null;
    };
    for (const file of imports.keys()) {
        const found = walk(file, []);
        if (found) return found;
    }
    return null;
};

describe('the controls in parts', () => {
    let packaged = '';
    beforeAll(async () => {
        packaged = await packagedOf(
            fileURLToPath(new URL('../packages/design-kit', import.meta.url))
        );
    });
    afterAll(() => {
        rmSync(packaged, { recursive: true, force: true });
    });

    it.each(APART)(
        'send $page.names to its page alone, beside a page that imports $beside.names',
        async ({ page, beside }) => {
            const sent = await chunksOf(join(packaged, 'dist', 'controls.js'), [
                page.names,
                beside.names,
            ]);
            for (const [at, [one, other]] of (
                [
                    [page, beside],
                    [beside, page],
                ] as const
            ).entries()) {
                expect(sent[at]?.modules).toContain(one.own);
                expect(sent[at]?.modules).not.toContain(other.own);
                expect(sent[at]?.code).toContain(one.held);
                expect(sent[at]?.code).not.toContain(other.held);
            }
        },
        60_000
    );

    // Two pages that both ask for focus on arrival load one copy of the presses, in a chunk both
    // share, so a press is heard once by one set of listeners however a site splits its pages.
    it('hold the presses once in a chunk two pages that ask for arrival focus share', async () => {
        const sent = await chunksOf(join(packaged, 'dist', 'controls.js'), [
            ['focusOnArrival', 'attachTable'],
            ['focusOnArrival', 'attachForm'],
        ]);
        const holding = sent.map(({ chunks }) =>
            chunks.filter(({ modules }) => modules.includes('dist/presses.js'))
        );
        for (const chunks of holding) {
            expect(chunks).toHaveLength(1);
            expect(chunks[0]?.entry).toBe(false);
        }
        expect(holding[0]?.[0]?.file).toBe(holding[1]?.[0]?.file);
    }, 60_000);

    // The entry only gathers the parts, so a page that imports it bare adds no listener, and the
    // presses start only once a page imports what asks for focus on arrival.
    it('send nothing on a bare import', async () => {
        const [bare] = await chunksOf(join(packaged, 'dist', 'controls.js'), [[]]);
        expect(bare?.modules).toEqual([]);
        expect(bare?.code).toBe('');
    }, 60_000);

    it('send nothing for any other internal module imported bare', async () => {
        const internal = readdirSync(join(packaged, 'dist')).filter(
            (file) => file.endsWith('.js') && !OUTSIDE.includes(file) && !LISTENING.includes(file)
        );
        // The parts are there to read, and the state and the presses send their listeners, so the
        // check cannot pass on a package without the parts or with a measure that finds nothing
        // anywhere.
        expect(internal).toContain('form.js');
        expect(await bundledOf(join(packaged, 'dist', 'state.js'), [])).toContain(
            'visibilitychange'
        );
        expect(await bundledOf(join(packaged, 'dist', 'presses.js'), [])).toContain('focusout');
        for (const file of internal)
            expect(
                (await bundledOf(join(packaged, 'dist', file), [])).replace(
                    /^"use strict";\s*/,
                    ''
                ),
                file
            ).toBe('');
    }, 120_000);

    it('import in one direction, from the parts to the modules they share, with no cycle', () => {
        const imports = importsIn(join(packaged, 'dist'));
        expect(cycleIn(imports)).toBeNull();
        const parts = [...imports.keys()].filter(
            (file) => !SHARED.includes(file) && !OUTSIDE.includes(file)
        );
        expect(parts).toContain('form.js');
        for (const file of [...parts, ...SHARED])
            expect(
                (imports.get(file) ?? []).filter((imported) => !SHARED.includes(imported)),
                file
            ).toEqual([]);
        // The entry gathers every part, and nothing that adds a listener as it loads.
        expect(imports.get('controls.js')).toEqual(expect.arrayContaining(parts));
        for (const listening of LISTENING)
            expect(imports.get('controls.js')).not.toContain(listening);
    });

    it('find a cycle and the modules it passes through', () => {
        expect(
            cycleIn(
                new Map([
                    ['a.js', ['b.js']],
                    ['b.js', ['c.js']],
                    ['c.js', ['a.js']],
                ])
            )
        ).toEqual(['a.js', 'b.js', 'c.js', 'a.js']);
        expect(cycleIn(new Map([['a.js', ['b.js']]]))).toBeNull();
    });
});
