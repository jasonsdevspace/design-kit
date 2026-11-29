import { existsSync, readdirSync, readFileSync } from 'node:fs';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import site from '../package.json' with { type: 'json' };
import { ROUTES } from './routes.js';

/*
 * The site draws the kit a demo installs, the version npm publishes and the site pins exactly, as
 * ShelfLens pins it, so what a visitor sees is what a demo gets and the site's tests hold what
 * ships. Nothing in the site reaches the kit by any other name or path: not the package's own
 * name, which npm links to the workspace beside it, and not the workspace's files.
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
 * examples that import nothing of the kit's: the states and the pieces, which take the components
 * they draw, the palette, which takes the tokens sheet it measures, the formatter, which lays out
 * the markup the site's components draw, the reader of the React each state shows, which builds it
 * with the components it is given, the list of the tests that hold each group, and the recorders
 * the browser tests share to hear a status line and to walk a page by Tab, which read the page
 * alone.
 */
const OTHER_WAY =
    /@jasonsdevspace\/design-kit\/|\.\.\/design-kit(?!\/(examples\/(states|pieces|palette|format|elements|held)|e2e\/(hear|tabs))\.js')(?=['"/])|design-kit\/(src|dist)\//;

/** The kit's modules the site may reach, as paths in its workspace without their extensions. */
const EXAMPLES = ['states', 'pieces', 'palette', 'format', 'elements', 'held'].map(
    (name) => `examples/${name}`
);
const HELPERS = ['e2e/hear', 'e2e/tabs'];

/** The kit's workspace. */
const KIT = new URL('packages/design-kit/', ROOT);

/** A module of the kit's, by its path in the workspace without its extension. */
const moduleOf = (path: string): ts.SourceFile => {
    const file = ['.ts', '.tsx']
        .map((extension) => new URL(`${path}${extension}`, KIT))
        .find((url) => existsSync(url));
    if (file === undefined) throw new Error(`expected the kit's module ${path}`);
    const text = readFileSync(file, 'utf8');
    return ts.createSourceFile(file.pathname, text, ts.ScriptTarget.Latest, true);
};

/** The kit's own package name. */
const KIT_NAME = '@jasonsdevspace/design-kit';

/** The packages outside the kit an example may take more than types from, as they do today. */
const EXAMPLE_PACKAGES = ['prettier', 'react', 'typescript'];

/**
 * The package a specifier names, or nothing where it names no package: a relative path, an
 * absolute one, a URL such as `file:` or `node:`, or a `#` subpath of the importing package.
 */
const packageOf = (from: string): string | undefined => {
    if (/^[./#]/.test(from) || /^[a-z][a-z\d+.-]*:/i.test(from)) return undefined;
    const parts = from.split('/');
    return (from.startsWith('@') ? parts.slice(0, 2) : parts.slice(0, 1)).join('/');
};

/** What an import or an export from another module names, and whether it brings in types alone. */
const importOf = (node: ts.Node): { from: string; typeOnly: boolean } | undefined => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier))
        return {
            from: node.moduleSpecifier.text,
            typeOnly: node.importClause?.isTypeOnly === true,
        };
    if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier !== undefined &&
        ts.isStringLiteral(node.moduleSpecifier)
    )
        return { from: node.moduleSpecifier.text, typeOnly: node.isTypeOnly };
    return undefined;
};

/** The globals a module could load or read a file with when it calls them by name. */
const LOADERS = new Set(['require', 'createRequire', 'URL']);

/**
 * The names a module could load or read a file with when it calls them as a property or by a key,
 * such as `import.meta.resolve`, `globalThis.require` or a require's own `resolve`.
 */
const LOADER_KEYS = new Set([...LOADERS, 'resolve']);

/** Whether a callee is one of the loaders, by name, as a property or by a key. */
const isLoader = (callee: ts.Expression): boolean =>
    (ts.isIdentifier(callee) && LOADERS.has(callee.text)) ||
    (ts.isPropertyAccessExpression(callee) && LOADER_KEYS.has(callee.name.text)) ||
    (ts.isElementAccessExpression(callee) &&
        ts.isStringLiteralLike(callee.argumentExpression) &&
        LOADER_KEYS.has(callee.argumentExpression.text));

/**
 * Whether a node loads or reads another file: a dynamic import, an import equal to a require, or a
 * call or a `new` of one of the loaders. A name in a type, a parameter or a key calls nothing.
 */
const loads = (node: ts.Node): boolean =>
    ts.isImportEqualsDeclaration(node) ||
    (ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword || isLoader(node.expression))) ||
    (ts.isNewExpression(node) && isLoader(node.expression));

/**
 * What a module brings in, as a line for each: an import or an export from another module, with
 * whether it is a declaration-level `import type` or `export type`, and each load or read it makes,
 * which names no module of its own.
 */
const bringsIn = (source: ts.SourceFile): { line: string; typeOnly: boolean; from: string }[] => {
    const found: { line: string; typeOnly: boolean; from: string }[] = [];
    const visit = (node: ts.Node): void => {
        const brought = importOf(node);
        if (brought) found.push({ line: node.getText(source), ...brought });
        else if (loads(node)) found.push({ line: node.getText(source), typeOnly: false, from: '' });
        ts.forEachChild(node, visit);
    };
    visit(source);
    return found;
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

    it('finds a load only in a call or a new, never in a name in a type, a parameter or a key', () => {
        const calm = ts.createSourceFile(
            'calm.ts',
            'const wait = new Promise<void>((resolve) => { resolve(); });\n' +
                'let at: URL | undefined;\n' +
                'const keys = { resolve: 1, require: 2, URL: 3 };\n',
            ts.ScriptTarget.Latest,
            true
        );
        expect(bringsIn(calm)).toEqual([]);
        const loading = ts.createSourceFile(
            'loading.ts',
            "import.meta.resolve('../src/words.js');\n" +
                "globalThis.require('../src/words.js');\n" +
                "globalThis['require']('../src/words.js');\n" +
                "new globalThis.URL('../src/words.ts', import.meta.url);\n",
            ts.ScriptTarget.Latest,
            true
        );
        expect(bringsIn(loading)).toHaveLength(4);
    });

    // The helpers read the page alone, so each takes nothing but types, and those only from a
    // package outside the kit, and loads or reads nothing.
    it('reaches nothing more through the test helpers it may import', () => {
        for (const path of HELPERS) {
            const brought = bringsIn(moduleOf(path)).filter(({ typeOnly, from }) => {
                const name = packageOf(from);
                return !typeOnly || name === undefined || name === KIT_NAME;
            });
            expect(
                brought.map(({ line }) => line),
                path
            ).toEqual([]);
        }
    });

    // An example may take another module's types, the kit's components among them, which the
    // compiler erases, and the outside packages it uses today, but nothing else that runs, and
    // loads or reads nothing.
    it('reaches nothing of the kit that runs through the examples it may import', () => {
        for (const path of EXAMPLES) {
            const brought = bringsIn(moduleOf(path)).filter(({ typeOnly, from }) => {
                if (from === '') return true;
                const name = packageOf(from);
                // A relative path may bring in types alone, and a path that names no package
                // otherwise, absolute, a URL or a subpath, nothing at all.
                if (name === undefined) return !typeOnly || !from.startsWith('.');
                return !typeOnly && !EXAMPLE_PACKAGES.includes(name);
            });
            expect(
                brought.map(({ line }) => line),
                path
            ).toEqual([]);
        }
    });
});
