import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/*
 * The reference's props tables, held to the types the package gives. A table's first heading names
 * the components it is for, and its rows the props design-kit gives them. A prop the element behind
 * a component takes by itself, such as a button's `type`, is told apart by where it is declared,
 * and has no row. A row for some of the components that share a table names those it is for.
 */

const REACT = fileURLToPath(new URL('../src/react.tsx', import.meta.url));
const SOURCES = fileURLToPath(new URL('../src/', import.meta.url));

/** What each exported type adds of design-kit's own, by the type's name, in every form it takes. */
const ownProps = (): ReadonlyMap<string, ReadonlySet<string>> => {
    const config = fileURLToPath(new URL('../tsconfig.types.json', import.meta.url));
    const parsed = ts.getParsedCommandLineOfConfigFile(
        config,
        {},
        {
            ...ts.sys,
            onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
                throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
            },
        }
    );
    if (!parsed || parsed.errors.length > 0) throw new Error('the types config could not be read');
    const program = ts.createProgram([REACT], parsed.options);
    const checker = program.getTypeChecker();
    const file = program.getSourceFile(REACT);
    const entry = file && checker.getSymbolAtLocation(file);
    if (!entry) throw new Error('the react entry could not be read');
    const isOwn = (prop: ts.Symbol) =>
        prop.declarations?.some(({ parent }) =>
            parent.getSourceFile().fileName.startsWith(SOURCES)
        ) === true;
    return new Map(
        checker.getExportsOfModule(entry).flatMap((exported) => {
            const symbol =
                exported.flags & ts.SymbolFlags.Alias
                    ? checker.getAliasedSymbol(exported)
                    : exported;
            if (!(symbol.flags & ts.SymbolFlags.TypeAlias)) return [];
            const type = checker.getDeclaredTypeOfSymbol(symbol);
            // A union gives only the props every form shares, so each form is read by itself.
            const props = (type.isUnion() ? type.types : [type])
                .flatMap((form) => checker.getPropertiesOfType(form))
                .filter(isOwn);
            return [[exported.name, new Set(props.map(({ name }) => name))] as const];
        })
    );
};

/** The names in code in a cell, such as `mark` and `markWords`. */
const namesIn = (cell: string): string[] =>
    [...cell.matchAll(/`(\w+)`/g)].map(([, name = '']) => name);

/** A table's cells, line by line, a bar written with a backslash kept inside its cell. */
const cellsOf = (line: string): string[] => line.split(/(?<!\\)\|/).slice(1, -1);

/** The props each component's table lists, by the component's name. */
const listedProps = (reference: string): ReadonlyMap<string, ReadonlySet<string>> => {
    const listed = new Map<string, ReadonlySet<string>>();
    for (const [table] of reference.matchAll(/^\| `[^|\n]*\| Default .*\n(?:\|.*\n)+/gm)) {
        const [head = '', , ...rows] = table.trimEnd().split('\n');
        const components = namesIn(cellsOf(head)[0] ?? '');
        for (const component of components) {
            const props = rows.flatMap((row) => {
                const [names = '', , words = ''] = cellsOf(row);
                const only = namesIn(words).filter((name) => components.includes(name));
                return only.length === 0 || only.includes(component) ? namesIn(names) : [];
            });
            if (listed.has(component)) throw new Error(`${component} has two props tables`);
            listed.set(component, new Set(props));
        }
    }
    return listed;
};

describe("the reference's props tables", () => {
    const types = ownProps();
    const listed = listedProps(
        readFileSync(new URL('../REFERENCE.md', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
    );

    it('lists every prop of its own that each component takes, and no other', () => {
        const wrong = [...listed].flatMap(([component, rows]) => {
            const props = types.get(`${component}Props`) ?? types.get(component);
            if (!props) return [`${component} has a table and no type`];
            return [
                ...[...props]
                    .filter((prop) => !rows.has(prop))
                    .map((prop) => `${component} has no row for ${prop}`),
                ...[...rows]
                    .filter((prop) => !props.has(prop))
                    .map(
                        (prop) =>
                            `${component} has a row for ${prop}, which is not a prop of design-kit's own`
                    ),
            ];
        });
        expect(wrong).toEqual([]);
    });

    it('holds a table for every component that takes props of its own', () => {
        const components = [...types]
            .filter(([name, props]) => name.endsWith('Props') && props.size > 0)
            .map(([name]) => name.slice(0, -'Props'.length));
        expect(components.length).toBeGreaterThan(0);
        expect(
            components
                .filter((component) => !listed.has(component))
                .map((component) => `${component} has no props table in REFERENCE.md`)
        ).toEqual([]);
    });
});
