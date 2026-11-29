import { readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import ts from 'typescript';

import { walkModule } from './modules.js';
import { readPage } from './pages.js';
import {
    type Context,
    isBuiltin,
    isFile,
    isInstalled,
    isModule,
    type Kind,
    kindOf,
    type Kit,
    kitOf,
    moduleFile,
    namesPackage,
    packageFolder,
    packageOf,
    realOf,
    type Spec,
    type Use,
    whyNot,
    within,
} from './paths.js';
import { readSheet } from './sheets.js';

/*
 * A walk of what the site reaches, from its own sources through every module, sheet and page they
 * reach, that tells where each import, load and read lands. The site may reach the kit only
 * through the release it pins, so the walk refuses whatever lands in the kit's own files, the
 * sources its build reads, the folder its build writes and the files it publishes, by any path, a
 * package name, a link or a read. Other modules in the kit's workspace, the examples and the test
 * helpers, may be imported, and the walk follows them on, but nothing else of the workspace may be
 * read, since what is read there is the workspace's copy rather than the release's.
 *
 * The walk refuses what it cannot follow rather than guess: a path built at run time, a form of
 * import or read it does not know, a module it cannot find or parse. A built path passes only where
 * it is named, with its reason, by the file it is in and its text.
 */

/** A built path let through by name: the file it is in, the call or `new` as written, and why. */
export interface Named {
    readonly file: string;
    readonly text: string;
    readonly why: string;
}

/** What the walk refused: the file, from the repository's root, what it found there, and why. */
export interface Refusal {
    readonly file: string;
    readonly at: string;
    readonly why: string;
}

export interface Walk {
    readonly refused: readonly Refusal[];
    /** Every file the walk read, from the repository's root. */
    readonly reached: readonly string[];
    /** Where each start writes a path the walk followed, as offsets into its text. */
    readonly followed: ReadonlyMap<string, readonly (readonly [number, number])[]>;
}

export interface Options {
    /** The repository's root, whose `package.json` names its workspaces. */
    readonly root: string;
    /** The site's folder, which a page or a sheet names as `/`. */
    readonly site: string;
    /** The kit's package name. */
    readonly kit: string;
    /** The files the walk starts from. */
    readonly starts: readonly string[];
    readonly named?: readonly Named[];
    /** Text for a start in place of what is on disk, or for a start that is not there. */
    readonly texts?: ReadonlyMap<string, string>;
}

/** A call or a `new` as written, without the spaces and trailing commas a formatter moves. */
export const textKey = (text: string): string =>
    text.replace(/\s+/g, '').replace(/,([)\]}])/g, '$1');

/** The state of one walk. */
interface State {
    readonly options: Options;
    readonly kit: Kit;
    readonly root: string;
    readonly refused: Refusal[];
    readonly reached: Set<string>;
    readonly followed: Map<string, [number, number][]>;
    readonly used: Set<Named>;
    readonly queue: { file: string; kind: Kind }[];
}

const nameIn = (state: State, file: string): string =>
    relative(within(file, state.root) ? state.root : state.options.root, file)
        .split(sep)
        .join('/');

/** Where a path is written: the file and what it writes there. */
interface Where {
    readonly from: string;
    readonly at: string;
}

const refuseIn = (state: State, file: string, at: string, why: string) => {
    state.refused.push({
        file: nameIn(state, file),
        at: at.replace(/\s+/g, ' ').slice(0, 200),
        why,
    });
};

/**
 * Judges a path reached, as written and with every link followed, and queues it for the walk
 * where it is a module, a sheet or a page in the repository outside installed packages.
 */
const reachIn = (state: State, where: Where, path: string, use: Use) => {
    const { from, at } = where;
    const real = realOf(path);
    if (real === undefined) {
        refuseIn(state, from, at, 'it reaches through a link that leads nowhere');
        return;
    }
    const why = whyNot(state.kit, path, use) ?? whyNot(state.kit, real, use);
    if (why !== undefined) {
        refuseIn(state, from, at, why);
        return;
    }
    const kind = kindOf(real);
    if (kind !== undefined && isFile(real) && within(real, state.root) && !isInstalled(real))
        state.queue.push({ file: real, kind });
};

/**
 * Follows a specifier that names a package. The kit's own package by any name refuses, an
 * installed package outside the repository's workspaces ends the walk, and anything else refuses,
 * since the walk cannot tell where it leads. In a sheet or a page the name is a path beside the
 * file as well, so there a name no package holds is that path alone.
 */
const reachPackage = (state: State, spec: Spec, markup: boolean) => {
    const { from, at } = spec;
    const { name, sub } = packageOf(spec.spec);
    if (isBuiltin(spec.spec)) return;
    const folder =
        /^(@[\w.-]+\/)?[\w.-]+$/.test(name) && !name.startsWith('.')
            ? packageFolder(dirname(spec.base), name)
            : undefined;
    const real = folder === undefined ? undefined : realOf(folder);
    if (folder === undefined || real === undefined) {
        if (!markup) refuseIn(state, from, at, 'it names a package that is not installed');
        return;
    }
    if (within(real, state.kit.workspace) || within(state.kit.workspace, real))
        refuseIn(state, from, at, "it names the kit's package, which links to its workspace");
    else if (!isInstalled(real))
        refuseIn(
            state,
            from,
            at,
            'it names a package in the workspaces, which the walk does not follow'
        );
    else if (sub !== '') reachIn(state, spec, join(folder, sub), spec.use);
};

/** The paths a specifier names, read as a URL and as a file path, which differ on an escape. */
const pathsOf = (spec: Spec, scheme: string | undefined): Set<string> => {
    const paths = new Set<string>();
    const url = URL.parse(spec.spec, pathToFileURL(spec.base));
    if (url?.protocol === 'file:') paths.add(fileURLToPath(url));
    if (scheme === undefined)
        paths.add(resolve(dirname(spec.base), spec.spec.split(/[?#]/)[0] ?? ''));
    return paths;
};

/** Follows a path a module runs, which must name a module the walk can find. */
const followModule = (state: State, spec: Spec, paths: Set<string>) => {
    const { from, at } = spec;
    const found = [...paths].map((path) => ({ path, file: moduleFile(path) }));
    for (const { path, file } of found) {
        const why = whyNot(state.kit, path, 'module');
        if (why !== undefined) {
            refuseIn(state, from, at, why);
            return;
        }
        // A reading that names no file could be another reading of the same specifier.
        if (file !== undefined) reachIn(state, spec, file, isModule(file) ? 'module' : 'read');
    }
    if (found.every(({ file }) => file === undefined))
        refuseIn(state, from, at, 'it names a module the walk cannot find');
};

/**
 * Settles a specifier by its scheme where that is all it takes: a subpath of the package's own
 * imports, which the walk does not follow, a URL of the web or a builtin, which name no file of
 * the repository, and a scheme the walk does not know. Gives back whether it settled the
 * specifier, and the scheme where it did not.
 */
const settledByScheme = (state: State, spec: Spec): { settled: boolean; scheme?: string } => {
    const { from, at, style } = spec;
    const text = spec.spec;
    if (text.startsWith('#')) {
        if (style !== 'url')
            refuseIn(state, from, at, "it names a subpath of the package's own imports");
        return { settled: true };
    }
    const scheme = /^([a-z][a-z\d+.-]*):/i.exec(text)?.[1]?.toLowerCase();
    if (/^(https?:)?\/\//i.test(text) || /^(mailto|tel)$/.test(scheme ?? ''))
        return { settled: true };
    if ((scheme === 'data' && style === 'url') || (scheme === 'node' && style !== 'url'))
        return { settled: true };
    if (scheme !== undefined && scheme !== 'file') {
        refuseIn(state, from, at, `it names a ${scheme}: URL the walk cannot follow`);
        return { settled: true };
    }
    return scheme === undefined ? { settled: false } : { settled: false, scheme };
};

/**
 * Follows a specifier a module imports or loads, or a path it reads. A path is resolved as a URL
 * and as a file path both, and each is judged. A module that cannot be found refuses, since the
 * walk cannot follow it, where a read of a missing file is judged by its path alone.
 */
const followIn = (state: State, spec: Spec): void => {
    const { settled, scheme } = settledByScheme(state, spec);
    if (settled) return;
    if (spec.style !== 'url' && namesPackage(spec.spec)) {
        reachPackage(state, spec, false);
        return;
    }
    // A query or a hash asks the bundler for the file as something other than a module.
    const use = /[?#]/.test(spec.spec) && scheme === undefined ? 'read' : spec.use;
    const paths = pathsOf(spec, scheme);
    if (use === 'module') followModule(state, spec, paths);
    else for (const path of paths) reachIn(state, spec, path, 'read');
};

/**
 * Follows a path a sheet or a page writes. A path from `/` is the site's to the bundler and the
 * file system's as written, `/@fs/` is the file system's, and a name without a dot or a slash
 * before it is a path beside the file to a browser and a package to the bundler, so each is
 * followed as both.
 */
const followMarkupIn = (state: State, where: Where, written: string, use: Use) => {
    const { from, at } = where;
    const spec = written.trim();
    if (spec === '' || spec.startsWith('#')) return;
    if (/^javascript:/i.test(spec) || (/^data:/i.test(spec) && use === 'module')) {
        refuseIn(state, from, at, 'it runs code the walk cannot read');
        return;
    }
    const asFile = (path: string) => {
        const url = URL.parse(`file://${path.split(/[?#]/)[0] ?? ''}`);
        if (url === null) refuseIn(state, from, at, 'it names a path the walk cannot read');
        else reachIn(state, where, fileURLToPath(url), use);
    };
    if (spec.startsWith('/@fs/')) {
        asFile(spec.slice('/@fs'.length));
        return;
    }
    if (/^\/(?!\/)/.test(spec)) {
        followIn(state, {
            from,
            base: join(state.options.site, 'index.html'),
            at,
            spec: `.${spec}`,
            use,
            style: 'url',
        });
        asFile(spec);
        return;
    }
    followIn(state, { from, base: from, at, spec, use, style: 'url' });
    const bare = spec.replace(/^~/, '');
    if (namesPackage(bare))
        reachPackage(state, { from, base: from, at, spec: bare, use, style: 'import' }, true);
};

const contextOf = (state: State): Context => ({
    refuse: (from, at, why) => {
        refuseIn(state, from, at, why);
    },
    isNamed: (from, text) => {
        const key = textKey(text);
        const name = (state.options.named ?? []).find(
            (each) => each.file === nameIn(state, from) && textKey(each.text) === key
        );
        if (name !== undefined) state.used.add(name);
        return name !== undefined;
    },
    reach: (from, at, path, use) => {
        reachIn(state, { from, at }, path, use);
    },
    follow: (spec) => {
        followIn(state, spec);
    },
    followMarkup: (from, at, spec, use) => {
        followMarkupIn(state, { from, at }, spec, use);
    },
    packageAt: (base, spec) => packageFolder(dirname(base), packageOf(spec).name),
});

/** Reads a sheet, following each path it names, and marks each in the spans given. */
const walkSheet = (
    state: State,
    sheet: { file: string; text: string; offset: number },
    spans?: [number, number][]
) => {
    const { file, text, offset } = sheet;
    const read = readSheet(text);
    for (const problem of read.problems) refuseIn(state, file, problem.at, problem.why);
    for (const ref of read.refs) {
        if (offset >= 0) spans?.push([ref.at[0] + offset, ref.at[1] + offset]);
        followMarkupIn(
            state,
            { from: file, at: text.slice(ref.at[0], ref.at[1]) },
            ref.spec,
            'read'
        );
    }
};

/** Reads a page, its tags and the scripts and sheets it writes. */
const walkPage = (
    state: State,
    page: { file: string; text: string },
    spans?: [number, number][]
) => {
    const { file, text } = page;
    const read = readPage(text);
    for (const problem of read.problems) refuseIn(state, file, problem.at, problem.why);
    for (const ref of read.refs) {
        spans?.push([ref.at[0], ref.at[1]]);
        followMarkupIn(state, { from: file, at: ref.tag }, ref.spec, ref.runs ? 'module' : 'read');
    }
    for (const [index, inline] of read.inline.entries()) {
        if (inline.kind === 'sheet')
            walkSheet(state, { file, text: inline.text, offset: inline.offset }, spans);
        else
            walkModule(
                contextOf(state),
                // The page's own name, so its paths resolve from the page.
                {
                    file: `${file}.inline-${String(index)}.js`,
                    text: inline.text,
                    kind: ts.ScriptKind.JS,
                },
                undefined
            );
    }
};

const walkFile = (
    state: State,
    file: { path: string; kind: Kind; text: string },
    spans?: [number, number][]
) => {
    if (file.kind === 'module')
        walkModule(contextOf(state), { file: file.path, text: file.text }, spans);
    if (file.kind === 'sheet')
        walkSheet(state, { file: file.path, text: file.text, offset: 0 }, spans);
    if (file.kind === 'page') walkPage(state, { file: file.path, text: file.text }, spans);
};

const textAt = (state: State, path: string): string | undefined => {
    const given = state.options.texts?.get(path);
    if (given !== undefined) return given;
    try {
        return readFileSync(path, 'utf8');
    } catch {
        return undefined;
    }
};

/**
 * Walks a start. A start is the site's own file, but one linked into the kit's workspace would
 * run or read the workspace's file, so its path with its links followed is judged first, and it
 * is read from there, as Node and the bundler read a linked module.
 */
const walkStart = (state: State, start: string) => {
    const kind = kindOf(start);
    const text = textAt(state, start);
    const real = realOf(start) ?? start;
    state.reached.add(real);
    if (kind === undefined || text === undefined) {
        refuseIn(state, start, start, 'the walk cannot read it');
        return;
    }
    const why = whyNot(state.kit, real, kind === 'module' ? 'module' : 'read');
    if (why !== undefined) {
        refuseIn(state, start, start, why);
        return;
    }
    const spans: [number, number][] = [];
    state.followed.set(nameIn(state, start), spans);
    walkFile(state, { path: real, kind, text }, spans);
};

export const walk = (options: Options): Walk => {
    const root = realOf(options.root) ?? options.root;
    const state: State = {
        options,
        kit: kitOf(options.root, options.kit),
        root,
        refused: [],
        reached: new Set(),
        followed: new Map(),
        used: new Set(),
        queue: [],
    };
    for (const start of options.starts) walkStart(state, start);
    for (let next = state.queue.shift(); next !== undefined; next = state.queue.shift()) {
        if (state.reached.has(next.file)) continue;
        state.reached.add(next.file);
        const text = textAt(state, next.file);
        if (text === undefined) refuseIn(state, next.file, next.file, 'the walk cannot read it');
        else walkFile(state, { path: next.file, kind: next.kind, text });
    }
    for (const name of options.named ?? [])
        if (!state.used.has(name))
            refuseIn(
                state,
                join(options.root, name.file),
                name.text,
                'it is named but the walk never meets it'
            );
    const seen = new Set<string>();
    const refused = state.refused.filter((each) => {
        const key = `${each.file}\n${each.at}\n${each.why}`;
        const first = !seen.has(key);
        seen.add(key);
        return first;
    });
    return {
        refused,
        reached: [...state.reached].map((file) => nameIn(state, file)).sort(),
        followed: state.followed,
    };
};
