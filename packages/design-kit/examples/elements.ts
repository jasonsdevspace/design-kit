import { readdirSync, readFileSync } from 'node:fs';

import * as React from 'react';
import ts from 'typescript';

/**
 * A value an attribute of the React shown is written with: a string, a number, true, false, an
 * element, or a list or an object of those, as a choice field's choices are.
 */
type Value = string | number | boolean | React.ReactElement | readonly Value[] | Values;
interface Values {
    readonly [key: string]: Value;
}

/**
 * The React a page writes for a state, read by TypeScript's parser and built as an element with the
 * components it is given and the DOM's own elements, without running it as code, so the text a page
 * shows is held to draw what the state's own `draw` draws rather than trusted to. It reads what the
 * states write: string, number, boolean and element attributes, lists and objects of those, text
 * and elements as children, and fragments, and where the React is a module, the element its
 * exported component returns, a ref and each `on` handler left out. The design-kit tests build it
 * with the sources' components, and the site's with the version it pins.
 */
export const elementOf = (react: string, kit: object): React.ReactElement => {
    const file = ts.createSourceFile(
        'state.tsx',
        `(${isModule(react) ? returnedBy(react) : react});`,
        ts.ScriptTarget.Latest,
        true
    );
    const valueOf = (node: ts.Node): Value => {
        if (ts.isParenthesizedExpression(node)) return valueOf(node.expression);
        if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
        if (ts.isNumericLiteral(node)) return Number(node.text);
        // A negative number, such as a tab index of -1, is a minus sign before a number to the parser.
        if (
            ts.isPrefixUnaryExpression(node) &&
            node.operator === ts.SyntaxKind.MinusToken &&
            ts.isNumericLiteral(node.operand)
        )
            return -Number(node.operand.text);
        if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
        if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
        if (ts.isArrayLiteralExpression(node)) return node.elements.map(valueOf);
        if (ts.isObjectLiteralExpression(node)) {
            return Object.fromEntries(
                node.properties.map((property) => {
                    if (!ts.isPropertyAssignment(property)) {
                        throw new Error(`a property this test cannot read: ${property.getText()}`);
                    }
                    const key = ts.isStringLiteral(property.name)
                        ? property.name.text
                        : property.name.getText();
                    return [key, valueOf(property.initializer)];
                })
            );
        }
        if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) return build(node);
        if (ts.isJsxFragment(node)) {
            return React.createElement(React.Fragment, null, ...childrenOf(node.children));
        }
        throw new Error(`the React shown writes what this test cannot read: ${node.getText()}`);
    };
    /** A child as React draws it, which a list or an object is not. */
    const childOf = (node: ts.Node): React.ReactNode => {
        const value = valueOf(node);
        if (typeof value === 'object' && !React.isValidElement(value)) {
            throw new Error(`a child React cannot draw: ${node.getText()}`);
        }
        return value;
    };
    /**
     * The children of an element or a fragment, its text as JSX reads it: a break at either end is
     * dropped with the spaces around it, one between words is a space, and a space on the same line
     * as an element stays.
     */
    const childrenOf = (children: ts.NodeArray<ts.JsxChild>): React.ReactNode[] =>
        children.flatMap((child): React.ReactNode[] => {
            if (ts.isJsxText(child)) {
                const text = child.text
                    .replace(/^\s*\n\s*/, '')
                    .replace(/\s*\n\s*$/, '')
                    .replaceAll(/\s*\n\s*/g, ' ');
                return text === '' ? [] : [text];
            }
            if (ts.isJsxExpression(child))
                return child.expression ? [childOf(child.expression)] : [];
            return [childOf(child)];
        });
    const build = (node: ts.JsxElement | ts.JsxSelfClosingElement): React.ReactElement => {
        const opening = ts.isJsxElement(node) ? node.openingElement : node;
        const tag = opening.tagName.getText();
        const component = (kit as Record<string, unknown>)[tag];
        const type = /^[A-Z]/.test(tag) ? component : tag;
        if (type === undefined) throw new Error(`design-kit has no ${tag}`);
        const props: Record<string, Value> = {};
        for (const attribute of opening.attributes.properties) {
            if (!ts.isJsxAttribute(attribute)) throw new Error('a spread cannot be read');
            // A ref hands the page the element drawn and a handler answers an event, and neither
            // draws anything itself.
            if (/^(?:ref$|on[A-Z])/.test(attribute.name.getText())) continue;
            const { initializer } = attribute;
            props[attribute.name.getText()] =
                initializer === undefined
                    ? true
                    : ts.isJsxExpression(initializer) && initializer.expression
                      ? valueOf(initializer.expression)
                      : valueOf(initializer);
        }
        const children = ts.isJsxElement(node) ? childrenOf(node.children) : [];
        return React.createElement(type as React.ElementType, props, ...children);
    };
    const [statement] = file.statements;
    if (statement === undefined || !ts.isExpressionStatement(statement)) {
        throw new Error('the React shown is not one element');
    }
    return valueOf(statement.expression) as React.ReactElement;
};

/**
 * Whether the React a page writes for a state is a module, which it is where the page attaches
 * something once it is drawn, rather than one element.
 */
export const isModule = (react: string): boolean => react.startsWith('import ');

/**
 * The element a module's exported component returns, as written, or an error where the module
 * exports no component that returns one.
 */
const returnedBy = (module: string): string => {
    const file = ts.createSourceFile('state.tsx', module, ts.ScriptTarget.Latest, true);
    for (const statement of file.statements) {
        if (!ts.isVariableStatement(statement)) continue;
        const exported = ts
            .getModifiers(statement)
            ?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);
        if (exported !== true) continue;
        for (const { initializer } of statement.declarationList.declarations) {
            if (!initializer || !ts.isArrowFunction(initializer) || !ts.isBlock(initializer.body))
                continue;
            const returned = initializer.body.statements.find(ts.isReturnStatement)?.expression;
            if (returned) return returned.getText();
        }
    }
    throw new Error('the React shown exports no component that returns an element');
};

/**
 * The pieces design-kit keeps hidden until they are attached, as the controls' own description
 * names them, with the toast, which draws nothing until it is, so a description reworded until the
 * reading of the sources misses one fails rather than passes with fewer.
 */
export const HIDDEN_UNTIL_ATTACHED: Readonly<Record<string, string>> = {
    CopyButton: 'attachCopyButton',
    StepperField: 'attachStepper',
    ThemeSwitch: 'attachThemeSwitch',
    Toast: 'attachToast',
};

/**
 * Each design-kit component that draws its piece hidden until a function attaches it, by name, with
 * the name of that function, read from design-kit's sources: a component whose markup writes
 * `hidden` and whose description says what is hidden, or that it draws nothing, until which attach
 * function shows it.
 */
export const hiddenUntilAttached = (): ReadonlyMap<string, string> => {
    const described = (node: ts.Node) =>
        ts
            .getJSDocCommentsAndTags(node)
            .filter(ts.isJSDoc)
            .map((doc) => ts.getTextOfJSDocComment(doc.comment) ?? '');
    const folder = new URL('../src/', import.meta.url);
    const pieces = new Map<string, string>();
    for (const name of readdirSync(folder).filter(
        (file) => file.endsWith('.tsx') && !/\.test(ing)?\.tsx$/.test(file)
    )) {
        const file = ts.createSourceFile(
            name,
            readFileSync(new URL(name, folder), 'utf8'),
            ts.ScriptTarget.Latest,
            true
        );
        // A component is described where it is declared or where its props are, as `NameProps`.
        const props = new Map(
            file.statements
                .filter(ts.isTypeAliasDeclaration)
                .map((alias) => [alias.name.text, described(alias)])
        );
        for (const statement of file.statements.filter(ts.isVariableStatement)) {
            for (const declaration of statement.declarationList.declarations) {
                const component = declaration.name.getText();
                const said = [...described(declaration), ...(props.get(`${component}Props`) ?? [])]
                    .join(' ')
                    .replaceAll(/\s+/g, ' ');
                const attach = /\b(?:hidden|draws nothing)\b[^.]*?\buntil `(attach\w+)`/.exec(
                    said
                )?.[1];
                if (attach !== undefined && writesHidden(declaration)) {
                    pieces.set(component, attach);
                }
            }
        }
    }
    return pieces;
};

/** Whether a component's markup writes `hidden` with no value on one of its elements. */
const writesHidden = (node: ts.Node): boolean =>
    (ts.isJsxAttribute(node) &&
        node.name.getText() === 'hidden' &&
        node.initializer === undefined) ||
    (ts.forEachChild(node, (child) => writesHidden(child) || undefined) ?? false);

/**
 * The pieces the React a page writes for a state draws without attaching them, each named with the
 * function it waits for, given the pieces that wait and their functions. A piece is attached where
 * the React is a module that hands the piece's ref, as it is drawn, to that function in an effect,
 * so a page that copies the React draws what the live copy draws.
 */
export const unattached = (react: string, pieces: ReadonlyMap<string, string>): string[] => {
    const file = ts.createSourceFile(
        'state.tsx',
        isModule(react) ? react : `(${react});`,
        ts.ScriptTarget.Latest,
        true
    );
    const drawn: { piece: string; attach: string; ref: string | undefined }[] = [];
    const attached: { attach: string; first: string }[] = [];
    const visit = (node: ts.Node, inEffect: boolean) => {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
            const attach = pieces.get(node.tagName.getText());
            if (attach !== undefined) {
                const ref = node.attributes.properties
                    .filter(ts.isJsxAttribute)
                    .find((attribute) => attribute.name.getText() === 'ref')?.initializer;
                drawn.push({
                    piece: node.tagName.getText(),
                    attach,
                    ref:
                        ref && ts.isJsxExpression(ref) && ref.expression
                            ? ref.expression.getText()
                            : undefined,
                });
            }
        }
        if (ts.isCallExpression(node) && inEffect) {
            const [first] = node.arguments;
            if (first !== undefined) {
                attached.push({ attach: node.expression.getText(), first: first.getText() });
            }
        }
        const effect = ts.isCallExpression(node) && node.expression.getText() === 'useEffect';
        ts.forEachChild(node, (child) => {
            visit(child, inEffect || effect);
        });
    };
    visit(file, false);
    return drawn
        .filter(
            ({ attach, ref }) =>
                !isModule(react) ||
                ref === undefined ||
                !attached.some((call) => call.attach === attach && call.first === `${ref}.current`)
        )
        .map(({ piece, attach }) => `${piece} without ${attach}`);
};
