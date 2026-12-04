/*
 * The recorder of what a status line says, which the page helpers hand every spec of the kit's and
 * the site's spec takes from here, since it reads the page alone and imports nothing of the kit.
 */

/** What `hear` keeps, and from where. */
export type Hearing = {
    /** The selector of the status line whose words are kept, or of every such line. */
    readonly line: string;
    /** The name on the window the words are kept under, `heard` where none is given. */
    readonly into?: string;
    /** Whether the line emptied is kept as well, for a test of the emptying itself. */
    readonly empties?: boolean;
    /** The document or the shadow root the line is in, the document where none is given. */
    readonly root?: Node;
};

/**
 * Keeps every set of words put in a status line from here on, in order, as an array on the window
 * under the name given. Each message the line takes is kept, as an element added to it or as text
 * set on it, so the same words said again are kept again, a message already on the line is not
 * kept again as another is added, words set over the same words are not kept, since a screen reader
 * hears no change in them, and the line emptied is kept only where asked. It watches the
 * root rather than the line, matching each change to the line's selector, so a line drawn later, as
 * React draws one, is heard from its first words, and one put in already holding words is heard as
 * it arrives. It runs in the browser, by `page.evaluate` or `addInitScript`, or written into a
 * page's own script by `hearing`.
 */
export const hear = ({ line, into = 'heard', empties = false, root = document }: Hearing): void => {
    const heard: string[] = [];
    Object.assign(window, { [into]: heard });
    /** The line a change lands in, by the selector. */
    const landedIn = (target: Node): Element | null | undefined =>
        (target instanceof Element ? target : target.parentElement)?.closest(line);
    /** The lines a node put in the page is or holds. */
    const linesIn = (node: Node): Element[] =>
        node instanceof Element
            ? [...(node.matches(line) ? [node] : []), ...node.querySelectorAll(line)]
            : [];
    /** The words the nodes hold, together. */
    const wordsOf = (nodes: NodeList) => [...nodes].map((node) => node.textContent).join('');
    /** What a change to a line says: each node added with words, or text set anew. */
    const wordsIn = (
        { type, target, addedNodes, removedNodes, oldValue }: MutationRecord,
        found: Element
    ): string[] => {
        if (type === 'characterData')
            return target.textContent === oldValue ? [] : [target.textContent ?? ''];
        // Words that take the place of the same words change nothing a screen reader hears.
        if (removedNodes.length > 0 && wordsOf(removedNodes) === wordsOf(addedNodes)) return [];
        const words = [...addedNodes].map((added) => added.textContent ?? '').filter(Boolean);
        const emptied = empties && removedNodes.length > 0 && found.textContent === '';
        return emptied ? [...words, ''] : words;
    };
    new MutationObserver((records) => {
        // A line put in already holding words, alone or inside what holds it, says them as it
        // arrives, and what it holds is not kept again. One put in empty has said nothing.
        const arrived = new Set(
            records.flatMap(({ addedNodes }) => [...addedNodes].flatMap(linesIn))
        );
        for (const record of records) {
            const found = landedIn(record.target);
            if (found && !arrived.has(found)) heard.push(...wordsIn(record, found));
        }
        for (const found of arrived) if (found.textContent !== '') heard.push(found.textContent);
    }).observe(root, {
        childList: true,
        characterData: true,
        characterDataOldValue: true,
        subtree: true,
    });
};

/**
 * `hear` as a statement of a page's own script, for a script written as a string or bundled, so the
 * page hears its line from before its first words. The root is an expression in that script, such
 * as the name of a shadow root it holds.
 */
export const hearing = (
    line: string,
    { into = 'heard', empties = false, root = 'document' } = {}
): string =>
    `(${hear.toString()})({ line: ${JSON.stringify(line)}, into: ${JSON.stringify(into)}, ` +
    `empties: ${String(empties)}, root: ${root} });\n`;
