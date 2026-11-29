import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

import { ROUTES } from '../packages/site/src/routes.js';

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
 * `new URL(path, import.meta.url)` or found by `import.meta.resolve`, and `value` for every other
 * import, export or `require`, which runs. Under `verbatimModuleSyntax` an `import { type X }`
 * keeps the import, so it is a value.
 */
export type Kind = 'type' | 'read' | 'value';

/**
 * A path a module names and how. Where the module builds the path, from a template, a sum or a
 * variable, or loads through `createRequire`, `built` is true, the path is the code that builds
 * it, since the walk cannot know where it leads, and `head` is the text it begins with. `url` says
 * the path is read by `new URL(path, import.meta.url)`.
 */
export type Named = {
    readonly path: string;
    readonly kind: Kind;
    readonly built: boolean;
    readonly head: string;
    readonly url: boolean;
};

/** Whether a node is the identifier given. */
const isNamed = (node: ts.Node, name: string): boolean =>
    ts.isIdentifier(node) && node.text === name;

/** Whether a node is `import.meta` followed by the property given. */
const isMeta = (node: ts.Node | undefined, property: string): boolean =>
    node !== undefined &&
    ts.isPropertyAccessExpression(node) &&
    node.name.text === property &&
    ts.isMetaProperty(node.expression) &&
    node.expression.keywordToken === ts.SyntaxKind.ImportKeyword;

/** Whether a node is `new URL(path, import.meta.url)`. */
const isUrlFromModule = (node: ts.Node): node is ts.NewExpression =>
    ts.isNewExpression(node) &&
    isNamed(node.expression, 'URL') &&
    isMeta(node.arguments?.[1], 'url');

/** Whether a node is `createRequire(...).resolve`, which finds a file as an import would. */
const isRequireResolve = (node: ts.Node): boolean =>
    ts.isPropertyAccessExpression(node) &&
    node.name.text === 'resolve' &&
    ts.isCallExpression(node.expression) &&
    isNamed(node.expression.expression, 'createRequire');

/** The path a call loads or finds and how, for `import()`, `require`, and `import.meta.resolve`. */
const calling = (node: ts.CallExpression): [ts.Node | undefined, Kind] | undefined => {
    const callee = node.expression;
    if (callee.kind === ts.SyntaxKind.ImportKeyword || isNamed(callee, 'require'))
        return [node.arguments[0], 'value'];
    if (ts.isCallExpression(callee) && isNamed(callee.expression, 'createRequire'))
        return [node.arguments[0], 'value'];
    if (isMeta(callee, 'resolve') || isRequireResolve(callee)) return [node.arguments[0], 'read'];
    // A require made and kept to call later loads paths the walk cannot see.
    const parent = ts.isPropertyAccessExpression(node.parent) ? node.parent.parent : node.parent;
    const called =
        ts.isCallExpression(parent) &&
        (parent.expression === node || isRequireResolve(parent.expression));
    if (isNamed(callee, 'createRequire') && !called) return [node, 'value'];
    return undefined;
};

/** The path a node names and how, where it is an import, an export, a load or a read. */
const naming = (node: ts.Node): [ts.Node | undefined, Kind] | undefined => {
    if (ts.isImportDeclaration(node))
        return [node.moduleSpecifier, node.importClause?.isTypeOnly === true ? 'type' : 'value'];
    if (ts.isExportDeclaration(node))
        return [node.moduleSpecifier, node.isTypeOnly ? 'type' : 'value'];
    if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference))
        return [node.moduleReference.expression, node.isTypeOnly ? 'type' : 'value'];
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
        return [node.argument.literal, 'type'];
    if (ts.isCallExpression(node)) return calling(node);
    if (isUrlFromModule(node)) return [node.arguments?.[0], 'read'];
    return undefined;
};

/** The text a built path begins with: a template's head, or the first part of a sum. */
const headOf = (node: ts.Node): string => {
    if (ts.isTemplateExpression(node)) return node.head.text;
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken)
        return headOf(node.left);
    return ts.isStringLiteralLike(node) ? node.text : '';
};

/**
 * Whether a built path begins with the full name of a package other than the kit, which pins it
 * inside that package wherever the rest leads, since Node finds a package by its name in the
 * installed dependencies and never in the repository's workspaces by a path. The site finds the
 * files of the release it pins this way, under its alias.
 */
const pinnedToPackage = (head: string): boolean =>
    /^(@[^./][^/]*\/)?[^./@][^/]*\//.test(head) && !head.startsWith('@jasonsdevspace/design-kit');

/** Every path a module names, relative or bare, with how it names each. */
export const namedIn = (file: string, text: string): Named[] => {
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const named: Named[] = [];
    const visit = (node: ts.Node): void => {
        const [path, kind] = naming(node) ?? [];
        if (path && kind) {
            const head = headOf(path);
            const url = isUrlFromModule(node);
            if (ts.isStringLiteralLike(path))
                named.push({ path: path.text, kind, built: false, head: path.text, url });
            else if (pinnedToPackage(head))
                named.push({ path: head, kind, built: false, head, url });
            else named.push({ path: path.getText(source), kind, built: true, head, url });
        }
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

/**
 * How the walk reached a file: by a chain of imports that run, by a type somewhere along the way,
 * or only by a read, whose file is listed but not walked, since nothing in it runs.
 */
export type How = 'value' | 'type' | 'read';

/** The order in which one way of reaching a file outranks another. */
const RANK: Record<How, number> = { read: 0, type: 1, value: 2 };

/** How a file a module names is reached, from how the module was reached and how it names it. */
const onward = (from: How, kind: Kind): How => {
    if (kind === 'read') return 'read';
    return from === 'value' && kind === 'value' ? 'value' : 'type';
};

/**
 * Every file the site is built, tested or audited from, leaving out what is built or installed and
 * the test of how it reaches the kit, which names the paths it refuses. The site's text check reads
 * each of these for a path into the kit's workspace, in code, pages, sheets and comments alike.
 */
export const siteTextFiles = (): string[] =>
    [
        ...ROUTES.map(({ file }) => join(SITE, file)),
        join(SITE, 'vite.config.ts'),
        ...['src', 'e2e', 'bench'].flatMap((folder) =>
            readdirSync(join(SITE, folder), { recursive: true })
                .map(String)
                .map((file) => join(SITE, folder, file))
        ),
    ].filter((file) => /\.(tsx?|css|html)$/.test(file) && !file.endsWith('published.test.ts'));

/**
 * The paths a module outside the site's text check may build, each named with its file and the
 * code that builds it. The release record loads the controls of the release it has just packed and
 * unpacked, from a folder it makes at run time, which is the release the guard wants reached.
 */
export const BUILT_ALLOWED: readonly { readonly file: string; readonly path: string }[] = [
    { file: 'scripts/record.mjs', path: "pathToFileURL(join(dist, 'controls.js')).href" },
];

/** Whether a path is the folder given or lies inside it. */
const within = (path: string, folder: string): boolean =>
    path === folder || path.startsWith(folder + sep);

/**
 * Whether a module may build the path given. A file of the site's text check may build a read of a
 * URL whose fixed start lies in a folder that is neither inside the kit's workspace nor around it:
 * the part it builds could lead into the kit only through a `../design-kit` path written somewhere
 * in the site's files, and the text check refuses that anywhere in them. Any other module may
 * build only a path named in `BUILT_ALLOWED`.
 */
const mayBuild = (file: string, named: Named, textChecked: (file: string) => boolean): boolean => {
    if (
        BUILT_ALLOWED.some(
            (allowed) => allowed.file === fromRoot(file) && allowed.path === named.path
        )
    )
        return true;
    if (!named.url || !textChecked(file)) return false;
    const folder = resolve(dirname(file), named.head.slice(0, named.head.lastIndexOf('/') + 1));
    return !within(folder, KIT) && !within(KIT, folder);
};

/** Whether a file is one the site's text check reads. */
const inSiteText = (): ((file: string) => boolean) => {
    const files = new Set(siteTextFiles());
    return (file) => files.has(file);
};

/**
 * Every file the site's sources reach, each marked by how, and each path the walk could not
 * follow: a relative path that names no file, which a new kind of import would be, and, in a module
 * whose code runs, a path it builds. A path ending in a slash, or in `.` or `..`, names a folder,
 * such as the build's output, not a module.
 */
export const reachedFromSite = (
    sources: readonly string[] = sourcesIn(SITE),
    textChecked: (file: string) => boolean = inSiteText()
): { reached: Map<string, How>; unresolved: string[] } => {
    const reached = new Map<string, How>();
    const unresolved = new Set<string>();
    const queue: { file: string; how: How }[] = sources.map((file) => ({ file, how: 'value' }));
    for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
        const { file, how } = next;
        const known = reached.get(file);
        if (known !== undefined && RANK[known] >= RANK[how]) continue;
        reached.set(file, how);
        if (how === 'read' || !isModule(file)) continue;
        for (const named of namedIn(file, readFileSync(file, 'utf8'))) {
            const { path, kind, built } = named;
            if (built) {
                if (how === 'value' && !mayBuild(file, named, textChecked))
                    unresolved.add(`${fromRoot(file)} builds a path: ${path}`);
                continue;
            }
            if (!path.startsWith('.') || /(^|\/)\.{0,2}$/.test(path)) continue;
            const target = resolved(file, path);
            if (target === undefined) unresolved.add(`${fromRoot(file)} names ${path}`);
            else queue.push({ file: target, how: onward(how, kind) });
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
    within(path, join(KIT, 'src')) || within(path, join(KIT, 'dist'));

/** Whether a file of the kit's workspace may be reached in the way given. */
const mayReach = (file: string, how: How): boolean =>
    (isModule(file) && ['examples', 'e2e'].some((folder) => within(file, join(KIT, folder)))) ||
    (how === 'type' && within(file, join(KIT, 'src')));

/**
 * Whether a path a module names reaches the kit other than through an example or a test helper:
 * the package by name, or a path into the kit's source or build, or to a file of its workspace that
 * is not a module, such as its manifest or its reference.
 */
const intoKit = (from: string, path: string): boolean => {
    if (path.startsWith('@jasonsdevspace/design-kit')) return true;
    if (!path.startsWith('.')) return false;
    const target = join(dirname(from), path);
    return within(target, KIT) && (inKitSourceOrBuild(target) || !isModule(target));
};

/**
 * Each way the site's sources reach the kit other than through the release they pin, and each path
 * the walk could not follow, which could be one:
 *
 * - a file of the kit's workspace the walk reaches, other than a module of its examples or its test
 *   helpers, or a module of its source reached only by a type, which the compiler erases
 * - in a module whose code runs, an import, a load or a read that names the package or points into
 *   the kit's source or build, or at a file of its workspace that is not a module, other than a
 *   declaration-level `import type` or `export type`
 */
export const kitReachedOtherwise = (
    sources?: readonly string[],
    textChecked?: (file: string) => boolean
): string[] => {
    const { reached, unresolved } = reachedFromSite(sources, textChecked);
    const found = [...unresolved];
    for (const [file, how] of reached) {
        if (within(file, KIT) && !mayReach(file, how))
            found.push(
                `${fromRoot(file)} is reached ${how === 'value' ? 'by an import that runs' : `by a ${how}`}`
            );
        if (how !== 'value' || !isModule(file)) continue;
        for (const { path, kind, built } of namedIn(file, readFileSync(file, 'utf8')))
            if (!built && kind !== 'type' && intoKit(file, path))
                found.push(`${fromRoot(file)} ${kind === 'read' ? 'reads' : 'imports'} ${path}`);
    }
    return found.sort();
};
