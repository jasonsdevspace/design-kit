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

/** Why words written on a status line go unheard, each a way a browser leaves them out. */
export type Reason = 'inert' | 'aria-hidden' | 'behind a modal dialog' | 'not drawn';

/** Words `hear` kept that a screen reader could not hear where they were written, and why. */
export type Unheard = { readonly words: string; readonly reasons: readonly Reason[] };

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
 *
 * Words written where a screen reader cannot hear them are kept apart as well, with their reasons,
 * under the same name with `Unheard` added, and still kept under the name itself. Each write is read
 * as it lands, before the browser's next tree update, so a change before that update can only make
 * it stricter, and a dialog closed a task later cannot hide it. It is read from the node that
 * carries the words, the element added or the parent of the text, or from the line where the line
 * arrives holding them, up through the flat tree and out of shadow roots through their hosts. Words
 * go unheard where that walk meets `inert` or `aria-hidden="true"`, where an open `dialog:modal` in
 * the line's document or an open shadow root in it does not hold them, `:modal` alone matching a
 * fullscreen element too, and where `checkVisibility` with `visibilityProperty` finds them not
 * drawn. That base call takes `content-visibility: hidden` with no option. `opacityProperty` and
 * `contentVisibilityAuto` stay off, since a line at no opacity, or under `content-visibility: auto`
 * out of view, is still heard. In a frame of the page's origin, the frame element is read the same
 * way in its own document. It reads what the tree is built from, not the tree, and not whether a
 * reader speaks. It does not read CSS `interactivity: inert`, a modal dialog or a slot inside a
 * closed shadow root, a dialog still drawn as it closes by an overlay transition, or
 * `aria-modal="true"`, which leaves the page out of the tree in Chromium and WebKit and keeps it in
 * Firefox, and a modal dialog opened over another it is not inside reads as behind the lower one,
 * since the order of modal dialogs cannot be read.
 */
export const hear = ({ line, into = 'heard', empties = false, root = document }: Hearing): void => {
    const heard: string[] = [];
    const unheard: Unheard[] = [];
    Object.assign(window, { [into]: heard, [`${into}Unheard`]: unheard });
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
    /** The element a node's words are drawn by: the node, or the element that holds its text. */
    const drawnBy = (node: Node): Element | null =>
        node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
    /** The parent in the flat tree: the slot a node is given to, its parent, or its shadow host. */
    const parentOf = (node: Element): Element | null => {
        if (node.assignedSlot) return node.assignedSlot;
        if (node.parentElement) return node.parentElement;
        const top = node.getRootNode();
        return 'host' in top ? (top as ShadowRoot).host : null;
    };
    /** Whether the element is the one given or sits under it in the flat tree. */
    const holds = (holder: Element, node: Element): boolean => {
        for (let at: Element | null = node; at; at = parentOf(at)) if (at === holder) return true;
        return false;
    };
    /** Every open modal dialog in the document or shadow root, and in the open roots inside it. */
    const modalsIn = (scope: Document | ShadowRoot): Element[] => [
        ...scope.querySelectorAll('dialog:modal'),
        ...[...scope.querySelectorAll('*')].flatMap((each) =>
            each.shadowRoot ? modalsIn(each.shadowRoot) : []
        ),
    ];
    /** Why words the element draws go unheard, none where a screen reader can hear them. */
    const reasonsFor = (from: Element): Reason[] => {
        const reasons = new Set<Reason>();
        for (let at: Element | null = from; at; at = parentOf(at)) {
            if (at.hasAttribute('inert')) reasons.add('inert');
            if (at.getAttribute('aria-hidden')?.toLowerCase() === 'true')
                reasons.add('aria-hidden');
        }
        if (modalsIn(from.ownerDocument).some((dialog) => !holds(dialog, from)))
            reasons.add('behind a modal dialog');
        if (!from.checkVisibility({ visibilityProperty: true })) reasons.add('not drawn');
        // A frame of the page's origin is heard only where its frame element is.
        const frame = from.ownerDocument.defaultView?.frameElement;
        if (frame) for (const reason of reasonsFor(frame)) reasons.add(reason);
        return [...reasons];
    };
    /** Keeps words, and keeps them apart as well where the element that draws them is unheard. */
    const keep = (words: string, from: Element | null) => {
        heard.push(words);
        const reasons = words === '' || !from ? [] : reasonsFor(from);
        if (reasons.length > 0) unheard.push({ words, reasons });
    };
    /** What a change to a line says: each node added with words, or text set anew. */
    const wordsIn = (
        { type, target, addedNodes, removedNodes, oldValue }: MutationRecord,
        found: Element
    ): [string, Element | null][] => {
        if (type === 'characterData')
            return target.textContent === oldValue
                ? []
                : [[target.textContent ?? '', drawnBy(target)]];
        // Words that take the place of the same words change nothing a screen reader hears.
        if (removedNodes.length > 0 && wordsOf(removedNodes) === wordsOf(addedNodes)) return [];
        const words = [...addedNodes]
            .map((added): [string, Element | null] => [
                added.textContent ?? '',
                added.nodeType === Node.ELEMENT_NODE ? (added as Element) : drawnBy(target),
            ])
            .filter(([said]) => said !== '');
        const emptied = empties && removedNodes.length > 0 && found.textContent === '';
        return emptied ? [...words, ['', null]] : words;
    };
    new MutationObserver((records) => {
        // A line put in already holding words, alone or inside what holds it, says them as it
        // arrives, and what it holds is not kept again. One put in empty has said nothing.
        const arrived = new Set(
            records.flatMap(({ addedNodes }) => [...addedNodes].flatMap(linesIn))
        );
        for (const record of records) {
            const found = landedIn(record.target);
            if (found && !arrived.has(found))
                for (const [words, from] of wordsIn(record, found)) keep(words, from);
        }
        for (const found of arrived) if (found.textContent !== '') keep(found.textContent, found);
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
