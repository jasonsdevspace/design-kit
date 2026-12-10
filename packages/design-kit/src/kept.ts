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

type Watch = KeptFocusOptions & { readonly target?: FocusTarget };

/** How long focus the watch put on its place stays free for a later request, in milliseconds. */
const STAND_IN = 1000;

/** The parts watched, each by its element, so a part watched again joins its watch. */
const watched = new WeakMap<Element, Kept<() => void, Watch>>();

/** Whether a control could still hold focus: on the page, drawn, not inert and not disabled. */
const holdsFocus = (control: Element): boolean =>
    control.isConnected &&
    control.checkVisibility({ visibilityProperty: true }) &&
    !control.closest('[inert]') &&
    !control.matches(':disabled');

/**
 * Watches a part of the page and, once the control that had focus inside it is removed, hidden,
 * made inert or disabled while the part stays, moves focus to the target, or else its fallbacks,
 * then the app frame's body or the main content around the part, by the walk `moveFocus` takes. It
 * lands a task after the second frame, and only where focus is still on the page's body, so a
 * request a page or a view's arrival made for the same change lands first. Focus it lands stands
 * in until the visitor's next key or pointer press, or for a second: a request asked by then still
 * takes it. A control that lost focus while it could still hold it, as the visitor moved on, counts
 * for nothing. The innermost watched part around a control watches it. Returns what takes the watch
 * down, as its `signal` does, and a part watched again joins its watch, as record 23 has it.
 */
export const keepFocus = (
    part: Element,
    target: FocusTarget,
    options: KeptFocusOptions = {}
): (() => void) => {
    if (options.signal?.aborted) return () => undefined;
    const given: Watch = { ...options, target };
    const already = join(watched, part, given);
    if (already) return already;
    const down = teardown<Watch>(options.signal, given);
    let now = given;
    down.set = (next) => {
        if (next.target !== undefined) now = next;
    };
    const { signal } = down;
    const doc = part.ownerDocument;
    let had: Element | null = null;
    let frame = 0;
    let timer = 0;
    let ends = 0;
    let standing: AbortController | null = null;
    part.addEventListener(
        'focusin',
        (event) => {
            // The innermost watched part keeps the control, so an outer one leaves it alone.
            const inner = event.composedPath().find((node) => watched.has(node as Element));
            had = inner === part ? (event.target as Element) : null;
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
    const settle = () => {
        if (!had || holdsFocus(had) || !part.isConnected) return;
        had = null;
        const asked = askedNow(null);
        const { fallbacks, preventScroll } = now;
        const still = preventScroll === 'fallbacks' ? 1 : preventScroll ? 0 : Infinity;
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
        frame = window.requestAnimationFrame(() => {
            frame = window.requestAnimationFrame(() => {
                // A task after the frame, so an effect React runs after it asks first.
                timer = window.setTimeout(() => {
                    const restored = live(asked) && freeFor(asked);
                    if (!restored) return;
                    const places = [now.target, ...(fallbacks ?? [])].map((place) =>
                        placeOf(place, part)
                    );
                    // The homes in the part's own root alone, so a widget never sends focus out to
                    // its host page.
                    const homes = () =>
                        homeOf(part)().filter((home) => rootOf(home) === rootOf(part));
                    if (!focusWalk([...places, homes], still)) return;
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
    down.add(() => {
        watch.disconnect();
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
        window.clearTimeout(ends);
        standing?.abort();
    });
    return keep(watched, part, down, down.stop);
};
