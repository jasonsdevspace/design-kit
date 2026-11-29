// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { BUILT_ALLOWED, kitReachedOtherwise, namedIn, ROOT } from './reach.js';

/*
 * The walk that holds how the site reaches the kit, run on a module of each form an import, a load
 * or a read can take, written in a folder of its own and pointing into the kit's real workspace, so
 * each way the walk must refuse is shown refused and each way it allows is shown allowed.
 */

const folder = mkdtempSync(join(tmpdir(), 'reach-'));
afterAll(() => {
    rmSync(folder, { recursive: true, force: true });
});

/** The kit's workspace, as a relative path from the folder the modules are written in. */
const KIT = relative(folder, join(ROOT, 'packages/design-kit')).split('\\').join('/');

let written = 0;

/**
 * What the walk finds from a module of the code given, with `KIT/` standing for the workspace, as
 * a module outside the site's text check or, where asked, as one the text check reads.
 */
const found = (code: string, { textChecked = false } = {}): string[] => {
    written += 1;
    const file = join(folder, `module-${String(written)}.ts`);
    writeFileSync(file, code.replaceAll('KIT/', `${KIT}/`));
    return kitReachedOtherwise([file], (checked) => textChecked && checked === file);
};

/** Whether the walk lists a path the module builds. */
const builds = (lines: readonly string[]): boolean =>
    lines.some((line) => line.includes('builds a path'));

describe('the walk of how the site reaches the kit', () => {
    it.each([
        ['a declaration-level import type', "import type { Kit } from 'KIT/src/react.js';"],
        ['a declaration-level export type', "export type { Kit } from 'KIT/src/react.js';"],
        ['a type written as an import', "type Kit = typeof import('KIT/src/react.js');"],
        ['an example', "import { CONTROLS } from 'KIT/examples/states.js';"],
        ['a test helper', "export { hear } from 'KIT/e2e/hear.js';"],
        [
            'a file of a package other than the kit, found by a path it builds',
            "import { createRequire } from 'node:module';\n" +
                'const name = "tokens.css";\n' +
                'createRequire(import.meta.url).resolve(`design-kit-release/${name}`);',
        ],
    ])('allows %s', (_, code) => {
        expect(found(code)).toEqual([]);
    });

    it.each([
        ['an import that keeps a type', "import { type Kit } from 'KIT/src/react.js';"],
        ['an import for its effect', "import 'KIT/src/words.js';"],
        ['an export of everything', "export * from 'KIT/src/words.js';"],
        ['a dynamic import', "await import('KIT/src/words.js');"],
        ['a require', "require('KIT/src/words.js');"],
        ['an import equal to a require', "import words = require('KIT/src/words.js');"],
        [
            'a require made for the module',
            "import { createRequire } from 'node:module';\n" +
                "createRequire(import.meta.url)('KIT/src/words.js');",
        ],
        ['a path found by import.meta.resolve', "import.meta.resolve('KIT/src/words.js');"],
        ['a read of the source', "new URL('KIT/src/words.ts', import.meta.url);"],
        ['a read of the manifest', "new URL('KIT/package.json', import.meta.url);"],
        [
            'an import of the manifest',
            "import kit from 'KIT/package.json' with { type: 'json' };\nexport { kit };",
        ],
        ['a read of the reference', "new URL('KIT/REFERENCE.md', import.meta.url);"],
        ['a module outside the examples and helpers', "export * from 'KIT/smoke/floor.mjs';"],
        ['the package by its name', "import '@jasonsdevspace/design-kit';"],
        ['a part of the package by its name', "import '@jasonsdevspace/design-kit/react';"],
    ])('refuses %s', (_, code) => {
        expect(found(code)).not.toEqual([]);
    });

    it.each([
        ['a dynamic import of a variable', "const path = 'KIT/src/words.js';\nawait import(path);"],
        ['a require of a variable', "const path = 'KIT/src/words.js';\nrequire(path);"],
        [
            'a require kept to call later',
            "import { createRequire } from 'node:module';\nconst load = createRequire(import.meta.url);",
        ],
        [
            'a template read',
            "const name = 'words';\nnew URL(`KIT/src/${name}.ts`, import.meta.url);",
        ],
        ['a sum read', "new URL('KIT/' + 'src/words.ts', import.meta.url);"],
        ['a sum imported', "await import('KIT/' + 'src/words.js');"],
        ['a path found by import.meta.resolve from a variable', 'import.meta.resolve(String(1));'],
    ])('refuses %s as a path it cannot follow', (_, code) => {
        expect(builds(found(code))).toBe(true);
    });

    it('names a file reached only by a read as read, and walks nothing inside it', () => {
        const lines = found("new URL('KIT/src/react.tsx', import.meta.url);");
        expect(lines).toHaveLength(2);
        expect(lines.some((line) => line.endsWith('reads ' + `${KIT}/src/react.tsx`))).toBe(true);
        expect(
            lines.some((line) =>
                line.endsWith('packages/design-kit/src/react.tsx is reached by a read')
            )
        ).toBe(true);
    });
    it("allows a file of another package found by a path it builds from the package's name", () => {
        expect(
            found(
                "import { createRequire } from 'node:module';\n" +
                    "const name = 'package.json';\n" +
                    'createRequire(import.meta.url).resolve(`typescript/${name}`);'
            )
        ).toEqual([]);
    });

    it("refuses a path built from the kit's own package name", () => {
        expect(
            builds(
                found(
                    "import { createRequire } from 'node:module';\n" +
                        "const name = 'react.js';\n" +
                        'createRequire(import.meta.url).resolve(`@jasonsdevspace/design-kit/${name}`);'
                )
            )
        ).toBe(true);
    });

    // A read the site's text check covers can reach the kit only through a path the check refuses.
    it("allows a read built in a file of the site's text check from a folder away from the kit", () => {
        const code = "const name = 'notes';\nnew URL(`${name}.md`, import.meta.url);";
        expect(found(code, { textChecked: true })).toEqual([]);
    });

    it("refuses the same read built in a file outside the site's text check", () => {
        const code = "const name = 'notes';\nnew URL(`${name}.md`, import.meta.url);";
        expect(builds(found(code))).toBe(true);
    });

    it("refuses a read built in a file of the site's text check from the kit or around it", () => {
        const inside = "const name = 'words';\nnew URL(`KIT/src/${name}.ts`, import.meta.url);";
        const around =
            "const name = 'design-kit';\nnew URL(`KIT/../${name}/REFERENCE.md`, import.meta.url);";
        expect(builds(found(inside, { textChecked: true }))).toBe(true);
        expect(builds(found(around, { textChecked: true }))).toBe(true);
    });

    it("allows only the release record's load of the release it packed, by its own code", () => {
        expect(BUILT_ALLOWED).toEqual([
            { file: 'scripts/record.mjs', path: "pathToFileURL(join(dist, 'controls.js')).href" },
        ]);
        const record = join(ROOT, 'scripts/record.mjs');
        expect(
            namedIn(record, readFileSync(record, 'utf8'))
                .filter(({ built }) => built)
                .map(({ path }) => path)
        ).toEqual(["pathToFileURL(join(dist, 'controls.js')).href"]);
        const same =
            "import { pathToFileURL } from 'node:url';\nimport { join } from 'node:path';\n" +
            "const dist = 'x';\nawait import(pathToFileURL(join(dist, 'controls.js')).href);";
        expect(builds(found(same))).toBe(true);
    });
});
