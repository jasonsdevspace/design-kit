import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

/*
 * What the site's sources reach, walked from the site through every module each names in turn,
 * as the test of the site's inputs and the test of how the site reaches the kit both read it. Each
 * path a module names is kept with how it names it, so a type the compiler erases is told apart
 * from an import that runs.
 */

/** The repository's root, from which the files are named. */
export const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** The site, whose sources the walk starts from. */
const SITE = join(ROOT, 'packages/site');

/** The kit's workspace. */
const KIT = join(ROOT, 'packages/design-kit');

/**
 * How a module names a path: `type` for a declaration-level `import type` or `export type`, or a
 * type written as `import('...')`, which the compiler erases, `read` for a file read by
 * `new URL(path, import.meta.url)`, and `value` for every other import or export, which runs.
 * Under `verbatimModuleSyntax` an `import { type X }` keeps the import, so it is a value.
 */
export type Kind = 'type' | 'read' | 'value';

/**
 * A path a module names and how. A template a URL is read from is kept as the text before its
 * first substitution, with `whole` false, since only that part of the path is known.
 */
export type Named = { readonly path: string; readonly kind: Kind; readonly whole: boolean };

/** The text of a string literal or of a template up to its first substitution. */
const literal = (node: ts.Node | undefined): { text: string; whole: boolean } | undefined => {
    if (node === undefined) return undefined;
    if (ts.isStringLiteralLike(node)) return { text: node.text, whole: true };
    if (ts.isTemplateExpression(node)) return { text: node.head.text, whole: false };
    return undefined;
};

/** Whether a node is `import.meta.url`. */
const isMetaUrl = (node: ts.Node | undefined): boolean =>
    node !== undefined &&
    ts.isPropertyAccessExpression(node) &&
    node.name.text === 'url' &&
    ts.isMetaProperty(node.expression) &&
    node.expression.keywordToken === ts.SyntaxKind.ImportKeyword;

/** Whether a node is `new URL(path, import.meta.url)`. */
const isUrlFromModule = (node: ts.Node): node is ts.NewExpression =>
    ts.isNewExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === 'URL' &&
    isMetaUrl(node.arguments?.[1]);

/** The path a node names and how, where it is an import, an export or a read of a URL. */
const naming = (node: ts.Node): [ts.Node | undefined, Kind] | undefined => {
    if (ts.isImportDeclaration(node))
        return [node.moduleSpecifier, node.importClause?.isTypeOnly === true ? 'type' : 'value'];
    if (ts.isExportDeclaration(node))
        return [node.moduleSpecifier, node.isTypeOnly ? 'type' : 'value'];
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
        return [node.argument.literal, 'type'];
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
        return [node.arguments[0], 'value'];
    if (isUrlFromModule(node)) return [node.arguments?.[0], 'read'];
    return undefined;
};

/** Every path a module names, relative or bare, with how it names each. */
export const namedIn = (file: string, text: string): Named[] => {
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false);
    const named: Named[] = [];
    const visit = (node: ts.Node): void => {
        const [path, kind] = naming(node) ?? [];
        const found = literal(path);
        if (found && kind) named.push({ path: found.text, kind, whole: found.whole });
        ts.forEachChild(node, visit);
    };
    visit(source);
    return named;
};

/** The file a relative path names from a module, as a source file where it names its built one. */
export const resolved = (from: string, path: string): string | undefined => {
    const target = join(dirname(from), path);
    const candidates = [
        target,
        target.replace(/\.js$/, '.ts'),
        target.replace(/\.js$/, '.tsx'),
        `${target}.ts`,
        join(target, 'index.ts'),
    ];
    return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
};

/** A path from the repository's root, written with forward slashes on any system. */
export const fromRoot = (file: string): string => relative(ROOT, file).split(sep).join('/');

/** Every source file under a folder, its dependencies and its build left out. */
const sourcesIn = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        if (entry.isDirectory())
            return ['node_modules', 'dist', 'test-results'].includes(entry.name)
                ? []
                : sourcesIn(path);
        return /\.(?:ts|tsx|mjs|js)$/.test(entry.name) ? [path] : [];
    });

/** Whether a file is a module the walk reads. */
const isModule = (file: string): boolean => /\.(?:ts|tsx|mjs|js)$/.test(file);

/** A module the walk reached, and whether a chain of imports that run reaches it from the site. */
type Reached = { byValue: boolean };

/**
 * Every module the site's sources reach, each marked by whether a chain of imports that run
 * reaches it, and each relative path the walk could not follow, which a new kind of import would
 * be. A path ending in a slash, or in `.` or `..`, names a folder, such as the build's output, not
 * a module.
 */
export const reachedFromSite = (
    sources: readonly string[] = sourcesIn(SITE)
): { reached: Map<string, Reached>; unresolved: string[] } => {
    const reached = new Map<string, Reached>();
    const unresolved = new Set<string>();
    const queue = sources.map((file) => ({ file, byValue: true }));
    while (queue.length > 0) {
        const { file, byValue } = queue.pop() as { file: string; byValue: boolean };
        const known = reached.get(file);
        if ((known && (known.byValue || !byValue)) || !isModule(file)) continue;
        reached.set(file, { byValue });
        for (const { path, kind, whole } of namedIn(file, readFileSync(file, 'utf8'))) {
            if (!whole || !path.startsWith('.') || /(^|\/)\.{0,2}$/.test(path)) continue;
            const target = resolved(file, path);
            if (target === undefined) unresolved.add(`${fromRoot(file)} names ${path}`);
            else queue.push({ file: target, byValue: byValue && kind !== 'type' });
        }
    }
    return { reached, unresolved: [...unresolved].sort() };
};

/** Every file outside the site that the site's sources reach, from the repository's root. */
export const reachedOutsideSite = (): { outside: string[]; unresolved: string[] } => {
    const { reached, unresolved } = reachedFromSite();
    const outside = [...reached.keys()].filter((file) => !file.startsWith(SITE + sep));
    return { outside: outside.map(fromRoot).sort(), unresolved };
};

/** Whether a path is the kit's source or build folder or lies inside one. */
const inKitSourceOrBuild = (path: string): boolean =>
    [join(KIT, 'src'), join(KIT, 'dist')].some(
        (folder) => path === folder || path.startsWith(folder + sep)
    );

/** Whether a path a module names points into the kit's source or build, or at the package. */
const intoKit = (from: string, path: string): boolean =>
    path.startsWith('@jasonsdevspace/design-kit') ||
    (path.startsWith('.') && inKitSourceOrBuild(join(dirname(from), path)));

/**
 * Each way the site's sources reach the kit other than through the release they pin: a module of
 * the kit's source or build that an import that runs reaches, and, in every other module the walk
 * reaches, an import or a read of a URL that points into the kit's source or build or names the
 * package, other than a declaration-level `import type` or `export type`.
 */
export const kitReachedOtherwise = (sources?: readonly string[]): string[] => {
    const { reached } = reachedFromSite(sources);
    const found: string[] = [];
    for (const [file, { byValue }] of reached) {
        if (inKitSourceOrBuild(file)) {
            if (byValue) found.push(`${fromRoot(file)} is reached by an import that runs`);
            continue;
        }
        for (const { path, kind } of namedIn(file, readFileSync(file, 'utf8')))
            if (kind !== 'type' && intoKit(file, path))
                found.push(`${fromRoot(file)} ${kind === 'read' ? 'reads' : 'imports'} ${path}`);
    }
    return found.sort();
};
