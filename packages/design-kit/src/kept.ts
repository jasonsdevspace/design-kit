import { hostOf, isDrawn, outFrom, parentOf, rootOf, viewOf } from './find.js';
import {
    type FocusTarget,
    focusWalk,
    homeOf,
    isFocused,
    type MoveFocusOptions,
    seenNow,
} from './focus.js';
import { type Asked, askedNow, freeFor, live, placeOf, STALE } from './request.js';
import { handed, restoring } from './state.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * `keepFocus`, which moves focus to a page's place once the control that had it inside a part of
 * the page is taken away by a change no handler asked for, such as an answer that lands late. No
 * entry of the package names this module, so a page imports it only through `./controls` or a hook.
 */

/** Where focus goes when a part loses the control that had it, and what takes the watch down. */
export type KeptFocusOptions = AttachOptions &
    Pick<MoveFocusOptions, 'fallbacks' | 'preventScroll'>;

/**
 * A holder's target and its options, kept as the page gave them and read as focus lands, rather
 * than once as the part is watched. A hook's options carry `read`, which gives its target and
 * options from its last committed render.
 */
type Watch = AttachOptions & {
    readonly target?: FocusTarget;
    readonly options?: HeldOptions;
};

/** The options a hook holds a part by, which no entry of the package names. */
export type HeldOptions = KeptFocusOptions & { readonly read?: () => Watch };

/** How long focus the watch put on its place stays free for a later request, in milliseconds. */
const STAND_IN = 1000;

/** The parts watched, each by its element, so a part watched again joins its watch. */
const watched = new WeakMap<Element, Kept<() => void, Watch>>();

/**
 * What a landing checks as it lands, from the moment it was asked: the dialogs whose place it takes
 * where focus is free for it, else nothing.
 */
type Gate = (asked: Asked) => readonly [HTMLDialogElement, Element][] | null | false;

/**
 * A landing on its way: where it walks, the moment it was asked, what it checks as it lands, the
 * turn it was put in the slot, the entry of the part whose own observer asked it or was handed it,
 * where one did, and what stops it.
 */
type Landing = {
    readonly context: Context;
    readonly asked: Asked;
    readonly gate: Gate;
    readonly turn: number;
    readonly by?: Entry | undefined;
    readonly stop: () => void;
};

/**
 * Counts each landing put in the slot and each control a watch keeps, in order, so one is told from
 * another that came first even where the clock gives both the same moment, as WebKit's can.
 */
let turns = 0;

/**
 * What the kit keeps of each watched part beside its watch: what gives its newest target and
 * options, and the one way to set the control it keeps.
 */
type Entry = {
    readonly read: () => Watch;
    /** Keeps the control given, or none, and watches the page around it only while it keeps one. */
    readonly keep: (control: Element | null) => void;
};

/** Each watched part's entry, written as its watch starts and dropped by its teardown. */
const entries = new WeakMap<Element, Entry>();

/** The entries of the watches still running, so a landing passes over one stopped since. */
const running = new WeakSet<Entry>();

/**
 * The landing on its way, one for the page, since only one control has focus. A landing put here
 * stops the one before.
 */
let slot: Landing | undefined;

/**
 * The stand-in now, with the entry of the part whose landing put it down, where one did, so that
 * part's teardown ends it.
 */
let standing: { readonly end: AbortController; readonly by?: Entry | undefined } | undefined;

/**
 * Where a landing walks, read from the page while the part is on it: the part's document and root,
 * the part's entry with each watched part's around it, the innermost first, each with its root,
 * through open and closed shadow hosts, and what gives the homes in the part's root, read again
 * while the part is on the page and else as `left` gives them.
 */
type Context = {
    readonly doc: Document;
    readonly root: Document | ShadowRoot;
    readonly homes: () => readonly Element[];
    /**
     * The homes a landing walks once the part has gone: those read with the rest, then the main
     * content of the part's root, read from that root as the landing runs.
     */
    readonly left: () => readonly Element[];
    readonly chain: readonly (readonly [Entry, Node])[];
};

/** The next node out from one, through the host of a shadow root. */
const outOf = (at: Node): Node | null => parentOf(at) ?? hostOf(at);

/** Whether a control could still hold focus: on the page, drawn, not inert and not disabled. */
const holdsFocus = (control: Element): boolean =>
    control.isConnected &&
    isDrawn(control, true) &&
    !control.closest('[inert]') &&
    !control.matches(':disabled');

/** Whether the part is the innermost watched part around a node, through any shadow root. */
const innermost = (part: Element, node: Node | null): boolean => {
    for (let at = node; at; at = outOf(at)) {
        if (at === part) return true;
        if (watched.has(at as Element)) return false;
    }
    return false;
};

/** Where a landing from the part walks, read from the part outward while it is on the page. */
const contextOf = (part: Element): Context => {
    const root = rootOf(part);
    const chain: (readonly [Entry, Node])[] = [];
    for (let at: Node | null = part; at; at = outOf(at)) {
        const entry = entries.get(at as Element);
        if (entry) chain.push([entry, rootOf(at)]);
    }
    // The homes in the part's own root alone, so a widget never sends focus out to its host page.
    // Read as focus lands where the part is still on the page then, so a home drawn afresh since
    // counts, and else as they were read now, so nothing is read from a part that has gone.
    const read = () => homeOf(part)().filter((home) => rootOf(home) === root);
    const kept = read();
    // Every home but the root's main content is on the line the observer watches or a child of a
    // node on it, so a change to one brings a look that reads the list again. A main content drawn
    // afresh off that line is read from the root as the landing runs.
    const left = (): readonly Element[] => {
        const main = root.querySelector('main');
        return main && !kept.includes(main) ? [...kept, main] : kept;
    };
    return {
        doc: part.ownerDocument,
        root,
        chain,
        homes: () => (part.isConnected ? read() : left()),
        left,
    };
};

/**
 * Gives the focused control, read near the node given, to the innermost watched part around it and
 * takes it from every part around that one, so one watch keeps it.
 */
const claim = (near: Element) => {
    const control = seenNow(near.ownerDocument, near);
    let keeps = control;
    for (let at: Node | null = control; at; at = outOf(at)) {
        const entry = entries.get(at as Element);
        if (entry) {
            entry.keep(keeps);
            keeps = null;
        }
    }
};

/**
 * What a landing starts from: where it walks, the moment it was asked and what it checks as it
 * lands, with, for one a watch asks or is handed, that watch's entry, and the turn of a landing
 * started again.
 */
type From = Pick<Landing, 'context' | 'asked' | 'gate' | 'by'> & { readonly turn?: number };

/**
 * Lands focus a task after the second frame, where the gate finds focus free, on the first place
 * that takes it: each part's target and fallbacks in the chain, the innermost first, each id looked
 * up from that part's root outward, then the homes. The values of the places are read as it lands.
 * It takes the page's slot, in a new turn unless one is given, and ends within ten seconds, the
 * time after which `live` refuses it, so a page out of sight, where frames do not come, holds
 * nothing of it past then. Focus it lands stands in until the visitor's next key or pointer press,
 * or for a second.
 */
const landFrom = ({ context, asked, gate, by, turn = (turns += 1) }: From) => {
    const { doc, root, homes, chain } = context;
    slot?.stop();
    let frame = 0;
    const stop = () => {
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
        if (slot === landing) slot = undefined;
    };
    const landing: Landing = { context, asked, gate, turn, by, stop };
    slot = landing;
    // One timer, which stops the landing at `STALE` while its frames wait and then runs it.
    let timer = window.setTimeout(stop, STALE);
    frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(() => {
            window.clearTimeout(timer);
            // A task after the frame, so an effect React runs after it asks first.
            timer = window.setTimeout(() => {
                stop();
                const restored = gate(asked);
                if (!restored) return;
                const places: (Element | null)[] = [];
                let still = Infinity;
                // A landing a part's own observer asked, or was handed, walks only the watches still
                // running, so an outer watch stopped after the context was read sends nothing to
                // its places. A hook's landing counts every part it read, as outer hooks let go
                // before it lands.
                for (const [entry, at] of chain) {
                    if (by && !running.has(entry)) continue;
                    const { target, options: { fallbacks = [], preventScroll } = {} } =
                        entry.read();
                    // The innermost part's own choice, so every place after its target counts as
                    // a fallback.
                    if (!places.length)
                        still = preventScroll === 'fallbacks' ? 1 : preventScroll ? 0 : Infinity;
                    for (const place of [target, ...fallbacks]) places.push(placeOf(place, at));
                }
                if (!focusWalk([...places, homes], still)) return;
                for (const [dialog] of restored) restoring.delete(dialog);
                const place = seenNow(doc, root);
                standing?.end.abort();
                handed.to = place;
                handed.at = performance.now() + STAND_IN;
                const end = new AbortController();
                standing = { end, by };
                const off = () => {
                    if (handed.to === place) handed.at = 0;
                    end.abort();
                };
                for (const type of ['keydown', 'pointerdown'])
                    doc.addEventListener(type, off, { capture: true, signal: end.signal });
                const ends = window.setTimeout(() => end.abort(), STAND_IN);
                end.signal.addEventListener(
                    'abort',
                    () => {
                        window.clearTimeout(ends);
                    },
                    { once: true }
                );
            });
        });
    });
};

/**
 * Starts a landing from the first watch in the chain that still runs, which asks it and whose own
 * teardown stops it, so a landing from a watch taken down goes to the next watch out, and nothing
 * starts where none runs.
 */
const start = (from: Omit<From, 'by'>) => {
    const { chain } = from.context;
    const at = chain.findIndex(([held]) => running.has(held));
    if (at >= 0)
        landFrom({
            ...from,
            context: { ...from.context, chain: chain.slice(at) },
            by: chain[at]?.[0],
        });
};

/**
 * Watches a part of the page and, once the control that had focus inside it is removed, hidden,
 * made inert or disabled, or the part itself or an element around it is taken away, hidden or made
 * inert, moves focus to the target, or else its fallbacks, then the target and fallbacks of each
 * watched part around it, then the app frame's body or the main content around the part, by the
 * walk `moveFocus` takes, from places read as the loss is seen where the part is still on the page,
 * and else from those read the last time focus was inside it there. It lands a task after the
 * second frame, and only where focus is still on the page's body, so a request a page or a view's
 * arrival made for the same change lands first. Focus it lands stands in until the visitor's next
 * key or pointer press, or for a second: a request asked by then still takes it. A control focus
 * left while it stayed on the page, as the visitor moved on, counts for nothing. A window losing
 * focus leaves focus on the control, so the watch keeps it, and reads focus again as the window
 * comes back. The innermost watched part around a control watches it, and watches the page only
 * while it keeps one. Returns what takes the watch down, as its `signal` does, and a part watched
 * again joins its watch, as record 23 has it.
 */
export const keepFocus = (
    part: Element,
    target: FocusTarget,
    options: KeptFocusOptions = {}
): (() => void) => {
    if (options.signal?.aborted) return () => undefined;
    const given: Watch = { target, options, signal: options.signal };
    const already = join(watched, part, given);
    if (already) return already;
    const down = teardown<Watch>(options.signal, given);
    let now = given;
    down.set = (next) => {
        if (next.target !== undefined) now = next;
    };
    const { signal } = down;
    const doc = part.ownerDocument;
    // The control the watch keeps, set only through `hold`, and where a landing from it walks.
    let had: Element | null = null;
    let context: Context | undefined;
    // The turn the watch last kept its control in, so a landing asked before then is not taken for
    // its own.
    let keptAt = 0;
    // The nodes the observer observes now, from the kept control out to its document.
    let line: readonly Node[] = [];
    const hold = (control: Element | null) => {
        // A watch taken down keeps nothing, so a call after its teardown observes nothing.
        had = signal.aborted ? null : control;
        if (had) keptAt = turns += 1;
        context = had ? contextOf(part) : undefined;
        // The control and each node from it out to its document, through open and closed hosts,
        // with no subtree. A loss is a child taken from one of the nodes out from the control, or
        // one of these attributes on any of them, and a page that draws rows off this line
        // delivers nothing here. The control's own children never stop it holding focus, so they
        // are not observed.
        const next: Node[] = [];
        for (let at: Node | null = had; at; at = outOf(at)) next.push(at);
        // The same line, read again as a look keeps the control, is observed already.
        if (had && next.length === line.length && next.every((at, index) => at === line[index]))
            return;
        watch.disconnect();
        line = next;
        for (const at of next)
            watch.observe(at, {
                childList: at !== had,
                attributeFilter: ['hidden', 'inert', 'disabled'],
            });
    };
    // Lets the control go as the window comes back where focus has left it meanwhile.
    const back = (left: Element) => {
        viewOf(doc)?.addEventListener(
            'focus',
            () => {
                if (had === left && !isFocused(left)) hold(null);
            },
            { once: true, signal }
        );
    };
    // A control handed to this watch while the window is away is read again as it comes back, as
    // one kept through a window blur is.
    const entry: Entry = {
        read: () => now.options?.read?.() ?? now,
        keep: (control) => {
            hold(control);
            if (had && !doc.hasFocus()) back(had);
        },
    };
    entries.set(part, entry);
    running.add(entry);
    part.addEventListener(
        'focusin',
        (event) => {
            // The innermost watched part keeps the control, so an outer one leaves it alone.
            const control = event.composedPath()[0] as Element;
            hold(innermost(part, control) ? control : null);
        },
        { signal }
    );
    // Chromium fires focusout as a focused control is removed, and every engine as one is hidden,
    // made inert or disabled, or as the window loses focus. So focus leaving is the visitor's move
    // only where the control is still on the page and no longer has focus. A window blur leaves
    // focus on the control, so it stays kept while the window is away, and focus is read again as
    // the window comes back, since Chromium fires no focusout for a move a script makes meanwhile.
    // Each attribute change reaches the observer before the microtask here. The control is read in
    // the listener, since the path is empty once the event is done.
    part.addEventListener(
        'focusout',
        (event) => {
            const left = event.composedPath()[0] as Element;
            queueMicrotask(() => {
                if (had !== left || !left.isConnected) return;
                if (isFocused(left)) back(left);
                else hold(null);
            });
        },
        { signal }
    );
    // Asked in the part's own document, so a part inside a frame finds focus free on its body. A
    // landing from a part that has gone lands only on a blank body, so it never takes focus the
    // page or a dialog put down since.
    const blank: Gate = (asked) => live(asked) && !seenNow(doc) && [];
    const gate: Gate = (asked) => (part.isConnected ? live(asked) && freeFor(asked) : blank(asked));
    // Starts the landing for a control lost, from where it walks, `on` where the part is still on
    // the page. A landing on its way that was asked since this watch kept its control, and already
    // walks this part's places, is left to land alone.
    const lose = (from: Context | undefined, on: boolean) => {
        if (
            !from ||
            (slot && slot.turn > keptAt && slot.context.chain.some(([held]) => held === entry))
        )
            return;
        start({
            context: on ? from : { ...from, homes: from.left },
            asked: askedNow(doc.body),
            gate: on ? gate : blank,
        });
    };
    const look = (records: readonly MutationRecord[]) => {
        const control = had;
        if (!control) return;
        // Children added or taken away with the control still on the page leave it held without a
        // read of its style, since that read would work out the page's new style a frame early. A
        // child change that stops it being drawn without taking it away goes unseen until focus
        // moves.
        if (
            (control.isConnected && records.every(({ type }) => type === 'childList')) ||
            holdsFocus(control)
        ) {
            // The control is on the page here, so a part found around it is on the page too.
            if (innermost(part, control) && isFocused(control)) {
                hold(control);
                return;
            }
            // Focus dropped by a move lets the control go, and a control `moveBefore` moved out of
            // the part with focus goes to the watched part now innermost around it.
            hold(null);
            if (isFocused(control)) claim(control);
            return;
        }
        // Read now where the part is still on the page, else as the watch last kept its control.
        const on = part.isConnected;
        const from = on ? contextOf(part) : context;
        hold(null);
        lose(from, on);
    };
    const watch = new MutationObserver(look);
    down.add(() => {
        // Out of the entries and the running watches first, so `claim` and `start` hand what this
        // watch leaves past its part.
        entries.delete(part);
        running.delete(entry);
        if (standing?.by === entry) standing.end.abort();
        // Only what this part's own observer asked or was handed, so a landing a hook started as
        // its part went outlives the watch. It starts again from the next watch out that runs, at
        // its own moment and turn, so a control that watch kept since reads as newer.
        const was = slot?.by === entry ? slot : undefined;
        if (was) {
            was.stop();
            start(was);
        }
        // Lets the control go with the observer, so nothing kept outlives the watch. A control
        // still focused goes to the next watch out, whose focusout lets it go where the page hid it
        // in this task, and only one off the page starts the landing its look would have, from what
        // the watch kept, so a class or an attribute set in the task that stops the watch moves
        // nothing.
        const control = had;
        const from = context;
        hold(null);
        if (control?.isConnected) {
            if (isFocused(control)) claim(control);
        } else if (control) lose(from, part.isConnected);
    });
    const handle = keep(watched, part, down, down.stop);
    // A control that has focus inside the part as it is watched, as autofocus or a script gives
    // it, is kept as one focused later is.
    claim(part);
    return handle;
};

/**
 * What a hook runs as it lets its part go, with `again`, which says whether the hook has attached
 * the element again. It reads while the part and every part around it are still on the page and
 * writes nothing: where focus is on a control inside the part, the whole chain of the innermost
 * watched part around that control, with its homes, or where focus is on the blank body and the
 * landing on its way came from inside the part, that landing's chain and moment. A microtask later
 * the part is going only where the hook has not attached it again and it is no longer drawn, and
 * then the parts from the innermost out to this one let their control go and a landing starts,
 * which lands only on a blank body.
 */
export const letGo = (part: Element, again: () => boolean): void => {
    const doc = part.ownerDocument;
    const own = entries.get(part);
    const control = seenNow(doc, part);
    const clear: Entry[] = [];
    let context: Context | undefined;
    let asked: Asked | undefined;
    if (control) {
        let inner: Element | undefined;
        for (let at: Node | null = control; at && !context; at = outOf(at)) {
            const entry = entries.get(at as Element);
            if (entry) {
                inner ??= at as Element;
                clear.push(entry);
            }
            if (at === part) {
                context = contextOf(inner ?? part);
                asked = askedNow(doc.body);
            }
        }
    } else if (slot) {
        // A landing on its way from a part inside this one becomes the hook's, so a later stop of
        // that part's watch leaves it, even where the page took that part away already.
        const { chain } = slot.context;
        const at = chain.findIndex(([entry]) => entry === own);
        if (at >= 0) {
            ({ context, asked } = slot);
            for (const [entry] of chain.slice(0, at + 1)) clear.push(entry);
        }
    }
    if (!context || !asked) return;
    const kept = context;
    const then = asked;
    queueMicrotask(() => {
        // A part whose own display is `contents` draws no box, so it is read through what draws it.
        const drawn =
            viewOf(doc)?.getComputedStyle(part).display === 'contents' ? outFrom(part) : part;
        if (again() || (drawn && isDrawn(drawn))) return;
        for (const entry of clear) entry.keep(null);
        landFrom({ context: kept, asked: then, gate: (at) => live(at) && !seenNow(doc) && [] });
    });
};
