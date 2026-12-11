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

/**
 * The places each watched part names, by its element, so a part inside it whose own places left
 * with it goes on to the nearest outer part's.
 */
const named = new WeakMap<Element, () => Element[]>();

/** Whether a control could still hold focus: on the page, drawn, not inert and not disabled. */
const holdsFocus = (control: Element): boolean =>
    control.isConnected &&
    control.checkVisibility({ visibilityProperty: true }) &&
    !control.closest('[inert]') &&
    !control.matches(':disabled');

/** Whether the part is the innermost watched part around a node, through any shadow root. */
const innermost = (part: Element, node: Node | null): boolean => {
    for (let at = node; at; at = at.parentNode ?? (at as Partial<ShadowRoot>).host ?? null) {
        if (at === part) return true;
        if (watched.has(at as Element)) return false;
    }
    return false;
};

/**
 * Watches a part of the page and, once the control that had focus inside it is removed, hidden,
 * made inert or disabled, or the whole part is removed with focus inside it, moves focus to the
 * target, or else its fallbacks, then the app frame's body or the main content around the part, by
 * the walk `moveFocus` takes, past any place removed with the part. It lands a task after the
 * second frame, and only where focus is still on the page's body, so a request a page or a view's
 * arrival made for the same change lands first. Focus it lands stands in until the visitor's next
 * key or pointer press, or for a second: a request asked by then still takes it. A control that
 * lost focus while it could still hold it, as the visitor moved on, counts for nothing. The
 * innermost watched part around a control watches it. Returns what takes the watch down, as its
 * `signal` does, and a part watched again joins its watch, as record 23 has it. What it returns
 * also calls a waiting landing off, while a signal that aborts once the part is gone leaves it to
 * land.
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
    // Read while the part is on the page, so a part moved into a widget's shadow root finds the
    // widget's own places, and kept once it goes, as a part taken out of a shadow root reads as
    // sitting in the page's document.
    let root = rootOf(part);
    const rootNow = () => (part.isConnected ? (root = rootOf(part)) : root);
    const places = () => {
        const near = rootNow();
        const { fallbacks } = now.options ?? {};
        return [now.target, ...(fallbacks ?? [])].map((place) => placeOf(place, near));
    };
    const mine = () => places().filter((place): place is Element => place !== null);
    named.set(part, mine);
    // A control that has focus inside the part as it is watched, as autofocus or a script gives
    // it, is kept as one focused later is.
    const active = seenNow(doc, part);
    let had: Element | null = innermost(part, active) ? active : null;
    let frame = 0;
    let timer = 0;
    let ends = 0;
    let standing: AbortController | null = null;
    let canceled = false;
    // Whether a landing is asked for and has yet to run.
    let waiting = false;
    part.addEventListener(
        'focusin',
        (event) => {
            // The innermost watched part keeps the control, so an outer one leaves it alone.
            const control = event.composedPath()[0] as Element;
            had = innermost(part, control) ? control : null;
            keepUp();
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
                // A watch taken down since starts nothing again.
                if (signal.aborted) return;
                // Only where focus left, since a removal heard but not yet delivered would go with
                // the watch taken anew.
                if (had === left && holdsFocus(left)) {
                    had = null;
                    keepUp();
                }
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
    const settle = () => {
        if (!had || holdsFocus(had)) return;
        had = null;
        keepUp();
        // Asked in the part's own document, so a part inside a frame finds focus free on its body.
        const asked = askedNow(doc.body);
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
        waiting = true;
        frame = window.requestAnimationFrame(() => {
            frame = window.requestAnimationFrame(() => {
                // A task after the frame, so an effect React runs after it asks first.
                timer = window.setTimeout(() => {
                    waiting = false;
                    // Focus a request or the page put somewhere since stays where it is.
                    const restored = live(asked) && freeFor(asked);
                    if (!restored) return;
                    const { preventScroll } = now.options ?? {};
                    const still = preventScroll === 'fallbacks' ? 1 : preventScroll ? 0 : Infinity;
                    // Then the places of each watched part around it in its own root, the nearest
                    // first, since an inner part's own places often leave with the outer part that
                    // held them, and a widget never sends focus out to its host page.
                    const outer = () => {
                        const found: Element[] = [];
                        for (let at = part.parentNode; at; at = at.parentNode)
                            found.push(...(named.get(at as Element)?.() ?? []));
                        return found;
                    };
                    // The homes in the part's own root alone, so a widget never sends focus out to
                    // its host page.
                    const homes = () => homeOf(part)().filter((home) => rootOf(home) === rootNow());
                    if (!focusWalk([...places(), outer, homes], still)) return;
                    for (const [dialog] of restored) restoring.delete(dialog);
                    stand(seenNow(part.ownerDocument, part));
                });
            });
        });
    };
    const watch = new MutationObserver(settle);
    watch.observe(part, {
        childList: true,
        subtree: true,
        attributeFilter: ['hidden', 'inert', 'disabled'],
    });
    // While a control in the part has focus, the children of each node around it up to its root are
    // watched too, so the part's own removal, or one around it, is seen, and only a change on that
    // chain wakes it.
    const gone = new MutationObserver(() => {
        if (!had?.isConnected) settle();
    });
    const keepUp = () => {
        if (signal.aborted) return;
        rootNow();
        gone.disconnect();
        if (had)
            for (let at = part.parentNode; at; at = at.parentNode)
                gone.observe(at, { childList: true });
    };
    keepUp();
    down.add(() => {
        // A removal not yet heard was made in this task, as React unmounts the component that
        // holds the part.
        const just = gone.takeRecords().length + watch.takeRecords().length > 0;
        watch.disconnect();
        gone.disconnect();
        // A watch the page called off, or let go while its part stayed, names no place for a part
        // inside it.
        if (part.isConnected || canceled) {
            if (named.get(part) === mine) named.delete(part);
        }
        // A part taken away with focus in it just now, or whose landing waits, still sends focus
        // on, a request handed on as one asked of moveFocus is, unless the page called the watch
        // off itself. One taken away long before, as a widget whose host the page removed, moves
        // nothing.
        if (part.isConnected || canceled || !(just || waiting)) {
            window.cancelAnimationFrame(frame);
            window.clearTimeout(timer);
        } else settle();
        window.clearTimeout(ends);
        standing?.abort();
    });
    return keep(watched, part, down, () => {
        canceled = true;
        down.stop();
    });
};
