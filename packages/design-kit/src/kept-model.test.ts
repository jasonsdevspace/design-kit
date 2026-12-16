// @vitest-environment jsdom
import fc from 'fast-check';
import { afterAll, afterEach, beforeAll, describe, it, vi } from 'vitest';

import { keepFocus } from './kept.js';

/*
 * Kept focus against a small model of where focus truly is, driven by random runs of focus changes
 * on one fixed page and checked after every step. jsdom stands in for the browser, with what it
 * leaves out added by the driver: focus refused to an element inside an inert one, focus dropped
 * from a control that stops holding it, as the browser does at its next frame, and the window going
 * away and coming back. The engines differ in two ways the kit reads, so each profile sets them as
 * flags: Chromium fires no focus events for a script's moves while the window is away, and Chromium
 * alone fires `focusout` as a focused control is removed and blurs a control as an attribute stops
 * it holding focus, where the others keep focus on it until the next frame. Each run is one command
 * list from its own seed, read from `KEPT_MODEL_SEED` and the run's index, and `KEPT_MODEL_RUNS`
 * sets how many runs each profile makes. A failure is shrunk and printed as the values of
 * `KEPT_MODEL_SEED`, `KEPT_MODEL_RUNS`, `KEPT_MODEL_PATH` and `KEPT_MODEL_REPLAY` that run it
 * again, with its commands and its error.
 */

/** The seed `test:run` holds, so the run that blocks is the same on every machine. */
const SEED = Number(process.env['KEPT_MODEL_SEED'] ?? 1349);

/** Runs for each engine profile, bounded so the file stays within a unit test's time. */
const RUNS = Number(process.env['KEPT_MODEL_RUNS'] ?? 300);

/** The path fast-check prints with a failure, which replays that one run and its shrinking. */
const PATH = process.env['KEPT_MODEL_PATH'];

/** The commands' own replay path, printed beside them, which `fc.commands` needs with the path. */
const REPLAY = process.env['KEPT_MODEL_REPLAY'];

/** How long a landing may take after the loss that asks it: two frames and a task, with room. */
const LANDS_WITHIN = 64;

/** How long the focus a landing put down stands in: the kit's own second, from the landing. */
const STAND_IN = 1000 + LANDS_WITHIN;

const PARTS = ['outer', 'middle', 'inner', 'shadow-part'] as const;
type Part = (typeof PARTS)[number];

const BUTTONS = [
    'outer-place',
    'outer-control',
    'middle-place',
    'middle-control',
    'inner-place',
    'inner-a',
    'inner-b',
    'open-control',
    'shadow-place',
    'shadow-control',
    'closed-control',
    'outside',
] as const;

/** What a script or a key may focus: every button and the main content. */
const FOCUSABLE = [...BUTTONS, 'home'] as const;

/** What a removal or an attribute may reach: every element but the main content. */
const ELEMENTS = [...BUTTONS, ...PARTS, 'open-host', 'closed-host'] as const;

type Name = (typeof FOCUSABLE)[number] | (typeof ELEMENTS)[number];

/** Each part's own place, the target its watch is given. */
const PLACE: Record<Part, Name> = {
    outer: 'outer-place',
    middle: 'middle-place',
    inner: 'inner-place',
    'shadow-part': 'shadow-place',
};

/**
 * The fixed page: nested outer, middle and inner parts in the main content, an open shadow host in
 * the middle part, a closed shadow host in the outer part whose root holds a watched part and a
 * control outside it, and a control outside every part.
 */
const PAGE = `
<main id="home" tabindex="-1">
    <div id="outer">
        <button id="outer-place">Outer place</button>
        <button id="outer-control">Outer control</button>
        <div id="middle">
            <button id="middle-place">Middle place</button>
            <button id="middle-control">Middle control</button>
            <div id="inner">
                <button id="inner-place">Inner place</button>
                <button id="inner-a">Inner A</button>
                <button id="inner-b">Inner B</button>
            </div>
            <div id="open-host"></div>
        </div>
        <div id="closed-host"></div>
    </div>
</main>
<button id="outside">Outside</button>`;

/** The element a parent or a shadow root's host gives, out through each root. */
const outward = (node: Node): Node | null =>
    node.parentNode ?? (node as Partial<ShadowRoot>).host ?? null;

/** Whether the outer node is the inner one or around it, through every shadow root. */
const around = (outer: Node, inner: Node): boolean => {
    for (let at: Node | null = inner; at; at = outward(at)) if (at === outer) return true;
    return false;
};

/** Whether the browser lets an element take focus: on the page, drawn, not inert, not disabled. */
const canHold = (element: Element): boolean => {
    if (!element.isConnected || element.matches(':disabled')) return false;
    for (let at: Node | null = element; at; at = outward(at))
        if (
            at.nodeType === 1 &&
            ((at as Element).hasAttribute('hidden') || (at as Element).hasAttribute('inert'))
        )
            return false;
    return true;
};

/**
 * Whether a kept node can no longer hold focus as the kit is written to see it: gone, hidden
 * through every host, made inert inside its own root, or disabled. An `inert` set outside the
 * node's root lets the control go without a move, as record 48 writes as a limit.
 */
const lostForKit = (node: Element): boolean => {
    if (!node.isConnected || node.matches(':disabled') || node.closest('[inert]')) return true;
    for (let at: Node | null = node; at; at = outward(at))
        if (at.nodeType === 1 && (at as Element).hasAttribute('hidden')) return true;
    return false;
};

type Profile = { readonly silentAway: boolean; readonly removalFocusout: boolean };

/** A loss the kit owes a move for, kept until the move or until a landing's time has passed. */
type Due = {
    readonly at: number;
    /** The running watches whose parts held the control, any of which may land. */
    readonly by: ReadonlySet<Part>;
    /**
     * Where a move must land where focus stays on the body: the places of the watches running
     * around each part that kept the control, and the main content for a part in the page's own
     * root. Absent where the kit is not held to land, as for a control focused unheard.
     */
    readonly owed?: { readonly parts: ReadonlySet<Part>; readonly main: boolean };
    /** Whether the driver has changed the page or focus since, so the owed move is not checked. */
    disturbed: boolean;
    /**
     * Whether the loss is one the kit cannot tell from a removal of a control with focus, so a move
     * for it may land only on the places of the parts in `by` or the main content.
     */
    readonly unheard?: true;
};

/** The page, the watches and what the model reads of them. */
type Real = {
    readonly profile: Profile;
    readonly element: (name: Name) => Element;
    readonly part: (name: Part) => Element;
    readonly closedRoot: ShadowRoot;
    readonly roots: readonly ShadowRoot[];
    /** Where each element first sat: its parent and the elements after it there. */
    readonly origins: ReadonlyMap<
        string,
        { readonly parent: Node; readonly after: readonly string[] }
    >;
    readonly stops: Map<Part, { readonly abort: AbortController; readonly stop: () => void }>;
    /** Where focus truly is, read from the page down into both shadow roots, else null. */
    readonly deep: () => Element | null;
    away: boolean;
    /** Whether the kit heard the focus move that put focus where it is. */
    heard: boolean;
    /** The node each running watch keeps, as the reference has the innermost part keep it. */
    keepers: Map<Part, Element>;
    /**
     * The control in the closed root the kit still keeps after focus moved on inside that root,
     * where no running watch's part sits to hear the move, as record 48 writes as a limit.
     */
    unheardIn: Element | null;
    /**
     * A control a script focused unheard while the window was away, which the kit keeps once a
     * change around it stops it holding focus in an engine that keeps focus there until the next
     * frame, with the running watches around it, as record 48 writes as a limit.
     */
    blurredUnheard: { readonly node: Element; readonly by: ReadonlySet<Part> } | null;
    dues: Due[];
    /** The kit's focus moves in the current run of time steps, with where each landed. */
    moves: Element[];
    /** Whether the steps since the last driver step only let time pass. */
    timeRun: boolean;
    /** Where focus was as the current run of time steps began. */
    timeFrom: Element | null;
    /** Where focus was at the last focus event the driver heard, so one move counts once. */
    seen: Element | null;
    /** When the kit's first move in the current run of time steps landed. */
    movedAt: number;
    /**
     * The place the kit's last move landed on, as a request asked from the page's body sees it, and
     * until when it stands in for a request asked before then, as record 48 has it. A key or
     * pointer press ends it.
     */
    standing: { readonly place: Element; readonly until: number } | null;
    /** What each step that picks its element as it runs took, in order, for a failure's message. */
    readonly trail: string[];
};

/** A listener the kit added and has not taken off, and what the driver handed the DOM for it. */
type Listening = {
    readonly target: EventTarget;
    readonly type: string;
    readonly listener: EventListenerOrEventListenerObject;
    readonly capture: boolean;
    readonly called: EventListenerOrEventListenerObject;
};

/** The listeners the kit adds that are still on, and the observers still connected. */
const listening = new Set<Listening>();
const connected = new Set<MutationObserver>();

type Add = (this: EventTarget, ...rest: Parameters<EventTarget['addEventListener']>) => void;
type Remove = (this: EventTarget, ...rest: Parameters<EventTarget['removeEventListener']>) => void;

/** A method read off an object as it is, so the driver calls the DOM's own after patching it. */
const methodOf = <Method>(object: object, key: string): Method =>
    Reflect.get(object, key) as Method;

const add = methodOf<Add>(EventTarget.prototype, 'addEventListener');
const remove = methodOf<Remove>(EventTarget.prototype, 'removeEventListener');
// The window's own pair, which jsdom gives the window itself rather than its prototype, and which
// the kit reaches through the document's view.
const view = document.defaultView!;
const viewAdd = methodOf<Add>(view, 'addEventListener');
const viewRemove = methodOf<Remove>(view, 'removeEventListener');
const focus = methodOf<(this: HTMLElement, options?: FocusOptions) => void>(
    HTMLElement.prototype,
    'focus'
);

/** Lets every microtask the kit queues run, the observer's and `focusout`'s among them. */
const settled = async () => {
    for (let turn = 0; turn < 20; turn += 1) await Promise.resolve();
};

/** Adds a listener the driver keeps, which the count of the kit's listeners leaves out. */
const listen = (target: EventTarget, ...rest: Parameters<Add>) =>
    (target === view ? viewAdd : add).call(target, ...rest);

/** Whether a listener is on already, as the DOM matches one by its type, callback and capture. */
const listed = (
    target: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions
): Listening | undefined => {
    const capture = typeof options === 'boolean' ? options : !!options?.capture;
    for (const one of listening)
        if (
            one.target === target &&
            one.type === type &&
            one.listener === listener &&
            one.capture === capture
        )
            return one;
    return undefined;
};

/** What the DOM is handed for a listener: one added once leaves the count as it runs. */
const calledFor = (
    target: EventTarget,
    listener: EventListenerOrEventListenerObject,
    once: boolean,
    leave: () => void
): EventListenerOrEventListenerObject =>
    once
        ? (event: Event) => {
              leave();
              if (typeof listener === 'function') listener.call(target, event);
              else listener.handleEvent(event);
          }
        : listener;

/**
 * An add that notes each listener until its signal aborts, it is removed or, added once, it runs,
 * and the remove that matches it.
 */
const counted = (to: Add, from: Remove, fixed?: EventTarget): [Add, Remove] => [
    function (this: EventTarget, type, listener, options) {
        const target = fixed ?? this;
        const signal = typeof options === 'object' ? options.signal : undefined;
        if (!listener || signal?.aborted || listed(target, type, listener, options)) return;
        const once = typeof options === 'object' && !!options.once;
        const leave = () => listening.delete(entry);
        const entry: Listening = {
            target,
            type,
            listener,
            capture: typeof options === 'boolean' ? options : !!options?.capture,
            called: calledFor(target, listener, once, leave),
        };
        listening.add(entry);
        // A signal may be Node's own, whose listeners this count never patched.
        const onAbort = methodOf<Add | undefined>(signal ?? {}, 'addEventListener');
        onAbort?.call(signal!, 'abort', leave, { once: true });
        to.call(target, type, entry.called, options);
    },
    function (this: EventTarget, type, listener, options) {
        const target = fixed ?? this;
        const one = listed(target, type, listener, options);
        if (one) listening.delete(one);
        from.call(target, type, one?.called ?? listener, options);
    },
];

beforeAll(() => {
    // The browser refuses focus to an element inside an inert one, which jsdom does not.
    HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
        if (canHold(this)) focus.call(this, options);
    };
    const [counting, uncounting] = counted(add, remove);
    Object.assign(EventTarget.prototype, {
        addEventListener: counting,
        removeEventListener: uncounting,
    });
    const [viewCounting, viewUncounting] = counted(viewAdd, viewRemove, view);
    Object.assign(view, { addEventListener: viewCounting, removeEventListener: viewUncounting });
    vi.stubGlobal(
        'MutationObserver',
        class extends MutationObserver {
            override observe(target: Node, options?: MutationObserverInit) {
                connected.add(this);
                super.observe(target, options);
            }
            override disconnect() {
                connected.delete(this);
                super.disconnect();
            }
        }
    );
});

afterAll(() => {
    Object.assign(HTMLElement.prototype, { focus });
    Object.assign(EventTarget.prototype, { addEventListener: add, removeEventListener: remove });
    Object.assign(view, { addEventListener: viewAdd, removeEventListener: viewRemove });
    vi.unstubAllGlobals();
});

afterEach(() => {
    vi.useRealTimers();
});

/** Builds the page, the driver's listeners and an empty model for one run. */
const pageFor = (profile: Profile): Real => {
    document.body.innerHTML = PAGE;
    const openRoot = document.getElementById('open-host')!.attachShadow({ mode: 'open' });
    openRoot.innerHTML = '<button id="open-control">Open control</button>';
    const closedRoot = document.getElementById('closed-host')!.attachShadow({ mode: 'closed' });
    closedRoot.innerHTML = `
        <div id="shadow-part">
            <button id="shadow-place">Shadow place</button>
            <button id="shadow-control">Shadow control</button>
        </div>
        <button id="closed-control">Closed control</button>`;
    const elements = new Map<string, Element>();
    for (const root of [document, openRoot, closedRoot])
        for (const element of root.querySelectorAll('[id]')) elements.set(element.id, element);
    const element = (name: Name) => elements.get(name)!;
    const origins = new Map<string, { parent: Node; after: string[] }>();
    for (const [id, one] of elements) {
        const after: string[] = [];
        for (let next = one.nextElementSibling; next; next = next.nextElementSibling)
            if (next.id) after.push(next.id);
        origins.set(id, { parent: one.parentNode!, after });
    }
    const real: Real = {
        profile,
        element,
        part: (name) => element(name),
        closedRoot,
        roots: [openRoot, closedRoot],
        origins,
        stops: new Map(),
        deep: () => {
            let at = document.activeElement;
            for (;;) {
                const root = at === element('closed-host') ? closedRoot : at?.shadowRoot;
                const inner = root?.activeElement;
                if (!inner) break;
                at = inner;
            }
            return at && at !== document.body ? at : null;
        },
        away: false,
        heard: true,
        keepers: new Map(),
        unheardIn: null,
        blurredUnheard: null,
        dues: [],
        trail: [],
        moves: [],
        timeRun: false,
        timeFrom: null,
        seen: null,
        movedAt: 0,
        standing: null,
    };
    // jsdom's document always has focus, so the driver answers from its own window.
    document.hasFocus = () => !real.away;
    return real;
};

/**
 * The driver's own listeners, kept apart from the kit's: one that notes each move focus makes while
 * time passes, and one that holds back every focus event of an element while the window is away, in
 * the Chromium profile. Both sit on each shadow root as well as the window, since jsdom delivers a
 * focus event inside a shadow root to listeners there that a stop at the window does not hold back,
 * and a move within the root reaches no listener outside it.
 */
const driverListeners = (real: Real): (() => void) => {
    const off = new AbortController();
    for (const target of [view, ...real.roots]) {
        listen(
            target,
            'focusin',
            () => {
                const now = real.deep();
                if (real.timeRun && now && now !== real.seen) {
                    if (!real.moves.length) real.movedAt = performance.now();
                    real.moves.push(now);
                }
                real.seen = now;
            },
            { capture: true, signal: off.signal }
        );
        for (const type of ['focus', 'blur', 'focusin', 'focusout'])
            listen(
                target,
                type,
                (event: Event) => {
                    if (real.away && real.profile.silentAway && event.target !== view)
                        event.stopImmediatePropagation();
                },
                { capture: true, signal: off.signal }
            );
    }
    return () => off.abort();
};

const running = (real: Real, part: Part) => real.stops.has(part);

/** The node a watch hears for a control: the control, or the host of a closed root around it. */
const seenBy = (real: Real, control: Element, part: Part): Element =>
    control.getRootNode() === real.closedRoot && real.part(part).getRootNode() !== real.closedRoot
        ? real.element('closed-host')
        : control;

/** The innermost running watched part around a node, through every shadow root. */
const innermost = (real: Real, node: Node): Part | undefined => {
    for (let at = outward(node); at; at = outward(at)) {
        const part = PARTS.find((name) => real.part(name) === at);
        if (part && running(real, part)) return part;
    }
    return undefined;
};

/** Which running watches keep the control, and the node each keeps, as the reference sets it. */
const keepersOf = (real: Real, control: Element | null): Map<Part, Element> => {
    const keepers = new Map<Part, Element>();
    if (!control) return keepers;
    for (const part of PARTS) {
        if (!running(real, part)) continue;
        const node = seenBy(real, control, part);
        if (around(real.part(part), node) && innermost(real, node) === part)
            keepers.set(part, node);
    }
    return keepers;
};

/** The running watches whose parts hold a node, through every shadow root. */
const holding = (real: Real, node: Node): Set<Part> =>
    new Set(PARTS.filter((part) => running(real, part) && around(real.part(part), node)));

/** The run in progress, one at a time, so a failure names what its steps took. */
let current: Real | undefined;

/**
 * Throws where the model and the page disagree, so the run shrinks to the steps that show it, with
 * what each step that picks its element as it runs took.
 */
const expect = (held: boolean, what: string) => {
    if (held) return;
    const trail = current?.trail.length ? ` (took ${current.trail.join(', ')})` : '';
    throw new Error(`${what}${trail}`);
};

/**
 * Where the control the kit kept after an unheard move inside the closed root was taken away, the
 * kit reads focus again and keeps where it truly is, as it does for any loss of a control that had
 * lost focus before the change.
 */
const leftInRoot = (real: Real) => {
    if (real.unheardIn && !real.unheardIn.isConnected) {
        real.unheardIn = null;
        real.keepers = keepersOf(real, real.deep());
    }
};

/**
 * Pushes an unheard loss: where nothing is focused after the change, a move the kit may make for
 * it. Where a script's focus elsewhere went unheard, the kit sees the control had lost focus before
 * the change, so nothing moves.
 */
const unheardLoss = (real: Real, lost: readonly (readonly [Part, Element, Set<Part>])[]) => {
    if (!lost.length || real.deep()) return;
    const by = new Set(lost.flatMap(([, , holders]) => [...holders]));
    real.dues.push({ at: performance.now(), by, disturbed: false, unheard: true });
};

/**
 * Keeps the control a script focused unheard while the window is away, where an attribute on the
 * line of the control the kit keeps stops it holding focus, in an engine that keeps focus there
 * until the next frame, since the kit reads focus as it looks and the browser then blurs it unheard.
 */
const keepBlurred = (real: Real, control: Element | null, on?: Element) => {
    const { profile, keepers } = real;
    const unheard = profile.silentAway && real.away && !real.heard && !profile.removalFocusout;
    if (!on || !unheard || !control || control !== real.deep() || canHold(control)) return;
    if ([...keepers.values()].some((node) => around(on, node)))
        real.blurredUnheard = { node: control, by: holding(real, control) };
};

/**
 * Lets a change land for the control the kit kept after the browser moved focus off it unheard,
 * once the change leaves the body focused while the window is away, as record 48 writes as a limit.
 */
const keptBlurred = (real: Real) => {
    const kept = real.blurredUnheard;
    if (!kept || real.heard || real.deep() || !lostForKit(kept.node)) return;
    real.dues.push({ at: performance.now(), by: kept.by, disturbed: false, unheard: true });
    real.blurredUnheard = null;
};

/** Reads focus after a step the driver took, so the model follows where it truly is. */
const followFocus = (real: Real, before: Element | null) => {
    const now = real.deep();
    if (now === before) return;
    // A move inside the closed root reaches no listener outside it, so where no running watch's
    // part sits in the root, the kit keeps the control focus left, as record 48 writes as a limit.
    const within = [before, now].every((one) => one?.getRootNode() === real.closedRoot);
    if (within && !running(real, 'shadow-part')) {
        real.unheardIn ??= before;
        return;
    }
    real.unheardIn = null;
    real.heard = !(real.away && real.profile.silentAway);
    if (real.heard) real.keepers = keepersOf(real, now);
    if (now) for (const due of real.dues) due.disturbed = true;
};

/**
 * The browser's focus fixup at its next frame: a control that can no longer hold focus loses it to
 * the body, with `blur` and `focusout`, after the observer has heard the change.
 */
const fixup = async (real: Real) => {
    const now = real.deep();
    if (now && !canHold(now)) (now as HTMLElement).blur();
    await settled();
};

/** A keeper's node, the running watches around its part and whether its part is in the page. */
type Chain = { readonly node: Element; readonly parts: ReadonlySet<Part>; readonly main: boolean };

/** Each keeper's chain, read while its part is on the page, before a change. */
const chainsOf = (real: Real): Chain[] =>
    real.heard
        ? [...real.keepers].map(([part, node]) => ({
              node,
              parts: holding(real, real.part(part)),
              main: real.part(part).getRootNode() === document,
          }))
        : [];

/** Where a move is owed after a change: the chains of the keepers that see their node lost. */
const owedFrom = (chains: readonly Chain[]): Due['owed'] => {
    const parts = new Set<Part>();
    let main = false;
    for (const chain of chains)
        if (lostForKit(chain.node)) {
            for (const part of chain.parts) parts.add(part);
            main ||= chain.main;
        }
    return parts.size || main ? { parts, main } : undefined;
};

/**
 * Runs a change to the page and records the loss it brings: a due wherever the control that truly
 * had focus can no longer hold it inside a running watch, owing a move wherever a watch that keeps
 * it, by the reference, sees it lost.
 */
const change = async (real: Real, act: () => void, on?: Element) => {
    const control = real.deep();
    const by = control ? holding(real, control) : new Set<Part>();
    const chains = chainsOf(real);
    // While the window is away in an engine that hears nothing then, the kit keeps the control it
    // last heard focused. A removal of it then, or one of the three attributes set on it, with
    // nothing focused after, is one the kit cannot tell from the same change to a focused control,
    // whatever a script did before it unheard, as record 48 writes it. With focus a script put on
    // another element, the kit sees the control had lost focus first, and nothing moves.
    const unheard =
        real.profile.silentAway && real.away && !real.heard
            ? [...real.keepers].map(
                  ([part, node]) => [part, node, holding(real, real.part(part))] as const
              )
            : [];
    for (const due of real.dues) due.disturbed = true;
    act();
    await settled();
    keepBlurred(real, control, on);
    leftInRoot(real);
    if (control && by.size && !canHold(control)) {
        const owed = owedFrom(chains);
        real.dues.push({ at: performance.now(), by, ...(owed ? { owed } : {}), disturbed: false });
    }
    keptBlurred(real);
    unheardLoss(
        real,
        unheard.filter(([, node, holders]) => lostForKit(node) && holders.size)
    );
    await fixup(real);
    followFocus(real, control);
};

/** Ends a run of time steps where a driver step comes next. */
const driverStep = (real: Real) => {
    real.timeRun = false;
    real.moves = [];
};

/** Checks that no timer, frame, listener or connected observer of the kit is left. */
const nothingLeft = (real: Real, when: string) => {
    if (real.stops.size) return;
    expect(vi.getTimerCount() === 0, `${when}: ${vi.getTimerCount()} timers or frames are left`);
    expect(
        listening.size === 0,
        `${when}: ${[...listening].map(({ type }) => type).join(', ')} listeners are left`
    );
    expect(connected.size === 0, `${when}: ${connected.size} observers are left connected`);
};

/**
 * An element as a request asked from the page's body sees it: a control inside the closed root as
 * its host, since the page cannot see into the root.
 */
const fromBody = (real: Real, element: Element): Element =>
    element.getRootNode() === real.closedRoot ? real.element('closed-host') : element;

/**
 * Whether focus the kit moved off was still its stand-in for the loss that asked the move: on the
 * place its last move landed on, as the page's body sees it, with the loss before the stand-in
 * ended and no press since. A script that focuses the place again counts for the kit's, as
 * record 48 has focus stand in until the visitor's next key or pointer press, or for a second.
 */
const standsIn = (real: Real, from: Element): boolean => {
    const { standing } = real;
    return (
        !!standing &&
        fromBody(real, from) === standing.place &&
        real.dues.some(({ at }) => at <= standing.until)
    );
};

/** Checks the move the kit made while time passed, and what the model reads from it. */
const checkMove = (real: Real, to: Element) => {
    expect(real.moves.length === 1, `focus moved ${real.moves.length} times for one change`);
    expect(
        real.timeFrom === null || standsIn(real, real.timeFrom),
        `focus moved off ${real.timeFrom?.id} though the driver did not move it`
    );
    for (const part of PARTS)
        if (!running(real, part))
            expect(to !== real.element(PLACE[part]), `focus landed on stopped ${part}'s place`);
    expect(
        to.id === 'home' || PARTS.some((part) => running(real, part) && to.id === PLACE[part]),
        `focus landed on ${to.id}, no running watch's place or home`
    );
    expect(
        real.dues.some(
            ({ by, unheard }) =>
                [...by].some((part) => running(real, part)) &&
                (!unheard || to.id === 'home' || [...by].some((part) => to.id === PLACE[part]))
        ),
        `focus moved to ${to.id} with no loss of a control that had focus`
    );
    real.dues = [];
    real.blurredUnheard = null;
    real.standing = { place: fromBody(real, to), until: real.movedAt + 1000 };
    real.heard = !(real.away && real.profile.silentAway);
    real.unheardIn = null;
    if (real.heard) real.keepers = keepersOf(real, to);
};

/**
 * Checks each loss whose landing's time has passed with no move: where nothing has moved focus off
 * the body since and a place it owes can take focus, the move should have landed there.
 */
const checkOwed = (real: Real) => {
    const now = performance.now();
    for (const { at, owed, disturbed } of real.dues) {
        if (now - at < LANDS_WITHIN || !owed || disturbed || real.deep()) continue;
        const places = [...owed.parts]
            .filter((part) => running(real, part))
            .map((part) => real.element(PLACE[part]));
        if (owed.main) places.push(real.element('home'));
        const open = places.find((place) => canHold(place));
        expect(!open, `a lost control's move did not land, though ${open?.id} takes focus`);
    }
    real.dues = real.dues.filter(({ at }) => now - at < LANDS_WITHIN);
};

/** Lets the time given pass, then checks every move the kit made in it. */
const pass = async (real: Real, ms: number) => {
    if (!real.timeRun) {
        real.timeRun = true;
        real.moves = [];
        real.timeFrom = real.deep();
        real.seen = real.timeFrom;
    }
    const seen = real.moves.length;
    await vi.advanceTimersByTimeAsync(ms);
    await settled();
    const to = real.moves[seen];
    if (to) checkMove(real, to);
    checkOwed(real);
};

type Model = Record<string, never>;
type Step = fc.AsyncCommand<Model, Real>;

class Command implements Step {
    constructor(
        public readonly label: string,
        private readonly act: (real: Real) => Promise<void>,
        private readonly can: (real: Real) => boolean = () => true
    ) {}
    check() {
        return true;
    }
    async run(_model: Model, real: Real) {
        if (!this.can(real)) return;
        await this.act(real);
    }
    toString() {
        return this.label;
    }
}

const focusOn = (name: (typeof FOCUSABLE)[number], by: 'key' | 'script') =>
    new Command(`focus ${name} by ${by}`, async (real) => {
        if (by === 'key' && real.away) return;
        driverStep(real);
        const before = real.deep();
        // A visitor's move comes with a key press, which ends a stand-in, and a script's with none.
        if (by === 'key') real.standing = null;
        if (by === 'key')
            (before ?? document.body).dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, composed: true })
            );
        (real.element(name) as HTMLElement).focus();
        await settled();
        followFocus(real, before);
    });

const scriptBlur = new Command('blur by script', async (real) => {
    driverStep(real);
    const before = real.deep();
    (before as HTMLElement | null)?.blur();
    await settled();
    followFocus(real, before);
});

const clickBlank = new Command(
    'click a blank area',
    async (real) => {
        driverStep(real);
        const before = real.deep();
        real.standing = null;
        document.body.dispatchEvent(
            new PointerEvent('pointerdown', { bubbles: true, composed: true })
        );
        (before as HTMLElement | null)?.blur();
        await settled();
        followFocus(real, before);
    },
    (real) => !real.away
);

const windowAway = new Command(
    'window goes away',
    async (real) => {
        driverStep(real);
        const now = real.deep();
        now?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
        now?.dispatchEvent(new FocusEvent('blur', { composed: true }));
        view.dispatchEvent(new FocusEvent('blur'));
        real.away = true;
        await settled();
    },
    (real) => !real.away
);

const windowBack = new Command(
    'window comes back',
    async (real) => {
        driverStep(real);
        real.away = false;
        view.dispatchEvent(new FocusEvent('focus'));
        const now = real.deep();
        now?.dispatchEvent(new FocusEvent('focus', { composed: true }));
        now?.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
        await settled();
        real.blurredUnheard = null;
        if (!real.heard) {
            real.heard = true;
            real.keepers = keepersOf(real, now);
        }
    },
    (real) => real.away
);

/** Removes an element, with the `focusout` Chromium fires where focus was inside it. */
const removeElement = (real: Real, element: Element) =>
    change(real, () => {
        const control = real.deep();
        if (real.profile.removalFocusout && control && around(element, control))
            control.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
        element.remove();
    });

type Attribute = 'hidden' | 'inert' | 'disabled';

/**
 * Puts a removed element back where the page first had it, before the first of its first siblings
 * still in that parent, so a run that removed a part can watch it again.
 */
const putBack = (name: (typeof ELEMENTS)[number]) =>
    new Command(
        `put ${name} back`,
        async (real) => {
            driverStep(real);
            const element = real.element(name);
            const { parent, after } = real.origins.get(name)!;
            const next = after
                .map((id) => real.element(id as Name))
                .find((one) => one.parentNode === parent);
            await change(real, () => parent.insertBefore(element, next ?? null));
        },
        (real) => real.element(name).parentNode !== real.origins.get(name)!.parent
    );

const removeOne = (name: (typeof ELEMENTS)[number]) =>
    new Command(
        `remove ${name}`,
        async (real) => {
            driverStep(real);
            await removeElement(real, real.element(name));
        },
        (real) => real.element(name).isConnected
    );

/**
 * Sets or clears an attribute, and where the profile is Chromium's, drops focus from a control that
 * can no longer hold it in the same task, as Chromium blurs it as the attribute is set.
 */
const setAttribute = (real: Real, element: Element, attr: Attribute, on: boolean) => {
    element.toggleAttribute(attr, on);
    const now = real.deep();
    if (real.profile.removalFocusout && now && !canHold(now)) (now as HTMLElement).blur();
};

const attribute = (name: (typeof ELEMENTS)[number], attr: Attribute, on: boolean) =>
    new Command(
        `${on ? 'set' : 'clear'} ${attr} on ${name}`,
        async (real) => {
            driverStep(real);
            await change(
                real,
                () => {
                    setAttribute(real, real.element(name), attr, on);
                },
                real.element(name)
            );
        },
        (real) => real.element(name).hasAttribute(attr) !== on
    );

/**
 * Takes away the focused control, or the element the given number of steps out from it, short of
 * the main content, so a run often loses a control that has focus. A control is disabled itself,
 * since `disabled` on an element around it does nothing. Its label stays the same in every run, so
 * a shrunk run never names an element an earlier run took, and what it took goes on the trail.
 */
const loseFocused = (how: 'remove' | Attribute, out: number) => {
    const verb = how === 'remove' ? 'remove' : `set ${how} on`;
    return new Command(`${verb} the focused control or ${out} out`, async (real) => {
        driverStep(real);
        let element = real.deep();
        for (let step = how === 'disabled' ? 0 : out; element && step > 0; step -= 1) {
            let next = outward(element);
            while (next && next.nodeType !== 1) next = outward(next);
            // Every element of the fixed page has an id, so one without is the body or above.
            if (!next || !(next as Element).id || (next as Element).id === 'home') break;
            element = next as Element;
        }
        if (!element || element.id === 'home') return;
        real.trail.push(`${verb} ${element.id}`);
        if (how === 'remove') await removeElement(real, element);
        else
            await change(
                real,
                () => {
                    setAttribute(real, element, how, true);
                },
                element
            );
    });
};

/** Watches a part with its own place as the target, as a page attaches it. */
const watch = (real: Real, part: Part) => {
    const abort = new AbortController();
    const stop = keepFocus(real.part(part), PLACE[part], { signal: abort.signal });
    real.stops.set(part, { abort, stop });
};

const attach = (part: Part) =>
    new Command(
        `watch ${part}`,
        async (real) => {
            driverStep(real);
            watch(real, part);
            await settled();
            // An attach reads where focus is, heard or not, as the window's return would, through
            // the closed root the kit holds.
            const now = real.deep();
            real.unheardIn = null;
            real.keepers = keepersOf(real, now);
        },
        (real) => !running(real, part)
    );

const stopWatch = (part: Part, how: 'abort' | 'function') =>
    new Command(
        `stop ${part} by ${how === 'abort' ? 'its signal' : 'its function'}`,
        async (real) => {
            driverStep(real);
            const { abort, stop } = real.stops.get(part)!;
            real.stops.delete(part);
            if (how === 'abort') abort.abort();
            else stop();
            const kept = real.keepers.get(part);
            for (const due of real.dues) due.disturbed = true;
            await settled();
            // A microtask after the stop, a watch that kept the control reads it again, and the
            // watch around it keeps the control where it still has focus, as record 52 writes.
            const now = real.deep();
            if (!kept) real.keepers.delete(part);
            else
                real.keepers =
                    now && !real.unheardIn && (real.heard || seenBy(real, now, part) === kept)
                        ? keepersOf(real, now)
                        : new Map<Part, Element>();
            const element = real.part(part);
            expect(
                ![...listening].some(({ target }) => target === element),
                `stopped ${part} left a listener on its part`
            );
            nothingLeft(real, `after stopping ${part}`);
        },
        (real) => running(real, part)
    );

const frame = new Command('run a frame', (real) => pass(real, 16));
const settle = new Command('settle', (real) => pass(real, 100));
const waitStandIn = new Command('wait out the stand-in', async (real) => {
    await pass(real, STAND_IN);
    nothingLeft(real, 'after the stand-in');
});

/**
 * Every command, weighted so a run often focuses a control inside a part and then takes it away,
 * and lets time pass between, while the rarer steps still come up in most runs.
 */
const commands = [
    fc.oneof(
        {
            weight: 6,
            arbitrary: fc
                .tuple(
                    fc.constantFrom(...FOCUSABLE),
                    fc.constantFrom<'key' | 'script'>('key', 'script')
                )
                .map(([name, by]) => focusOn(name, by)),
        },
        {
            weight: 5,
            arbitrary: fc
                .tuple(
                    fc.constantFrom<'remove' | Attribute>('remove', 'hidden', 'inert', 'disabled'),
                    fc.nat(3)
                )
                .map(([how, out]) => loseFocused(how, out)),
        },
        { weight: 4, arbitrary: fc.constant(settle) },
        { weight: 2, arbitrary: fc.constant(frame) },
        { weight: 1, arbitrary: fc.constant(waitStandIn) },
        { weight: 1, arbitrary: fc.constant(scriptBlur) },
        { weight: 1, arbitrary: fc.constant(clickBlank) },
        { weight: 1, arbitrary: fc.constant(windowAway) },
        { weight: 2, arbitrary: fc.constant(windowBack) },
        { weight: 1, arbitrary: fc.constantFrom(...ELEMENTS).map(removeOne) },
        { weight: 3, arbitrary: fc.constantFrom(...ELEMENTS).map(putBack) },
        {
            weight: 1,
            arbitrary: fc
                .tuple(
                    fc.constantFrom(...ELEMENTS),
                    fc.constantFrom<Attribute>('hidden', 'inert'),
                    fc.boolean()
                )
                .map(([name, attr, on]) => attribute(name, attr, on)),
        },
        {
            weight: 1,
            arbitrary: fc
                .tuple(fc.constantFrom(...BUTTONS), fc.boolean())
                .map(([name, on]) => attribute(name, 'disabled', on)),
        },
        { weight: 2, arbitrary: fc.constantFrom(...PARTS).map(attach) },
        {
            weight: 1,
            arbitrary: fc
                .tuple(
                    fc.constantFrom(...PARTS),
                    fc.constantFrom<'abort' | 'function'>('abort', 'function')
                )
                .map(([part, how]) => stopWatch(part, how)),
        }
    ),
];

const PROFILES: readonly (Profile & { readonly name: string })[] = [
    { name: 'Chromium', silentAway: true, removalFocusout: true },
    { name: 'Firefox and WebKit', silentAway: false, removalFocusout: false },
    {
        name: 'silent while away, no focusout on a removal',
        silentAway: true,
        removalFocusout: false,
    },
    { name: 'heard while away, focusout on a removal', silentAway: false, removalFocusout: true },
];

/**
 * The end of the last run's cleanup. A profile that times out leaves its loop running until it
 * sees its signal, so each run waits for the one before it to clean up, and no two share the page.
 */
let previous: Promise<void> = Promise.resolve();

/** Runs the steps given on a fresh page under the profile given, with every part watched. */
const runSteps = async (profile: Profile, steps: Iterable<Step>) => {
    const before = previous;
    let done = () => {};
    previous = new Promise((resolve) => {
        done = resolve;
    });
    await before;
    try {
        await runAlone(profile, steps);
    } finally {
        done();
    }
};

/** One run on its own page, which it cleans up however it ends. */
const runAlone = async (profile: Profile, steps: Iterable<Step>) => {
    // Only what the kit asks of the clock, since jsdom's focus sets immediates of its own that a
    // count of the kit's timers would take for a leak.
    vi.useFakeTimers({
        toFake: [
            'setTimeout',
            'clearTimeout',
            'requestAnimationFrame',
            'cancelAnimationFrame',
            'performance',
            'Date',
        ],
    });
    const real = pageFor(profile);
    current = real;
    const off = driverListeners(real);
    // Every part starts watched, so a run spends its steps on focus and the page.
    for (const part of PARTS) watch(real, part);
    await settled();
    try {
        await fc.asyncModelRun(() => ({ model: {}, real }), steps);
        for (const { stop } of real.stops.values()) stop();
        real.stops.clear();
        await settled();
        nothingLeft(real, 'after every watch stopped');
    } finally {
        for (const { stop } of real.stops.values()) stop();
        real.stops.clear();
        await settled();
        vi.clearAllTimers();
        vi.useRealTimers();
        off();
        listening.clear();
        connected.clear();
        document.body.innerHTML = '';
        Reflect.deleteProperty(document, 'hasFocus');
        current = undefined;
    }
};

/** The words of an error and of every error it was caused by. */
const wordsOf = (error: unknown): string =>
    error instanceof Error ? `${error.message} ${wordsOf(error.cause)}` : '';

const CHROMIUM = PROFILES[0]!;
const FIREFOX_AND_WEBKIT = PROFILES[1]!;

/** The seed of one run, from the run's index, which is the seed given for the first run. */
const seedOf = (index: number) => (SEED + Math.imul(index, 0x9e3779b1)) | 0;

/** How long the shrinking of one failure may take before it stops and prints its best so far. */
const SHRINK_LIMIT = 10_000;

/** How many failures are shrunk, each within the limit, the rest as found. */
const SHRUNK_AT_MOST = 3;

/**
 * How long a profile's runs may take, so a slow run times out red: twenty milliseconds a run, five
 * times what a run costs on CI's runner, the shrinking it may ask, and ten seconds to spare.
 */
const RUNS_TIMEOUT = 10_000 + RUNS * 20 + SHRUNK_AT_MOST * SHRINK_LIMIT;

/**
 * Runs one generated command list under the profile, from the seed given, with the path and
 * replay path given where a failure is replayed. A failure is shrunk only where asked, and then
 * only for the time the limit allows.
 */
const runOnce = (profile: Profile, seed: number, shrink: boolean) =>
    fc.check(
        fc.asyncProperty(
            fc.commands(commands, {
                maxCommands: 40,
                size: 'max',
                ...(REPLAY ? { replayPath: REPLAY } : {}),
            }),
            (steps) => runSteps(profile, steps)
        ),
        {
            seed,
            numRuns: 1,
            ...(shrink
                ? { interruptAfterTimeLimit: SHRINK_LIMIT, markInterruptAsFailure: true }
                : { endOnFailure: true }),
            ...(PATH ? { path: PATH } : {}),
        }
    );

/** What one check of a command list gives. */
type Run = Awaited<ReturnType<typeof runOnce>>;

/** A failed run as the environment variables that replay it, with its commands and its error. */
const replayLine = (seed: number, run: Run, label: string): string => {
    const commands = fc.stringify(run.counterexample?.[0]);
    const replay = /replayPath="([^"]*)"/.exec(commands)?.[1] ?? '';
    return [
        `${label}: KEPT_MODEL_SEED=${seed} KEPT_MODEL_RUNS=1 KEPT_MODEL_PATH="${run.counterexamplePath ?? ''}" KEPT_MODEL_REPLAY="${replay}"`,
        `  ${commands}`,
        `  ${wordsOf(run.errorInstance)}`,
    ].join('\n');
};

/**
 * A failure, printed as found the moment it fails, so a timeout never loses it, then shrunk within
 * the limit where few have been, and printed again as it shrank.
 */
const report = async (
    profile: (typeof PROFILES)[number],
    seed: number,
    found: Run,
    shrink: boolean
): Promise<string> => {
    const lines = [replayLine(seed, found, 'Found')];
    console.log(`A failure under the ${profile.name} profile:\n${lines[0]}`);
    if (!shrink) return lines[0]!;
    const shrunk = await runOnce(profile, seed, true);
    const line = replayLine(
        seed,
        shrunk,
        shrunk.interrupted ? 'Shrunk until the time limit' : 'Shrunk'
    );
    console.log(line);
    lines.push(line);
    return lines.join('\n');
};

describe('kept focus against a model of random focus changes', () => {
    // Each run is checked on its own, so a run that fails never keeps the runs after it from
    // finding another.
    it.for(PROFILES)(
        'holds every invariant under the $name profile',
        { timeout: RUNS_TIMEOUT },
        async (profile, { signal }) => {
            const failures: string[] = [];
            let index = 0;
            // A profile that times out stops at its next run, so it never runs beside the next.
            for (; index < RUNS && !signal.aborted; index += 1) {
                const seed = seedOf(index);
                const run = await runOnce(profile, seed, false);
                if (run.failed)
                    failures.push(
                        await report(profile, seed, run, failures.length < SHRUNK_AT_MOST)
                    );
            }
            console.log(`${profile.name}: ${index} of ${RUNS} runs finished`);
            expect(!failures.length, `Runs that failed:\n${failures.join('\n')}`);
        }
    );
});

// A script that focuses the place a landing stands in on, before a visitor's press, leaves it the
// kit's for a request asked by then, as record 48 has it, so these pass on main.
describe('kept focus on a stand-in a script focused again', () => {
    it('moves focus on from the place it stands in on, which a script focused again', () =>
        runSteps(FIREFOX_AND_WEBKIT, [
            focusOn('shadow-control', 'key'),
            removeOne('shadow-part'),
            settle,
            focusOn('middle-control', 'script'),
            removeOne('middle-control'),
            focusOn('outer-place', 'script'),
            settle,
        ]));

    it("moves focus on from a control in the closed root a script focused, which the page's body sees as the root's host it stands in on", () =>
        runSteps(FIREFOX_AND_WEBKIT, [
            focusOn('shadow-control', 'key'),
            removeOne('shadow-control'),
            settle,
            attribute('shadow-place', 'disabled', true),
            focusOn('closed-control', 'script'),
            settle,
        ]));
});

/** The profiles where the window's absence changes nothing the kit hears. */
const HEARD = [FIREFOX_AND_WEBKIT, PROFILES[3]!];

// The counterexamples the model found, each replayed as it shrank, under every profile its case
// does not rest on the window for.
describe('kept focus on the cases the model found', () => {
    it.each(HEARD)(
        "lands on the page's main content once the outer part goes with a watched part in a closed root inside it, under the $name profile",
        (profile) =>
            runSteps(profile, [focusOn('shadow-control', 'key'), removeOne('outer'), settle])
    );

    it.each(HEARD)(
        'moves nothing once the outer part goes after a control in its closed root was removed, under the $name profile',
        (profile) =>
            runSteps(profile, [
                focusOn('closed-control', 'key'),
                removeOne('closed-control'),
                settle,
                removeOne('outer'),
                settle,
            ])
    );

    it.each(HEARD)(
        "lands on the outer part's place once the closed root's host is made inert, after the part in the root was watched again with focus beside it, under the $name profile",
        (profile) =>
            runSteps(profile, [
                focusOn('closed-control', 'script'),
                stopWatch('shadow-part', 'abort'),
                attach('shadow-part'),
                attribute('closed-host', 'inert', true),
                settle,
            ])
    );

    it.each(HEARD)(
        "leaves focus a visitor's key put on the place the stand-in held, once the watch that landed there was stopped, under the $name profile",
        (profile) =>
            runSteps(profile, [
                focusOn('outer-place', 'key'),
                removeOne('outer-place'),
                settle,
                stopWatch('outer', 'abort'),
                focusOn('middle-control', 'key'),
                removeOne('middle-control'),
                focusOn('home', 'key'),
                settle,
            ])
    );

    it('moves nothing for a control a script blurred while the window was away, once the window is back, a blank area clicked and the control removed', () =>
        runSteps(CHROMIUM, [
            focusOn('outer-control', 'key'),
            windowAway,
            scriptBlur,
            windowBack,
            clickBlank,
            removeOne('outer-control'),
            settle,
        ]));

    it('moves nothing for a control a part was watched around while the window was away, once a script blurred it, the window is back, a blank area clicked and the control removed', () =>
        runSteps(CHROMIUM, [
            stopWatch('outer', 'abort'),
            focusOn('outer-control', 'key'),
            windowAway,
            attach('outer'),
            scriptBlur,
            windowBack,
            clickBlank,
            removeOne('outer-control'),
            settle,
        ]));
});

/** A step that checks where focus truly is: on one of the elements named, or nowhere for none. */
const focusedOn = (...names: Name[]) =>
    new Command(`check focus on ${names.join(' or ') || 'the body'}`, (real) => {
        const now = real.deep();
        expect(
            names.length ? names.some((name) => now === real.element(name)) : !now,
            `focus is on ${now?.id ?? 'the body'}`
        );
        return Promise.resolve();
    });

/** A step that checks how many observers of the kit are connected. */
const observersConnected = (count: number) =>
    new Command(`check ${count} observers connected`, () => {
        expect(
            connected.size === count,
            `${connected.size} observers are connected, ${count} expected`
        );
        return Promise.resolve();
    });

describe('kept focus with a watched part in a closed root inside another', () => {
    for (const first of ['outer', 'shadow-part'] as const) {
        const second = first === 'outer' ? 'shadow-part' : 'outer';
        it(`connects one observer for the control kept, the ${first === 'outer' ? 'outer' : 'inner'} part watched first, and lands once the outer part goes`, () =>
            runSteps(FIREFOX_AND_WEBKIT, [
                stopWatch('outer', 'abort'),
                stopWatch('shadow-part', 'abort'),
                attach(first),
                attach(second),
                focusOn('shadow-control', 'key'),
                observersConnected(1),
                removeOne('outer'),
                settle,
            ]));
    }
});

// Record 48 writes one limit of a closed root: a move inside the root reaches no watch where no
// watched part sits in it. These hold it, and beside it the cases next to it that still land, a
// watch attached outside the root with focus inside it among them.
describe('kept focus with focus inside a closed root', () => {
    it.each([CHROMIUM, FIREFOX_AND_WEBKIT])(
        'lands on the place of the part in the root once its control goes, after a watch outside the root was attached with focus in it, under the $name profile',
        (profile) =>
            runSteps(profile, [
                stopWatch('inner', 'abort'),
                focusOn('shadow-control', 'key'),
                attach('inner'),
                removeOne('shadow-control'),
                settle,
                focusedOn('shadow-place'),
            ])
    );

    it.each([CHROMIUM, FIREFOX_AND_WEBKIT])(
        'lands on the place of the part in the root once its control goes, after the watch around the root was attached with focus in it, under the $name profile',
        (profile) =>
            runSteps(profile, [
                stopWatch('outer', 'abort'),
                focusOn('shadow-control', 'key'),
                attach('outer'),
                removeOne('shadow-control'),
                settle,
                focusedOn('shadow-place'),
            ])
    );

    it.each([CHROMIUM, FIREFOX_AND_WEBKIT])(
        'lands on the place of the part in the root once its control goes, after the watch around the root was attached with focus in it and stopped, under the $name profile',
        (profile) =>
            runSteps(profile, [
                focusOn('shadow-control', 'key'),
                stopWatch('outer', 'abort'),
                attach('outer'),
                stopWatch('outer', 'abort'),
                removeOne('shadow-control'),
                settle,
                focusedOn('shadow-place'),
            ])
    );

    it.each([CHROMIUM, FIREFOX_AND_WEBKIT])(
        "lands on the place of the part in the root once its control goes, after that part's own watch was attached with focus on it, under the $name profile",
        (profile) =>
            runSteps(profile, [
                stopWatch('shadow-part', 'abort'),
                focusOn('shadow-control', 'key'),
                attach('shadow-part'),
                removeOne('shadow-control'),
                settle,
                focusedOn('shadow-place'),
            ])
    );

    it.each([CHROMIUM, FIREFOX_AND_WEBKIT])(
        "lands on the outer part's place once the root's host goes, after focus moved inside the root with its part's watch stopped and the control it left was taken away, under the $name profile",
        (profile) =>
            runSteps(profile, [
                stopWatch('shadow-part', 'abort'),
                focusOn('shadow-place', 'key'),
                focusOn('closed-control', 'key'),
                removeOne('shadow-part'),
                removeOne('closed-host'),
                settle,
                focusedOn('outer-place'),
            ])
    );

    it.each([CHROMIUM, FIREFOX_AND_WEBKIT])(
        "lands on the outer part's place once the root's host goes, after focus moved inside the root with its part watched and the control it left was taken away, under the $name profile",
        (profile) =>
            runSteps(profile, [
                focusOn('shadow-place', 'key'),
                focusOn('closed-control', 'key'),
                removeOne('shadow-part'),
                removeOne('closed-host'),
                settle,
                focusedOn('outer-place'),
            ])
    );
});

describe('kept focus after a watch around the kept part was stopped', () => {
    it.each([CHROMIUM, FIREFOX_AND_WEBKIT])(
        "moves nothing once the closed root's host is made inert after the outer watch was stopped, under the $name profile",
        (profile) =>
            runSteps(profile, [
                focusOn('shadow-control', 'key'),
                stopWatch('outer', 'function'),
                attribute('closed-host', 'inert', true),
                settle,
                focusedOn(),
            ])
    );

    it.each([CHROMIUM, FIREFOX_AND_WEBKIT])(
        "moves nothing once the closed root's host goes after the outer watch was stopped, under the $name profile",
        (profile) =>
            runSteps(profile, [
                focusOn('shadow-control', 'key'),
                stopWatch('outer', 'function'),
                removeOne('closed-host'),
                settle,
                focusedOn(),
            ])
    );
});

// In Chromium a script's blur while the window is away fires nothing, and neither does a removal
// then or an attribute that blurs the control, so the kit cannot tell a control blurred and then
// taken away from one taken away with focus, as record 48 writes it. The model lets that move
// land, on the places of the parts that kept the control or the main content, and these hold
// where it stops.
describe('kept focus on a change while the window is away', () => {
    it('lands for a control a script blurred while the window was away and the page removed then, in Chromium', () =>
        runSteps(CHROMIUM, [
            focusOn('outer-control', 'key'),
            windowAway,
            scriptBlur,
            removeOne('outer-control'),
            settle,
            focusedOn('outer-place', 'home'),
        ]));

    it('lands for a control a script blurred while the window was away and the page hid then, in Chromium', () =>
        runSteps(CHROMIUM, [
            focusOn('outer-control', 'key'),
            windowAway,
            scriptBlur,
            attribute('outer-control', 'hidden', true),
            settle,
            focusedOn('outer-place', 'home'),
        ]));

    it('moves nothing for a control a script blurred while the window was away and the page hid then, where that blur is heard', () =>
        runSteps(FIREFOX_AND_WEBKIT, [
            focusOn('outer-control', 'key'),
            windowAway,
            scriptBlur,
            attribute('outer-control', 'hidden', true),
            waitStandIn,
            focusedOn(),
        ]));

    it('moves nothing where a script focused another control while the window was away and the page then hid both, where focus stays on a hidden control until the next frame', () =>
        runSteps(PROFILES[2]!, [
            focusOn('middle-control', 'key'),
            windowAway,
            focusOn('outer-place', 'script'),
            attribute('outer', 'hidden', true),
            waitStandIn,
            focusedOn(),
        ]));

    it("lands on the outer part's place where a script focused a control while the window was away and the page made a part around it inert and then disabled it, the written limit, where an engine silent while away keeps focus until the next frame", () =>
        runSteps(PROFILES[2]!, [
            focusOn('open-control', 'key'),
            windowAway,
            focusOn('middle-place', 'script'),
            attribute('middle', 'inert', true),
            settle,
            attribute('middle-place', 'disabled', true),
            settle,
            focusedOn('outer-place'),
        ]));

    it('moves nothing for the same steps where the window came back before the page disabled the control, where an engine silent while away keeps focus until the next frame', () =>
        runSteps(PROFILES[2]!, [
            focusOn('open-control', 'key'),
            windowAway,
            focusOn('middle-place', 'script'),
            attribute('middle', 'inert', true),
            settle,
            windowBack,
            attribute('middle-place', 'disabled', true),
            settle,
            focusedOn(),
        ]));

    it.each(PROFILES)(
        "moves nothing where a script focused another control while the window was away, the page took the kept control's part away and then the control the script focused, under the $name profile",
        (profile) =>
            runSteps(profile, [
                focusOn('inner-place', 'key'),
                windowAway,
                focusOn('outside', 'script'),
                removeOne('middle'),
                removeOne('outside'),
                settle,
                focusedOn(),
            ])
    );

    it.each(PROFILES)(
        "moves nothing where a script focused another control while the window was away, the page took the kept control's root away and a script then blurred, under the $name profile",
        (profile) =>
            runSteps(profile, [
                focusOn('closed-control', 'key'),
                windowAway,
                focusOn('outer-place', 'script'),
                removeOne('closed-host'),
                scriptBlur,
                settle,
                focusedOn(),
            ])
    );

    it.each(PROFILES)(
        "moves nothing where a script focused another control while the window was away, the page took the kept control's part away and then hid the control the script focused, under the $name profile",
        (profile) =>
            runSteps(profile, [
                focusOn('inner-place', 'key'),
                windowAway,
                focusOn('outside', 'script'),
                removeOne('middle'),
                attribute('outside', 'hidden', true),
                settle,
                focusedOn(),
            ])
    );

    it("moves nothing where a script focused another control while the window was away and the page took the kept control's part away, once the landing's time passed before the blur, in Chromium", () =>
        runSteps(CHROMIUM, [
            focusOn('inner-place', 'key'),
            windowAway,
            focusOn('outside', 'script'),
            removeOne('middle'),
            settle,
            scriptBlur,
            settle,
            focusedOn(),
        ]));

    it("lands on the outer part's place where the page took the kept control's part away while the window was away, with no script's focus elsewhere, in Chromium", () =>
        runSteps(CHROMIUM, [
            focusOn('inner-place', 'key'),
            windowAway,
            removeOne('middle'),
            settle,
            focusedOn('outer-place'),
        ]));

    it('moves nothing for the same steps where a blur while the window is away is heard', () =>
        runSteps(FIREFOX_AND_WEBKIT, [
            focusOn('outer-control', 'key'),
            windowAway,
            scriptBlur,
            removeOne('outer-control'),
            settle,
            focusedOn(),
        ]));

    it('moves nothing where a script focused a control outside while the window was away, then the page removed the control', () =>
        runSteps(CHROMIUM, [
            focusOn('outer-control', 'key'),
            windowAway,
            focusOn('outside', 'script'),
            removeOne('outer-control'),
            settle,
            focusedOn('outside'),
        ]));
});
