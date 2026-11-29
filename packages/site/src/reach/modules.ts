import * as fs from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import ts from 'typescript';

import { type Context, namesPackage, packageOf, type Style, type Use } from './paths.js';

/*
 * The walk's reader of a module. It finds every way a module names another, imports, exports,
 * dynamic imports, requires, `createRequire`, `import.meta.resolve`, `import x = require()`, URLs,
 * workers and reads through the file module, and works out the path each names from what the module
 * writes: strings, templates and sums of them, `import.meta`, constants the module declares once,
 * and the URL and path functions Node gives. A path it cannot work out is built at run time, and
 * refused unless it is named.
 */

/** A value the walk can work out without running the module. */
type Value =
    | { readonly kind: 'text'; readonly text: string }
    | { readonly kind: 'url'; readonly url: URL }
    | { readonly kind: 'path'; readonly path: string };

const FS = new Set(['fs', 'node:fs', 'fs/promises', 'node:fs/promises']);
const PATH = new Set(['path', 'node:path', 'path/posix', 'node:path/posix']);
const URLS = new Set(['url', 'node:url']);
const MODULE = new Set(['module', 'node:module']);

/** Every function of the file module, by name. */
const FS_FUNCTIONS = new Set(Object.keys(fs));

/** The file functions that take a handle rather than a path. */
const BY_HANDLE = new Set(
    [
        'close',
        'read',
        'readv',
        'write',
        'writev',
        'fstat',
        'fsync',
        'fdatasync',
        'ftruncate',
        'futimes',
        'fchmod',
        'fchown',
    ].flatMap((name) => [name, `${name}Sync`])
);

/** The file functions that take two paths. */
const TWO_PATHS = new Set(
    ['copyFile', 'cp', 'rename', 'link', 'symlink'].flatMap((name) => [name, `${name}Sync`])
);

/** The members of `import.meta` that load or read nothing, or that the walk follows. */
const META = new Set(['url', 'filename', 'dirname', 'resolve', 'env', 'main']);

/** The names that load or read a file, which a module may not pass on or take out by name. */
const LOADERS = new Set(['require', 'createRequire', 'URL', 'Worker', 'SharedWorker']);

/** The names a module gives the functions of Node's modules it imports. */
interface Bindings {
    readonly names: Map<string, { readonly module: Set<string>; readonly name: string }>;
    readonly spaces: Map<string, Set<string>>;
    /** How many times the module declares each name, anywhere in it. */
    readonly declared: Map<string, number>;
    readonly consts: Map<string, ts.Expression>;
}

const GROUPS = [FS, PATH, URLS, MODULE];

const bindImport = (bindings: Bindings, statement: ts.ImportDeclaration) => {
    if (!ts.isStringLiteral(statement.moduleSpecifier)) return;
    const from = statement.moduleSpecifier.text;
    const group = GROUPS.find((each) => each.has(from));
    const clause = statement.importClause;
    if (group === undefined || clause === undefined) return;
    if (clause.name) bindings.spaces.set(clause.name.text, group);
    const named = clause.namedBindings;
    if (named && ts.isNamespaceImport(named)) bindings.spaces.set(named.name.text, group);
    if (named && ts.isNamedImports(named))
        for (const each of named.elements) {
            const name = (each.propertyName ?? each.name).text;
            // The promises of the file module are a namespace of their own.
            if (group === FS && name === 'promises') bindings.spaces.set(each.name.text, group);
            else bindings.names.set(each.name.text, { module: group, name });
        }
};

/** Counts every name a declaration gives, a pattern's names among them. */
const countNames = (declared: Map<string, number>, name: ts.BindingName | undefined) => {
    if (name === undefined) return;
    if (ts.isIdentifier(name)) declared.set(name.text, (declared.get(name.text) ?? 0) + 1);
    else
        for (const element of name.elements)
            if (!ts.isOmittedExpression(element)) countNames(declared, element.name);
};

const bindingsOf = (source: ts.SourceFile): Bindings => {
    const bindings: Bindings = {
        names: new Map(),
        spaces: new Map(),
        declared: new Map(),
        consts: new Map(),
    };
    for (const statement of source.statements) {
        if (ts.isImportDeclaration(statement)) bindImport(bindings, statement);
        if (
            ts.isVariableStatement(statement) &&
            (statement.declarationList.flags & ts.NodeFlags.Const) !== 0
        )
            for (const each of statement.declarationList.declarations)
                if (ts.isIdentifier(each.name) && each.initializer)
                    bindings.consts.set(each.name.text, each.initializer);
    }
    const count = (node: ts.Node): void => {
        if (ts.isVariableDeclaration(node) || ts.isParameter(node))
            countNames(bindings.declared, node.name);
        if (
            ts.isFunctionDeclaration(node) ||
            ts.isFunctionExpression(node) ||
            ts.isClassDeclaration(node) ||
            ts.isClassExpression(node)
        )
            countNames(bindings.declared, node.name);
        ts.forEachChild(node, count);
    };
    count(source);
    return bindings;
};

export const unwrap = (node: ts.Expression): ts.Expression => {
    let at = node;
    while (
        ts.isParenthesizedExpression(at) ||
        ts.isAsExpression(at) ||
        ts.isNonNullExpression(at) ||
        ts.isSatisfiesExpression(at) ||
        ts.isTypeAssertionExpression(at)
    )
        at = at.expression;
    return at;
};

const isMeta = (node: ts.Node, name?: string): boolean =>
    ts.isPropertyAccessExpression(node) &&
    ts.isMetaProperty(node.expression) &&
    node.expression.keywordToken === ts.SyntaxKind.ImportKeyword &&
    (name === undefined || node.name.text === name);

/** The name of a callee, by name, as a property, or by a key, or nothing. */
const nameOf = (callee: ts.Expression): string | undefined => {
    const at = unwrap(callee);
    if (ts.isIdentifier(at)) return at.text;
    if (ts.isPropertyAccessExpression(at)) return at.name.text;
    if (ts.isElementAccessExpression(at) && ts.isStringLiteralLike(at.argumentExpression))
        return at.argumentExpression.text;
    return undefined;
};

/** Whether a `new` or a call makes a URL: `new URL`, `new globalThis.URL` or `URL.parse`. */
const isUrl = (node: ts.Node): boolean => {
    if (ts.isNewExpression(node)) return nameOf(node.expression) === 'URL';
    if (!ts.isCallExpression(node)) return false;
    const callee = unwrap(node.expression);
    return (
        ts.isPropertyAccessExpression(callee) &&
        callee.name.text === 'parse' &&
        nameOf(callee.expression) === 'URL'
    );
};

/** The operators that hand their right side on as it is. */
const HANDS_ON = new Set([
    ts.SyntaxKind.EqualsToken,
    ts.SyntaxKind.BarBarToken,
    ts.SyntaxKind.QuestionQuestionToken,
    ts.SyntaxKind.AmpersandAmpersandToken,
    ts.SyntaxKind.BarBarEqualsToken,
    ts.SyntaxKind.QuestionQuestionEqualsToken,
    ts.SyntaxKind.AmpersandAmpersandEqualsToken,
    ts.SyntaxKind.CommaToken,
]);

/** Whether a reference to a node passes it on, where the walk cannot see it used. */
const passedOn = (node: ts.Expression): boolean => {
    const parent = node.parent;
    if (ts.isCallExpression(parent) || ts.isNewExpression(parent))
        return parent.arguments?.includes(node) === true;
    if (ts.isVariableDeclaration(parent) || ts.isPropertyAssignment(parent))
        return parent.initializer === node;
    if (ts.isBinaryExpression(parent))
        return parent.right === node && HANDS_ON.has(parent.operatorToken.kind);
    if (ts.isArrowFunction(parent)) return parent.body === node;
    return (
        ts.isArrayLiteralExpression(parent) ||
        ts.isShorthandPropertyAssignment(parent) ||
        ts.isReturnStatement(parent) ||
        ts.isExportAssignment(parent) ||
        ts.isSpreadElement(parent) ||
        ts.isConditionalExpression(parent)
    );
};

/** The text of a value, as JavaScript writes a path or a URL into a string. */
const textOf = (value: Value | undefined): string | undefined => {
    if (value?.kind === 'path') return value.path;
    return value?.kind === 'url' ? value.url.href : value?.text;
};

/** The file a value names, where it names one by a path or a `file:` URL, or nothing. */
const fileOf = (value: Value | undefined): string | undefined => {
    if (value?.kind === 'path') return value.path;
    if (value?.kind === 'url')
        return value.url.protocol === 'file:' ? fileURLToPath(value.url) : '';
    if (value?.text.startsWith('file:') === true) return fileURLToPath(value.text);
    return value?.text.startsWith('/') === true ? value.text : undefined;
};

/** What reading a module needs: the module, its bindings and the walk. */
interface Reading {
    readonly file: string;
    readonly source: ts.SourceFile;
    readonly bindings: Bindings;
    readonly context: Context;
    readonly spans: [number, number][] | undefined;
    readonly evaluating: Set<string>;
}

/** The module a callee calls a function of, and the function's name, or nothing. */
const calleeOf = (reading: Reading, callee: ts.Expression) => {
    const at = unwrap(callee);
    const { names, spaces } = reading.bindings;
    if (ts.isIdentifier(at)) return names.get(at.text);
    if (!ts.isPropertyAccessExpression(at)) return undefined;
    const object = unwrap(at.expression);
    if (ts.isIdentifier(object) && spaces.has(object.text))
        return { module: spaces.get(object.text) ?? FS, name: at.name.text };
    // The promises of the file module, as `fs.promises.readFile`.
    if (
        ts.isPropertyAccessExpression(object) &&
        object.name.text === 'promises' &&
        ts.isIdentifier(object.expression) &&
        spaces.get(object.expression.text) === FS
    )
        return { module: FS, name: at.name.text };
    return undefined;
};

/** Whether a callee makes a require, by any name `createRequire` goes by. */
const isRequireMaker = (reading: Reading, callee: ts.Expression): boolean =>
    nameOf(callee) === 'createRequire' || calleeOf(reading, callee)?.name === 'createRequire';

/** Whether a callee is `require` itself, by name, as a property or by a key. */
const isRequire = (callee: ts.Expression): boolean => nameOf(callee) === 'require';

/** The file a `require` resolves from: the module, or the base given `createRequire`. */
const requireBase = (reading: Reading, node: ts.Expression): string | undefined => {
    const at = unwrap(node);
    if (isRequire(at)) return reading.file;
    if (!ts.isCallExpression(at) || !isRequireMaker(reading, at.expression)) return undefined;
    const base = at.arguments[0] && evaluate(reading, at.arguments[0]);
    const file = fileOf(base);
    return file === '' ? undefined : file;
};

/** A resolution of a specifier from a base, as the path it would load, without judging it. */
const resolvedFrom = (reading: Reading, spec: string, base: string): Value | undefined => {
    if (namesPackage(spec)) {
        const folder = reading.context.packageAt(base, spec);
        return folder === undefined
            ? undefined
            : { kind: 'path', path: join(folder, packageOf(spec).sub) };
    }
    const url = URL.parse(spec, pathToFileURL(base));
    return url?.protocol === 'file:' ? { kind: 'path', path: fileURLToPath(url) } : undefined;
};

const evaluateTemplate = (reading: Reading, at: ts.TemplateExpression): Value | undefined => {
    let text = at.head.text;
    for (const span of at.templateSpans) {
        const value = evaluate(reading, span.expression);
        if (value?.kind !== 'text') return undefined;
        text += value.text + span.literal.text;
    }
    return { kind: 'text', text };
};

/**
 * A name the module declares once, as a constant at its top, worked out from what it is set to. A
 * name declared again anywhere in the module could be another binding, so it is not worked out.
 */
const evaluateName = (reading: Reading, at: ts.Identifier): Value | undefined => {
    const init = reading.bindings.consts.get(at.text);
    if (init === undefined || reading.evaluating.has(at.text)) return undefined;
    if ((reading.bindings.declared.get(at.text) ?? 0) !== 1) return undefined;
    reading.evaluating.add(at.text);
    const value = evaluate(reading, init);
    reading.evaluating.delete(at.text);
    return value;
};

const evaluateUrl = (
    reading: Reading,
    at: ts.NewExpression | ts.CallExpression
): Value | undefined => {
    const args = at.arguments ?? [];
    const spec = textOf(args[0] && evaluate(reading, args[0]));
    const base = args[1] && textOf(evaluate(reading, args[1]));
    if (spec === undefined || (args.length > 1 && base === undefined)) return undefined;
    const url = URL.parse(spec, base);
    return url === null ? undefined : { kind: 'url', url };
};

/** A call of a function of the path module, worked out where every part of it is. */
const evaluatePath = (name: string, values: readonly (Value | undefined)[]): Value | undefined => {
    const parts = values.map((value) => (value?.kind === 'url' ? undefined : textOf(value)));
    if (parts.length === 0 || parts.some((part) => part === undefined)) return undefined;
    const strings = parts as string[];
    const absolute = (strings[0] ?? '').startsWith('/');
    if (name === 'join' || name === 'normalize')
        return absolute
            ? { kind: 'path', path: join(...strings) }
            : { kind: 'text', text: join(...strings) };
    // A resolve from a relative start depends on the folder the process runs in.
    if (name === 'resolve' && absolute) return { kind: 'path', path: resolve(...strings) };
    if (name === 'dirname' && absolute) return { kind: 'path', path: dirname(strings[0] ?? '') };
    return undefined;
};

/** A call of `fileURLToPath` or `pathToFileURL`, or nothing where the call is not one. */
const evaluateUrlCall = (
    called: { readonly module: Set<string>; readonly name: string } | undefined,
    value: Value | undefined
): Value | undefined => {
    if (called?.module !== URLS) return undefined;
    const file = fileOf(value);
    if (called.name === 'fileURLToPath')
        return file === undefined || file === '' ? undefined : { kind: 'path', path: file };
    if (called.name === 'pathToFileURL' && value?.kind === 'path')
        return { kind: 'url', url: pathToFileURL(value.path) };
    return undefined;
};

/** A resolution, which names the file it would load, or nothing where the call is not one. */
const evaluateResolution = (
    reading: Reading,
    at: ts.CallExpression,
    value: Value | undefined
): Value | undefined => {
    const callee = unwrap(at.expression);
    if (!ts.isPropertyAccessExpression(callee) || callee.name.text !== 'resolve') return undefined;
    const spec = textOf(value);
    const base = ts.isMetaProperty(callee.expression)
        ? reading.file
        : requireBase(reading, callee.expression);
    return spec === undefined || base === undefined ? undefined : resolvedFrom(reading, spec, base);
};

const evaluateCall = (reading: Reading, at: ts.CallExpression): Value | undefined => {
    if (isUrl(at)) return evaluateUrl(reading, at);
    const values = at.arguments.map((each) => evaluate(reading, each));
    if (nameOf(at.expression) === 'String' && ts.isIdentifier(unwrap(at.expression))) {
        const text = textOf(values[0]);
        return text === undefined ? undefined : { kind: 'text', text };
    }
    const called = calleeOf(reading, at.expression);
    if (called?.module === PATH) return evaluatePath(called.name, values);
    return evaluateUrlCall(called, values[0]) ?? evaluateResolution(reading, at, values[0]);
};

const evaluateMember = (reading: Reading, at: ts.PropertyAccessExpression): Value | undefined => {
    if (isMeta(at, 'url')) return { kind: 'url', url: pathToFileURL(reading.file) };
    if (isMeta(at, 'filename')) return { kind: 'path', path: reading.file };
    if (isMeta(at, 'dirname')) return { kind: 'path', path: dirname(reading.file) };
    if (at.name.text !== 'href' && at.name.text !== 'pathname') return undefined;
    const value = evaluate(reading, at.expression);
    if (value?.kind !== 'url') return undefined;
    return { kind: 'text', text: at.name.text === 'href' ? value.url.href : value.url.pathname };
};

/** A value worked out from what the module writes, or nothing where it is built at run time. */
const evaluate = (reading: Reading, node: ts.Expression): Value | undefined => {
    const at = unwrap(node);
    if (ts.isStringLiteralLike(at)) return { kind: 'text', text: at.text };
    if (ts.isTemplateExpression(at)) return evaluateTemplate(reading, at);
    if (ts.isBinaryExpression(at) && at.operatorToken.kind === ts.SyntaxKind.PlusToken) {
        const [left, right] = [evaluate(reading, at.left), evaluate(reading, at.right)].map(textOf);
        return left === undefined || right === undefined
            ? undefined
            : { kind: 'text', text: left + right };
    }
    if (ts.isIdentifier(at)) return evaluateName(reading, at);
    if (ts.isPropertyAccessExpression(at)) return evaluateMember(reading, at);
    if (ts.isNewExpression(at)) return isUrl(at) ? evaluateUrl(reading, at) : undefined;
    return ts.isCallExpression(at) ? evaluateCall(reading, at) : undefined;
};

/** Whether a resolution's object is `import.meta` or a require. */
const isResolution = (reading: Reading, node: ts.Expression): boolean => {
    const at = unwrap(node);
    return (
        ts.isCallExpression(at) &&
        ts.isPropertyAccessExpression(at.expression) &&
        at.expression.name.text === 'resolve' &&
        (ts.isMetaProperty(at.expression.expression) ||
            requireBase(reading, at.expression.expression) !== undefined)
    );
};

/**
 * Whether a path is itself a URL or a resolution, which the walk judges where it is written,
 * through the calls that only turn one into a path or a string.
 */
const isReach = (reading: Reading, node: ts.Expression): boolean => {
    const at = unwrap(node);
    if (
        ts.isPropertyAccessExpression(at) &&
        (at.name.text === 'href' || at.name.text === 'pathname')
    )
        return isReach(reading, at.expression);
    if (isUrl(at) || isResolution(reading, at)) return true;
    if (!ts.isCallExpression(at) || at.arguments[0] === undefined) return false;
    const turns =
        (ts.isIdentifier(at.expression) && at.expression.text === 'String') ||
        calleeOf(reading, at.expression)?.module === URLS;
    return turns && isReach(reading, at.arguments[0]);
};

/** Marks where a start writes a path the walk followed. */
const mark = (reading: Reading, node: ts.Expression | undefined) => {
    const at = node && unwrap(node);
    if (at && ts.isStringLiteralLike(at))
        reading.spans?.push([at.getStart(reading.source), at.getEnd()]);
};

/** A specifier or a path a load gives, followed, or refused where it is built unless named. */
const take = (
    reading: Reading,
    load: ts.Node,
    arg: ts.Expression | undefined,
    how: { base: string; use: Use; style: Style }
) => {
    const { file, context } = reading;
    const at = load.getText(reading.source);
    const value = arg && evaluate(reading, arg);
    mark(reading, arg);
    if (value?.kind === 'text') context.follow({ from: file, at, spec: value.text, ...how });
    else if (value !== undefined) {
        const path = fileOf(value);
        if (path !== undefined && path !== '') context.reach(file, at, path, how.use);
    } else if (!context.isNamed(file, at)) context.refuse(file, at, 'it builds a path at run time');
};

/** Whether an import's or a load's attributes ask for data rather than a module. */
const asData = (reading: Reading, attributes: ts.Node | undefined): boolean =>
    attributes !== undefined && /\btype\b/.test(attributes.getText(reading.source));

/** The file module and Node's own module, which a module may load only by a static import. */
const isLoaderModule = (reading: Reading, arg: ts.Expression | undefined): boolean => {
    const value = arg && evaluate(reading, arg);
    return value?.kind === 'text' && (FS.has(value.text) || MODULE.has(value.text));
};

/** A URL is a read of the file it names, where it names a file. */
const visitUrl = (reading: Reading, node: ts.NewExpression | ts.CallExpression) => {
    const { file, context } = reading;
    const args = node.arguments ?? [];
    const at = node.getText(reading.source);
    mark(reading, args[0]);
    const value = evaluate(reading, node);
    if (value?.kind === 'url') {
        if (value.url.protocol === 'file:')
            context.reach(file, at, fileURLToPath(value.url), 'read');
        return;
    }
    // A URL with no base and a string that holds no URL names no file.
    const spec = args.length === 1 && args[0] ? evaluate(reading, args[0]) : undefined;
    if (spec?.kind === 'text' && !URL.canParse(spec.text)) return;
    if (!context.isNamed(file, at)) context.refuse(file, at, 'it builds a path at run time');
};

/** A worker runs the module it is given, by a URL or a path. */
const visitWorker = (reading: Reading, node: ts.NewExpression) => {
    const { file, context } = reading;
    const arg = node.arguments?.[0];
    if (arg !== undefined && isReach(reading, arg)) return;
    const at = node.getText(reading.source);
    const path = fileOf(arg && evaluate(reading, arg));
    if (path !== undefined && path !== '') context.reach(file, at, path, 'module');
    else if (path === undefined && !context.isNamed(file, at))
        context.refuse(file, at, 'it runs a module from a path the walk cannot place');
};

/** A read through the file module judges each path it is given. */
const visitRead = (reading: Reading, node: ts.CallExpression, read: string) => {
    const { file, context } = reading;
    const at = node.getText(reading.source);
    for (const arg of node.arguments.slice(0, TWO_PATHS.has(read) ? 2 : 1)) {
        // A URL or a resolution is judged where it is written.
        if (isReach(reading, arg)) continue;
        mark(reading, arg);
        const path = fileOf(evaluate(reading, arg));
        if (path !== undefined) {
            if (path !== '') context.reach(file, at, path, 'read');
        } else if (!context.isNamed(file, at))
            // A relative path is read from the folder the process runs in.
            context.refuse(file, at, 'it reads a path the walk cannot place');
    }
};

/** The name of the file function a call makes, or nothing. */
const readOf = (reading: Reading, callee: ts.Expression): string | undefined => {
    const called = calleeOf(reading, callee);
    if (called?.module === FS) return BY_HANDLE.has(called.name) ? undefined : called.name;
    const name = nameOf(callee);
    // A file function by its own name, from wherever the module took the file module.
    return name !== undefined &&
        name.endsWith('Sync') &&
        FS_FUNCTIONS.has(name) &&
        !BY_HANDLE.has(name)
        ? name
        : undefined;
};

/** A require a module makes must be used where it is made, called or asked to resolve. */
const visitRequireMaker = (reading: Reading, node: ts.CallExpression) => {
    const { file, context } = reading;
    const parent = node.parent;
    const called = ts.isCallExpression(parent) && parent.expression === node;
    const resolves =
        ts.isPropertyAccessExpression(parent) &&
        parent.name.text === 'resolve' &&
        ts.isCallExpression(parent.parent) &&
        parent.parent.expression === parent;
    const outer = resolves ? parent.parent : parent;
    const placed = requireBase(reading, node) !== undefined;
    if ((called || resolves) && (placed || context.isNamed(file, outer.getText(reading.source))))
        return;
    context.refuse(file, node.getText(reading.source), 'it makes a require the walk cannot follow');
};

/** Refuses a load of the file module or Node's own module, which a module may only import. */
const refuseLoaderModule = (reading: Reading, node: ts.CallExpression) => {
    if (isLoaderModule(reading, node.arguments[0]))
        reading.context.refuse(
            reading.file,
            node.getText(reading.source),
            'it loads the file module by a name the walk cannot follow'
        );
};

/** A resolution by `import.meta.resolve`, `require.resolve` or a require made, or nothing. */
const visitResolution = (reading: Reading, node: ts.CallExpression): boolean => {
    const callee = unwrap(node.expression);
    if (!ts.isPropertyAccessExpression(callee) || callee.name.text !== 'resolve') return false;
    const object = unwrap(callee.expression);
    const meta = ts.isMetaProperty(object);
    const base = meta ? reading.file : requireBase(reading, object);
    if (base === undefined) return false;
    take(reading, node, node.arguments[0], {
        base,
        use: 'read',
        style: meta ? 'import' : 'require',
    });
    return true;
};

/** A load by `import()`, `require`, a require made, or a resolution, or nothing it knows. */
const visitLoad = (reading: Reading, node: ts.CallExpression): boolean => {
    const callee = unwrap(node.expression);
    const arg = node.arguments[0];
    if (node.expression.kind === ts.SyntaxKind.ImportKeyword || isRequire(callee)) {
        refuseLoaderModule(reading, node);
        const use = asData(reading, node.arguments[1]) ? 'read' : 'module';
        take(reading, node, arg, {
            base: reading.file,
            use,
            style: isRequire(callee) ? 'require' : 'import',
        });
        return true;
    }
    if (isRequireMaker(reading, callee)) {
        visitRequireMaker(reading, node);
        return true;
    }
    if (ts.isCallExpression(callee) && isRequireMaker(reading, callee.expression)) {
        refuseLoaderModule(reading, node);
        const base = requireBase(reading, callee);
        if (base !== undefined) take(reading, node, arg, { base, use: 'module', style: 'require' });
        return true;
    }
    return visitResolution(reading, node);
};

const visitCall = (reading: Reading, node: ts.CallExpression) => {
    const { file, context } = reading;
    const callee = unwrap(node.expression);
    const at = node.getText(reading.source);
    if (ts.isIdentifier(callee) && callee.text === 'eval') {
        context.refuse(file, at, 'it runs code the walk cannot read');
        return;
    }
    if (nameOf(callee) === 'getBuiltinModule') {
        const arg = node.arguments[0];
        const value = arg && evaluate(reading, arg);
        if (value?.kind !== 'text' || isLoaderModule(reading, arg))
            context.refuse(file, at, 'it loads the file module by a name the walk cannot follow');
        return;
    }
    if (isUrl(node)) {
        visitUrl(reading, node);
        return;
    }
    if (visitLoad(reading, node)) return;
    const read = readOf(reading, callee);
    if (read !== undefined) visitRead(reading, node, read);
};

const visitNew = (reading: Reading, node: ts.NewExpression) => {
    const name = nameOf(node.expression);
    if (isUrl(node)) visitUrl(reading, node);
    else if (name === 'Worker' || name === 'SharedWorker') visitWorker(reading, node);
    else if (name === 'Function')
        reading.context.refuse(
            reading.file,
            node.getText(reading.source),
            'it builds code the walk cannot read'
        );
};

/** Whether a name passed on is a loader: one by its name, or a binding of the file module's. */
const isLoaderName = (reading: Reading, node: ts.Identifier | ts.PropertyAccessExpression) => {
    if (ts.isPropertyAccessExpression(node)) return LOADERS.has(node.name.text);
    const binding = reading.bindings.names.get(node.text);
    const space = reading.bindings.spaces.get(node.text);
    return (
        LOADERS.has(node.text) ||
        binding?.module === FS ||
        binding?.name === 'createRequire' ||
        space === FS ||
        space === MODULE
    );
};

/** A loader passed on, or taken out of an object by name, which the walk cannot follow. */
const visitLoaderName = (reading: Reading, node: ts.Node) => {
    let loader = false;
    if (ts.isBindingElement(node)) {
        const name = (node.propertyName ?? node.name).getText(reading.source);
        loader = LOADERS.has(name) || (FS_FUNCTIONS.has(name) && name.endsWith('Sync'));
    } else if ((ts.isIdentifier(node) || ts.isPropertyAccessExpression(node)) && passedOn(node))
        loader = isLoaderName(reading, node);
    if (loader)
        reading.context.refuse(
            reading.file,
            node.parent.getText(reading.source),
            'it passes on a loader the walk cannot follow'
        );
};

/** The declarations that import or export, which name a module by a literal. */
const visitDeclaration = (reading: Reading, node: ts.Node): boolean => {
    const { file } = reading;
    if (ts.isImportDeclaration(node)) {
        // A path of types alone is erased, and the walk marks it as read without following it.
        if (node.importClause?.isTypeOnly === true) mark(reading, node.moduleSpecifier);
        else {
            const use = asData(reading, node.attributes) ? 'read' : 'module';
            take(reading, node, node.moduleSpecifier, { base: file, use, style: 'import' });
        }
        return true;
    }
    if (ts.isExportDeclaration(node)) {
        if (node.isTypeOnly) mark(reading, node.moduleSpecifier);
        else if (node.moduleSpecifier !== undefined) {
            const use = asData(reading, node.attributes) ? 'read' : 'module';
            take(reading, node, node.moduleSpecifier, { base: file, use, style: 'import' });
        }
        return node.moduleSpecifier !== undefined;
    }
    if (!ts.isImportEqualsDeclaration(node)) return false;
    if (node.isTypeOnly && ts.isExternalModuleReference(node.moduleReference))
        mark(reading, node.moduleReference.expression);
    else if (ts.isExternalModuleReference(node.moduleReference))
        take(reading, node, node.moduleReference.expression, {
            base: file,
            use: 'module',
            style: 'require',
        });
    return true;
};

const visit = (reading: Reading, node: ts.Node): void => {
    // A type names no file that runs, and the compiler erases it.
    if (ts.isTypeNode(node) && !ts.isExpressionWithTypeArguments(node)) {
        if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
            mark(reading, node.argument.literal);
        return;
    }
    if (visitDeclaration(reading, node)) return;
    if (ts.isMetaProperty(node) && node.keywordToken === ts.SyntaxKind.ImportKeyword) {
        const parent = node.parent;
        if (!ts.isPropertyAccessExpression(parent) || !META.has(parent.name.text))
            reading.context.refuse(
                reading.file,
                parent.getText(reading.source),
                'it uses a part of import.meta the walk does not know'
            );
    }
    visitLoaderName(reading, node);
    if (ts.isNewExpression(node)) visitNew(reading, node);
    if (ts.isCallExpression(node)) visitCall(reading, node);
    ts.forEachChild(node, (child) => {
        visit(reading, child);
    });
};

/**
 * Reads a module, following each module, sheet and file it names. A module that does not parse
 * is refused, since the walk cannot tell what it names. Where `spans` is given, each literal path
 * the walk followed is marked in it.
 */
export const walkModule = (
    context: Context,
    module: { file: string; text: string; kind?: ts.ScriptKind },
    spans?: [number, number][]
): void => {
    const { file, text, kind } = module;
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
    const problems = (source as unknown as { parseDiagnostics?: readonly ts.Diagnostic[] })
        .parseDiagnostics;
    if (problems === undefined || problems.length > 0) {
        context.refuse(file, text.slice(0, 80), 'the walk cannot parse it');
        return;
    }
    const reading: Reading = {
        file,
        source,
        bindings: bindingsOf(source),
        context,
        spans,
        evaluating: new Set(),
    };
    visit(reading, source);
};
