import { rootOf } from './find.js';
import { type FocusTarget, focusWalk, homeOf, type MoveFocusOptions, seenNow } from './focus.js';
import { askedNow, freeFor, live, placeOf } from './request.js';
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
 * A holder's target and its options, kept as the page gave them, so options a hook reads through
 * getters are read as the control goes rather than once as the part is watched.
 */
type Watch = AttachOptions & {
    readonly target?: FocusTarget;
    readonly options?: KeptFocusOptions;
};

/** How long focus the watch put on its place stays free for a later request, in milliseconds. */
const STAND_IN = 1000;

/** The parts watched, each by its element, so a part watched again joins its watch. */
const watched = new WeakMap<Element, Kept<() => void, Watch>>();

/** What reads where focus is as a holder lets each watched part go, by the part. */
const letGo = new WeakMap<Element, () => void>();

/** What lets a part's watch read again once a new holder joins it, by the part. */
const joined = new WeakMap<Element, () => void>();

/**
 * Parts whose watch read focus inside them as it was let go and has not yet landed, so an outer
 * part let go in the same task still counts them as watched.
 */
const letting = new WeakSet<Element>();

/**
 * Reads where focus is as the signal given aborts, at once, while the part is still on the page,
 * since a component's ref cleanup aborts before React takes its nodes away. It listens only while
 * the watch runs.
 */
const readOnAbort = (part: Element, by: AbortSignal | undefined) => {
    const read = letGo.get(part);
    const kept = watched.get(part);
    if (read && kept) by?.addEventListener('abort', read, { once: true, signal: kept.down.signal });
};

/**
 * The homes `moveFocus` would try from a part, the app frame's body and the main content, in the
 * part's own root alone, so a widget never sends focus out to its host page.
 */
const homesOf = (part: Element): Element[] =>
    homeOf(part)().filter((home) => rootOf(home) === rootOf(part));

/** Whether a control could still hold focus: on the page, drawn, not inert and not disabled. */
const holdsFocus = (control: Element): boolean =>
    control.isConnected &&
    control.checkVisibility({ visibilityProperty: true }) &&
    !control.closest('[inert]') &&
    !control.matches(':disabled');

/**
 * Whether the part is the innermost watched part around a node, through any shadow root. The host
 * is read from a shadow root alone, since a form, image or embed the document names host would
 * answer for it.
 */
const innermost = (part: Element, node: Node | null): boolean => {
    for (
        let at = node;
        at;
        at = at.parentNode ?? (at.nodeType === 11 ? (at as ShadowRoot).host : null)
    ) {
        if (at === part) return true;
        if (watched.has(at as Element) || letting.has(at as Element)) return false;
    }
    return false;
};

/**
 * Watches a part of the page and, once the control that had focus inside it is removed, hidden,
 * made inert or disabled while the part stays, moves focus to the target, or else its fallbacks,
 * then the app frame's body or the main content around the part, by the walk `moveFocus` takes. It
 * lands a task after the second frame, and only where focus is still on the page's body, so a
 * request a page or a view's arrival made for the same change lands first. Focus it lands stands
 * in until the visitor's next key or pointer press, or for a second: a request asked by then still
 * takes it. A control that lost focus while it could still hold it, as the visitor moved on, counts
 * for nothing. The innermost watched part around a control watches it. Returns what takes the watch
 * down, as its `signal` does, and a part watched again joins its watch, as record 23 has it. Where
 * a holder lets the watch go, by its signal or by that function, while focus is inside the part and
 * the part is the innermost watched one around it, and a microtask after the watch is down the
 * control that had focus can no longer hold it, as when the page removes or hides the part, focus
 * goes to the same places by the same landing, with ids and homes looked for in the part's root as
 * it was let go. The first holder to let the watch go reads, and only while the part is on the
 * page, and a landing the watch already waits on is called off as it is taken down.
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
        joined.get(part)?.();
        readOnAbort(part, options.signal);
        return already;
    }
    const down = teardown<Watch>(options.signal, given);
    let now = given;
    down.set = (next) => {
        if (next.target !== undefined) now = next;
    };
    const { signal } = down;
    const doc = part.ownerDocument;
    // What had focus inside the part as the first holder let it go, with the part's root and its
    // homes there, read once and only while the part was on the page, else null. A holder that
    // joins later lets the watch read afresh.
    let held: readonly [Element, Document | ShadowRoot, Element[]] | null = null;
    let readOnce = false;
    const read = () => {
        if (readOnce) return;
        readOnce = true;
        const at = part.isConnected ? seenNow(doc, part) : null;
        held = at && innermost(part, at) ? [at, rootOf(part), homesOf(part)] : null;
        if (held) letting.add(part);
    };
    joined.set(part, () => {
        readOnce = false;
        held = null;
        letting.delete(part);
    });
    // A control that has focus inside the part as it is watched, as autofocus or a script gives
    // it, is kept as one focused later is.
    const active = seenNow(doc, part);
    let had: Element | null = innermost(part, active) ? active : null;
    let frame = 0;
    let timer = 0;
    let ends = 0;
    let standing: AbortController | null = null;
    part.addEventListener(
        'focusin',
        (event) => {
            // The innermost watched part keeps the control, so an outer one leaves it alone.
            const control = event.composedPath()[0] as Element;
            had = innermost(part, control) ? control : null;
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
                if (had === left && holdsFocus(left)) had = null;
            });
        },
        { signal }
    );
    const stand = (place: Element | null) => {
        standing?.abort();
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
    };
    // Lands on the target, its fallbacks or the homes given, with ids looked for in the root given,
    // where focus is still on the page's body, and for a part let go even once it is off the page.
    const land = (from: Document | ShadowRoot, homes: () => Element[], gone = false) => {
        // Asked in the part's own document, so a part inside a frame finds focus free on its body.
        const asked = askedNow(doc.body);
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
        frame = window.requestAnimationFrame(() => {
            frame = window.requestAnimationFrame(() => {
                // A task after the frame, so an effect React runs after it asks first.
                timer = window.setTimeout(() => {
                    frame = timer = 0;
                    // A part the page took away while its watch runs leaves focus where the page's
                    // change put it.
                    const restored = (gone || part.isConnected) && live(asked) && freeFor(asked);
                    if (!restored) return;
                    const { fallbacks, preventScroll } = now.options ?? {};
                    const still = preventScroll === 'fallbacks' ? 1 : preventScroll ? 0 : Infinity;
                    const named = [now.target, ...(fallbacks ?? [])].map((place) =>
                        placeOf(place, from)
                    );
                    if (!focusWalk([...named, homes], still)) return;
                    for (const [dialog] of restored) restoring.delete(dialog);
                    // Read through the root, which a closed shadow root the part has left still
                    // reads into.
                    stand(seenNow(doc, from));
                });
            });
        });
    };
    const settle = () => {
        if (!had || holdsFocus(had) || !part.isConnected) return;
        had = null;
        land(rootOf(part), () => homesOf(part));
    };
    const watch = new MutationObserver(settle);
    watch.observe(part, {
        childList: true,
        subtree: true,
        attributeFilter: ['hidden', 'inert', 'disabled'],
    });
    down.add(() => {
        watch.disconnect();
        // A landing a control taken away asked before the watch was let go is called off.
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
        window.clearTimeout(ends);
        standing?.abort();
        // A microtask on, so a page that stops the watch and then removes or hides the part in one
        // task has done so. The control read is judged only while it is on the page, and one off
        // it can no longer hold focus.
        queueMicrotask(() => {
            const last = held;
            held = null;
            letting.delete(part);
            if (last && !holdsFocus(last[0])) land(last[1], () => last[2], true);
        });
    });
    letGo.set(part, read);
    const handle = keep(watched, part, down, () => {
        if (signal.aborted) return;
        read();
        down.stop();
    });
    readOnAbort(part, options.signal);
    return handle;
};
