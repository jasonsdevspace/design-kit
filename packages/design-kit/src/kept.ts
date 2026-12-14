import { hostOf, isDrawn, outFrom, parentOf, rootOf, viewOf } from './find.js';
import { type FocusTarget, focusWalk, homeOf, type MoveFocusOptions, seenNow } from './focus.js';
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
 * A landing on its way: where it walks, the moment it was asked, the part whose `settle` asked it,
 * where one did, and what stops it.
 */
type Landing = {
    readonly context: Context;
    readonly asked: Asked;
    readonly by?: Element | undefined;
    readonly stop: () => void;
};

/**
 * What the kit keeps of each watched part beside its watch: what gives its newest target and
 * options, and the control it keeps.
 */
type Entry = {
    readonly read: () => Watch;
    had: Element | null;
};

/** Each watched part's entry, written as its watch starts and dropped by its teardown. */
const entries = new WeakMap<Element, Entry>();

/**
 * The landing on its way, one for the page, since only one control has focus. A landing put here
 * stops the one before.
 */
let slot: Landing | undefined;

/**
 * The stand-in now, with the part whose `settle` asked the landing that put it down, where one did,
 * so that part's teardown ends it.
 */
let standing: { readonly end: AbortController; readonly by?: Element | undefined } | undefined;

/**
 * Where a landing walks, read from the page while the part is on it: the part's document and root,
 * the part's entry with each watched part's around it, the innermost first, each with its root,
 * through open and closed shadow hosts, and what gives the homes in the part's root.
 */
type Context = {
    readonly doc: Document;
    readonly root: Node;
    readonly homes: () => readonly Element[];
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

/** Where a landing from the part walks, read from the part outward. */
const contextOf = (part: Element): Context => {
    const root = rootOf(part);
    const chain: (readonly [Entry, Node])[] = [];
    for (let at: Node | null = part; at; at = outOf(at)) {
        const entry = entries.get(at as Element);
        if (entry) chain.push([entry, rootOf(at)]);
    }
    // The homes in the part's own root alone, so a widget never sends focus out to its host page.
    // Read as focus lands where the part is still on the page then, so a home drawn afresh since
    // counts.
    const homes = () => homeOf(part)().filter((home) => rootOf(home) === root);
    return { doc: part.ownerDocument, root, homes, chain };
};

/**
 * Gives the focused control to the innermost watched part around it and takes it from every part
 * around that one, so one watch keeps it.
 */
const claim = (part: Element) => {
    const control = seenNow(part.ownerDocument, part);
    let keeps = control;
    for (let at: Node | null = control; at; at = outOf(at)) {
        const entry = entries.get(at as Element);
        if (entry) {
            entry.had = keeps;
            keeps = null;
        }
    }
};

/**
 * Lands focus a task after the second frame, where the gate finds focus free, on the first place
 * that takes it: each part's target and fallbacks in the chain, the innermost first, each id looked
 * up from that part's root outward, then the homes. The values of the places are read as it lands.
 * It takes the page's slot, and ends within ten seconds, the time after which `live` refuses it, so
 * a page out of sight, where frames do not come, holds nothing of it past then. Focus it lands
 * stands in until the visitor's next key or pointer press, or for a second.
 */
const landFrom = (context: Context, asked: Asked, gate: Gate, by?: Element) => {
    const { doc, root, homes, chain } = context;
    slot?.stop();
    let frame = 0;
    const stop = () => {
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
        if (slot === landing) slot = undefined;
    };
    const landing: Landing = { context, asked, by, stop };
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
                for (const [entry, at] of chain) {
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
 * Watches a part of the page and, once the control that had focus inside it is removed, hidden,
 * made inert or disabled while the part stays, moves focus to the target, or else its fallbacks,
 * then the target and fallbacks of each watched part around it, then the app frame's body or the
 * main content around the part, by the walk `moveFocus` takes. It lands a task after the second
 * frame, and only where focus is still on the page's body, so a request a page or a view's arrival
 * made for the same change lands first. Focus it lands stands in until the visitor's next key or
 * pointer press, or for a second: a request asked by then still takes it. A control that lost
 * focus while it could still hold it, as the visitor moved on, counts for nothing. The innermost
 * watched part around a control watches it. Returns what takes the watch down, as its `signal`
 * does, and a part watched again joins its watch, as record 23 has it.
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
    const entry: Entry = { read: () => now.options?.read?.() ?? now, had: null };
    entries.set(part, entry);
    part.addEventListener(
        'focusin',
        (event) => {
            // The innermost watched part keeps the control, so an outer one leaves it alone.
            const control = event.composedPath()[0] as Element;
            entry.had = innermost(part, control) ? control : null;
        },
        { signal }
    );
    // Chromium fires focusout as a focused control is removed, and every engine as one is hidden,
    // made inert or disabled, so focus that left is the visitor's move only where the control could
    // still hold it.
    part.addEventListener(
        'focusout',
        (event) => {
            const left = event.target as Element;
            queueMicrotask(() => {
                if (entry.had === left && holdsFocus(left)) entry.had = null;
            });
        },
        { signal }
    );
    const settle = () => {
        const { had } = entry;
        if (!had || holdsFocus(had) || !part.isConnected) return;
        entry.had = null;
        // Asked in the part's own document, so a part inside a frame finds focus free on its body,
        // and read while the part is on the page. A part the page took away since leaves focus
        // where the page's change put it.
        const gate: Gate = (asked) => part.isConnected && live(asked) && freeFor(asked);
        landFrom(contextOf(part), askedNow(doc.body), gate, part);
    };
    const watch = new MutationObserver(settle);
    watch.observe(part, {
        childList: true,
        subtree: true,
        attributeFilter: ['hidden', 'inert', 'disabled'],
    });
    down.add(() => {
        watch.disconnect();
        // Only what this part's own `settle` asked, so a landing a hook started as its part went
        // outlives the watch.
        if (slot?.by === part) slot.stop();
        if (standing?.by === part) standing.end.abort();
        entries.delete(part);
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
    } else if (slot && (!slot.by || slot.by.isConnected)) {
        // A landing whose asking part has left the page already is no part's to carry on.
        const { chain } = slot.context;
        const at = chain.findIndex(([entry]) => entry === own);
        if (at >= 0) {
            ({ context, asked } = slot);
            for (const [entry] of chain.slice(0, at + 1)) clear.push(entry);
        }
    }
    if (!context || !asked) return;
    // The homes read now, while the part is on the page.
    const homes = context.homes();
    const snapshot: Context = { ...context, homes: () => homes };
    const then = asked;
    queueMicrotask(() => {
        // A part whose own display is `contents` draws no box, so it is read through what draws it.
        const drawn =
            viewOf(doc)?.getComputedStyle(part).display === 'contents' ? outFrom(part) : part;
        if (again() || (drawn && isDrawn(drawn))) return;
        for (const entry of clear) entry.had = null;
        landFrom(snapshot, then, (at) => live(at) && !seenNow(doc) && []);
    });
};
