import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import pkg from '../package.json' with { type: 'json' };
import * as arrivalPresses from '../src/arrival-presses.js';
import * as controls from '../src/controls.js';
import * as react from '../src/react.js';
import * as theme from '../src/theme.js';
import * as vite from '../src/vite.js';
import { SHEETS, TOKENS_FORMAT, VALUE_EXPORTS } from './exports.mjs';
import { floorOf } from './floor.mjs';

/**
 * The newest edition of the language each Node release runs in full, so the package is compiled
 * against nothing its lowest supported Node lacks. A floor missing from this table fails until its
 * row is added from node.green.
 */
const EDITION_BY_MAJOR: Readonly<Record<number, number>> = { 20: 2023, 22: 2024, 24: 2025 };

/** The target and the language libraries the package's build compiles against, as TypeScript reads its config. */
const compiledAgainst = (): string[] => {
    const path = fileURLToPath(new URL('../tsconfig.build.json', import.meta.url));
    const parsed = ts.getParsedCommandLineOfConfigFile(
        path,
        {},
        {
            ...ts.sys,
            onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
                throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
            },
        }
    );
    if (!parsed || parsed.errors.length > 0) throw new Error('the build config could not be read');
    const target = ts.ScriptTarget[parsed.options.target ?? ts.ScriptTarget.ESNext];
    // A library such as DOM has no edition, so only the language's own are held to the floor.
    const libraries = (parsed.options.lib ?? []).filter((name) => /^lib\.es/i.test(name));
    return [target, ...libraries];
};

describe('the published package', () => {
    it('lists every value each module exports in the smoke test', () => {
        expect(Object.keys(react).sort()).toEqual(
            [...VALUE_EXPORTS['@jasonsdevspace/design-kit/react']].sort()
        );
        expect(Object.keys(theme).sort()).toEqual(
            [...VALUE_EXPORTS['@jasonsdevspace/design-kit/theme']].sort()
        );
        expect(Object.keys(vite).sort()).toEqual(
            [...VALUE_EXPORTS['@jasonsdevspace/design-kit/vite']].sort()
        );
        expect(Object.keys(controls).sort()).toEqual(
            [...VALUE_EXPORTS['@jasonsdevspace/design-kit/controls']].sort()
        );
        expect(Object.keys(arrivalPresses)).toEqual(
            VALUE_EXPORTS['@jasonsdevspace/design-kit/arrival-presses']
        );
    });

    it('names every value each module exports under its heading in the reference', () => {
        const whole = readFileSync(new URL('../REFERENCE.md', import.meta.url), 'utf8');
        // Only the section that lists the exports, so a heading elsewhere is never read for it.
        const from = whole.indexOf('\n## What the package exports\n');
        expect(from).toBeGreaterThan(-1);
        const after = whole.slice(from + 1);
        const next = after.indexOf('\n## ');
        const reference = next === -1 ? after : after.slice(0, next);
        for (const [module, names] of Object.entries(VALUE_EXPORTS)) {
            // The text under the module's heading in that section, up to the next heading.
            const start = reference.indexOf(`### \`${module}\``);
            expect(start, module).toBeGreaterThan(-1);
            const rest = reference.slice(start + module.length + 6);
            const end = rest.search(/\n#{1,3} /);
            const section = end === -1 ? rest : rest.slice(0, end);
            const missing = names.filter(
                (name) => !section.includes(`\`${name}\``) && !section.includes(`\`${name}()\``)
            );
            expect(missing, module).toEqual([]);
        }
    });

    it('exports what the smoke test loads, and its own manifest, and nothing else', () => {
        const named = [...Object.keys(VALUE_EXPORTS), ...SHEETS, TOKENS_FORMAT].map((name) =>
            name.replace('@jasonsdevspace/design-kit', '.')
        );
        expect(Object.keys(pkg.exports).sort()).toEqual([...named, './package.json'].sort());
    });

    it('names the lowest Node a range admits, down to the patch', () => {
        expect(floorOf('>=24')).toBe('24.0.0');
        expect(floorOf('>=22.12')).toBe('22.12.0');
        expect(floorOf('>= 22.12.1')).toBe('22.12.1');
        expect(floorOf('^24')).toBeUndefined();
        expect(floorOf('>=24 <25')).toBeUndefined();
    });

    it('compiles against no newer a language than its lowest supported Node runs', () => {
        const lowest = floorOf(pkg.engines.node);
        expect(lowest, `${pkg.engines.node} names no lowest Node to install`).toBeDefined();
        const floor = Number(lowest?.split('.')[0]);
        const edition = EDITION_BY_MAJOR[floor];
        expect(edition, `add Node ${String(floor)} to the table`).toBeDefined();
        for (const name of compiledAgainst()) {
            const year = Number(/es(\d{4})/i.exec(name)?.[1] ?? Number.POSITIVE_INFINITY);
            expect(year, name).toBeLessThanOrEqual(edition ?? 0);
        }
    });

    it('packs nothing outside its build but its README, its license and its manifest, so no changelog', () => {
        // The changelog is a page on GitHub, which the README links, and each release carries its
        // entry as its notes, so a page that installs the package never reads it. The dry run lists
        // the files from disk without the scripts a pack would run, so nothing is built here, and a
        // checkout with no build passes. The oldest Node check in CI packs a fresh build, and fails
        // where the tarball holds no build.
        const args = ['pack', '--dry-run', '--json', '--ignore-scripts'];
        const { stdout, stderr, status, error } = spawnSync('npm', args, {
            cwd: fileURLToPath(new URL('..', import.meta.url)),
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'pipe'],
        });
        if (error !== undefined) throw error;
        let paths: string[];
        try {
            const [packed] = JSON.parse(stdout) as readonly {
                files: readonly { path: string }[];
            }[];
            paths = (packed?.files ?? []).map(({ path }) => path);
        } catch (cause) {
            throw new Error(`npm ${args.join(' ')} exited ${String(status)}:\n${stderr}`, {
                cause,
            });
        }
        const carried = ['README.md', 'LICENSE', 'package.json'];
        expect(paths).toEqual(expect.arrayContaining(carried));
        expect(
            paths.filter((path) => !path.startsWith('dist/') && !carried.includes(path))
        ).toEqual([]);
    });

    it('has a changelog entry for the version it declares', () => {
        const changelog = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
        expect(changelog.split('\n')).toContain(`## ${pkg.version}`);
    });
});
