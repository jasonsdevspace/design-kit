import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

/*
 * Compiles code a page shows against the package's sources, held in memory, since the unit tests
 * run before the build. Only the code shown is checked here. The repository's own type check reads
 * the sources.
 */

/** Code as a page shows it. */
export interface Shown {
    /** Where it is shown, as a failure names it. */
    readonly name: string;
    readonly language: 'tsx' | 'ts' | 'js';
    readonly code: string;
}

/** The names a page imports the package's modules and sheets by, from the package's own list. */
export const ENTRIES = Object.keys(
    (
        JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
            readonly exports: object;
        }
    ).exports
).map((entry) => entry.replace(/^\./, '@jasonsdevspace/design-kit'));

/** What every compile here shares, so the files it reads are parsed once for all of them. */
const OPTIONS: ts.CompilerOptions = {
    strict: true,
    exactOptionalPropertyTypes: true,
    noEmit: true,
    noUncheckedIndexedAccess: true,
    skipLibCheck: true,
    allowJs: true,
    checkJs: true,
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    // Code with no import is a module too, so a name in one never reaches another.
    moduleDetection: ts.ModuleDetectionKind.Force,
    allowImportingTsExtensions: true,
    target: ts.ScriptTarget.ES2022,
    lib: ['lib.es2023.d.ts', 'lib.dom.d.ts'],
    types: [],
    // Each module the package exports is its source, and a source it does not export is not found.
    paths: Object.fromEntries(
        ENTRIES.filter((entry) => !entry.split('/').at(-1)?.includes('.')).map((entry) => [
            entry,
            [fileURLToPath(new URL(`../src/${entry.split('/').at(-1) ?? ''}`, import.meta.url))],
        ])
    ),
};

/** The files read from the disk, the browser's types above all, which are slow to parse. */
const parsed = new Map<string, ts.SourceFile | undefined>();

/**
 * What the compiler says of each piece of code, by its name and line, with nothing where it all
 * compiles. The declarations given are seen by all of the code, and the options change how strictly
 * it is read.
 */
export const complaintsOf = (
    shown: readonly Shown[],
    { declarations = '', ...stricter }: ts.CompilerOptions & { declarations?: string } = {}
): string[] => {
    const inMemory = (name: string) => fileURLToPath(new URL(name, import.meta.url));
    const files = new Map(
        shown.map((each, index) => [
            inMemory(`shown-${String(index)}.shown.${each.language}`),
            each,
        ])
    );
    const texts = new Map([...files].map(([file, { code }]) => [file, code]));
    texts.set(inMemory('declarations.shown.d.ts'), declarations);
    const options = { ...OPTIONS, ...stricter };
    const host = ts.createCompilerHost(options);
    const read = host.readFile.bind(host);
    const exists = host.fileExists.bind(host);
    const sourceOf = host.getSourceFile.bind(host);
    host.readFile = (file) => texts.get(file) ?? read(file);
    host.fileExists = (file) => texts.has(file) || exists(file);
    host.getSourceFile = (file, language) => {
        const text = texts.get(file);
        if (text !== undefined) return ts.createSourceFile(file, text, language, true);
        if (!parsed.has(file)) parsed.set(file, sourceOf(file, language));
        return parsed.get(file);
    };
    const program = ts.createProgram([...texts.keys()], options, host);
    return [
        ...program.getOptionsDiagnostics(),
        ...program.getGlobalDiagnostics(),
        ...[...texts.keys()].flatMap((file) => {
            const source = program.getSourceFile(file);
            return [
                ...program.getSyntacticDiagnostics(source),
                ...program.getSemanticDiagnostics(source),
            ];
        }),
    ].map(({ file, start = 0, messageText }) => {
        const words = ts.flattenDiagnosticMessageText(messageText, '\n');
        if (!file) return words;
        const line = file.getLineAndCharacterOfPosition(start).line + 1;
        return `${files.get(file.fileName)?.name ?? file.fileName}:${String(line)}: ${words}`;
    });
};
