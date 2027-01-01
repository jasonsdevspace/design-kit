import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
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
    'leaving.js',
    'line.js',
    'marks.js',
    'out-of-sight.js',
    'presses.js',
    'put-in.js',
    'request.js',
    'state.js',
    'teardown.js',
    'theme.js',
    'wait.js',
    'watches.js',
    'words.js',
];

/** The modules that add listeners as they load, which the package names in `sideEffects`. */
const LISTENING = ['state.js', 'presses.js', 'arrival-presses.js'];

/**
 * The modules that are not internal: the entry that gathers the parts, the entry that starts the
 * presses alone, and the build's plugin.
 */
const OUTSIDE = ['controls.js', 'arrival-presses.js', 'vite.js'];

/** A string only the presses hold, the event Back and Forward are heard by. */
const PRESSES = 'currententrychange';

/**
 * The line the reference tells a page whose arrival views load in a later chunk to write in its
 * entry, read from the reference, so the line tested is the line a page is given.
 */
const arrivalLine = (): string => {
    const reference = readFileSync(
        new URL('../packages/design-kit/REFERENCE.md', import.meta.url),
        'utf8'
    ).replace(/\s*\n\s*/g, ' ');
    const [, line] =
        /arrival views load in a later chunk[^`]*`(import '[^']+';)`/.exec(reference) ?? [];
    if (line === undefined) throw new Error('the reference gives no line for a later chunk');
    return line;
};

/** A lazy view that asks for focus on arrival for its heading. */
const VIEW =
    "import { focusOnArrival } from '@jasonsdevspace/design-kit/controls';\n" +
    "export const arrive = () => focusOnArrival(document.querySelector('h2'));\n";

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
        page: { names: ['attachBusy'], own: 'dist/busy.js', held: '--dk-wait' },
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

    /**
     * The chunks a site's production build sends for a page whose entry is the code given and which
     * loads the view given by `import()` on a press, with the package installed under the page's
     * `node_modules` as npm installs it, so the bundler resolves it by its name and reads its
     * manifest. Each chunk says whether it is the entry's or the view's, by the module it was built
     * for, and every chunk is given, so a copy of the presses in a chunk of its own is found too.
     */
    const pageOf = async (
        entry: string,
        view: string
    ): Promise<{ readonly entry: boolean; readonly view: boolean; readonly code: string }[]> => {
        const { build } = await import('vite');
        const app = mkdtempSync(join(tmpdir(), 'design-kit-app-'));
        try {
            cpSync(packaged, join(app, 'node_modules', '@jasonsdevspace', 'design-kit'), {
                recursive: true,
            });
            writeFileSync(
                join(app, 'main.js'),
                `${entry}\n` +
                    "document.querySelector('button').addEventListener('click', () => import('./view.js'));\n"
            );
            writeFileSync(join(app, 'view.js'), view);
            const output = await build({
                root: app,
                configFile: false,
                logLevel: 'silent',
                build: {
                    write: false,
                    rolldownOptions: { input: join(app, 'main.js') },
                },
            });
            return (Array.isArray(output) ? output : [output])
                .flatMap((result) => ('output' in result ? result.output : []))
                .flatMap((file) =>
                    file.type === 'chunk'
                        ? [
                              {
                                  entry: file.isEntry,
                                  view: file.facadeModuleId?.endsWith('/view.js') ?? false,
                                  code: file.code,
                              },
                          ]
                        : []
                );
        } finally {
            rmSync(app, { recursive: true, force: true });
        }
    };

    // A press made before the presses load is not heard, so the line the reference gives puts them
    // in a page's entry, where they hear the press that loads its first lazy view.
    it("start the presses in the entry of a page that writes the reference's line", async () => {
        const chunks = await pageOf(arrivalLine(), VIEW);
        expect(chunks.filter(({ view }) => view)).toHaveLength(1);
        expect(chunks.find(({ entry }) => entry)?.code).toContain(PRESSES);
        // One copy, so the view reads the presses the entry started.
        for (const { code } of chunks.filter(({ entry }) => !entry))
            expect(code).not.toContain(PRESSES);
    }, 60_000);

    // The advice before the entry, an import of the function the entry leaves unused, is shaken
    // out with the presses, which come only with the lazy view, after the press that loads it.
    it('leave the presses out of the entry of a page that imports focusOnArrival unused', async () => {
        const chunks = await pageOf(
            "import { focusOnArrival } from '@jasonsdevspace/design-kit/controls';",
            VIEW
        );
        expect(chunks.find(({ entry }) => entry)?.code).not.toContain(PRESSES);
        expect(chunks.find(({ view }) => view)?.code).toContain(PRESSES);
    }, 60_000);

    // A bundler keeps a module whole, and one that both the entry and a later chunk read goes into
    // the entry, so the wait a page reads in its entry must be a module apart from the busy button
    // its later view attaches, or the entry carries the button.
    it('send the busy button only with the view of a page whose entry reads waitOf', async () => {
        const chunks = await pageOf(
            "import { waitOf } from '@jasonsdevspace/design-kit/controls';\n" +
                'console.log(waitOf(document.body));',
            "import { attachBusy } from '@jasonsdevspace/design-kit/controls';\n" +
                "export const attach = () => attachBusy(document.querySelector('button'));\n"
        );
        expect(chunks.find(({ entry }) => entry)?.code).toContain('--dk-wait');
        expect(chunks.find(({ entry }) => entry)?.code).not.toContain('data-busy');
        expect(chunks.find(({ view }) => view)?.code).toContain('data-busy');
        const imports = importsIn(join(packaged, 'dist'));
        expect(imports.get('busy.js')).toContain('wait.js');
        expect(imports.get('wait.js')).toEqual([]);
    }, 60_000);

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
        expect(await bundledOf(join(packaged, 'dist', 'arrival-presses.js'), [])).toContain(
            'focusout'
        );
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
