import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { VALUE_EXPORTS } from './exports.mjs';

/** Every file the build writes under one of its configs, by name, as TypeScript emits it. */
const emitted = (config: string): ReadonlyMap<string, string> => {
    const path = fileURLToPath(new URL(`../${config}`, import.meta.url));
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
    if (!parsed || parsed.errors.length > 0) throw new Error(`${config} could not be read`);
    const files = new Map<string, string>();
    ts.createProgram(parsed.fileNames, parsed.options).emit(undefined, (file, text) => {
        files.set(file.slice(file.lastIndexOf('/') + 1), text);
    });
    return files;
};

/** Every comment in a module, found by the parser, so a string that holds two slashes is none. */
const commentsIn = (name: string, text: string): readonly string[] => {
    const file = ts.createSourceFile(name, text, ts.ScriptTarget.ESNext, true);
    const found = new Map<number, string>();
    const read = (node: ts.Node): void => {
        const ranges = [
            ...(ts.getLeadingCommentRanges(text, node.pos) ?? []),
            ...(ts.getTrailingCommentRanges(text, node.end) ?? []),
        ];
        for (const { pos, end } of ranges) found.set(pos, `${name}: ${text.slice(pos, end)}`);
        node.getChildren(file).forEach(read);
    };
    read(file);
    return [...found.values()];
};

describe('the modules the package ships', () => {
    const modules = emitted('tsconfig.build.json');
    const types = emitted('tsconfig.types.json');

    it('writes a module and its types for each source', () => {
        const named = (files: ReadonlyMap<string, string>, end: string) =>
            [...files.keys()].map((name) => name.slice(0, -end.length)).sort();
        expect(modules.size).toBeGreaterThan(0);
        expect(named(modules, '.js')).toEqual(named(types, '.d.ts'));
    });

    it('ships no comment in a module', () => {
        expect([...modules].flatMap(([name, text]) => commentsIn(name, text))).toEqual([]);
    });

    it('keeps the docs an editor shows beside each function of the controls', () => {
        const declared = [...types.values()].join('\n');
        const undocumented = VALUE_EXPORTS['@jasonsdevspace/design-kit/controls'].filter(
            (name) => !new RegExp(`\\*/\\s*export declare const ${name}\\b`).test(declared)
        );
        expect(undocumented).toEqual([]);
    });
});
