/*
 * The reads the lint holds to the getters in `find.ts` and the watches in `watches.ts`. Each line
 * the lint must refuse carries a disable naming the rule, so a rule that stops firing leaves the
 * disable unused, which fails the lint. The lines with no disable must pass as they are. The type
 * check holds what `own` refuses. Nothing imports this file and nothing builds it.
 */
import { hostOf, nodeTypeOf, own, parentOf } from '../src/find.js';

export class Walk {
    constructor(private readonly node: Node) {}

    /** A read through `this`, as a custom element's own method would make it. */
    up(this: Node): ParentNode | null {
        // eslint-disable-next-line no-restricted-properties -- held: a read through this
        return this.parentNode;
    }

    /** The node the walk was made on. */
    at(): Node {
        return this.node;
    }
}

/** Every way of reading a guarded property that the lint refuses. */
export const refused = (
    node: Node,
    element: Element,
    doc: Document,
    root: ShadowRoot
): unknown[] => [
    // eslint-disable-next-line no-restricted-properties -- held: a plain read
    node.parentNode,
    // eslint-disable-next-line no-restricted-properties -- held: an optional read
    element.parentElement?.parentElement,
    // eslint-disable-next-line no-restricted-properties -- held: a read by a string
    element['assignedSlot'],
    // eslint-disable-next-line no-restricted-properties -- held: a read by a template
    element[`shadowRoot`],
    // eslint-disable-next-line no-restricted-properties -- held: a read after a cast
    (node as Document).defaultView,
    // eslint-disable-next-line no-restricted-properties -- held: a read after a non-null mark
    doc.querySelector('p')!.nextElementSibling,
    // eslint-disable-next-line no-restricted-properties -- held: a host read
    root.host,
    // eslint-disable-next-line no-restricted-properties -- held: the browser's check read plainly
    element.checkVisibility(),
];

/** A read by destructuring, of a variable, a parameter and a parameter's default. */
export const destructured = (element: Element): unknown[] => {
    // eslint-disable-next-line no-restricted-properties -- held: destructuring a variable
    const { parentNode } = element;
    // eslint-disable-next-line no-restricted-properties -- held: destructuring a parameter
    const slot = ({ assignedSlot }: Element) => assignedSlot;
    const root = element.getRootNode() as ShadowRoot;
    // eslint-disable-next-line no-restricted-properties -- held: destructuring a default
    const host = ({ host: found }: ShadowRoot = root) => found;
    return [parentNode, slot(element), host()];
};

/** Every way of reaching an observer that the lint refuses. */
export const watched = (view: typeof globalThis): unknown[] => [
    // eslint-disable-next-line no-restricted-globals -- held: a global observer
    typeof ResizeObserver,
    // eslint-disable-next-line no-restricted-globals -- held: a global observer built
    new IntersectionObserver(() => undefined),
    // eslint-disable-next-line no-restricted-properties -- held: an observer of a window
    view.ResizeObserver,
    // eslint-disable-next-line no-restricted-properties -- held: an observer of the global object
    globalThis.IntersectionObserver,
];

/** An alias of an observer, refused where it is taken. */
// eslint-disable-next-line no-restricted-globals -- held: an alias taken
export const Sized = ResizeObserver;

/**
 * What the lint lets pass: the getters, the names as types and as strings, an object's own key, and
 * the names in comments, such as node.parentNode, element.checkVisibility() and new ResizeObserver.
 */
export const passed = (node: Node, root: ShadowRoot): unknown[] => {
    const watch: ResizeObserver | IntersectionObserver | undefined = undefined;
    const parent: Node['parentNode'] = parentOf(node);
    const keyed = { parentNode: parent, host: 'example.com' };
    return [watch, parent, keyed, hostOf(root), 'checkVisibility', nodeTypeOf(node)];
};

/** What `own` refuses at the type check, and what its getters give. */
export const typed = (node: Node) => {
    // @ts-expect-error a property outside the guarded ones
    own('Node', 'textContent');
    // @ts-expect-error a guarded property under an interface that does not hold it
    own('Node', 'assignedSlot');
    // @ts-expect-error an interface that is not one of the DOM's three
    own('Window', 'document');
    // @ts-expect-error a node's type is a number
    const named: string = nodeTypeOf(node);
    const type: number = nodeTypeOf(node);
    return [named, type];
};
