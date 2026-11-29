import * as fs from 'node:fs';
import { builtinModules } from 'node:module';
import { dirname, join, normalize, sep } from 'node:path';

import ts from 'typescript';

/*
 * What the walk knows of files: where the kit's own files are, how a path is judged, and how a
 * specifier finds a module or a package, as Node and a bundler find them.
 */

/** How a file reaches another: to run it as a module, or to read it in any other way. */
export type Use = 'module' | 'read';

/** What the walk reads a file as. */
export type Kind = 'module' | 'sheet' | 'page';

/** How a specifier is read: as an import, a require, a URL, or a sheet's or a page's path. */
export type Style = 'import' | 'require' | 'url';

/** A specifier to follow: the file it is in, the file it resolves from, its text and its use. */
export interface Spec {
    readonly from: string;
    readonly base: string;
    /** What the file writes, for a refusal to show. */
    readonly at: string;
    readonly spec: string;
    readonly use: Use;
    readonly style: Style;
}

/** What a module, a sheet or a page asks of the walk as it is read. */
export interface Context {
    readonly refuse: (from: string, at: string, why: string) => void;
    /** Whether a built path is named, by the file it is in and its text, marking the name met. */
    readonly isNamed: (from: string, text: string) => boolean;
    /** Judges a path and queues it for the walk. */
    readonly reach: (from: string, at: string, path: string, use: Use) => void;
    readonly follow: (spec: Spec) => void;
    /** Follows a path a sheet or a page writes, or a module writes as markup. */
    readonly followMarkup: (from: string, at: string, spec: string, use: Use) => void;
    /** The folder a package a specifier names is installed in, looked for from a file up. */
    readonly packageAt: (base: string, spec: string) => string | undefined;
}

/** The extensions of a module the walk parses. */
export const MODULES = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs'];

/** For a module named with a script's extension, the sources a bundler tries in its place. */
const SOURCES_OF = new Map([
    ['.js', ['.ts', '.tsx']],
    ['.jsx', ['.tsx']],
    ['.mjs', ['.mts']],
    ['.cjs', ['.cts']],
]);

export const extensionOf = (file: string): string =>
    /\.[^./\\]+$/.exec(file)?.[0].toLowerCase() ?? '';
export const isModule = (file: string): boolean => MODULES.includes(extensionOf(file));

/** What the walk reads a file as, by its extension, or nothing it reads. */
export const kindOf = (file: string): Kind | undefined => {
    if (isModule(file)) return 'module';
    if (extensionOf(file) === '.css') return 'sheet';
    return extensionOf(file) === '.html' ? 'page' : undefined;
};

/** Whether a path is in a folder, or is the folder itself. */
export const within = (path: string, folder: string): boolean =>
    path === folder || path.startsWith(folder + sep);

const exists = (path: string): boolean => {
    try {
        fs.lstatSync(path);
        return true;
    } catch {
        return false;
    }
};
export const isFile = (path: string): boolean => fs.existsSync(path) && fs.statSync(path).isFile();
const isFolder = (path: string): boolean => fs.existsSync(path) && fs.statSync(path).isDirectory();

/**
 * A path with every link in it followed, as the file system follows them, in the case it keeps,
 * as far as the path exists, and the rest of it as written. A link that leads nowhere gives back
 * nothing.
 */
export const realOf = (path: string): string | undefined => {
    let at = path;
    const rest: string[] = [];
    while (!exists(at)) {
        const up = dirname(at);
        if (up === at) return path;
        rest.unshift(at.slice(up.length).replace(/^[\\/]/, ''));
        at = up;
    }
    try {
        return join(fs.realpathSync.native(at), ...rest);
    } catch {
        return undefined;
    }
};

/** Whether a path is inside an installed package. */
export const isInstalled = (path: string): boolean => path.split(sep).includes('node_modules');

/** The kit's workspace and its own files, each with its links followed. */
export interface Kit {
    readonly workspace: string;
    readonly own: readonly string[];
}

const readJson = (file: string): unknown => JSON.parse(fs.readFileSync(file, 'utf8'));

/** The folders a workspace pattern of the root's `package.json` names. */
const foldersOf = (root: string, pattern: string): string[] => {
    if (!/^[\w.-]+(\/[\w.-]+)*(\/\*)?$/.test(pattern))
        throw new Error(`the walk cannot read the workspace pattern ${pattern}`);
    if (!pattern.endsWith('/*')) return [join(root, pattern)];
    const parent = join(root, pattern.slice(0, -2));
    return isFolder(parent)
        ? ts.sys.getDirectories(parent).map((folder) => join(parent, folder))
        : [];
};

/** The workspace of the repository whose package has the name given. */
const workspaceOf = (root: string, name: string): string => {
    const { workspaces = [] } = readJson(join(root, 'package.json')) as { workspaces?: string[] };
    const workspace = workspaces
        .flatMap((pattern) => foldersOf(root, pattern))
        .find((folder) => {
            const file = join(folder, 'package.json');
            return isFile(file) && (readJson(file) as { name?: string }).name === name;
        });
    if (workspace === undefined) throw new Error(`the walk finds no workspace named ${name}`);
    return workspace;
};

/**
 * The kit's workspace and its own files: its `package.json`, the sources its build reads and the
 * folder it writes, from its build's settings, and every file it publishes. A published name with
 * a pattern in it stands for the whole folder above the pattern.
 */
export const kitOf = (root: string, name: string): Kit => {
    const workspace = workspaceOf(root, name);
    const settings = join(workspace, 'tsconfig.build.json');
    const read = ts.readConfigFile(settings, (file) => ts.sys.readFile(file));
    const options = (read.config as { compilerOptions?: { rootDir?: string; outDir?: string } })
        .compilerOptions;
    if (read.error !== undefined || options?.rootDir === undefined || options.outDir === undefined)
        throw new Error(`the walk cannot tell the kit's sources and build from ${settings}`);
    const { files = [] } = readJson(join(workspace, 'package.json')) as { files?: string[] };
    const published = files
        .filter((file) => !file.startsWith('!'))
        .map((file) => join(workspace, file.split(/[*?[{]/)[0] ?? ''));
    const own = [
        join(workspace, 'package.json'),
        join(workspace, options.rootDir),
        join(workspace, options.outDir),
        ...published,
    ];
    return {
        workspace: realOf(workspace) ?? workspace,
        own: own.map((path) => realOf(path) ?? path),
    };
};

/**
 * Why a path may not be reached for a use, or nothing where it may: the kit's own files, the
 * kit's workspace or a folder holding it, or anything in the workspace but a module run.
 */
export const whyNot = (kit: Kit, path: string, use: Use): string | undefined => {
    const at = normalize(path).replace(/[\\/]+$/, '') || sep;
    if (kit.own.some((own) => within(at, own))) return "it lands in the kit's own files";
    if (at === kit.workspace) return "it lands on the kit's workspace itself";
    if (within(kit.workspace, at)) return "it lands on a folder that holds the kit's workspace";
    if (within(at, kit.workspace) && (use === 'read' || !isModule(at)))
        return "it reads the kit's workspace rather than the release";
    return undefined;
};

/** A specifier that names a package: not relative, not absolute, and not a URL. */
export const namesPackage = (spec: string): boolean =>
    !/^(\.{1,2}($|\/)|\/|#)/.test(spec) && !/^[a-z][a-z\d+.-]*:/i.test(spec);

/** The package a specifier names and the path in it, without a query or a hash. */
export const packageOf = (spec: string): { name: string; sub: string } => {
    const bare = spec.split(/[?#]/)[0] ?? '';
    const parts = bare.split('/');
    const name = (bare.startsWith('@') ? parts.slice(0, 2) : parts.slice(0, 1)).join('/');
    return { name, sub: bare.slice(name.length) };
};

/** Whether a specifier names a module Node builds in. */
export const isBuiltin = (spec: string): boolean =>
    spec.startsWith('node:') || builtinModules.includes(packageOf(spec).name);

/** The folder of the package a name gives, looked for from a folder up, as Node does. */
export const packageFolder = (from: string, name: string): string | undefined => {
    for (let at = from; ; at = dirname(at)) {
        const folder = join(at, 'node_modules', name);
        if (exists(folder)) return folder;
        if (dirname(at) === at) return undefined;
    }
};

/** The index module of a folder that is no package, or nothing. */
const indexOf = (path: string): string | undefined => {
    if (!isFolder(path) || isFile(join(path, 'package.json'))) return undefined;
    return [...MODULES, '.json']
        .map((each) => join(path, `index${each}`))
        .find((file) => isFile(file));
};

/** The file a module path names, as a bundler finds it, or nothing. */
export const moduleFile = (path: string): string | undefined => {
    if (isFile(path)) return path;
    const extension = extensionOf(path);
    const sources = (SOURCES_OF.get(extension) ?? []).map(
        (source) => path.slice(0, -extension.length) + source
    );
    const added = MODULES.includes(extension)
        ? []
        : [...MODULES, '.json'].map((each) => path + each);
    return [...sources, ...added].find((file) => isFile(file)) ?? indexOf(path);
};
