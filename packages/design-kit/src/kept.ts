import { hostOf, isDrawn, parentOf, rootOf } from './find.js';
import { type FocusTarget, focusWalk, homeOf, type MoveFocusOptions, seenNow } from './focus.js';
import { type Asked, askedNow, freeFor, live, placeOf } from './request.js';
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
 * A landing on its way. `own` is the gate of the watch that asked it, which a landing handed on
 * goes back to as its part is attached again, and is missing on one asked as a part went with focus
 * on a control. One handed on outlives its watch's teardown, and `waits` holds until it lands or
 * gives up.
 */
type Landing = {
    gate: Gate;
    readonly own?: Gate | undefined;
    on?: boolean;
    waits: boolean;
    readonly stop: () => void;
};

/**
 * What the kit keeps of each watched part beside its watch: what gives the watch's newest target
 * and options, the control it keeps, how many hooks hold it, and its landing.
 */
type Entry = {
    readonly read: () => Watch;
    had: Element | null;
    held: number;
    waiting?: Landing | undefined;
};

/** Each watched part's entry, written as its watch starts and dropped by its teardown. */
const entries = new WeakMap<Element, Entry>();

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
 * Focus it lands stands in until the visitor's next key or pointer press, or for a second.
 */
const landFrom = ({ doc, root, homes, chain }: Context, asked: Asked, gate: Gate, own?: Gate) => {
    let frame = 0;
    let timer = 0;
    let ends = 0;
    let standing: AbortController | undefined;
    const landing: Landing = {
        gate,
        own,
        waits: true,
        stop: () => {
            window.cancelAnimationFrame(frame);
            window.clearTimeout(timer);
            window.clearTimeout(ends);
            standing?.abort();
        },
    };
    frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(() => {
            // A task after the frame, so an effect React runs after it asks first.
            timer = window.setTimeout(() => {
                landing.waits = false;
                const restored = landing.gate(asked);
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
                handed.to = place;
                handed.at = performance.now() + STAND_IN;
                const end = (standing = new AbortController());
                const off = () => {
                    if (handed.to === place) handed.at = 0;
                    end.abort();
                };
                for (const type of ['keydown', 'pointerdown'])
                    doc.addEventListener(type, off, { capture: true, signal: end.signal });
                ends = window.setTimeout(() => end.abort(), STAND_IN);
            });
        });
    });
    return landing;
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
    if (already) {
        // Attached again before its teardown, as a ref made afresh does, the part calls off a
        // landing asked as it went with focus on a control, which it keeps again, and takes back
        // one handed on as it went, under its own gate.
        const waiting = entries.get(part)?.waiting;
        if (waiting?.on) {
            waiting.on = false;
            if (waiting.own) waiting.gate = waiting.own;
            else waiting.stop();
        }
        claim(part);
        return already;
    }
    const down = teardown<Watch>(options.signal, given);
    let now = given;
    down.set = (next) => {
        if (next.target !== undefined) now = next;
    };
    const { signal } = down;
    const doc = part.ownerDocument;
    const entry: Entry = { read: () => now.options?.read?.() ?? now, had: null, held: 0 };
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
        entry.waiting?.stop();
        // Asked in the part's own document, so a part inside a frame finds focus free on its body,
        // and read while the part is on the page. A part the page took away since leaves focus
        // where the page's change put it.
        const gate: Gate = (asked) => part.isConnected && live(asked) && freeFor(asked);
        entry.waiting = landFrom(contextOf(part), askedNow(doc.body), gate, gate);
    };
    const watch = new MutationObserver(settle);
    watch.observe(part, {
        childList: true,
        subtree: true,
        attributeFilter: ['hidden', 'inert', 'disabled'],
    });
    down.add(() => {
        watch.disconnect();
        // A landing handed on as its part went outlives the watch, and clears itself.
        if (!entry.waiting?.on) entry.waiting?.stop();
        entries.delete(part);
    });
    const handle = keep(watched, part, down, down.stop);
    // A control that has focus inside the part as it is watched, as autofocus or a script gives
    // it, is kept as one focused later is.
    claim(part);
    return handle;
};

/**
 * Counts a hook holding the watch of a part, until it lets the part go, so the part asks for focus
 * as the hook lets it go and no part around it asks in its place.
 */
export const holdKept = (part: Element): void => {
    const entry = entries.get(part);
    if (entry) entry.held += 1;
};

/**
 * What a hook runs as it lets its part go, while the part and every part around it are still on the
 * page. Where focus is on a control inside the part, and no part a hook holds sits between them,
 * the innermost watched part around the control asks for focus with the places of each part around
 * it, and no part in that chain asks again. Where focus is on the blank body and the part's own
 * landing still waits, that landing goes on past the teardown. Either lands only on a blank body.
 */
export const letGo = (part: Element): void => {
    const own = entries.get(part);
    if (!own) return;
    own.held -= 1;
    const doc = part.ownerDocument;
    const blank: Gate = (asked) => live(asked) && !seenNow(doc) && [];
    const control = seenNow(doc, part);
    const { waiting } = own;
    if (!control) {
        if (waiting?.waits) {
            waiting.gate = blank;
            waiting.on = true;
        }
        return;
    }
    let inner: Element | undefined;
    for (let at: Node | null = control; at; at = outOf(at)) {
        const entry = entries.get(at as Element);
        if (at === part) {
            const context = contextOf(inner ?? part);
            for (const [each] of context.chain) each.had = null;
            waiting?.stop();
            // The homes read now, since the part leaves the page before the landing.
            const homes = context.homes();
            own.waiting = landFrom({ ...context, homes: () => homes }, askedNow(doc.body), blank);
            own.waiting.on = true;
            return;
        }
        // A part a hook still holds inside this one asks for itself.
        if (entry?.held) return;
        if (entry) inner ??= at as Element;
    }
};
