/*
 * The frames and shadow roots the attached pieces hold, kept for the module that hears presses,
 * which a page loads only where it asks for focus on a view's arrival. A piece's teardown and the
 * focus module write here as they hold a node, so a status line or a focus request never loads the
 * presses, and the presses module, once it loads, hears what was held before it and is handed what
 * is held after. Until then it keeps only a count for each frame's document and the roots, each
 * held weakly, so a frame or a root a page drops without a takedown goes, and keeps nothing of a
 * piece on the page itself, whose document the presses hear as they load. It adds no listener and
 * runs nothing as it loads. No entry of the package names this module, so a page imports it only
 * through `./controls` or a hook.
 */

/** What the presses module does with what is held: hears it, and lets it go. */
export type Hearing = {
    /**
     * Hears a frame's document and each document around it out to the page, and returns what lets
     * them go.
     */
    readonly hold: (doc: Document | null | undefined) => () => void;
    /** Hears a shadow root design-kit reads focus through. */
    readonly root: (root: ShadowRoot) => void;
};

/** The presses module, once it has loaded. */
let hearing: Hearing | null = null;

/** How many pieces hold each frame's document while the presses have not loaded. */
const counts = new WeakMap<Document, number>();

/** The documents counted, kept weakly so a frame dropped from the page goes with its document. */
let docsWaiting: WeakRef<Document>[] = [];

/** What lets go of each document heard as the presses loaded, one for each piece holding it. */
const releases = new WeakMap<Document, (() => void)[]>();

/** The shadow roots read through while the presses have not loaded, each once. */
let rootsWaiting: WeakRef<ShadowRoot>[] = [];
const rootsSeen = new WeakSet<ShadowRoot>();

/**
 * Holds the frame a node sits in while a piece holds the node, heard at once where the presses have
 * loaded and as they load where not, and returns what lets it go, which clears a press standing
 * there once the last piece in the frame goes, as the presses module has it. A node on the page
 * itself, or in a document with no window, holds nothing.
 */
export const holdFrame = (node: object): (() => void) => {
    const doc = (node as Partial<Node>).ownerDocument;
    if (hearing) return hearing.hold(doc);
    // The window is read plainly here, since the presses read it again by viewOf as they hear each
    // document waiting, and a document is held weakly, so one whose element is named defaultView is
    // listed and costs nothing.
    // eslint-disable-next-line no-restricted-properties -- the presses read it again by viewOf
    if (!doc?.defaultView || doc === globalThis.document) return () => undefined;
    // Each document listed once, and the list kept to documents that live and are still held.
    if (!counts.has(doc))
        docsWaiting = [
            ...docsWaiting.filter((ref) => counts.has(ref.deref() as Document)),
            new WeakRef(doc),
        ];
    counts.set(doc, (counts.get(doc) ?? 0) + 1);
    return () => {
        const release = releases.get(doc)?.pop();
        if (release) {
            release();
            return;
        }
        const left = (counts.get(doc) ?? 1) - 1;
        if (left) counts.set(doc, left);
        else counts.delete(doc);
    };
};

/** Holds a shadow root design-kit reads focus through, heard as the presses have it. */
export const holdRoot = (root: ShadowRoot): void => {
    if (hearing) hearing.root(root);
    else if (!rootsSeen.has(root)) {
        rootsSeen.add(root);
        // The list kept to roots that live, so a page that never loads the presses keeps no more.
        rootsWaiting = [...rootsWaiting.filter((ref) => ref.deref()), new WeakRef(root)];
    }
};

/**
 * Hands the presses module what was held before it loaded and what is held from now on, called
 * once as it loads.
 */
export const hearHeld = (given: Hearing): void => {
    hearing = given;
    for (const ref of docsWaiting) {
        const doc = ref.deref();
        const count = doc && counts.get(doc);
        if (!doc || !count) continue;
        releases.set(
            doc,
            Array.from({ length: count }, () => given.hold(doc))
        );
        counts.delete(doc);
    }
    for (const ref of rootsWaiting) {
        const root = ref.deref();
        if (root) given.root(root);
    }
    docsWaiting = rootsWaiting = [];
};
