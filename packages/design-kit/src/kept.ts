import { rootOf } from './find.js';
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
 * A holder's target and its options, kept as the page gave them, so options a hook reads through
 * getters are read as the control goes rather than once as the part is watched.
 */
type Watch = AttachOptions & {
    readonly target?: FocusTarget;
    readonly options?: KeptFocusOptions;
};

type Root = Document | ShadowRoot;

/** What another watch reads of a watch: the places it names in a root, and a fresh look at focus. */
type Held = {
    readonly places: (root: Root) => (Element | null)[];
    readonly wake: () => void;
    readonly live: () => boolean;
};

/** What a landing reads from around the part: its root and the watches around it. */
type Around = { readonly root: Root; outer: Held[] };

/** How long focus the watch put on its place stays free for a later request, in milliseconds. */
const STAND_IN = 1000;

/*
 * A watch's states. Idle keeps nothing and hears nothing, Holding keeps a focused control, Pending
 * waits to land for a control it saw go, and Stopped is taken down.
 */
const IDLE = 0;
const HOLDING = 1;
const PENDING = 2;
const STOPPED = 3;

/** What the observer of a part, and of each open shadow root inside it on the path, hears. */
const INSIDE: MutationObserverInit = {
    childList: true,
    subtree: true,
    attributeFilter: ['hidden', 'inert', 'disabled'],
};

/**
 * What the observer of each node around a part hears: its children, and the two attributes that
 * take focus from everything inside it.
 */
const AROUND: MutationObserverInit = { childList: true, attributeFilter: ['hidden', 'inert'] };

/** The parts watched, each by its element, so a part watched again joins its watch. */
const watched = new WeakMap<Element, Kept<() => void, Watch>>();

/** The newest watch of each part, whose places an inner part's landing reads. */
const held = new WeakMap<Node, Held>();

/** Whether a control could still hold focus: on the page, drawn, not inert and not disabled. */
const holdsFocus = (control: Element): boolean =>
    control.isConnected &&
    control.checkVisibility({ visibilityProperty: true }) &&
    !control.closest('[inert]') &&
    !control.matches(':disabled');

/**
 * The node above a node, through the host of a shadow root, told by its node type, since a form or
 * a frame named `host` would answer for a document.
 */
const up = (at: Node): Node | null =>
    at.parentNode ?? (at.nodeType === 11 ? (at as ShadowRoot).host : null);

/**
 * Whether the part is around a node, through any shadow root, and, where `first` is set, the
 * innermost watched part around it.
 */
const around = (part: Element, node: Node | null, first?: boolean): boolean => {
    for (let at = node; at; at = up(at)) {
        if (at === part) return true;
        if (first && watched.has(at as Element)) return false;
    }
    return false;
};

/** Runs on each keydown or pointerdown in the document, until the signal aborts. */
const onPress = (doc: Document, run: (event: Event) => void, signal: AbortSignal) => {
    for (const type of ['keydown', 'pointerdown'])
        doc.addEventListener(type, run, { capture: true, signal });
};

/**
 * Watches a part of the page and, once the control that had focus inside it is removed, hidden,
 * made inert or disabled, or the whole part is removed with focus inside it, moves focus to the
 * target, or else its fallbacks, then the places each watched part around it names, then the app
 * frame's body or the main content around the part, by the walk `moveFocus` takes, past any place
 * removed with the part, those two read from the nearest node around the part still on the page. A
 * control that was only moved inside the part, and can still hold focus, takes it back first. It
 * lands a task after the second frame, and only where focus is still on the page's body, so a
 * request a page or a view's arrival made for the same change lands first and focus the visitor
 * moved stays, while a press that moves nothing, as a reader's Control key that stops speech, calls
 * nothing off. A landing whose frames have not come in ten seconds, as in a tab out of sight, is
 * let go. Focus it lands stands in until the visitor's next key or pointer press, or for a second:
 * a request asked by then still takes it. A control that lost focus while it could still hold it,
 * as the visitor moved on, counts for nothing, as does a change the watch never saw. The innermost
 * watched part around a control watches it. Returns what takes the watch down, as its `signal`
 * does, and a part watched again joins its watch, as record 23 has it. What it returns calls off a
 * landing that waits, one a teardown handed on included, while a signal that aborts once the part's
 * removal was seen leaves it to land.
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
    let state = IDLE;
    // The control kept, from Holding on, and the nodes from it up to the part's root, through the
    // hosts of open shadow roots inside the part.
    let had: Element | null = null;
    let path: Node[] = [];
    // What a landing reads from around the part, read while the part is on the page and kept for a
    // part taken away, so a widget's part still finds its own root's places.
    let kept: Around | null = null;
    // The root every lookup is given: the part's live root while it is on the page, and the one
    // kept as the watch saw it go while it is away.
    const root = (): Root => (part.isConnected || !kept ? rootOf(part) : kept.root);
    const read = (): Around => {
        const at = root();
        const outer: Held[] = [];
        for (let node = part.parentNode; node; node = node.parentNode) {
            const watching = held.get(node);
            if (watching?.live()) outer.push(watching);
        }
        return { root: at, outer };
    };
    const places = (at: Root) => {
        const { fallbacks } = now.options ?? {};
        return [now.target, ...(fallbacks ?? [])].map((place) => placeOf(place, at));
    };

    // The landing, which alone owns its two frames and its timer.
    let frame = 0;
    let timer = 0;
    // The request as the watch first went Pending, kept while it stays Pending, so a new loss does
    // not move where focus counts as free.
    let asked: Asked | undefined;
    const cancel = () => {
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
    };
    const ask = () => {
        cancel();
        // Asked in the part's own document, so a part inside a frame finds focus free on its body.
        if (state !== PENDING || !asked) asked = askedNow(doc.body);
        const first = asked;
        // Frames never come in a tab out of sight, so the landing is let go once its request could
        // no longer land, and a part taken away holds nothing past then.
        timer = window.setTimeout(() => {
            to(IDLE);
        }, STALE);
        frame = window.requestAnimationFrame(() => {
            frame = window.requestAnimationFrame(() => {
                window.clearTimeout(timer);
                // A task after the frame, so an effect React runs after it asks first.
                timer = window.setTimeout(() => {
                    const control = had;
                    const trail = path;
                    const context = part.isConnected ? read() : kept;
                    const at = root();
                    to(IDLE);
                    // Focus the visitor, a request or the page put somewhere since stays where it
                    // is, so only a press that moved focus calls the landing off.
                    const restored = live(first) && freeFor(first);
                    if (!restored || !context) return;
                    const { preventScroll } = now.options ?? {};
                    const still = preventScroll === 'fallbacks' ? 2 : preventScroll ? 0 : Infinity;
                    // The homes are read from the nearest node of the part's path still on the
                    // page, so a main content put in place of the one around a part taken away,
                    // as a route change does, is found.
                    const near = trail
                        .slice(trail.indexOf(part))
                        .find((node): node is Element => node.isConnected && node.nodeType === 1);
                    // The control itself first where it was only moved inside the part, then the
                    // part's places, then those each watched part around it names, the nearest
                    // first, since an inner part's places often leave with the outer part that
                    // held them.
                    const walk = [
                        control && holdsFocus(control) && around(part, control) ? control : null,
                        ...places(at),
                        ...context.outer.flatMap((outer) => outer.places(at)),
                        ...(near ? homeOf(near)() : []).filter((home) => rootOf(home) === at),
                    ];
                    if (!focusWalk(walk, still)) return;
                    for (const [dialog] of restored) restoring.delete(dialog);
                    stand(seenNow(doc, part));
                });
            });
        });
    };

    // Holding: the control's path read from the live tree, and the part, each open shadow root
    // on the path inside it and the children of each node around it heard.
    // The nodes from a control up to the part, through the host of each open shadow root between,
    // each root not yet on the path heard, so a control removed inside one is seen.
    const inside = (control: Element): Node[] => {
        const nodes: Node[] = [];
        for (let at: Node | null = control; at && at !== part; at = up(at)) {
            nodes.push(at);
            if (at.nodeType === 11 && !path.includes(at)) watch.observe(at, INSIDE);
        }
        return nodes;
    };
    const hold = (control: Element) => {
        kept = read();
        path = [];
        path = [...inside(control), part];
        watch.observe(part, INSIDE);
        // The children of each node around the part up to its root, so only a change on that
        // chain wakes the watch.
        for (let at = part.parentNode; at; at = at.parentNode) {
            path.push(at);
            gone.observe(at, AROUND);
        }
        return HOLDING;
    };
    // Pending: the context kept for a part taken away, read again for one still on the page, and
    // the landing asked.
    const pend = (around: Around) => {
        kept = part.isConnected ? read() : around;
        // An outer watch counts where it was live as the part went, so one let go by the same
        // removal still names its places, and one the page called off before names none.
        kept.outer = kept.outer.filter((outer) => outer.live());
        // A part still watched is still heard while it waits, so a new loss is seen.
        if (!signal.aborted) watch.observe(part, INSIDE);
        ask();
        return PENDING;
    };
    const drop = (next: number) => {
        had = null;
        kept = null;
        path = [];
        return next === STOPPED ? STOPPED : IDLE;
    };
    // The one place a watch changes state. It sets the observers, the context and the landing for
    // the state it goes to, so a callback only asks for a change.
    // Records not yet heard are read first, about the control they were made for, so no change of
    // state throws one away. A loss they show stands, unless focus came to another control.
    const to = (want: number, control: Element | null = had) => {
        const was = state;
        const queued = unheard();
        if (queued.length) check(queued);
        if (state !== was && state === PENDING && (want !== HOLDING || control === had)) return;
        had = control;
        watch.disconnect();
        gone.disconnect();
        // A watch taken down lands only what it handed on, and goes no further.
        const next = signal.aborted && want !== PENDING ? STOPPED : want;
        if (next !== PENDING) cancel();
        state =
            next === HOLDING && had
                ? hold(had)
                : next === PENDING && kept
                  ? pend(kept)
                  : drop(next);
    };

    // Reads a batch of changes. A removal of a node on the control's path, or a change to its
    // hidden, inert or disabled, that leaves focus off the control is a loss the watch saw. A path
    // whose root has left the page, as a widget's whose host went, sees nothing more.
    const check = (records: MutationRecord[]) => {
        if (!had || (state !== HOLDING && state !== PENDING)) return;
        // Focus left the control where it can no longer hold it or focus is elsewhere, read from
        // the page as it is, since Firefox and WebKit fire nothing as a control is removed, and a
        // control made hidden, inert or disabled still has focus until the next frame.
        const holds = holdsFocus(had);
        const left = !holds || !isFocused(had);
        // While Holding, a change inside the part also counts where the control can no longer hold
        // focus, as one a class hides as a row beside it goes. Once Pending, only a change on the
        // path is a new loss, so a part that keeps drawing rows never holds the landing off.
        const seen =
            !!path.at(-1)?.isConnected &&
            records.some(
                ({ type, target, removedNodes }) =>
                    (type === 'attributes' && path.includes(target)) ||
                    [...removedNodes].some((node) => path.includes(node)) ||
                    (!holds && state === HOLDING && around(part, target, true))
            );
        if (seen) to(left ? PENDING : HOLDING);
        else if (left && state === HOLDING) to(IDLE);
    };

    const watch = new MutationObserver(check);
    const gone = new MutationObserver(check);
    const unheard = () => [...watch.takeRecords(), ...gone.takeRecords()];

    // Looks at focus afresh, as the watch starts and as a watch inside it starts or stops.
    const wake = () => {
        if (state === PENDING || state === STOPPED) return;
        // A control that has focus inside the part, as autofocus or a script gives it, is kept as
        // one focused later is, where this part is the innermost watched one around it.
        const active = seenNow(doc, part);
        if (around(part, active, true)) to(HOLDING, active);
        else to(IDLE, null);
    };
    // Each watch from a node up to the part, or out past it, looks at focus again.
    const wakeFrom = (from: Node | null) => {
        for (let at = from; at && at !== part; at = up(at)) held.get(at)?.wake();
    };
    // Whether the watch was let go while its part was away, so it still names its places for a part
    // taken away with it, as a component and the one around it unmount together.
    let away = false;
    held.set(part, { places, wake, live: () => !signal.aborted || (away && !part.isConnected) });

    part.addEventListener(
        'focusin',
        (event) => {
            // The innermost watched part keeps the control, so an outer one lets it go.
            const control = event.composedPath()[0] as Element;
            if (!around(part, control, true)) {
                if (state === HOLDING) to(IDLE);
                return;
            }
            const queued = unheard();
            if (queued.length) check(queued);
            // Focus that moves on inside the part, with no change heard, keeps what was read around
            // the part and what hears it, so only the nodes up to the part are read again.
            if (state === HOLDING) {
                had = control;
                path = [...inside(control), ...path.slice(path.indexOf(part))];
            } else to(HOLDING, control);
        },
        { signal }
    );
    // Chromium fires focusout as a focused control is removed, before the removal's record is
    // queued, and every engine fires it as focus moves on, so a microtask later the records are
    // read first and focus is read as it is.
    part.addEventListener(
        'focusout',
        () => {
            queueMicrotask(() => {
                check(unheard());
            });
        },
        { signal }
    );

    let ends = 0;
    let standing: AbortController | undefined;
    const stand = (place: Element | null) => {
        standing?.abort();
        handed.to = place;
        handed.at = performance.now() + STAND_IN;
        const end = (standing = new AbortController());
        onPress(
            doc,
            () => {
                if (handed.to === place) handed.at = 0;
                end.abort();
            },
            end.signal
        );
        ends = window.setTimeout(() => end.abort(), STAND_IN);
    };

    wake();
    let holding = false;
    down.add(() => {
        away = !part.isConnected;
        holding = state === HOLDING;
        // Changes not yet heard were made in this task, as React unmounts the component that
        // holds the part, so they are read first.
        check(unheard());
        // A part whose removal was seen with focus in it still sends focus on, a request handed on
        // as one asked of moveFocus is, until the function the watch returns calls it off. A part
        // the page let go while it stayed on the page moves nothing.
        if (state === PENDING && !part.isConnected) {
            watch.disconnect();
            gone.disconnect();
        } else to(STOPPED);
        window.clearTimeout(ends);
        standing?.abort();
    });
    const stop = keep(watched, part, down, () => {
        down.stop();
        to(STOPPED);
    });
    // Run once this part has left the registry, so a watch around it can take the control back.
    down.add(() => {
        if (holding) wakeFrom(up(part));
    });
    // Each watch around a part that holds the control lets it go to this one, and each watch inside
    // this part that holds it reads again what is around it, this watch among it. Focus outside
    // the part wakes nothing.
    const active = seenNow(doc, part);
    if (state === HOLDING) wakeFrom(up(part));
    else if (around(part, active)) wakeFrom(active);
    return stop;
};
