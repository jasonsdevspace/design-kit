import { existsSync, readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import site from '../package.json' with { type: 'json' };
import { ROUTES } from './routes.js';

/*
 * The site draws the kit a demo installs, the version npm publishes and the site pins exactly, as
 * ShelfLens pins it, so what a visitor sees is what a demo gets and the site's tests hold what
 * ships. Before a stable version the site may pin its prerelease, staged under npm's `next` tag,
 * while it is checked by hand on devices, and then a demo on `latest` draws the version before it.
 * Nothing in the site reaches the kit by any other name or path: not the package's own
 * name, which npm links to the workspace beside it, and not the workspace's files, but for the
 * modules and the changelog named below.
 */

const SITE = new URL('../', import.meta.url);
const ROOT = new URL('../../../', import.meta.url);

/** Every file the site is built, tested or audited from, leaving out what is built or installed. */
const sources = [
    ...ROUTES.map(({ file }) => file),
    'vite.config.ts',
    ...['src', 'e2e', 'bench'].flatMap((folder) =>
        readdirSync(new URL(folder, SITE), { recursive: true })
            .map(String)
            .map((file) => `${folder}/${file}`)
    ),
].filter((file) => /\.(tsx?|css|html)$/.test(file) && !file.endsWith('published.test.ts'));

/**
 * The kit by its own name, or a path into the workspace's copy of it, other than the modules of the
 * examples and the helpers the site may import: the states and the pieces, the palette, the
 * formatter, the reader of the React each state shows, the list of the tests that hold each group,
 * and what the browser tests share to check a page for accessibility faults, to hear a status
 * line, to force colors, to read a sideways scroll, to space text out and to set the text size, and
 * other than the changelog, which the Releases pages read as text and which runs nothing.
 */
const OTHER_WAY =
    /@jasonsdevspace\/design-kit\/|\.\.\/design-kit(?!\/((examples\/(states|pieces|palette|format|elements|held)|e2e\/(audit|hear|reflow|spacing|text-size))\.js|CHANGELOG\.md)')(?=['"/])|design-kit\/(src|dist)\//;

/** The kit's modules the site may reach, as paths in its workspace without their extensions. */
const EXAMPLES = ['states', 'pieces', 'palette', 'format', 'elements', 'held'].map(
    (name) => `examples/${name}`
);
const HELPERS = ['audit', 'hear', 'reflow', 'spacing', 'text-size'].map((name) => `e2e/${name}`);

/** The kit's workspace. */
const KIT = new URL('packages/design-kit/', ROOT);

/**
 * An import or an export that brings in the kit's own code, from its source or by its package
 * name, other than one written `import type` or `export type`, which the compiler erases.
 */
const RUNS_KIT =
    /^\s*(?:import|export)(?!\s+type\b)(?:\s[\w$*\s{},]*?\bfrom)?\s*['"](?:\.\.\/src\/|@jasonsdevspace\/design-kit\b)|\bimport\s*\(\s*['"](?:\.\.\/src\/|@jasonsdevspace\/design-kit\b)/m;

/** A module of the kit's, by its path in the workspace without its extension. */
const textOf = (path: string): string => {
    const file = ['.ts', '.tsx']
        .map((extension) => new URL(`${path}${extension}`, KIT))
        .find((url) => existsSync(url));
    if (file === undefined) throw new Error(`expected the kit's module ${path}`);
    return readFileSync(file, 'utf8');
};

describe('the site', () => {
    it('pins the published kit to one exact version', () => {
        expect(site.dependencies['design-kit-release']).toMatch(
            /^npm:@jasonsdevspace\/design-kit@\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/
        );
    });

    it('installs that version from npm, not the workspace', () => {
        const lock = JSON.parse(readFileSync(new URL('package-lock.json', ROOT), 'utf8')) as {
            packages: Record<string, { resolved?: string; version?: string }>;
        };
        const installed = lock.packages['node_modules/design-kit-release'];
        const pinned = site.dependencies['design-kit-release'].split('@').pop();
        expect(installed?.version).toBe(pinned);
        expect(installed?.resolved).toBe(
            `https://registry.npmjs.org/@jasonsdevspace/design-kit/-/design-kit-${String(pinned)}.tgz`
        );
    });

    it('reaches the kit only through the pinned alias', () => {
        expect(sources).toContain('src/pages.tsx');
        const reaching = sources.filter((file) =>
            OTHER_WAY.test(readFileSync(new URL(file, SITE), 'utf8'))
        );
        expect(reaching).toEqual([]);
    });

    it('lets through exactly the kit modules that are read here', () => {
        for (const path of [...EXAMPLES, ...HELPERS])
            expect(OTHER_WAY.test(`'../design-kit/${path}.js'`), path).toBe(false);
        for (const path of ['examples/examples', 'examples/games', 'e2e/page', 'smoke/floor'])
            expect(OTHER_WAY.test(`'../design-kit/${path}.js'`), path).toBe(true);
    });

    it('lets through the changelog alone of the files that are read as text', () => {
        expect(OTHER_WAY.test(`'../../design-kit/CHANGELOG.md'`)).toBe(false);
        for (const path of [
            'README.md',
            'REFERENCE.md',
            'package.json',
            'CHANGELOG.md.js',
            'src/CHANGELOG.md',
        ])
            expect(OTHER_WAY.test(`'../design-kit/${path}'`), path).toBe(true);
    });

    // The modules the site may import from the kit's workspace run there, so one that took the
    // kit's own code would draw the workspace's kit in place of the pinned release.
    it('takes only types from the kit in the modules it may import from its workspace', () => {
        const running = [...EXAMPLES, ...HELPERS].filter((path) => RUNS_KIT.test(textOf(path)));
        expect(running).toEqual([]);
    });

    it('finds the kit taken by an import that runs, and not by one of types alone', () => {
        for (const line of [
            "import * as React from '../src/react.js';",
            "import { Button } from '@jasonsdevspace/design-kit/react';",
            "export { attach } from '../src/attach.js';",
            "import '../src/styles.css';",
            "const kit = await import('../src/react.js');",
        ])
            expect(RUNS_KIT.test(line), line).toBe(true);
        for (const line of [
            "import type * as React from '../src/react.js';",
            "export type { Kit } from '../src/react.js';",
            "import { format } from 'prettier';",
            "const sample = `import { Button } from '@jasonsdevspace/design-kit/react'`;",
        ])
            expect(RUNS_KIT.test(line), line).toBe(false);
    });
});
