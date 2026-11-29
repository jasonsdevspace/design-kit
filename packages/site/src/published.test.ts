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

/** Whether a node loads or reads another file: a require, a dynamic import or a `new URL`. */
const loads = (node: ts.Node): boolean =>
    ts.isImportEqualsDeclaration(node) ||
    (ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
            (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) ||
    (ts.isNewExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === 'URL');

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

    // The helpers read the page alone, so each takes nothing but types, and only from outside the
    // kit, and loads or reads nothing.
    it('reaches nothing more through the test helpers it may import', () => {
        for (const path of HELPERS) {
            const brought = bringsIn(moduleOf(path)).filter(
                ({ typeOnly, from }) =>
                    !typeOnly ||
                    from.startsWith('.') ||
                    from.startsWith('@jasonsdevspace/design-kit')
            );
            expect(
                brought.map(({ line }) => line),
                path
            ).toEqual([]);
        }
    });

    // An example may take another module's types, the kit's components among them, which the
    // compiler erases, and outside packages, but nothing that runs from the kit, and loads or
    // reads nothing.
    it('reaches nothing of the kit that runs through the examples it may import', () => {
        for (const path of EXAMPLES) {
            const brought = bringsIn(moduleOf(path)).filter(
                ({ typeOnly, from }) =>
                    from === '' ||
                    (!typeOnly &&
                        (from.startsWith('.') || from.startsWith('@jasonsdevspace/design-kit')))
            );
            expect(
                brought.map(({ line }) => line),
                path
            ).toEqual([]);
        }
    });
});
