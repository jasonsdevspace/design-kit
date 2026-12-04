/*
 * The frames and shadow roots the attached pieces hold, kept for the module that hears presses,
 * which a page loads only where it asks for focus on a view's arrival. A piece's teardown and the
 * focus module write here as they hold a node, so a status line or a focus request never loads the
 * presses, and the presses module, once it loads, hears what was held before it and is handed what
 * is held after. It adds no listener and runs nothing as it loads. No entry of the package names
 * this module, so a page imports it only through `./controls` or a hook.
 */

/** What the presses module does with a held node: hears it, and lets it go. */
export type Hearing = {
    /** Hears the frame a node sits in and each frame around it, and returns what lets them go. */
    readonly hold: (node: object) => () => void;
    /** Hears a shadow root the kit reads focus through. */
    readonly root: (root: ShadowRoot) => void;
};

/** The presses module, once it has loaded. */
let hearing: Hearing | null = null;

/** A node held before the presses loaded, with what lets its frame go once they have. */
type Held = { readonly node: object; release: (() => void) | null };

/** The nodes held before the presses loaded and not let go since. */
const waiting = new Set<Held>();

/**
 * The shadow roots read through before the presses loaded, each once by its host, and kept weakly,
 * so a root dropped from the page before then goes with its host.
 */
const rootsWaiting: WeakRef<ShadowRoot>[] = [];
const hostsWaiting = new WeakSet<Element>();

/**
 * Holds the frame a node sits in while a piece holds the node, heard at once where the presses have
 * loaded and as they load where not, and returns what lets it go, which clears a press standing
 * there once the last piece in the frame goes, as the presses module has it.
 */
export const holdFrame = (node: object): (() => void) => {
    if (hearing) return hearing.hold(node);
    const held: Held = { node, release: null };
    waiting.add(held);
    return () => {
        waiting.delete(held);
        held.release?.();
    };
};

/** Holds a shadow root the kit reads focus through, heard as the presses have it. */
export const holdRoot = (root: ShadowRoot): void => {
    if (hearing) hearing.root(root);
    else if (!hostsWaiting.has(root.host)) {
        hostsWaiting.add(root.host);
        rootsWaiting.push(new WeakRef(root));
    }
};

/**
 * Hands the presses module what was held before it loaded and what is held from now on, called
 * once as it loads.
 */
export const hearHeld = (given: Hearing): void => {
    hearing = given;
    for (const held of waiting) held.release = given.hold(held.node);
    waiting.clear();
    for (const ref of rootsWaiting.splice(0)) {
        const root = ref.deref();
        if (root) given.root(root);
    }
};
