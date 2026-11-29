// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { kitReachedOtherwise, ROOT } from './reach.js';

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

/** What the walk finds from a module of the code given, with `KIT/` standing for the workspace. */
const found = (code: string): string[] => {
    written += 1;
    const file = join(folder, `module-${String(written)}.ts`);
    writeFileSync(file, code.replaceAll('KIT/', `${KIT}/`));
    return kitReachedOtherwise([file]);
};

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
        expect(found(code).some((line) => line.includes('builds a path'))).toBe(true);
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
});
