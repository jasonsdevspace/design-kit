/*
 * The recorder of where focus moves, beside `hear` and in its shape, which the page helpers hand
 * every spec of the kit's. It reads the page alone and imports nothing, so a page bundled for a
 * spec can import its `mark` as well.
 */

/**
 * One entry of what `follow` keeps: a place focus moved to, a mark the page or a test put in, or,
 * where asked, a place focus left and whether it left for nothing, its related target null.
 */
export type Followed =
    | { readonly focus: string; readonly at: number }
    | { readonly mark: string; readonly at: number }
    | { readonly focusout: string; readonly toNothing: boolean; readonly at: number };

/** What `follow` keeps, and from where. */
export type Following = {
    /** The name on the window the record is kept under, `followed` where none is given. */
    readonly into?: string;
    /** The document, the frame's document or the shadow root watched, the document by default. */
    readonly root?: Node;
    /** Whether each `focusout` is kept as well, off by default. */
    readonly leaves?: boolean;
};

/**
 * Keeps every place focus moves to in the root from here on, in order, as an array on the window
 * under the name given, each by its id, or its tag where it has none, with the time
 * `performance.now()` reads, so the body reads as `body`. A move into an open shadow root is kept
 * by the element inside it. The root's own listener hears only what reaches it: a move into or
 * within a frame, or within a shadow root, is not heard unless that root is watched, under a name
 * of its own, and a closed shadow root reads as its host. Focus taken away, by a blur or by the
 * focused element's removal, is no move. It runs in the browser, by `page.evaluate` or
 * `addInitScript`, or written into a page's own script by `following`, and throws where a record
 * is kept under the name already, so two recorders never share one. Given `leaves`, it also keeps
 * each `focusout` the root hears, by the element focus left and whether its related target is null,
 * as where a screen reader's cursor takes focus to nothing a page can focus. A control removed while
 * focused fires none in Firefox and WebKit.
 */
export const follow = ({
    into = 'followed',
    root = document,
    leaves = false,
}: Following = {}): void => {
    if (into in window) throw new Error(`A record is kept under ${into} already.`);
    const followed: Followed[] = [];
    Object.assign(window, { [into]: followed });
    // The first node of the path is the element inside an open shadow root, where the event's own
    // target is its host.
    const nameOf = (event: Event) => {
        const [element] = event.composedPath() as Element[];
        return !element || element.id === '' ? (element?.localName ?? '') : element.id;
    };
    root.addEventListener(
        'focusin',
        (event) => {
            followed.push({ focus: nameOf(event), at: performance.now() });
        },
        true
    );
    if (leaves)
        root.addEventListener(
            'focusout',
            (event) => {
                const toNothing = (event as FocusEvent).relatedTarget === null;
                followed.push({ focusout: nameOf(event), toNothing, at: performance.now() });
            },
            true
        );
};

/**
 * `follow` as a statement of a page's own script, for a script written as a string or bundled, so
 * the page is followed from before its first move. The root is an expression in that script, such
 * as the name of a shadow root it holds.
 */
export const following = ({ into = 'followed', root = 'document', leaves = false } = {}): string =>
    `(${follow.toString()})({ into: ${JSON.stringify(into)}, root: ${root}, ` +
    `leaves: ${String(leaves)} });\n`;

/**
 * Puts a named mark in the record kept under the name given, such as the moment a held answer is
 * released, so a move reads as before or after it by order in one list. It runs in the browser, by
 * `page.evaluate` or imported by a page's own script, and throws where no record is kept.
 */
export const mark = ({ name, into = 'followed' }: { name: string; into?: string }): void => {
    const followed: unknown = (window as unknown as Record<string, unknown>)[into];
    if (!Array.isArray(followed)) throw new Error(`No record is kept under ${into}.`);
    followed.push({ mark: name, at: performance.now() });
};
