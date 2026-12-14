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
    /** Whether each write is judged for whether a screen reader could hear it, off by default. */
    readonly judge?: boolean;
};

/** Why words written on a status line go unheard, each a way a browser leaves them out. */
export type Reason =
    'inert' | 'aria-hidden' | 'behind a modal dialog' | 'not drawn' | 'gone before drawn';

/** Words `hear` kept that a screen reader could not hear where they were written, and why. */
export type Unheard = {
    readonly words: string;
    readonly reasons: readonly Reason[];
    /** The error the read of the reasons threw, where it threw, so the words are never passed. */
    readonly unread?: string;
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
 *
 * Given `judge`, it also judges each write, and keeps words written where a screen reader cannot
 * hear them apart, with their reasons, under the same name with `Unheard` added, still keeping them
 * under the name itself, and the count of writes still to be judged under `Judging` added. Without
 * it, it captures nothing more and reads nothing more. The callback keeps the words and the
 * elements holding them alone. Their reasons are read in an animation frame queued at the write,
 * inside a try that never touches the words kept, since a frame is when each engine builds the tree
 * a reader hears from, so a dialog opened or closed before that frame is seen as the tree sees it.
 * A read that throws is kept as unread. Each element that holds a run of text with more than white
 * space is judged, inside an element added or a line that arrives holding words as well, up through
 * the flat tree and out of shadow roots through their hosts, and the words are heard where any such
 * run is heard, so a hidden mark beside them leaves them heard. A run goes unheard where it left
 * the page, or the element that held it, before the frame, gone before drawn, unless the line holds
 * the same words again in an element of their own, as a page drawing them again leaves them, which
 * is judged instead, where the walk meets `inert` or `aria-hidden="true"`, where an open
 * `dialog:modal` in the line's document or an open shadow root in it does not hold it, `:modal`
 * alone matching a fullscreen element too, and where `checkVisibility` with `visibilityProperty`
 * finds it not drawn. An element drawn as `display: contents` has no box of its own, so the nearest
 * box around it is read, with the element's own visibility. The base call takes
 * `content-visibility: hidden` with no option. `opacityProperty` and `contentVisibilityAuto` stay
 * off, since a line at no opacity, or under `content-visibility: auto` out of view, is still heard.
 * In a frame of the page's origin, the frame element is read the same way in its own document, and
 * words in a frame of another origin, whose frame element it keeps to itself, are kept as not read.
 * It reads what the tree is built from, not the tree, and not whether a reader speaks. It does not
 * read CSS `interactivity: inert`, a modal dialog or a slot inside a closed shadow root, a dialog
 * still drawn as it closes by an overlay transition, or `aria-modal="true"`, which leaves the page
 * out of the tree in Chromium and WebKit and keeps it in Firefox. A modal dialog opened over
 * another it is not inside reads as behind the lower one, since the order of modal dialogs cannot
 * be read. On a still clock the frame comes only as the clock is stepped.
 */
export const hear = ({
    line,
    into = 'heard',
    empties = false,
    root = document,
    judge = false,
}: Hearing): void => {
    const heard: string[] = [];
    const unheard: Unheard[] = [];
    const judging = { count: 0 };
    Object.assign(window, { [into]: heard });
    if (judge) Object.assign(window, { [`${into}Unheard`]: unheard, [`${into}Judging`]: judging });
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
    /** A run of text past white space, and the element that holds it as it is written. */
    type Run = { readonly text: Node; readonly holder: Element };
    /** The runs of text past white space an element holds. */
    const runsIn = (element: Element): Run[] => {
        const texts = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const runs: Run[] = [];
        for (let text = texts.nextNode(); text; text = texts.nextNode())
            if (/\S/.test(text.textContent ?? '') && text.parentElement)
                runs.push({ text, holder: text.parentElement });
        return runs;
    };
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
    /**
     * Whether the element is drawn: the nearest box at or around it, past any `display: contents`,
     * which has none, and the element's own visibility.
     */
    const drawn = (element: Element): boolean => {
        const view = element.ownerDocument.defaultView ?? window;
        let boxed: Element | null = element;
        while (boxed && view.getComputedStyle(boxed).display === 'contents')
            boxed = parentOf(boxed);
        if (!boxed?.checkVisibility({ visibilityProperty: true })) return false;
        return view.getComputedStyle(element).visibility === 'visible';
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
        if (!drawn(from)) reasons.add('not drawn');
        // A frame is heard only where its frame element is, which another origin keeps to itself.
        const view = from.ownerDocument.defaultView;
        const frame = view?.frameElement;
        if (frame) for (const reason of reasonsFor(frame)) reasons.add(reason);
        else if (view && view !== view.top) throw new Error('cross-origin frame');
        return [...reasons];
    };
    /** Whether a run is still in the page, under the element that held it as it was written. */
    const here = ({ text, holder }: Run) => text.isConnected && text.parentElement === holder;
    /**
     * The runs that hold the words now: those written, where any is still here, else the runs of
     * the first element on the line holding the same words, as a page drawing them again leaves
     * them, else none.
     */
    const runsNow = (runs: readonly Run[], words: string, at: Element): readonly Run[] => {
        if (runs.some(here) || !at.isConnected) return runs;
        const again = [at, ...at.querySelectorAll('*')].find((each) => each.textContent === words);
        return again ? runsIn(again) : runs;
    };
    /**
     * Keeps words, and where it judges, reads in the next animation frame whether any run holding
     * them is heard, keeping them apart where none is.
     */
    const keep = (words: string, runsOf: () => readonly Run[], at: Element) => {
        heard.push(words);
        if (!judge || words === '') return;
        const written = runsOf();
        if (written.length === 0) return;
        judging.count += 1;
        requestAnimationFrame(() => {
            try {
                const each = runsNow(written, words, at).map((run): Reason[] =>
                    here(run) ? reasonsFor(run.holder) : ['gone before drawn']
                );
                if (each.every((reasons) => reasons.length > 0))
                    unheard.push({ words, reasons: [...new Set(each.flat())] });
            } catch (error) {
                const unread = error instanceof Error ? error.message : String(error);
                unheard.push({ words, reasons: [], unread });
            } finally {
                judging.count -= 1;
            }
        });
    };
    /** What a change to a line says: each node added with words, or text set anew. */
    const wordsIn = (
        { type, target, addedNodes, removedNodes, oldValue }: MutationRecord,
        found: Element
    ): [string, () => Run[]][] => {
        // Text set anew, or a run of text added, is read from itself and the element that holds
        // it, and an element added from each run of text inside it.
        const alone = (text: Node): Run[] =>
            /\S/.test(text.textContent ?? '') && text.parentElement
                ? [{ text, holder: text.parentElement }]
                : [];
        if (type === 'characterData')
            return target.textContent === oldValue
                ? []
                : [[target.textContent ?? '', () => alone(target)]];
        // Words that take the place of the same words change nothing a screen reader hears.
        if (removedNodes.length > 0 && wordsOf(removedNodes) === wordsOf(addedNodes)) return [];
        const words = [...addedNodes]
            .map((added): [string, () => Run[]] => [
                added.textContent ?? '',
                () =>
                    added.nodeType === Node.ELEMENT_NODE ? runsIn(added as Element) : alone(added),
            ])
            .filter(([said]) => said !== '');
        const emptied = empties && removedNodes.length > 0 && found.textContent === '';
        return emptied ? [...words, ['', () => []]] : words;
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
                for (const [words, runs] of wordsIn(record, found)) keep(words, runs, found);
        }
        for (const found of arrived)
            if (found.textContent !== '') keep(found.textContent, () => runsIn(found), found);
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
    { into = 'heard', empties = false, root = 'document', judge = false } = {}
): string =>
    `(${hear.toString()})({ line: ${JSON.stringify(line)}, into: ${JSON.stringify(into)}, ` +
    `empties: ${String(empties)}, root: ${root}, judge: ${String(judge)} });\n`;
